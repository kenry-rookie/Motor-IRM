# DEC-024 — Exit Cost as Last Cost

> **Estado:** Tomada · **Fecha:** 2026-10-28 · **Etapa:** S5 · **Participantes:** Devans, Gustavo, Kenry


Decisión de transformación **T-09** del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§1).

## Contexto

- Cada salida de inventario guarda un costo, para calcular la ganancia. Hay varias formas de calcularlo.

## Criterios

1. No cambiar las tablas
2. Sencillo para la entrega

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — Último costo | El costo de la última compra al momento de salir | Simple | Menos exacto si los costos varían mucho |
| B — Costo promedio | Promedio ponderado de las existencias | Más exacto | Más cálculo; hay que decidir cómo se recalcula |

## Decisión

**Elegimos:** A (provisional) — Cada salida guarda en `unit_cost` el **último costo** del producto al momento de salir.

**Por qué:** No cambia las tablas: solo cómo se llena `unit_cost`. Se puede cambiar después.

## Consecuencias

- **Ganamos:** Ganancia calculable desde ya.
- **Aceptamos:** El cálculo es aproximado.
- **Cuándo revisarla:** Antes del 10-dic, con los dueños.

## Historial

- 28-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
