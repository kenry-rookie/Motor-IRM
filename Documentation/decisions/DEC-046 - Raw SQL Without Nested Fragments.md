# DEC-046 — Raw SQL Without Nested Fragments

> **Estado:** Tomada · **Fecha:** 2026-11-10 · **Etapa:** S8 · **Participantes:** Kenry


## Contexto

- Con la app corriendo (Next.js + Turbopack), Clientes, Compras y Resumen fallaban: `argument of AND must be type boolean, not type jsonb` y `date_trunc(jsonb, date)`.
- Causa: un fragmento `Prisma.sql` / `Prisma.raw` / `Prisma.join` **dentro** de un `$queryRaw` no se reconocía como SQL y llegaba a PostgreSQL como un parámetro JSON. Las pruebas (Vitest) no empaquetan con Next, por eso pasaban.
- Resumen ya estaba roto desde el 10-nov (usaba `Prisma.raw`); nadie lo había notado.

## Decisión

- Ningún fragmento anidado. El SQL se arma como texto en `src/server/domain/sql.ts` (clase `Sql`) y **solo valores** van como parámetros (`$1`, `$2`…), con `$queryRawUnsafe`.
- Lo único que se pega al texto: listas de enteros revisadas una por una (`intList`) y palabras fijas elegidas de una lista blanca (orden, granularidad). Nunca texto que escribió el usuario.
- **Lección:** después de cambios en SQL crudo, probar también la app corriendo, no solo `npm test`.

## Historial

- 10-nov — Implementada y probada en la app con el navegador.
