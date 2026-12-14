# La Rosinelda · Guía del jurado

[Ver el video en YouTube · 3 min 59 s](https://youtu.be/qOmxyBgGzO4) · [Abrir la tienda](https://la-rosinelda.vercel.app/) · [Entrar como personal](https://la-rosinelda.vercel.app/login) · [Ver el modelo de datos](README.md#mapa-de-la-base-de-datos)

Usa el celular como cliente y el computador como personal. En **Personal** elige **Caja** para cobrar y gestionar Cocina. Abre **Administración** en otro perfil del navegador para consultar el inventario y el panel. Los [accesos de demostración](README.md#la-rosinelda) también están en el README. Usa un alias ficticio y los pagos simulados.

## Dos ventas de principio a fin

| Video | Qué hacer | Qué comprobar |
| --- | --- | --- |
| [00:00 · Tienda](https://youtu.be/qOmxyBgGzO4) | Explora la portada, la carta, las ofertas y el álbum. Prueba inglés, modo oscuro y la guía de Rosi. | Al tocar la foto de portada aparecen ingredientes y precio. **Videos** activa las tomas de los productos. |
| [00:51 · Armador](https://youtu.be/qOmxyBgGzO4?t=51) | Elige banana split con vainilla, mora andina y chocolate. Añade **Fresas**, **Cacao y Crocantes**, **Chantilly y Mora** y **Barquillo**. | La primera bola está incluida. Con el catálogo inicial el total es **$10.12** con IVA. |
| [01:11 · Cobro](https://youtu.be/qOmxyBgGzO4?t=71) | Escribe el alias en el carrito. Prueba la tarjeta rechazada y luego la aprobada. | El primer intento conserva el pedido. Solo el segundo genera factura y consume existencias. |
| [01:25 · Retiro](https://youtu.be/qOmxyBgGzO4?t=85) | Pulsa **Seguir mi pedido**. En **Cocina** localiza el pedido, márcalo listo y confirma la entrega cuando coincida el código. | El estado cambia en el celular. Tras la entrega ya puedes calificar la compra. |
| [01:51 · Caja](https://youtu.be/qOmxyBgGzO4?t=111) | Añade dos affogatos. Elige **$ Fijo** y descuenta $1.00 antes del IVA. Cobra en efectivo con $10.00. | 2 × $3.25 − $1.00 = $5.50. Con $0.83 de IVA, el total es **$6.33** y el vuelto **$3.67**. |
| [02:22 · Factura](https://youtu.be/qOmxyBgGzO4?t=142) | Abre **Ver / Imprimir** y escanea el QR del comprobante con el celular. | También puedes seguir un pedido hecho en caja. Conserva el enlace privado. |
| [02:35 · Administración](https://youtu.be/qOmxyBgGzO4?t=155) | Anota el número de tu factura de los cafés y búscalo en **Inventario → Movimientos**. | La receta descuenta **36 g de café, 170 ml de base de crema y 2 vasos**. En el video corresponde a la factura 13. |
| [03:02 · Arquitectura](https://youtu.be/qOmxyBgGzO4?t=182) | Sigue la venta en el [diagrama de datos](README.md#mapa-de-la-base-de-datos). | La venta vincula sus líneas, pago y factura. La receta determina el consumo de inventario. |
| [03:29 · Desarrollo y pruebas](https://youtu.be/qOmxyBgGzO4?t=209) | Revisa el [uso de IA](README.md#identidad-visual-y-uso-de-ia), el [historial](https://github.com/1Mejor2345/la-rosinelda-vibethon/commits/main/) y las [mediciones de Lighthouse](https://github.com/1Mejor2345/la-rosinelda-vibethon/actions/runs/49015670857). | La primera prueba móvil obtuvo 100 en las cuatro categorías. Las tres mediciones de rendimiento móvil fueron 100, 86 y 96. |

**Cómo conciliar el panel.** Las dos ventas suman **$16.45**. La [pantalla del video](https://youtu.be/qOmxyBgGzO4?t=161) muestra $38.13 porque incluye otras dos ventas de prueba del día. Para repetir la comparación, apunta los totales iniciales y los números de tus comprobantes. Las existencias, precios y ventas de la demo compartida pueden cambiar.

## Para explorar después del video

- Pregunta a Rosi «¿Dos affogatos por $8?» y abre el producto desde la respuesta. La consulta combina precios, promociones, IVA y disponibilidad.
- Antes de pagar, elige un turno de retiro y compara la hora en el comprobante, Cocina y el seguimiento. Abre **Mis pedidos** en el mismo navegador para recuperar el enlace.
- Crea una tarjeta en **Huellitas de Rosi** y vincúlala en la web y en caja. Dos compras pagadas con la misma tarjeta suman dos huellas. Consulta [cómo funciona el canje](README.md#más-funciones-para-probar).
- Para comprobar qué ocurre con la última porción o un cobro repetido, ejecuta las [pruebas en una base aislada](README.md#comprobar-el-flujo-completo). El [caso de dos cajas simultáneas](tests/checkout-concurrency.spec.ts) exige una sola factura, un pago y una salida de inventario.

## Comprobaciones por módulo

| Módulo | Prueba adicional con datos de demostración |
| --- | --- |
| 1. Catálogo | Crear, editar y desactivar un producto de prueba con imagen, categoría, precio y receta. Comprobar que un cambio de precio llega a la caja abierta. |
| 2. Punto de venta | Verificar cantidades, descuento, subtotal, IVA configurable y total al centavo. |
| 3. Pago simulado | Revisar el vuelto, ambos resultados de tarjeta y una transferencia con referencia. Confirmar que el rechazo conserva el intento sin factura ni consumo. |
| 4. Facturación | Verificar números únicos y secuenciales. Abrir **Ver / Imprimir**. En una venta de prueba aparte, anular con motivo y contrastar la devolución de insumos y el total neto. |
| 5. Inventario | Contrastar receta, movimientos, ingreso y alerta de mínimos. Comprobar con datos de prueba que la venta se bloquea si faltan existencias. |
| 6. Panel | Conciliar ventas del día y métodos de pago. Revisar los productos más vendidos y los insumos bajos. |
| 7. Roles | Comprobar que el cajero puede vender y consultar, pero no editar precios, catálogo ni inventario. Verificar acceso completo de administración. |
| 8. Sitio promocional | Abrir sin sesión en celular y computador, comprobar carta, promociones y contacto. Recargar tras editar un producto y confirmar el cambio. |
