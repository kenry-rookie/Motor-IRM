# DEC-007 — Inventory Movement and Cash Withdrawal

> **Estado:** Tomada — ampliada por DEC-058, DEC-059 y DEC-060 · **Fecha:** 2026-10-27 · **Etapa:** S3 · **Participantes:** Devans, Gustavo, Kenry

> [!WARNING]
> **Tomada — ampliada por DEC-058, DEC-059 y DEC-060.** Sigue vigente: inventario y dinero son registros separados. Después, los pagos a proveedores ([DEC-058](DEC-058%20-%20Money%20Movement%20View%20and%20Supplier%20Payment%20Source.md)) y los viajes de compra ([DEC-059](DEC-059%20-%20Purchase%20Trips.md)) dejaron de ser retiros, y los retiros se corrigen o anulan con bitácora ([DEC-060](DEC-060%20-%20Cash%20Withdrawals%20Corrected%20or%20Voided.md)).


## Contexto

- El equipo discutía si usar solo *Movimiento de inventario* o agregar también *Retiro de caja*.
- DEC-005 decidió que los gastos de viaje se registran como **retiro de caja**. Q-052 ([SRC-04](../sources/SRC-04%20-%20Follow-up%20Answers%20Owners.md)): los retiros *"Son de caja"*.
- En la revisión del 27-oct el equipo definió que el **consumo interno** (limpieza u otro gasto) **sale de un retiro de caja y no es una venta**.

## Criterios

1. Que cada entidad represente **una sola cosa** (sin campos que queden vacíos según el tipo de fila).
2. Que la existencia de productos y el dinero de caja se puedan calcular sin mezclarse.
3. Que respete cómo trabaja el negocio.

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — Solo *Movimiento de inventario* | Los retiros de dinero se guardan como un tipo de movimiento | Una entidad menos | Mezcla productos (cantidad) con dinero (monto): la mitad de los campos queda vacía en cada fila |
| B — Solo *Retiro de caja* | No hay kardex de productos | — | No se puede calcular la existencia (BR-020) |
| C — Las dos, separadas | *Movimiento de inventario* para productos; *Retiro de caja* para dinero | Cada una tiene sus propios datos y relaciones | Dos entidades en vez de una |

## Decisión

**Elegimos:** C — *Movimiento de inventario* y *Retiro de caja* son **entidades separadas**. Uno mueve productos y el otro dinero.

**Consecuencias en las reglas:**
- El **consumo interno** (limpieza u otros gastos) es un **motivo de retiro de caja**, no una salida de inventario (BR-075 v2, BR-079 v2).
- Si un mecánico usa productos de la tienda en su propia moto, es una **venta** (BR-055, DEC-003).

## Consecuencias

- **Ganamos:** existencia y caja se calculan por separado y sin campos vacíos.
- **Aceptamos:** si algún día se toma un producto de la tienda para uso interno, se registra como **ajuste** de inventario con observación.
- **Cuándo revisarla:** si los dueños empiezan a sacar productos de la tienda para uso interno con frecuencia.

## Historial

- 27-oct — Tomada por el equipo. Revisada por el equipo.
