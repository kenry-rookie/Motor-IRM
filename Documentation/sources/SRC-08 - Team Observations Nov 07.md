# SRC-08 — Team Observations Nov 07

> **Fecha:** 2026-11-07 · **Observador:** Kenry (conocimiento del negocio; su hermano trabaja en este taller) · **Medio:** Observación del equipo, dada al cerrar S5 (no es respuesta directa de los dueños)


> [!WARNING]
> **Tipo de fuente: observación**
> Igual que [SRC-06](SRC-06%20-%20Team%20Observations%20Oct%2027.md): **no** son palabras de los dueños. Es conocimiento del negocio que aporta Kenry al revisar el caso 4 de la [normalización](../stages/S5%20-%20Normalization.md) (¿la semana de pago es fija?). Se confirma con los dueños → Q-084 y Q-085.

---

## 1. El periodo que se le paga a un mecánico no es fijo

> "La semana casi nunca termina antes en el negocio, pero si un mecánico dice que no llegará a trabajar viernes, ni sábado, se le tiene que pagar el jueves. Las semanas pueden empezar el lunes, pero si el mecánico llega a trabajar desde el miércoles y trabaja hasta sábado, entonces se paga desde miércoles a sábado. Incluso peor, si empieza el martes y termina el jueves, esa fue su semana y ya."

> "Dejar el pago semanal y luego asociar los trabajos a él por semana; si da la casualidad que enfermó y se le debía la semana pasada, entonces hay que saber resolver esos casos también."

## 2. El adelanto no debería pasar de lo que ya trabajó

> "Al darle el adelanto debería de verificarse si con lo que ha trabajado esa semana puede cubrir ese adelanto, no vaya a ser que pide 500 y solo lleva 200 según su comisión."

---
## Qué cambia

- **BR-046 v3** (el periodo de pago es el que el mecánico trabajó) y **BR-104** (lo que no se le pagó se liquida en el siguiente pago) → [DEC-030](../decisions/DEC-030%20-%20Mechanic%20Pay%20Period.md).
- **BR-103** (el adelanto se compara con la comisión pendiente) → validación en la aplicación; consulta Q21 de [Business Queries](../stages/S5%20-%20Business%20Queries.md).
- Contradice en parte la respuesta de Q-017 (SRC-02, SRC-07: "de lunes a sábado"): la semana *normal* sigue siendo de lunes a sábado; esta fuente agrega las excepciones.
