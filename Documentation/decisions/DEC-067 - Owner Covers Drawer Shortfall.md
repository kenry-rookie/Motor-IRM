# DEC-067 — Owner Covers Drawer Shortfall

> **Estado:** Tomada · **Fecha:** 2026-12-02 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Kenry: la caja estaba en cero y se dio un adelanto de 500 córdobas. El sistema lo permitió y el arqueo quedó «en negativo», sin saber de dónde salió ese dinero.

## Decisión

- Antes de cada **salida de efectivo** (retiro, adelanto, pago a mecánicos, pago a proveedor de caja, reembolsos, dinero para un viaje) se calcula cuánto **debería** haber en la gaveta (lo mismo que el arqueo).
- Si no alcanza, la operación se detiene y la pantalla abre una ventana: un **dueño** escribe su usuario y contraseña —**aunque ya esté en sesión**, porque es una firma— y dice de dónde sale lo que falta (de su bolsa u otro).
- La misma operación se repite con esa autorización y, en **una sola transacción**, se registra el **aporte a la caja** (`cash_injection`) por lo que falta y luego la salida.
- Dos salidas al mismo tiempo no pueden usar los mismos córdobas (candado de transacción).
- Los aportes no se editan ni se borran.

## Consecuencias

- La caja nunca queda en negativo y queda escrito quién puso el dinero, quién autorizó y para qué.
- El arqueo los muestra como «Aportes a la caja (dueño)».

## En el código

`domain/drawer.ts`, `_components/drawer-cover.tsx`, `tests/pruebas-9h.test.ts`

## Historial

- 02-dic — Tomada por Kenry tras probar el sistema. Implementada (migración `9h`).
