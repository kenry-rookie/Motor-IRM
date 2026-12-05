# DEC-003 — Internal Work on Own Motorcycle

> **Estado:** Tomada · **Fecha:** 2026-10-23 · **Etapa:** S3 · **Participantes:** Devans, Gustavo, Kenry


## Contexto

- El segmento 21 del [enunciado ampliado](../domain/Enhanced%20and%20Corroborated%20Domain%20Statement.md) (*Consumo interno*) quedó 🟡: el caso del mecánico que repara su propia moto venía del borrador, sin fuente.
- En [SRC-04](../sources/SRC-04%20-%20Follow-up%20Answers%20Owners.md) (Q-060) los dueños confirmaron: *"Un mecánico puede reparar su propia moto, pero el taller tiene que estar vacío por el espacio que ocupa, si ocupa productos de la tienda los paga normalmente. En ese caso solo sería una venta mas, no se va a cobrar a sí mismo"*.
- El negocio tiene tres formas en que un producto o un trabajo sale del negocio: la **venta**, el **servicio a un cliente** (reparación) y el **consumo interno**. Si no se distinguen, el inventario y las comisiones dan números falsos: por ejemplo, una reparación del mecánico sobre su moto contaría como mano de obra y le generaría comisión.

## Criterios

1. Que el pago de los mecánicos refleje solo trabajos cobrados a clientes.
2. Que el inventario cuadre: todo producto que sale tiene una razón registrada.
3. Que se respete la forma actual de trabajar (sin crear procesos nuevos).

## Opciones

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| A — Tratarlo como una reparación más | Se registra una reparación con el mecánico como cliente | No hay casos especiales | Genera mano de obra y comisión que no existen; ensucia los ingresos |
| B — No registrar nada | El trabajo y los productos quedan fuera del sistema | Lo más simple | Los productos usados descuadran el inventario |
| C — Sin mano de obra; los productos se registran | El trabajo no genera mano de obra ni comisión; los productos que use salen del inventario y se le cobran | Refleja lo que dijeron los dueños; el inventario cuadra | Hay que distinguir consumo interno, venta y servicio a cliente |

**Comparación con los criterios**

| Criterio | A | B | C |
| --- | --- | --- | --- |
| 1. Pago correcto | ❌ | ✅ | ✅ |
| 2. Inventario cuadra | ✅ | ❌ | ✅ |
| 3. Forma actual | ⚠️ | ✅ | ✅ |

## Decisión

**Elegimos:** C — El trabajo interno de un mecánico sobre su propia moto **no genera mano de obra cobrable**, pero **sí genera consumo de inventario** si usa productos comerciales. Se deben distinguir **consumo interno**, **venta** y **servicio a cliente**.

**Por qué:** es la única opción que cumple los tres criterios.

## Consecuencias

- **Lo que ganamos:** comisiones correctas e inventario que cuadra.
- **Lo que aceptamos:** el modelo debe poder clasificar toda salida de producto según su motivo.
- **Reglas que salen de aquí:** BR-054, BR-055 y BR-079 en [Business Rules](../business-rules.md).
- **Punto a revisar (equipo) — resuelto el 27-oct, ver Historial:** según Q-060, el mecánico **paga** los productos (*"solo sería una venta mas"*). Entonces, en este caso concreto, la salida del producto es una **venta** al mecánico y no un consumo interno sin cobro. Confirmen si "consumo interno" queda para otras salidas sin cobro (por ejemplo, algo de la tienda usado para limpieza) o si este caso se registra solo como venta.
- **Relación con lo que siguen evaluando:** usar un único *movimiento de inventario* con motivo o separar un *retiro de caja* se decide en S3/S4. Esta decisión solo fija **qué se distingue**, no **cómo se modela**.
- **Cuándo revisarla:** si los dueños dicen que algunos productos se usan en la moto del mecánico sin cobrárselos.

## Historial

- 23-oct — Tomada por el equipo al inicio de S3.
- 27-oct — **Punto a revisar resuelto por el equipo:** el consumo interno (limpieza u otro gasto) sale de un **retiro de caja** y no es una venta ni una salida de inventario. Los productos que el mecánico usa en su moto son una **venta** (BR-055). Ver [DEC-007](DEC-007%20-%20Inventory%20Movement%20and%20Cash%20Withdrawal.md).
- Confirmada por el equipo - 26 - Oct - 2026
- Revisada nuevamente y confirmada por el equipo, un mecánico al reparar su moto no genera cobro a reparaciones (no se cobra a si mismo), siempre y cuando tenga tiempo libre, si consume algo se registra como una venta, algún daño en su propia moto lo cubre el mismo. Este escenario de el mecánico reparando su moto es totalmente ageno al funcionamiento del negocio y no tiene que ser contemplado en el sistema.
