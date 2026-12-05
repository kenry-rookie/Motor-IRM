import { beforeAll, describe, expect, it } from "vitest";

import { D, round2 } from "~/server/domain/money";
import { callerAs, db, idOf, productByBarcode } from "./helpers";

/**
 * Migración 9h — lo que Kenry encontró probando (02-dic-2026):
 *   DEC-066 vuelto en córdobas de un pago en dólares
 *   DEC-067 no se saca de la gaveta lo que no hay (aporte autorizado por un dueño)
 *   DEC-068 anular una compra mal registrada
 *   DEC-069 forma de pago del mecánico y comisión mínima
 */
const ACEITE = "7501234500035";
const OWNER = { username: "admin", password: "admin-pruebas" };

let admin: Awaited<ReturnType<typeof callerAs>>;
let cash: number;
let transfer: number;
const expected = async () => (await admin.cash.current())!.expected;
const due = () => new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

beforeAll(async () => {
  admin = await callerAs("admin");
  cash = await idOf("paymentMethod", "Efectivo");
  transfer = await idOf("paymentMethod", "Transferencia");
  const st = await admin.cash.status();
  if (st.open && !st.open.isToday) throw new Error("Hay una caja de otro día abierta en la base de pruebas");
  if (!st.open) {
    if (st.todayClosed && st.todaySessionId) await admin.cash.reopen({ cashSessionId: st.todaySessionId, reason: "Pruebas de la 9h" });
    else await admin.cash.open({ openingNio: "5000", openingUsd: "0" });
  }
});

describe("vuelto en córdobas de un pago en dólares (DEC-066)", () => {
  it("entran los dólares entregados y salen los córdobas del vuelto: el arqueo cuadra", async () => {
    const p = await productByBarcode(ACEITE);
    const rate = "36.50";
    const usd = D(p.listPrice).div(rate).toDecimalPlaces(2, 0); // como el servidor: hacia arriba
    const changeNio = round2(D(10).minus(usd).times(rate));
    const e0 = await expected();
    const sale = await admin.sales.create({
      terms: { paymentTerms: "CONTADO", payment: { paymentMethodId: cash, currency: "USD", exchangeRate: rate, tendered: "10" } },
      lines: [{ productId: p.id, quantity: 1 }],
    });
    const e1 = await expected();
    expect(e1.usd.minus(e0.usd).toString()).toBe("10");
    expect(e0.nio.minus(e1.nio).toString()).toBe(changeNio.toString());
    const pay = await db.customerPayment.findFirstOrThrow({ where: { allocations: { some: { saleInvoiceId: sale.id } } } });
    expect(pay.amount.toString()).toBe(usd.toString()); // lo aplicado sigue siendo lo mismo
    expect(pay.changeNio?.toString()).toBe(changeNio.toString());
  });

  it("si paga menos de lo que se cobra, no pasa", async () => {
    const p = await productByBarcode(ACEITE);
    await expect(
      admin.sales.create({
        terms: { paymentTerms: "CONTADO", payment: { paymentMethodId: cash, currency: "USD", exchangeRate: "36.50", tendered: "1" } },
        lines: [{ productId: p.id, quantity: 1 }],
      }),
    ).rejects.toThrow("falta dinero");
  });

  it("una transferencia no tiene vuelto aunque llegue `tendered`", async () => {
    const p = await productByBarcode(ACEITE);
    const sale = await admin.sales.create({
      terms: { paymentTerms: "CONTADO", payment: { paymentMethodId: transfer, currency: "USD", exchangeRate: "36.50", tendered: "50" } },
      lines: [{ productId: p.id, quantity: 1 }],
    });
    const pay = await db.customerPayment.findFirstOrThrow({ where: { allocations: { some: { saleInvoiceId: sale.id } } } });
    expect(pay.changeNio).toBeNull();
    expect(pay.cashTendered).toBeNull();
  });
});

describe("no se saca de la gaveta lo que no hay (DEC-067)", () => {
  it("avisa cuánto falta; con la clave de un dueño registra el aporte y la salida", async () => {
    const reason = await db.cashWithdrawalReason.findFirstOrThrow({ where: { active: true } });
    const e0 = await expected();
    const amount = (e0.nio.gt(0) ? e0.nio : D(0)).plus(100).toFixed(2);
    const missing = D(amount).minus(e0.nio.gt(0) ? e0.nio : D(0));

    // 1. Sin autorización: CONFLICT con los datos para la ventana.
    await expect(admin.staff.withdrawCash({ cashWithdrawalReasonId: reason.id, amount })).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(admin.staff.withdrawCash({ cashWithdrawalReasonId: reason.id, amount })).rejects.toThrow("faltan");
    // 2. Clave equivocada: no pasa nada.
    await expect(
      admin.staff.withdrawCash({ cashWithdrawalReasonId: reason.id, amount, drawerCover: { ...OWNER, password: "mala", source: "DUENO" } }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect((await expected()).nio.toString()).toBe(e0.nio.toString());
    // 3. «Otro» sin explicar de dónde: no pasa.
    await expect(
      admin.staff.withdrawCash({ cashWithdrawalReasonId: reason.id, amount, drawerCover: { ...OWNER, source: "OTRO" } }),
    ).rejects.toThrow("de dónde");
    // 4. Con la clave del dueño: aporte por lo que falta + retiro, y la gaveta queda en 0 (no negativa).
    const before = await db.cashInjection.count();
    const w = await admin.staff.withdrawCash({ cashWithdrawalReasonId: reason.id, amount, drawerCover: { ...OWNER, source: "DUENO" } });
    expect(await db.cashInjection.count()).toBe(before + 1);
    const inj = await db.cashInjection.findFirstOrThrow({ orderBy: { id: "desc" } });
    expect(inj.amount.toString()).toBe(missing.toString());
    expect(inj.purpose).toContain("Retiro");
    const e1 = await expected();
    expect(e1.nio.toString()).toBe((e0.nio.gt(0) ? D(0) : e0.nio).toString());
    // El arqueo lo muestra como «Aportes a la caja».
    const cur = (await admin.cash.current())!;
    expect(cur.summary.inflows.find((l) => l.key === "APORTE_CAJA")?.count).toBeGreaterThan(0);
    // Un aporte no se edita ni se borra.
    await expect(db.cashInjection.delete({ where: { id: inj.id } })).rejects.toThrow();
    // Deja la gaveta como estaba para las demás pruebas.
    await admin.staff.voidWithdrawal({ id: w.id, reason: "Era una prueba del faltante" });
  });

  it("lo que sí alcanza sale sin pedir nada", async () => {
    const reason = await db.cashWithdrawalReason.findFirstOrThrow({ where: { active: true } });
    const w = await admin.staff.withdrawCash({ cashWithdrawalReasonId: reason.id, amount: "1" });
    await admin.staff.voidWithdrawal({ id: w.id, reason: "Era una prueba de 1 córdoba" });
  });
});

describe("anular una compra mal registrada (DEC-068)", () => {
  it("devuelve el stock, deja de deber, libera el número y no se anula dos veces", async () => {
    const supplier = await db.supplier.findFirstOrThrow();
    const p = await productByBarcode(ACEITE);
    const number = `ANULAR-${Date.now()}`;
    const purchase = await admin.purchasing.createInvoice({
      supplierId: supplier.id,
      invoiceNumber: number,
      paymentTerms: "CREDITO",
      dueDate: due(),
      lines: [{ productId: p.id, quantity: 3, unitCost: "150" }],
    });
    expect((await productByBarcode(ACEITE)).stock).toBe(p.stock + 3);
    await expect(admin.purchasing.voidInvoice({ id: purchase.id, reason: "x" })).rejects.toThrow();
    await admin.purchasing.voidInvoice({ id: purchase.id, reason: "Faltaron productos de la factura" });
    expect((await productByBarcode(ACEITE)).stock).toBe(p.stock);
    const d = await admin.purchasing.getInvoice({ id: purchase.id });
    expect(d.voidedAt).not.toBeNull();
    expect(d.balance.toString()).toBe("0");
    await expect(admin.purchasing.voidInvoice({ id: purchase.id, reason: "Otra vez lo mismo" })).rejects.toThrow("ya está anulada");
    await expect(
      admin.purchasing.registerPayment({ supplierId: supplier.id, purchaseInvoiceId: purchase.id, amount: "10", source: "FUERA_DE_CAJA" }),
    ).rejects.toThrow();
    // Se registra bien con el MISMO número.
    const again = await admin.purchasing.createInvoice({
      supplierId: supplier.id,
      invoiceNumber: number,
      paymentTerms: "CREDITO",
      dueDate: due(),
      lines: [{ productId: p.id, quantity: 5, unitCost: "150" }],
    });
    expect(again.id).not.toBe(purchase.id);
    // Pero no dos vigentes con el mismo número.
    await expect(
      admin.purchasing.createInvoice({
        supplierId: supplier.id,
        invoiceNumber: number,
        paymentTerms: "CREDITO",
        dueDate: due(),
        lines: [{ productId: p.id, quantity: 1, unitCost: "150" }],
      }),
    ).rejects.toThrow("ya tiene una factura con ese número");
  });

  it("una compra de contado pagada hoy con la caja: al anularla, ese efectivo vuelve a contar", async () => {
    const supplier = await db.supplier.findFirstOrThrow();
    const p = await productByBarcode(ACEITE);
    const e0 = await expected();
    const lastInjection = (await db.cashInjection.aggregate({ _max: { id: true } }))._max.id ?? 0;
    const purchase = await admin.purchasing.createInvoice({
      supplierId: supplier.id,
      invoiceNumber: `ANULAR-CAJA-${Date.now()}`,
      paymentTerms: "CONTADO",
      paidFrom: "CAJA",
      lines: [{ productId: p.id, quantity: 1, unitCost: "100" }],
      drawerCover: { ...OWNER, source: "DUENO" },
    });
    await admin.purchasing.voidInvoice({ id: purchase.id, reason: "Se registró dos veces" });
    const e1 = await expected();
    // El pago anulado ya no resta; lo que un dueño haya aportado (si faltaba) sí sigue en la gaveta.
    const injected = await db.cashInjection.aggregate({ _sum: { amount: true }, where: { id: { gt: lastInjection } } });
    expect(e1.nio.minus(e0.nio).toString()).toBe(D(injected._sum.amount ?? 0).toString());
    const list = await admin.purchasing.listPayments({ supplierId: supplier.id });
    expect(list.items.find((x) => x.purchaseInvoiceId === purchase.id)?.voidedAt).not.toBeNull();
  });
});

describe("forma de pago del mecánico y comisión mínima (DEC-069)", () => {
  it("0 % ya no se vuelve «al 100 %»; el mínimo se cumple y se puede cambiar", async () => {
    const base = { name: `Aprendiz ${Date.now()}`, phone: "8000-0099", kind: "MECANICO" as const };
    await expect(admin.staff.save({ ...base, commissionRate: null })).rejects.toThrow("porcentaje");
    await expect(admin.staff.save({ ...base, commissionRate: "0.1000" })).rejects.toThrow("mínima");
    await expect(admin.staff.save({ ...base, commissionRate: "1" })).rejects.toThrow("menor que 100");
    await expect(admin.staff.save({ ...base, commissionRate: "0.5000", fullRate: true })).rejects.toThrow();
    const ok = await admin.staff.save({ ...base, commissionRate: "0.2000" });
    expect(ok.fullRate).toBe(false);
    const full = await admin.staff.save({ ...base, name: `${base.name} B`, fullRate: true });
    expect(full.fullRate).toBe(true);
    expect(full.commissionRate).toBeNull();
    // La base también lo impide (aunque alguien se salte la API).
    await expect(db.staff.create({ data: { name: "Sin pago", phone: "8000-0098", kind: "MECANICO" } })).rejects.toThrow();
    await expect(db.staff.create({ data: { name: "Muy poco", phone: "8000-0097", kind: "MECANICO", commissionRate: "0.0500" } })).rejects.toThrow();
    // Se cambia el mínimo (desde la 9i, en Ajustes → Taller) y vale desde ya.
    await admin.settings.save({ section: "taller", values: { comisionMinima: "0.3000" }, confirmPassword: OWNER.password });
    await expect(admin.staff.save({ ...base, id: ok.id, commissionRate: "0.2500" })).rejects.toThrow("30");
    await admin.settings.save({ section: "taller", values: { comisionMinima: "0.2000" }, confirmPassword: OWNER.password });
    expect(await admin.staff.commissionMin()).toBe("0.2000");
  });
});
