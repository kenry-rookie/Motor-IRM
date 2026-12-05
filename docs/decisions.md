# Decisiones implementadas en el código

> Índice de las decisiones (`DEC-xxx`) **tal como están en el código** hoy. Sirve para ir de una decisión a
> los archivos donde vive, y al revés (`grep -rn "DEC-0xx" src prisma tests`).
>
> La nota completa de cada decisión (contexto, alternativas, por qué y qué la reemplazó) está en
> [`Documentation/decisions/`](../Documentation/decisions/). El índice con el estado de todas está en
> [`Documentation/README.md`](../Documentation/README.md#decisiones).

## Modelo y base (S5–S6, antes de programar)

| DEC | Decisión | Dónde |
| --- | --- | --- |
| 007 | Movimiento de inventario y retiro de caja como registros propios | `inventory_movement`, `cash_withdrawal` |
| 011, 017 | Documento cobrable: en la base es `sale_invoice` (venta de mostrador o factura de una orden); no existe tabla `billable_document` | `0_init`, DEC-037 |
| 014, 019 | Arco exclusivo: cada movimiento de inventario tiene un solo origen | `0_init` |
| 020 | Atributos derivados como vistas | vistas `v_*` |
| 024 | Costo de una salida = último costo (provisional) | `domain/inventory.ts` (`lastCost`) |
| 025 | Saldos en córdobas; dólares con tipo de cambio | `domain/money.ts` |
| 026 | Listas de valores como `CHECK` | `0_init`, `domain/constants.ts` |
| 027 | Sin borrado en cascada (`RESTRICT`) | todas las FK |
| 029 | Redundancia controlada con FK compuestas | líneas de factura ↔ orden (migración `1`), devoluciones de cliente |
| 030 | Periodo de pago del mecánico = días trabajados | `routers/staff.ts` |
| 033 | Stack TypeScript + Node.js | — |
| 034 → 040 | El DDL manual dejó de ser la fuente; ahora lo son las migraciones de Prisma | `prisma/migrations`, `db/01_schema.sql` (generado) |

## Programación — fase 1 (07 al 11-nov-2026)

| DEC | Decisión | Dónde |
| --- | --- | --- |
| 037 | La orden de servicio tiene id propio y existe sin factura; la factura apunta a la orden | migración `1`, `routers/service.ts` |
| 038 | `TIMESTAMPTZ` y zona `America/Managua` | migración `1`, `todayInManagua()` |
| 039 | `product.stock` lo mantiene un trigger desde el kardex | migración `1`, `domain/inventory.ts` |
| 040 | Las migraciones de Prisma son la única fuente del esquema | `prisma/migrations` |
| 041 | Responsable de la orden: mecánico o dueño; el dueño no lleva comisión | migración `4`, `tg_service_order_check_responsible` |
| 042 | Saldos, comisiones y márgenes como vistas SQL | migración `4`, `domain/balances.ts` |
| 043 | Una búsqueda, un reporte, un juego de selectores | `domain/search.ts`, `routers/reports.ts`, `_components/pickers.tsx` |
| 044 | Marcas y modelos de moto solo del catálogo | `service.receive`, `/admin/motos` |
| 045 | El inicio de sesión vive solo en `app_user` | `auth/`, `/ajustes/usuarios` |
| 046 | SQL crudo sin fragmentos anidados (Turbopack los rompe) | `domain/sql.ts` |
| 047 | Formato de teléfonos | migración `5`, `lib/phone.ts`, `zPhone` |
| 048 | Trabajos del taller desde un catálogo; mínimo uno por orden | migración `5`, `/admin/trabajos` |
| 049 | Los filtros los hace la base | vistas `v_*_overview` |
| 050 | Cambiar permisos pide la contraseña | `admin.saveRole` |
| 051 | Una orden terminada no se cancela | migración `6` |
| 052 | Precio rebajado en lugar de descuento manual; nunca bajo el costo | migración `6`, `domain/billing.ts` |
| 053 | Comprobante de venta y recibo de abono impresos | `src/app/imprimir/` |
| 054 | Registro de facturas, confirmación del cobro y menú de Administración | `/facturas` |
| 055 | Anular facturas (dueño, 3 días, nada se borra) | migración `7`, `sales.voidInvoice` |
| 056 | Pago a mecánicos como área propia del menú | `/pagos` |

## Revisión de Kenry del 23-nov-2026 (migraciones `9f`, `9g`)

| DEC | Decisión | Dónde |
| --- | --- | --- |
| 057 | El efectivo devuelto en una devolución es parte de la devolución (no un retiro) y el saldo de la factura lo descuenta | `sales.createReturn`, `v_invoice_balance` |
| 058 | Todo el dinero que entra o sale en una sola vista (`v_money_movement`); el pago a proveedor dice de dónde salió el dinero (`CAJA`, `FUERA_DE_CAJA`, `VIAJE`) | migración `9f`, `domain/cash.ts`, `/comprobantes` |
| 059 | Viaje de compras: dinero llevado, facturas, gastos (solo se registran) y vuelto | `routers/trips.ts`, `/compras/viajes/[id]` |
| 060 | Retiros: se corrigen o anulan con motivo y bitácora, nunca se borran | `staff.updateWithdrawal`, `voidWithdrawal` |
| 061 | Catálogos: activo/inactivo, eliminar lo que no se usó, unir lo mal escrito | `routers/admin.ts` |
| 062 | En el negocio: PC Windows sin Docker | `scripts/windows/` |
| 063 | Una moto que ya está en el taller no se recibe otra vez | migración `9g`, `assertNotInWorkshop` |
| 064 | «Quitar moto»: se elimina si nunca entró al taller; si tiene historial, se suelta | migración `9g`, `customer.removeMotorcycle` |
| 065 | Un abono no puede ser mayor que lo que paga | `sales.registerPayment` |

## Pruebas de Kenry del 02-dic-2026 (migración `9h`)

| DEC | Decisión | Dónde |
| --- | --- | --- |
| 066 | Pago en dólares en efectivo: el vuelto se da en córdobas (salvo dólares exactos); se guarda lo entregado y el vuelto | `domain/billing.ts` (`usdCashChange`), `ck_customer_payment_change` |
| 067 | Si la gaveta no alcanza para una salida, un dueño autoriza con su clave el aporte de lo que falta | `domain/drawer.ts`, `cash_injection`, `_components/drawer-cover.tsx` |
| 068 | Anular una compra mal registrada (dueño, 3 días, mercadería completa) | `purchasing.voidInvoice` |
| 069 | Un mecánico va «al 100 %» o tiene porcentaje ≥ comisión mínima (20 %); ya no hay «sin comisión» por accidente | `staff.save`, `tg_staff_commission_min` |

## Ajustes del negocio (05-dic-2026, migración `9i`)

| DEC | Decisión | Dónde |
| --- | --- | --- |
| 070 | Pantalla «Ajustes del negocio», solo dueños, con contraseña al guardar y valores por defecto en el código | `domain/settings.ts`, `routers/settings.ts`, `/ajustes` |
| 071 | El logo vive en la base (una fila, PNG/JPG ≤ 200 KB) para entrar en los respaldos | `app_logo` |
| 072 | Impresión configurable: papel, margen, letra, qué se muestra, con vista previa | `/ajustes/impresion`, `src/app/imprimir/` |
| 073 | Usuarios y Permisos por perfil pasan de Administración a Ajustes | `/ajustes/usuarios`, `/ajustes/permisos` |

## Preguntas abiertas que el código todavía trata como provisionales

| Pregunta | Estado en el código |
| --- | --- |
| Q-008, Q-010, Q-047 — qué puede hacer cada perfil | El seed da todo al Dueño y el día a día al Encargado; los dueños lo cambian en Ajustes |
| Q-021, Q-050 — interés de los créditos | Los dueños respondieron (8 % solo cuando ellos lo aplican); el código todavía **solo lo estima** al mostrar (`estimatedInterest`) |
| DEC-024 — costo de salida | Último costo (no promedio) |
