# La Rosinelda · ¿Ya está mi pedido?

El hilo conductor es el número de cada pedido. Síguelo desde la compra hasta la entrega y luego hasta el movimiento de inventario. Usa solo alias ficticios y pagos simulados.

## Recorrido del video final de 3 min 59 s

La carta del video muestra precios antes del IVA. Ahora la carta y la caja incluyen el impuesto en el precio visible. Los dos importes cobrados se mantienen con el catálogo inicial y el IVA del 15 %.

| Tiempo | Acción para reproducir la demostración |
| --- | --- |
| 0:00–0:51 | Desde Google, abre la portada en el celular. Revisa el recomendado del día, el video y las fotos de una copa. En escritorio, prueba promociones, inglés, modo oscuro, guía y chat de Rosi. |
| 0:51–1:11 | En **Arma tu helado**, elige banana split con vainilla, mora andina y chocolate. Añade **Fresas**, **Cacao y Crocantes**, **Chantilly y Mora** y **Barquillo**. Abre **Carrito** y escribe un alias ficticio. |
| 1:11–1:51 | Prueba la tarjeta rechazada y luego la aprobada. Verifica una sola factura de **$10.12** ($8.80 más $1.32 de IVA). Abre el seguimiento, consulta el mapa y marca el pedido listo en **Cocina**. Confirma la entrega y califica desde el celular. |
| 1:51–2:35 | Desde **Personal → Caja**, añade dos affogatos y elige **$ Fijo** con $1.00 antes de IVA. El descuento con IVA es $1.15. Cobra **$6.33** en efectivo y devuelve $3.67 de $10. Imprime el comprobante y sigue el pedido por QR hasta la entrega. |
| 2:35–3:02 | En **Personal → Administración**, revisa la hora pico, los totales por medio de pago y las calificaciones. Busca la factura de los cafés y comprueba la salida de 36 g de café y dos vasos. |
| 3:02–3:29 | Sigue las relaciones entre ventas, pagos, facturas y recetas en el [mapa de datos](README.md#mapa-de-la-base-de-datos). Identifica los ocho módulos y el papel de Turso, Vercel y Vercel Blob. |
| 3:29–3:59 | Revisa el uso de IA, el historial de GitHub, la indexación en Google y las [tres pruebas de Lighthouse](https://github.com/1Mejor2345/la-rosinelda-vibethon/actions/runs/49015670857). La primera visita móvil obtuvo 100 en las cuatro categorías. El rendimiento móvil fue 100, 86 y 96 en las tres mediciones. |

Las dos ventas suman **$16.45**. El panel del video incluye otras dos ventas de prueba del día. Para repetir el recorrido, contrasta tus propios números de factura.

Después de la grabación se añadieron las [consultas por presupuesto, el retiro programado, el historial local y Huellitas de Rosi](README.md#novedades-para-probar-después-del-video). Para probar la tarjeta, créala antes de la primera compra y vincula el mismo código en caja antes de la segunda. Al terminar tendrás dos huellas.

## Ensayo alternativo de 3 min 48 s

Este ensayo usa un vaso de mora con barquillo en lugar de la banana split. La hoja de comprobación al final corresponde a esta variante.

## Antes de grabar

- En el celular abre [la heladería](https://la-rosinelda.vercel.app/) sin iniciar sesión. Empieza en la portada, con el carrito vacío.
- En el computador abre [Personal](https://la-rosinelda.vercel.app/login) en dos perfiles de navegador independientes. En uno elige **Caja** y abre **Punto de venta**, **Cocina** y **Facturación** en pestañas. En el otro elige **Administración** para mostrar el catálogo, el inventario y el resumen. Puedes representar todos los papeles con cortes entre pantallas.
- Abre el [mapa de datos del README](README.md#mapa-de-la-base-de-datos) a un tamaño que permita leer las tablas. Prepara dos acercamientos, uno a la venta y otro a la receta.
- Confirma que hay existencias para ambas compras. Anota los precios, el IVA, las cantidades iniciales de mora y café, las ventas de hoy, los totales por método y el número de respuestas en **Calificación de hoy**. Graba la pantalla antes de vender. Los importes de abajo son ejemplos con la carga inicial.
- Usa solo los alias y pagos ficticios de la aplicación. Deja visible el dominio de producción al principio. En el video publicado cubre el QR privado, el enlace de seguimiento y el código de recogida completo. Para mostrar que coinciden los pedidos, deja visibles los últimos cuatro dígitos de la factura de prueba.

## Acto 1 · De casa al mostrador

| Tiempo | Qué mostrar | Voz sugerida |
| --- | --- | --- |
| 0:00–0:15 | Portada en el teléfono, un corte al mostrador y otro al tablero de cocina. | «¿Ya está mi pedido? En La Rosinelda, una heladería de Ibarra, el cliente quiere saber cuándo acercarse. El equipo necesita preparar cada pedido, controlar las ventas y saber qué queda en inventario.» |
| 0:15–0:32 | Celular y computador. Enseña el logo, una promoción, la carta y cómo llegar. Pulsa la luna para cambiar a modo oscuro. En el computador, pasa de Caja a Administración y muestra los controles de edición que tiene cada perfil. | «Desde casa puedo ver los productos y encontrar el local. Usé el logo y los colores de la heladería, y puedo cambiar el tema. Dentro del negocio, caja vende y administración controla precios y existencias.» |
| 0:32–0:55 | En el teléfono abre **Arma tu helado**. Pulsa **Vaso → Elegir sabor → Mora Andina → Continuar**. Omite las bolas extra. Pulsa **Elegir toppings → Barquillo → Añadir al pedido → Ver pedido**. Deja un instante el total en pantalla. | «Voy a salir hacia el local. Elijo un vaso con mora andina y un barquillo. La primera bola ya está incluida. Veo cuánto cuesta cada extra y reviso el total con IVA antes de confirmar.» |
| 0:55–1:24 | Acerca el mapa. Señala `sales`, `sale_items`, `payments` e `invoices`. Sigue `products` → `product_recipes` → `supplies` y muestra `sale_consumptions` e `inventory_movements`. Regresa a la misma compra. | «La web y caja comparten un backend de Next.js en Vercel. Las fotos están en Blob. En Turso, cada venta vincula productos, pago y factura. La receta indica qué descontar. Guardo el consumo original para devolver las cantidades exactas si se anula la factura, aunque cambie la receta. El servidor calcula en centavos y confirma todo en una transacción.» |
| 1:24–1:45 | Elige el alias **Mora** y **Tarjeta de prueba · rechazada**. Pulsa **Confirmar pedido de prueba**. Muestra el error y el pedido intacto. Elige **Tarjeta de prueba · aprobada**, confirma y enseña el número de comprobante. Corta a **Facturación → Intentos de Pago** con los dos intentos. | «El primer pago falla. El intento queda registrado y puedo volver a intentarlo sin armar todo otra vez. Al aprobarse el pago se emite una sola factura y se descuentan los ingredientes.» |
| 1:45–2:10 | En el celular, **Seguir mi pedido**. En el computador, **Cocina**. Localiza la misma comanda, con el sabor y el barquillo. Si aún no llegó, pulsa **Actualizar**. Muestra ambas pantallas mientras pulsas **Marcar listo** y esperas el cambio en el celular. | «Cocina recibe exactamente lo que pedí. Mientras voy al local, Rosi me muestra que está en preparación. Fíjate en el teléfono. En cuanto cocina lo marca listo, aquí aparece “Listo para retirar”. Ya sé cuándo acercarme al mostrador.» |
| 2:10–2:23 | Representa la recogida. Comprueba el código y solo entonces pulsa **Marcar entregado**. En el teléfono muestra **Entregado**, elige estrellas en **Califica tu experiencia** y pulsa **Enviar calificación**. | «Recojo mi helado y el equipo confirma la entrega. Ahora puedo calificar la experiencia desde el mismo enlace.» |

## Acto 2 · El cliente que paga en caja

| Tiempo | Qué mostrar | Voz sugerida |
| --- | --- | --- |
| 2:23–2:42 | En el móvil abre **La carta → Bebidas → Affogato de la Casa**. Pasa al **Punto de venta**. Elige el affogato y pulsa **+** una vez. Deja **Consumidor final**, pulsa **$ Fijo** y comprueba el descuento de $1. Usa **Cobrar → Efectivo**, pulsa **$10**, muestra el vuelto y confirma con **Cobrar**. | «Esta vez vine con alguien. Vimos el affogato en el teléfono y pedimos dos en caja. Aplicamos un dólar de descuento y pagamos en efectivo. Aquí se ven el IVA, el total y el vuelto.» |
| 2:42–2:56 | En la factura, muestra el nuevo número, el detalle, la forma de pago e **Imprimir**. Escanea el QR con el celular y abre **Tu pedido**. Identifica la comanda en Cocina por los cuatro últimos dígitos de la factura. Muestra los cambios de estado hasta la entrega y envía la segunda calificación. | «El comprobante también sirve para seguir un pedido hecho en el local. Escaneo el QR y Rosi me muestra el estado de estos dos cafés.» |
| 2:56–3:12 | En **Inventario → Movimientos**, señala las salidas de mora y café vinculadas a las dos facturas. Abre **Resumen de ventas → Actualizar cifras**. Compara **Ventas de hoy**, **Ventas por forma de pago** y el contador de respuestas en **Calificación de hoy**. | «Las facturas explican las salidas de mora y café. El resumen separa tarjeta y efectivo, excluye el intento rechazado y muestra cuántos clientes calificaron su visita.» |

## Acto 3 · La evidencia y la IA

| Tiempo | Qué mostrar | Voz sugerida |
| --- | --- | --- |
| 3:12–3:22 | Dos planos de cinco segundos con capturas reales. Primero, **Catálogo · Caja · Pagos · Facturas**. Después, **Inventario · Panel · Roles · Sitio público**. Mantén al pie un renglón de extras con **Armador · Cocina · QR · Calificación**. | «El jurado puede repetir ambas compras con los accesos del repositorio y seguir cada factura hasta el inventario.» |
| 3:22–3:48 | Enseña un cambio concreto en el historial de GitHub, la prueba correspondiente y su resultado. Cierra con Rosi junto al pedido entregado. | «Usé Antigravity para la primera versión y Codex para el diseño y las pruebas. Al abrir una promoción, la página perdía su posición. Con ayuda de la IA aislé la carga de la ficha y probé que al cerrarla se vuelve al mismo punto. Hoy el equipo sabe qué preparar y el cliente sabe cuándo retirar.» |

Para el cierre puedes mostrar la [prueba del carrusel](tests/offer-carousel.spec.ts) y el [historial de verificaciones](https://github.com/1Mejor2345/la-rosinelda-vibethon/actions/workflows/checks.yml). Conserva solo las frases que correspondan al trabajo y a los resultados que puedas enseñar.

## Hoja de comprobación de las ventas

Con los precios iniciales y el IVA del 15 %, estas son las cifras esperadas. Si cambió el catálogo, usa los importes de las facturas que grabes.

| Venta | Cálculo esperado | Salida de inventario |
| --- | --- | --- |
| Vaso de mora con barquillo | $1.75 + $0.40 + $0.32 de IVA = **$2.47** con tarjeta | 1 vaso, 80 ml de crema, 45 g de mora y 1 barquillo |
| Dos affogatos | 2 × $3.25 − $1.00 + $0.83 de IVA = **$6.33** en efectivo. De $10.00 se devuelven **$3.67** | 2 vasos, 170 ml de crema y 36 g de café |

Si durante la toma solo se registraron estas operaciones, el aumento del día será **$8.80**, con dos facturas vigentes adicionales y un intento rechazado. Al calificar ambas compras, **Calificación de hoy** suma dos respuestas y recalcula el promedio sobre cinco. Si hubo otras ventas, concilia por número de factura. Evita cruzar la medianoche de Ibarra entre ambas capturas.

Para que la segunda compra quepa en el tiempo previsto, recorta las esperas entre estados al editar. Conserva en cada plano el mismo identificador de comanda. Si necesitas volver a mostrar el QR, busca el número en **Facturación → Facturas → Ver / Imprimir**.

## Lista para el ensayo y la entrega

Usa esta lista para revisar el producto. El video puede concentrarse en los dos recorridos y dejar al jurado las pruebas adicionales en el [README](README.md#recorrido-de-la-venta).

| Módulo obligatorio | Comprobación pendiente antes de entregar |
| --- | --- |
| 1. Catálogo | Crear, editar y desactivar un producto de prueba con imagen, categoría, precio y receta. Comprobar que un cambio de precio llega a la caja abierta. |
| 2. Punto de venta | Verificar cantidades, descuento, subtotal, IVA configurable y total al centavo. |
| 3. Pago simulado | Revisar el vuelto, ambos resultados de tarjeta y una transferencia con referencia. Confirmar que el rechazo conserva el intento sin factura ni consumo. |
| 4. Facturación | Verificar números únicos y secuenciales. Abrir **Ver / Imprimir**. En una venta de prueba aparte, anular con motivo y contrastar la devolución de insumos y el total neto. |
| 5. Inventario | Contrastar receta, movimientos, ingreso y alerta de mínimos. Comprobar con datos de prueba que la venta se bloquea si faltan existencias. |
| 6. Panel | Conciliar ventas del día y métodos de pago. Revisar los productos más vendidos y los insumos bajos. |
| 7. Roles | Comprobar que el cajero puede vender y consultar, pero no editar precios, catálogo ni inventario. Verificar acceso completo de administración. |
| 8. Sitio promocional | Abrir sin sesión en celular y computador, comprobar carta, promociones y contacto. Recargar tras editar un producto y confirmar el cambio. |

**Extras para verificar en el ensayo**

El armador debe actualizar el total, cocina debe recibir ambas comandas y el seguimiento de cada compra debe mostrar solo sus productos. Comprueba que la calificación se habilite tras entregar y que al reabrir el QR se conserve. Si sobra tiempo, enseña el gráfico por hora o el álbum.

**Filtro de admisión y entrega** · Bases oficiales de VibeThon 2026, secciones 3 a 9.

- [ ] Grabación real en la URL de producción de Vercel, conectada a Turso. Venta completa, factura, descuento de stock y panel comprobados.
- [ ] Ocho módulos operativos. Logo SVG, paleta del Vibe Pack e interacción visibles. Contrastar los colores y la interacción con el anuncio de apertura y mostrar el cambio claro/oscuro en cámara.
- [ ] Mapa de datos legible en el README y en el video. Explicar las relaciones, la interfaz en los dos tamaños de pantalla y el uso de IA.
- [ ] GitHub público con historial progresivo y README con tecnologías, IA, mapa, pruebas y credenciales de demostración. Revisar que las claves permanezcan en variables de entorno.
- [ ] Video final en YouTube público o no listado, entre **2:00 y 4:00**. Verificar el tiempo del archivo publicado y abrir los tres enlaces sin sesión. Enviar dentro de las 72 horas desde el inicio. El video no se puede sustituir después de enviar el formulario.

La rúbrica asigna 35 puntos a funcionalidad y base de datos, 35 a interfaz y diseño responsivo, 20 al pitch y 10 al repositorio y proceso. Si necesitas recortar, acorta el montaje de extras y conserva el mapa, la venta trazable y la explicación de la IA.
