# DEC-025 — Currency Handling

> **Estado:** Tomada · **Fecha:** 2026-10-28 · **Etapa:** S5 · **Participantes:** Devans, Gustavo, Kenry


Decisión de transformación **T-10** del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§1).

## Contexto

- La moneda principal es el córdoba y se aceptan dólares, con el tipo de cambio que fijan los dueños (BR-057, BR-058).

## Criterios

1. Saldos comparables
2. Guardar lo que realmente se recibió

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — Todo en córdobas | Se convierte al registrar | Sumas directas | Se pierde cuánto se recibió en dólares |
| B — Monto en su moneda + tipo de cambio | `amount`, `currency`, `exchange_rate`; lo aplicado y los saldos en córdobas | Se conserva el pago real y su conversión | Un CHECK más |

## Decisión

**Elegimos:** B — `amount` en la moneda del pago + `exchange_rate` si es en dólares (`ck_*_exchange`). Montos aplicados, totales y saldos en **córdobas**.

**Por qué:** Conserva la evidencia y deja los cálculos en una sola moneda.

## Consecuencias

- **Ganamos:** El tipo de cambio queda histórico en cada pago.
- **Aceptamos:** El reparto en córdobas lo hace la aplicación (C-07).
- **Cuándo revisarla:** Si se aceptan otras monedas.

## Historial

- 28-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
