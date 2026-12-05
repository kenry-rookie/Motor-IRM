# S6 - Object-Oriented Model and Requirements

> **Estado:** ✅ Cerrada completa (07-nov) · **Etapa:** S6 · **Inicio:** 2026-11-07 · **Fin:** 2026-11-07


## Objetivo de la etapa

Pasar el modelo de datos a **clases del dominio** (las que usará el programa en TypeScript) y escribir los **requisitos** del sistema (pendientes desde S3).

> [!NOTE]
> **Diferencia con S5**
> - **S5** respondió *cómo se guardan los datos* (tablas, llaves, restricciones de una fila).
> - **S6** responde *quién hace qué con esos datos*: clases con responsabilidades.
> - Lo que una tabla no puede garantizar sola (todo lo que en Traceability dice **"va en la aplicación"**) **se lo tiene que llevar una clase**. Esa es la conexión entre las dos etapas.
> - Cada consulta de [Business Queries](S5%20-%20Business%20Queries.md) es una pregunta que el programa tendrá que responder: piensen qué clase la "sabe" responder.

## Acuerdos y cambios

- **05-nov:** la **arquitectura** (apps de Django, capas, estructura del repositorio, conexión con el DDL) se queda en **S8**, como dice el Restart Plan (decisión de Kenry).
- S6 se abre **con S5 cerrada** (regla 3). Si algo de S6 cambia una tabla → regla 6: se corrige el esquema y el DDL, y se anota en el LogBook.
- Fechas de entrega: clase (por confirmar con el docente) y negocio (10-dic).
- **07-nov:** S5 cerrada. El programa será **TypeScript + Node.js + PostgreSQL** ([DEC-033](../decisions/DEC-033%20-%20Technology%20Stack%20Change%20to%20TypeScript%20and%20Node.md)), no Django; el DDL manda sobre el esquema ([DEC-034](../decisions/DEC-034%20-%20DDL%20as%20Single%20Source%20of%20Truth.md)). Las restricciones "va en la aplicación" las llevan las clases de servicio del programa.

## Insumos

- [Esquema relacional](S5%20-%20Relational%20Schema.md) (§6: restricciones entre tablas) y [DDL](S5%20-%20DDL%20PostgreSQL.md) (los nombres exactos).
- Traceability: columna relacional llena (05-nov); aquí se llena la columna **OO**.
- [Consultas del negocio](S5%20-%20Business%20Queries.md).
- [Modelo conceptual](S3%20-%20Conceptual%20Model.md) (estados y procesos) · [diagrama de estados](../diagrams/Diagrama_estados_servicio_mecanico.png).
- [MER/EER](S4%20-%20ER%20and%20EER%20Model.md): escenarios E1 a E9 (son casi los casos de uso).
- [Business Rules](../business-rules.md): 33 de **acción** y 8 de **derivación**.
- [DEC-011](../decisions/DEC-011%20-%20Billable%20Document%20Superclass.md) · [DEC-012](../decisions/DEC-012%20-%20Staff%20Disjoint%20Specialization.md) · [DEC-013](../decisions/DEC-013%20-%20Status%20Change%20Weak%20Entity.md) · [DEC-017](../decisions/DEC-017%20-%20Billable%20Document%20Table%20Mapping.md) · [DEC-018](../decisions/DEC-018%20-%20Staff%20Table%20Mapping.md).
- Knowledge - Requisitos de software (FR, NFR y casos de uso).

---

## Conceptos que necesitas

| # | Concepto | Qué es, en corto | Por qué importa aquí |
| --- | --- | --- | --- |
| 1 | **Clase vs. tabla** | Una clase tiene datos **y comportamiento**; una tabla solo datos. | `payment_application` es una **clase de asociación** (une pago y documento con un monto). |
| 2 | **Asociación, agregación, composición, herencia** | Formas de relacionar clases, de la más débil a la más fuerte. | Una línea de venta no existe sin su venta (**composición**); un producto sí (**asociación**). Venta, Servicio y Saldo inicial **heredan** de Documento cobrable. |
| 3 | **Responsabilidad** | Lo que una clase **sabe** (atributos) y lo que **hace** (métodos). | Cada BR de acción necesita un "dueño": ¿quién cambia el estado de un servicio?, ¿quién reparte un abono? |
| 4 | **Máquina de estados** | Estados posibles y transiciones permitidas. | DEC-013: las transiciones válidas del servicio se validan en la aplicación. |
| 5 | **Caso de uso** | Lo que un actor logra con el sistema, paso a paso. | Los escenarios E1–E9 ya lo son, contados como historia. |
| 6 | **Diagrama de clases (UML)** | Clases, atributos, métodos y relaciones en un dibujo. | Es el producto principal de esta etapa (Mermaid `classDiagram`). |

---

## Qué hacer

### 1. Requirements (pendiente desde S3)

Llenar Requirements siguiendo la nota de Knowledge:

- [ ] **FR** de la versión de clase (venta rápida, inventario, servicios mecánicos, créditos, pago semanal).
- [ ] **NFR** que ya tienen fuente: vender rápido (Q-004), PC con internet (SRC-01), comprobante impreso con formato ajustable y escáner de barras (SRC-06), solo los dueños administran y ven datos de clientes (SRC-06), respaldo diario.
- [ ] **Casos de uso:** Registrar venta, Recibir moto, Cobrar servicio, Registrar compra, Pagar a mecánicos, Cobrar crédito, Puesta en marcha.
- [ ] Columna **Versión 1** (clase) vs. versión del negocio (ver §3).

### 2. Modelo orientado a objetos

1. **Tabla de correspondencia tabla ↔ clase** (36 tablas): nombre de la clase y tipo (entidad, subclase, catálogo, clase de asociación, línea).
2. **Relaciones** con su tipo **justificado**. Pregunta guía: *si borro el todo, ¿la parte tiene sentido sola?*
3. **Responsabilidades:** cada BR de **acción** y de **derivación** → método o vista responsable. Llena la columna **OO** de Traceability.
4. Cada **"va en la aplicación"** de Traceability → qué clase lo controla.
5. **Diagrama de estados** del servicio mecánico (Mermaid `stateDiagram-v2`): 9 estados y solo las transiciones permitidas (incluida EN_PRUEBA → EN_PROCESO, BR-095).
6. **Diagrama de clases** (Mermaid `classDiagram`); uno por área si queda grande, como en S5.

### 3. Alcance de la versión 1 (propuesta: la decide el equipo en la columna *Versión 1*)

| Función | Clase | Negocio (10-dic) |
| --- | --- | --- |
| Iniciar sesión (Dueño, Encargado) | ✅ | ✅ |
| Catálogo de productos y precios | ✅ | ✅ |
| Compra → entra la existencia | ✅ | ✅ |
| Venta rápida con escáner → sale la existencia | ✅ | ✅ |
| Existencia y kárdex | ✅ | ✅ |
| Servicio mecánico con estados, mano de obra y productos | ✅ | ✅ |
| Cobro, crédito y abono | Básico | ✅ |
| Pago semanal con adelantos | Básico | ✅ |
| Comprobante imprimible | Formato fijo | Ajustado a su impresora (Q-075) |
| Devoluciones, garantías, retiros, pagos a proveedores | — | ✅ |
| Saldos iniciales, carga del inventario, respaldos | — | ✅ (con Kenry en el negocio) |

---

## Resultado

> [!IMPORTANT]
> **07-nov — S6 ligera ([DEC-036](../decisions/DEC-036%20-%20Lightweight%20S6%20Before%20Programming.md))**
> Para empezar a programar: requisitos, servicios y estados.

> [!TIP]
> **07-nov (madrugada) — Modelo de clases completo**
> Kenry pidió completar el modelo orientado a objetos: [Domain Class Model](S6%20-%20Domain%20Class%20Model.md) con las 36 clases, herencia, 57 relaciones con su tipo y multiplicidad, 14 enumeraciones y dónde se implementa cada método. DEC-036 queda superada en ese punto.

- [Domain Model and Services](S6%20-%20Domain%20Model%20and%20Services.md): módulos y tablas, servicios y métodos, cada regla de la aplicación con su responsable, estados del servicio mecánico y diagrama de clases de servicios.
- Requirements: FR-01 a FR-21, NFR-01 a NFR-09 y UC-01 a UC-08, con columna *Versión 1*.
- Traceability: columna OO llena (105 reglas).
- [Domain Class Model](S6%20-%20Domain%20Class%20Model.md): **modelo orientado a objetos completo** (clases, atributos, métodos, herencia, relaciones, enumeraciones, diagramas).

## Criterio de cierre

- [x] Requirements con FR, NFR y casos de uso, cada uno con su fuente y su columna *Versión 1*. ✅ 2026-11-07
- [x] Diagrama de clases del dominio completo: cada clase corresponde a una tabla ([Domain Class Model](S6%20-%20Domain%20Class%20Model.md)). ✅ 2026-11-07
- [x] Cada BR de acción y de derivación tiene su método o vista responsable (columna OO de Traceability). ✅ 2026-11-07
- [x] Cada "va en la aplicación" tiene su clase responsable. ✅ 2026-11-07
- [x] Diagrama de estados del servicio mecánico. ✅ 2026-11-07
- [x] Revisión crítica respondida. ✅ 2026-11-07

➡️ Siguiente etapa: [S7 - Verification](S7%20-%20Verification.md) · Arquitectura y construcción: S8.

## Lecturas

- Mermaid — *Class diagrams*: https://mermaid.js.org/syntax/classDiagram.html · *State diagrams*: https://mermaid.js.org/syntax/stateDiagram.html
- TypeScript — *Classes*: https://www.typescriptlang.org/docs/handbook/2/classes.html
- Restart Plan §4 (S6) y §5 (cómo pedir la revisión crítica).
