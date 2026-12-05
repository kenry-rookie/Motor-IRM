# 📓 Motor IRM — Bitácora

> [!NOTE]
> Bitácora del proyecto, una entrada por sesión (la más reciente arriba). Cubre el análisis y diseño hasta el inicio de la programación; desde el 11-nov los cambios quedaron en las decisiones DEC-055 a DEC-073 y en las fuentes SRC-09 a SRC-11.


> Una entrada por sesión, **la más reciente arriba**. Corta: 3 a 6 líneas.

---

## 2026-11-10 — Rediseño blanco, Caja con pestañas, búsqueda con sugerencias y reportes


**Hice:**
- Tema blanco, Caja con varias facturas a la vez, búsqueda que tolera errores de escritura, recepción de moto con cliente nuevo en un paso, Resumen con gráficas por día/semana/mes. Detalle en [Pendientes](Development%20Backlog.md) → *Registro 10-nov*.

**Siguiente:**
- Probarlo con el equipo antes de la entrega; ajustar textos y atajos con lo que digan los dueños.

---

## 2026-11-08 — Base de datos en Docker y pendientes de desarrollo


**Hice:**
- PostgreSQL en Docker (`docker-compose.yml`, puerto 5433) conectado a la API por `DATABASE_URL`.
- Decisiones [DEC-037](../decisions/DEC-037%20-%20Service%20Order%20Own%20Id.md), [DEC-038](../decisions/DEC-038%20-%20Timestamps%20With%20Time%20Zone.md) y [DEC-039](../decisions/DEC-039%20-%20Stock%20Maintained%20by%20Trigger.md) (API-001 a API-003) como migración.
- Login, permisos, flujos de la API y pantallas principales → estado en [Pendientes](Development%20Backlog.md). 10/10 pruebas pasan.

**Siguiente:**
- Revisar con el equipo las DEC nuevas y lo marcado como provisional; probar las pantallas con datos del negocio.

---

## 2026-10-22 — S2, S3 y S4 escritas. Glosario registra nuevos términos y Questions nuevas preguntas

**Hice:** Estan listas las notas que orientan las etapas siguientes, buscando a minimizar los roces de comunicación redundante para dejar registro de la forma a trabajar como equipo.

El glosario ya contiene términos registrados de la primera conversación, se espera poder agregar nuevas cosas en las respuestas esperadas y que ayuden a la identificación de reglas o requisitos en la siguiente etapa.

**Aprendí:**
- Como funcionan realmente los modelados y lo tedioso que es planear en esta documentación, pero tener que estarles diciendo en WhatsApp.

Es mas, Devans y Gustavo son gays.

**Siguiente:**
- Registrar entrevista.
- Ampliar enunciado.
- Identificar reglas de negocio.
- Realizar el modelo conceptual y preparar MER.
- Descubrir si Gustavo y Devans son novios y no me han contado.

---
## 2026-10-22 — S1 Finalizado, Entrevistas listas y enunciado listo
**Hice:**
- El enunciado fue segmentado correctamente, para ahorrar tiempo y dividir de forma correcta la revisión con la primera fuente, ademas de comparar con el guión nuevo. → [Enunciado finalizado](../stages/S1%20-%20Segmented%20Domain%20Statement.md)
- Se escribió un guión completo con muchas dudas para los dueños; esperando puedan responderlo pronto por WhatsApp cuando corresponda. → [Entrevista 2 a los dueños](../stages/S1%20-%20Owners%20Interview%20Guide.md)
- Se prepararon **12 preguntas** para **un mecánico**, esperando reducir la debilidad en cuanto a la cantidad de voces que participaron en proporcionar información relevante. Se agregaron mas preguntas luego.

**Aprendí:**
- Al reciclar el enunciado nos dimos cuenta que podemos mejorar siempre lo que alguna vez usamos como verdad.

**Siguiente:**
- Escribir S2 y S3.
- Limpiar nota de entrevista a mecánicos.
- Terminar de cerrar S1 para descansar y retomar labores con S2.

---
## 2026-10-22 — S1 en curso, DEC-002 y retraso del calendario

**Hice:**
- Se preparó el guion de entrevista para los dueños.
- Se registró [DEC-002](../decisions/DEC-002%20-%20Reuse%20Statement%20From%20Previous%20Domain.md): reutilizar el enunciado anterior como **borrador a validar**.
- Se decidió entrevistar a un mecánico (el de 100 %, como caso excepcional) para tener otra voz del taller (W-09).

**Cambio de medio:** las preguntas a los dueños se enviarán por **WhatsApp** (mensajes) en lugar de una entrevista presencial. Las respuestas se guardarán como fuente (`SRC-xx`) el mismo día.

**Aprendí:**
- La evidencia puede existir y aun así perderse si no está dentro del proyecto.

**Siguiente:**
- Agregar al producto de S1 el guion del mecánico y la revisión del enunciado segmentado.
- Enviar las preguntas a los dueños por WhatsApp.

---
## 2026-10-21 — S1 en curso. Recuperación de primera entrevista

**Hice:**
- Revisamos la crítica del primer intento (First Try Review) y la entrevista del intento 1.
- Se recuperó la primera conversación con los dueños → [SRC-01 - First Conversation](../sources/SRC-01%20-%20First%20Conversation.md). Demuestra que sí existía evidencia primaria (W-07), pero no estaba en el proyecto.

**Cambio de calendario:** por cansancio y otros factores, todo el calendario de [S0](../stages/S0%20-%20Start%20Of%20Cycle%202.md) se mueve **hasta 3 días**. El equipo lo acepta. El calendario de S0 no se edita (etapa cerrada); el detalle queda en [S1](../stages/S1%20-%20Discovery%20and%20Interview%20Preparation.md) → *Acuerdos y cambios*.

**Aprendí:**
- Una etapa cerrada no se reescribe: los cambios se registran donde ocurren.
- Hay que ser realistas a la hora de proponer un calendario, aunque el tiempo este en contra.

---
## 2026-10-19 — Inicio del ciclo 2

**Hice:**
- Archivé el intento 1 en `First Version/` y creé el proyecto nuevo.

**Aprendí:**
- Que debo de trabajar yo con el equipo.

**Siguiente:**
- Empezar la segunda versión, de forma ordenada, sin depender de la inteligencia artifical.

---

## 2026-10-19 (09:00 PM) — Inicio del ciclo 2

**Hice:**
- Se creó repositorio de GitHub.
- Se propuso un calendario para desempeñar las Stages.
- Se registró la primer decisión: DEC-001.

Se puede decir que S0 fue completado y cerrado exitosamente, estableciendo roles y propuestas para reuniones presenciales; todo registrado en la nota S0 - Start Of Cycle 2.

**Aprendí:**
- Trabajar en equipo es la mejor opción.
- Registrar los cambios y validarlos en equipo es una buena acción.
- Organizar notas de decisiones y etapas.

**Siguiente:**
- Empezar S1 - Business Discovery.

---