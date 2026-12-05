# Motor IRM

**Motor IRM** (*Inventory & Repair Management*) es el sistema de administración de un negocio de motos en Nicaragua que
**vende repuestos, accesorios y lubricantes** y **repara motos en su taller**.

Antes, casi todo vivía en la memoria de los dueños, en cuadernos y en notas del teléfono. El propósito del sistema es
**pasar de un negocio administrado con memoria a uno administrado con información confiable, sin perder la rapidez**
con que trabajan hoy: los dueños venden, asignan mecánico y cobran al momento, y no están pegados a la computadora.

Corre **en la computadora del negocio** (sin servidor en internet), se abre con un ícono en el Escritorio como un programa
más y está pensado para personas con poca experiencia con computadoras: botones grandes, mouse primero, atajos de teclado opcionales.

---

## Qué hace

| Área | En pocas palabras |
| --- | --- |
| **Caja** | Vender en mostrador con varias cuentas abiertas, código de barras, contado o crédito, córdobas o dólares (vuelto en córdobas), comprobante impreso |
| **Taller** | Recibir la moto (cliente y moto nuevos en el mismo paso), tablero por estado, un responsable por moto, fallas adicionales, cerrar y cobrar, garantías |
| **Inventario** | Productos con kardex: las existencias solo cambian con movimientos; búsqueda que tolera errores de escritura |
| **Clientes y abonos** | Estado de cuenta, abonos repartidos entre deudas, recibo de abono, deudas de antes del sistema |
| **Compras** | Ingreso de mercadería con el último costo por proveedor, viajes de compra a Managua, pagos y devoluciones a proveedores |
| **Apertura y cierre** | Una caja por día: cuánto *debería* haber en la gaveta, conteo, sobrante/faltante, correcciones con bitácora |
| **Retiros y comprobantes** | Todo el dinero que entra o sale, con número de documento y detalle |
| **Pago a mecánicos** | Comisión sobre la mano de obra, adelantos y pago del periodo trabajado |
| **Resumen** | Lo que necesita atención hoy, ventas, ganancia del taller y de productos, deudas |
| **Administración y Ajustes** | Personas, catálogos, usuarios, permisos por perfil, datos del negocio, impresión y logo (solo dueños) |

Detalle de cada pantalla y sus reglas: **[docs/modules.md](docs/modules.md)**.

## Cómo funciona (en una imagen)

```
Ventana "Motor IRM" ──► Next.js (pantallas React + API tRPC) ──► PostgreSQL
                          · valida con Zod y permisos por perfil      · CHECK, FK, triggers
                          · reglas en src/server/domain               · vistas de saldos y dinero
                          · todo en una transacción                   · zona America/Managua
```

Principios que se repiten en todo el código:

- **Nada se borra.** Facturas, compras, retiros y cajas se *anulan* o *corrigen* con motivo y quedan en su bitácora.
- **Las reglas importantes se revisan dos veces:** en la API (mensaje claro) y en la base (nadie se las salta).
- **Lo derivado se calcula, no se guarda:** saldos, comisiones y el dinero de la gaveta salen de vistas SQL. Las existencias las mantiene un trigger a partir del kardex.
- **El dinero nunca es un número de JavaScript:** `Decimal` de punta a punta; los saldos se expresan en córdobas.
- **El servidor no confía en la pantalla:** precios y totales se recalculan; quién hizo cada cosa se toma de la sesión.

Más en **[docs/architecture.md](docs/architecture.md)**.

## Tecnologías

**T3 Stack**: Next.js 15 (App Router) · React 19 · TypeScript · tRPC 11 · Prisma 6 · Zod · Tailwind CSS 4 ·
**PostgreSQL 17** · Vitest. Autenticación propia (usuario y contraseña con scrypt, sesión en `app_session`, permisos por perfil).

## Empezar (desarrollo)

Requisitos: **Node.js 20+** (en Windows, 22 LTS) y PostgreSQL 17 (con **Docker Desktop**, o instalado: Postgres.app en la Mac).

```bash
npm install                 # librerías + cliente de Prisma
cp .env.example .env        # la conexión ya apunta a Docker (localhost:5433)
npm run db:setup            # levanta PostgreSQL, crea las tablas y carga los datos iniciales
npm run dev                 # http://localhost:3000  → usuario admin / clave cambiar-esta-clave
```

Con `SEED_DEMO="true"` (por defecto en `.env.example`) también hay productos, clientes, mecánicos y el usuario `encargado` / `encargado123`.
Para ver el sistema «con un mes de trabajo»: `npm run db:demo-completo` (**borra** la base de desarrollo).

Sin Docker, instalación en Windows y la app de escritorio de la Mac: **[docs/deployment.md](docs/deployment.md)**.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en `:3000` |
| `npm test` | 78 pruebas de integración contra `motor_irm_test` (nunca toca la base de desarrollo) |
| `npm run check` | Lint + typecheck |
| `npm run build` | Compila para producción |
| `npm run db:setup` | `db:up` + `db:migrate` + `db:seed` |
| `npm run db:up` / `db:down` | Enciende / apaga PostgreSQL en Docker (los datos se conservan) |
| `npm run db:migrate` | Aplica migraciones pendientes (`prisma migrate deploy`) |
| `npm run db:migrate:new -- --name x` | Crea una migración **sin aplicarla**, para revisarla |
| `npm run db:seed` | Perfiles, permisos, catálogos, usuario dueño (y demo si `SEED_DEMO=true`) |
| `npm run db:reset` | **Borra todo** y vuelve a crear la base (Docker) |
| `npm run db:demo-completo` | **Borra todo** y carga la demo de un mes |
| `npm run db:dump-schema` | Regenera `db/01_schema.sql` (copia legible del esquema) |
| `npm run db:psql` / `db:studio` / `db:logs` | Consola SQL (Docker) / Prisma Studio / log de PostgreSQL |
| `npm run app:install` / `app:start` / `app:stop` | App de escritorio en la Mac (puerto 3100) |

> **Nunca `prisma db push`.** Los CHECK, triggers y vistas solo existen en las migraciones SQL. Ver [docs/database.md](docs/database.md#cambiar-el-esquema).

## Estructura

```
prisma/
  schema.prisma             modelo de datos para Prisma
  migrations/               FUENTE DEL ESQUEMA: 0_init … 9i_business_settings (SQL revisado a mano)
  seed.ts, demo-*.ts        datos iniciales y de demostración
src/
  app/                      pantallas (Next.js App Router)
    login/                  inicio de sesión
    (app)/                  todo lo que pide sesión: Resumen, Caja, Facturas, Taller, Inventario, Clientes,
                            Compras, Retiros, Apertura y cierre, Comprobantes, Pagos, Administración, Ajustes, Buscar
    imprimir/               comprobante de venta, recibo de abono y prueba de impresión
    _components/            menú, buscadores, ventanas de confirmación, «no alcanza la gaveta»…
  server/
    api/routers/            14 routers tRPC (uno por área)
    api/trpc.ts             contexto, permisos, errores
    auth/                   contraseñas, sesiones, catálogo de permisos y perfiles
    domain/                 reglas del negocio compartidas (facturación, inventario, caja, saldos, ajustes…)
  trpc/                     cliente tRPC
  lib/                      formato de dinero y fechas, teléfonos, números de documento
tests/                      pruebas de integración (Vitest + PostgreSQL real) y una prueba SQL
scripts/
  desktop/                  app de escritorio en la Mac
  windows/                  instalación y mantenimiento en la PC del negocio (sin Docker)
db/
  01_schema.sql             esquema completo, GENERADO (no editar)
  legacy-team-ddl/          DDL original del equipo, histórico
docker-compose.yml          PostgreSQL de desarrollo
docs/                       documentación técnica (cómo funciona el código)
Documentation/              análisis y diseño: reglas del negocio, glosario, fuentes, etapas, decisiones DEC-001…073
```

## Documentación

| Documento | Contenido |
| --- | --- |
| [docs/modules.md](docs/modules.md) | Cómo funciona cada área: flujos, reglas y permisos |
| [docs/architecture.md](docs/architecture.md) | Capas, recorrido de una operación, seguridad, dinero y fechas |
| [docs/database.md](docs/database.md) | Tablas, vistas, triggers, historial de migraciones, cómo cambiar el esquema |
| [docs/api.md](docs/api.md) | Todos los procedimientos tRPC con su permiso; lista de permisos |
| [docs/decisions.md](docs/decisions.md) | Índice de decisiones DEC-xxx y dónde viven en el código |
| [docs/testing.md](docs/testing.md) | Cómo corren las pruebas y qué cubren |
| [docs/deployment.md](docs/deployment.md) | Desarrollo, app de la Mac, PC Windows, variables de entorno, respaldos |
| [scripts/windows/LEEME.md](scripts/windows/LEEME.md) | Guía de instalación en la PC del negocio |
| [Documentation/](Documentation/) | El análisis y diseño: [reglas del negocio](Documentation/business-rules.md), [glosario](Documentation/glossary.md), entrevistas, etapas y las 73 decisiones |

`docs/` describe **lo que el código hace hoy** (si no coinciden, manda el código). `Documentation/` es la historia del análisis y diseño.

## Estado

- **Versión en desarrollo:** rama `feature/settings` (migración `9i`, Ajustes del negocio, 05-dic-2026).
- **Entrega al negocio:** 10-dic-2026, en la PC Windows del negocio, sin Docker.
- Pendiente con los dueños: confirmar los permisos de cada perfil y aplicar el interés por mora (respondido: 8 % cuando ellos lo decidan; hoy solo se estima). Ver [Documentation/questions.md](Documentation/questions.md).

## Autoría

Proyecto de **Kenry Lira** (Ingeniería en Computación, UNI), iniciado como proyecto de la clase de Bases de Datos con Devans y Gustavo
(análisis, modelo conceptual y relacional). Gran parte del código fue escrito con asistencia de IA (Claude) a partir de las reglas
del negocio levantadas con los dueños; las decisiones de diseño están registradas en `Documentation/` y `docs/decisions.md`.
