# DEC-063 — One Open Order per Motorcycle

> **Estado:** Tomada · **Fecha:** 2026-11-23 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Se podía «Recibir moto» con una moto que ya estaba en el taller (con su orden Recibida, En proceso, Terminada…): quedaban dos órdenes abiertas de la misma moto.

## Decisión

- Una moto con una orden que no está `ENTREGADA` ni `CANCELADA` **no se recibe otra vez**.
- La API lo revisa primero para dar el número de la orden abierta; la base lo impide con el trigger `tg_service_order_one_open_per_motorcycle` (un índice único parcial no alcanza porque el estado vive en el historial).
- La búsqueda de la recepción marca «ya está en el taller» y elige la primera moto del cliente que no lo esté.
- El tablero muestra cuántas motos tiene cada responsable, para repartir el trabajo.

## Consecuencias

- Los datos viejos con dos órdenes abiertas deben cerrarse antes de aplicar la migración.

## En el código

`service.receive`, `service.workload`, `tests/review.test.ts`

## Historial

- 23-nov — Tomada por Kenry al revisar el sistema. Implementada (migración `9g_reception_guard_motorcycle_release`).
