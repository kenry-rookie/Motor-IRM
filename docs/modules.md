# Cómo funciona el sistema (por área)

> Qué hace cada pantalla, qué reglas aplica y dónde está en el código. Fuente: el código (migración `9i`).
> El menú solo muestra las áreas para las que el perfil tiene permiso (`src/app/_components/shell.tsx`).

## Un día en el negocio

```
Abrir caja ─► Vender en Caja / Recibir motos / Cobrar abonos / Comprar ─► Cerrar caja (arqueo)
   (arqueo)         todo lo que mueve dinero exige la caja de HOY abierta          contar el dinero
```

1. **Al llegar:** *Apertura y cierre* → «Abrir caja» con el efectivo con que se empieza (C$ y US$). El sistema sugiere lo contado al cerrar la caja anterior.
2. **Durante el día:** ventas de mostrador, motos que entran y salen del taller, abonos de clientes, compras, retiros, adelantos.
   Sin la caja de hoy abierta **no entra ni sale dinero** (`requireOpenCash`).
3. **Al cerrar:** se cuenta el dinero. El sistema muestra cuánto **debería** haber, el sobrante o faltante, y pide nota si no cuadra.
4. **El dueño** mira el *Resumen*: lo que necesita atención, ventas, ganancias y deudas.

---

## Resumen — `/` (`reportes.ver`)

Pantalla de inicio del dueño (`src/app/(app)/page.tsx`, router `reports`).

- **Lo que necesita atención** (`reports.attention`, lo ve cada quien según sus permisos): caja de ayer sin cerrar, caja de hoy sin abrir,
  motos listas sin entregar, motos esperando repuesto, motos sin mecánico, viajes de compra abiertos,
  deudas vencidas con proveedores, clientes con créditos vencidos, productos agotados o con poco stock. Cada aviso lleva un botón a la pantalla donde se resuelve.
- **Periodo** (`reports.period`): hoy, semana, mes… agrupado por día/semana/mes y comparado con el periodo anterior del mismo largo.
  Ventas (netas de devoluciones), cobrado por método, motos entregadas, productos más vendidos, poco stock.
- **¿Cuánto se ganó?**
  - *Taller:* mano de obra cobrada − parte de los mecánicos. El trabajo de un dueño es ganancia completa; el mecánico con porcentaje se lleva su parte; el mecánico «al 100 %» se lleva todo.
  - *Productos:* lo vendido − lo que costó (costo guardado en cada salida, DEC-024), en mostrador y en el taller, menos lo devuelto.
  - Los cargos externos (torno, soldadura) se cobran pero no son ganancia. Los gastos de viaje se muestran aparte.
- **Deudas ahora:** lo que nos deben los clientes y lo que debemos a proveedores (de las vistas).

## Caja (vender) — `/ventas` (`ventas.crear`)

`src/app/(app)/ventas/page.tsx` · `sales.create` · `domain/billing.ts`

- Varias cuentas abiertas a la vez, una por **pestaña** (ventas de mostrador y motos del taller por cobrar). Se guardan como borrador.
- Teclado primero: **F2** buscar producto (o escanear el código de barras) · **F8** venta nueva · **F9** cobrar.
- **Precios:** salen de la base; la pantalla solo muestra una vista previa y la API recalcula todo.
- **Rebajar el precio** (DEC-052): se puede cobrar **menos** que el precio de lista, nunca más, nunca bajo el último costo.
  Pide `ventas.autorizar_descuento` o el usuario y la clave de quien lo tenga (se guarda quién autorizó).
- **Descuentos:** de catálogo (sin autorización) o monto manual (con autorización).
- **Contado:** el cobro se registra en la misma operación (efectivo, transferencia o tarjeta; córdobas o dólares con tipo de cambio).
  - **Pago en dólares con vuelto en córdobas** (DEC-066): si debe US$27.40 y entrega US$30, se le dan C$ de vuelto. Se guarda lo entregado y el vuelto para que el arqueo cuadre en las dos monedas.
- **Crédito:** pide `ventas.autorizar_credito` (o clave de quien lo tenga), fecha de vencimiento (no pasada) e interés mensual opcional.
  El interés **solo se estima** al mostrar el estado de cuenta; no se guarda (preguntas Q-009/Q-021 abiertas).
- Al cobrar ofrece **imprimir** el comprobante (`/imprimir/factura/[id]`).
- Sin existencias suficientes la venta falla completa (no queda nada a medias).

## Facturas — `/facturas` (`ventas.ver`)

Registro de todo lo facturado (mostrador y taller) con filtros hechos por la base (periodo, cliente, condición, estado) y totales de todo lo que coincide (`sales.searchInvoices`).

En el detalle de una factura (`/ventas/[id]`):
- **Devolución** (`ventas.devoluciones`): los productos regresan al inventario al costo con que salieron. Si el cliente ya había pagado de más, el **efectivo devuelto** queda en la misma devolución (DEC-057) y el arqueo lo muestra como «Reembolsos por devoluciones».
- **Anular** (`ventas.anular`, DEC-055): solo un dueño, hasta **3 días** después, con motivo. Nada se borra: los productos no devueltos regresan, lo pagado se registra como efectivo devuelto y el saldo queda en 0. Una factura anulada no recibe abonos ni devoluciones.
- **Prórroga** del vencimiento de un crédito (pide autorización de crédito).

## Taller — `/taller` (`taller.ver` / `taller.gestionar` / `taller.facturar`)

`src/app/(app)/taller/` · router `service`

**Vida de una orden** (DEC-037: la orden existe **sin factura** hasta que se cobra):

```
RECIBIDA → EN_DIAGNOSTICO → EN_PROCESO ⇄ ESPERA_REPUESTO / ESPERA_CLIENTE → TERMINADA → EN_PRUEBA → ENTREGADA
                                         (se puede cancelar antes de TERMINADA)                    └► CANCELADA
```

- **Recibir moto** (`service.receive`): en un solo paso se puede registrar cliente nuevo, moto nueva y la orden.
  Marca y modelo se **eligen del catálogo** (DEC-044). Al menos **un trabajo del catálogo** (DEC-048); las palabras del cliente («dice que suena al frenar») van aparte.
  Una moto que ya está en el taller **no se recibe otra vez** (DEC-063).
- **Tablero:** columnas por estado. El estado y el responsable se cambian desde la tarjeta (menú) o arrastrándola. Muestra cuántas motos tiene cada responsable (`service.workload`).
- **Responsable** (DEC-041): un mecánico o un dueño. El porcentaje de comisión se **congela** en la orden al asignar. Un dueño o un mecánico «al 100 %» no generan comisión.
- **Fallas adicionales:** se registran con precio propuesto; el cliente decide (aceptada / rechazada). No se puede cerrar con fallas pendientes.
- **Cerrar y cobrar** (`service.close`, `taller.facturar`): en una transacción crea la factura con mano de obra (trabajos del catálogo), fallas aceptadas, repuestos usados (salida `USO_SERVICIO`) y cargos externos, y marca la orden `ENTREGADA`.
  Cobrar un trabajo **fuera de su rango de precio** pide `taller.precio_especial` o la clave de un dueño.
- **Cancelar** (`service.cancel`): con cargo opcional (se factura como mano de obra). Una orden `TERMINADA` o `EN_PRUEBA` **no se cancela**: el trabajo se cobra (DEC-051).
- **Historial de la moto:** todas sus órdenes, trabajos, km y lo cobrado.
- **Garantía** (`garantias.gestionar`): `CUBIERTO` (repuesto a cuenta de la tienda, salida `GARANTIA`), `FALLA_DISTINTA` (abre una orden nueva), `FUERA_DE_PLAZO`, `REEMBOLSO` (sale efectivo de la gaveta).

## Inventario — `/inventario` (`inventario.*`)

`src/app/(app)/inventario/` · routers `inventory`, `search`

- Lista con búsqueda **tolerante a errores** (`bujia` encuentra «Bujía»; el código de barras va primero) y filtros hechos por la base: categoría, marca, agotado / poco stock / disponible.
  «Poco stock» = de 1 a N unidades; N se cambia en *Ajustes → Inventario* (por defecto 2).
- **Las existencias nunca se editan:** salen del kardex. Cada cambio es un movimiento (DEC-039).
- **Ficha del producto:** kardex, ajustes (`inventario.ajustar`, nota obligatoria), cambio de precio con historial (`inventario.precios`), inventario inicial.
- **Costo de una salida** = último costo de entrada del producto (DEC-024, provisional).
- Un producto **no se borra**: se desactiva y deja de salir en Inventario, Caja y Compras (*Administración → Productos desactivados*).

## Clientes y abonos — `/clientes` (`clientes.*`, `cobros.registrar`)

- Búsqueda por nombre (aunque esté mal escrito), teléfono, cédula o placa (con o sin guion). Filtros: con deuda, vencida, al día, sin deuda.
- **Cliente** (`/clientes/[id]`): estado de cuenta (facturas y saldos iniciales con su saldo e interés estimado), búsqueda dentro del cliente, sus motos y órdenes.
- **Registrar abono** (`sales.registerPayment`): un pago se reparte entre facturas y/o saldos iniciales. Nunca más de lo que se debe (DEC-065); en dólares acepta el redondeo de un centavo. Imprime el **recibo de abono** (`/imprimir/abono/[id]`, DEC-053).
- **Saldos iniciales:** deudas de antes del sistema.
- **Quitar moto** (DEC-064): si nunca entró al taller se elimina; si tiene historial se «suelta» (deja de ser del cliente, la placa queda libre, el historial se queda con él). Se puede deshacer.

## Compras — `/compras` (`compras.ver` / `compras.gestionar`)

`src/app/(app)/compras/` · routers `purchasing`, `trips`

- **Ingreso de mercadería** (`/compras/nueva`): pantalla completa. Cada línea muestra el **último costo pagado a ese proveedor** (con ▲/▼ y % si cambió) y permite actualizar el precio de venta viendo el nuevo margen. La compra sube el stock (`COMPRA`).
  - **Contado:** se paga en la misma operación diciendo con qué dinero: `CAJA` (sale de la gaveta) o `FUERA_DE_CAJA` (dinero del dueño, banco) (DEC-058).
  - **Crédito:** queda como deuda. Filtros: se deben / pagadas / vencidas.
- **Viaje de compras** (DEC-059): los dueños viajan (normalmente a Managua) con dinero de la gaveta.
  1. *Crear:* cuánto sale de la gaveta (y otros fondos que no son de la caja).
  2. *Facturas:* cada factura del proveedor se registra como una compra normal dentro del viaje; las de contado se pagan con el dinero del viaje.
  3. *Gastos:* pasaje, combustible, comida, flete… **solo se registran, no se suman al costo** de los productos.
  4. *Cerrar:* cuánto vuelto regresó a la gaveta. Si no es lo esperado, se pide nota y se guarda la diferencia.
  Un administrador puede reabrir un viaje cerrado **hoy** (`caja.corregir`).
- **Pagos a proveedores** con origen `CAJA`, `FUERA_DE_CAJA` o `VIAJE`.
- **Devolución al proveedor:** `REPOSICION` (cambian la mercadería, la deuda sigue), `DINERO` o `DESCUENTO`.
- **Anular una compra** (DEC-068): solo un dueño, con motivo, hasta 3 días, sin devoluciones y con la mercadería completa en el estante. El efectivo vuelve a la gaveta solo si el pago fue hoy con la caja abierta. El número de factura queda libre para registrarla bien.
- **Proveedor** (`/compras/proveedores/[id]`): contacto, lo que se le debe y lo que nos vende.

## Retiros de caja — `/retiros` (`caja.retiros`)

Dinero que sale de la gaveta para el negocio (gastos, servicios, retiro del dueño) y **no tiene otro lugar** (los viajes y los pagos a proveedores tienen el suyo).
Un retiro **no se borra**: se corrige o se anula con motivo y queda en su bitácora (DEC-060).
Corrige: un administrador (`caja.corregir`) cualquier día; quien lo registró, solo hoy con la caja abierta.

## Apertura y cierre (arqueo) — `/arqueo` (`caja.arqueo`, ver: también `reportes.ver`)

`domain/cash.ts` · router `cash`

```
esperado C$  = apertura C$  + entradas en efectivo C$  − salidas en efectivo C$
esperado US$ = apertura US$ + entradas en efectivo US$ − salidas en efectivo US$
```

- Todo sale de `v_money_movement`; solo cuenta lo que tocó la gaveta. Transferencias, tarjeta, dinero del viaje o del dueño se muestran aparte.
- **Una caja por día** y **una abierta a la vez**: si la de ayer no se cerró, hay que cerrarla antes.
- Al cerrar: si debería haber dólares, hay que decir cuántos se contaron; si no cuadra, la nota es obligatoria.
- **Cancelar apertura:** el encargado, en los primeros **30 minutos** y sin cobros; un administrador, siempre (la de hoy).
- **Solo administradores** (`caja.corregir`): reabrir la caja de hoy, corregir el cierre de cualquier caja cerrada, eliminar la caja de hoy. Todo queda en la bitácora con motivo y valores antes/después.
- Si después del cierre se registra dinero de ese día, la pantalla avisa «se registró dinero después del cierre».
- **No alcanza la gaveta** (DEC-067): si una salida de efectivo (retiro, adelanto, pago a mecánicos, pago a proveedor de caja, reembolso, dinero para un viaje) es mayor que lo que debería haber, se abre una ventana: un **dueño** escribe su usuario y contraseña (aunque ya esté en sesión) y dice de dónde sale lo que falta. En la misma transacción se registra el **aporte a la caja** y la salida. La caja nunca queda en negativo.

## Comprobantes — `/comprobantes`

Todos los documentos donde entró o salió dinero (recibos, retiros, pagos a proveedores, viajes, reembolsos, pagos a mecánicos, aportes) con su número (`R-`, `RT-`, `PP-`, `V-`…), quién lo registró y «Ver detalle». Filtro: solo gaveta / fuera de la gaveta. Router `money`.

## Pago a mecánicos — `/pagos` (`personal.ver` / `personal.pagos`)

`src/app/(app)/pagos/` · router `staff` (DEC-030, DEC-056)

- **Comisión** de una orden entregada = mano de obra cobrada (neta de descuentos) × porcentaje congelado en la orden. Repuestos y cargos externos no pagan comisión.
- **Dar adelanto:** nunca más de lo que el mecánico ya ganó y no ha recibido (BR-103).
- **Pagar periodo trabajado:** el periodo son los días que el mecánico trabajó (no una semana fija). Toma todas las órdenes entregadas y no pagadas hasta la fecha final —incluidas las atrasadas de periodos anteriores (BR-104)— menos los adelantos. Sale de la gaveta.
- Dueños y mecánicos «al 100 %» no aparecen aquí.

## Administración — `/admin`

| Opción | Permiso | Qué hace |
| --- | --- | --- |
| Personas del negocio | `admin.usuarios` | Dueños, mecánicos y encargado. Un mecánico va **al 100 %** o tiene **porcentaje** (≥ comisión mínima de Ajustes, < 100 %) — DEC-069 |
| Trabajos del taller | `catalogos.gestionar` | Catálogo por categoría con precio de referencia y rango |
| Marcas y modelos de moto | `catalogos.gestionar` | Lo que se elige al recibir una moto |
| Productos desactivados | `inventario.gestionar` | Ver y reactivar |
| Otros catálogos | `catalogos.gestionar` | Categorías y marcas de producto, métodos de pago, motivos, descuentos |

En todos los catálogos (DEC-061): renombrar, desactivar, **eliminar** lo que nunca se usó, y **unir** lo mal escrito con lo correcto (p. ej. «Pulsr» → «Pulsar»: sus motos pasan al correcto). Los nombres de los que depende el código (p. ej. «Efectivo») están protegidos.

## Ajustes — `/ajustes` (solo dueños: `ajustes.gestionar`)

`src/app/(app)/ajustes/` · `domain/settings.ts` · router `settings` (DEC-070 a DEC-073)

| Sección | Ajuste | Por defecto |
| --- | --- | --- |
| Datos del negocio | nombre, descripción, dirección, teléfonos, mensaje al pie de lo impreso | los de `settings.ts` |
| Cobros | tipo de cambio sugerido (vacío = el último escrito en esa computadora) | vacío |
| Taller | comisión mínima de un mecánico | 20 % |
| Inventario | «poco stock» = de 1 a N unidades | 2 |
| Impresión | ancho/largo del papel (carta o rollo térmico de largo automático), margen, letra, qué se muestra, **logo** (PNG/JPG ≤ 200 KB) con vista previa e «Imprimir prueba» | hoja carta, 12 mm |
| Usuarios | quién entra, con qué perfil; activar/desactivar; cambiar contraseña | — |
| Permisos por perfil | qué puede hacer cada perfil | Dueño: todo · Encargado: el día a día |

Cada sección se guarda por separado, **pide la contraseña de quien guarda** y dice quién la cambió por última vez.
Si una fila no existe, se usa el valor por defecto: el sistema funciona igual sin tocar nada.
*Usuarios* y *Permisos por perfil* se mudaron aquí desde Administración (DEC-073; las direcciones viejas `/admin/usuarios` y `/admin/permisos` siguen sirviendo). La pantalla pide `ajustes.gestionar` y la API, además, `admin.usuarios`.

Lo que **no** es ajuste a propósito: los 3 días para anular una factura (fijos en la base).

## Buscar — barra superior y `/buscar`

Una caja para todo (`search.global`): entiende un número de documento (`R-000045`, `F-12`, `OS 7`, `45`), nombre, teléfono o cédula de un cliente, una placa, un producto o un proveedor. Solo devuelve lo que el perfil puede ver; cada resultado abre su pantalla.

## Perfiles por defecto (seed)

- **Dueño:** todos los permisos (y los nuevos de cada versión se le agregan solos).
- **Encargado:** clientes, inventario (ver), vender, devoluciones, cobros, abrir/cerrar caja, taller completo, garantías, compras, ver personal.
  **No** anula facturas, no autoriza crédito ni descuentos, no ajusta inventario ni cambia precios, no hace retiros, no corrige cajas, no ve reportes ni ajustes.

La lista completa de permisos está en [api.md](api.md#permisos).
