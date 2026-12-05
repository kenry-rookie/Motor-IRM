# S3 - Develop a Conceptual Model

> **Estado:** ✅ Cerrada · **Etapa:** S3 · **Inicio:** 2026-10-22 · **Fin:** 2026-10-27


## Objetivo de la etapa

Es poder comenzar con la primer etapa de modelado de datos. Buscando a definir reglas y requisitos, identificar qué cosas existen y cómo se relacionan.

Se separaran términos que se consideren útiles en la nota [Glossary](../glossary.md) para poder llevar un registro, además, se comenzará a planear el mapa de traceabilidad.

Aquí no surgirán tablas, llaves primarias, eso corresponde a la siguiente etapa, esta etapa busca puramente definir reglas y requisitos, es decir, identificar procesos y posibles estados, todo lo que pueda proveer las entidades, relaciones; posteriormente separar correctamente las entidades y atributos.

También se va a definir otra tabla con calendario para las tareas posteriores conforme a la disponibilidad de la información. Se tiene que discutir correctamente ya las tecnologías a usar para este proyecto.
## Insumos

- Enunciado nuevo
- Respuestas de dueños
- Respuestas de mecánicos
- [SRC-04](../sources/SRC-04%20-%20Follow-up%20Answers%20Owners.md) · [SRC-05](../sources/SRC-05%20-%20Owners%20Answers%20Oct%2026.md)
- [Business Rules](../business-rules.md) y decisiones DEC-003 a DEC-005
- [Glossary](../glossary.md)
- Recomendaciones de tecnologías para utilizar.
- Arquitectura de software.
## Resultado

- [Modelo conceptual v2.1](S3%20-%20Conceptual%20Model.md): entidades, atributos, relaciones, estados, 8 procesos, datos derivados y candidatas descartadas (el conteo está en su §1).
- [Business Rules](../business-rules.md): 93 reglas (BR-001 a BR-093).
- Traceability: columna conceptual llena para las 93 reglas.
- [Glossary](../glossary.md): 47 términos.
- [Questions](../questions.md): 79 preguntas (10 abiertas pasan a S4).
- Fuentes: [SRC-04](../sources/SRC-04%20-%20Follow-up%20Answers%20Owners.md) · [SRC-05](../sources/SRC-05%20-%20Owners%20Answers%20Oct%2026.md) · [SRC-06](../sources/SRC-06%20-%20Team%20Observations%20Oct%2027.md) (+ agregado en SRC-03).
- Decisiones: DEC-003 · DEC-004 · DEC-005 · [DEC-007](../decisions/DEC-007%20-%20Inventory%20Movement%20and%20Cash%20Withdrawal.md) · [DEC-008](../decisions/DEC-008%20-%20Separate%20Brand%20Catalogs%20and%20Product%20Tier.md) (tomada 28-oct: dos catálogos) · [DEC-009](../decisions/DEC-009%20-%20Credit%20per%20Operation.md).
- Pendientes y recomendación de tecnologías.

## Calendario nuevo (27-oct)

| Etapa                                       | Fecha      | Producto                                                                |
| ------------------------------------------- | ---------- | ----------------------------------------------------------------------- |
| S3 — cierre                                 | 27-oct     | Modelo conceptual v2, reglas, decisiones                                |
| S4 — MER/EER                                | 28-oct     | Diagrama formal, generalizaciones con su DEC                            |
| S5 — Relacional y normalización             | 28-oct     | Esquema en 3FN y DDL escrito por el equipo                              |
| Base de datos en **SQL Server** (v1, clase) | 29-oct     | Requisito del docente; primeras consultas en clase                      |
| S6 — Orientado a objetos + **Requirements** | 31-oct     | Clases del dominio; FR, NFR y casos de uso                              |
| Entrega en clase                            | **05-nov** | Programa que funcione (v1)                                              |
| v2 para el negocio (PostgreSQL)             | ≈ 10-dic   | Todo el modelo, carga inicial, puesta en marcha con Kenry en el negocio |

> La fecha de entrega en clase **no cambió** (05-nov). El 13-nov que aparecía en el Hub era un error; la entrega real a los dueños puede ser hasta el 10-dic.

## Cierre

### Criterio de cierre

- [x] Listado de reglas de negocio identificadas, cada una con su fuente. ✅ 2026-10-27
- [x] Requisitos, procesos y estados definidos. → **Procesos y estados ✅** (modelo conceptual §4). **Requisitos → S6** (decisión del equipo, 27-oct). ✅ 2026-10-28
- [x] Reglas, requisitos, procesos y estados se identificarán de forma individual (solo se registrará lo que se complemente como equipo). ✅ 2026-10-27 (revisión del equipo del 26 y 27-oct)
- [x] Un glosario más amplio. ✅ 2026-10-27
- [x] Lista de entidades con sus atributos correspondientes. ✅ 2026-10-27
- [x] Tabla de calendario nuevo. ✅ 2026-10-27
- [x] Tecnologías seleccionadas. → **Pasa a S4** (DEC-006, con la recomendación como insumo). ✅ 2026-10-28

> Se cierra S3 con lo que hay; las dudas y decisiones pendientes pasan a S4. Si al responderlas cambia el diseño, se vuelve brevemente al modelo conceptual o se modela directo sobre el MER.

### Resolución de las observaciones del equipo (Potential Entities, 27-oct)

| Observación | Resolución | Dónde |
| --- | --- | --- |
| Diagrama de estados | Adoptado (con *ESPERA_CLIENTE* y condiciones) | Modelo conceptual §4.1 |
| Marca_moto y Marca_producto (gamas alta, media, baja) | Una sola **Marca** + **gama** como atributo del producto → **superada por DEC-008 (28-oct): dos catálogos**, *Marca_moto* (E-27) y *Marca_producto* (E-28) | DEC-008, E-27, E-28, E-06, BR-089, BR-090 |
| Movimiento de inventario vs. Retiro de caja | Entidades separadas | DEC-007 |
| *Servicio_Mecánico* y no *Reparación* | Renombrada a **Servicio mecánico**; el catálogo pasa a **Tipo de servicio** | E-16, E-17, glosario |
| Deuda de cliente agrupada por separado y derivada, con historial de pagos | Crédito por operación; deuda total derivada en *Cliente* | DEC-009, BR-092, E-01, E-22 |
| Historial de precio | Entra en la versión 1 | E-26, R-37 |
| Atributos derivados en proveedores | Agregados | E-08 |
| Registrar los movimientos iniciales al montar el sistema | Proceso P-08; motivo *inventario inicial*; saldos → Q-078 | Modelo §4.5, Q-072, Q-078 |
| Q-048 corregida | Corregida en SRC-04; BR-043 v2 | SRC-04, BR-043 |
| Requerimientos | Pasan a S6, con nota de Knowledge | S6, Knowledge - Requisitos de software (FR, NFR y casos de uso) |
| Consumo interno = retiro de caja, no venta | Aplicado | DEC-003 (historial), DEC-007, BR-075 v2, BR-079 v2 |
| Tecnologías: recomendaciones completas y escalables | Nota nueva con planes, precios y opción local | Technology Recommendations |
| Fecha de entrega | 05-nov en clase; ≈ 10-dic a los dueños | Hub, calendario |
| G-1 a G-3 a S4 | Agregadas | [S4](S4%20-%20Entity-Relationship%20Model%20and%20EER.md) |
| LogBook | Entradas del 26 y 27-oct | LogBook |
| Foto de factura recibida | Falta guardarla como fuente (SRC-07) | SRC-06 (notas) |
| Privacidad: solo los dueños administran | Restricción en *Personal*; NFR para S6 | E-01, E-02, SRC-06 |
| Formatos de comprobante ajustables + escáner de barras | Código de barras en *Producto*; formato configurable | BR-093, E-06, tecnologías §3 |
| Soporte a 200 km | Nota de Knowledge | Knowledge - Soporte y mantenimiento de un sistema en producción |
| ¿Python para backend o scripts? Planes, precios, cómo presentarlo | Respondido | Tecnologías §2 y §5 |
| "retiro_efectivo" | Explicado: retiro de caja ≠ adelanto ≠ pago semanal | Modelo conceptual, E-25 |
| Aceite = 1 litro como unidad | Se quita la unidad de medida; Q-079 para otros productos | E-06, E-07 |
| R-08: ¿el catálogo es necesario? | Catálogo de **tipos genéricos** (opcional) | E-16 |
| Q-067, Q-068, Q-071, Q-073, Q-075 | Respondidas (Q-075 sigue abierta) | Questions, BR-083 a BR-088 |

➡️ Siguiente etapa: [S4 - Entity-Relationship Model and EER](S4%20-%20Entity-Relationship%20Model%20and%20EER.md)
