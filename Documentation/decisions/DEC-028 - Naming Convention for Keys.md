# DEC-028 — Naming Convention for Keys

> **Estado:** Reemplazada en el código · **Fecha:** 2026-10-29 · **Etapa:** S5 · **Participantes:** Kenry

> [!WARNING]
> **Reemplazada en el código.** Las migraciones de Prisma usan PK `id` y FK `<tabla>_id` (por ejemplo `customer_id`, `received_by_user_id`), con restricciones `pk_`, `fk_`, `uq_`, `ck_`. Ver `docs/database.md`.


Convención del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§2) y del [DDL](../stages/S5%20-%20DDL%20PostgreSQL.md).

## Contexto

- El esquema v1 usaba `id` como PK y `<tabla>_id` como FK. Al escribir el DDL entre dos personas, los nombres tenían que coincidir exactamente.

## Criterios

1. Saber a qué tabla lleva una FK con solo leerla
2. Que dos personas escriban nombres iguales

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — `id` y `<tabla>_id` | Estilo habitual de Django | Corto | `id` se repite en todas las tablas; en un JOIN hay que calificarlo siempre |
| B — `id_<tabla>` en PK y FK | La FK se llama igual que la PK a la que apunta; `id_<rol>` si hay rol | Un nombre por concepto en toda la base | Nombres más largos; en Django hay que indicar `db_column` |

## Decisión

**Elegimos:** B — La PK de cada tabla se llama `id_<tabla>` y cada FK se llama igual que la PK a la que apunta, o `id_<rol>` cuando hay rol (`id_registered_by`). Restricciones con nombre en minúsculas: `pk_`, `fk_`, `uq_`, `ck_`.

**Por qué:** Decisión de Kenry (29-oct), aplicada en el DDL y en las consultas.

## Consecuencias

- **Ganamos:** Las FK entre los dos archivos coincidieron.
- **Aceptamos:** Los diagramas y el diccionario del esquema todavía muestran los nombres viejos: se actualizan al cerrar S5.
- **Cuándo revisarla:** —

## Historial

- 29-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
