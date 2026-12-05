# DEC-064 — Release a Motorcycle From Its Customer

> **Estado:** Tomada · **Fecha:** 2026-11-23 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Kenry: si un cliente vende su moto y compra otra, la primera quedaba ligada a él de por vida, y la placa no se podía registrar con el dueño nuevo.

## Decisión

- **«Quitar moto»** desde el cliente:
  - si la moto **nunca entró al taller**, se elimina (se registró por error o no se usó);
  - si **tiene historial**, se **suelta** (`motorcycle.released_at`): deja de salir en sus listas y en la recepción, pero sus órdenes y facturas se quedan con él, porque esos trabajos sí fueron suyos. La placa y el chasis quedan libres.
- No se puede quitar una moto que está en el taller.
- Se puede deshacer si fue un error (falla si la placa ya se usó con el dueño nuevo).

## Consecuencias

- La pantalla del cliente muestra aparte «motos que ya no son suyas».

## En el código

`customer.removeMotorcycle`, `customer.restoreMotorcycle`

## Historial

- 23-nov — Tomada por Kenry al revisar el sistema. Implementada (migración `9g`).
