# DEC-020 — Derived Attributes as Views

> **Estado:** Tomada · **Fecha:** 2026-10-28 · **Etapa:** S5 · **Participantes:** Devans, Gustavo, Kenry


Decisión de transformación **T-05** del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§1).

## Contexto

- El modelo tiene datos que se calculan: existencia, último costo, totales, saldos, deuda, comisión, estado actual y fechas del servicio.

## Criterios

1. Que un dato nunca quede desactualizado
2. Que el SQL propio sea visible (DEC-006)

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — Guardarlos en columnas | Se actualizan con cada operación | Lectura rápida | Anomalía de actualización: si falla un paso, el dato miente |
| B — Calcularlos en vistas | Vistas de PostgreSQL (§7 del esquema) | Siempre correctos; SQL propio | Consultas más pesadas (irrelevante para este volumen) |

## Decisión

**Elegimos:** B — Los derivados **no se guardan**: se calculan en vistas (§7). La única excepción es `product.sale_price` ([DEC-022](DEC-022%20-%20Price%20History%20Without%20Old%20Price.md)).

**Por qué:** Un dato calculado que además se guarda puede contradecir a sus fuentes.

## Consecuencias

- **Ganamos:** Una sola fuente de verdad por dato.
- **Aceptamos:** Las vistas todavía no están escritas: su lógica existe como consultas (Q04, Q07, Q11, Q15–Q17, Q19).
- **Cuándo revisarla:** Si alguna pantalla se vuelve lenta (por ejemplo, el estado actual del servicio, DEC-013).

## Historial

- 28-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
