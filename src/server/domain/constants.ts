import { z } from "zod";

import { normalizePhone } from "~/lib/phone";

/**
 * Spanish messages for every Zod error that has no custom message, so the person at
 * the counter never sees "Expected integer, received float" (anti-break review, 11-nov).
 */
z.setErrorMap((issue, ctx) => {
  switch (issue.code) {
    case "invalid_type":
      if (issue.received === "undefined" || issue.received === "null") return { message: "Requerido" };
      if (issue.expected === "integer") return { message: "Use un número entero (sin decimales)" };
      if (issue.expected === "number") return { message: "Escriba un número válido" };
      return { message: "Dato inválido" };
    case "too_small":
      if (issue.type === "string") return { message: Number(issue.minimum) <= 1 ? "Requerido" : `Mínimo ${issue.minimum} caracteres` };
      if (issue.type === "array") return { message: "Agregue al menos un elemento" };
      return { message: Number(issue.minimum) === 0 && !issue.inclusive ? "Debe ser mayor que 0" : `Debe ser al menos ${issue.minimum}` };
    case "too_big":
      if (issue.type === "string") return { message: `Máximo ${issue.maximum} caracteres` };
      if (issue.type === "array") return { message: `Máximo ${issue.maximum} elementos` };
      return { message: `Debe ser como máximo ${issue.maximum}` };
    case "invalid_enum_value":
      return { message: "Elija una opción de la lista" };
    case "invalid_string":
      return { message: "Formato inválido" };
    default:
      return { message: ctx.defaultError };
  }
});

/**
 * API-008 — Allowed values of every column with a CHECK ... IN (...).
 * Single source for the API (z.enum in inputs) and the client (selects, labels).
 * Must match prisma/migrations/0_init/migration.sql; if a CHECK changes, change it here.
 */
export const PAYMENT_TERMS = ["CONTADO", "CREDITO"] as const;
/** ck_staff_kind (DEC-041). */
export const STAFF_KINDS = ["DUENO", "MECANICO", "ENCARGADO"] as const;
export const CURRENCIES = ["NIO", "USD"] as const;
export const QUALITY_TIERS = ["ALTA", "MEDIA", "BAJA"] as const;
export const DISCOUNT_TYPES = ["PORCENTAJE", "MONTO"] as const;
export const LINE_TYPES = ["PRODUCTO", "MANO_OBRA", "CARGO_EXTERNO"] as const;
export const SERVICE_ORDER_STATUSES = [
  "RECIBIDA",
  "EN_DIAGNOSTICO",
  "EN_PROCESO",
  "ESPERA_REPUESTO",
  "ESPERA_CLIENTE",
  "TERMINADA",
  "EN_PRUEBA",
  "ENTREGADA",
  "CANCELADA",
] as const;
export const FAULT_DECISIONS = ["PENDIENTE", "ACEPTADA", "RECHAZADA"] as const;
export const WARRANTY_OUTCOMES = ["CUBIERTO", "FALLA_DISTINTA", "FUERA_DE_PLAZO", "REEMBOLSO"] as const;
export const PART_PAID_BY = ["TIENDA", "CLIENTE"] as const;
export const SUPPLIER_RETURN_RESOLUTIONS = ["REPOSICION", "DINERO", "DESCUENTO"] as const;
export const MOVEMENT_TYPES_IN = ["COMPRA", "DEVOLUCION_CLIENTE", "INVENTARIO_INICIAL", "AJUSTE_ENTRADA"] as const;
export const MOVEMENT_TYPES_OUT = ["VENTA", "USO_SERVICIO", "DEVOLUCION_PROVEEDOR", "GARANTIA", "AJUSTE_SALIDA"] as const;
export const MOVEMENT_TYPES = [...MOVEMENT_TYPES_IN, ...MOVEMENT_TYPES_OUT] as const;
/** ck_supplier_payment_source (migration 9f, DEC-058): where the money to pay a supplier came from. */
export const SUPPLIER_PAYMENT_SOURCES = ["CAJA", "FUERA_DE_CAJA", "VIAJE"] as const;
/** ck_purchase_trip_status (migration 9f, DEC-059). */
export const TRIP_STATUSES = ["ABIERTO", "CERRADO"] as const;
/**
 * Kinds of v_money_movement (migration 9f, DEC-058), in the order the arqueo
 * shows them. ENTRADA = money comes in; SALIDA = money goes out.
 */
export const MONEY_IN_KINDS = [
  "COBRO_VENTA",
  "COBRO_TALLER",
  "ABONO_CLIENTE",
  "COBRO_SIN_REPARTIR",
  "VUELTO_VIAJE",
  /** DEC-066: los dólares de más de un pago cuyo vuelto se dio en córdobas. */
  "DOLARES_DEL_VUELTO",
  /** DEC-067: dinero que un dueño puso en la gaveta. */
  "APORTE_CAJA",
] as const;
export const MONEY_OUT_KINDS = [
  "RETIRO",
  "PAGO_PROVEEDOR",
  "DINERO_VIAJE",
  "GASTO_VIAJE",
  "ADELANTO_MECANICO",
  "PAGO_MECANICO",
  "REEMBOLSO_DEVOLUCION",
  "REEMBOLSO_ANULACION",
  "REEMBOLSO_GARANTIA",
  /** DEC-066: córdobas que salieron como vuelto de un pago en dólares. */
  "VUELTO_CORDOBAS",
] as const;
export const MONEY_KINDS = [...MONEY_IN_KINDS, ...MONEY_OUT_KINDS] as const;
export type MoneyKind = (typeof MONEY_KINDS)[number];

export type PaymentTerms = (typeof PAYMENT_TERMS)[number];
export type StaffKind = (typeof STAFF_KINDS)[number];
export type Currency = (typeof CURRENCIES)[number];
export type QualityTier = (typeof QUALITY_TIERS)[number];
export type LineType = (typeof LINE_TYPES)[number];
export type ServiceOrderStatus = (typeof SERVICE_ORDER_STATUSES)[number];
export type MovementType = (typeof MOVEMENT_TYPES)[number];

/** Final states: an order in one of these cannot change any more. */
export const FINAL_SERVICE_STATUSES: readonly ServiceOrderStatus[] = ["ENTREGADA", "CANCELADA"];
/** The work is done: the order is charged, never cancelled (DEC-051, trigger tg_service_order_cancel_finished). */
export const FINISHED_SERVICE_STATUSES: readonly ServiceOrderStatus[] = ["TERMINADA", "EN_PRUEBA"];

/** Spanish labels for the UI. */
export const LABELS = {
  paymentTerms: { CONTADO: "Contado", CREDITO: "Crédito" },
  staffKind: { DUENO: "Dueño", MECANICO: "Mecánico", ENCARGADO: "Encargado" },
  qualityTier: { ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" },
  lineType: { PRODUCTO: "Producto", MANO_OBRA: "Mano de obra", CARGO_EXTERNO: "Cargo externo" },
  serviceStatus: {
    RECIBIDA: "Recibida",
    EN_DIAGNOSTICO: "En diagnóstico",
    EN_PROCESO: "En proceso",
    ESPERA_REPUESTO: "Espera repuesto",
    ESPERA_CLIENTE: "Espera cliente",
    TERMINADA: "Terminada",
    EN_PRUEBA: "En prueba",
    ENTREGADA: "Entregada",
    CANCELADA: "Cancelada",
  },
  movementType: {
    COMPRA: "Compra",
    DEVOLUCION_CLIENTE: "Devolución de cliente",
    INVENTARIO_INICIAL: "Inventario inicial",
    AJUSTE_ENTRADA: "Ajuste (entrada)",
    VENTA: "Venta",
    USO_SERVICIO: "Uso en servicio",
    DEVOLUCION_PROVEEDOR: "Devolución a proveedor",
    GARANTIA: "Garantía",
    AJUSTE_SALIDA: "Ajuste (salida)",
  },
  faultDecision: { PENDIENTE: "Pendiente", ACEPTADA: "Aceptada", RECHAZADA: "Rechazada" },
  /** What each line of the arqueo / Comprobantes is (v_money_movement). */
  moneyKind: {
    COBRO_VENTA: "Ventas de mostrador",
    COBRO_TALLER: "Cobros del taller",
    ABONO_CLIENTE: "Abonos de clientes",
    COBRO_SIN_REPARTIR: "Cobros sin repartir",
    VUELTO_VIAJE: "Vuelto de viajes de compra",
    RETIRO: "Retiros de caja",
    PAGO_PROVEEDOR: "Pagos a proveedores",
    DINERO_VIAJE: "Dinero llevado a viajes de compra",
    GASTO_VIAJE: "Gastos de viajes de compra",
    ADELANTO_MECANICO: "Adelantos a mecánicos",
    PAGO_MECANICO: "Pago de periodo a mecánicos",
    REEMBOLSO_DEVOLUCION: "Reembolsos por devoluciones",
    REEMBOLSO_ANULACION: "Reembolsos por facturas anuladas",
    REEMBOLSO_GARANTIA: "Reembolsos de garantía",
    DOLARES_DEL_VUELTO: "Dólares que pagaron vueltos en córdobas",
    VUELTO_CORDOBAS: "Vueltos en córdobas (pagos en dólares)",
    APORTE_CAJA: "Aportes a la caja (dueño)",
  },
  cashInjectionSource: { DUENO: "De la bolsa del dueño", OTRO: "Otro (ver nota)" },
  supplierPaymentSource: {
    CAJA: "Efectivo de la caja",
    FUERA_DE_CAJA: "Fuera de la caja (dueño, transferencia)",
    VIAJE: "Dinero del viaje de compras",
  },
  tripStatus: { ABIERTO: "En curso", CERRADO: "Cerrado" },
  warrantyOutcome: {
    CUBIERTO: "Cubierto",
    FALLA_DISTINTA: "Falla distinta",
    FUERA_DE_PLAZO: "Fuera de plazo",
    REEMBOLSO: "Reembolso",
  },
} as const;

// ---- Zod building blocks shared by every router -----------------------------

/** Money travels as a string ("150.50") so it never becomes a float (CLI-004). */
export const zMoney = z
  .string()
  .trim()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, "Monto inválido (use números con hasta 2 decimales)");
export const zPositiveMoney = zMoney.refine((v) => Number(v) > 0, "El monto debe ser mayor que 0");
/** Rates such as interest or commission, 0–1 with up to 4 decimals ("0.0500" = 5 %). */
export const zRate = z
  .string()
  .trim()
  .regex(/^(0(\.\d{1,4})?|1(\.0{1,4})?)$/, "Tasa inválida (entre 0 y 1, p. ej. 0.05 = 5 %)");
export const zExchangeRate = z
  .string()
  .trim()
  .regex(/^\d{1,6}(\.\d{1,4})?$/, "Tipo de cambio inválido")
  .refine((v) => Number(v) > 0, "El tipo de cambio debe ser mayor que 0");
export const zId = z.number().int().positive();
export const zQty = z
  .number()
  .int("La cantidad va sin decimales")
  .positive("La cantidad debe ser mayor que 0")
  .max(100_000, "Cantidad demasiado grande (máximo 100 000)");
export const zText = (max: number) => z.string().trim().min(1, "Requerido").max(max);
/**
 * Barcode printed on the product: only digits, 8 to 14 (EAN-8, UPC-A, EAN-13,
 * GTIN-14). Optional; empty = no code. The database checks the same rule
 * (ck_product_barcode, migration 9).
 */
export const zOptBarcode = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v))
  .refine((v) => v === undefined || /^\d{8,14}$/.test(v), "El código de barras lleva solo números (de 8 a 14 dígitos)");

export const zOptText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v === "" ? undefined : v));
/** Phone in the shop's format (DEC-047): 8888-1111, +1 305-555-1234, +506 8888-1111… */
const PHONE_MSG = "Teléfono incompleto: 8 dígitos (8888-1111) o + código del país";
export const zPhone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: PHONE_MSG });
      return z.NEVER;
    }
    return n;
  });
export const zOptPhone = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return undefined;
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: PHONE_MSG });
      return z.NEVER;
    }
    return n;
  });
/** Chassis (VIN) number: letters, digits and dashes, stored in capitals (ck_motorcycle_chassis_number). */
export const zOptChassis = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v.toUpperCase().replace(/\s+/g, "") : undefined))
  .refine((v) => v === undefined || /^[A-Z0-9-]{5,30}$/.test(v), "Chasis: de 5 a 30 letras o números");
/** Calendar day "YYYY-MM-DD" (DATE columns). */
export const zDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (AAAA-MM-DD)")
  // 2026-02-31 or 2026-13-01 pass the regex but are not real days (Invalid Date → crash).
  .refine((v) => {
    const d = new Date(`${v}T00:00:00.000Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "Esa fecha no existe")
  .refine((v) => v >= "2000-01-01" && v <= "2100-12-31", "Fecha fuera de rango (revise el año)");

/** Converts a "YYYY-MM-DD" day to the Date Prisma expects for a DATE column. */
export const dayToDate = (day: string) => new Date(`${day}T00:00:00.000Z`);
/** Today's calendar day in Managua, as "YYYY-MM-DD". */
export const todayInManagua = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Managua" }).format(new Date());

/**
 * Pagination fields (API-022), spread into a query input: `{ ...pageFields }`.
 * `cursor` must be top-level so tRPC's useInfiniteQuery can drive it.
 * cursor = id of the last row received.
 */
export const pageFields = {
  cursor: zId.nullish(),
  limit: z.number().int().min(1).max(100).default(50),
};
