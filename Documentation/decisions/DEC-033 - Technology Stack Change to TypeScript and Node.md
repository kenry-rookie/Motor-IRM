# DEC-033 — Technology Stack Change to TypeScript and Node

> **Estado:** Tomada (detalles por definir en S8) · **Fecha:** 2026-11-07 · **Etapa:** S5 · **Participantes:** Equipo (comunicada por Kenry) · **Reemplaza a:** DEC-006 - Technology Stack


Reemplaza a [DEC-006](DEC-006%20-%20Technology%20Stack.md) (Django + Python + PostgreSQL).

## Contexto

- 07-nov: el equipo decide **no usar Django**.
- La base de datos no cambia: PostgreSQL, con el DDL propio (`01_schema.sql` v2) y las consultas de [Business Queries](../stages/S5%20-%20Business%20Queries.md).
- Entrega en clase: 11-nov (por confirmar con el docente). Entrega al negocio: 10-dic.

## Decisión

**Elegimos:**

| Pieza | Elección |
| --- | --- |
| Lenguaje | **TypeScript** |
| Servidor | **Node.js**, con una **API** |
| Base de datos | **PostgreSQL** (sin cambios) |
| Dónde corre | En **local** |
| Cómo se abre | Con su **ícono en el escritorio**, como una aplicación de escritorio |

**Por qué:** decisión del equipo (07-nov). *Motivos por completar por el equipo.*

## Por definir en S8 (arquitectura)

- Framework de la API y forma de acceder a la base (SQL directo con un driver o un *query builder*; ver [DEC-034](DEC-034%20-%20DDL%20as%20Single%20Source%20of%20Truth.md)).
- Cómo se ve como aplicación de escritorio (por ejemplo, aplicación web instalada desde el navegador o una ventana nativa) y con qué se construye la interfaz.
- Inicio de sesión y permisos (Dueño, Encargado) → los datos ya están en `staff` ([DEC-035](DEC-035%20-%20Staff%20Login%20Credentials.md)).
- Zona horaria en el programa (decisión D6, en conversación).

## Consecuencias

- **Cambia:** todo lo que en las notas decía "modelos de Django", `managed = False`, `inspectdb` o "permisos de Django" pasa a ser "la capa de datos/servicios del programa en TypeScript". La §6 del esquema dice ahora "Aplicación".
- **No cambia:** el DDL, las restricciones, las vistas planeadas y las consultas.
- **Cuándo revisarla:** si el docente pide otra tecnología, o si el tiempo no alcanza para el 11-nov.

## Historial

- 07-nov — Comunicada por Kenry. Pendiente: completar los motivos.
