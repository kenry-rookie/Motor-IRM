# DEC-027 — No Cascade Delete

> **Estado:** Tomada · **Fecha:** 2026-10-28 · **Etapa:** S5 · **Participantes:** Devans, Gustavo, Kenry


Decisión de transformación **T-12** del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§1).

## Contexto

- Borrar un registro con historia (un mecánico, un producto) podría arrastrar ventas y comisiones.

## Criterios

1. No perder historia
2. Que la base lo impida, no la buena voluntad

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — `ON DELETE CASCADE` | Borrar el padre borra los hijos | Limpieza fácil | Destruye el historial |
| B — Sin cascada + desactivar | FK `NO ACTION`; columna `active` | El historial no se puede romper | Hay que filtrar los inactivos |

## Decisión

**Elegimos:** B — Todas las FK sin cascada (`NO ACTION`). Nada del negocio se borra: se desactiva (`active`).

**Por qué:** Lo que pasó en el negocio no se deshace.

## Consecuencias

- **Ganamos:** La base rechaza borrar un producto con historia (prueba 33 del DDL).
- **Aceptamos:** Las pantallas deben ocultar lo inactivo.
- **Cuándo revisarla:** Si hay datos de prueba que limpiar (se hace con scripts, no con cascada).

## Historial

- 28-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
