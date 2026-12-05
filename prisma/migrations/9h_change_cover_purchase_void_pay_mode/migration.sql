-- =====================================================================
--  Migración 9h — Pruebas de Kenry (02-dic-2026) · DEC-066 a DEC-069
--
--   1. Vuelto en córdobas de un pago en dólares (DEC-066).
--      El cliente paga US$30 una deuda de US$27.40 y se le dan C$95 de
--      vuelto. Antes solo se guardaba lo aplicado (US$27.40) y el arqueo
--      descuadraba en las dos monedas. Ahora el cobro guarda lo que
--      entregó (cash_tendered) y el vuelto en córdobas (change_nio).
--
--   2. Aporte a la caja (DEC-067). Si una salida de efectivo es mayor que
--      lo que debería haber en la gaveta, un dueño autoriza (con su clave)
--      que se ponga lo que falta. Ese dinero queda registrado: quién lo
--      puso, quién autorizó y para qué fue.
--
--   3. Anular una compra (DEC-068). Solo un dueño, con motivo. La compra
--      y sus pagos quedan en la lista, marcados, y dejan de contar.
--
--   4. Forma de pago del mecánico (DEC-069). Antes «sin porcentaje»
--      significaba dos cosas: el mecánico al 100 % y un 0 % por error.
--      Ahora el 100 % es una columna propia (full_rate) y el porcentaje
--      tiene un mínimo que se cambia en Ajustes (app_setting).
--
--   Nada se borra y nada de lo anterior cambia de significado.
-- =====================================================================


-- ---------------------------------------------------------------------
--  1. Vuelto en córdobas
-- ---------------------------------------------------------------------
ALTER TABLE "customer_payment"
  ADD COLUMN "cash_tendered" DECIMAL(12,2),
  ADD COLUMN "change_nio"    DECIMAL(12,2);

-- O no hubo vuelto en córdobas (las dos vacías), o el pago fue en dólares,
-- entregó más de lo aplicado y el vuelto es positivo.
ALTER TABLE "customer_payment"
  ADD CONSTRAINT "ck_customer_payment_change" CHECK (
    ("cash_tendered" IS NULL AND "change_nio" IS NULL)
    OR ("currency" = 'USD' AND "cash_tendered" > "amount" AND "change_nio" > 0));


-- ---------------------------------------------------------------------
--  2. Aporte a la caja
-- ---------------------------------------------------------------------
CREATE TABLE "cash_injection" (
    "id"                    SERIAL         NOT NULL,
    "amount"                DECIMAL(12,2)  NOT NULL,
    "currency"              VARCHAR(3)     NOT NULL DEFAULT 'NIO',
    "exchange_rate"         DECIMAL(10,4),
    -- De dónde salió: DUENO (de la bolsa del dueño) | OTRO (se explica en notes).
    "source"                VARCHAR(20)    NOT NULL DEFAULT 'DUENO',
    -- Para qué se puso: «Adelanto a Pedro», «Pago a proveedor X»…
    "purpose"               VARCHAR(200)   NOT NULL,
    "notes"                 VARCHAR(200),
    "authorized_by_user_id" INTEGER        NOT NULL,
    "registered_by_user_id" INTEGER        NOT NULL,
    "created_at"            TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    CONSTRAINT "pk_cash_injection" PRIMARY KEY ("id"),
    CONSTRAINT "fk_cash_injection_authorized_by_user_id" FOREIGN KEY ("authorized_by_user_id")
        REFERENCES "app_user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "fk_cash_injection_registered_by_user_id" FOREIGN KEY ("registered_by_user_id")
        REFERENCES "app_user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ck_cash_injection_amount" CHECK ("amount" > 0),
    CONSTRAINT "ck_cash_injection_currency" CHECK ("currency" IN ('NIO', 'USD')),
    CONSTRAINT "ck_cash_injection_exchange" CHECK (
        ("currency" = 'USD' AND "exchange_rate" > 0) OR ("currency" = 'NIO' AND "exchange_rate" IS NULL)),
    CONSTRAINT "ck_cash_injection_source" CHECK ("source" IN ('DUENO', 'OTRO')),
    CONSTRAINT "ck_cash_injection_purpose" CHECK (btrim("purpose") <> ''),
    CONSTRAINT "ck_cash_injection_other_notes" CHECK ("source" <> 'OTRO' OR btrim(coalesce("notes", '')) <> '')
);
CREATE INDEX "ix_cash_injection_created_at" ON "cash_injection" ("created_at");

-- Dinero que entró a la gaveta: no se edita ni se borra (como la bitácora de retiros).
CREATE FUNCTION "fn_cash_injection_append_only"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Un aporte a la caja no se modifica ni se borra.' USING ERRCODE = 'check_violation';
END $$;
CREATE TRIGGER "tg_cash_injection_append_only" BEFORE UPDATE OR DELETE ON "cash_injection"
  FOR EACH ROW EXECUTE FUNCTION "fn_cash_injection_append_only"();


-- ---------------------------------------------------------------------
--  3. Compra anulada
-- ---------------------------------------------------------------------
ALTER TABLE "purchase_invoice"
  ADD COLUMN "voided_at"         TIMESTAMPTZ(0),
  ADD COLUMN "voided_by_user_id" INTEGER,
  ADD COLUMN "void_reason"       VARCHAR(200);

ALTER TABLE "purchase_invoice"
  ADD CONSTRAINT "fk_purchase_invoice_voided_by_user_id" FOREIGN KEY ("voided_by_user_id")
      REFERENCES "app_user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  -- Las tres juntas: anulada (quién, cuándo y por qué) o no anulada.
  ADD CONSTRAINT "ck_purchase_invoice_void" CHECK (
      ("voided_at" IS NULL AND "voided_by_user_id" IS NULL AND "void_reason" IS NULL)
      OR ("voided_at" IS NOT NULL AND "voided_by_user_id" IS NOT NULL AND length(btrim("void_reason")) >= 5));

-- El número de factura es único por proveedor solo entre las compras vigentes: al
-- anular una compra mal registrada, se vuelve a registrar bien con el mismo número.
DROP INDEX "uq_purchase_invoice_supplier_id_invoice_number";
CREATE UNIQUE INDEX "uq_purchase_invoice_supplier_id_invoice_number"
    ON "purchase_invoice" ("supplier_id", "invoice_number") WHERE "voided_at" IS NULL;

-- Los pagos de una compra anulada se marcan; siguen en la lista, pero no cuentan.
ALTER TABLE "supplier_payment" ADD COLUMN "voided_at" TIMESTAMPTZ(0);

-- Una compra anulada no recibe pagos ni devoluciones nuevos.
CREATE FUNCTION "fn_purchase_invoice_not_voided"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."purchase_invoice_id" IS NOT NULL AND EXISTS (
       SELECT 1 FROM "purchase_invoice" pi
        WHERE pi."id" = NEW."purchase_invoice_id" AND pi."voided_at" IS NOT NULL) THEN
    RAISE EXCEPTION 'La compra está anulada: no recibe pagos ni devoluciones.'
          USING ERRCODE = 'check_violation', CONSTRAINT = 'tg_purchase_invoice_voided';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "tg_supplier_payment_invoice_not_voided" BEFORE INSERT ON "supplier_payment"
  FOR EACH ROW EXECUTE FUNCTION "fn_purchase_invoice_not_voided"();
CREATE TRIGGER "tg_supplier_return_invoice_not_voided" BEFORE INSERT ON "supplier_return"
  FOR EACH ROW EXECUTE FUNCTION "fn_purchase_invoice_not_voided"();


-- ---------------------------------------------------------------------
--  4. Forma de pago del mecánico y comisión mínima
-- ---------------------------------------------------------------------
CREATE TABLE "app_setting" (
    "key"                VARCHAR(50)    NOT NULL,
    "value"              VARCHAR(200)   NOT NULL,
    "updated_at"         TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    "updated_by_user_id" INTEGER,

    CONSTRAINT "pk_app_setting" PRIMARY KEY ("key"),
    CONSTRAINT "fk_app_setting_updated_by_user_id" FOREIGN KEY ("updated_by_user_id")
        REFERENCES "app_user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
-- Kenry, 02-dic: 20 % como mínimo (por si es aprendiz). Se cambia en Ajustes.
INSERT INTO "app_setting" ("key", "value") VALUES ('comision_minima', '0.20');

ALTER TABLE "staff" ADD COLUMN "full_rate" BOOLEAN NOT NULL DEFAULT false;

-- Hasta hoy, un MECÁNICO sin porcentaje era el mecánico «al 100 %».
UPDATE "staff" SET "full_rate" = true WHERE "kind" = 'MECANICO' AND "commission_rate" IS NULL;

ALTER TABLE "staff"
  -- Al 100 % solo un mecánico, y entonces sin porcentaje (no se le paga por el sistema).
  ADD CONSTRAINT "ck_staff_full_rate" CHECK (NOT "full_rate" OR ("kind" = 'MECANICO' AND "commission_rate" IS NULL)),
  -- Un mecánico o va al 100 % o tiene porcentaje: ya no hay «sin comisión» por accidente.
  ADD CONSTRAINT "ck_staff_mechanic_pay" CHECK ("kind" <> 'MECANICO' OR "full_rate" OR "commission_rate" IS NOT NULL);

-- El mínimo vive en una tabla y un CHECK no puede leer otra tabla: lo revisa un trigger.
-- Solo al guardar el porcentaje (los que ya estaban no cambian hasta que se editen).
CREATE FUNCTION "fn_staff_commission_min"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  min_rate NUMERIC := coalesce((SELECT "value"::numeric FROM "app_setting" WHERE "key" = 'comision_minima'), 0);
BEGIN
  IF NEW."commission_rate" IS NOT NULL AND NEW."commission_rate" < min_rate THEN
    RAISE EXCEPTION 'La comisión mínima es % %%.', round(min_rate * 100)
          USING ERRCODE = 'check_violation', CONSTRAINT = 'tg_staff_commission_min';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "tg_staff_commission_min" BEFORE INSERT OR UPDATE OF "commission_rate" ON "staff"
  FOR EACH ROW EXECUTE FUNCTION "fn_staff_commission_min"();


-- ---------------------------------------------------------------------
--  5. Vistas: lo anulado deja de contar
--     (CREATE OR REPLACE con las mismas columnas: las vistas que dependen
--      de estas siguen funcionando igual.)
-- ---------------------------------------------------------------------

-- Saldo de cada compra. Una compra anulada vale 0 y no debe nada.
CREATE OR REPLACE VIEW "v_purchase_invoice_balance" AS
SELECT pi."id"            AS "purchase_invoice_id",
       pi."supplier_id",
       pi."purchase_date",
       pi."payment_terms",
       pi."due_date",
       CASE WHEN pi."voided_at" IS NULL THEN g."gross" - pi."discount_amount" ELSE 0 END AS "total",
       r."returned",
       p."paid",
       CASE WHEN pi."voided_at" IS NULL
            THEN g."gross" - pi."discount_amount" - r."returned" - p."paid" ELSE 0 END    AS "balance",
       CASE WHEN pi."voided_at" IS NULL
             AND g."gross" - pi."discount_amount" - r."returned" - p."paid" > 0
             AND pi."due_date" < CURRENT_DATE
            THEN CURRENT_DATE - pi."due_date" END                                         AS "days_overdue"
  FROM "purchase_invoice" pi
 CROSS JOIN LATERAL (
       SELECT coalesce(sum(l."quantity" * l."unit_cost"), 0) AS "gross"
         FROM "purchase_invoice_line" l
        WHERE l."purchase_invoice_id" = pi."id") g
 CROSS JOIN LATERAL (
       SELECT coalesce(sum(l."unit_cost" * rl."quantity"), 0) AS "returned"
         FROM "supplier_return_line" rl
         JOIN "supplier_return" sr ON sr."id" = rl."supplier_return_id"
         JOIN "purchase_invoice_line" l ON l."id" = rl."purchase_invoice_line_id"
        WHERE rl."purchase_invoice_id" = pi."id" AND sr."resolution" <> 'REPOSICION') r
 CROSS JOIN LATERAL (
       SELECT coalesce(sum(CASE WHEN sp."currency" = 'USD' THEN round(sp."amount" * sp."exchange_rate", 2)
                                ELSE sp."amount" END), 0) AS "paid"
         FROM "supplier_payment" sp
        WHERE sp."purchase_invoice_id" = pi."id" AND sp."voided_at" IS NULL) p;

-- Lo que se le debe a cada proveedor (los pagos anulados no cuentan).
CREATE OR REPLACE VIEW "v_supplier_balance" AS
SELECT s."id"                                     AS "supplier_id",
       coalesce(s."opening_balance", 0) - op."paid" AS "opening_balance",
       pu."balance"                               AS "purchases_balance",
       coalesce(s."opening_balance", 0) - op."paid" + pu."balance" AS "balance",
       pu."overdue"
  FROM "supplier" s
 CROSS JOIN LATERAL (
       SELECT coalesce(sum(CASE WHEN sp."currency" = 'USD' THEN round(sp."amount" * sp."exchange_rate", 2)
                                ELSE sp."amount" END), 0) AS "paid"
         FROM "supplier_payment" sp
        WHERE sp."supplier_id" = s."id" AND sp."purchase_invoice_id" IS NULL AND sp."voided_at" IS NULL) op
 CROSS JOIN LATERAL (
       SELECT coalesce(sum(b."balance"), 0) AS "balance",
              coalesce(sum(b."balance") FILTER (WHERE b."days_overdue" > 0), 0) AS "overdue"
         FROM "v_purchase_invoice_balance" b
        WHERE b."supplier_id" = s."id") pu;

-- Qué nos vende cada proveedor: sin las compras anuladas.
CREATE OR REPLACE VIEW "v_supplier_product" AS
SELECT DISTINCT ON (pi."supplier_id", l."product_id")
       pi."supplier_id",
       l."product_id",
       l."unit_cost"      AS "last_unit_cost",
       pi."purchase_date" AS "last_purchase_date",
       count(*)        OVER (PARTITION BY pi."supplier_id", l."product_id") AS "times_bought",
       sum(l."quantity") OVER (PARTITION BY pi."supplier_id", l."product_id") AS "total_quantity"
  FROM "purchase_invoice_line" l
  JOIN "purchase_invoice" pi ON pi."id" = l."purchase_invoice_id"
 WHERE pi."voided_at" IS NULL
 ORDER BY pi."supplier_id", l."product_id", pi."purchase_date" DESC, pi."id" DESC, l."id" DESC;

-- Resumen de cada viaje: sin las compras ni los pagos anulados.
CREATE OR REPLACE VIEW "v_purchase_trip_summary" AS
SELECT t."id" AS "purchase_trip_id",
       t."cash_taken",
       t."other_funds",
       coalesce(inv."invoices", 0)::int       AS "invoices",
       coalesce(inv."total", 0)              AS "purchases_total",
       coalesce(inv."cash_total", 0)         AS "purchases_cash",
       coalesce(inv."credit_total", 0)       AS "purchases_credit",
       coalesce(pp."paid_from_trip", 0)      AS "paid_from_trip",
       coalesce(ex."expenses", 0)            AS "expenses",
       coalesce(ex."expense_lines", 0)::int  AS "expense_lines",
       t."cash_taken" + t."other_funds" - coalesce(pp."paid_from_trip", 0) - coalesce(ex."expenses", 0) AS "expected_back",
       t."cash_returned",
       CASE WHEN t."status" = 'CERRADO'
            THEN t."cash_returned" - (t."cash_taken" + t."other_funds" - coalesce(pp."paid_from_trip", 0) - coalesce(ex."expenses", 0))
       END AS "difference"
  FROM "purchase_trip" t
  LEFT JOIN LATERAL (
       SELECT count(*) AS "invoices",
              sum(b."total") AS "total",
              sum(b."total") FILTER (WHERE b."payment_terms" = 'CONTADO') AS "cash_total",
              sum(b."total") FILTER (WHERE b."payment_terms" = 'CREDITO') AS "credit_total"
         FROM "purchase_invoice" pi JOIN "v_purchase_invoice_balance" b ON b."purchase_invoice_id" = pi."id"
        WHERE pi."purchase_trip_id" = t."id" AND pi."voided_at" IS NULL) inv ON true
  LEFT JOIN LATERAL (
       SELECT sum(CASE WHEN sp."currency" = 'USD' THEN round(sp."amount" * sp."exchange_rate", 2) ELSE sp."amount" END) AS "paid_from_trip"
         FROM "supplier_payment" sp WHERE sp."purchase_trip_id" = t."id" AND sp."voided_at" IS NULL) pp ON true
  LEFT JOIN LATERAL (
       SELECT sum(e."amount") AS "expenses", count(*) AS "expense_lines"
         FROM "purchase_trip_expense" e WHERE e."purchase_trip_id" = t."id") ex ON true;

-- Movimientos de dinero. La vista de 9f queda como base (v_money_movement_base)
-- y esta le agrega lo nuevo: el vuelto en córdobas y los aportes; y le quita
-- los pagos a proveedores anulados. El código sigue leyendo v_money_movement.
ALTER VIEW "v_money_movement" RENAME TO "v_money_movement_base";

CREATE VIEW "v_money_movement" AS
SELECT b.*
  FROM "v_money_movement_base" b
 WHERE NOT (b."ref_table" = 'supplier_payment'
            AND EXISTS (SELECT 1 FROM "supplier_payment" sp WHERE sp."id" = b."ref_id" AND sp."voided_at" IS NOT NULL))
UNION ALL
-- Los dólares que pagaron el vuelto: el cliente dio US$30 por US$27.40 → US$2.60 más en la gaveta…
SELECT (cp."paid_at" AT TIME ZONE 'America/Managua')::date, cp."paid_at", 'DOLARES_DEL_VUELTO', 'ENTRADA',
       lower(pm."name") = 'efectivo', pm."name", cp."currency",
       cp."cash_tendered" - cp."amount", cp."change_nio",
       'customer_payment', cp."id", NULL::int, NULL::int, NULL::int, 'Vuelto en córdobas', cp."received_by_user_id"
  FROM "customer_payment" cp
  JOIN "payment_method" pm ON pm."id" = cp."payment_method_id"
 WHERE cp."change_nio" IS NOT NULL
UNION ALL
-- …y los córdobas que salieron de la gaveta como vuelto.
SELECT (cp."paid_at" AT TIME ZONE 'America/Managua')::date, cp."paid_at", 'VUELTO_CORDOBAS', 'SALIDA',
       lower(pm."name") = 'efectivo', pm."name", 'NIO',
       cp."change_nio", cp."change_nio",
       'customer_payment', cp."id", NULL::int, NULL::int, NULL::int, 'Vuelto en córdobas', cp."received_by_user_id"
  FROM "customer_payment" cp
  JOIN "payment_method" pm ON pm."id" = cp."payment_method_id"
 WHERE cp."change_nio" IS NOT NULL
UNION ALL
-- Aportes a la caja (dinero que el dueño puso en la gaveta)
SELECT (ci."created_at" AT TIME ZONE 'America/Managua')::date, ci."created_at", 'APORTE_CAJA', 'ENTRADA',
       true, 'Efectivo', ci."currency",
       ci."amount",
       CASE WHEN ci."currency" = 'USD' THEN round(ci."amount" * ci."exchange_rate", 2) ELSE ci."amount" END,
       'cash_injection', ci."id", NULL::int, NULL::int, NULL::int,
       ci."purpose" || coalesce(' · ' || ci."notes", ''), ci."authorized_by_user_id"
  FROM "cash_injection" ci;
