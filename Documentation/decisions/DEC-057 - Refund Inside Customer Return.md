# DEC-057 — Refund Inside Customer Return

> **Estado:** Tomada · **Fecha:** 2026-11-23 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Cuando un cliente devolvía un producto que ya había pagado, el dinero que se le regresaba se registraba como un **retiro de caja**. Eso mezclaba dos cosas distintas: el retiro es dinero que el negocio saca para sí (gastos, servicios), y el reembolso es parte de deshacer una venta. Además, el saldo de la factura no lo sabía: podía quedar «pagada de más».

## Decisión

- La devolución guarda el **efectivo devuelto** (`customer_return.refund_amount`, en córdobas). `0` = no se devuelve dinero (en un crédito, la deuda simplemente baja).
- No se puede devolver más de lo que el cliente pagó de más **después** de la devolución.
- `v_invoice_balance`: saldo = total − devuelto − (pagado − reembolsado).
- El arqueo lo muestra como **«Reembolsos por devoluciones»** (`REEMBOLSO_DEVOLUCION` en `v_money_movement`).
- Si después se anula la factura ([DEC-055](DEC-055%20-%20Invoice%20Void.md)), solo se devuelve lo que falta: nunca dos veces.

## Consecuencias

- Un retiro de caja vuelve a ser solo lo que el negocio saca para sí.
- El reembolso necesita la caja de hoy abierta y, si la gaveta no alcanza, la autorización de un dueño ([DEC-067](DEC-067%20-%20Owner%20Covers%20Drawer%20Shortfall.md)).

## En el código

`sales.createReturn`, `v_invoice_balance`, `tests/money.test.ts`

## Historial

- 23-nov — Tomada por Kenry al revisar el sistema. Implementada (migración `9f_cash_flows_purchase_trips`).
