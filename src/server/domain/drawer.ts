import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { fail } from "~/server/api/errors";
import { verifyPassword } from "~/server/auth/password";
import { type SessionUser } from "~/server/auth/session";
import { type Prisma } from "~/server/db";
import { cashSummary, expectedCash, requireOpenCash } from "~/server/domain/cash";
import { todayInManagua, zOptText } from "~/server/domain/constants";
import { D, ZERO } from "~/server/domain/money";

/**
 * DEC-067 — ¿Hay en la gaveta el efectivo que se quiere sacar?
 *
 * Cada salida de efectivo (retiro, adelanto, pago a mecánicos, pago a proveedor
 * de CAJA, reembolsos, dinero para un viaje) pregunta primero cuánto DEBERÍA haber
 * en la gaveta (lo mismo que calcula el arqueo). Si no alcanza:
 *
 *   1. La API responde con DrawerShortError (cuánto hay, cuánto se pide, cuánto falta).
 *   2. La pantalla abre una ventana: un DUEÑO escribe su usuario y contraseña y dice
 *      de dónde sale lo que falta (de su bolsa u otro lado).
 *   3. La misma operación se repite con `drawerCover`: en la MISMA transacción se
 *      registra el aporte (cash_injection) por lo que falta y luego la salida.
 *
 * Así la caja nunca queda «en negativo» y queda escrito quién puso el dinero y para qué.
 * La clave se pide aunque quien está en la computadora ya sea dueño: es una firma.
 */
type Tx = Prisma.TransactionClient;

/** Número fijo del candado «salidas de la gaveta» (pg_advisory_xact_lock). */
const DRAWER_LOCK_KEY = 67_067;

export const zDrawerCover = z
  .object({
    username: z.string().trim().min(1, "Escriba el usuario del dueño"),
    password: z.string().min(1, "Escriba la contraseña"),
    /** DUENO = de la bolsa del dueño; OTRO = se explica en notes. */
    source: z.enum(["DUENO", "OTRO"]).default("DUENO"),
    notes: zOptText(200),
  })
  .optional();
export type DrawerCover = z.infer<typeof zDrawerCover>;

/** Lo que la pantalla necesita para explicar el faltante (va en error.data.drawerShort). */
export type DrawerShort = {
  currency: "NIO" | "USD";
  available: string;
  needed: string;
  missing: string;
  purpose: string;
};

export class DrawerShortError extends TRPCError {
  readonly drawerShort: DrawerShort;
  constructor(info: DrawerShort) {
    const c = info.currency === "USD" ? "US$" : "C$";
    super({
      code: "CONFLICT",
      message:
        `En la gaveta debería haber ${c} ${info.available} y se quiere sacar ${c} ${info.needed}: faltan ${c} ${info.missing}. ` +
        "Para seguir, un dueño debe autorizar de dónde sale lo que falta.",
    });
    this.drawerShort = info;
  }
}

/**
 * Usuario y contraseña de un DUEÑO activo. Devuelve su id de usuario.
 * (Distinto de resolveAuthorizer: aquí la clave se pide SIEMPRE.)
 */
export async function verifyOwner(tx: Tx, who: { username: string; password: string }) {
  const found = await tx.appUser.findFirst({
    where: { username: { equals: who.username.trim(), mode: "insensitive" }, active: true },
    include: { staff: true },
  });
  const ok = found ? await verifyPassword(who.password, found.passwordHash) : false;
  if (!found || !ok) throw fail("Usuario o contraseña del dueño incorrectos.", "FORBIDDEN");
  if (found.staff?.kind !== "DUENO" || !found.staff.active) {
    throw fail(`${found.username} no es dueño: solo un dueño autoriza poner dinero en la caja.`, "FORBIDDEN");
  }
  return found.id;
}

/**
 * Llamar ANTES de registrar una salida de efectivo de la gaveta, dentro de su transacción.
 * Si alcanza, no hace nada. Si no alcanza: sin `cover` lanza DrawerShortError; con `cover`
 * verifica al dueño y registra el aporte por lo que falta.
 */
export async function ensureDrawerCash(
  tx: Tx,
  user: SessionUser,
  need: {
    amount: Prisma.Decimal.Value;
    /** Para qué es la salida: queda escrito en el aporte («Adelanto a Pedro»). */
    purpose: string;
    currency?: "NIO" | "USD";
    exchangeRate?: Prisma.Decimal.Value | null;
  },
  cover?: DrawerCover,
) {
  const amount = D(need.amount);
  if (amount.lte(0)) return null;
  const currency = need.currency ?? "NIO";
  await requireOpenCash(tx);
  // Dos salidas al mismo tiempo no pueden usar los mismos córdobas: se ponen en fila con
  // un candado de la transacción (se suelta solo al terminar). No se usa FOR UPDATE sobre
  // cash_session porque requireOpenCash ya la tomó FOR SHARE: dos transacciones subiendo
  // de SHARE a UPDATE al mismo tiempo se bloquean una a la otra (deadlock).
  await tx.$queryRaw`SELECT 1 AS ok FROM pg_advisory_xact_lock(${DRAWER_LOCK_KEY}::bigint)`;
  const session = await tx.cashSession.findFirst({ where: { closedAt: null } });
  if (!session) throw fail("La caja está cerrada. Ábrala antes de sacar dinero.", "CONFLICT");

  const summary = await cashSummary(tx, todayInManagua());
  const expected = expectedCash({ nio: D(session.openingNio), usd: D(session.openingUsd) }, summary);
  const available = currency === "USD" ? expected.usd : expected.nio;
  if (available.gte(amount)) return null;

  const missing = amount.minus(available.gt(0) ? available : ZERO);
  const info: DrawerShort = {
    currency,
    available: available.toFixed(2),
    needed: amount.toFixed(2),
    missing: missing.toFixed(2),
    purpose: need.purpose,
  };
  if (!cover) throw new DrawerShortError(info);

  const ownerId = await verifyOwner(tx, cover);
  if (cover.source === "OTRO" && !cover.notes) throw fail("Escriba de dónde salió el dinero que se puso en la caja.");
  if (currency === "USD" && !need.exchangeRate) throw fail("Falta el tipo de cambio del dólar.");
  return tx.cashInjection.create({
    data: {
      amount: missing,
      currency,
      exchangeRate: currency === "USD" ? need.exchangeRate : null,
      source: cover.source,
      purpose: need.purpose.slice(0, 200),
      notes: cover.notes ?? null,
      authorizedByUserId: ownerId,
      registeredByUserId: user.id,
    },
  });
}
