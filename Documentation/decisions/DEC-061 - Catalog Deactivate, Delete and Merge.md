# DEC-061 — Catalog Deactivate, Delete and Merge

> **Estado:** Tomada · **Fecha:** 2026-11-23 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Los catálogos (marcas y modelos de moto, categorías, métodos de pago, motivos…) solo se podían crear. Un error de escritura («Pulsr») quedaba para siempre, y un valor que ya no se usa seguía saliendo en todas las listas.

## Decisión

- Todo elemento de catálogo se puede **renombrar** y **desactivar** (`active`): desactivado no se ofrece en las listas; «Ver desactivados» los muestra.
- Lo que **nunca se usó** se puede **eliminar** (un error recién creado).
- Lo que se usó por error se **une** con el correcto: sus registros pasan al correcto y el equivocado desaparece (p. ej. el modelo «Pulsr» → «Pulsar»).
- Los nombres de los que depende el código (p. ej. el método «Efectivo») están protegidos: no se renombran, unen, eliminan ni desactivan.

## Consecuencias

- Mantiene la regla de [DEC-044](DEC-044%20-%20Motorcycle%20Brands%20and%20Models%20Only%20From%20Catalog.md): las marcas y modelos se eligen del catálogo, y el catálogo se puede mantener limpio sin tocar la base.

## En el código

`routers/admin.ts`, `/admin/catalogos`, `/admin/motos`

## Historial

- 23-nov — Tomada por Kenry al revisar el sistema. Implementada (migración `9f`).
