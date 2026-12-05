# DEC-021 — Movement Reason Includes Direction

> **Estado:** Tomada · **Fecha:** 2026-10-28 · **Etapa:** S5 · **Participantes:** Devans, Gustavo, Kenry


Decisión de transformación **T-06** del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§1).

## Contexto

- Un movimiento de inventario es entrada o salida. Con un motivo `AJUSTE` que podía ser las dos, había que guardar la dirección aparte.

## Criterios

1. Sin datos repetidos
2. Que la existencia se calcule sin ambigüedad

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — Motivo + columna de dirección | `reason` y `direction` | Explícito | Si el motivo determina la dirección, se repite (y pueden contradecirse) |
| B — El motivo incluye la dirección | `AJUSTE_ENTRADA` / `AJUSTE_SALIDA`, `CAMBIO_CLIENTE`… | DF *motivo → dirección*; nada repetido | Más valores en la lista |

## Decisión

**Elegimos:** B — El motivo incluye la dirección y **no hay columna de dirección**.

**Por qué:** Con la DF *motivo → dirección*, guardar las dos violaría la 3FN.

## Consecuencias

- **Ganamos:** Un solo dato decide si suma o resta.
- **Aceptamos:** La tabla motivo → dirección vive en el esquema (§5.1) y en la vista de existencia.
- **Cuándo revisarla:** Si aparece un motivo que pueda ser entrada y salida.

## Historial

- 28-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
