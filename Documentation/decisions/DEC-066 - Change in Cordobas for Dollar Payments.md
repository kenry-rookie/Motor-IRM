# DEC-066 — Change in Cordobas for Dollar Payments

> **Estado:** Tomada · **Fecha:** 2026-12-02 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

En Nicaragua no circulan centavos de dólar. Si se deben US$27.40 y el cliente da un billete de US$30, el vuelto (US$2.60) se le da en córdobas (unos C$95). Solo se guardaba lo aplicado (US$27.40), así que el arqueo esperaba US$2.60 menos y C$95 más de lo que realmente había en la gaveta.

## Decisión

- En un pago **en dólares en efectivo**, el cobro guarda **lo que entregó** (`cash_tendered`) y **el vuelto en córdobas** (`change_nio`).
- En la gaveta entran los dólares entregados y salen los córdobas del vuelto: el arqueo cuadra en las dos monedas («Dólares que pagaron vueltos en córdobas» y «Vueltos en córdobas»).
- No aplica cuando: se paga en córdobas, es transferencia u otro método que no es efectivo, entregó justo lo que se cobra, o el vuelto se dio en dólares exactos.
- La base lo exige con `ck_customer_payment_change`.

## Consecuencias

- Vale para ventas de contado, cobros del taller y abonos.

## En el código

`domain/billing.ts` (`usdCashChange`), `tests/pruebas-9h.test.ts`

## Historial

- 02-dic — Tomada por Kenry tras probar el sistema. Implementada (migración `9h_change_cover_purchase_void_pay_mode`).
