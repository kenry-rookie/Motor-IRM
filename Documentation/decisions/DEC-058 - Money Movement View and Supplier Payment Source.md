# DEC-058 — Money Movement View and Supplier Payment Source

> **Estado:** Tomada · **Fecha:** 2026-11-23 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

El arqueo sumaba el dinero desde varias consultas distintas y no decía **de qué** era cada entrada o salida. Los pagos a proveedores no decían con qué dinero se pagaron: a veces sale de la gaveta, a veces es dinero del dueño o una transferencia, y en un viaje es el dinero que se llevó.

## Decisión

- Una sola vista, **`v_money_movement`**: una fila por cada documento y motivo de dinero (venta, taller, abono, retiro, pago a proveedor, viaje, adelanto, pago a mecánico, reembolsos, vueltos, aportes), con dirección (`ENTRADA`/`SALIDA`), método, moneda, monto en córdobas y `in_drawer` (si tocó la gaveta).
- El arqueo, la pantalla **Comprobantes** y el Resumen leen de ahí: hay **una sola definición** de «cuánto dinero entró y salió».
- Pago a proveedor con **origen** (`supplier_payment.source`):
  - `CAJA`: efectivo de la gaveta → necesita la caja de hoy abierta y cuenta en el arqueo;
  - `FUERA_DE_CAJA`: dinero del dueño, transferencia → no toca la gaveta;
  - `VIAJE`: dinero de un viaje de compras abierto ([DEC-059](DEC-059%20-%20Purchase%20Trips.md)).
- Una compra de contado fuera de un viaje **exige** decir con qué dinero se pagó.

## Consecuencias

- El arqueo explica cada córdoba («¿de qué fue ese efectivo?») y separa lo que no tocó la gaveta.
- Un motivo nuevo de dinero se agrega en **un** lugar: la vista (y su etiqueta en `constants.ts`).

## En el código

`v_money_movement`, `domain/cash.ts`, `routers/money.ts`, `/comprobantes`

## Historial

- 23-nov — Tomada por Kenry al revisar el sistema. Implementada (migración `9f`); la vista se amplió en `9h` ([DEC-066](DEC-066%20-%20Change%20in%20Cordobas%20for%20Dollar%20Payments.md), [DEC-067](DEC-067%20-%20Owner%20Covers%20Drawer%20Shortfall.md), [DEC-068](DEC-068%20-%20Purchase%20Invoice%20Void.md)).
