import { z } from "zod";

import { fail } from "~/server/api/errors";
import { createTRPCRouter, permissionProcedure } from "~/server/api/trpc";
import { type SessionUser } from "~/server/auth/session";
import { type DbClient, type Prisma } from "~/server/db";
import { type PurchaseBalance, purchaseBalances, supplierBalance } from "~/server/domain/balances";
import { intList, Sql } from "~/server/domain/sql";
import {
  CURRENCIES,
  dayToDate,
  PAYMENT_TERMS,
  SUPPLIER_RETURN_RESOLUTIONS,
  SUPPLIER_PAYMENT_SOURCES,
  todayInManagua,
  zDay,
  zExchangeRate,
  zId,
  zMoney,
  zOptText,
  pageFields,
  zPositiveMoney,
  zQty,
  zText,
  zOptPhone,
} from "~/server/domain/constants";
import { requireOpenCash } from "~/server/domain/cash";
import { type DrawerCover, ensureDrawerCash, zDrawerCover } from "~/server/domain/drawer";
import { recordMovement } from "~/server/domain/inventory";
import { D, sum, toNio } from "~/server/domain/money";
import { lockOpenTrip } from "~/server/domain/trips";

/** API-017 — suppliers, purchases (COMPRA entries), supplier returns and payments. */
const view = permissionProcedure("compras.ver");
const manage = permissionProcedure("compras.gestionar");

/**
 * What we owe for each purchase and each supplier comes from the views
 * v_purchase_invoice_balance and v_supplier_balance (DEC-042): lines − invoice
 * discount − returns settled with money or discount (REPOSICION returns are
 * replaced with goods, so the debt stays) − payments.
 */
async function supplierAccount(db: Prisma.TransactionClient | DbClient, supplierId: number) {
  const supplier = await db.supplier.findUniqueOrThrow({ where: { id: supplierId } });
  const balance = await supplierBalance(db, supplierId);
  const numbers = new Map(
    (await db.purchaseInvoice.findMany({ where: { supplierId }, select: { id: true, invoiceNumber: true, voidedAt: true } })).map((p) => [
      p.id,
      p,
    ]),
  );
  const rows = (await purchaseBalances(db, { supplierId })).map((p) => ({
    id: p.purchaseInvoiceId,
    invoiceNumber: numbers.get(p.purchaseInvoiceId)!.invoiceNumber,
    voidedAt: numbers.get(p.purchaseInvoiceId)!.voidedAt,
    purchaseDate: p.purchaseDate,
    paymentTerms: p.paymentTerms,
    dueDate: p.dueDate,
    total: p.total,
    returned: p.returned,
    paid: p.paid,
    balance: p.balance,
    daysOverdue: p.daysOverdue,
  }));
  const payments = await db.supplierPayment.findMany({
    where: { supplierId },
    orderBy: [{ paidAt: "desc" }, { id: "desc" }],
    take: 100,
    include: { purchaseInvoice: { select: { id: true, invoiceNumber: true } }, registeredBy: userName },
  });
  return {
    supplier,
    openingBalance: balance.openingBalance,
    purchases: rows,
    totalBalance: balance.balance,
    overdue: balance.overdue,
    payments,
  };
}

const userName = { select: { username: true, staff: { select: { name: true } } } } as const;

/** DEC-068: como las facturas de venta (dueños, máximo 3 días). */
const PURCHASE_VOID_DAYS = 3;

/** «YYYY-MM-DD» de un instante, en hora de Managua (igual que en trips.ts). */
const managuaDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Managua" }).format(d);

/**
 * DEC-058 — Writes a supplier payment saying where the money came from:
 *   CAJA          cash from the drawer → needs today's cash open; counts in the arqueo.
 *   FUERA_DE_CAJA owner's money, bank transfer → does not touch the drawer.
 *   VIAJE         money of an open purchase trip → the drawer already let it go
 *                 as «Dinero llevado al viaje».
 */
async function writeSupplierPayment(
  tx: Prisma.TransactionClient,
  user: SessionUser,
  p: {
    supplierId: number;
    purchaseInvoiceId: number | null;
    amount: Prisma.Decimal.Value;
    currency?: "NIO" | "USD";
    exchangeRate?: string | null;
    source: (typeof SUPPLIER_PAYMENT_SOURCES)[number];
    purchaseTripId?: number | null;
    /** Day the debt was paid; CAJA is always today (the money left today's drawer). */
    paidOn: string;
    notes?: string | null;
    /** DEC-067: if the drawer doesn't have it, an owner authorizes putting in what is missing. */
    drawerCover?: DrawerCover;
    supplierName?: string;
  },
) {
  if (p.source === "CAJA") {
    if (p.paidOn !== todayInManagua()) throw fail("Un pago con efectivo de la caja es de hoy: no se le pone otra fecha.");
    await requireOpenCash(tx);
    const name = p.supplierName ?? (await tx.supplier.findUniqueOrThrow({ where: { id: p.supplierId }, select: { name: true } })).name;
    await ensureDrawerCash(
      tx,
      user,
      { amount: p.amount, currency: p.currency ?? "NIO", exchangeRate: p.exchangeRate, purpose: `Pago a proveedor ${name}` },
      p.drawerCover,
    );
  }
  if (p.source === "VIAJE") {
    if (!p.purchaseTripId) throw fail("Elija el viaje de compras con cuyo dinero se pagó.");
    await lockOpenTrip(tx, p.purchaseTripId);
  }
  const currency = p.currency ?? "NIO";
  return tx.supplierPayment.create({
    data: {
      supplierId: p.supplierId,
      purchaseInvoiceId: p.purchaseInvoiceId,
      amount: p.amount,
      currency,
      exchangeRate: currency === "USD" ? p.exchangeRate : null,
      paidOn: dayToDate(p.paidOn),
      source: p.source,
      purchaseTripId: p.source === "VIAJE" ? p.purchaseTripId : null,
      registeredByUserId: user.id,
      notes: p.notes ?? null,
    },
  });
}

const pick = (b: PurchaseBalance) => ({ total: b.total, returned: b.returned, paid: b.paid, balance: b.balance, daysOverdue: b.daysOverdue });

const zSupplier = z.object({
  name: zText(100),
  phone: zOptPhone,
  contactPerson: zOptText(100),
  givesWarranty: z.boolean().nullish(),
  openingBalance: zMoney.optional(),
  openingDate: zDay.optional(),
});

type Dec = Prisma.Decimal;

export const purchasingRouter = createTRPCRouter({
  suppliers: view.query(({ ctx }) => ctx.db.supplier.findMany({ orderBy: { name: "asc" } })),

  /** Suppliers as a table: what we owe, what they sell us, when we last bought (DEC-049). */
  suppliersOverview: view.query(async ({ ctx }) => {
    const rows = await new Sql().run<
      {
        id: number;
        name: string;
        phone: string | null;
        contact_person: string | null;
        gives_warranty: boolean | null;
        balance: Dec;
        overdue: Dec;
        products: number;
        top_products: string[] | null;
        last_purchase: Date | null;
      }[]
    >(
      ctx.db,
      `SELECT s.id, s.name, s.phone, s.contact_person, s.gives_warranty, b.balance, b.overdue,
              (SELECT count(*)::int FROM v_supplier_product sp WHERE sp.supplier_id = s.id) AS products,
              (SELECT array_agg(x.name) FROM (
                 SELECT p.name FROM v_supplier_product sp JOIN product p ON p.id = sp.product_id
                  WHERE sp.supplier_id = s.id ORDER BY sp.total_quantity DESC, p.name LIMIT 4) x) AS top_products,
              (SELECT max(pi.purchase_date) FROM purchase_invoice pi WHERE pi.supplier_id = s.id) AS last_purchase
         FROM supplier s
         JOIN v_supplier_balance b ON b.supplier_id = s.id
        ORDER BY s.name`,
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      contactPerson: r.contact_person,
      givesWarranty: r.gives_warranty,
      balance: r.balance,
      overdue: r.overdue,
      products: Number(r.products),
      topProducts: r.top_products ?? [],
      lastPurchase: r.last_purchase,
    }));
  }),

  /** What a supplier sells us (from its invoices): last cost, last date, how much. */
  supplierProducts: view.input(z.object({ supplierId: zId })).query(async ({ ctx, input }) => {
    const q = new Sql();
    const rows = await q.run<
      {
        product_id: number;
        name: string;
        barcode: string | null;
        stock: number;
        list_price: Dec;
        last_unit_cost: Dec;
        last_purchase_date: Date;
        times_bought: number;
        total_quantity: number;
      }[]
    >(
      ctx.db,
      `SELECT sp.product_id, p.name, p.barcode, p.stock, p.list_price, sp.last_unit_cost, sp.last_purchase_date,
              sp.times_bought::int AS times_bought, sp.total_quantity::int AS total_quantity
         FROM v_supplier_product sp
         JOIN product p ON p.id = sp.product_id
        WHERE sp.supplier_id = ${q.p(input.supplierId, "int")}
        ORDER BY p.name`,
    );
    return rows.map((r) => ({
      productId: r.product_id,
      name: r.name,
      barcode: r.barcode,
      stock: r.stock,
      listPrice: r.list_price,
      lastUnitCost: r.last_unit_cost,
      lastPurchaseDate: r.last_purchase_date,
      timesBought: Number(r.times_bought),
      totalQuantity: Number(r.total_quantity),
    }));
  }),

  /**
   * For the purchase lines: the last cost paid TO THIS SUPPLIER (and when), not
   * the sale price, to compare with the new cost (prompt v2 §6.4).
   */
  lastCosts: view.input(z.object({ supplierId: zId, productIds: z.array(zId).max(200) })).query(async ({ ctx, input }) => {
    if (!input.productIds.length) return [];
    const q = new Sql();
    const rows = await q.run<{ product_id: number; last_unit_cost: Dec; last_purchase_date: Date }[]>(
      ctx.db,
      `SELECT product_id, last_unit_cost, last_purchase_date FROM v_supplier_product
        WHERE supplier_id = ${q.p(input.supplierId, "int")} AND product_id IN (${intList(input.productIds)})`,
    );
    return rows.map((r) => ({ productId: r.product_id, lastUnitCost: r.last_unit_cost, lastPurchaseDate: r.last_purchase_date }));
  }),

  saveSupplier: manage.input(zSupplier.extend({ id: zId.optional() })).mutation(({ ctx, input }) => {
    const data = {
      name: input.name,
      phone: input.phone ?? null,
      contactPerson: input.contactPerson ?? null,
      givesWarranty: input.givesWarranty ?? null,
    };
    // The opening balance is only set when it is sent: editing the contact data must not erase it.
    const opening =
      input.openingBalance !== undefined
        ? { openingBalance: input.openingBalance, openingDate: input.openingDate ? dayToDate(input.openingDate) : null }
        : {};
    return input.id
      ? ctx.db.supplier.update({ where: { id: input.id }, data: { ...data, ...opening } })
      : ctx.db.supplier.create({ data: { ...data, ...opening } });
  }),

  supplierAccount: view.input(z.object({ supplierId: zId })).query(({ ctx, input }) =>
    ctx.db.$transaction((tx) => supplierAccount(tx, input.supplierId)),
  ),

  listInvoices: view
    .input(
      z
        .object({
          supplierId: zId.optional(),
          paymentTerms: z.enum(PAYMENT_TERMS).optional(),
          /** Kenry, 23-nov: of the credit purchases, the ones still owed, paid, or overdue. */
          state: z.enum(["SE_DEBEN", "PAGADAS", "VENCIDAS"]).optional(),
          ...pageFields,
        })
        .default({}),
    )
    .query(async ({ ctx, input }) => {
      const { cursor, limit } = input;
      // The balance lives in v_purchase_invoice_balance (DEC-042): the state filter is done there.
      let stateIds: number[] | undefined;
      if (input.state) {
        const cond = { SE_DEBEN: "b.balance > 0", PAGADAS: "b.balance <= 0", VENCIDAS: "b.days_overdue > 0" }[input.state];
        stateIds = (await new Sql().run<{ id: number }[]>(ctx.db, `SELECT b.purchase_invoice_id AS id FROM v_purchase_invoice_balance b WHERE ${cond}`)).map((r) =>
          Number(r.id),
        );
      }
      const items = await ctx.db.purchaseInvoice.findMany({
        where: { supplierId: input.supplierId, paymentTerms: input.paymentTerms, ...(stateIds ? { id: { in: stateIds } } : {}) },
        orderBy: { id: "desc" },
        include: { supplier: true },
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });
      const page = items.slice(0, limit);
      const balances = new Map(
        (await purchaseBalances(ctx.db, { ids: page.map((p) => p.id) })).map((b) => [b.purchaseInvoiceId, b]),
      );
      return {
        items: page.map((p) => ({
          id: p.id,
          supplier: p.supplier,
          invoiceNumber: p.invoiceNumber,
          purchaseDate: p.purchaseDate,
          paymentTerms: p.paymentTerms,
          dueDate: p.dueDate,
          purchaseTripId: p.purchaseTripId,
          voidedAt: p.voidedAt,
          ...pick(balances.get(p.id)!),
        })),
        nextCursor: items.length > limit ? items[limit - 1]!.id : null,
      };
    }),

  getInvoice: view.input(z.object({ id: zId })).query(async ({ ctx, input }) => {
    const p = await ctx.db.purchaseInvoice.findUniqueOrThrow({
      where: { id: input.id },
      include: {
        payments: { orderBy: [{ paidAt: "asc" }, { id: "asc" }], include: { registeredBy: userName, purchaseTrip: { select: { id: true, destination: true } } } },
        supplier: true,
        receivedBy: userName,
        voidedBy: userName,
        purchaseTrip: { select: { id: true, destination: true, tripDate: true, status: true } },
        lines: { orderBy: { lineNo: "asc" }, include: { product: true, returnLines: { include: { supplierReturn: true } } } },
        returns: { include: { lines: true, returnReason: true } },
      },
    });
    const [b] = await purchaseBalances(ctx.db, { ids: [p.id] });
    return { ...p, ...pick(b!) };
  }),

  /**
   * Ingreso de mercadería: purchase invoice + lines + COMPRA entries (stock goes
   * up via the trigger). A cash purchase is paid in the same operation, saying
   * where the money came from (DEC-058). Inside a purchase trip (DEC-059) a cash
   * purchase is paid with the trip money.
   */
  createInvoice: manage
    .input(
      z
        .object({
          supplierId: zId,
          invoiceNumber: zText(30),
          purchaseDate: zDay.refine((d) => d <= todayInManagua(), "La compra no puede tener fecha futura").optional(),
          paymentTerms: z.enum(PAYMENT_TERMS),
          dueDate: zDay.optional(),
          discountAmount: zMoney.default("0"),
          /** Part of this purchase trip (its cash purchases are paid with the trip money). */
          purchaseTripId: zId.optional(),
          /** Cash purchase outside a trip: paid with drawer cash or with money from outside the drawer. */
          paidFrom: z.enum(["CAJA", "FUERA_DE_CAJA"]).optional(),
          notes: zOptText(200),
          drawerCover: zDrawerCover,
          lines: z
            .array(
              z.object({
                productId: zId,
                quantity: zQty,
                unitCost: zMoney,
                /** Change the sale price from the same line when the cost changed (needs inventario.precios). */
                newListPrice: zMoney.optional(),
              }),
            )
            .min(1, "Agregue al menos un producto"),
        })
        .refine((v) => v.paymentTerms === "CONTADO" || !!v.dueDate, {
          path: ["dueDate"],
          message: "Una compra al crédito necesita vencimiento",
        })
        .refine((v) => v.paymentTerms === "CREDITO" || !!v.purchaseTripId || !!v.paidFrom, {
          path: ["paidFrom"],
          message: "Diga con qué dinero se pagó: de la caja o de fuera de la caja",
        }),
    )
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        const gross = sum(input.lines.map((l) => D(l.unitCost).times(l.quantity)));
        if (D(input.discountAmount).gt(gross)) throw fail("El descuento es mayor que el total de la compra.");
        const trip = input.purchaseTripId ? await lockOpenTrip(tx, input.purchaseTripId) : null;
        const purchaseDay = input.purchaseDate ?? (trip ? trip.tripDate.toISOString().slice(0, 10) : todayInManagua());
        const invoice = await tx.purchaseInvoice.create({
          data: {
            supplierId: input.supplierId,
            invoiceNumber: input.invoiceNumber,
            purchaseDate: dayToDate(purchaseDay),
            paymentTerms: input.paymentTerms,
            dueDate: input.paymentTerms === "CREDITO" ? dayToDate(input.dueDate!) : null,
            discountAmount: input.discountAmount,
            receivedByUserId: ctx.user.id,
            purchaseTripId: trip?.id ?? null,
            notes: input.notes ?? null,
          },
        });
        for (const [i, l] of input.lines.entries()) {
          const line = await tx.purchaseInvoiceLine.create({
            data: { purchaseInvoiceId: invoice.id, lineNo: i + 1, productId: l.productId, quantity: l.quantity, unitCost: l.unitCost },
          });
          await recordMovement(tx, {
            productId: l.productId,
            movementType: "COMPRA",
            quantity: l.quantity,
            unitCost: l.unitCost,
            userId: ctx.user.id,
            purchaseInvoiceLineId: line.id,
            notes: trip ? `Viaje de compras V-${String(trip.id).padStart(6, "0")}` : null,
          });
          if (l.newListPrice) {
            if (!ctx.user.permissions.has("inventario.precios")) throw fail("No tiene permiso para cambiar precios de venta.", "FORBIDDEN");
            const product = await tx.product.findUniqueOrThrow({ where: { id: l.productId } });
            if (!D(product.listPrice).eq(l.newListPrice)) {
              await tx.product.update({ where: { id: l.productId }, data: { listPrice: l.newListPrice } });
              await tx.productPriceHistory.create({
                data: { productId: l.productId, newPrice: l.newListPrice, changedByUserId: ctx.user.id },
              });
            }
          }
        }
        // A cash purchase is paid when it is bought: register that payment, so it
        // doesn't show up as a debt with the supplier (migration 9a fixed the old ones),
        // and say where the money came from (DEC-058).
        const total = gross.minus(input.discountAmount);
        if (input.paymentTerms === "CONTADO" && total.gt(0)) {
          const source = trip ? "VIAJE" : input.paidFrom!;
          await writeSupplierPayment(tx, ctx.user, {
            supplierId: input.supplierId,
            purchaseInvoiceId: invoice.id,
            amount: total,
            source,
            purchaseTripId: trip?.id ?? null,
            paidOn: source === "CAJA" ? todayInManagua() : purchaseDay,
            drawerCover: input.drawerCover,
          });
        }
        return invoice;
      }),
    ),

  /** Return to supplier; quantity ≤ bought − already returned (validated under lock). */
  createReturn: manage
    .input(
      z.object({
        purchaseInvoiceId: zId,
        returnReasonId: zId,
        resolution: z.enum(SUPPLIER_RETURN_RESOLUTIONS),
        lines: z.array(z.object({ purchaseInvoiceLineId: zId, quantity: zQty })).min(1),
      }),
    )
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM purchase_invoice WHERE id = ${input.purchaseInvoiceId} FOR UPDATE`;
        const head = await tx.purchaseInvoice.findUniqueOrThrow({ where: { id: input.purchaseInvoiceId }, select: { voidedAt: true } });
        if (head.voidedAt) throw fail("La compra está anulada: no se le hacen devoluciones.");
        const lines = await tx.purchaseInvoiceLine.findMany({
          where: { purchaseInvoiceId: input.purchaseInvoiceId },
          include: { returnLines: true },
        });
        const byId = new Map(lines.map((l) => [l.id, l]));
        for (const r of input.lines) {
          const line = byId.get(r.purchaseInvoiceLineId);
          if (!line) throw fail("Una de las líneas no pertenece a esta compra.");
          const already = line.returnLines.reduce((a, x) => a + x.quantity, 0);
          if (r.quantity > line.quantity - already) {
            throw fail(`Línea ${line.lineNo}: se compraron ${line.quantity} y ya se devolvieron ${already}.`);
          }
        }
        const ret = await tx.supplierReturn.create({
          data: {
            purchaseInvoiceId: input.purchaseInvoiceId,
            returnReasonId: input.returnReasonId,
            resolution: input.resolution,
            registeredByUserId: ctx.user.id,
          },
        });
        for (const [i, r] of input.lines.entries()) {
          const line = byId.get(r.purchaseInvoiceLineId)!;
          const rl = await tx.supplierReturnLine.create({
            data: {
              supplierReturnId: ret.id,
              purchaseInvoiceId: input.purchaseInvoiceId,
              lineNo: i + 1,
              purchaseInvoiceLineId: line.id,
              productId: line.productId,
              quantity: r.quantity,
            },
          });
          await recordMovement(tx, {
            productId: line.productId,
            movementType: "DEVOLUCION_PROVEEDOR",
            quantity: r.quantity,
            unitCost: line.unitCost,
            userId: ctx.user.id,
            supplierReturnLineId: rl.id,
          });
        }
        return ret;
      }),
    ),

  /**
   * DEC-068 — Anular una compra mal registrada (Kenry, 02-dic: «faltó ingresar
   * productos y no se puede editar»). Se anula y se registra bien otra vez.
   * Nada se borra: la compra y sus pagos quedan en la lista, marcados, y dejan
   * de contar (saldo, arqueo, último costo por proveedor). Candados:
   *   - solo un DUEÑO, con motivo, y hasta VOID_DAYS días después de registrada;
   *   - sin devoluciones al proveedor (esas se arreglan aparte);
   *   - la mercadería tiene que estar completa en el estante: si ya se vendió o
   *     usó algo de lo que entró, no se anula (el stock quedaría mal);
   *   - el efectivo de CAJA solo vuelve a la gaveta si el pago fue HOY con la caja
   *     abierta; un pago con dinero de un viaje necesita el viaje abierto.
   * Al registrarla de nuevo, el número de factura queda libre (es otra compra).
   */
  voidInvoice: manage
    .input(z.object({ id: zId, reason: z.string().trim().min(5, "Escriba el motivo (al menos 5 letras)").max(200) }))
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM purchase_invoice WHERE id = ${input.id} FOR UPDATE`;
        const inv = await tx.purchaseInvoice.findUniqueOrThrow({
          where: { id: input.id },
          include: {
            lines: { include: { product: { select: { id: true, name: true, stock: true } } } },
            returns: { select: { id: true } },
            payments: { where: { voidedAt: null } },
          },
        });
        if (inv.voidedAt) throw fail("Esta compra ya está anulada.");
        const me = await tx.appUser.findUniqueOrThrow({ where: { id: ctx.user.id }, include: { staff: true } });
        if (me.staff?.kind !== "DUENO" || !me.staff.active) throw fail("Solo un dueño puede anular compras.", "FORBIDDEN");
        if (Date.now() - inv.createdAt.getTime() > PURCHASE_VOID_DAYS * 86_400_000) {
          throw fail(`La compra se registró hace más de ${PURCHASE_VOID_DAYS} días: ya no se anula. Corrija con una devolución o un ajuste de inventario.`);
        }
        if (inv.returns.length) throw fail("Esta compra ya tiene devoluciones al proveedor: no se puede anular.");

        // La mercadería de esta compra tiene que seguir en el estante (por producto: una compra puede traerlo en dos líneas).
        await tx.$queryRaw`SELECT id FROM product WHERE id IN (SELECT product_id FROM purchase_invoice_line WHERE purchase_invoice_id = ${inv.id}) FOR UPDATE`;
        const byProduct = new Map<number, { name: string; qty: number }>();
        for (const l of inv.lines) {
          const cur = byProduct.get(l.productId) ?? { name: l.product.name, qty: 0 };
          byProduct.set(l.productId, { name: cur.name, qty: cur.qty + l.quantity });
        }
        const stocks = new Map(
          (await tx.product.findMany({ where: { id: { in: [...byProduct.keys()] } }, select: { id: true, stock: true } })).map((p) => [p.id, p.stock]),
        );
        const short = [...byProduct.entries()].filter(([id, x]) => (stocks.get(id) ?? 0) < x.qty);
        if (short.length) {
          throw fail(
            "Ya salió mercadería de esta compra, no se puede anular: " +
              short.map(([id, x]) => `«${x.name}» entraron ${x.qty} y hay ${stocks.get(id) ?? 0}`).join("; ") +
              ". Corrija con un ajuste de inventario o registre lo que faltó como otra compra.",
          );
        }

        const today = todayInManagua();
        for (const pay of inv.payments) {
          if (pay.source === "CAJA") {
            if (managuaDay(pay.paidAt) !== today) {
              throw fail("Esta compra se pagó con efectivo de la caja de otro día (ya cerrada): no se puede anular desde aquí.");
            }
            await requireOpenCash(tx);
          }
          if (pay.source === "VIAJE" && pay.purchaseTripId) await lockOpenTrip(tx, pay.purchaseTripId);
        }

        // La mercadería sale del estante (ajuste con nota, al costo de la compra).
        const label = `Anulación de compra C-${String(inv.id).padStart(6, "0")} (factura ${inv.invoiceNumber})`;
        for (const l of inv.lines) {
          await recordMovement(tx, {
            productId: l.productId,
            movementType: "AJUSTE_SALIDA",
            quantity: l.quantity,
            unitCost: l.unitCost,
            userId: ctx.user.id,
            notes: `${label}: ${input.reason}`.slice(0, 200),
          });
        }
        const now = new Date();
        await tx.supplierPayment.updateMany({ where: { purchaseInvoiceId: inv.id, voidedAt: null }, data: { voidedAt: now } });
        return tx.purchaseInvoice.update({
          where: { id: inv.id },
          data: { voidedAt: now, voidedByUserId: ctx.user.id, voidReason: input.reason },
        });
      }),
    ),

  /**
   * Payment to a supplier: to one purchase, or (no purchase) to the opening
   * balance — saying where the money came from (DEC-058).
   */
  registerPayment: manage
    .input(
      z.object({
        supplierId: zId,
        purchaseInvoiceId: zId.optional(),
        amount: zPositiveMoney,
        currency: z.enum(CURRENCIES).default("NIO"),
        exchangeRate: zExchangeRate.optional(),
        paidOn: zDay.refine((d) => d <= todayInManagua(), "El pago no puede tener fecha futura").optional(),
        source: z.enum(SUPPLIER_PAYMENT_SOURCES),
        purchaseTripId: zId.optional(),
        notes: zOptText(200),
        drawerCover: zDrawerCover,
      }),
    )
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        if (input.currency === "USD" && !input.exchangeRate) throw fail("Indique el tipo de cambio del dólar.");
        await tx.$queryRaw`SELECT id FROM supplier WHERE id = ${input.supplierId} FOR UPDATE`;
        const account = await supplierAccount(tx, input.supplierId);
        const amountNio = toNio(input.amount, input.currency, input.exchangeRate);
        const owed = input.purchaseInvoiceId
          ? account.purchases.find((p) => p.id === input.purchaseInvoiceId)?.balance
          : account.openingBalance;
        if (owed === undefined) throw fail("Esa compra no es de este proveedor.");
        if (input.purchaseInvoiceId && account.purchases.find((p) => p.id === input.purchaseInvoiceId)?.voidedAt) {
          throw fail("Esa compra está anulada: no se le hacen pagos.");
        }
        if (amountNio.gt(owed)) throw fail(`Solo se deben C$ ${owed.toFixed(2)}.`);
        return writeSupplierPayment(tx, ctx.user, {
          supplierName: account.supplier.name,
          drawerCover: input.drawerCover,
          supplierId: input.supplierId,
          purchaseInvoiceId: input.purchaseInvoiceId ?? null,
          amount: input.amount,
          currency: input.currency,
          exchangeRate: input.exchangeRate,
          source: input.source,
          purchaseTripId: input.purchaseTripId ?? null,
          paidOn: input.source === "CAJA" ? todayInManagua() : (input.paidOn ?? todayInManagua()),
          notes: input.notes,
        });
      }),
    ),

  /**
   * Every payment to suppliers (newest first): what was paid, to whom, for
   * which invoice, where the money came from and who registered it.
   */
  listPayments: view
    .input(
      z
        .object({
          supplierId: zId.optional(),
          from: zDay.optional(),
          to: zDay.optional(),
          source: z.enum(SUPPLIER_PAYMENT_SOURCES).optional(),
          ...pageFields,
        })
        .default({}),
    )
    .query(async ({ ctx, input }) => {
      const { cursor, limit } = input;
      const items = await ctx.db.supplierPayment.findMany({
        where: {
          supplierId: input.supplierId,
          source: input.source,
          paidOn: { gte: input.from ? dayToDate(input.from) : undefined, lte: input.to ? dayToDate(input.to) : undefined },
        },
        orderBy: { id: "desc" },
        include: {
          supplier: { select: { id: true, name: true } },
          purchaseInvoice: { select: { id: true, invoiceNumber: true } },
          purchaseTrip: { select: { id: true, destination: true } },
          registeredBy: userName,
        },
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });
      return { items: items.slice(0, limit), nextCursor: items.length > limit ? items[limit - 1]!.id : null };
    }),

  /** One supplier payment, for its detail window (Comprobantes). */
  getPayment: view.input(z.object({ id: zId })).query(async ({ ctx, input }) => {
    const p = await ctx.db.supplierPayment.findUnique({
      where: { id: input.id },
      include: {
        supplier: true,
        purchaseInvoice: { select: { id: true, invoiceNumber: true, purchaseDate: true, paymentTerms: true } },
        purchaseTrip: { select: { id: true, destination: true, tripDate: true } },
        registeredBy: userName,
      },
    });
    if (!p) throw fail("Ese pago no existe.", "NOT_FOUND");
    return { ...p, amountNio: toNio(p.amount, p.currency, p.exchangeRate) };
  }),
});

