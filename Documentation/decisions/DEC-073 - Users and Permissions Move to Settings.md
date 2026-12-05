# DEC-073 — Users and Permissions Move to Settings

> **Estado:** Tomada · **Fecha:** 2026-12-05 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

«Usuarios» y «Permisos por perfil» estaban en Administración, junto a los catálogos del día a día. Son decisiones de los dueños, igual que los demás ajustes.

## Decisión

- Pasan de **Administración** a **Ajustes**. Administración queda con «Personas» y «Catálogos».
- Las direcciones viejas (`/admin/usuarios`, `/admin/permisos`) siguen sirviendo.
- Sin cambios en la base.

## Consecuencias

- Ajustes reúne todo lo que solo deciden los dueños.

## En el código

`/ajustes/usuarios`, `/ajustes/permisos`

## Historial

- 05-dic — Tomada por Kenry. Implementada.
