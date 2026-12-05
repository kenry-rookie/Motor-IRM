import { z } from "zod";

import { type DbClient, type Prisma } from "~/server/db";
import { zRate } from "~/server/domain/constants";
import { D, type Dec } from "~/server/domain/money";

/**
 * Ajustes del negocio (DEC-070; tabla app_setting de la 9h): valores que el
 * dueño cambia desde la pantalla Ajustes sin tocar el código. Cada clave tiene
 * aquí su valor por defecto: si la fila no existe, el sistema funciona igual
 * que antes de que existiera la pantalla.
 */
type Db = DbClient | Prisma.TransactionClient;

export const SETTINGS = {
  // 1. Datos del negocio (antes fijos en src/lib/business.ts, DEC-053)
  negocio_nombre: "Motoservicios y Repuestos Rivera",
  negocio_descripcion: "Repuestos, accesorios, lubricantes y taller de motos",
  negocio_direccion: "Managua, Nicaragua",
  negocio_telefonos: "2250-0000 · 8888-0000",
  negocio_mensaje_pie: "¡Gracias por su preferencia!",
  // 2. Cobros: vacío = sin sugerencia (se usa el último tipo de cambio escrito en esa computadora)
  tipo_cambio_sugerido: "",
  // 3. Taller: porcentaje mínimo de comisión de un mecánico (Kenry, 02-dic: 20 %, por si es aprendiz)
  comision_minima: "0.20",
  // 4. Inventario: de 1 a N unidades es «poco stock»
  poco_stock: "2",
  // 6. Impresión de comprobantes (DEC-072). Por defecto, hoja carta con 12 mm de margen, como antes.
  impresion_ancho_mm: "216",
  /** "auto" = rollo térmico (el largo es el del comprobante). */
  impresion_largo_mm: "279",
  impresion_margen_mm: "12",
  impresion_letra: "normal",
  impresion_ver_logo: "si",
  impresion_ver_nombre: "si",
  impresion_ver_direccion: "si",
  impresion_ver_telefonos: "si",
  impresion_ver_cliente: "si",
  impresion_ver_atendio: "si",
  impresion_ver_pie: "si",
} as const;
export type SettingKey = keyof typeof SETTINGS;

/** Qué claves guarda cada sección de la pantalla (cada una se guarda por separado). */
export const SECTION_KEYS = {
  negocio: ["negocio_nombre", "negocio_descripcion", "negocio_direccion", "negocio_telefonos", "negocio_mensaje_pie"],
  cobros: ["tipo_cambio_sugerido"],
  taller: ["comision_minima"],
  inventario: ["poco_stock"],
  impresion: [
    "impresion_ancho_mm",
    "impresion_largo_mm",
    "impresion_margen_mm",
    "impresion_letra",
    "impresion_ver_logo",
    "impresion_ver_nombre",
    "impresion_ver_direccion",
    "impresion_ver_telefonos",
    "impresion_ver_cliente",
    "impresion_ver_atendio",
    "impresion_ver_pie",
  ],
} as const satisfies Record<string, readonly SettingKey[]>;
export type SettingSection = keyof typeof SECTION_KEYS;
export const SETTING_SECTIONS = Object.keys(SECTION_KEYS) as SettingSection[];

/** Valor de una clave; el de por defecto si la fila no existe. */
export async function getSetting(db: Db, key: SettingKey): Promise<string> {
  const row = await db.appSetting.findUnique({ where: { key } });
  return row?.value ?? SETTINGS[key];
}

/** Varias claves en una sola consulta. */
export async function getSettings<K extends SettingKey>(db: Db, keys: readonly K[]): Promise<Record<K, string>> {
  const rows = await db.appSetting.findMany({ where: { key: { in: [...keys] } } });
  const found = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(keys.map((k) => [k, found.get(k) ?? SETTINGS[k]])) as Record<K, string>;
}

export async function minCommission(db: Db): Promise<Dec> {
  return D(await getSetting(db, "comision_minima"));
}

/** Entero dentro de [min, max]; si lo guardado no sirve, el de por defecto. */
function int(value: string, fallback: string, min: number, max: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : Number(fallback);
}

/** De 1 a este número de unidades es «poco stock» (búsqueda, Resumen y avisos). */
export async function lowStock(db: Db): Promise<number> {
  return int(await getSetting(db, "poco_stock"), SETTINGS.poco_stock, 1, 999);
}

// ---------------------------------------------------------------------
//  Lo que la pantalla muestra y guarda, sección por sección
// ---------------------------------------------------------------------

const text = (max: number, label: string) => z.string().trim().max(max, `${label}: máximo ${max} letras`);

export const zSettingsNegocio = z.object({
  nombre: text(80, "Nombre").min(1, "Escriba el nombre del negocio"),
  descripcion: text(120, "Qué vende"),
  direccion: text(150, "Dirección"),
  telefonos: text(80, "Teléfonos"),
  mensajePie: text(150, "Mensaje al pie"),
});

export const zSettingsCobros = z.object({
  /** Córdobas por dólar; vacío = sin sugerencia. */
  tipoCambio: z
    .string()
    .trim()
    .regex(/^(\d{1,4}(\.\d{1,4})?)?$/, "Escriba el tipo de cambio así: 36.62")
    .refine((v) => v === "" || (Number(v) >= 1 && Number(v) <= 1000), "El tipo de cambio debe estar entre 1 y 1000"),
});

export const zSettingsTaller = z.object({
  comisionMinima: zRate.refine((v) => D(v).lt(1), "La comisión mínima debe ser menor que 100 %."),
});

export const zSettingsInventario = z.object({
  pocoStock: z.number().int("Escriba un número entero").min(1, "Mínimo 1 unidad").max(999, "Máximo 999 unidades"),
});

export const PRINT_FONTS = ["pequena", "normal", "grande"] as const;
export const PRINT_SHOW = ["logo", "nombre", "direccion", "telefonos", "cliente", "atendio", "pie"] as const;
export type PrintShow = (typeof PRINT_SHOW)[number];

export const zSettingsImpresion = z
  .object({
    anchoMm: z.number().int("Ancho en milímetros enteros").min(40, "El papel más angosto es de 40 mm").max(300, "Máximo 300 mm de ancho"),
    /** null = rollo térmico: el largo es el del comprobante. */
    largoMm: z.number().int("Largo en milímetros enteros").min(50, "Mínimo 50 mm de largo").max(2000, "Máximo 2000 mm de largo").nullable(),
    margenMm: z.number().int("Margen en milímetros enteros").min(0, "El margen no puede ser negativo").max(30, "Máximo 30 mm de margen"),
    letra: z.enum(PRINT_FONTS),
    ver: z.object({ logo: z.boolean(), nombre: z.boolean(), direccion: z.boolean(), telefonos: z.boolean(), cliente: z.boolean(), atendio: z.boolean(), pie: z.boolean() }),
  })
  .refine((v) => v.anchoMm - 2 * v.margenMm >= 30, { message: "Con esos márgenes no queda espacio para escribir (deje al menos 30 mm).", path: ["margenMm"] });

export type SettingsNegocio = z.infer<typeof zSettingsNegocio>;
export type SettingsCobros = z.infer<typeof zSettingsCobros>;
export type SettingsTaller = z.infer<typeof zSettingsTaller>;
export type SettingsInventario = z.infer<typeof zSettingsInventario>;
export type SettingsImpresion = z.infer<typeof zSettingsImpresion>;

type Raw<S extends SettingSection> = Record<(typeof SECTION_KEYS)[S][number], string>;
const yes = (v: string) => v !== "no";
const yn = (b: boolean) => (b ? "si" : "no");

/** Lo guardado (texto) → lo que muestra la pantalla. */
export const readSection = {
  negocio: (r: Raw<"negocio">): SettingsNegocio => ({
    nombre: r.negocio_nombre,
    descripcion: r.negocio_descripcion,
    direccion: r.negocio_direccion,
    telefonos: r.negocio_telefonos,
    mensajePie: r.negocio_mensaje_pie,
  }),
  cobros: (r: Raw<"cobros">): SettingsCobros => ({ tipoCambio: r.tipo_cambio_sugerido }),
  taller: (r: Raw<"taller">): SettingsTaller => ({ comisionMinima: D(r.comision_minima).toFixed(4) }),
  inventario: (r: Raw<"inventario">): SettingsInventario => ({ pocoStock: int(r.poco_stock, SETTINGS.poco_stock, 1, 999) }),
  impresion: (r: Raw<"impresion">): SettingsImpresion => {
    const ancho = int(r.impresion_ancho_mm, SETTINGS.impresion_ancho_mm, 40, 300);
    const margen = int(r.impresion_margen_mm, SETTINGS.impresion_margen_mm, 0, 30);
    return {
      anchoMm: ancho,
      largoMm: r.impresion_largo_mm === "auto" ? null : int(r.impresion_largo_mm, SETTINGS.impresion_largo_mm, 50, 2000),
      margenMm: ancho - 2 * margen >= 30 ? margen : 0,
      letra: (PRINT_FONTS as readonly string[]).includes(r.impresion_letra) ? (r.impresion_letra as SettingsImpresion["letra"]) : "normal",
      ver: {
        logo: yes(r.impresion_ver_logo),
        nombre: yes(r.impresion_ver_nombre),
        direccion: yes(r.impresion_ver_direccion),
        telefonos: yes(r.impresion_ver_telefonos),
        cliente: yes(r.impresion_ver_cliente),
        atendio: yes(r.impresion_ver_atendio),
        pie: yes(r.impresion_ver_pie),
      },
    };
  },
};

/** Lo que manda la pantalla (ya validado) → filas de app_setting. */
export const writeSection = {
  negocio: (v: SettingsNegocio): Raw<"negocio"> => ({
    negocio_nombre: v.nombre,
    negocio_descripcion: v.descripcion,
    negocio_direccion: v.direccion,
    negocio_telefonos: v.telefonos,
    negocio_mensaje_pie: v.mensajePie,
  }),
  cobros: (v: SettingsCobros): Raw<"cobros"> => ({ tipo_cambio_sugerido: v.tipoCambio }),
  taller: (v: SettingsTaller): Raw<"taller"> => ({ comision_minima: D(v.comisionMinima).toFixed(4) }),
  inventario: (v: SettingsInventario): Raw<"inventario"> => ({ poco_stock: String(v.pocoStock) }),
  impresion: (v: SettingsImpresion): Raw<"impresion"> => ({
    impresion_ancho_mm: String(v.anchoMm),
    impresion_largo_mm: v.largoMm === null ? "auto" : String(v.largoMm),
    impresion_margen_mm: String(v.margenMm),
    impresion_letra: v.letra,
    impresion_ver_logo: yn(v.ver.logo),
    impresion_ver_nombre: yn(v.ver.nombre),
    impresion_ver_direccion: yn(v.ver.direccion),
    impresion_ver_telefonos: yn(v.ver.telefonos),
    impresion_ver_cliente: yn(v.ver.cliente),
    impresion_ver_atendio: yn(v.ver.atendio),
    impresion_ver_pie: yn(v.ver.pie),
  }),
};

// ---------------------------------------------------------------------
//  Logo (DEC-071): tabla app_logo, una sola fila
// ---------------------------------------------------------------------

export const LOGO_MAX_BYTES = 200 * 1024;
export const LOGO_TYPES = ["image/png", "image/jpeg"] as const;

/** Que los bytes sean de verdad un PNG o un JPG, no solo que lo diga el nombre. */
export function logoTypeOf(bytes: Uint8Array): (typeof LOGO_TYPES)[number] | null {
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return null;
}

/** El logo listo para un <img> (data URL), o null si no hay. */
export async function logoDataUrl(db: Db): Promise<string | null> {
  const row = await db.appLogo.findUnique({ where: { id: 1 } });
  if (!row?.data || !row.mimeType) return null;
  return `data:${row.mimeType};base64,${Buffer.from(row.data).toString("base64")}`;
}
