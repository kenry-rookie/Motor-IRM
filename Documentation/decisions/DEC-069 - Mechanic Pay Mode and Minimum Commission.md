# DEC-069 — Mechanic Pay Mode and Minimum Commission

> **Estado:** Tomada · **Fecha:** 2026-12-02 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Un mecánico con el porcentaje vacío o en 0 se tomaba en silencio como «al 100 %» (se queda toda su mano de obra y no se le paga por el sistema). Un error al llenar el formulario cambiaba cómo se le pagaba. Además, Kenry pidió un mínimo de comisión del 20 %, por si es aprendiz.

## Decisión

- Un **mecánico** se paga de una de dos formas, nunca «nada»:
  - **al 100 %** (`staff.full_rate = true`): se queda toda su mano de obra, no lleva porcentaje y no aparece en «Pago a mecánicos»;
  - **con porcentaje** (`commission_rate`): al menos la **comisión mínima** de Ajustes (20 % por defecto) y menos de 100 %.
- Un dueño nunca tiene porcentaje; un encargado solo si repara.
- La base revisa el mínimo con el trigger `tg_staff_commission_min` (un CHECK no puede leer la tabla de ajustes). Los porcentajes que ya existían no cambian hasta que se editen.

## Consecuencias

- La comisión mínima se cambia desde Ajustes → Taller ([DEC-070](DEC-070%20-%20Business%20Settings%20Screen.md)).

## En el código

`staff.save`, `/admin/personas`, `tests/pruebas-9h.test.ts`

## Historial

- 02-dic — Tomada por Kenry tras probar el sistema. Implementada (migración `9h`).
