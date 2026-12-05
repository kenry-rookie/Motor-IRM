# S5 - Relational Model and Normalization

> **Estado:** ✅ Cerrada (07-nov) · **Etapa:** S5 · **Inicio:** 2026-10-28 · **Fin:** 2026-11-07


## Objetivo de la etapa

Traducir el MER/EER a **tablas en 3FN** con sus llaves y restricciones. El modelo relacional es el más fiel a la base de datos: de él sale directamente el **DDL** que escribe el equipo, en **PostgreSQL**: el mismo para la entrega en clase y para el programa.

## Acuerdos y cambios

> [!IMPORTANT]
> **28-oct — S5 se adelanta por la entrega en clase**
> - La base de datos se entrega el **29-oct** en **PostgreSQL**: el docente confirmó el 28-oct que no hace falta SQL Server: PostgreSQL sirve, porque solo pide poder hacer las consultas. Para llegar, S5 se trabaja **antes de cerrar S4** → [DEC-010](../decisions/DEC-010%20-%20Advance%20to%20S5%20Before%20Closing%20S4.md).
> - **S4 y S5 se cierran como equipo después de la entrega.** Los cambios que salgan de esa revisión (escenarios, decisiones 3 y 6, revisión crítica) **se asumen**: se corrige el esquema, se registra en el LogBook y se ajusta el DDL (regla 6 del Restart Plan).
> - Para la entrega se usan como definitivas las decisiones provisionales del MER: 3 (arco exclusivo), 6 (saldos iniciales), *Aplicación de pago* y *Cargo externo*.
> - El DDL de entrega lo escriben **dos integrantes**, con el reparto de la §9 del esquema; quien use Windows instala PostgreSQL nativo.
> - **29-oct — Convención de nombres (decisión de Kenry):** la PK de cada tabla se llama `id_<tabla>` y cada FK se llama igual que la PK a la que apunta (`id_<rol>` si hay rol). Aplicada en el DDL y en las consultas; los diagramas y el diccionario del esquema se actualizan al cerrar S5.
> - No hace falta presentar el servidor web del sistema: basta con mostrar que corre en local (docente, 28-oct).

> [!IMPORTANT]
> **07-nov — Cierre de S5 (decisiones de Kenry sobre la revisión crítica del 06-nov)**
> | # | Decisión | Resultado |
> | --- | --- | --- |
> | D1 | Casos 1 a 3 de normalización | ✅ FK compuestas, sin incluir la cantidad → [DEC-029](../decisions/DEC-029%20-%20Controlled%20Redundancy%20with%20Composite%20Foreign%20Keys.md) |
> | D2 | Caso 4 (semana fija) | ✅ **No** se exige lunes: el periodo de pago es el que el mecánico trabajó ([SRC-08](../sources/SRC-08%20-%20Team%20Observations%20Nov%2007.md)) → `period_start`/`period_end`, lo pendiente pasa al siguiente pago y el adelanto se compara con lo ganado (aviso, Q21) → [DEC-030](../decisions/DEC-030%20-%20Mechanic%20Pay%20Period.md) |
> | D3 | Caso 5 (`refund_amount`) | ✅ Se conserva (DEC-029) |
> | D4 | `purchase.discount` | ✅ Agregado → [DEC-031](../decisions/DEC-031%20-%20Purchase%20Invoice%20Discount.md) |
> | D5 · D7 · D8 | `clock_timestamp()` · vencimiento obligatorio en compras al crédito · C-15 | ✅ → [DEC-032](../decisions/DEC-032%20-%20Integrity%20Fixes%20From%20S5%20Review.md) |
> | D6 | Zona horaria en el programa | 🟡 **En conversación.** Mientras tanto, la base fija `America/Managua` (no cambia ninguna columna). |
> | D9 | Quién manda en el esquema | ✅ El DDL → [DEC-034](../decisions/DEC-034%20-%20DDL%20as%20Single%20Source%20of%20Truth.md) |
> | D10 | Inicio de sesión | ✅ `staff.username` + `password_hash` → [DEC-035](../decisions/DEC-035%20-%20Staff%20Login%20Credentials.md) |
> | D11 | Índices de FK y coherencia de subclases | ⏭️ Para el 10-dic (DEC-032) |
> | D12 | Cómo se escribe y prueba el DDL v2 | En un solo archivo, por el tiempo (decisión de Kenry). 61 pruebas y 22 consultas, todas correctas. |
> - **Cambio de tecnología:** ya no se usa Django → **TypeScript + Node.js + PostgreSQL**, en local, con API y con ícono de escritorio → [DEC-033](../decisions/DEC-033%20-%20Technology%20Stack%20Change%20to%20TypeScript%20and%20Node.md) (reemplaza a DEC-006).
> - **`03_seed_demo.sql` se perdió:** se rehace con la factura (Kenry la pasa después).
> -.

## Insumos

- [MER/EER v1](S4%20-%20ER%20and%20EER%20Model.md) (borrador) y [decisiones de S4](S4%20-%20Entity-Relationship%20Model%20and%20EER.md)
- [Business Rules](../business-rules.md) · Traceability
- [DEC-006](../decisions/DEC-006%20-%20Technology%20Stack.md) (PostgreSQL para la entrega y para el programa)

## Qué hacer

1. Transformar el MER/EER a tablas con reglas explícitas (entidades, débiles, especializaciones, relaciones 1:1, 1:N y M:N) → decisiones T-01 a T-12.
2. Columnas con dominio, nulos, PK, FK, UQ y CK.
3. **Normalización:** escribir las dependencias funcionales de cada tabla y comprobar 1FN, 2FN y 3FN.
4. Cada BR de **restricción** → dónde se cumple (CK en la base o "va en la aplicación").
5. Cada BR de **derivación** → vista.
6. Orden de creación y reparto del DDL.

## Entrega del 29-oct

- [x] Convenciones de nombres acordadas entre los dos que escriben (§2 del esquema). ✅ 2026-11-05
- [x] DDL en PostgreSQL escrito por el equipo, en dos archivos, con el reparto de la §9 del esquema. ✅ 2026-11-05
- [x] Ejecutado sin errores en PostgreSQL, en el orden de la §9. ✅ 2026-11-05
- [x] Prueba mínima: insertar una fila válida por tabla e intentar romper al menos un `CHECK` y una FK. ✅ 2026-11-05
- [x] Script en el repositorio (`db/postgres/`) y captura del esquema en Assets. ✅ 2026-11-05

## Resultado

- [Esquema relacional v1](S5%20-%20Relational%20Schema.md) (versión de entrega, 28-oct): decisiones de transformación, convenciones, dominios con su tipo en PostgreSQL, diagramas Mermaid, diccionario por área, restricciones entre tablas, vistas, normalización, orden de creación y pistas para el DDL.
- [DDL PostgreSQL](S5%20-%20DDL%20PostgreSQL.md) **v2 (07-nov)**: copia documentada de `db/postgres/01_schema.sql`, con 61 pruebas.
- [Normalización](S5%20-%20Normalization.md): DF de las 36 tablas; los cinco casos resueltos (07-nov).
- [Consultas del negocio](S5%20-%20Business%20Queries.md): método, patrones y **22** consultas probadas sobre el DDL v2.
- **Decisiones de transformación (05-nov):** [DEC-016](../decisions/DEC-016%20-%20Surrogate%20Primary%20Keys.md) · [DEC-017](../decisions/DEC-017%20-%20Billable%20Document%20Table%20Mapping.md) · [DEC-018](../decisions/DEC-018%20-%20Staff%20Table%20Mapping.md) · [DEC-019](../decisions/DEC-019%20-%20Inventory%20Movement%20Origin%20Mapping.md) · [DEC-020](../decisions/DEC-020%20-%20Derived%20Attributes%20as%20Views.md) · [DEC-021](../decisions/DEC-021%20-%20Movement%20Reason%20Includes%20Direction.md) · [DEC-022](../decisions/DEC-022%20-%20Price%20History%20Without%20Old%20Price.md) · [DEC-023](../decisions/DEC-023%20-%20Sale%20Cancellation%20Out%20of%20Scope.md) · [DEC-024](../decisions/DEC-024%20-%20Exit%20Cost%20as%20Last%20Cost.md) · [DEC-025](../decisions/DEC-025%20-%20Currency%20Handling.md) · [DEC-026](../decisions/DEC-026%20-%20Value%20Lists%20as%20Check%20Constraints.md) · [DEC-027](../decisions/DEC-027%20-%20No%20Cascade%20Delete.md) · [DEC-028](../decisions/DEC-028%20-%20Naming%20Convention%20for%20Keys.md).
- **Decisiones del cierre (07-nov):** [DEC-029](../decisions/DEC-029%20-%20Controlled%20Redundancy%20with%20Composite%20Foreign%20Keys.md) · [DEC-030](../decisions/DEC-030%20-%20Mechanic%20Pay%20Period.md) · [DEC-031](../decisions/DEC-031%20-%20Purchase%20Invoice%20Discount.md) · [DEC-032](../decisions/DEC-032%20-%20Integrity%20Fixes%20From%20S5%20Review.md) · [DEC-033](../decisions/DEC-033%20-%20Technology%20Stack%20Change%20to%20TypeScript%20and%20Node.md) · [DEC-034](../decisions/DEC-034%20-%20DDL%20as%20Single%20Source%20of%20Truth.md) · [DEC-035](../decisions/DEC-035%20-%20Staff%20Login%20Credentials.md) · fuente [SRC-08](../sources/SRC-08%20-%20Team%20Observations%20Nov%2007.md).

## Criterio de cierre (después del 29-oct)

- [x] Cada tabla tiene sus dependencias funcionales escritas y está en 3FN (o la desnormalización tiene su DEC). ✅ 2026-11-07
- [x] Cada BR de restricción tiene dónde se cumple (base de datos o aplicación). ✅ 2026-11-06
- [x] Traceability completa hasta tablas (columna relacional). ✅ 2026-11-06
- [x] Decisiones de transformación T-01 a T-12 registradas como DEC (DEC-016 a DEC-028). ✅ 2026-11-06
- [x] Revisión crítica respondida y cambios de S4 aplicados al esquema y al DDL. ✅ 2026-11-07

➡️ Siguiente etapa: [S6 - Object-Oriented Model and Requirements](S6%20-%20Object-Oriented%20Model%20and%20Requirements.md) · después [S7 - Verification](S7%20-%20Verification.md)
