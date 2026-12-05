# Base de datos

> Fuente de verdad: `prisma/migrations/` (DEC-040). `prisma/schema.prisma` describe las tablas para Prisma, pero
> **los CHECK, índices especiales, triggers, vistas y la zona horaria solo existen en las migraciones SQL**.
> `db/01_schema.sql` es una copia legible que se genera con `npm run db:dump-schema` (no se edita a mano).

PostgreSQL 17 · zona horaria de la base `America/Managua` · extensiones `pg_trgm` y `unaccent` (vienen con PostgreSQL).

## Convenciones

| Qué | Regla |
| --- | --- |
| Nombres | Tablas y columnas en `snake_case` inglés; en TypeScript `PascalCase`/`camelCase` (`@@map`/`@map`) |
| Llaves | PK `id` (sustituta, autoincremental); FK `<tabla>_id` |
| Restricciones | `pk_…`, `uq_…`, `fk_…`, `ck_…`, índices `ix_…`, triggers `tg_…` con su función `fn_…`, vistas `v_…` |
| Borrado | **Todas** las FK son `ON DELETE RESTRICT` (DEC-027): un registro del negocio nunca se borra ni queda en NULL por accidente |
| Dinero | `DECIMAL(12,2)`; tasas (comisión, interés) `DECIMAL(5,4)` de 0 a 1 |
| Instantes | `TIMESTAMPTZ(0)` (DEC-038); días de calendario `DATE` |
| Valores fijos | `CHECK … IN (…)` (DEC-026); la misma lista está en `src/server/domain/constants.ts` |
| Sin duplicados por mayúsculas | Índices únicos sobre `lower(name)` / `upper(plate)` |
| Lo que «se deriva» | Saldos, comisiones, márgenes y movimientos de dinero son **vistas**, no columnas (DEC-020, DEC-042). Única excepción: `product.stock`, que mantiene un trigger (DEC-039) |

## Tablas (52) por área

### Seguridad
| Tabla | Qué guarda |
| --- | --- |
| `role`, `permission`, `role_permission` | Perfiles («Dueño», «Encargado»…), códigos de permiso y qué perfil tiene qué |
| `staff` | Toda persona del negocio. `kind`: `DUENO` / `MECANICO` / `ENCARGADO`; `can_repair`; `commission_rate` (NULL = sin comisión); `full_rate` = mecánico «al 100 %» (DEC-041, DEC-069) |
| `app_user` | Quién entra al sistema: usuario, hash de contraseña, perfil y (opcional) la persona de `staff` (DEC-045) |
| `app_session` | Sesiones abiertas: SHA-256 del token y vencimiento |

### Catálogos
| Tabla | Qué guarda |
| --- | --- |
| `payment_method` | Efectivo, Transferencia, Tarjeta… («Efectivo» está protegido: el código depende de él) |
| `return_reason`, `cash_withdrawal_reason`, `trip_expense_type` | Motivos de devolución, de retiro y tipos de gasto de viaje |
| `discount` | Descuentos de catálogo: `PORCENTAJE` (0–1) o `MONTO` |
| `service_category`, `service_type` | Trabajos del taller por categoría, con precio de referencia y rango `[min_price, max_price]` (DEC-048) |
| `motorcycle_brand`, `motorcycle_model` | Marcas y modelos de moto: solo se eligen del catálogo (DEC-044) |
| `product_category`, `product_brand` | Categorías y marcas de producto |

Casi todos tienen `active` (desactivado = no se ofrece en las listas, DEC-061).

### Clientes y motos
| Tabla | Qué guarda |
| --- | --- |
| `customer` | Cliente: nombre, teléfono con formato (DEC-047), cédula, dirección |
| `motorcycle` | Moto de un cliente: modelo, color, placa, chasis. `released_at` = ya no es suya (la vendió, DEC-064): deja de salir pero conserva su historial |
| `customer_opening_balance` | Deudas de antes del sistema (cuaderno, teléfono) |

### Productos e inventario
| Tabla | Qué guarda |
| --- | --- |
| `product` | Producto: código de barras (8–14 dígitos), precio de lista, `stock` (copia mantenida por trigger), calidad `ALTA/MEDIA/BAJA`, `active` |
| `product_price_history` | Cada cambio de precio de venta, quién y cuándo (DEC-022) |
| `inventory_movement` | **Kardex**. Cada entrada (`COMPRA`, `DEVOLUCION_CLIENTE`, `INVENTARIO_INICIAL`, `AJUSTE_ENTRADA`) y salida (`VENTA`, `USO_SERVICIO`, `DEVOLUCION_PROVEEDOR`, `GARANTIA`, `AJUSTE_SALIDA`) con su costo unitario y **un solo origen** (arco exclusivo, DEC-014/019). Solo inserción |

### Ventas y cobros
| Tabla | Qué guarda |
| --- | --- |
| `sale_invoice` | Factura: de mostrador o de una orden (`service_order_id`, máximo una por orden). `CONTADO`/`CREDITO`, vencimiento, interés mensual, quién autorizó el crédito |
| `sale_invoice_line` | Líneas: `PRODUCTO`, `MANO_OBRA` (siempre un trabajo del catálogo o una falla adicional) o `CARGO_EXTERNO` (torno, soldadura hecha afuera). Descuento y quién lo autorizó |
| `sale_invoice_void` | Anulación (DEC-055): motivo, quién, cuándo, efectivo devuelto. La factura no se borra |
| `customer_return`, `customer_return_line` | Devoluciones de productos, con el efectivo devuelto (`refund_amount`, DEC-057). FK compuestas prueban que la línea devuelta es de esa factura |
| `customer_payment` | Cobro: monto, moneda (`NIO`/`USD`), tipo de cambio, método; `cash_tendered` y `change_nio` para el vuelto en córdobas (DEC-066) |
| `customer_payment_allocation` | A qué deuda va cada parte del cobro: una factura **o** un saldo inicial (exactamente uno) |

### Taller
| Tabla | Qué guarda |
| --- | --- |
| `service_order` | La moto recibida (DEC-037: existe antes y sin factura): responsable, porcentaje congelado, km, diagnóstico, trabajo pedido |
| `service_order_item` | Los trabajos del catálogo de esa orden (al menos uno) |
| `service_order_status_change` | Historial de estados; el estado actual es el último (`v_service_order_status`) |
| `additional_fault` | Fallas encontradas durante la reparación con su precio propuesto y la decisión del cliente (`PENDIENTE/ACEPTADA/RECHAZADA`) |
| `warranty_claim` | Reclamo de garantía: `CUBIERTO`, `FALLA_DISTINTA`, `FUERA_DE_PLAZO`, `REEMBOLSO` |

### Compras
| Tabla | Qué guarda |
| --- | --- |
| `supplier` | Proveedor, si da garantía, saldo inicial |
| `purchase_invoice`, `purchase_invoice_line` | Compra (contado/crédito, descuento de factura, viaje al que pertenece) y sus líneas con costo. Anulación en la misma fila (DEC-068) |
| `supplier_return`, `supplier_return_line` | Devolución al proveedor: `REPOSICION` (cambian la mercadería, la deuda sigue), `DINERO` o `DESCUENTO` |
| `supplier_payment` | Pago a proveedor con **de dónde salió el dinero**: `CAJA`, `FUERA_DE_CAJA`, `VIAJE` (DEC-058) |
| `purchase_trip`, `purchase_trip_expense` | Viaje de compras: dinero llevado de la gaveta, otros fondos, gastos y vuelto (DEC-059) |

### Dinero de la gaveta y personal
| Tabla | Qué guarda |
| --- | --- |
| `cash_session` | Apertura y cierre de caja, una por día de negocio: apertura C$/US$, esperado, contado, diferencia, nota (9c) |
| `cash_session_change` | Bitácora de reabrir / corregir / eliminar cajas (solo inserción, 9e) |
| `cash_withdrawal`, `cash_withdrawal_change` | Retiros de caja y su bitácora de correcciones y anulación (DEC-060) |
| `cash_injection` | Aporte de un dueño a la gaveta cuando no alcanzaba para una salida (DEC-067). Solo inserción |
| `staff_advance` | Adelantos a mecánicos |
| `staff_payout` | Pago de un periodo trabajado a un mecánico (DEC-030) |

### Ajustes
| Tabla | Qué guarda |
| --- | --- |
| `app_setting` | Clave → valor de los Ajustes del negocio (DEC-070). Si falta una fila, vale el defecto de `settings.ts` |
| `app_logo` | Una sola fila (`id = 1`): logo PNG/JPG ≤ 200 KB, en la base para que entre en los respaldos (DEC-071) |

## Vistas

| Vista | Qué responde | Migración |
| --- | --- | --- |
| `v_invoice_balance` | Saldo de cada factura: total − devuelto − (pagado − reembolsado) | 4, 7, 9f |
| `v_opening_balance_remaining` | Lo que queda de cada saldo inicial de cliente | 4 |
| `v_customer_balance` | Lo que debe cada cliente (y cuánto vencido) | 4 |
| `v_purchase_invoice_balance` | Lo que se debe de cada compra (sin las anuladas) | 4, 9h |
| `v_supplier_balance` | Lo que se le debe a cada proveedor | 4, 9h |
| `v_mechanic_unpaid_commission` | Órdenes entregadas con comisión sin pagar (no incluye dueños ni «100 %») | 4, 7 |
| `v_product_margin` | Último costo y margen por producto | 4 |
| `v_service_order_status` | Estado actual de cada orden | 4 |
| `v_product_overview`, `v_customer_overview`, `v_supplier_product` | Datos ya combinados para los filtros de las listas (DEC-049) | 5, 9g, 9h |
| `v_purchase_trip_summary` | Por viaje: llevado, comprado, pagado, gastado, vuelto esperado y diferencia | 9f, 9h |
| **`v_money_movement`** | **Todo el dinero que entra o sale**, una fila por documento y motivo, con `in_drawer` (¿tocó la gaveta?). La usan el arqueo, Comprobantes y el Resumen (DEC-058) | 9f, 9h |
| `v_product_stock_mismatch` | Control: productos cuyo `stock` no coincide con el kardex (debe devolver 0 filas) | 1 |

Los motivos de `v_money_movement` (`MONEY_KINDS` en `constants.ts`):
**entran** `COBRO_VENTA`, `COBRO_TALLER`, `ABONO_CLIENTE`, `COBRO_SIN_REPARTIR`, `VUELTO_VIAJE`, `DOLARES_DEL_VUELTO`, `APORTE_CAJA`;
**salen** `RETIRO`, `PAGO_PROVEEDOR`, `DINERO_VIAJE`, `GASTO_VIAJE`, `ADELANTO_MECANICO`, `PAGO_MECANICO`,
`REEMBOLSO_DEVOLUCION`, `REEMBOLSO_ANULACION`, `REEMBOLSO_GARANTIA`, `VUELTO_CORDOBAS`.

## Triggers (reglas que la base hace cumplir)

| Trigger | Regla |
| --- | --- |
| `tg_inventory_movement_apply_stock` | Cada movimiento suma o resta en `product.stock` (DEC-039); `ck_product_stock` impide quedar bajo 0 |
| `tg_inventory_movement_append_only` | El kardex no se edita ni se borra: se corrige con un ajuste |
| `tg_product_guard_stock` | `product.stock` solo cambia por movimientos; un producto nuevo empieza en 0 |
| `tg_sale_invoice_line_min_price` | No se vende con rebaja por debajo del último costo (DEC-052) |
| `tg_sale_invoice_void_check` | Anular: solo un dueño, máximo 3 días, sin comisión ya pagada (DEC-055) |
| `tg_customer_payment_allocation_not_voided`, `tg_customer_return_not_voided` | Una factura anulada no recibe abonos ni devoluciones |
| `tg_service_order_check_responsible` | Responsable = mecánico o dueño que repara; un dueño nunca lleva porcentaje (DEC-041) |
| `tg_service_order_has_items` (diferido), `tg_service_order_item_keep_one` | Toda orden tiene al menos un trabajo (DEC-048) |
| `tg_service_order_status_guard` | Después de `ENTREGADA`/`CANCELADA` no hay más estados; `TERMINADA`/`EN_PRUEBA` no se cancela (DEC-051) |
| `tg_service_order_one_open_per_motorcycle` | Una moto no tiene dos órdenes abiertas (DEC-063) |
| `tg_staff_commission_min` | El porcentaje de un mecánico respeta la comisión mínima de Ajustes (DEC-069) |
| `tg_purchase_invoice_trip_open`, `tg_purchase_trip_expense_trip_open` | Un viaje cerrado no recibe facturas ni gastos |
| `tg_supplier_payment_invoice_not_voided`, `tg_supplier_return_invoice_not_voided` | Una compra anulada no recibe pagos ni devoluciones |
| `tg_cash_session_no_delete` | Una caja cerrada no se borra (solo la de hoy, por un administrador, con bitácora) |
| `tg_cash_withdrawal_no_delete` | Un retiro no se borra: se anula |
| `tg_cash_session_change_append_only`, `tg_cash_withdrawal_change_append_only`, `tg_cash_injection_append_only` | Bitácoras y aportes: solo se agregan |

Además: índice único parcial `uq_cash_session_one_open` (una sola caja abierta) y `uq_cash_session_business_day` (una por día);
`ck_customer_payment_change` (vuelto en córdobas solo en pagos en dólares en que se entregó de más); teléfonos con
`mirm_phone_valid()`; `mirm_norm()` (unaccent inmutable) para los índices de búsqueda por trigramas.

## Historial de migraciones

| Migración | Qué trajo |
| --- | --- |
| `0_init` | Todas las tablas del modelo v2, CHECKs, índices `lower()`/`upper()` |
| `1_decisions_api_001_003` | Orden con id propio (DEC-037), `TIMESTAMPTZ` + zona Managua (DEC-038), stock por trigger (DEC-039) |
| `2_app_session` | Sesiones de inicio de sesión |
| `3_fuzzy_search` | `pg_trgm` + `unaccent`, índices de trigramas |
| `4_staff_kind_and_balance_views` | Tipo de persona y quién repara (DEC-041); vistas de saldos y comisiones (DEC-042) |
| `5_workshop_catalog_phones_filters` | Catálogo de trabajos (DEC-048), teléfonos con formato (DEC-047), vistas para filtros (DEC-049) |
| `6_order_status_guard_min_price` | Estados finales de la orden (DEC-051), precio mínimo = último costo (DEC-052) |
| `7_sale_invoice_void` | Anulación de facturas (DEC-055) |
| `8_full_rate_mechanic_not_paid` | El mecánico «al 100 %» no se paga por el sistema |
| `9_barcode_digits_only` | Código de barras: solo 8–14 dígitos |
| `9a_cash_purchases_paid` | Una compra de contado queda pagada al registrarla |
| `9b_product_active` | Productos activos / desactivados |
| `9c_cash_session` | Apertura, cierre y arqueo de caja |
| `9d_cash_session_cancel_opening` | Cancelar una apertura hecha por error |
| `9e_cash_session_corrections` | Reabrir, corregir y eliminar cajas + bitácora; permiso `caja.corregir` |
| `9f_cash_flows_purchase_trips` | Catálogos con `active` (DEC-061), reembolso en devoluciones (DEC-057), origen del pago a proveedor (DEC-058), viajes de compra (DEC-059), retiros con bitácora (DEC-060), `v_money_movement` |
| `9g_reception_guard_motorcycle_release` | Una moto no se recibe dos veces (DEC-063), motos que ya no son del cliente (DEC-064) |
| `9h_change_cover_purchase_void_pay_mode` | Vuelto en córdobas (DEC-066), aportes a la caja (DEC-067), anular compras (DEC-068), forma de pago del mecánico y comisión mínima (DEC-069), tabla `app_setting` |
| `9i_business_settings` | Ajustes del negocio y permiso `ajustes.gestionar` (DEC-070), `app_logo` (DEC-071), impresión configurable (DEC-072) |

> **Por qué `9a`, `9b`…:** Prisma ordena las migraciones como texto («10» quedaría antes que «9»).

## Cambiar el esquema

> **Nunca `prisma db push`**: crea las tablas sin CHECK, índices especiales, triggers ni vistas.

1. Editar `prisma/schema.prisma`.
2. `npm run db:migrate:new -- --name <cambio>` → genera la migración **sin aplicarla**. Nombrarla siguiendo la serie (`9j_…`).
3. Revisar el SQL y agregar a mano lo que Prisma no expresa (CHECK, triggers, vistas, datos existentes).
4. Si un `CHECK … IN` cambia, cambiar también `src/server/domain/constants.ts`.
5. `npm run db:migrate` → `npm test` → `npm run db:dump-schema` (actualiza `db/01_schema.sql`).
