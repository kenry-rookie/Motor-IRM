# DEC-060 — Cash Withdrawals Corrected or Voided

> **Estado:** Tomada · **Fecha:** 2026-11-23 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Un retiro mal registrado (monto, motivo o detalle equivocado) no tenía forma de arreglarse sin tocar la base. Borrarlo haría que el arqueo de ese día cambiara sin dejar rastro.

## Decisión

- Un retiro **nunca se borra** (trigger `tg_cash_withdrawal_no_delete`): se **corrige** o se **anula**, siempre con motivo.
- Cada corrección o anulación queda en la bitácora `cash_withdrawal_change` (antes y después, quién, cuándo, por qué), que solo admite agregar filas.
- Quién puede: un administrador (`caja.corregir`) cualquier día; quien lo registró, solo hoy y con la caja abierta.
- Un retiro anulado sigue en la lista, tachado, y deja de contar.
- Si la caja de ese día ya estaba cerrada, el arqueo avisa «se registró dinero después del cierre» hasta que un administrador corrija el cierre.

## Consecuencias

- El retiro guarda la hora exacta, no solo el día.

## En el código

`staff.updateWithdrawal`, `staff.voidWithdrawal`, `/retiros`

## Historial

- 23-nov — Tomada por Kenry al revisar el sistema. Implementada (migración `9f`).
