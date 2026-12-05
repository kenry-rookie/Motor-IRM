# Instalación, despliegue y mantenimiento

Tres formas de correr Motor IRM:

| Dónde | Para qué | Base de datos | Puerto |
| --- | --- | --- | --- |
| Desarrollo (`npm run dev`) | Programar | Docker (`localhost:5433`) o PostgreSQL instalado (`5432`) | 3000 |
| App de escritorio en la Mac | Mostrar y probar como lo usarían los dueños | La misma de desarrollo | 3100 |
| **PC Windows del negocio** | Producción (DEC-062) | PostgreSQL 17 como servicio, sin Docker | 3100 |

Las dos versiones de la Mac compilan en carpetas distintas (`.next` y `.next-prod`) y no se pisan.

## Variables de entorno (`.env`)

| Variable | Para qué | Quién la usa |
| --- | --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL (obligatoria, la valida `src/env.js`) | app, Prisma, scripts |
| `TEST_DATABASE_URL` | Base de pruebas; su nombre **debe** terminar en `_test` | `npm test` |
| `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD` | Primer usuario dueño que crea el seed (si no existe) | `prisma/seed.ts` |
| `SEED_DEMO` | `true` = el seed carga datos de demostración | `prisma/seed.ts` |
| `MOTOR_IRM_PORT` | Puerto de la app instalada (por defecto 3100) | lanzadores Mac/Windows |
| `RESPALDO_COPIA` | Carpeta extra para cada respaldo (USB, OneDrive) | `scripts/windows/respaldo.ps1` |
| `COOKIE_SECURE` | `true` solo si algún día se sirve por HTTPS | `server/auth/session.ts` |
| `NEXT_DIST_DIR` | Carpeta de compilación (`.next-prod` para la app) | `next.config.js` |
| `SKIP_ENV_VALIDATION` | Saltar la validación de `src/env.js` (pruebas) | — |

`.env` **nunca** se sube a git (está en `.gitignore`). La plantilla es `.env.example`.

## Desarrollo en la Mac

### Con Docker
```bash
npm install                 # librerías + cliente de Prisma (postinstall)
cp .env.example .env        # ya apunta a Docker (localhost:5433)
npm run db:setup            # levanta PostgreSQL, migra y siembra
npm run dev                 # http://localhost:3000  → admin / cambiar-esta-clave
```

`docker-compose.yml`: un servicio `db` (PostgreSQL 17), usuario `motor_irm` / `motor_irm_dev`, bases `motor_irm` y `motor_irm_test`,
zona `America/Managua`, datos en el volumen `motor-irm-pgdata` (sobreviven a apagar el contenedor). Puerto **5433** para no chocar con un PostgreSQL instalado.

### Sin Docker (Postgres.app o PostgreSQL instalado)
1. Crear el usuario y las bases `motor_irm` y `motor_irm_test`.
2. En `.env`, `DATABASE_URL` y `TEST_DATABASE_URL` apuntando a `localhost:5432`.
3. `npm run db:migrate && npm run db:seed && npm run dev`.

El lanzador y `db:dump-schema` usan Docker **solo** si `DATABASE_URL` dice `localhost:5433`.
Los scripts `db:up`, `db:down`, `db:psql`, `db:logs` y `db:reset` son solo para Docker.

### Datos de demostración
- `SEED_DEMO=true` en el seed: productos, clientes, mecánicos y el usuario `encargado` / `encargado123`.
- `npm run db:demo-completo`: **borra** la base de desarrollo y carga un mes de trabajo ficticio (ventas, taller, compras, viajes, cajas con arqueo).
  Para mostrar el sistema; en el negocio la base empieza vacía.
- `npm run db:demo-extra`, `db:demo-semanas`, `db:demo-cash`: tandas sueltas.

## App de escritorio en la Mac

```bash
npm run app:install   # una vez: guarda el PATH, migra, compila (.next-prod) y crea el ícono «Motor IRM» en el Escritorio
```

Doble clic en **Motor IRM** → `scripts/desktop/motor-irm.sh`:
1. Si ya corre, solo abre la ventana.
2. Si no: (Docker si hace falta) → `prisma migrate deploy` (nunca borra datos) → recompila si el código cambió → `next start -p 3100` → abre la ventana.

La ventana se abre, en este orden, con: la app instalada con Safari (*Archivo → Agregar al Dock*, la recomendada: sin botón de «Desinstalar»),
la app instalada de Brave/Chrome/Edge, Chrome/Edge/Brave en modo `--app`, o el navegador por defecto.

| Comando | Qué hace |
| --- | --- |
| `npm run app:start` | Lo mismo que el doble clic |
| `npm run app:stop` | Detiene el servidor (la base sigue encendida) |
| `npm run app:build` | Recompila a mano |

Registro: `~/Library/Logs/MotorIRM/servidor.log`. Si cambió `schema.prisma` (otra rama, `git pull`): `npm run db:migrate && npx prisma generate`;
sin eso aparecen errores como *Unknown field* o *relation … does not exist*.

## PC Windows del negocio (sin Docker)

Guía paso a paso para quien instala: [`scripts/windows/LEEME.md`](../scripts/windows/LEEME.md). Resumen:

1. Instalar **Node.js 22 LTS** y **PostgreSQL 17** (anotar la clave de `postgres`).
2. Copiar el proyecto a `C:\MotorIRM` (sin `node_modules`, `.next`, `.next-prod` ni `.env`).
3. Doble clic en `scripts\windows\INSTALAR.cmd` (pide administrador). Crea usuario y base `motor_irm` con clave al azar, el `.env`, instala librerías,
   migra, siembra, compila, programa las tareas y crea el ícono. Se puede volver a correr: no borra datos.

Lo que queda instalado:

| Pieza | Qué hace |
| --- | --- |
| Servicio `postgresql-x64-17` | La base; arranca con Windows |
| Tarea **Motor IRM - Servidor** | Arranca el sistema al encender la PC (sin que nadie entre a Windows); si se cae, reintenta (10 veces, cada minuto). Solo `127.0.0.1:3100` |
| Tarea **Motor IRM - Respaldo diario** | `pg_dump` diario a las **6:40 p. m.** (o al encender si estaba apagada) |
| Ícono **Motor IRM** | Edge en modo `--app`, con perfil propio, maximizado |
| `respaldos\` | Los últimos **60** respaldos `.dump`; copia extra en `RESPALDO_COPIA` |
| `logs\` | `servidor.log`, `respaldos.log` |

Mantenimiento: `RESPALDAR.cmd` (respaldo ahora), `ACTUALIZAR.cmd` (respalda → detiene → `git pull` → librerías → migraciones → compila → arranca),
`RESTAURAR.cmd` (vuelve a un respaldo; antes respalda el estado actual; pide escribir RESTAURAR), `DETENER.cmd`.

> En Windows `npm run app:build` no sirve (usa la sintaxis `VAR=valor` de bash); los scripts de Windows compilan por su cuenta.
> Los `.ps1` y `.cmd` se guardan con fin de línea CRLF (`.gitattributes`) para que PowerShell 5.1 lea bien las tildes.

## Actualizar una instalación

1. Respaldar (`RESPALDAR.cmd` o `pg_dump`).
2. Traer la versión nueva (`git pull` de la rama que se entrega).
3. `prisma migrate deploy` (aplica solo las pendientes; nunca `migrate reset` ni `db push` en el negocio).
4. Compilar y arrancar. En Windows, `ACTUALIZAR.cmd` hace todo eso.

## Respaldos

- Formato: `pg_dump` personalizado (`.dump`), se restaura con `pg_restore` (`RESTAURAR.cmd`).
- El logo está **dentro** de la base (DEC-071): entra en el respaldo.
- Un respaldo que nunca se probó no es un respaldo: restaurarlo una vez en otra base para comprobarlo.
