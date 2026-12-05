# DEC-019 — Inventory Movement Origin Mapping

> **Estado:** Tomada · **Fecha:** 2026-10-28 · **Etapa:** S5 · **Participantes:** Devans, Gustavo, Kenry


Decisión de transformación **T-04** del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§1).

## Contexto

- [DEC-014](DEC-014%20-%20Exclusive%20Arc%20for%20Inventory%20Movement%20Origin.md) decidió un arco exclusivo para el origen del movimiento. Hay que decidir de qué lado van las FK.

## Criterios

1. Garantizar "un solo origen" en la base
2. Poder trazar el movimiento a su origen

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — FK en cada tabla de origen | Cada línea apunta a su movimiento | El movimiento queda simple | La exclusividad cruza seis tablas: no cabe en un CHECK |
| B — Seis FK opcionales en el movimiento + CHECK | Un CHECK obliga a llenar solo el origen del motivo | La exclusividad se ve dentro de una fila | Seis columnas opcionales |

## Decisión

**Elegimos:** B — Seis FK opcionales en `inventory_movement` y `ck_inventory_movement_origin`. Las UQ garantizan "como máximo un movimiento" por línea.

**Por qué:** Un CHECK solo ve la fila que se guarda: la exclusividad tiene que vivir en esa fila.

## Consecuencias

- **Ganamos:** La base rechaza movimientos sin origen o con dos orígenes (pruebas 20 a 24 del DDL).
- **Aceptamos:** El "al menos un movimiento por línea" y que producto y cantidad coincidan con la línea van en la aplicación (C-13).
- **Cuándo revisarla:** Si los orígenes pasan de ~10 (ver DEC-014).

## Historial

- 28-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
