# Glossary — Glosario

Palabras del negocio y cómo se llaman en el sistema. Las tablas están en inglés; las pantallas, en español.

| Término | Qué es | En el sistema |
| --- | --- | --- |
| **Abono** | Pago parcial de un cliente a una o varias deudas | `customer_payment` + `customer_payment_allocation`; pantalla Clientes |
| **Adelanto** | Dinero que se le da a un mecánico antes de su pago del periodo | `staff_advance` |
| **Ajuste de inventario** | Entrada o salida de productos que corrige el conteo, con nota | `inventory_movement` (`AJUSTE_ENTRADA` / `AJUSTE_SALIDA`) |
| **Al 100 %** | Mecánico que se queda toda su mano de obra; no se le paga por el sistema | `staff.full_rate` |
| **Anulación** | Deshacer una factura o compra mal hecha sin borrarla | `sale_invoice_void`; `purchase_invoice.voided_at` |
| **Aporte a la caja** | Dinero que un dueño pone en la gaveta cuando no alcanza para una salida | `cash_injection` |
| **Arqueo** | Contar el dinero de la gaveta y compararlo con lo que debería haber | `cash_session`; pantalla Apertura y cierre |
| **Apertura / cierre de caja** | Inicio y fin del día de dinero; una caja por día | `cash_session` |
| **Cargo externo** | Trabajo hecho fuera del taller (torno, soldadura) que se cobra al cliente | `sale_invoice_line` tipo `CARGO_EXTERNO` |
| **Catálogo** | Lista de valores que se eligen (marcas, modelos, trabajos, métodos de pago…) | tablas de catálogo; Administración |
| **Comisión** | Parte de la mano de obra que gana el mecánico responsable | `service_order.commission_rate`; `v_mechanic_unpaid_commission` |
| **Comprobante** | Papel que se entrega al cliente: de venta o recibo de abono (no es factura fiscal) | `src/app/imprimir/` |
| **Comprobantes (pantalla)** | Lista de todos los documentos donde entró o salió dinero | `v_money_movement` |
| **Contado / Crédito** | Se paga ahora / se paga después, con vencimiento | `sale_invoice.payment_terms` |
| **Devolución** | Productos que el cliente regresa (o que se regresan al proveedor) | `customer_return`, `supplier_return` |
| **Dueño** | Propietario del negocio; puede reparar, nunca cobra comisión | `staff.kind = DUENO` |
| **Encargado** | Quien atiende cuando no están los dueños | `staff.kind = ENCARGADO`; perfil «Encargado» |
| **Engrase / cambio de aceite** | Servicios típicos: se cobra mano de obra + insumos | trabajos del catálogo + líneas de producto |
| **Falla adicional** | Problema encontrado durante la reparación que el cliente acepta o rechaza | `additional_fault` |
| **Garantía** | Reclamo sobre un trabajo o repuesto ya entregado | `warranty_claim` |
| **Gaveta** | Donde está el efectivo del negocio | `in_drawer` en `v_money_movement` |
| **Ingreso de mercadería** | Registrar una compra a un proveedor | `purchase_invoice`; pantalla Compras |
| **Kardex** | Historial de entradas y salidas de un producto | `inventory_movement` |
| **Mano de obra** | Lo que se cobra por el trabajo del taller | `sale_invoice_line` tipo `MANO_OBRA` |
| **Mecánico** | Quien repara motos y gana comisión (o va al 100 %) | `staff.kind = MECANICO` |
| **Orden de servicio** | Una moto recibida en el taller, de la llegada a la entrega | `service_order` (`OS-000123`) |
| **Perfil** | Conjunto de permisos (Dueño, Encargado…) | `role`, `role_permission` |
| **Periodo trabajado** | Días que se le pagan a un mecánico en un pago | `staff_payout` |
| **Poco stock** | De 1 a N unidades (N en Ajustes) | `poco_stock` en `app_setting` |
| **Rebaja** | Cobrar menos que el precio de lista | descuento de la línea |
| **Responsable** | El mecánico o dueño a cargo de una moto en el taller | `service_order.mechanic_staff_id` |
| **Retiro de caja** | Dinero que el negocio saca de la gaveta para sí (gastos, servicios, dueño) | `cash_withdrawal` |
| **Saldo inicial** | Deuda que ya existía antes del sistema | `customer_opening_balance`; `supplier.opening_balance` |
| **Soltar una moto** | Dejar de asociarla al cliente que la vendió, sin perder su historial | `motorcycle.released_at` |
| **Tipo de cambio** | Córdobas por dólar en un pago en dólares | `customer_payment.exchange_rate` |
| **Trabajo (del taller)** | Servicio estándar con categoría y precio de referencia | `service_type`, `service_category` |
| **Viaje de compras** | Viaje (normalmente a Managua) con dinero de la gaveta para comprar a varios proveedores | `purchase_trip` |
| **Vuelto** | Lo que se le devuelve al cliente cuando entrega de más; en pagos en dólares, en córdobas | `customer_payment.change_nio` |

## Números de documento

| Prefijo | Documento | Prefijo | Documento |
| --- | --- | --- | --- |
| `F` | Factura / comprobante de venta | `C` | Compra |
| `R` | Recibo de abono | `V` | Viaje de compras |
| `D` | Devolución de cliente | `OS` | Orden de servicio |
| `RT` | Retiro de caja | `AD` | Adelanto |
| `PP` | Pago a proveedor | `PM` | Pago a mecánico |
| `G` | Garantía | `AC` | Aporte a caja |

Formato: prefijo + número de 6 dígitos (`R-000045`).

## Identificadores de esta documentación

| Prefijo | Qué es |
| --- | --- |
| `SRC-xx` | Fuente: entrevista, respuestas de los dueños u observación ([sources/](sources/)) |
| `Q-xxx` | Pregunta hecha a los dueños o al mecánico ([questions.md](questions.md)) |
| `DEC-xxx` | Decisión registrada ([decisions/](decisions/)) |
| `BR-…` | Regla del negocio ([business-rules.md](business-rules.md)) |
| `S0`…`S8` | Etapa del proyecto ([stages/](stages/)) |
| `API-xxx`, `CLI-xxx` | Tareas de programación del servidor y de las pantallas ([history/Development Backlog.md](history/Development%20Backlog.md)) |
