# La Rosinelda

**VibeThon 2026** · Proyecto individual de [José Luis Paladines Sánchez](https://www.linkedin.com/in/josepaladinessanchez/)

**[Probar la aplicación en Vercel](https://la-rosinelda.vercel.app/)** · **[Ver la presentación en YouTube · 3 min 59 s](https://youtu.be/qOmxyBgGzO4)** · **[Repetir las dos compras](DEMO.md)**

Vitrina y punto de venta de La Rosinelda, heladería, cafetería y frutería de Ibarra desde 1988. La carta pública y la caja comparten el catálogo. Una venta aprobada genera la factura, descuenta los ingredientes de la receta y actualiza el panel de gestión.

| Para el jurado | Dónde probarlo |
| --- | --- |
| Sitio promocional y pedidos para recoger | [Portada](https://la-rosinelda.vercel.app/) · [Tienda para recoger](https://la-rosinelda.vercel.app/carta) · [Waffle con helado](https://la-rosinelda.vercel.app/carta#producto-waffle-fresas-helado) |
| Archivo visual del local | [Entre cucharadas](https://la-rosinelda.vercel.app/galeria) · [Videos](https://la-rosinelda.vercel.app/galeria#videos) |
| Acceso por rol | [Entrada del personal](https://la-rosinelda.vercel.app/login) · Administrador `admin@rosinelda.ec` / `Admin123!` · Cajero `cajero@rosinelda.ec` / `Cajero123!` |
| Punto de venta, pago y facturación | [Caja](https://la-rosinelda.vercel.app/pos) · [Facturas](https://la-rosinelda.vercel.app/facturacion) · [Ejemplo de una venta de $6.27](#recorrido-de-la-venta) |
| Catálogo, inventario y panel | [Catálogo](https://la-rosinelda.vercel.app/admin/catalogo) · [Inventario](https://la-rosinelda.vercel.app/admin/inventario) · [Panel](https://la-rosinelda.vercel.app/admin/panel) |
| Infraestructura y pruebas | Next.js en Vercel, Turso y Vercel Blob · [Diagrama de datos](#mapa-de-la-base-de-datos) · [Pruebas locales](#comprobar-el-flujo-completo) · [Resultados de GitHub Actions](https://github.com/1Mejor2345/la-rosinelda-vibethon/actions/workflows/checks.yml) |

## Probar la aplicación

Con el catálogo inicial, la [banana split personalizada](https://youtu.be/qOmxyBgGzO4?t=51) cuesta **$10.12** y los [dos affogatos en caja](https://youtu.be/qOmxyBgGzO4?t=111) suman **$6.33** después del descuento. Ambos importes incluyen IVA. En el [panel y el inventario](https://youtu.be/qOmxyBgGzO4?t=155) se puede seguir cada venta hasta los ingredientes que consumió.

### Más funciones para probar

- **Presupuesto.** Pregúntale a Rosi «¿Qué hay por menos de $4?» o «Dos affogatos por $8». Comprueba el total con promociones e IVA y abre la ficha desde el chat. Rosi consulta el catálogo y las existencias, incluidos los ingredientes compartidos. Si preguntas por alérgenos, te ofrece consultar al equipo.
- **Retiro.** Añade un producto y abre [Tu pedido](https://la-rosinelda.vercel.app/carta#pedido). Elige **Lo antes posible** o una hora para hoy o mañana. Los turnos son cada 15 minutos, con al menos 15 minutos de anticipación, dentro del horario de Ibarra. Compara la hora en la confirmación, **Cocina** y el seguimiento.
- **Mis pedidos.** El mismo navegador guarda enlaces privados a los últimos diez pedidos web. Abre uno para retomar el seguimiento. **Borrar de este navegador** elimina los enlaces y el último comprobante local. Conserva el carrito y los pedidos vigentes.
- **Huellitas de Rosi.** En **Tu pedido**, abre **Huellitas de Rosi** y pulsa **Crear mi tarjeta gratis**. Cada compra pagada con la tarjeta vinculada suma una huella, en la web o en caja. Canjea diez por un cono sencillo o un vaso de una bola. Los extras se cobran aparte y el canje excluye el descuento manual. Guarda el código de 16 caracteres antes de desvincular la tarjeta. Sirve para recuperarla en otro dispositivo o presentarla en caja. Quien lo tenga puede gastar las huellas.

### Seguir un pedido con Rosi

1. En la tienda, confirma el pago simulado y pulsa **Seguir mi pedido**. También puedes desplegar el QR. Si compras en caja, escanea el QR impreso en el comprobante.
2. Abre **Cocina** en otra pantalla con el perfil Caja. El pedido aparece con el código web o las últimas cuatro cifras de la factura. Cuando esté preparado, pulsa **Marcar listo**. El cliente ve **Listo para retirar** y el código que debe mostrar en el local.
3. Comprueba el código, entrega el pedido y pulsa **Marcar entregado**. El mismo enlace permite calificar de una a cinco estrellas una sola vez. En **Resumen de ventas**, pulsa **Actualizar cifras** para ver el promedio y el número de calificaciones recibidas hoy en Ecuador. Una factura anulada queda fuera del cálculo.

Con la página visible, cliente y cocina consultan los cambios cada tres segundos durante la preparación y la espera de recogida. Al recuperar la conexión o volver a la pestaña, consultan de nuevo. El seguimiento funciona dentro de la página, sin solicitar permisos de notificación.

El QR es privado. Quien tenga el enlace puede ver ese pedido y enviar su única calificación tras la entrega. Evita mostrarlo en la grabación pública. Para probar con dos dispositivos usa el dominio de producción, porque un QR generado en localhost apunta al propio dispositivo. La reimpresión recupera el enlace original de cada compra nueva. Los comprobantes anteriores conservan un QR de demostración sin seguimiento.

En «Arma tu helado», elige cono, copa de vidrio, vaso para llevar o banana split con un guineo entero. Cada base incluye la primera bola. Puedes sumar hasta dos bolas extra y añadir fresas, banano en rodajas, cacao, chantilly, queso rallado o un barquillo tubular. El precio se actualiza al elegir cada ingrediente. La caja y la tienda calculan el precio y consumen las mismas recetas, incluida la primera bola.

En «Todo» aparecen primero los productos con video. En escritorio se muestran ocho especialidades por página en dos filas. Las flechas laterales y el gesto horizontal permiten pasar de página. Al abrir una ficha, el clip se reproduce sin sonido y en bucle. Usa las flechas o desliza para recorrer las fotos. Con movimiento reducido, el video espera a que pulses reproducir.

El cono sencillo incluye una bola y el doble incluye dos. En la ficha puedes elegir un sabor por bola o repetirlo. Para añadir toppings o bolas extra, «Arma tu propio cono» y «Arma tu propia copa» abren el armador con el recipiente elegido. La imagen del cono sencillo es una ilustración de una bola basada en la foto del doble. La del mocaccino procede de su video oficial.

«Pedir para recoger» abre la tienda con fotos y disponibilidad. Las fichas de la carta, las promociones y las piezas individuales del álbum añaden al mismo carrito, incluso al cambiar de idioma. En móvil, usa el botón central **Carrito** para ver el pedido y **Tienda** para regresar. **Menú** reúne el acceso del personal, el pedido, el idioma, el tema y la ubicación.

En el armador, pulsa **Ver detalle** para revisar la combinación, editar cada paso y comprobar el IVA antes de añadir el helado. En **Tu pedido** puedes practicar con la guía de Rosi sin modificar el carrito ni enviar una compra. Para confirmar el pedido de prueba, usa un alias ficticio de una palabra como «Chispa», de 2 a 24 caracteres, y un pago simulado. No introduzcas datos personales. Cocina recibe el pedido con su código de recogida.

En **Administración → Resumen de ventas**, la gráfica destaca la hora de mayor facturación en Ibarra. Toca una columna, arrastra o usa las flechas del teclado para ver el importe exacto de cada hora. El panel incluye todas las ventas vigentes de la jornada.

En «Promociones», desliza la vitrina o usa sus flechas para llevar otra oferta al centro. Desde la última puedes volver directamente a la primera. El botón bajo el producto abre su ficha. Los precios y porcentajes proceden de las ofertas vigentes del catálogo. La fresa, el arándano y el gajo de naranja del fondo proceden del documento de branding del concurso.

La burbuja de Rosi abre el chat en la portada, la tienda de recogida y el álbum. Prueba «Muéstrame la Copa Rosinelda en video», abre el clip y pregunta «¿Y cuánto cuesta?» o «¿Y dos?». Rosi usa el producto de la respuesta anterior, consulta la carta y ofrece fotos o videos disponibles. «¿Cómo llego?» abre opciones para consultar el mapa o trazar la ruta. Si hace falta consultar al equipo, el formulario recupera tu pregunta.

En «Te esperamos en Ibarra», pulsa «Explorar mapa» para acercarte al local o alejarte hasta ver Ecuador. Los botones Local, Ibarra, Imbabura y Ecuador cambian la escala. El mapa carga cartografía del propio sitio cuando lo abres. Las atribuciones y licencias están en [las fuentes del mapa](public/cartografia/fuentes.txt).

La guía de la tienda se abre desde la cabecera del chat de Rosi. Cada paso ilumina la zona que describe. Puedes avanzar tocando la zona iluminada, mirar el recorrido automático, pausarlo o salir con «Saltar» o Escape. El enlace «Personal» de la cabecera pública abre el acceso del equipo. Cada herramienta del personal tiene su propia guía. Recorrer la caja permite identificar el botón de cobro sin registrar una venta.

La carta pública también está en [inglés](https://la-rosinelda.vercel.app/en). Ambos idiomas leen el mismo catálogo de Turso. En móvil, la barra inferior da acceso a la carta, al armador de helados, a las promociones y al álbum.

Las 21 portadas, 24 fotografías y 20 clips individuales enlazan con su especialidad. Los dos montajes generales abren la tienda. Las fotos y los clips de los platos del álbum proceden del material del concurso. Las imágenes del armador son ilustraciones generadas con IA. Para la copa, el queso rallado y el banana split se tomó como referencia la presentación de los platos del álbum. El vaso para llevar, las cantidades de la receta y los precios son propuestas de demostración.

### Recorrido de la venta

1. Abre Caja en una ventana y Administración en otra sesión del navegador. Con Caja abierta, cambia el precio de un producto en `/admin/catalogo`. La caja consulta los cambios cada dos segundos mientras está visible y al recuperar el foco. Si cambian las condiciones de un pedido durante el cobro, solicita revisarlo.
2. Con los datos iniciales, agrega un Cono Artesanal Doble, elige los sabores de las dos bolas y añade un Affogato de la Casa. Con IVA incluido, el cono baja de $3.16 a $2.53 por la promoción del 20 % y el café cuesta $3.74. El total es **$6.27**. La factura desglosa $5.45 de base y $0.82 de IVA. En el teléfono, toca «Pedido» para ver el detalle.
3. En «Cobrar», elige «Tarjeta». Selecciona la tarjeta de prueba sin fondos (terminada en 0002) y confirma el importe. El intento queda registrado y el pedido permanece abierto. Pulsa «Probar otra tarjeta» para preparar la tarjeta de prueba con saldo (4242) y confirma otra vez. Revisa la referencia del pago en la factura. También puedes volver al pedido o elegir efectivo para probar el vuelto.
4. En `/facturacion` abre el comprobante e imprímelo. Comprueba el descuento de los insumos de la receta en `/admin/inventario` y el total del día por forma de pago en `/admin/panel`.
5. Como administrador, anula la factura con un motivo. Comprueba la devolución de los ingredientes y el ajuste del total neto. En `/cocina` se gestionan los pedidos vigentes.
6. Desde un celular, vuelve a la carta y comprueba que puedes consultar una promoción y encontrar la ubicación. Desde un computador, recorre la carta con el teclado.

Los pagos y comprobantes son simulados. Para la demostración usa los datos ficticios disponibles o «Consumidor final».

## Arquitectura

| Parte | Implementación |
| --- | --- |
| Interfaz | HTML semántico y CSS con React, TypeScript, Next.js 16 App Router y Tailwind CSS 4 |
| Backend y alojamiento | Rutas de API del mismo proyecto Next.js en Vercel |
| Base de datos | Turso y libSQL con transacciones de escritura y valores monetarios en centavos enteros |
| Medios | Vercel Blob aloja las fotografías, la película en dos tamaños y las expresiones de Rosi. La portada sirve su primera imagen con la aplicación y conserva copias locales de los medios. |
| Comprobantes | Número secuencial único, QR y estilos de impresión |

### Mapa de la base de datos

```mermaid
erDiagram
    menu_english {
        TEXT source_text PK
        TEXT english_text
    }
    settings {
        TEXT key PK
        TEXT value
        TEXT updated_at
    }
    users {
        INTEGER id PK
        TEXT name
        TEXT email UK
        TEXT password_hash
        TEXT role
        INTEGER active
    }
    products {
        INTEGER id PK
        TEXT slug UK
        TEXT name
        TEXT category
        INTEGER price_cents
        TEXT image_url
        INTEGER active
        INTEGER featured
    }
    supplies {
        INTEGER id PK
        TEXT code UK
        TEXT name
        TEXT unit
        REAL current_stock
        REAL min_stock
    }
    product_recipes {
        INTEGER id PK
        INTEGER product_id FK
        INTEGER supply_id FK
        REAL qty_required
    }
    promotions {
        INTEGER id PK
        TEXT title
        TEXT badge
        INTEGER discount_percent
        INTEGER product_id FK
        INTEGER active
    }
    sequences {
        TEXT name PK
        INTEGER current_value
    }
    sales {
        INTEGER id PK
        INTEGER cashier_id FK
        TEXT customer_name
        TEXT customer_id_number
        INTEGER subtotal_cents
        INTEGER discount_cents
        INTEGER tax_rate_bps
        INTEGER tax_cents
        INTEGER total_cents
        TEXT payment_method
        TEXT status
        TEXT kitchen_status
    }
    sale_items {
        INTEGER id PK
        INTEGER sale_id FK
        INTEGER product_id FK
        INTEGER quantity
        INTEGER unit_price_cents
        INTEGER line_total_cents
    }
    sale_item_offers {
        INTEGER sale_item_id PK, FK
        INTEGER list_unit_price_cents
        INTEGER discount_percent
    }
    sale_consumptions {
        INTEGER id PK
        INTEGER sale_id FK
        INTEGER supply_id FK
        REAL qty_consumed
    }
    payments {
        INTEGER id PK
        INTEGER sale_id FK
        INTEGER cashier_id FK
        TEXT method
        INTEGER amount_cents
        INTEGER received_cents
        INTEGER change_cents
        TEXT reference
        TEXT status
        TEXT rejection_reason
    }
    checkout_attempts {
        INTEGER cashier_id PK, FK
        TEXT attempt_key PK
        TEXT signature
        INTEGER http_status
        TEXT result
    }
    invoices {
        INTEGER id PK
        TEXT invoice_number UK
        INTEGER sale_id FK
        INTEGER total_cents
        TEXT status
        TEXT void_reason
        INTEGER voided_by FK
    }
    inventory_movements {
        INTEGER id PK
        INTEGER supply_id FK
        TEXT movement_type
        REAL qty_delta
        REAL stock_before
        REAL stock_after
        INTEGER invoice_id FK
        INTEGER user_id FK
    }

    support_tickets {
        INTEGER id PK
        TEXT subject
        TEXT status
        TEXT created_at
    }

    product_videos {
        INTEGER product_id PK, FK
        TEXT url
    }
    products ||--o| product_videos : "presenta"
    product_gallery_media {
        INTEGER product_id PK, FK
        INTEGER position PK
        TEXT kind
        TEXT url
    }
    products ||--o{ product_gallery_media : "tiene"
    products ||--o{ product_recipes : "consume"
    supplies ||--o{ product_recipes : "compone"
    products |o--o{ promotions : "destaca"
    users ||--o{ sales : "registra"
    sales ||--|{ sale_items : "detalla"
    products ||--o{ sale_items : "aparece_en"
    sale_items ||--o| sale_item_offers : "conserva_oferta_aplicada"
    sales ||--o{ sale_consumptions : "snapshot_insumos"
    supplies ||--o{ sale_consumptions : "descontado"
    sales |o--o{ payments : "cierra"
    users ||--o{ payments : "intenta"
    users ||--o{ checkout_attempts : "confirma"
    sales ||--|| invoices : "emite"
    pickup_orders {
        INTEGER sale_id PK, FK
        TEXT pickup_code UK
    }
    sales ||--o| pickup_orders : "identifica_recogida"
    pickup_schedule {
        INTEGER sale_id PK, FK
        TEXT pickup_at
    }
    sales ||--o| pickup_schedule : "programa_retiro"
    rosi_stamps {
        INTEGER sale_id PK, FK
        TEXT card_hash
        INTEGER earned
        INTEGER spent
        INTEGER reward_cents
    }
    sales ||--o| rosi_stamps : "registra_huellas"
    order_tracking {
        INTEGER sale_id PK, FK
        TEXT token UK
        INTEGER rating
        TEXT rated_at
    }
    sales ||--o| order_tracking : "permite_seguimiento"
    supplies ||--o{ inventory_movements : "traza"
    invoices |o--o{ inventory_movements : "origina"
    users |o--o{ inventory_movements : "registra"
    users |o--o{ invoices : "anula"
```

`order_tracking` vincula cada venta nueva con una clave aleatoria y su calificación. El navegador obtiene la clave del fragmento del enlace y la envía en la cabecera de autorización a `/api/tracking`. La consulta devuelve el código, el estado de `sales`, los productos, la calificación y, si se programó, la hora de `pickup_schedule`. Omite datos de pago, identidad y notas libres de caja. Al calificar, una sola escritura comprueba que la venta esté vigente, entregada y sin voto previo.

`rosi_stamps` guarda un movimiento por venta vinculada y el hash SHA-256 del código de la tarjeta. El código se conserva en el navegador del cliente, sin crear una cuenta. El saldo suma las huellas ganadas y resta las canjeadas solo en ventas vigentes. Anular una factura revierte ambos efectos.

Si coinciden varias ofertas de producto, se aplica el mayor porcentaje vigente. La caja redondea el precio unitario en oferta al centavo y luego multiplica por la cantidad. Un descuento adicional del cajero se aplica sobre el subtotal resultante antes del IVA. La factura conserva el importe cobrado y los datos de la oferta aunque luego cambie la carta. La revisión del catálogo en `settings` se actualiza dentro de la misma transacción que modifica los datos de caja.

El servidor calcula el IVA y los descuentos en centavos. En una sola transacción registra la venta, sus líneas, el pago aprobado, el siguiente número de factura y los movimientos de inventario. Un intento de tarjeta rechazado se conserva en `payments` con `sale_id` vacío. La anulación repone las cantidades guardadas en `sale_consumptions`, incluso si el administrador cambió la receta después de cobrar.

`checkout_attempts` conserva el resultado de cada solicitud de cobro por cajero y clave de intento. Si la red falla después de procesarla, repetir la misma solicitud recupera su resultado sin cobrar dos veces. `settings` guarda el IVA y los datos editables del local. `sequences` conserva el correlativo de facturación y `support_tickets` las consultas. [Esquema completo](src/db/schema.ts)

`menu_english` guarda el texto español y su traducción. Cuando se cambia un nombre o una descripción, la carta inglesa muestra el texto nuevo en español hasta que se añada su traducción. Los enlaces de contacto se cargan desde `settings`. El directorio municipal identifica el Facebook del local, que a su vez publica el correo y el enlace a Instagram. [Turismo de Ibarra](https://visitibarra.ec/servicios_detalle.php?id=148) · [Facebook del local](https://www.facebook.com/rosineldaec)

## Identidad visual y uso de IA

La carpeta local `recursos_oficiales_concurso/` conserva las bases, el documento de branding, la guía visual, el logo vectorial y Myriad Pro Bold. El álbum público recoge las 21 piezas de «Artes fotográficos», las 24 fotografías únicas de producto y los 22 videos. Cada pieza enlaza al original. [Material original de La Rosinelda](https://drive.google.com/drive/folders/1WhP_0C_lXEAQc6H4IK0sZdtAuNAv_fCa)

Las bases del VibeThon dejan libre el diseño de los ocho módulos (p. 2). El Vibe Pack pide aplicar la identidad suministrada y mostrar una interacción en la aplicación y en el pitch (p. 3). La guía específica de la heladería detalla los siete tonos de su logo, Myriad Pro y Open Sans como respaldo (pp. 1–2). La firma horizontal procede de la sección 05 del manual de marca. En la cabecera y el pie se usa la variante con letras blancas que aparece sobre fucsia en la portada del manual.

| Marrón | Marrón claro | Beige | Rojo | Amarillo | Celeste | Blanco |
| --- | --- | --- | --- | --- | --- | --- |
| `#61340E` | `#875C38` | `#D9C090` | `#BB1F34` | `#FBD356` | `#7DCBE3` | `#FFFFFF` |

Myriad Pro Bold se usa en titulares y Open Sans en texto de lectura y etiquetas del mapa. La navegación pública y el botón de Ayuda llevan el rojo oficial del logo. El pie y la barra lateral del personal usan el marrón oficial. El documento de branding incluye una paleta de merchandising con fucsia `#E81F76` y especifica Harrington para la identidad gráfica. Las portadas del álbum conservan la tipografía, los colores y el encuadre de los artes entregados.

El álbum reúne [20 videos individuales y dos montajes completos](https://drive.google.com/drive/folders/1JyISBocBttEAw_zro25TZTreVhTd1mZP), uno horizontal y otro vertical. Los videos se sirven desde Vercel Blob con respaldo local y se descargan al abrir el reproductor. Dieciséis clips también están en las fichas de los productos correspondientes de la carta. Para vincularlos en una base que ya tiene catálogo, ejecuta `npm run db:seed -- --product-videos`.

Las fichas de la Copa Tropical, el Banana Split y el Heladito de Palo incluyen una segunda fotografía oficial. Para incorporar estas vistas a una base existente, ejecuta `npm run db:seed -- --gallery-photos`.

La portada alterna cuatro fotografías. Pulsa una para ver los ingredientes sobre la imagen, consultar el precio con IVA y añadir la especialidad al pedido. **Videos** recorre trece clips sin sonido. El carrusel de fotos respeta la preferencia de movimiento reducido. El concurso incluye el constructor entre las ideas opcionales (p. 5).

La primera implementación con Antigravity aportó la base de la aplicación, módulos de gestión y recursos creados con IA para los productos sin fotografía. Codex implementó el rediseño, la edición de los videos originales y las mejoras de caja. Las ocho expresiones de Rosi proceden de la lámina de la gatita de helado aportada por el autor del proyecto. En la web guían la atención hacia los controles de la carta, la caja y la administración. Las skills `frontend-design`, `accessibility` y `web-design-guidelines` orientaron el diseño y las pruebas.

## Ejecutar en local

Instala las dependencias con `npm ci`. Para trabajar con una base local, configura `TURSO_DATABASE_URL=file:local-dev.db` en `.env.local`, en la raíz del proyecto. Para la sesión, genera una clave con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y guárdala como `SESSION_SECRET` en el mismo archivo.

```sh
npm run db:seed
npm run dev
```

Abre [la web local](http://localhost:3000/). La carga inicial crea usuarios de demostración, catálogo, recetas, insumos y movimientos de ejemplo.

### Comprobar el flujo completo

Estos comandos prueban la compilación de producción con Node.js 24 y las dependencias instaladas mediante `npm ci`.

```sh
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright crea una base libSQL de prueba en `.next/`, la carga con los datos iniciales y arranca la compilación de producción en el puerto 3278. Cada ejecución usa una base nueva. La suite recorre las API de catálogo, permisos, cobros, facturas, inventario y panel. También comprueba que dos cajas no puedan vender la última porción dos veces ni duplicar una factura al reintentar un cobro. En Chromium comprueba las ofertas en ambos idiomas, el cobro desde un teléfono y el cambio de precio entre dos sesiones. Las comprobaciones de accesibilidad incluyen el formulario de cobro y el panel en modo oscuro.

GitHub Actions ejecuta la misma suite en cada solicitud de integración y en cada actualización de `main`. Para ejecutar únicamente las pruebas de API sobre un servidor de pruebas que ya esté abierto, usa `npm run verify`. Puedes indicar su dirección con `VERIFY_URL`. Por defecto se utiliza `http://127.0.0.1:3099`.

Tras superar las pruebas en `main`, GitHub Actions inicia tres máquinas nuevas. Cada una ejecuta primero una visita móvil a producción y después una de escritorio, con un perfil nuevo de Chrome en cada visita. Lighthouse 13.8.0 publica los resultados individuales y guarda los informes HTML y JSON en los artefactos `lighthouse-production-1`, `-2` y `-3`.

## Infraestructura del concurso

El [sitemap XML](https://la-rosinelda.vercel.app/sitemap.xml) enumera la portada, la carta completa y el álbum en español e inglés. La carta entrega productos, precios y descripciones en el HTML. [Carta en español](https://la-rosinelda.vercel.app/carta) · [Carta en inglés](https://la-rosinelda.vercel.app/en/menu)

La propiedad de Google Search Console usa el prefijo de URL `https://la-rosinelda.vercel.app/`. El archivo de verificación en `public/` y la etiqueta en la portada permiten acreditar y conservar la propiedad. En Search Console, el informe «Sitemaps» permite enviar `sitemap.xml` y «Inspección de URLs» muestra si Google ya ha indexado una página. [Ayuda de Google sobre verificación](https://support.google.com/webmasters/answer/9008080?hl=es)

El proyecto de Vercel utiliza el repositorio de GitHub y la base remota de Turso. Configura `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `SESSION_SECRET` y `BLOB_READ_WRITE_TOKEN` en las variables de entorno del proyecto de Vercel. Para una base nueva, ejecuta la carga inicial con las variables de esa base. Las claves pertenecen al entorno del servidor.

Para incorporar la carta de recogida a una instalación existente, ejecuta `npm run blob:upload -- --missing` y después `npm run db:seed -- --pickup-menu`. Esta migración añade las especialidades y sus recetas y conserva las existencias de los insumos ya creados.

Para actualizar los conos de una instalación anterior, ejecuta `npm run db:seed -- --cone-flavors` después de subir las imágenes. La caja descontará las bolas a partir de los sabores elegidos. La migración reconoce las recetas y fotos originales y conserva las que editó el personal.

Para añadir el vaso, el banana split personalizable, el queso y el barquillo al armador de una instalación existente, ejecuta `npm run blob:upload -- --missing` y después `npm run db:seed -- --sundae-options`.

Las bases del VibeThon piden el repositorio público con historial, la URL de producción y un vídeo de YouTube de **2 a 4 minutos**, grabado en la URL de producción. En el vídeo se presenta la heladería, se muestran la vista móvil y la de escritorio, se explica el mapa de datos y se completa una venta hasta comprobar la factura, el inventario y los totales del panel. El cierre se cuenta desde el stream de inauguración, a las 72 horas.
