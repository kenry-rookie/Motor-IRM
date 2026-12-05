import { TRPCError } from "@trpc/server";

/**
 * API-009 — Turns PostgreSQL / Prisma errors into TRPCErrors with messages a
 * person at the counter understands. The business rules live in the database
 * (CHECK, composite FKs, triggers); this is where their violations get words.
 *
 * Unknown constraints still get a readable message that names the constraint,
 * so a missing translation is easy to spot and add here.
 */
const MESSAGES: Record<string, string> = {
  // Inventory (DEC-039)
  ck_product_stock: "No hay existencias suficientes de este producto.",
  tg_product_guard_stock: "Las existencias solo cambian con movimientos de inventario.",
  tg_inventory_movement_append_only: "Un movimiento de inventario no se edita ni se borra; registre un ajuste.",
  ck_inventory_movement_notes: "Los ajustes de inventario necesitan una nota que explique el motivo.",
  uq_product_barcode: "Ya existe un producto con ese código de barras.",
  ck_product_barcode: "El código de barras lleva solo números (de 8 a 14 dígitos).",
  ck_product_list_price: "El precio no puede ser negativo.",
  // Uniques with names
  uq_product_category_name: "Ya existe una categoría con ese nombre.",
  uq_product_brand_name: "Ya existe una marca con ese nombre.",
  uq_motorcycle_brand_name: "Ya existe una marca de moto con ese nombre.",
  uq_motorcycle_model_motorcycle_brand_id_name: "Esa marca ya tiene un modelo con ese nombre.",
  uq_service_type_name: "Ya existe un tipo de servicio con ese nombre.",
  uq_payment_method_name: "Ya existe un método de pago con ese nombre.",
  uq_return_reason_name: "Ya existe un motivo de devolución con ese nombre.",
  uq_cash_withdrawal_reason_name: "Ya existe un motivo de retiro con ese nombre.",
  uq_discount_name: "Ya existe un descuento con ese nombre.",
  uq_role_name: "Ya existe un rol con ese nombre.",
  uq_app_user_username: "Ese nombre de usuario ya está en uso.",
  uq_app_user_staff_id: "Esa persona ya tiene un usuario.",
  uq_customer_national_id: "Ya existe un cliente con esa cédula.",
  uq_motorcycle_plate: "Ya existe una moto con esa placa.",
  fk_motorcycle_motorcycle_model_id: "Ese modelo de moto no está en el catálogo; elíjalo de la lista.",
  uq_permission_code: "Ese código de permiso ya existe.",
  // Sales
  uq_sale_invoice_invoice_number: "Ya existe una factura con ese número.",
  uq_sale_invoice_service_order_id: "Esta orden de servicio ya fue facturada.",
  ck_sale_invoice_customer: "Las ventas al crédito necesitan un cliente.",
  ck_sale_invoice_credit: "Una venta al crédito necesita fecha de vencimiento y autorización.",
  ck_sale_invoice_due_date: "El vencimiento no puede ser anterior a la fecha de la factura.",
  ck_sale_invoice_extended_due: "La prórroga debe ser posterior al vencimiento original.",
  ck_sale_invoice_line_discount: "El descuento no puede ser mayor que el total de la línea y debe estar autorizado.",
  tg_sale_invoice_line_min_price: "No se puede rebajar un producto por debajo de su costo.",
  tg_sale_invoice_void_deadline: "La factura tiene más de 3 días: ya no se puede anular.",
  tg_sale_invoice_void_owner: "Solo un dueño puede anular facturas.",
  tg_sale_invoice_void_commission_paid: "La comisión de esta orden ya se pagó: no se puede anular la factura.",
  tg_sale_invoice_void_append_only: "Una anulación no se edita ni se borra.",
  tg_sale_invoice_voided: "La factura está anulada: no recibe abonos ni devoluciones.",
  ck_sale_invoice_void_reason: "Escriba el motivo de la anulación.",
    ck_sale_invoice_line_by_type: "La línea no tiene los datos que pide su tipo (producto, mano de obra o cargo externo).",
  ck_sale_invoice_line_additional_fault: "Una falla adicional solo se cobra en la factura de su orden.",
  fk_sale_invoice_line_additional_fault_id_service_order_id: "La falla adicional no pertenece a esta orden.",
  uq_customer_return_credit_note_number: "Ya existe una nota de crédito con ese número.",
  uq_customer_return_line_return_id_invoice_line_id: "Esa línea ya está en esta devolución.",
  fk_customer_return_line_sale_invoice_line: "La línea devuelta no es un producto de esa factura.",
  // Payments
  ck_customer_payment_exchange: "Los pagos en dólares necesitan tipo de cambio; en córdobas no.",
  ck_supplier_payment_exchange: "Los pagos en dólares necesitan tipo de cambio; en córdobas no.",
  ck_customer_payment_allocation_target: "Cada abono se aplica a una factura o a un saldo inicial (uno solo).",
  // Service
  ck_service_order_payout_rate: "Para pagar la comisión, la orden necesita mecánico y porcentaje.",
  ck_service_order_rate_needs_responsible: "Una orden sin responsable no lleva porcentaje de comisión.",
  tg_service_order_responsible_can_repair: "Esa persona no está activa o no repara motos; elija otro responsable.",
  tg_service_order_owner_no_commission: "Un dueño no cobra comisión: la orden queda sin porcentaje.",
  tg_service_order_status_closed: "La orden ya está entregada o cancelada: no cambia de estado.",
  tg_service_order_one_open_per_motorcycle: "Esa moto ya está en el taller: búsquela en el tablero en vez de recibirla otra vez.",
  tg_service_order_motorcycle_released: "Esa moto ya no es de ese cliente (la vendió). Regístrela con su dueño nuevo.",
  tg_service_order_cancel_finished: "Una orden terminada no se puede cancelar: el trabajo ya se hizo. Cóbrela en caja.",
  ck_staff_owner_no_commission: "Un dueño no cobra comisión; deje el porcentaje vacío.",
  ck_staff_kind: "El tipo de persona debe ser Dueño, Mecánico o Encargado.",
  ck_warranty_claim_refund: "El reembolso solo se registra cuando el resultado es REEMBOLSO (y entonces es obligatorio).",
  ck_warranty_claim_new_service_order: "La nueva orden solo aplica cuando es otra falla, y no puede ser la misma orden.",
  uq_staff_payout_staff_id_period_start: "Ese mecánico ya tiene un pago que empieza en esa fecha.",
  ck_staff_payout_period: "El fin del periodo no puede ser antes del inicio.",
  // Cash box (arqueo, migration 9c)
  uq_cash_session_business_day: "La caja de ese día ya fue abierta.",
  uq_cash_session_one_open: "Ya hay una caja abierta: ciérrela antes de abrir otra.",
  ck_cash_session_opening: "El monto de apertura no puede ser negativo.",
  ck_cash_session_counted: "El dinero contado no puede ser negativo.",
  ck_cash_session_closed_complete: "Para cerrar la caja falta el conteo (córdobas y dólares).",
  tg_cash_session_no_delete: "Una caja cerrada no se borra: queda como registro del arqueo.",
  // Purchasing
  uq_purchase_invoice_supplier_id_invoice_number: "Ese proveedor ya tiene una factura con ese número.",
  ck_purchase_invoice_due_date: "Una compra al crédito necesita vencimiento (y no puede ser antes de la compra).",
  fk_supplier_return_line_purchase_invoice_line: "La línea devuelta no es de esa factura de compra.",
  // Migración 9h (DEC-066 a DEC-069)
  ck_customer_payment_change: "El vuelto en córdobas solo aplica a un pago en dólares con un billete mayor que lo que se cobra.",
  ck_cash_injection_amount: "El aporte a la caja debe ser mayor que 0.",
  ck_cash_injection_other_notes: "Escriba de dónde salió el dinero que se puso en la caja.",
  tg_cash_injection_append_only: "Un aporte a la caja no se modifica ni se borra.",
  ck_purchase_invoice_void: "Para anular la compra escriba el motivo (al menos 5 letras).",
  tg_purchase_invoice_voided: "La compra está anulada: no recibe pagos ni devoluciones.",
  ck_staff_full_rate: "Solo un mecánico puede ir «al 100 %», y entonces no lleva porcentaje.",
  ck_staff_mechanic_pay: "Un mecánico necesita su porcentaje de comisión o ir «al 100 %».",
  tg_staff_commission_min: "El porcentaje es menor que la comisión mínima (se cambia en Ajustes).",
};

type DbLikeError = { name?: string; code?: string; message?: string; meta?: Record<string, unknown> };

/**
 * Unique indexes on expressions (lower(name), upper(plate)…) are unknown to Prisma,
 * so its P2002 error does not name them. The table tells which one it was.
 */
const UNIQUE_BY_MODEL: Record<string, string> = {
  Motorcycle: "uq_motorcycle_plate",
  Customer: "uq_customer_national_id",
  AppUser: "uq_app_user_username",
  Role: "uq_role_name",
  ProductCategory: "uq_product_category_name",
  ProductBrand: "uq_product_brand_name",
  MotorcycleBrand: "uq_motorcycle_brand_name",
  MotorcycleModel: "uq_motorcycle_model_motorcycle_brand_id_name",
  ServiceType: "uq_service_type_name",
  PaymentMethod: "uq_payment_method_name",
  ReturnReason: "uq_return_reason_name",
  CashWithdrawalReason: "uq_cash_withdrawal_reason_name",
  Discount: "uq_discount_name",
  PurchaseInvoice: "uq_purchase_invoice_supplier_id_invoice_number",
};

function constraintName(err: DbLikeError): string | null {
  const haystack = `${err.message ?? ""} ${JSON.stringify(err.meta ?? {})}`;
  const known = Object.keys(MESSAGES).find((name) => haystack.includes(name));
  if (known) return known;
  // Only real constraint names (ck_/uq_/fk_/pk_/tg_), never a word like "failed".
  const m = /\b((?:ck|uq|fk|pk|tg)_[a-z0-9_]+)\b/.exec(haystack);
  if (m?.[1]) return m[1];
  if (err.code === "P2002") {
    // meta.modelName when Prisma gives it; otherwise "…tx.motorcycle.create()…" in the message.
    const fromMessage = /\.([a-z][A-Za-z]*)\.(?:create|createMany|update|updateMany|upsert)\(/.exec(err.message ?? "")?.[1];
    const model =
      typeof err.meta?.modelName === "string"
        ? err.meta.modelName
        : fromMessage
          ? fromMessage[0]!.toUpperCase() + fromMessage.slice(1)
          : null;
    return (model && UNIQUE_BY_MODEL[model]) ?? null;
  }
  return null;
}

export function mapDatabaseError(error: unknown): TRPCError | null {
  if (!error || typeof error !== "object") return null;
  const err = error as DbLikeError;
  if (!err.name?.startsWith("PrismaClient")) return null;

  // The database is not reachable (container stopped, Docker closed…).
  const initCode = (error as { errorCode?: string }).errorCode;
  if (err.name === "PrismaClientInitializationError" || initCode === "P1001" || err.code === "P1001") {
    return new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "No se puede conectar con la base de datos. Abra Docker Desktop y ejecute «npm run db:up».",
      cause: error,
    });
  }

  if (err.code === "P2025") {
    return new TRPCError({ code: "NOT_FOUND", message: "El registro no existe.", cause: error });
  }

  const name = constraintName(err);
  const known = name ? MESSAGES[name] : undefined;
  if (known) return new TRPCError({ code: name?.startsWith("uq_") ? "CONFLICT" : "BAD_REQUEST", message: known, cause: error });

  if (err.code === "P2002" || name?.startsWith("uq_")) {
    return new TRPCError({ code: "CONFLICT", message: `Ya existe un registro con ese valor (${name ?? "único"}).`, cause: error });
  }
  if (err.code === "P2003" || name?.startsWith("fk_")) {
    return new TRPCError({
      code: "BAD_REQUEST",
      message: `El registro relacionado no existe o todavía se usa en otro lado (${name ?? "relación"}).`,
      cause: error,
    });
  }
  // Our own triggers raise a message already written in Spanish (RAISE … USING ERRCODE
  // 'check_violation'), but Prisma does not pass the CONSTRAINT name along. Reuse it.
  const triggerMessage = /code: "23514", message: "([^"]+)"/.exec(`${err.message ?? ""} ${JSON.stringify(err.meta ?? {})}`)?.[1];
  if (!name && triggerMessage) {
    return new TRPCError({ code: "BAD_REQUEST", message: triggerMessage, cause: error });
  }
  if (name?.startsWith("ck_") || name?.startsWith("tg_")) {
    return new TRPCError({ code: "BAD_REQUEST", message: `Dato no permitido por la regla ${name}.`, cause: error });
  }
  // Numbers that don't fit the column (a huge price × quantity, an int over 2 147 483 647).
  const text = `${err.message ?? ""} ${JSON.stringify(err.meta ?? {})}`;
  if (/22003|numeric field overflow|out of range|overflow/i.test(text)) {
    return new TRPCError({ code: "BAD_REQUEST", message: "Un número es demasiado grande. Revise cantidades y precios.", cause: error });
  }
  if (/invalid date|Invalid value for argument/i.test(text) || err.name === "PrismaClientValidationError") {
    return new TRPCError({ code: "BAD_REQUEST", message: "Hay un dato inválido (revise fechas y números).", cause: error });
  }
  // Any other database error: a readable message instead of Prisma's internals.
  console.error("[db] unmapped error:", err.message);
  return new TRPCError({ code: "BAD_REQUEST", message: "No se pudo guardar: algún dato no es válido. Revíselo e intente de nuevo.", cause: error });
}

/** Shorthand for business-rule errors raised by the API itself. */
export const fail = (message: string, code: "BAD_REQUEST" | "NOT_FOUND" | "CONFLICT" | "FORBIDDEN" = "BAD_REQUEST") =>
  new TRPCError({ code, message });
