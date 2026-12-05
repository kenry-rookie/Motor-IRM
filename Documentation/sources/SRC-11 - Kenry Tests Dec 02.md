# SRC-11 — Kenry Tests Dec 02

> **Fecha:** 2026-12-02 · **Observador:** Kenry · **Medio:** Pruebas del sistema con casos del día a día

> [!NOTE]
> Reglas que Kenry pidió después de probar el sistema. No son palabras de los dueños.

| # | Caso probado | Regla pedida | Resultado |
| --- | --- | --- | --- |
| 1 | Se pagó en dólares y el vuelto se dio en córdobas; el arqueo descuadró en las dos monedas. | En pagos en dólares el vuelto se da en córdobas, salvo dólares exactos. | DEC-066 |
| 2 | La caja estaba en cero y se dio un adelanto de 500. | Si la gaveta no alcanza: avisar, pedir la clave de un dueño (aunque ya esté en su perfil) y registrar de dónde salió el dinero. | DEC-067 |
| 3 | Faltó ingresar productos en una compra y no se podía editar. | Anular compras queda a criterio de los dueños. | DEC-068 |
| 4 | Un mecánico con 0 % quedó como «al 100 %» sin querer. | Comisión mínima de 20 % (configurable, por si es aprendiz). | DEC-069 |
| 5 | Lo impreso se llamaba «factura». | Renombrar lo impreso: no son facturas de la DGI. | Comprobante de venta |
| 6 | Una transferencia no aparecía como transferencia en los documentos. | Mostrar el método de pago en cada documento. | Comprobantes |
