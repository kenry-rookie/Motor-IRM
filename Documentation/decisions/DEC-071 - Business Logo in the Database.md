# DEC-071 — Business Logo in the Database

> **Estado:** Tomada · **Fecha:** 2026-12-05 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

El logo debe salir en lo impreso. Si se guarda como archivo en una carpeta, no entra en los respaldos de la base y se pierde al reinstalar.

## Decisión

- Tabla `app_logo` de **una sola fila** (`id = 1`): imagen PNG o JPG de hasta **200 KB**.
- Se revisa que los bytes sean de verdad un PNG o un JPG, no solo el nombre del archivo.
- «Quitar logo» deja la fila sin imagen, para seguir sabiendo quién lo quitó y cuándo.

## Consecuencias

- El logo entra en cada respaldo de la base.

## En el código

`domain/settings.ts` (logo), `/ajustes/impresion`

## Historial

- 05-dic — Tomada por Kenry. Implementada (migración `9i`).
