# DEC-022 — Price History Without Old Price

> **Estado:** Tomada · **Fecha:** 2026-10-28 · **Etapa:** S5 · **Participantes:** Devans, Gustavo, Kenry


Decisión de transformación **T-07** del [esquema relacional](../stages/S5%20-%20Relational%20Schema.md) (§1).

## Contexto

- El historial de precio guardaba precio anterior y nuevo. Además, al vender hay que leer el precio actual rápido.

## Criterios

1. Sin datos repetidos
2. Rapidez al vender

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — `old_price` + `new_price` | Cada fila guarda los dos | Se lee el cambio en una fila | `old_price` repite el `new_price` de la fila anterior |
| B — Solo `new_price`; precio actual en `product` | El anterior es la fila anterior; `product.sale_price` = precio vigente | Sin repetir dentro del historial; venta rápida | `sale_price` repite el último `new_price` |

## Decisión

**Elegimos:** B — Sin `old_price`. `product.sale_price` guarda el precio actual como **redundancia controlada**: al cambiar el precio se actualiza el producto y se inserta el historial en la misma transacción.

**Por qué:** Se elimina una redundancia y se acepta otra a propósito, por rapidez en la venta.

## Consecuencias

- **Ganamos:** Venta sin buscar en el historial.
- **Aceptamos:** Si alguien cambia `sale_price` sin insertar historial, quedan distintos: lo controla la aplicación.
- **Cuándo revisarla:** Si se decide calcular el precio actual con una vista.

## Historial

- 28-oct — Tomada y aplicada en la entrega de la base de datos.
- 05-nov — Registrada como DEC al cerrar S5.
