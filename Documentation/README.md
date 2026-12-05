# Motor IRM — Análisis y diseño

Esta carpeta guarda **cómo se llegó al sistema**: lo que contaron los dueños y el mecánico, las reglas del negocio,
los modelos (conceptual, entidad-relación, relacional y orientado a objetos) y cada decisión tomada con sus alternativas.

> [!NOTE]
> **¿Qué hace el sistema hoy?** Eso está en [`docs/`](../docs/) (raíz del repositorio), escrito a partir del código.
> Esta carpeta explica el **porqué**. Si algo de aquí no coincide con el código, manda el código: las decisiones
> reemplazadas están marcadas con ⛔ y dicen qué las reemplazó.

## Cómo leerla

1. **El negocio:** [Enhanced and Corroborated Domain Statement](domain/Enhanced%20and%20Corroborated%20Domain%20Statement.md), el enunciado corroborado con los dueños.
2. **Las reglas vigentes:** [business-rules.md](business-rules.md), lo que el sistema hace cumplir hoy.
3. **Las palabras:** [glossary.md](glossary.md).
4. **El porqué de cada cosa:** las [decisiones](#decisiones) (`DEC-xxx`).
5. **De dónde salió:** las [fuentes](#fuentes) (`SRC-xx`) y las [preguntas](questions.md) (`Q-xxx`).
6. **Cómo se trabajó:** las [etapas](#etapas) S0–S7 y el [historial](#historial).

## Contenido

```
Documentation/
  README.md             este índice
  business-rules.md     reglas del negocio vigentes (BR-…)
  glossary.md           glosario y prefijos de documentos
  questions.md          preguntas a los dueños y al mecánico (Q-xxx)
  domain/               enunciado del dominio (intento 1 y versión corroborada)
  sources/              fuentes: entrevistas, respuestas y observaciones (SRC-xx)
  stages/               etapas del proyecto S0–S7
  decisions/            decisiones (DEC-001 … DEC-073)
  diagrams/             diagramas (imágenes)
  history/              registros históricos: bitácora y tareas de programación
```

## Cronología

| Fechas (2026) | Etapa | Qué pasó |
| --- | --- | --- |
| 17 – 19 oct | S0 | Reinicio del proyecto (ciclo 2), roles, repositorio |
| 20 – 23 oct | S1 – S2 | Enunciado segmentado, guías y entrevistas a dueños y mecánico, enunciado corroborado |
| 22 oct – 1 nov | S3 – S4 | Modelo conceptual y modelo entidad-relación extendido |
| 28 oct – 7 nov | S5 | Modelo relacional, normalización, DDL en PostgreSQL, consultas del negocio |
| 7 nov | S6 | Modelo de clases y servicios; cambio a TypeScript + Node.js (DEC-033) |
| 8 – 11 nov | S8 | Programación: T3 Stack + Prisma, migraciones como fuente del esquema (DEC-040), fase 1 de limpieza (DEC-041 a DEC-056) |
| 23 nov | S8 | Revisión del sistema completo ([SRC-10](sources/SRC-10%20-%20Kenry%20Review%20Nov%2023.md)) → DEC-057 a DEC-065 |
| 2 dic | S8 | Pruebas con casos reales ([SRC-11](sources/SRC-11%20-%20Kenry%20Tests%20Dec%2002.md)) → DEC-066 a DEC-069 |
| 5 dic | S8 | Ajustes del negocio → DEC-070 a DEC-073 |
| 10 dic | — | Entrega en la PC del negocio |

## Etapas

| Nota | Estado |
| --- | --- |
| [S0 - Start Of Cycle 2](stages/S0%20-%20Start%20Of%20Cycle%202.md) | ✅ Completada |
| [S1 - Discovery and Interview Preparation](stages/S1%20-%20Discovery%20and%20Interview%20Preparation.md) | ✅ Cerrada |
| [S1 - Mechanic Interview Guide](stages/S1%20-%20Mechanic%20Interview%20Guide.md) | ✅ Listo para enviar |
| [S1 - Owners Interview Guide](stages/S1%20-%20Owners%20Interview%20Guide.md) | ✅ Listo para enviar |
| [S1 - Segmented Domain Statement](stages/S1%20-%20Segmented%20Domain%20Statement.md) | ✅ Completada |
| [S2 - Interviews and Elaboration of the Statement](stages/S2%20-%20Interviews%20and%20Elaboration%20of%20the%20Statement.md) | ✅ Cerrada |
| [S3 - Conceptual Model](stages/S3%20-%20Conceptual%20Model.md) | ✅ Versión 2.1 — cierre de S3 |
| [S3 - Develop a Conceptual Model](stages/S3%20-%20Develop%20a%20Conceptual%20Model.md) | ✅ Cerrada |
| [S4 - ER and EER Model](stages/S4%20-%20ER%20and%20EER%20Model.md) | 🟡 Borrador v1 (la versión cerrada es S4 - Entity-Relationship Model and EER) |
| [S4 - Entity-Relationship Model and EER](stages/S4%20-%20Entity-Relationship%20Model%20and%20EER.md) | ✅ Cerrada (01-nov) |
| [S5 - Business Queries](stages/S5%20-%20Business%20Queries.md) | 🟡 Lista para la clase — actualizada al DDL v2 (07-nov) |
| [S5 - DDL PostgreSQL](stages/S5%20-%20DDL%20PostgreSQL.md) | ✅ Versión 2 completa y probada (07-nov) |
| [S5 - Normalization](stages/S5%20-%20Normalization.md) | ✅ Cerrada (07-nov) — los cinco casos resueltos (DEC-029, DEC-030) |
| [S5 - Relational Model and Normalization](stages/S5%20-%20Relational%20Model%20and%20Normalization.md) | ✅ Cerrada (07-nov) |
| [S5 - Relational Schema](stages/S5%20-%20Relational%20Schema.md) | ✅ Versión 2 (cierre de S5, 07-nov) |
| [S6 - Domain Class Model](stages/S6%20-%20Domain%20Class%20Model.md) | ✅ Completo (07-nov) |
| [S6 - Domain Model and Services](stages/S6%20-%20Domain%20Model%20and%20Services.md) | ✅ Completo (07-nov) |
| [S6 - Object-Oriented Model and Requirements](stages/S6%20-%20Object-Oriented%20Model%20and%20Requirements.md) | ✅ Cerrada completa (07-nov) |
| [S7 - Verification](stages/S7%20-%20Verification.md) | ⚪ No se cerró como etapa |

S8 (arquitectura y construcción) no tiene nota propia: su resultado es el código y [`docs/`](../docs/).

## Fuentes

| ID | Fuente | Fecha |
| --- | --- | --- |
| [SRC-01](sources/SRC-01%20-%20First%20Conversation.md) | First Conversation | 2026-08 |
| [SRC-02](sources/SRC-02%20-%20Second%20Interview%20Owners.md) | Second Interview Owners | 2026-10-23 |
| [SRC-03](sources/SRC-03%20-%20Mechanic%20Interview.md) | Mechanic Interview | 2026-10-23 |
| [SRC-04](sources/SRC-04%20-%20Follow-up%20Answers%20Owners.md) | Follow-up Answers Owners | 2026-10-23 |
| [SRC-05](sources/SRC-05%20-%20Owners%20Answers%20Oct%2026.md) | Owners Answers Oct 26 | 2026-10-26 |
| [SRC-06](sources/SRC-06%20-%20Team%20Observations%20Oct%2027.md) | Team Observations Oct 27 | 2026-10-27 |
| [SRC-07](sources/SRC-07%20-%20Owners%20Answers%20Nov%2006.md) | Owners Answers Nov 06 | 2026-11-06 |
| [SRC-08](sources/SRC-08%20-%20Team%20Observations%20Nov%2007.md) | Team Observations Nov 07 | 2026-11-07 |
| [SRC-09](sources/SRC-09%20-%20Owners%20Answers%20Nov%2010.md) | Owners Answers Nov 10 | 2026-11-10 |
| [SRC-10](sources/SRC-10%20-%20Kenry%20Review%20Nov%2023.md) | Kenry Review Nov 23 | 2026-11-23 |
| [SRC-11](sources/SRC-11%20-%20Kenry%20Tests%20Dec%2002.md) | Kenry Tests Dec 02 | 2026-12-02 |

## Decisiones

⛔ = reemplazada o no implementada así; la nota dice qué la reemplazó.

| ID | Decisión | Etapa | Fecha | Estado |
| --- | --- | --- | --- | --- |
| [DEC-001](decisions/DEC-001%20-%20Sharing%20information.md) | Sharing information | S0 | 2026-10-19 | Tomada |
| [DEC-002](decisions/DEC-002%20-%20Reuse%20Statement%20From%20Previous%20Domain.md) | Reuse Statement From Previous Domain | S0 | 2026-10-20 | Tomada |
| [DEC-003](decisions/DEC-003%20-%20Internal%20Work%20on%20Own%20Motorcycle.md) | Internal Work on Own Motorcycle | S3 | 2026-10-23 | Tomada |
| [DEC-004](decisions/DEC-004%20-%20No%20Product%20Compatibility%20Record.md) | No Product Compatibility Record | S3 | 2026-10-23 | Tomada |
| [DEC-005](decisions/DEC-005%20-%20Managua%20Trip%20Expenses%20as%20Cash%20Withdrawal.md) | Managua Trip Expenses as Cash Withdrawal | S3 | 2026-10-23 | ⛔ Reemplazada por DEC-059 |
| [DEC-006](decisions/DEC-006%20-%20Technology%20Stack.md) | Technology Stack | S4 | 2026-10-28 | ⛔ Reemplazada por DEC-033 (07-nov) |
| [DEC-007](decisions/DEC-007%20-%20Inventory%20Movement%20and%20Cash%20Withdrawal.md) | Inventory Movement and Cash Withdrawal | S3 | 2026-10-27 | Tomada — ampliada por DEC-058, DEC-059 y DEC-060 |
| [DEC-008](decisions/DEC-008%20-%20Separate%20Brand%20Catalogs%20and%20Product%20Tier.md) | Separate Brand Catalogs and Product Tier | S3 | 2026-10-27 | Tomada |
| [DEC-009](decisions/DEC-009%20-%20Credit%20per%20Operation.md) | Credit per Operation | S3 | 2026-10-27 | Cerrada |
| [DEC-010](decisions/DEC-010%20-%20Advance%20to%20S5%20Before%20Closing%20S4.md) | Advance to S5 Before Closing S4 | S5 | 2026-10-28 | Tomada |
| [DEC-011](decisions/DEC-011%20-%20Billable%20Document%20Superclass.md) | Billable Document Superclass | S4 | 2026-10-28 | ⛔ No se implementó así — ver DEC-037 |
| [DEC-012](decisions/DEC-012%20-%20Staff%20Disjoint%20Specialization.md) | Staff Disjoint Specialization | S4 | 2026-10-28 | ⛔ Reemplazada por DEC-041 |
| [DEC-013](decisions/DEC-013%20-%20Status%20Change%20Weak%20Entity.md) | Status Change Weak Entity | S4 | 2026-10-28 | Tomada |
| [DEC-014](decisions/DEC-014%20-%20Exclusive%20Arc%20for%20Inventory%20Movement%20Origin.md) | Exclusive Arc for Inventory Movement Origin | S4 | 2026-10-28 | Tomada |
| [DEC-015](decisions/DEC-015%20-%20Opening%20Balances.md) | Opening Balances | S4 | 2026-10-28 | Tomada |
| [DEC-016](decisions/DEC-016%20-%20Surrogate%20Primary%20Keys.md) | Surrogate Primary Keys | S5 | 2026-10-28 | Tomada |
| [DEC-017](decisions/DEC-017%20-%20Billable%20Document%20Table%20Mapping.md) | Billable Document Table Mapping | S5 | 2026-10-28 | ⛔ No se implementó así — ver DEC-037 |
| [DEC-018](decisions/DEC-018%20-%20Staff%20Table%20Mapping.md) | Staff Table Mapping | S5 | 2026-10-28 | ⛔ Reemplazada por DEC-041 |
| [DEC-019](decisions/DEC-019%20-%20Inventory%20Movement%20Origin%20Mapping.md) | Inventory Movement Origin Mapping | S5 | 2026-10-28 | Tomada |
| [DEC-020](decisions/DEC-020%20-%20Derived%20Attributes%20as%20Views.md) | Derived Attributes as Views | S5 | 2026-10-28 | Tomada |
| [DEC-021](decisions/DEC-021%20-%20Movement%20Reason%20Includes%20Direction.md) | Movement Reason Includes Direction | S5 | 2026-10-28 | Tomada |
| [DEC-022](decisions/DEC-022%20-%20Price%20History%20Without%20Old%20Price.md) | Price History Without Old Price | S5 | 2026-10-28 | Tomada |
| [DEC-023](decisions/DEC-023%20-%20Sale%20Cancellation%20Out%20of%20Scope.md) | Sale Cancellation Out of Scope | S5 | 2026-10-28 | ⛔ Reemplazada por DEC-055 |
| [DEC-024](decisions/DEC-024%20-%20Exit%20Cost%20as%20Last%20Cost.md) | Exit Cost as Last Cost | S5 | 2026-10-28 | Tomada |
| [DEC-025](decisions/DEC-025%20-%20Currency%20Handling.md) | Currency Handling | S5 | 2026-10-28 | Tomada |
| [DEC-026](decisions/DEC-026%20-%20Value%20Lists%20as%20Check%20Constraints.md) | Value Lists as Check Constraints | S5 | 2026-10-28 | Tomada |
| [DEC-027](decisions/DEC-027%20-%20No%20Cascade%20Delete.md) | No Cascade Delete | S5 | 2026-10-28 | Tomada |
| [DEC-028](decisions/DEC-028%20-%20Naming%20Convention%20for%20Keys.md) | Naming Convention for Keys | S5 | 2026-10-29 | ⛔ Reemplazada en el código |
| [DEC-029](decisions/DEC-029%20-%20Controlled%20Redundancy%20with%20Composite%20Foreign%20Keys.md) | Controlled Redundancy with Composite Foreign Keys | S5 | 2026-11-07 | Tomada |
| [DEC-030](decisions/DEC-030%20-%20Mechanic%20Pay%20Period.md) | Mechanic Pay Period | S5 | 2026-11-07 | Tomada (pendiente de confirmar con los dueños: Q-084 y Q-085) |
| [DEC-031](decisions/DEC-031%20-%20Purchase%20Invoice%20Discount.md) | Purchase Invoice Discount | S5 | 2026-11-07 | Tomada (Q-081 sigue abierta para los detalles) |
| [DEC-032](decisions/DEC-032%20-%20Integrity%20Fixes%20From%20S5%20Review.md) | Integrity Fixes From S5 Review | S5 | 2026-11-07 | Tomada |
| [DEC-033](decisions/DEC-033%20-%20Technology%20Stack%20Change%20to%20TypeScript%20and%20Node.md) | Technology Stack Change to TypeScript and Node | S5 | 2026-11-07 | Tomada (detalles por definir en S8) |
| [DEC-034](decisions/DEC-034%20-%20DDL%20as%20Single%20Source%20of%20Truth.md) | DDL as Single Source of Truth | S5 | 2026-11-07 | ⛔ Reemplazada por DEC-040 |
| [DEC-035](decisions/DEC-035%20-%20Staff%20Login%20Credentials.md) | Staff Login Credentials | S5 | 2026-11-07 | ⛔ Reemplazada por DEC-045 |
| [DEC-036](decisions/DEC-036%20-%20Lightweight%20S6%20Before%20Programming.md) | Lightweight S6 Before Programming | S6 | 2026-11-07 | Tomada — superada en parte el 07-nov (el modelo de clases completo ya se hizo) |
| [DEC-037](decisions/DEC-037%20-%20Service%20Order%20Own%20Id.md) | Service Order Own Id | S8 | 2026-11-08 | Tomada |
| [DEC-038](decisions/DEC-038%20-%20Timestamps%20With%20Time%20Zone.md) | Timestamps With Time Zone | S8 | 2026-11-08 | Tomada |
| [DEC-039](decisions/DEC-039%20-%20Stock%20Maintained%20by%20Trigger.md) | Stock Maintained by Trigger | S8 | 2026-11-08 | Tomada |
| [DEC-040](decisions/DEC-040%20-%20Prisma%20Migrations%20as%20Single%20Source%20of%20Truth.md) | Prisma Migrations as Single Source of Truth | S8 | 2026-11-10 | Tomada |
| [DEC-041](decisions/DEC-041%20-%20Order%20Responsible%20Mechanic%20or%20Owner.md) | Order Responsible Mechanic or Owner | S8 | 2026-11-10 | Tomada |
| [DEC-042](decisions/DEC-042%20-%20Balances%20and%20Commissions%20as%20SQL%20Views.md) | Balances and Commissions as SQL Views | S8 | 2026-11-10 | Tomada |
| [DEC-043](decisions/DEC-043%20-%20One%20Search%2C%20One%20Report%2C%20One%20Set%20of%20Pickers.md) | One Search, One Report, One Set of Pickers | S8 | 2026-11-10 | Tomada |
| [DEC-044](decisions/DEC-044%20-%20Motorcycle%20Brands%20and%20Models%20Only%20From%20Catalog.md) | Motorcycle Brands and Models Only From Catalog | S8 | 2026-11-10 | Tomada |
| [DEC-045](decisions/DEC-045%20-%20Login%20Only%20in%20App%20User.md) | Login Only in App User | S8 | 2026-11-10 | Tomada |
| [DEC-046](decisions/DEC-046%20-%20Raw%20SQL%20Without%20Nested%20Fragments.md) | Raw SQL Without Nested Fragments | S8 | 2026-11-10 | Tomada |
| [DEC-047](decisions/DEC-047%20-%20Phone%20Number%20Format.md) | Phone Number Format | S8 | 2026-11-10 | Tomada |
| [DEC-048](decisions/DEC-048%20-%20Workshop%20Jobs%20From%20Catalog.md) | Workshop Jobs From Catalog | S8 | 2026-11-10 | Tomada |
| [DEC-049](decisions/DEC-049%20-%20Filters%20in%20the%20Database.md) | Filters in the Database | S8 | 2026-11-10 | Tomada |
| [DEC-050](decisions/DEC-050%20-%20Password%20to%20Change%20Permissions.md) | Password to Change Permissions | S8 | 2026-11-10 | Tomada |
| [DEC-051](decisions/DEC-051%20-%20Finished%20Orders%20Cannot%20Be%20Cancelled.md) | Finished Orders Cannot Be Cancelled | S8 | 2026-11-10 | Tomada |
| [DEC-052](decisions/DEC-052%20-%20Lowered%20Price%20Instead%20of%20Manual%20Discount.md) | Lowered Price Instead of Manual Discount | S8 | 2026-11-10 | Tomada |
| [DEC-053](decisions/DEC-053%20-%20Printed%20Invoice%20and%20Payment%20Receipt.md) | Printed Invoice and Payment Receipt | S8 | 2026-11-10 | Tomada |
| [DEC-054](decisions/DEC-054%20-%20Invoice%20Record%2C%20Charge%20Confirmation%20and%20Admin%20Menu.md) | Invoice Record, Charge Confirmation and Admin Menu | S8 | 2026-11-10 | Tomada |
| [DEC-055](decisions/DEC-055%20-%20Invoice%20Void.md) | Invoice Void | S8 | 2026-11-10 | Tomada |
| [DEC-056](decisions/DEC-056%20-%20Mechanic%20Pay%20as%20Its%20Own%20Area.md) | Mechanic Pay as Its Own Area | S8 | 2026-11-10 | Tomada |
| [DEC-057](decisions/DEC-057%20-%20Refund%20Inside%20Customer%20Return.md) | Refund Inside Customer Return | S8 | 2026-11-23 | Tomada |
| [DEC-058](decisions/DEC-058%20-%20Money%20Movement%20View%20and%20Supplier%20Payment%20Source.md) | Money Movement View and Supplier Payment Source | S8 | 2026-11-23 | Tomada |
| [DEC-059](decisions/DEC-059%20-%20Purchase%20Trips.md) | Purchase Trips | S8 | 2026-11-23 | Tomada |
| [DEC-060](decisions/DEC-060%20-%20Cash%20Withdrawals%20Corrected%20or%20Voided.md) | Cash Withdrawals Corrected or Voided | S8 | 2026-11-23 | Tomada |
| [DEC-061](decisions/DEC-061%20-%20Catalog%20Deactivate%2C%20Delete%20and%20Merge.md) | Catalog Deactivate, Delete and Merge | S8 | 2026-11-23 | Tomada |
| [DEC-062](decisions/DEC-062%20-%20Windows%20Deployment%20Without%20Docker.md) | Windows Deployment Without Docker | S8 | 2026-11-23 | Tomada (instalación por probar en la PC del negocio) |
| [DEC-063](decisions/DEC-063%20-%20One%20Open%20Order%20per%20Motorcycle.md) | One Open Order per Motorcycle | S8 | 2026-11-23 | Tomada |
| [DEC-064](decisions/DEC-064%20-%20Release%20a%20Motorcycle%20From%20Its%20Customer.md) | Release a Motorcycle From Its Customer | S8 | 2026-11-23 | Tomada |
| [DEC-065](decisions/DEC-065%20-%20Payment%20Never%20Larger%20Than%20the%20Debt.md) | Payment Never Larger Than the Debt | S8 | 2026-11-23 | Tomada |
| [DEC-066](decisions/DEC-066%20-%20Change%20in%20Cordobas%20for%20Dollar%20Payments.md) | Change in Cordobas for Dollar Payments | S8 | 2026-12-02 | Tomada |
| [DEC-067](decisions/DEC-067%20-%20Owner%20Covers%20Drawer%20Shortfall.md) | Owner Covers Drawer Shortfall | S8 | 2026-12-02 | Tomada |
| [DEC-068](decisions/DEC-068%20-%20Purchase%20Invoice%20Void.md) | Purchase Invoice Void | S8 | 2026-12-02 | Tomada |
| [DEC-069](decisions/DEC-069%20-%20Mechanic%20Pay%20Mode%20and%20Minimum%20Commission.md) | Mechanic Pay Mode and Minimum Commission | S8 | 2026-12-02 | Tomada |
| [DEC-070](decisions/DEC-070%20-%20Business%20Settings%20Screen.md) | Business Settings Screen | S8 | 2026-12-05 | Tomada |
| [DEC-071](decisions/DEC-071%20-%20Business%20Logo%20in%20the%20Database.md) | Business Logo in the Database | S8 | 2026-12-05 | Tomada |
| [DEC-072](decisions/DEC-072%20-%20Configurable%20Printing.md) | Configurable Printing | S8 | 2026-12-05 | Tomada |
| [DEC-073](decisions/DEC-073%20-%20Users%20and%20Permissions%20Move%20to%20Settings.md) | Users and Permissions Move to Settings | S8 | 2026-12-05 | Tomada |

## Diagramas

Imágenes en [diagrams/](diagrams/): cliente–venta–producto, estados y servicio mecánico, movimiento de inventario,
persona–pago (v1 y v2), propietarios–administración y el modelo relacional completo. Los demás diagramas están dentro
de las notas en formato Mermaid (GitHub los dibuja).

> [!IMPORTANT]
> Los diagramas y el esquema de S3–S5 corresponden al **modelo de la clase** (antes de programar). El esquema real está en
> `prisma/migrations/` y se describe en `docs/database.md`.

## Historial

- [LogBook](history/LogBook.md): bitácora por sesión.
- [Development Backlog](history/Development%20Backlog.md): tareas de programación del 7 al 11 de noviembre.
- [Phase 1 Log](history/Phase%201%20Log.md): fase 1 de limpieza del código (10-nov).

## Equipo

Proyecto iniciado en la clase de Bases de Datos de Ingeniería en Computación (UNI) por **Devans**, **Gustavo** y **Kenry Lira**.
Desde la programación (noviembre de 2026) lo continúa Kenry.
