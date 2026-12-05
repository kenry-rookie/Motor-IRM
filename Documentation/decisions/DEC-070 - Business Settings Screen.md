# DEC-070 — Business Settings Screen

> **Estado:** Tomada · **Fecha:** 2026-12-05 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

Datos como el nombre del negocio, el tipo de cambio sugerido, la comisión mínima o cuántas unidades son «poco stock» estaban fijos en el código. Cambiarlos exigía programar. De las pantallas nuevas propuestas, Kenry eligió solo esta: lo demás no hace falta para el tipo de personas que administran el negocio.

## Decisión

- Pantalla **Ajustes del negocio**, solo para dueños (permiso nuevo `ajustes.gestionar`, que el perfil Encargado no recibe).
- Secciones: **datos del negocio** (nombre, descripción, dirección, teléfonos, mensaje al pie), **cobros** (tipo de cambio sugerido), **taller** (comisión mínima), **inventario** (poco stock) e **impresión** ([DEC-072](DEC-072%20-%20Configurable%20Printing.md)).
- Los valores viven en `app_setting` (una fila por ajuste). Si una fila no existe, se usa el valor por defecto de `src/server/domain/settings.ts`: el sistema funciona igual sin tocar nada.
- Cada sección se guarda por separado, **pide la contraseña de quien guarda** (como [DEC-050](DEC-050%20-%20Password%20to%20Change%20Permissions.md)) y muestra quién la cambió por última vez y cuándo.
- Un valor guardado que no sirve no rompe nada: se usa el de por defecto.
- **No es ajuste, a propósito:** los 3 días para anular una factura siguen fijos en la base.

## Consecuencias

- Lo que antes estaba fijo en `src/lib/business.ts` ahora se lee de Ajustes.

## En el código

`domain/settings.ts`, `routers/settings.ts`, `/ajustes`, `tests/ajustes-9i.test.ts`

## Historial

- 05-dic — Tomada por Kenry. Implementada (migración `9i_business_settings`).
