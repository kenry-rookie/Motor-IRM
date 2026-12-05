import { z } from "zod";

import { fail } from "~/server/api/errors";
import { createTRPCRouter, permissionProcedure } from "~/server/api/trpc";
import { requireOpenCash } from "~/server/domain/cash";
import { dayToDate, STAFF_KINDS, todayInManagua, zDay, zId, zOptText, zPhone, zPositiveMoney, zRate, zText } from "~/server/domain/constants";
import { totalOf, unpaidCommissions, unsettledAdvances } from "~/server/domain/commission";
import { D } from "~/server/domain/money";
import { ensureDrawerCash, zDrawerCover } from "~/server/domain/drawer";
import { minCommission } from "~/server/domain/settings";
import { type DbClient, type Prisma } from "~/server/db";

/**
 * API-018 — staff, mechanics' pay (commissions − advances), cash withdrawals.
 *
 * DEC-030: the pay period is the days the mechanic actually worked (not a fixed
 * week). A payout takes every delivered, unpaid order up to its end date —
 * including late ones from earlier periods (BR-104) — and every unsettled advance.
 */
const zChangeReason = z
  .string()
  .trim()
  .min(5, "Escriba el motivo del cambio (mínimo 5 letras).")
  .max(200, "El motivo es muy largo (máximo 200 letras).");

const view = permissionProcedure("personal.ver");
const pay = permissionProcedure("personal.pagos");

const dayEnd = (day: string) => new Date(new Date(`${day}T00:00:00-06:00`).getTime() + 86_400_000);

export const staffRouter = createTRPCRouter({
  list: view
    .input(
      z
        .object({
          includeInactive: z.boolean().default(false),
          /** Only people who can be the responsible of an order (DEC-041). */
          onlyRepairers: z.boolean().default(false),
        })
        .default({}),
    )
    .query(({ ctx, input }) =>
      ctx.db.staff.findMany({
        where: { active: input.includeInactive ? undefined : true, canRepair: input.onlyRepairers ? true : undefined },
        orderBy: [{ kind: "asc" }, { name: "asc" }],
        include: { appUser: { select: { id: true, username: true } } },
      }),
    ),

  /**
   * DEC-041 / DEC-069: who the person is (owner, mechanic, manager), whether they
   * repair motorcycles, and how a MECHANIC is paid — one of two, never "nothing":
   *   fullRate = true   «al 100 %»: keeps all his labor, not paid by the system (no rate).
   *   commissionRate    a share of the labor (0.60 = 60 %), at least the minimum of
   *                     Ajustes (comision_minima, 20 %) and less than 100 %.
   * Before 9h a blank or 0 rate silently meant «al 100 %» (Kenry, 02-dic).
   * An owner never has a rate; a manager may have one only if he repairs.
   */
  save: permissionProcedure("admin.usuarios")
    .input(
      z.object({
        id: zId.optional(),
        name: zText(100),
        phone: zPhone,
        kind: z.enum(STAFF_KINDS).default("MECANICO"),
        canRepair: z.boolean().optional(),
        commissionRate: zRate.nullish(),
        fullRate: z.boolean().default(false),
        active: z.boolean().default(true),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const rate = input.commissionRate ? D(input.commissionRate) : null;
      const canRepair = input.canRepair ?? input.kind !== "ENCARGADO";
      if (input.kind === "DUENO" && rate) throw fail("Un dueño no cobra comisión.");
      if (input.fullRate && input.kind !== "MECANICO") throw fail("Solo un mecánico puede ir «al 100 %».");
      if (input.fullRate && rate) throw fail("Al 100 % no lleva porcentaje: quite el porcentaje o desmarque «al 100 %».");
      if (rate) {
        if (rate.gte(1)) throw fail("El porcentaje debe ser menor que 100 %. Para el 100 % marque «Va al 100 %».");
        const min = await minCommission(ctx.db);
        if (rate.lt(min)) throw fail(`La comisión mínima es ${min.times(100).toFixed(0)} % (se cambia en Ajustes).`);
        if (input.kind === "ENCARGADO" && !canRepair) throw fail("Un encargado que no repara motos no lleva comisión.");
      }
      if (input.kind === "MECANICO" && !input.fullRate && !rate) {
        throw fail("Escriba el porcentaje de comisión del mecánico, o marque «Va al 100 %».");
      }
      const data = {
        name: input.name,
        phone: input.phone,
        kind: input.kind,
        canRepair,
        commissionRate: input.kind === "DUENO" ? null : rate,
        fullRate: input.kind === "MECANICO" && input.fullRate,
        active: input.active,
      };
      return input.id ? ctx.db.staff.update({ where: { id: input.id }, data }) : ctx.db.staff.create({ data });
    }),

  /** DEC-069: la comisión mínima de Ajustes (para mostrarla y validar en el formulario). */
  commissionMin: view.query(async ({ ctx }) => (await minCommission(ctx.db)).toFixed(4)),

  /**
   * Cambia la comisión mínima. Solo vale para lo que se guarde desde ahora: un
   * mecánico que ya tenía menos conserva su porcentaje hasta que lo editen.
   */
  setCommissionMin: permissionProcedure("admin.usuarios")
    .input(z.object({ rate: zRate }))
    .mutation(({ ctx, input }) => {
      if (D(input.rate).gte(1)) throw fail("La comisión mínima debe ser menor que 100 %.");
      return ctx.db.appSetting.upsert({
        where: { key: "comision_minima" },
        create: { key: "comision_minima", value: D(input.rate).toFixed(4), updatedByUserId: ctx.user.id },
        update: { value: D(input.rate).toFixed(4), updatedByUserId: ctx.user.id, updatedAt: new Date() },
      });
    }),

  /** What the mechanic has earned and not been paid yet, minus advances. */
  pending: view.input(z.object({ staffId: zId, until: zDay.optional() })).query(({ ctx, input }) =>
    ctx.db.$transaction(async (tx) => {
      const until = input.until ? dayEnd(input.until) : undefined;
      const orders = await unpaidCommissions(tx, input.staffId, until);
      const advances = await unsettledAdvances(tx, input.staffId, until);
      const commission = totalOf(orders);
      const advanced = totalOf(advances);
      return { orders, advances, commission, advanced, net: commission.minus(advanced) };
    }),
  ),

  /** BR-103: an advance can't exceed what the mechanic has already earned and not received. */
  giveAdvance: pay
    .input(z.object({ staffId: zId, amount: zPositiveMoney, drawerCover: zDrawerCover }))
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        await requireOpenCash(tx);
        await tx.$queryRaw`SELECT id FROM staff WHERE id = ${input.staffId} FOR UPDATE`;
        const available = totalOf(await unpaidCommissions(tx, input.staffId)).minus(
          totalOf(await unsettledAdvances(tx, input.staffId)),
        );
        if (D(input.amount).gt(available)) {
          throw fail(`Solo tiene C$ ${available.toFixed(2)} ganados sin cobrar; no se puede adelantar más.`);
        }
        const person = await tx.staff.findUniqueOrThrow({ where: { id: input.staffId }, select: { name: true } });
        await ensureDrawerCash(tx, ctx.user, { amount: input.amount, purpose: `Adelanto a ${person.name}` }, input.drawerCover);
        return tx.staffAdvance.create({
          data: { staffId: input.staffId, amount: input.amount, givenByUserId: ctx.user.id },
        });
      }),
    ),

  /** Creates the payout for the period and attaches orders and advances to it. */
  createPayout: pay
    .input(z.object({ staffId: zId, periodStart: zDay, periodEnd: zDay, markPaid: z.boolean().default(true), drawerCover: zDrawerCover }))
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        if (input.periodEnd < input.periodStart) throw fail("El fin del periodo es antes del inicio.");
        if (input.markPaid) await requireOpenCash(tx);
        await tx.$queryRaw`SELECT id FROM staff WHERE id = ${input.staffId} FOR UPDATE`;
        const until = dayEnd(input.periodEnd);
        const orders = await unpaidCommissions(tx, input.staffId, until);
        const advances = await unsettledAdvances(tx, input.staffId, until);
        if (orders.length === 0 && advances.length === 0) throw fail("No hay comisiones ni adelantos pendientes.");
        if (input.markPaid) {
          // Lo que sale de la gaveta: comisiones − adelantos (si es positivo).
          const net = totalOf(orders).minus(totalOf(advances));
          const person = await tx.staff.findUniqueOrThrow({ where: { id: input.staffId }, select: { name: true } });
          await ensureDrawerCash(tx, ctx.user, { amount: net, purpose: `Pago a ${person.name}` }, input.drawerCover);
        }
        const today = todayInManagua();
        const payout = await tx.staffPayout.create({
          data: {
            staffId: input.staffId,
            periodStart: dayToDate(input.periodStart),
            periodEnd: dayToDate(input.periodEnd),
            paidOn: input.markPaid ? dayToDate(today < input.periodStart ? input.periodStart : today) : null,
            paidByUserId: input.markPaid ? ctx.user.id : null,
          },
        });
        await tx.serviceOrder.updateMany({
          where: { id: { in: orders.map((o) => o.serviceOrderId) } },
          data: { staffPayoutId: payout.id },
        });
        await tx.staffAdvance.updateMany({
          where: { id: { in: advances.map((a) => a.id) } },
          data: { staffPayoutId: payout.id },
        });
        const commission = totalOf(orders);
        const advanced = totalOf(advances);
        return { payout, orders, advances, commission, advanced, net: commission.minus(advanced) };
      }),
    ),

  markPayoutPaid: pay.input(z.object({ staffPayoutId: zId, drawerCover: zDrawerCover })).mutation(({ ctx, input }) =>
    ctx.db.$transaction(async (tx) => {
      await requireOpenCash(tx);
      const payout = await tx.staffPayout.findUniqueOrThrow({ where: { id: input.staffPayoutId }, include: { staff: { select: { name: true } } } });
      if (payout.paidOn) throw fail("Ese pago ya está marcado como pagado.");
      await ensureDrawerCash(tx, ctx.user, { amount: await payoutNet(tx, payout.id), purpose: `Pago a ${payout.staff.name}` }, input.drawerCover);
      return tx.staffPayout.update({
        where: { id: input.staffPayoutId },
        data: { paidOn: dayToDate(todayInManagua()), paidByUserId: ctx.user.id },
      });
    }),
  ),

  payouts: view.input(z.object({ staffId: zId })).query(({ ctx, input }) =>
    ctx.db.staffPayout.findMany({
      where: { staffId: input.staffId },
      orderBy: { periodStart: "desc" },
      include: { advances: true, serviceOrders: { select: { id: true } }, paidBy: { select: { username: true } } },
      take: 52,
    }),
  ),

  // ---- Cash withdrawals (DEC-007, DEC-060) ------------------------------------------
  /** Withdrawals of a range (voided ones too, marked), newest first. */
  cashWithdrawals: view
    .input(z.object({ from: zDay.optional(), to: zDay.optional(), includeVoided: z.boolean().default(true) }).default({}))
    .query(({ ctx, input }) =>
      ctx.db.cashWithdrawal.findMany({
        where: {
          withdrawnOn: {
            gte: input.from ? dayToDate(input.from) : undefined,
            lte: input.to ? dayToDate(input.to) : undefined,
          },
          voidedAt: input.includeVoided ? undefined : null,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: {
          reason: true,
          withdrawnBy: userName,
          voidedBy: userName,
          _count: { select: { changes: true } },
        },
        take: 500,
      }),
    ),

  /** One withdrawal with its log of edits and void (detail window). */
  withdrawal: view.input(z.object({ id: zId })).query(async ({ ctx, input }) => {
    const w = await ctx.db.cashWithdrawal.findUnique({
      where: { id: input.id },
      include: {
        reason: true,
        withdrawnBy: userName,
        voidedBy: userName,
        changes: { orderBy: [{ changedAt: "desc" }, { id: "desc" }], include: { changedBy: userName } },
      },
    });
    if (!w) throw fail("Ese retiro no existe.", "NOT_FOUND");
    return { ...w, ...(await withdrawalRights(ctx, w)) };
  }),

  withdrawCash: permissionProcedure("caja.retiros")
    .input(z.object({ cashWithdrawalReasonId: zId, amount: zPositiveMoney, description: zOptText(200), drawerCover: zDrawerCover }))
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        await requireOpenCash(tx);
        const reason = await tx.cashWithdrawalReason.findUnique({ where: { id: input.cashWithdrawalReasonId } });
        if (!reason?.active) throw fail("Ese motivo de retiro no existe o está desactivado.");
        await ensureDrawerCash(tx, ctx.user, { amount: input.amount, purpose: `Retiro: ${reason.name}` }, input.drawerCover);
        return tx.cashWithdrawal.create({
          data: {
            cashWithdrawalReasonId: input.cashWithdrawalReasonId,
            amount: input.amount,
            description: input.description ?? null,
            withdrawnByUserId: ctx.user.id,
          },
        });
      }),
    ),

  /**
   * DEC-060 — Fix a withdrawal (wrong amount, reason or detail). Who: an
   * administrator (caja.corregir) any day; the person who registered it, only
   * today while the cash is open. Always with a reason; it goes to the log.
   * If that day's cash was already closed, the arqueo shows «se registró dinero
   * después del cierre» until an administrator corrects the closing.
   */
  updateWithdrawal: permissionProcedure("caja.retiros")
    .input(
      z.object({
        id: zId,
        cashWithdrawalReasonId: zId,
        amount: zPositiveMoney,
        description: zOptText(200),
        reason: zChangeReason,
        drawerCover: zDrawerCover,
      }),
    )
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        const w = await lockWithdrawal(tx, input.id);
        const rights = await withdrawalRights({ ...ctx, db: tx }, w);
        if (!rights.canEdit) throw fail(rights.blockedReason ?? "No puede cambiar este retiro.", "FORBIDDEN");
        if (!rights.isAdmin) await requireOpenCash(tx);
        const newReason = await tx.cashWithdrawalReason.findUnique({ where: { id: input.cashWithdrawalReasonId } });
        if (!newReason) throw fail("Ese motivo de retiro no existe.");
        const before = withdrawalSnapshot(w);
        const data = {
          cashWithdrawalReasonId: input.cashWithdrawalReasonId,
          amount: D(input.amount),
          description: input.description ?? null,
        };
        const after = withdrawalSnapshot({ ...w, ...data });
        if (JSON.stringify(before) === JSON.stringify(after)) throw fail("No cambió nada: el retiro ya tiene esos datos.");
        // Si hoy se sacó MÁS de lo registrado, esa diferencia también sale de la gaveta de hoy.
        const more = data.amount.minus(w.amount);
        if (more.gt(0) && w.withdrawnOn.toISOString().slice(0, 10) === todayInManagua()) {
          await ensureDrawerCash(tx, ctx.user, { amount: more, purpose: `Corrección del retiro RT-${w.id}` }, input.drawerCover);
        }
        const updated = await tx.cashWithdrawal.update({ where: { id: w.id }, data });
        await tx.cashWithdrawalChange.create({
          data: { cashWithdrawalId: w.id, action: "EDICION", changedByUserId: ctx.user.id, reason: input.reason, before, after },
        });
        return updated;
      }),
    ),

  /** DEC-060 — Void a withdrawal (registered by mistake): it stays listed, crossed out, and stops counting. */
  voidWithdrawal: permissionProcedure("caja.retiros")
    .input(z.object({ id: zId, reason: zChangeReason }))
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        const w = await lockWithdrawal(tx, input.id);
        const rights = await withdrawalRights({ ...ctx, db: tx }, w);
        if (!rights.canEdit) throw fail(rights.blockedReason ?? "No puede anular este retiro.", "FORBIDDEN");
        if (!rights.isAdmin) await requireOpenCash(tx);
        const data = { voidedAt: new Date(), voidedByUserId: ctx.user.id, voidReason: input.reason };
        const updated = await tx.cashWithdrawal.update({ where: { id: w.id }, data });
        await tx.cashWithdrawalChange.create({
          data: {
            cashWithdrawalId: w.id,
            action: "ANULACION",
            changedByUserId: ctx.user.id,
            reason: input.reason,
            before: withdrawalSnapshot(w),
            after: withdrawalSnapshot(updated),
          },
        });
        return updated;
      }),
    ),
});

const userName = { select: { username: true, staff: { select: { name: true } } } } as const;

async function lockWithdrawal(tx: Prisma.TransactionClient, id: number) {
  await tx.$queryRaw`SELECT id FROM cash_withdrawal WHERE id = ${id} FOR UPDATE`;
  const w = await tx.cashWithdrawal.findUnique({ where: { id } });
  if (!w) throw fail("Ese retiro no existe.", "NOT_FOUND");
  return w;
}

/** What goes to the log (cash_withdrawal_change): the fields that can change. */
function withdrawalSnapshot(w: {
  cashWithdrawalReasonId: number;
  amount: Prisma.Decimal;
  description: string | null;
  voidedAt: Date | null;
  voidReason: string | null;
}) {
  return {
    cashWithdrawalReasonId: w.cashWithdrawalReasonId,
    amount: D(w.amount).toFixed(2),
    description: w.description,
    voidedAt: w.voidedAt?.toISOString() ?? null,
    voidReason: w.voidReason,
  };
}

/**
 * Who can fix a withdrawal: an administrator (caja.corregir) any day; the
 * person who registered it, today, while today's cash is open.
 */
async function withdrawalRights(
  ctx: { db: DbClient | Prisma.TransactionClient; user: { id: number; permissions: Set<string> } },
  w: { withdrawnByUserId: number; withdrawnOn: Date; voidedAt: Date | null },
) {
  const isAdmin = ctx.user.permissions.has("caja.corregir");
  if (w.voidedAt) return { isAdmin, canEdit: false, blockedReason: "El retiro está anulado: ya no se cambia." };
  if (isAdmin) return { isAdmin, canEdit: true, blockedReason: null };
  const today = todayInManagua();
  if (w.withdrawnByUserId !== ctx.user.id)
    return { isAdmin, canEdit: false, blockedReason: "Solo quien registró el retiro (o un administrador) puede cambiarlo." };
  if (w.withdrawnOn.toISOString().slice(0, 10) !== today)
    return { isAdmin, canEdit: false, blockedReason: "El retiro es de otro día: solo un administrador puede cambiarlo." };
  const open = await ctx.db.cashSession.findFirst({ where: { closedAt: null, businessDay: dayToDate(today) }, select: { id: true } });
  if (!open) return { isAdmin, canEdit: false, blockedReason: "La caja de hoy ya se cerró: solo un administrador puede cambiar el retiro." };
  return { isAdmin, canEdit: true, blockedReason: null };
}

/** Lo que salió de la gaveta en un pago a mecánico: comisiones de sus órdenes − adelantos (igual que v_money_movement). */
async function payoutNet(tx: Prisma.TransactionClient, payoutId: number) {
  const [r] = await tx.$queryRaw<{ net: Prisma.Decimal }[]>`
    SELECT greatest(
             (SELECT coalesce(sum(round(lab.labor * so.applied_commission_rate, 2)), 0)
                FROM service_order so
               CROSS JOIN LATERAL (
                     SELECT coalesce(sum(l.quantity * l.unit_price - l.discount_amount), 0) AS labor
                       FROM sale_invoice si JOIN sale_invoice_line l ON l.sale_invoice_id = si.id
                      WHERE si.service_order_id = so.id AND l.line_type = 'MANO_OBRA') lab
               WHERE so.staff_payout_id = ${payoutId} AND so.applied_commission_rate IS NOT NULL)
           - (SELECT coalesce(sum(a.amount), 0) FROM staff_advance a WHERE a.staff_payout_id = ${payoutId}),
           0) AS net`;
  return D(r?.net ?? 0);
}
