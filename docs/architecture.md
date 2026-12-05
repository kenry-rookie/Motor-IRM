# Arquitectura

> Fuente de verdad: el código de la rama `feature/settings` (migración `9i`, 05-dic-2026).
> Si algo de aquí no coincide con el código, **manda el código** y este documento está desactualizado.

Motor IRM es **una sola aplicación web** (Next.js) que corre en la misma computadora que su base de datos
(PostgreSQL). No hay servidor en internet: el navegador abre `http://localhost:3100` (o `127.0.0.1:3100` en Windows)
en una ventana propia, sin barra de direcciones, para que se sienta como un programa de escritorio.

```
┌──────────────────────── La computadora del negocio ────────────────────────┐
│                                                                            │
│  Ventana "Motor IRM"  ──HTTP──►  Next.js (Node.js)  ──SQL──►  PostgreSQL   │
│  (Safari/Edge en modo app)       · pantallas (React)          · tablas     │
│                                  · API tRPC /api/trpc         · CHECK/FK   │
│                                  · reglas (server/domain)     · triggers   │
│                                                               · vistas v_* │
└────────────────────────────────────────────────────────────────────────────┘
```

## Stack (versiones del `package-lock.json`)

| Pieza | Para qué | Por qué esta |
| --- | --- | --- |
| **Next.js 15** (App Router) + **React 19** | Pantallas y servidor en un solo proyecto | Un solo proceso que instalar y arrancar en la PC del negocio |
| **TypeScript** | Todo el código | Los errores de tipos salen al compilar, no en el mostrador |
| **tRPC 11** | La API entre pantallas y servidor | El cliente recibe los tipos de entrada/salida de `AppRouter`; no hay contratos escritos a mano |
| **Zod 3** | Validar toda entrada a la API | Mensajes en español (`z.setErrorMap` en `constants.ts`) |
| **Prisma 6** | Acceso a datos y migraciones | El esquema vive en `prisma/migrations` (DEC-040) |
| **PostgreSQL 17** | Base de datos | Las reglas críticas viven en la base: CHECK, FK compuestas, triggers y vistas |
| **SuperJSON** + **decimal.js** | Transportar `Decimal` y `Date` sin perder precisión | El dinero **nunca** es un `number` de JavaScript |
| **Tailwind CSS 4** | Estilos | — |
| **Vitest 3** | Pruebas de integración contra PostgreSQL real | — |

Proyecto creado con *create-t3-app* 7.40 (T3 Stack).

## Capas del código

```
src/
  app/                    PANTALLAS (Next.js App Router)
    login/                  inicio de sesión (pública)
    (app)/                  todo lo que pide sesión; layout.tsx redirige a /login sin ella
    imprimir/               comprobantes para imprimir (sin menú, siempre blanco y negro; piden sesión)
    _components/            piezas compartidas: shell (menú), pickers, catálogo, ventanas de confirmación…
    api/trpc/[trpc]/        el único endpoint HTTP de la API
  trpc/                   CLIENTE tRPC: react.tsx (pantallas), server.ts (server components), query-client.ts
  lib/                    código que usan cliente y servidor: formato de dinero/fechas, teléfonos,
                          números de documento (business.ts), bus de «no alcanza la gaveta»
  server/
    api/
      trpc.ts               contexto, middlewares y tipos de procedimiento
      root.ts               el router principal: un router por área
      routers/*.ts          14 routers (ver docs/api.md)
      errors.ts             errores de PostgreSQL → mensajes en español
    auth/                   contraseñas (scrypt), sesiones, catálogo de permisos y roles
    domain/                 REGLAS DEL NEGOCIO compartidas por varios routers
    db.ts                   cliente de Prisma (uno por proceso)
generated/prisma/         cliente de Prisma generado (no se sube a git)
prisma/                   schema.prisma, migraciones SQL, seed y datos de demostración
```

### `server/domain/` — dónde están las reglas

| Archivo | Qué decide |
| --- | --- |
| `constants.ts` | Valores permitidos de cada columna con `CHECK … IN (…)`, etiquetas en español, piezas Zod (`zMoney`, `zPhone`, `zDay`…), día de hoy en Managua |
| `money.ts` | Aritmética exacta (`Prisma.Decimal`), conversión USD → NIO |
| `billing.ts` | Líneas de factura con precios **tomados de la base** (nunca del cliente), descuentos, crédito, cobro de contado, vuelto en córdobas (DEC-066), interés estimado |
| `inventory.ts` | `recordMovement`: la **única** forma de cambiar existencias; `lastCost` (DEC-024) |
| `balances.ts` | Lee las vistas de saldos y comisiones (DEC-042) |
| `cash.ts` | Arqueo: cuánto debería haber en la gaveta, `requireOpenCash`, reglas del cierre |
| `drawer.ts` | DEC-067: ¿alcanza el efectivo para esta salida? Si no, aporte autorizado por un dueño |
| `authorize.ts` | Autorizaciones en el mostrador (descuento, crédito, precio especial) con usuario y clave de otro |
| `commission.ts` | Adelantos no liquidados de un mecánico |
| `search.ts` / `global-search.ts` | Búsqueda tolerante a errores (pg_trgm + unaccent) y buscador general |
| `trips.ts` | Viajes de compra: candado y resumen |
| `settings.ts` | Ajustes del negocio con sus valores por defecto (DEC-070), logo (DEC-071) |
| `sql.ts` | SQL crudo sin fragmentos anidados (DEC-046) |

## Cómo viaja una operación (ejemplo: vender en Caja)

1. La pantalla `src/app/(app)/ventas/page.tsx` llama `api.sales.create.useMutation()` (cliente tRPC).
2. La petición llega a `src/app/api/trpc/[trpc]/route.ts` → `createTRPCContext` lee la cookie `mirm_session`,
   busca la sesión (`app_session`, solo se guarda el SHA-256 del token) y arma `ctx.user` con sus permisos.
3. Middlewares en orden: `timingMiddleware` → `dbErrorMiddleware` → `authMiddleware` → permiso (`ventas.crear`).
4. Zod valida la entrada. Un error de Zod vuelve con `data.zodError` para marcar el campo.
5. El router abre **una transacción** (`ctx.db.$transaction`) y usa `domain/`:
   precios desde la tabla `product`, descuentos, `createInvoice` → líneas → movimientos `VENTA` → pago.
6. PostgreSQL revisa lo suyo: el trigger de stock (`tg_inventory_movement_apply_stock`) baja `product.stock`,
   `ck_product_stock` impide quedar en negativo, `tg_sale_invoice_line_min_price` impide vender bajo costo…
   Si algo falla, **se deshace todo** (no quedan facturas a medias).
7. `dbErrorMiddleware` convierte la violación de la base (p. ej. `ck_product_stock`) en un mensaje legible
   (`errors.ts`). Un error inesperado nunca muestra detalles internos: «Ocurrió un error inesperado…».
8. La respuesta viaja con SuperJSON (los `Decimal` llegan como `Decimal`, no como `number`).

**Regla de oro:** la pantalla calcula totales solo como vista previa; **el servidor vuelve a calcular todo**.
Las columnas de auditoría (`created_by_user_id`, `received_by_user_id`…) se llenan siempre con `ctx.user.id`,
nunca con lo que mande el cliente (API-006).

## Doble defensa: API + base de datos

Las reglas importantes se revisan **dos veces**:

- en la **API**, para dar un mensaje claro antes de intentar («La moto ya está en el taller: orden OS-000045»);
- en la **base**, para que ni un error de programación ni un script puedan romperlas
  (`CHECK`, FK compuestas, triggers, índices únicos parciales).

Ejemplos: una moto no tiene dos órdenes abiertas (`assertNotInWorkshop` + `tg_service_order_one_open_per_motorcycle`),
un dueño no lleva comisión (`responsibleRate` + `tg_service_order_check_responsible`), una factura anulada no recibe
abonos (API + `tg_customer_payment_allocation_not_voided`). La lista completa está en [database.md](database.md).

## Seguridad

| Tema | Cómo |
| --- | --- |
| Contraseñas | `scrypt` de Node (N=16384, r=8, p=1, sal aleatoria). Formato `scrypt$N$r$p$sal$hash`: los parámetros viajan con el hash y se pueden subir después |
| Sesión | Token aleatorio de 32 bytes en cookie `mirm_session` (`HttpOnly`, `SameSite=Lax`). En la base solo su SHA-256. Cookie **de sesión del navegador**: al cerrar la app se olvida. Además vence a las **14 h** en el servidor |
| `Secure` | Solo con `COOKIE_SECURE=true` (el sistema corre en `http://localhost`, donde Safari rechaza cookies `Secure`) |
| Usuario o clave incorrectos | Mismo mensaje exista o no el usuario |
| Desactivar usuario o perfil | Su sesión deja de valer en la siguiente petición |
| Permisos | Códigos `area.accion` (`src/server/auth/permissions.ts`), por perfil (`role_permission`). Cada procedimiento declara el suyo |
| Firma del dueño | Cambiar permisos, guardar Ajustes y cubrir un faltante de la gaveta piden **la contraseña aunque ya esté en sesión** (DEC-050, DEC-067, DEC-070) |
| Red | En Windows el servidor escucha solo en `127.0.0.1` (nadie más en la red lo alcanza). En la Mac, `scripts/desktop/motor-irm.sh` arranca `next start` **sin** `-H`, así que escucha en todas las interfaces: otra computadora de la misma red Wi-Fi podría abrir la pantalla de inicio de sesión |

## Dinero, fechas y números de documento

- **Dinero:** `DECIMAL(12,2)` en la base, `Prisma.Decimal` en el servidor, texto (`"150.50"`) al viajar en las entradas (`zMoney`).
  Todo saldo se expresa en **córdobas** (DEC-025); un pago en dólares guarda su tipo de cambio.
- **Fechas:** todo instante es `TIMESTAMPTZ` y la base usa la zona `America/Managua` (DEC-038). Los días de calendario son `DATE`.
  «Hoy» siempre es hoy en Managua (`todayInManagua()`), aunque la PC tenga otra zona.
- **Números de documento:** prefijo + id con 6 dígitos (`src/lib/business.ts`):
  `F` factura · `R` recibo de abono · `D` devolución · `RT` retiro · `PP` pago a proveedor · `C` compra · `V` viaje ·
  `OS` orden de servicio · `AD` adelanto · `PM` pago a mecánico · `G` garantía · `AC` aporte a caja.
  Una factura con número de talonario (`invoice_number`) muestra ese número.

## Cosas del cliente que conviene conocer

- `src/trpc/query-client.ts`: si una mutación falla con `drawerShort` (DEC-067), avisa al `DrawerCoverHost`
  (`_components/drawer-cover.tsx`), que abre la ventana para que un dueño autorice y **repite la misma operación**.
- `src/lib/exchange-rate.ts`: recuerda el último tipo de cambio escrito en esa computadora (si Ajustes no sugiere uno).
- `ventas/tabs-store.ts`: Caja maneja varias cuentas abiertas a la vez (pestañas) y las conserva como borrador.
- Atajos en Caja: **F2** buscar producto · **F8** venta nueva · **F9** cobrar la pestaña abierta.
