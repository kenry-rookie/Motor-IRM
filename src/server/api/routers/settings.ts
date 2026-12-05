import { z } from "zod";

import { fail } from "~/server/api/errors";
import { createTRPCRouter, permissionProcedure, protectedProcedure } from "~/server/api/trpc";
import { verifyPassword } from "~/server/auth/password";
import { type Prisma } from "~/server/db";
import {
  getSettings,
  LOGO_MAX_BYTES,
  LOGO_TYPES,
  logoDataUrl,
  logoTypeOf,
  lowStock,
  readSection,
  SECTION_KEYS,
  type SettingSection,
  SETTINGS,
  writeSection,
  zSettingsCobros,
  zSettingsImpresion,
  zSettingsInventario,
  zSettingsNegocio,
  zSettingsTaller,
} from "~/server/domain/settings";

/**
 * DEC-070 — Ajustes del negocio. Solo un dueño (permiso «ajustes.gestionar») los
 * ve y los cambia; cada sección se guarda por separado y pide la contraseña de
 * quien guarda, como «Permisos por perfil» (DEC-050): una computadora abierta
 * no debe bastar para cambiar el nombre del negocio o la comisión mínima.
 *
 * `general` y `printing` los lee cualquiera con sesión: Caja necesita el tipo de
 * cambio sugerido, Inventario el «poco stock» y los comprobantes los datos del
 * negocio. No traen nada que el encargado no vea ya en papel.
 */
const manage = permissionProcedure("ajustes.gestionar");
const zConfirm = z.string().min(1, "Escriba su contraseña para guardar");

async function confirmOwnPassword(tx: Prisma.TransactionClient, userId: number, password: string) {
  const me = await tx.appUser.findUniqueOrThrow({ where: { id: userId } });
  if (!(await verifyPassword(password, me.passwordHash))) {
    throw fail("La contraseña no es correcta; no se guardó nada.", "FORBIDDEN");
  }
}

const zSave = z.discriminatedUnion("section", [
  z.object({ section: z.literal("negocio"), values: zSettingsNegocio, confirmPassword: zConfirm }),
  z.object({ section: z.literal("cobros"), values: zSettingsCobros, confirmPassword: zConfirm }),
  z.object({ section: z.literal("taller"), values: zSettingsTaller, confirmPassword: zConfirm }),
  z.object({ section: z.literal("inventario"), values: zSettingsInventario, confirmPassword: zConfirm }),
  z.object({ section: z.literal("impresion"), values: zSettingsImpresion, confirmPassword: zConfirm }),
]);

/** Quién cambió por última vez algo de la sección, y cuándo (null = nunca: valores por defecto). */
type Changed = { at: Date; by: string | null } | null;

export const settingsRouter = createTRPCRouter({
  /** Lo que usan las pantallas de todos los días. */
  general: protectedProcedure.query(async ({ ctx }) => {
    const s = await getSettings(ctx.db, ["tipo_cambio_sugerido"]);
    return { suggestedRate: s.tipo_cambio_sugerido, lowStock: await lowStock(ctx.db) };
  }),

  /** Datos del negocio, forma del papel y logo, para los comprobantes impresos. */
  printing: protectedProcedure.query(async ({ ctx }) => {
    const raw = await getSettings(ctx.db, [...SECTION_KEYS.negocio, ...SECTION_KEYS.impresion]);
    return {
      business: readSection.negocio(raw),
      print: readSection.impresion(raw),
      logo: await logoDataUrl(ctx.db),
    };
  }),

  /** Todo lo de la pantalla Ajustes, sección por sección, con quién la cambió. */
  get: manage.query(async ({ ctx }) => {
    const rows = await ctx.db.appSetting.findMany({ include: { updatedBy: { select: { username: true } } } });
    const byKey = new Map(rows.map((r) => [r.key, r]));
    const raw = Object.fromEntries(
      (Object.keys(SETTINGS) as (keyof typeof SETTINGS)[]).map((k) => [k, byKey.get(k)?.value ?? SETTINGS[k]]),
    ) as Record<keyof typeof SETTINGS, string>;
    const changed = (section: SettingSection): Changed => {
      const mine = SECTION_KEYS[section].map((k) => byKey.get(k)).filter((r) => r?.updatedByUserId != null);
      const last = mine.sort((a, b) => b!.updatedAt.getTime() - a!.updatedAt.getTime())[0];
      return last ? { at: last.updatedAt, by: last.updatedBy?.username ?? null } : null;
    };
    const logo = await ctx.db.appLogo.findUnique({ where: { id: 1 }, include: { updatedBy: { select: { username: true } } } });
    return {
      negocio: { values: readSection.negocio(raw), changed: changed("negocio") },
      cobros: { values: readSection.cobros(raw), changed: changed("cobros") },
      taller: { values: readSection.taller(raw), changed: changed("taller") },
      inventario: { values: readSection.inventario(raw), changed: changed("inventario") },
      impresion: { values: readSection.impresion(raw), changed: changed("impresion") },
      logo: {
        dataUrl: await logoDataUrl(ctx.db),
        bytes: logo?.data?.length ?? 0,
        changed: logo?.updatedByUserId != null ? { at: logo.updatedAt, by: logo.updatedBy?.username ?? null } : null,
      },
    };
  }),

  /** Guarda UNA sección (todas sus claves juntas). */
  save: manage.input(zSave).mutation(({ ctx, input }) =>
    ctx.db.$transaction(async (tx) => {
      await confirmOwnPassword(tx, ctx.user.id, input.confirmPassword);
      const values: Record<string, string> =
        input.section === "negocio"
          ? writeSection.negocio(input.values)
          : input.section === "cobros"
            ? writeSection.cobros(input.values)
            : input.section === "taller"
              ? writeSection.taller(input.values)
              : input.section === "inventario"
                ? writeSection.inventario(input.values)
                : writeSection.impresion(input.values);
      const now = new Date();
      for (const [key, value] of Object.entries(values)) {
        await tx.appSetting.upsert({
          where: { key },
          create: { key, value, updatedByUserId: ctx.user.id, updatedAt: now },
          update: { value, updatedByUserId: ctx.user.id, updatedAt: now },
        });
      }
      return { section: input.section, saved: Object.keys(values).length };
    }),
  ),

  /** Sube el logo (PNG o JPG, hasta 200 KB). Reemplaza el anterior. */
  saveLogo: manage
    .input(
      z.object({
        mimeType: z.enum(LOGO_TYPES, { message: "El logo debe ser una imagen PNG o JPG." }),
        /** El archivo en base64 (sin «data:…;base64,»). */
        base64: z.string().max(Math.ceil((LOGO_MAX_BYTES * 4) / 3) + 8, "El logo pesa más de 200 KB. Achíquelo y vuelva a subirlo."),
        confirmPassword: zConfirm,
      }),
    )
    .mutation(({ ctx, input }) =>
      ctx.db.$transaction(async (tx) => {
        await confirmOwnPassword(tx, ctx.user.id, input.confirmPassword);
        const data = Buffer.from(input.base64, "base64");
        if (data.length === 0) throw fail("El archivo del logo está vacío.");
        if (data.length > LOGO_MAX_BYTES) throw fail("El logo pesa más de 200 KB. Achíquelo y vuelva a subirlo.");
        const real = logoTypeOf(data);
        if (!real) throw fail("Ese archivo no es una imagen PNG ni JPG.");
        const row = { mimeType: real, data: new Uint8Array(data), updatedByUserId: ctx.user.id, updatedAt: new Date() };
        await tx.appLogo.upsert({ where: { id: 1 }, create: { id: 1, ...row }, update: row });
        return { bytes: data.length, mimeType: real };
      }),
    ),

  /** Quita el logo: la fila queda sin imagen y recuerda quién lo quitó. */
  removeLogo: manage.input(z.object({ confirmPassword: zConfirm })).mutation(({ ctx, input }) =>
    ctx.db.$transaction(async (tx) => {
      await confirmOwnPassword(tx, ctx.user.id, input.confirmPassword);
      const row = { mimeType: null, data: null, updatedByUserId: ctx.user.id, updatedAt: new Date() };
      await tx.appLogo.upsert({ where: { id: 1 }, create: { id: 1, ...row }, update: row });
      return { removed: true };
    }),
  ),
});

