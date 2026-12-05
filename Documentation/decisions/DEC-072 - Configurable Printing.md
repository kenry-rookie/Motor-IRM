# DEC-072 — Configurable Printing

> **Estado:** Tomada · **Fecha:** 2026-12-05 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Los comprobantes se imprimían siempre en hoja carta. El negocio puede usar otro papel o una impresora térmica de rollo, y quizás no quiera mostrar todo (logo, dirección, quién atendió).

## Decisión

- Ajustes de impresión: **ancho y largo** del papel (carta o rollo térmico con largo automático), **margen**, **tamaño de letra** y **qué se muestra** (logo, nombre, dirección, teléfonos, cliente, quién atendió, mensaje al pie).
- Aplican al comprobante de venta, al recibo y al abono.
- Vista previa con un comprobante de ejemplo e **«Imprimir prueba»** para probar con la impresora **antes de guardar**.
- Son ajustes (`app_setting`), no columnas: los valida la API al guardar.

## Consecuencias

- Por defecto, todo queda como antes: hoja carta con 12 mm de margen.

## En el código

`/ajustes/impresion`, `src/app/imprimir/`

## Historial

- 05-dic — Tomada por Kenry. Implementada (migración `9i`).
