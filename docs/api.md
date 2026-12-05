# API (tRPC)

> Un solo endpoint HTTP: `POST/GET /api/trpc/<router>.<procedimiento>`. No es REST: las pantallas llaman
> `api.<router>.<procedimiento>` con tipos generados de `AppRouter` (`src/server/api/root.ts`).
> Fuente: `src/server/api/routers/*.ts`. Q = consulta (query), M = cambio (mutation).

## Tipos de procedimiento (`src/server/api/trpc.ts`)

| Tipo | Quién puede |
| --- | --- |
| `publicProcedure` | Cualquiera (solo `auth.login`, `auth.logout`, `auth.me`) |
| `protectedProcedure` | Cualquier usuario con sesión |
| `permissionProcedure("x.y")` | Usuario cuyo perfil tiene **todos** los permisos indicados |

Errores: `UNAUTHORIZED` (sin sesión), `FORBIDDEN` (sin permiso, dice cuál), `BAD_REQUEST` con mensaje en español
(`fail()` en `server/api/errors.ts`), `data.zodError` (campos inválidos) y `data.drawerShort` (DEC-067: no alcanza la gaveta).

## Routers

### `auth`
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `login` | M | público | Usuario + clave → cookie de sesión; actualiza `last_login_at`, limpia sesiones vencidas |
| `logout` | M | público | Borra la sesión |
| `me` | Q | público | Usuario actual con permisos (o null) |
| `changePassword` | M | sesión | Cambiar la propia contraseña |

### `customer` — clientes y motos
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `list`, `get`, `motorcycleByPlate`, `statement` | Q | `clientes.ver` | Lista paginada, un cliente, moto por placa, estado de cuenta |
| `create`, `update` | M | `clientes.gestionar` | Cliente (opcionalmente con su primera moto) |
| `addMotorcycle`, `updateMotorcycle` | M | `clientes.gestionar` | Motos del cliente |
| `removeMotorcycle`, `restoreMotorcycle` | M | `clientes.gestionar` | Quitar moto / deshacer (DEC-064) |
| `addOpeningBalance` | M | `clientes.gestionar` | Deuda de antes del sistema |

### `inventory`
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `listProducts`, `byBarcode`, `get`, `movements` | Q | `inventario.ver` | Lista, escáner, ficha, kardex |
| `create`, `update`, `setActive`, `initialInventory` | M | `inventario.gestionar` | Producto, desactivar/reactivar, inventario inicial |
| `changePrice` | M | `inventario.precios` | Precio de venta + historial |
| `adjust` | M | `inventario.ajustar` | Ajuste de entrada/salida con nota |

### `sales` — ventas, cobros, devoluciones
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `listInvoices`, `searchInvoices`, `getInvoice`, `unitNet` | Q | `ventas.ver` | Registro de facturas con filtros y totales, detalle, valor neto por unidad |
| `create` | M | `ventas.crear` | Venta de mostrador (+ cobro si es contado). Descuento/crédito pueden pedir `authorizer` |
| `extendDueDate` | M | `ventas.ver` + autorización de crédito | Prórroga |
| `voidInvoice` | M | `ventas.anular` | Anular (dueño, 3 días) — DEC-055 |
| `createReturn` | M | `ventas.devoluciones` | Devolución con reembolso opcional — DEC-057 |
| `pendingForCustomer` | Q | `cobros.registrar` | Lo que debe un cliente, partida por partida |
| `registerPayment` | M | `cobros.registrar` | Abono repartido entre facturas y saldos iniciales — DEC-065/066 |
| `receivables`, `getPayment` | Q | `clientes.ver` | Cuentas por cobrar; un recibo de abono |

### `service` — taller
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `listOrders`, `workload`, `get`, `motorcycleHistory`, `warrantyClaims` | Q | `taller.ver` | Tablero, carga por responsable, orden, historial de la moto, garantías |
| `receive` | M | `taller.gestionar` | Recibir moto (cliente/moto nuevos en el mismo paso) — DEC-044/048/063 |
| `assignMechanic`, `setItems`, `setOdometer`, `setDiagnosis`, `changeStatus` | M | `taller.gestionar` | Responsable, trabajos, km, diagnóstico, estado |
| `addFault`, `decideFault` | M | `taller.gestionar` | Fallas adicionales y decisión del cliente |
| `close`, `cancel` | M | `taller.facturar` | Cerrar y cobrar / cancelar con cargo opcional — DEC-051 |
| `createWarrantyClaim` | M | `garantias.gestionar` | Reclamo de garantía |

### `purchasing` — compras y proveedores
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `suppliers`, `suppliersOverview`, `supplierProducts`, `supplierAccount`, `lastCosts` | Q | `compras.ver` | Proveedores, lo que se les debe, lo que venden, último costo por proveedor |
| `listInvoices`, `getInvoice`, `listPayments`, `getPayment` | Q | `compras.ver` | Compras y pagos |
| `saveSupplier` | M | `compras.gestionar` | Proveedor |
| `createInvoice` | M | `compras.gestionar` | Ingreso de mercadería (contado: origen del dinero; viaje opcional) — DEC-058/059 |
| `createReturn` | M | `compras.gestionar` | Devolución al proveedor |
| `voidInvoice` | M | `compras.gestionar` (+ ser dueño) | Anular compra — DEC-068 |
| `registerPayment` | M | `compras.gestionar` | Pago a proveedor con origen — DEC-058 |

### `trips` — viajes de compra (DEC-059)
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `expenseTypes`, `list`, `get` | Q | `compras.ver` | Tipos de gasto, viajes, un viaje completo |
| `create`, `update`, `addExpense`, `removeExpense`, `close` | M | `compras.gestionar` | Ciclo del viaje |
| `reopen` | M | `caja.corregir` | Reabrir un viaje cerrado hoy |

### `cash` — apertura, cierre y arqueo
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `status` | Q | sesión | ¿Hay caja abierta?, ¿es de hoy?, apertura sugerida |
| `current`, `history`, `movements`, `detail` | Q | `caja.arqueo` o `reportes.ver` | Caja abierta con lo esperado, historial, movimientos del día, una caja con bitácora |
| `open`, `close`, `cancelOpening` | M | `caja.arqueo` | Abrir, cerrar (contar), cancelar apertura |
| `reopen`, `correct`, `discardToday` | M | `caja.corregir` | Reabrir hoy, corregir un cierre, eliminar la de hoy |

### `money` — comprobantes
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `list`, `prefixes` | Q | `caja.arqueo`, `reportes.ver` o `caja.retiros` | Todos los documentos de dinero (`v_money_movement`) |

### `staff` — personal, pago a mecánicos, retiros
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `list`, `commissionMin`, `pending`, `payouts`, `cashWithdrawals`, `withdrawal` | Q | `personal.ver` | Personas, comisión mínima, lo pendiente de un mecánico, pagos, retiros |
| `save` | M | `admin.usuarios` | Persona del negocio — DEC-041/069 |
| `giveAdvance`, `createPayout`, `markPayoutPaid` | M | `personal.pagos` | Adelanto y pago del periodo |
| `withdrawCash`, `updateWithdrawal`, `voidWithdrawal` | M | `caja.retiros` | Retiros y su corrección/anulación — DEC-060 |

### `reports`
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `attention` | Q | sesión (cada aviso según permiso) | «Lo que necesita atención» |
| `period` | Q | `reportes.ver` | Reportes por periodo con comparación |

### `search`
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `global` | Q | sesión (filtra por permiso) | Buscador general |
| `products` | Q | `inventario.ver` | Productos tolerante a errores + filtros |
| `customers` | Q | `clientes.ver` | Clientes por nombre, teléfono, cédula o placa + filtros |

### `admin` — catálogos, usuarios y perfiles
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `catalog`, `motorcycleModels`, `serviceTypes`, `serviceCategories`, `discounts` | Q | sesión | Llenan los selects |
| `createCatalogItem`, `renameCatalogItem`, `setCatalogItemActive`, `deleteCatalogItem`, `mergeCatalogItem` | M | `catalogos.gestionar` | Catálogos con nombre — DEC-061 |
| `saveMotorcycleModel`, `setMotorcycleModelActive`, `deleteMotorcycleModel`, `mergeMotorcycleModel` | M | `catalogos.gestionar` | Modelos de moto |
| `saveServiceCategory`, `setServiceCategoryActive`, `deleteServiceCategory`, `saveServiceType` | M | `catalogos.gestionar` | Catálogo del taller |
| `saveDiscount` | M | `catalogos.gestionar` | Descuentos |
| `users`, `roles`, `permissions` | Q | `admin.usuarios` | Usuarios, perfiles, permisos |
| `createUser`, `updateUser` | M | `admin.usuarios` | Usuarios (desactivar cierra sus sesiones) |
| `saveRole` | M | `admin.usuarios` + contraseña | Permisos de un perfil — DEC-050 |

### `settings` — ajustes del negocio (DEC-070)
| Proc. | | Permiso | Qué hace |
| --- | --- | --- | --- |
| `general`, `printing` | Q | sesión | Lo que cualquier pantalla necesita (tipo de cambio sugerido, poco stock, datos de impresión) |
| `get` | Q | `ajustes.gestionar` | Todas las secciones con quién las cambió |
| `save` | M | `ajustes.gestionar` + contraseña | Guardar una sección |
| `saveLogo`, `removeLogo` | M | `ajustes.gestionar` + contraseña | Logo — DEC-071 |

## Autorizaciones en el mostrador

Algunas entradas llevan un campo opcional `authorizer: { username, password }` (`domain/authorize.ts`):
si quien está en sesión **no** tiene el permiso, otro usuario que sí lo tenga escribe su clave en la misma pantalla
y queda guardado como quien autorizó. Se usa para: descuento/rebaja (`ventas.autorizar_descuento`), crédito y prórroga
(`ventas.autorizar_credito`), precio fuera de rango en el taller (`taller.precio_especial`).

Las salidas de efectivo aceptan `drawerCover` (DEC-067): usuario y clave de un **dueño** y de dónde sale lo que falta.

## Permisos

Definidos en `src/server/auth/permissions.ts`; el seed los crea. Para agregar uno: agregarlo ahí, usarlo en el router y correr el seed
(o una migración, como hizo `9i` con `ajustes.gestionar`).

| Código | Qué permite | Encargado |
| --- | --- | :-: |
| `clientes.ver` | Ver clientes, motos y estados de cuenta | ✓ |
| `clientes.gestionar` | Crear y editar clientes y motos; saldos iniciales | ✓ |
| `inventario.ver` | Ver productos, existencias y kardex | ✓ |
| `inventario.gestionar` | Crear y editar productos; inventario inicial | |
| `inventario.ajustar` | Ajustes de inventario | |
| `inventario.precios` | Cambiar precios de venta | |
| `ventas.ver` | Ver facturas | ✓ |
| `ventas.crear` | Vender en mostrador | ✓ |
| `ventas.autorizar_descuento` | Autorizar descuentos | |
| `ventas.autorizar_credito` | Autorizar crédito y prórrogas | |
| `ventas.devoluciones` | Devoluciones de clientes | ✓ |
| `ventas.anular` | Anular facturas (dueños, 3 días) | |
| `cobros.registrar` | Abonos y pagos de clientes | ✓ |
| `taller.ver` | Ver órdenes | ✓ |
| `taller.gestionar` | Recibir, asignar, cambiar estados, fallas | ✓ |
| `taller.facturar` | Cerrar y cobrar órdenes | ✓ |
| `taller.precio_especial` | Cobrar fuera del rango de precio | |
| `garantias.gestionar` | Reclamos de garantía | ✓ |
| `compras.ver` | Ver proveedores y compras | ✓ |
| `compras.gestionar` | Compras, devoluciones y pagos a proveedores | ✓ |
| `personal.ver` | Ver personal, comisiones y adelantos | ✓ |
| `personal.pagos` | Adelantos y pago de periodo | |
| `caja.retiros` | Retiros de caja | |
| `caja.arqueo` | Abrir y cerrar caja | ✓ |
| `caja.corregir` | Reabrir, corregir y eliminar cajas | |
| `reportes.ver` | Reportes y Resumen | |
| `catalogos.gestionar` | Catálogos | |
| `admin.usuarios` | Usuarios, perfiles y permisos | |
| `ajustes.gestionar` | Ajustes del negocio (solo dueños) | |

El perfil **Dueño** tiene todos.
