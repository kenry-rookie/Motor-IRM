# DEC-018 — Staff Table Mapping

> **Estado:** Reemplazada por DEC-041 · **Fecha:** 2026-10-28 · **Etapa:** S5 · **Participantes:** Devans, Gustavo, Kenry

> [!WARNING]
> **Reemplazada por DEC-041.** `staff` es una sola tabla con `kind` ([DEC-041](DEC-041%20-%20Order%20Responsible%20Mechanic%20or%20Owner.md)) y el inicio de sesión vive en `app_user` ([DEC-045](DEC-045%20-%20Login%20Only%20in%20App%20User.md)).


Decisión de transformación **T-03** del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§1).

## Contexto

- [DEC-012](DEC-012%20-%20Staff%20Disjoint%20Specialization.md) decidió la especialización disjunta de Personal (Dueño, Mecánico, Encargado). Hay que convertirla en tablas.

## Criterios

1. Que "solo un dueño autoriza" se cumpla sin código
2. Guardar el porcentaje del mecánico
3. No crear tablas vacías

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — Solo `staff` con `role` | Las FK apuntan a `staff` | Simple | "Solo un dueño" quedaría en el código |
| B — `staff` + una tabla por subclase | `owner`, `mechanic` y `clerk` | Completo | `clerk` no tendría columnas ni relaciones |
| C — `staff` + `owner` + `mechanic` | El encargado es solo un valor de `role` | Las FK de dueño apuntan a `owner`; `mechanic` guarda el porcentaje | `role` y la fila de subclase deben coincidir |

## Decisión

**Elegimos:** C — `staff` (con `role`) + `owner` + `mechanic`. Las FK que deben ser de un dueño apuntan a `owner`.

**Por qué:** BR-009 a BR-011 se cumplen con una FK, sin una línea de código.

## Consecuencias

- **Ganamos:** Permisos del negocio garantizados por la base.
- **Aceptamos:** **Redundancia controlada:** `role` repite lo que dice la fila de `owner` o `mechanic`; la coincidencia la controla la aplicación.
- **Cuándo revisarla:** Si el encargado necesita datos o relaciones propias.

## Historial

- 28-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
- 07-nov — `staff` recibe `username` y `password_hash` para el inicio de sesión ([DEC-035](DEC-035%20-%20Staff%20Login%20Credentials.md)).
