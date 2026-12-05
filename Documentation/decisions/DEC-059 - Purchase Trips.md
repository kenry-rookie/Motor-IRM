# DEC-059 — Purchase Trips

> **Estado:** Tomada · **Fecha:** 2026-11-23 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Los dueños viajan (normalmente a Managua) con dinero de la gaveta, compran a varios proveedores, pagan pasaje, combustible, comida y flete, y regresan con el vuelto. [DEC-005](DEC-005%20-%20Managua%20Trip%20Expenses%20as%20Cash%20Withdrawal.md) lo registraba todo como un retiro de caja, y así no se sabía qué se compró con ese dinero ni si el vuelto que regresó era el correcto.

## Decisión

- Un **viaje de compras** (`purchase_trip`) agrupa todo:
  1. **Crear:** cuánto dinero sale de la gaveta (necesita la caja de hoy abierta) y otros fondos que no son de la caja (solo para saber el total).
  2. **Facturas:** cada factura del proveedor se registra como una compra normal con el viaje; sube el inventario y el kardex dice de qué viaje fue. Las de contado se pagan con el dinero del viaje (origen `VIAJE`).
  3. **Gastos** (`purchase_trip_expense`): pasaje, combustible, comida, flete… **Solo se registran**; no se suman al costo de los productos (Kenry: «Solo registrarlos»).
  4. **Cerrar:** cuánto vuelto regresó a la gaveta. Si no es lo esperado, se pide una nota y se guarda la diferencia.
- Esperado de vuelto = dinero llevado + otros fondos − pagado con el viaje − gastos (`v_purchase_trip_summary`).
- El arqueo ve «Dinero llevado a viajes de compra» (el día que salió) y «Vuelto de viajes de compra» (el día que se cerró).
- Un viaje cerrado no recibe facturas ni gastos (trigger). Un administrador puede reabrir un viaje cerrado **hoy**.

## Consecuencias

- Reemplaza a [DEC-005](DEC-005%20-%20Managua%20Trip%20Expenses%20as%20Cash%20Withdrawal.md).
- El Resumen avisa de los viajes abiertos.

## En el código

`routers/trips.ts`, `domain/trips.ts`, `/compras/viajes/[id]`

## Historial

- 23-nov — Tomada por Kenry al revisar el sistema. Implementada (migración `9f`).
