# DEC-062 — Windows Deployment Without Docker

> **Estado:** Tomada (instalación por probar en la PC del negocio) · **Fecha:** 2026-11-23 · **Etapa:** S8 · **Participantes:** Kenry

## Contexto

El negocio usará una PC con Windows y no se puede depender de Docker: consume recursos, es otra pieza que puede fallar y nadie en el negocio sabría arreglarla. Los dueños solo deben dar doble clic, o que el sistema esté abierto al encender la PC.

## Decisión

- En el negocio: **PostgreSQL 17 instalado como servicio de Windows** y **Node.js 22 LTS**, sin Docker.
- `scripts/windows/INSTALAR.cmd` crea la base y su usuario (con contraseña al azar), el `.env`, instala, migra, siembra y compila.
- Una tarea programada arranca el servidor al encender la PC (aunque nadie entre a Windows) y lo reinicia si se cae; escucha solo en `127.0.0.1:3100`.
- Ícono «Motor IRM» que abre Edge en modo aplicación (sin barra de direcciones ni opción de desinstalar).
- Respaldo diario automático (`pg_dump`), los últimos 60, con copia opcional a USB u OneDrive; `RESPALDAR`, `RESTAURAR`, `ACTUALIZAR` y `DETENER` como archivos de doble clic.

## Consecuencias

- En desarrollo se puede seguir usando Docker; el código no depende de él.
- La instalación debe probarse completa en la PC del negocio antes de la entrega.

## En el código

`scripts/windows/LEEME.md`, `docs/deployment.md`

## Historial

- 23-nov — Tomada por Kenry. Implementada (`scripts/windows/`).
