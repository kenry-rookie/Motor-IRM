# DEC-065 — Payment Never Larger Than the Debt

> **Estado:** Tomada · **Fecha:** 2026-11-23 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Al probar se registró un abono de 1000 dólares para una deuda de 1430 córdobas. El sistema lo aceptó como dinero recibido aunque casi todo era vuelto para el cliente.

## Decisión

- Un abono es **solo lo que paga deudas**. Lo que el cliente entrega de más es vuelto y no entra al sistema como dinero recibido.
- La API rechaza un abono mayor que lo que se reparte entre las deudas, y cada reparto no puede pasar del saldo de esa deuda (validado dentro de una transacción con las facturas bloqueadas).
- Tolerancia: en dólares, un centavo de dólar más el redondeo de la conversión a córdobas.
- La pantalla nunca propone pagar más de lo que se debe.

## Consecuencias

- El vuelto en córdobas de un pago en dólares se resolvió después en [DEC-066](DEC-066%20-%20Change%20in%20Cordobas%20for%20Dollar%20Payments.md).

## En el código

`sales.registerPayment`, `tests/review.test.ts`

## Historial

- 23-nov — Tomada por Kenry al revisar el sistema. Implementada.
