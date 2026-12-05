# DEC-023 — Sale Cancellation Out of Scope

> **Estado:** Reemplazada por DEC-055 · **Fecha:** 2026-10-28 · **Etapa:** S5 · **Participantes:** Devans, Gustavo, Kenry

> [!WARNING]
> **Reemplazada por DEC-055.** La anulación de facturas sí se implementó: solo dueños, hasta 3 días, con motivo y sin borrar nada ([DEC-055](DEC-055%20-%20Invoice%20Void.md)).


Decisión de transformación **T-08** del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§1).

## Contexto

- Podría hacer falta anular una venta, pero no está definido qué pasa con sus movimientos y sus pagos.

## Criterios

1. No inventar reglas que el negocio no dio

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — Columna de anulación ahora | Estado anulada en el documento | Previsto | Sin regla: qué pasa con existencia y pagos queda en el aire |
| B — Fuera de la versión de entrega | No hay columna; se pregunta a los dueños | Honesto con lo que se sabe | Si hay un error al vender, se corrige con devolución o ajuste |

## Decisión

**Elegimos:** B — La anulación queda **fuera de la versión de entrega** (sin columna).

**Por qué:** Regla 2 del Restart Plan: nada se modela sin una regla que lo pida.

## Consecuencias

- **Ganamos:** Un modelo sin inventos.
- **Aceptamos:** Corregir una venta mal hecha requiere devolución o ajuste.
- **Cuándo revisarla:** En la entrevista a los dueños: ¿alguna vez se anula una venta y qué se hace?

## Historial

- 28-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
- 06-nov — Los dueños no tienen registro de anulaciones ("no teníamos sistema", [SRC-07](../sources/SRC-07%20-%20Owners%20Answers%20Nov%2006.md)). Se mantiene; cómo corregir una venta mal registrada pasa al equipo como Q-083 (requisito de S6).
