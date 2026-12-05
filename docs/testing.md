# Pruebas

> 78 pruebas de integración en 5 archivos + 1 prueba en SQL puro. Corren contra un **PostgreSQL real**,
> porque buena parte de las reglas vive en la base (CHECK, FK compuestas, triggers, vistas) y no se puede simular.

## Cómo correrlas

```bash
npm test            # una vez
npm run test:watch  # se repiten al guardar
npm run check       # lint + typecheck (tsc --noEmit)
```

Requisitos: PostgreSQL encendido (Docker `npm run db:up`, o el instalado) y `TEST_DATABASE_URL` en `.env`.

## Qué pasa al correrlas

1. `tests/test-env.ts` cambia `DATABASE_URL` por `TEST_DATABASE_URL` y **se niega a seguir** si el nombre de la base no termina en `_test`.
   Nunca tocan la base de desarrollo ni la del negocio.
2. `tests/global-setup.ts` (una vez por corrida): `prisma migrate reset` en la base de pruebas (la **vacía**), aplica todas las migraciones y
   corre el seed con demo (`admin` / `admin-pruebas`, `encargado` / `encargado123`).
3. Cada prueba entra como un usuario real con `callerAs("admin")` o `callerAs("encargado")` (`tests/helpers.ts`): pasa por el mismo código de
   sesión y permisos que la app, y llama los routers con `createCaller` (sin HTTP).
4. Los archivos corren **uno tras otro** (`fileParallelism: false`): comparten la base.

La base de pruebas `motor_irm_test` la crea `docker/postgres/init/01-create-test-db.sql` la primera vez que arranca el contenedor.
Sin Docker hay que crearla a mano (`CREATE DATABASE motor_irm_test;`).

## Qué cubre cada archivo

| Archivo | Pruebas | Cubre |
| --- | :-: | --- |
| `flows.test.ts` | 36 | Contraseñas, seguridad, venta de contado, sin existencias, descuentos con autorización, crédito/abonos/devoluciones, taller completo (recibir → falla → cerrar → comisión → pago), cancelar sin cargo, compras, búsqueda tolerante a errores, recepción en un paso (DEC-044), responsable (DEC-041), vistas de saldos (DEC-042), trabajos del catálogo (DEC-048), teléfonos (DEC-047), filtros (DEC-049), permisos con contraseña (DEC-050), reportes, orden terminada (DEC-051), precio rebajado (DEC-052), recibo de abono (DEC-053), registro de facturas (DEC-054), anulación (DEC-055), arqueo (9c) |
| `money.test.ts` | 10 | Devolución con reembolso (DEC-057), motivos del arqueo y origen del pago a proveedor (DEC-058), viaje de compras (DEC-059), retiros con bitácora (DEC-060), catálogos: eliminar y unir (DEC-061) |
| `review.test.ts` | 10 | Moto en el taller (DEC-063), quitar moto (DEC-064), abonos (DEC-065), compras al crédito por estado, Resumen (ventas, ganancias, deudas), avisos y buscador general |
| `pruebas-9h.test.ts` | 8 | Vuelto en córdobas (DEC-066), aporte cuando no alcanza la gaveta (DEC-067), anular compras (DEC-068), forma de pago del mecánico y comisión mínima (DEC-069) |
| `ajustes-9i.test.ts` | 14 | Ajustes solo para dueños y con contraseña, valores por defecto, poco stock, tipo de cambio sugerido, datos del negocio, comisión mínima (DEC-070), logo (DEC-071), impresión (DEC-072) |
| `sql/9f_money_movement.sql` | — | Prueba en SQL de la migración 9f. Corre en una transacción y termina en `ROLLBACK`: `psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f tests/sql/9f_money_movement.sql` |

## Lo que **no** cubren

- Las pantallas (no hay pruebas de React ni de navegador). Se prueban a mano.
- Los scripts de instalación de Mac y Windows.
- El build de producción: correr `npm run build` (o `npm run app:build`) antes de entregar.
- Bajo Next.js el SQL crudo se comporta distinto que en Vitest (DEC-046): un error así solo aparece usando la app.

## Antes de entregar una versión

```bash
npm run check          # sin errores de lint ni de tipos
npm test               # 78 en verde
npm run build          # compila
npm run db:dump-schema # db/01_schema.sql al día
```
Y una vuelta a mano por el día típico: abrir caja → vender (córdobas y dólares) → recibir y cobrar una moto → abono → compra → retiro → cerrar caja.
