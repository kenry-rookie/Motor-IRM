# DEC-004 — No Product Compatibility Record

> **Estado:** Tomada · **Fecha:** 2026-10-23 · **Etapa:** S3 · **Participantes:** Devans, Gustavo, Kenry


## Contexto

- El segmento 6 del [enunciado ampliado](../domain/Enhanced%20and%20Corroborated%20Domain%20Statement.md) quedó: el borrador decía que un repuesto puede servir para varios modelos de moto, pero no se sabía si querían registrarlo.
- Q-015 ([SRC-02](../sources/SRC-02%20-%20Second%20Interview%20Owners.md)): *"Los dueños y mecánicos saben esas cosas."*
- Q-063 ([SRC-04](../sources/SRC-04%20-%20Follow-up%20Answers%20Owners.md)): con la experiencia del personal basta; dueños y mecánicos seguirán sabiendo la compatibilidad por experiencia.
	- La entrega es el 05-nov. Registrar compatibilidades es una relación muchos a muchos entre productos y modelos de moto que **alguien tendría que cargar y mantener**, para cientos de productos.
## Criterios

1. Que el sistema resuelva lo que hoy se pierde, no lo que ya funciona.
2. Tiempo hasta la entrega.
3. Que la información que se guarde se pueda mantener al día.

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — Registrar compatibilidad producto–modelo | Cada producto lista los modelos de moto donde sirve | Una persona sin experiencia podría consultarlo | Nadie lo pidió; mucho trabajo de carga; se desactualiza; más complejidad en el modelo |
| B — No registrarla | La compatibilidad sigue en la experiencia de dueños y mecánicos | Coincide con lo que dijeron los dueños; modelo más simple | Si llega alguien sin experiencia, depende de que el mecánico le indique |

**Comparación con los criterios**

| Criterio | A | B |
| --- | --- | --- |
| 1. Resuelve lo que se pierde | ❌ | ✅ |
| 2. Tiempo | ❌ | ✅ |
| 3. Mantenible | ⚠️ | ✅ |

## Decisión

**Elegimos:** B — **No se registra la compatibilidad entre productos y modelos de moto.**

**Por qué:** los mecánicos y los dueños ya saben qué producto es compatible. Si otra persona sin experiencia empieza a administrar el sistema, no necesita saber la compatibilidad, porque el mecánico ya la sabe y le indica.

## Consecuencias

- **Lo que ganamos:** un modelo más simple y tiempo para lo que sí falta (inventario, créditos, pago de mecánicos).
- **Lo que aceptamos perder:** el sistema no puede sugerir repuestos según la moto.
- **Efecto en el modelo:** no existe relación entre producto y modelo de moto. El modelo de la moto se guarda solo para identificarla (Q-048), no para relacionarla con productos.
- **Regla que sale de aquí:** BR-006.
- **Cuándo revisarla:** si los dueños piden buscar repuestos por modelo, o si cambia el personal y la experiencia deja de estar en el taller. Puede quedar como mejora para una versión posterior.

## Historial

- 23-oct — Tomada por el equipo al inicio de S3. Revisada por el equipo.
