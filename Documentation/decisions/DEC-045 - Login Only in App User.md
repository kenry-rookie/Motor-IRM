# DEC-045 — Login Only in App User

> **Estado:** Tomada · **Fecha:** 2026-11-10 · **Etapa:** S8 · **Participantes:** Kenry · **Reemplaza a:** DEC-035


Reemplaza a [DEC-035](DEC-035%20-%20Staff%20Login%20Credentials.md).

## Contexto

- DEC-035 ponía usuario y contraseña en `staff`. El esquema que corre (Prisma, DEC-040) los tiene en `app_user`, con sesiones en `app_session`. Las dos notas se contradecían.

## Decisión

- El login vive **solo** en `app_user` (usuario, hash scrypt, rol, activo, último ingreso), enlazado **0..1** con `staff` (`uq_app_user_staff_id`).
- Una persona del negocio puede no tener usuario (mecánicos); un usuario puede no ser persona del taller (una cuenta técnica).
- El rol para permisos sale de `app_user.role_id`, no de `staff`.

**Por qué:** es lo que ya está implementado y probado, y separa «quién trabaja aquí» (staff) de «quién entra al sistema» (app_user). Eso permite crear un usuario con permisos elegidos el día que contraten a alguien (Fase 6).

## Historial

- 10-nov —
