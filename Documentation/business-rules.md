# Business Rules — Reglas del negocio vigentes

> Catálogo de las reglas que el sistema **hace cumplir hoy** (versión de la migración `9i`, 05-dic-2026), agrupadas por área.
> Cada regla dice **dónde se revisa**: en la API (mensaje claro), en la base (nadie se la salta) o en las dos.
>
> Las reglas `BR-001` a `BR-105` que citan las etapas S3–S6 son el catálogo del análisis inicial. Este documento las
> reemplaza como referencia del sistema actual; cuando una regla nueva continúa una anterior, se indica entre paréntesis.

**Dónde:** 🅰 API · 🅱 base de datos · 🅰🅱 las dos.

## 1. Personas, usuarios y permisos

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-PER-01 | Toda persona del negocio es **Dueño**, **Mecánico** o **Encargado**. | 🅱 | DEC-041 |
| BR-PER-02 | Un **dueño** puede reparar motos, pero **nunca** lleva porcentaje de comisión. | 🅰🅱 | DEC-041 |
| BR-PER-03 | Un **mecánico** se paga «al 100 %» (se queda toda su mano de obra, no se le paga por el sistema) **o** con un porcentaje; nunca sin ninguno de los dos. | 🅰🅱 | DEC-069 |
| BR-PER-04 | El porcentaje de un mecánico es al menos la **comisión mínima** de Ajustes (20 % por defecto) y menor que 100 %. | 🅰🅱 | DEC-069 |
| BR-PER-05 | Un encargado lleva porcentaje solo si repara motos. | 🅰 | DEC-041 |
| BR-PER-06 | Solo entra al sistema quien tiene **usuario** activo con un **perfil** activo; la contraseña se guarda solo como hash. | 🅰 | DEC-045 |
| BR-PER-07 | Cada acción pide su **permiso**; el perfil Dueño los tiene todos. | 🅰 | — |
| BR-PER-08 | Cambiar los permisos de un perfil, guardar Ajustes o el logo pide la **contraseña** de quien guarda, aunque ya esté en sesión. | 🅰 | DEC-050, DEC-070 |
| BR-PER-09 | Nadie se borra: un usuario se **desactiva**, y eso cierra sus sesiones. | 🅰 | DEC-045 |
| BR-PER-10 | Quién registró cada operación (quién vendió, cobró, recibió…) es siempre el usuario de la sesión. | 🅰 | — |

## 2. Clientes y motos

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-CLI-01 | El teléfono va con formato: `8888-1111` (Nicaragua) o con código de país (`+1 305-555-1234`, `+506 8888-1111`). | 🅰🅱 | DEC-047 |
| BR-CLI-02 | Marca y modelo de una moto se **eligen del catálogo**; no se escriben a mano. | 🅰🅱 | DEC-044 |
| BR-CLI-03 | No hay dos motos activas con la misma placa ni el mismo chasis (sin importar mayúsculas). | 🅱 | DEC-064 |
| BR-CLI-04 | **Quitar moto:** si nunca entró al taller se elimina; si tiene historial se **suelta** (deja de ser del cliente, su historial se queda con él y la placa queda libre). No mientras está en el taller. | 🅰🅱 | DEC-064 |
| BR-CLI-05 | Las deudas de antes del sistema se registran como **saldos iniciales**. | 🅰 | DEC-015 |

## 3. Productos e inventario

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-INV-01 | Las existencias **solo** cambian con movimientos de inventario (kardex); un producto nuevo empieza en 0. | 🅱 | DEC-039 |
| BR-INV-02 | Las existencias nunca quedan bajo cero: si no alcanza, la operación completa se rechaza. | 🅱 | DEC-039 |
| BR-INV-03 | El kardex no se edita ni se borra: un error se corrige con un **ajuste** (entrada o salida) con nota obligatoria. | 🅰🅱 | — |
| BR-INV-04 | Cada movimiento tiene **un solo origen** (compra, venta, devolución, garantía, ajuste…). | 🅱 | DEC-014, DEC-019 |
| BR-INV-05 | El costo de una salida es el **último costo** de entrada del producto. | 🅰 | DEC-024 |
| BR-INV-06 | Cambiar el precio de venta deja historial (quién y cuándo). | 🅰 | DEC-022 |
| BR-INV-07 | El código de barras es opcional y, si existe, tiene de 8 a 14 dígitos. | 🅰🅱 | migración 9 |
| BR-INV-08 | Un producto no se borra: se **desactiva** y deja de ofrecerse en Inventario, Caja y Compras. | 🅰 | migración 9b |
| BR-INV-09 | «Poco stock» = de 1 a N unidades; N se fija en Ajustes (2 por defecto). | 🅰 | DEC-070 |
| BR-INV-10 | Todo se vende por unidades (sin unidades de medida en esta versión). | — | SRC-09 |

## 4. Ventas, crédito y cobros

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-VEN-01 | Los precios de una venta salen de la base; el total lo calcula el servidor. | 🅰 | — |
| BR-VEN-02 | Se puede cobrar **menos** que el precio de lista (rebaja), nunca más, y nunca bajo el último costo. Rebajar pide permiso o la clave de quien lo tenga. | 🅰🅱 | DEC-052 |
| BR-VEN-03 | Un descuento de catálogo no pide autorización; un monto manual sí. | 🅰 | — |
| BR-VEN-04 | Una venta al **crédito** pide autorización, fecha de vencimiento no pasada y, opcionalmente, interés mensual. Cada venta al crédito es una deuda aparte. | 🅰 | DEC-009 |
| BR-VEN-05 | Sin límite de crédito por cliente. | — | SRC-09 |
| BR-VEN-06 | El interés por mora solo se **estima** al mostrar la cuenta; no se guarda ni se cobra solo. | 🅰 | Q-021 |
| BR-VEN-07 | Una venta de contado se cobra en la misma operación; si algo falla, no queda nada a medias. | 🅰🅱 | — |
| BR-VEN-08 | Pago en dólares: se guarda el tipo de cambio; los saldos siempre están en córdobas. | 🅰 | DEC-025 |
| BR-VEN-09 | Pago en **dólares en efectivo** con vuelto: el vuelto se da en **córdobas** (salvo dólares exactos) y se guarda lo entregado y el vuelto. | 🅰🅱 | DEC-066 |
| BR-VEN-10 | Un **abono** se reparte entre facturas y saldos iniciales; nunca es mayor que lo que se debe (tolerancia de un centavo en dólares). | 🅰 | DEC-065 |
| BR-VEN-11 | **Devolución:** los productos regresan al costo con que salieron; si ya se había pagado de más, el efectivo devuelto queda en la misma devolución. | 🅰🅱 | DEC-057 |
| BR-VEN-12 | **Anular una factura:** solo un dueño, hasta 3 días, con motivo; los productos regresan, lo pagado se devuelve y el saldo queda en 0. Nada se borra. | 🅰🅱 | DEC-055 |
| BR-VEN-13 | Una factura anulada no recibe abonos ni devoluciones, y no se anula si la comisión de su orden ya se pagó. | 🅱 | DEC-055 |
| BR-VEN-14 | Lo impreso es un **comprobante** del negocio, no una factura fiscal (el negocio no factura con la DGI). | — | SRC-09 |

## 5. Taller

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-TAL-01 | La orden de servicio existe **sin factura** desde que llega la moto; la factura se crea al cobrar (como máximo una por orden). | 🅱 | DEC-037 |
| BR-TAL-02 | Toda orden tiene al menos **un trabajo del catálogo**; lo que dice el cliente va aparte. | 🅰🅱 | DEC-048 |
| BR-TAL-03 | Una moto que ya está en el taller **no se recibe otra vez**. | 🅰🅱 | DEC-063 |
| BR-TAL-04 | **Un responsable** por moto: un mecánico o un dueño que repare. Su porcentaje se congela en la orden. | 🅰🅱 | DEC-041 |
| BR-TAL-05 | Estados: Recibida → En diagnóstico → En proceso ⇄ Espera repuesto / Espera cliente → Terminada → En prueba → Entregada, o Cancelada. Después de Entregada o Cancelada no hay más cambios. | 🅰🅱 | DEC-013, DEC-051 |
| BR-TAL-06 | Una orden **Terminada** o **En prueba** no se cancela: el trabajo se cobra. | 🅰🅱 | DEC-051 |
| BR-TAL-07 | Una falla encontrada en la reparación se consulta al cliente; no se cierra la orden con fallas sin decidir. Las aceptadas se cobran a su precio. | 🅰 | — |
| BR-TAL-08 | Se cobra **mano de obra + repuestos** (y cargos externos como torno o soldadura). La mano de obra siempre es un trabajo del catálogo o una falla aceptada. | 🅰🅱 | regla del dueño |
| BR-TAL-09 | Cobrar un trabajo fuera de su rango de precio pide la clave de un dueño. | 🅰 | DEC-048 |
| BR-TAL-10 | Cancelar puede llevar un cargo (se factura como mano de obra). | 🅰 | — |
| BR-TAL-11 | Garantía: cubierta (repuesto a cuenta de la tienda), falla distinta (orden nueva), fuera de plazo, o reembolso en efectivo. | 🅰 | — |

## 6. Pago a mecánicos

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-MEC-01 | La comisión de una orden **entregada** = mano de obra cobrada (neta de descuentos) × porcentaje congelado. Repuestos y cargos externos no pagan comisión. | 🅱 | DEC-042 |
| BR-MEC-02 | El periodo de pago son los días que el mecánico trabajó, no una semana fija. | 🅰 | DEC-030 |
| BR-MEC-03 | Un pago incluye todas las órdenes entregadas y no pagadas hasta el fin del periodo, también las atrasadas de periodos anteriores, menos los adelantos. | 🅰🅱 | (BR-104) |
| BR-MEC-04 | Un adelanto nunca es mayor que lo que el mecánico ya ganó y no ha recibido. | 🅰 | (BR-103) |
| BR-MEC-05 | Dueños y mecánicos «al 100 %» no aparecen en el pago a mecánicos. | 🅱 | DEC-041, DEC-069 |

## 7. Compras y proveedores

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-COM-01 | Una compra sube las existencias y guarda el costo de cada línea. | 🅱 | — |
| BR-COM-02 | Una compra de **contado** queda pagada al registrarla, diciendo con qué dinero: de la gaveta, de fuera de la gaveta o del viaje. | 🅰 | DEC-058 |
| BR-COM-03 | Todo pago a proveedor dice su **origen**: `CAJA`, `FUERA_DE_CAJA` o `VIAJE`. Solo `CAJA` cuenta en el arqueo. | 🅰🅱 | DEC-058 |
| BR-COM-04 | Devolución al proveedor: reposición (la deuda sigue), dinero o descuento; nunca más de lo comprado menos lo ya devuelto. | 🅰 | — |
| BR-COM-05 | **Anular una compra:** solo un dueño, hasta 3 días, con motivo, sin devoluciones y con la mercadería completa en el estante. | 🅰🅱 | DEC-068 |
| BR-COM-06 | **Viaje de compras:** el dinero llevado sale de la gaveta; las facturas del viaje se pagan con ese dinero; los gastos solo se registran (no van al costo); al cerrar se registra el vuelto y la diferencia necesita nota. | 🅰🅱 | DEC-059 |
| BR-COM-07 | Un viaje cerrado no recibe facturas ni gastos. | 🅰🅱 | DEC-059 |

## 8. Caja (dinero de la gaveta)

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-CAJ-01 | **Una caja por día** y **una abierta a la vez**. | 🅱 | migración 9c |
| BR-CAJ-02 | Sin la caja de **hoy** abierta no entra ni sale dinero (cobros de cualquier método, retiros, adelantos, pagos, reembolsos). | 🅰 | migración 9c |
| BR-CAJ-03 | Esperado = apertura + entradas en efectivo − salidas en efectivo, en córdobas y en dólares por separado. | 🅰🅱 | DEC-058 |
| BR-CAJ-04 | Al cerrar: si debería haber dólares, hay que contarlos; si no cuadra, la nota es obligatoria. | 🅰 | migración 9c |
| BR-CAJ-05 | Una apertura por error se cancela: el encargado en los primeros 30 minutos y sin cobros; un administrador, siempre (la de hoy). | 🅰 | migración 9d |
| BR-CAJ-06 | Reabrir la caja de hoy, corregir un cierre o eliminar la caja de hoy: solo administradores, con motivo y bitácora. Una caja cerrada de otro día no se borra. | 🅰🅱 | migración 9e |
| BR-CAJ-07 | Ninguna salida de efectivo deja la gaveta en negativo: si no alcanza, un **dueño** autoriza con su clave un **aporte** por lo que falta. | 🅰 | DEC-067 |
| BR-CAJ-08 | Un **retiro** es dinero que el negocio saca para sí y no tiene otro lugar; no se borra: se corrige o anula con motivo y bitácora. | 🅰🅱 | DEC-007, DEC-060 |
| BR-CAJ-09 | Todo «día» es el día en Managua. | 🅱 | DEC-038 |

## 9. Catálogos y ajustes

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-CAT-01 | Un elemento de catálogo se renombra o desactiva; se elimina solo si nunca se usó; uno usado por error se **une** con el correcto. | 🅰 | DEC-061 |
| BR-CAT-02 | Los nombres de los que depende el sistema (p. ej. «Efectivo») no se tocan. | 🅰 | DEC-061 |
| BR-CAT-03 | Solo los dueños agregan trabajos al catálogo del taller. | 🅰 | DEC-048 |
| BR-AJU-01 | Solo los dueños cambian los Ajustes; si un ajuste no existe, vale el de por defecto. | 🅰 | DEC-070 |
| BR-AJU-02 | El logo es PNG o JPG de hasta 200 KB y vive en la base. | 🅰 | DEC-071 |
| BR-AJU-03 | Los 3 días para anular **no** son un ajuste. | 🅱 | DEC-070 |

## 10. Reglas generales

| ID | Regla | Dónde | Origen |
| --- | --- | :-: | --- |
| BR-GEN-01 | **Nada del negocio se borra en cascada**; se anula o corrige con rastro. | 🅱 | DEC-027 |
| BR-GEN-02 | Saldos, comisiones, márgenes y movimientos de dinero se **calculan** (vistas), no se guardan. | 🅱 | DEC-020, DEC-042 |
| BR-GEN-03 | Todo se expresa en córdobas; los dólares guardan su tipo de cambio. | 🅰🅱 | DEC-025 |
| BR-GEN-04 | Cada operación se guarda completa o no se guarda (una transacción). | 🅰 | — |
