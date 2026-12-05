# DEC-068 — Purchase Invoice Void

> **Estado:** Tomada · **Fecha:** 2026-12-02 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Kenry: faltó ingresar productos en una compra y no se podía editar. Una compra mueve inventario y dinero, así que editarla sin rastro rompería el kardex y el arqueo.

## Decisión

- Una compra mal registrada se **anula** y se registra bien otra vez. Nada se borra: la compra y sus pagos quedan en la lista, marcados, y dejan de contar (saldo, arqueo, último costo por proveedor).
- Condiciones:
  - solo un **dueño**, con motivo, y hasta **3 días** después de registrada (como las facturas de venta, [DEC-055](DEC-055%20-%20Invoice%20Void.md));
  - sin devoluciones al proveedor;
  - la mercadería tiene que estar **completa en el estante**: si ya se vendió o usó algo de lo que entró, no se anula;
  - el efectivo pagado de `CAJA` solo vuelve a la gaveta si el pago fue **hoy** con la caja abierta; un pago con dinero de un viaje necesita el viaje abierto.
- El número de factura del proveedor queda libre para registrarla de nuevo.
- Una compra anulada no recibe pagos ni devoluciones (triggers).

## Consecuencias

- Anular otras operaciones de compra queda a criterio de los dueños.

## En el código

`purchasing.voidInvoice`, `tests/pruebas-9h.test.ts`

## Historial

- 02-dic — Tomada por Kenry tras probar el sistema. Implementada (migración `9h`).
