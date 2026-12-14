<h1 align="center">La Rosinelda</h1>

<p align="center">
  <strong>Heladería · Frutería · Cafetería</strong> &nbsp;·&nbsp; Ibarra, Ecuador &nbsp;·&nbsp; Desde 1988<br>
  VibeThon 2026 &nbsp;·&nbsp; Proyecto individual de <a href="https://www.linkedin.com/in/josepaladinessanchez/">José Luis Paladines Sánchez</a>
</p>

<p align="center">
  <a href="https://la-rosinelda.vercel.app/"><strong>🍨 Probar la app</strong></a> &nbsp; · &nbsp;
  <a href="https://youtu.be/qOmxyBgGzO4"><strong>▶ Ver el pitch · 3:59</strong></a> &nbsp; · &nbsp;
  <a href="DEMO.md"><strong>Guía del jurado</strong></a> &nbsp; · &nbsp;
  <a href="https://la-rosinelda.vercel.app/login"><strong>Entrar como personal</strong></a>
</p>

<p align="center">
  <a href="https://la-rosinelda.vercel.app/carta?producto=banana-split"><img src="public/images/products/banana_split.webp" width="32%" alt="Abrir la ficha del Banana Split"></a>
  <a href="https://la-rosinelda.vercel.app/carta?producto=copa-rosinelda"><img src="public/images/products/copa_rosinelda.webp" width="32%" alt="Abrir la ficha de la Copa Rosinelda"></a>
  <a href="https://la-rosinelda.vercel.app/carta?producto=affogato-rosinelda"><img src="public/images/products/affogato.webp" width="32%" alt="Abrir la ficha del Affogato de la Casa"></a>
</p>

**Dos affogatos, 36 g de café, una sola factura.** La tienda en línea y la caja comparten catálogo y recetas. Cuando se aprueba un pago, la aplicación emite la factura, descuenta los ingredientes y actualiza las ventas del día.

| Accesos rápidos | Enlaces |
| --- | --- |
| **Tienda** | [Carta](https://la-rosinelda.vercel.app/carta) · [Arma tu helado](https://la-rosinelda.vercel.app/#arma-tu-helado) · [Promociones](https://la-rosinelda.vercel.app/#promociones) · [Álbum](https://la-rosinelda.vercel.app/galeria) · [Cómo llegar](https://la-rosinelda.vercel.app/#contacto) · [English](https://la-rosinelda.vercel.app/en/menu) |
| **Personal** | [Credenciales](#probar-la-aplicación) · [Caja](https://la-rosinelda.vercel.app/pos) · [Cocina](https://la-rosinelda.vercel.app/cocina) · [Facturas](https://la-rosinelda.vercel.app/facturacion) · [Catálogo](https://la-rosinelda.vercel.app/admin/catalogo) · [Inventario](https://la-rosinelda.vercel.app/admin/inventario) · [Panel](https://la-rosinelda.vercel.app/admin/panel) |
| **Concurso** | [Entregables](#entrega-del-vibethon-2026) · [8 módulos](#ocho-módulos-obligatorios) · [Venta completa](#recorrido-de-la-venta) · [Vibe Pack](#vibe-pack) · [Extras](#más-funciones-para-probar) |
| **Desarrollo** | [Stack](#arquitectura) · [Mapa de datos](#mapa-de-la-base-de-datos) · [Uso de IA](#identidad-visual-y-uso-de-ia) · [Instalación](#ejecutar-en-local) · [Pruebas](#comprobar-el-flujo-completo) · [Historial](https://github.com/1Mejor2345/la-rosinelda-vibethon/commits/main/) |

## Probar la aplicación

Entra a [Personal](https://la-rosinelda.vercel.app/login) y pulsa **Caja** o **Administración** para iniciar sesión con un toque. Para comparar los dos roles a la vez, abre uno en una ventana privada. La [tienda](https://la-rosinelda.vercel.app/carta) se puede usar sin cuenta desde el celular.

| Perfil | Correo y contraseña de demostración |
| --- | --- |
| **Caja** | `cajero@rosinelda.ec` <br> `Cajero123!` |
| **Admin** | `admin@rosinelda.ec` <br> `Admin123!` |

> [!IMPORTANT]
> Los pagos son simulados y las facturas son comprobantes internos sin conexión con el SRI. Usa **Consumidor final**, las tarjetas de prueba o un alias ficticio como **Chispa**. Evita introducir datos personales o bancarios reales. La demo comparte precios, existencias y ventas entre visitantes.

### Recorrido de la venta

Repite la [venta de caja del minuto 01:51](https://youtu.be/qOmxyBgGzO4?t=111) con el catálogo inicial. Antes de cobrar, anota el total del día en el [panel](https://la-rosinelda.vercel.app/admin/panel).

1. **Arma el pedido.** En [Caja](https://la-rosinelda.vercel.app/pos), añade dos **Affogatos de la Casa** a $3.25 cada uno. En descuentos elige **$ Fijo** y resta $1.00. La base queda en $5.50 y el IVA del 15 % se redondea a $0.83.
2. **Cobra $6.33.** Elige efectivo e ingresa $10.00. La caja calcula **$3.67 de vuelto**. Anota el número de la [factura](https://la-rosinelda.vercel.app/facturacion) y pulsa **Ver / Imprimir** para revisar el detalle y el QR.
3. **Comprueba la receta.** Busca el mismo número en [Inventario → Movimientos](https://la-rosinelda.vercel.app/admin/inventario). Deben salir **36 g de café, 170 ml de base de crema y 2 vasos**. [Ver los movimientos en el video](https://youtu.be/qOmxyBgGzO4?t=155).
4. **Concilia el efectivo.** En [Resumen de ventas](https://la-rosinelda.vercel.app/admin/panel), pulsa **Actualizar cifras**. La venta aporta $6.33 al total y al efectivo. Para probar la devolución, anula solo tu factura como administrador, indica un motivo y revisa la reposición y el ajuste del panel.

> [!TIP]
> La [banana split del celular](https://youtu.be/qOmxyBgGzO4?t=51) cuesta **$10.12**. Junto con los dos cafés suma **$16.45**. El [panel del video](https://youtu.be/qOmxyBgGzO4?t=161) marca $38.13 porque incluye otras dos ventas de ese día. La [guía paso a paso](DEMO.md) detalla ambas compras.

<details>
<summary><strong>Probar una tarjeta rechazada, otra aprobada y una transferencia</strong></summary>

Con los precios iniciales, añade un **Cono Artesanal Doble** con dos sabores y un **Affogato de la Casa**. El cono tiene un 20 % de descuento. La factura debe mostrar $5.45 de base y $0.82 de IVA, en total **$6.27**.

- En **Cobrar → Tarjeta**, elige **Sin fondos** (`0002`). Se guarda el rechazo y el pedido sigue abierto, sin factura ni salida de inventario.
- Pulsa **Probar otra tarjeta** y confirma **Con saldo** (`4242`). Revisa la referencia del pago y la única factura emitida.
- En otra venta elige **Transferencia** y escribe una referencia ficticia de al menos cuatro caracteres, por ejemplo `DEMO-1234`. Comprueba el importe por forma de pago en el panel.

</details>

## Entrega del VibeThon 2026

Reto individual de **72 horas** organizado por **IEEE Computer Society UTN SBC**. Las bases piden una sola aplicación adaptable a celular y computador, con gestión del local y sitio promocional. El plazo de entrega se cuenta desde el inicio del stream inaugural.

| Entregable | Dónde revisarlo |
| --- | --- |
| Repositorio público con historial | [GitHub](https://github.com/1Mejor2345/la-rosinelda-vibethon) · [Commits](https://github.com/1Mejor2345/la-rosinelda-vibethon/commits/main/) · [Pruebas automáticas](https://github.com/1Mejor2345/la-rosinelda-vibethon/actions/workflows/checks.yml) |
| Aplicación en producción sobre Turso | [la-rosinelda.vercel.app](https://la-rosinelda.vercel.app/) · [Datos y transacciones](#mapa-de-la-base-de-datos) |
| Pitch de 2 a 4 minutos grabado en producción | [YouTube · 3 min 59 s](https://youtu.be/qOmxyBgGzO4) · [Guía para repetir la demo](DEMO.md) |

**Capítulos del pitch** · [00:00 El local y la interfaz en celular y computador](https://youtu.be/qOmxyBgGzO4) · [00:51 Armador](https://youtu.be/qOmxyBgGzO4?t=51) · [01:11 Pago](https://youtu.be/qOmxyBgGzO4?t=71) · [01:25 Cocina](https://youtu.be/qOmxyBgGzO4?t=85) · [01:51 Caja](https://youtu.be/qOmxyBgGzO4?t=111) · [02:22 Factura](https://youtu.be/qOmxyBgGzO4?t=142) · [02:35 Inventario y panel](https://youtu.be/qOmxyBgGzO4?t=155) · [03:02 Mapa de datos](https://youtu.be/qOmxyBgGzO4?t=182) · [03:29 IA y pruebas](https://youtu.be/qOmxyBgGzO4?t=209)

### Ocho módulos obligatorios

| Módulo | Qué comprobar en la aplicación |
| --- | --- |
| **1 · [Catálogo](https://la-rosinelda.vercel.app/admin/catalogo)** | Crea, edita y desactiva un producto de prueba con imagen, categoría, precio y receta. Hay sabores, conos, copas, toppings y bebidas. Cambia el precio con Caja abierta en otra sesión. La caja visible consulta cambios cada dos segundos y al recuperar el foco. |
| **2 · [Punto de venta](https://la-rosinelda.vercel.app/pos)** | Modifica cantidades, aplica un descuento fijo o porcentual y comprueba subtotal, IVA y total al centavo. Administración puede cambiar el IVA en el panel. El valor inicial es 15 %. |
| **3 · [Pago simulado](https://la-rosinelda.vercel.app/pos)** | Prueba efectivo con vuelto, tarjeta y transferencia con referencia. Cada intento de pago aprobado o rechazado queda registrado. Solo la aprobación cierra la venta. |
| **4 · [Facturación](https://la-rosinelda.vercel.app/facturacion)** | Comprueba el número secuencial único, cliente o consumidor final, líneas, subtotal, IVA, total y método de pago. Consulta, imprime o anula con motivo y verifica la devolución de insumos. |
| **5 · [Inventario](https://la-rosinelda.vercel.app/admin/inventario)** | Compara stock actual y mínimo, registra un ingreso y revisa alertas e historial. Cada receta define cantidades para la salida automática. Si falta un ingrediente, se bloquea la venta. |
| **6 · [Panel de gestión](https://la-rosinelda.vercel.app/admin/panel)** | Contrasta las ventas vigentes de la jornada en Ibarra con el desglose por forma de pago, los productos más vendidos y los insumos bajos. |
| **7 · [Acceso por rol](https://la-rosinelda.vercel.app/login)** | El administrador tiene acceso completo. El cajero vende, gestiona cocina y consulta facturas e inventario. La edición de catálogo, precios y existencias está reservada a administración. |
| **8 · [Sitio promocional](https://la-rosinelda.vercel.app/)** | Sin iniciar sesión, recorre la presentación del local, carta, promociones y contacto. Edita un producto o promoción en administración y recarga la página pública para ver el cambio. |

### Vibe Pack

<img align="right" src="public/brand/rosi-saludo.webp" width="88" alt="Rosi, la gatita de la heladería, saluda">

- **Identidad visual.** El [logotipo SVG](public/brand/rosinelda_logo_Color.svg), la [firma horizontal](public/brand/rosinelda-firma.svg) y los colores de la marca unen la tienda y las pantallas del personal. El rojo identifica las acciones de la tienda y el marrón enmarca la navegación del personal. [Ver paleta y tipografías](#identidad-visual-y-uso-de-ia).
- **Interacción.** En la [portada](https://la-rosinelda.vercel.app/) cambia entre **Claro** y **Oscuro**. En celular, abre **Menú** para encontrar el control. Toca la foto de una especialidad para revelar ingredientes, precio y la opción de añadirla. [Ver el inicio del pitch](https://youtu.be/qOmxyBgGzO4).

<details>
<summary><strong>Cómo revisar los 100 puntos de la rúbrica</strong></summary>

| Criterio y peso | Evidencia |
| --- | --- |
| **35 puntos** · Funcionalidad y base de datos | [Venta completa](#recorrido-de-la-venta), [modelo de datos](#mapa-de-la-base-de-datos) y [prueba de dos cajas simultáneas](tests/checkout-concurrency.spec.ts) |
| **35 puntos** · UI/UX y diseño responsivo | [Vibe Pack](#vibe-pack), [tienda y caja en Chromium](tests/shop-and-till.spec.ts), [navegación móvil](tests/mobile-menu.spec.ts) y [Lighthouse](#rendimiento-en-producción) |
| **20 puntos** · Pitch | [Demostración en producción](https://youtu.be/qOmxyBgGzO4), [decisiones técnicas](https://youtu.be/qOmxyBgGzO4?t=182) y [uso de IA](https://youtu.be/qOmxyBgGzO4?t=209) |
| **10 puntos** · Repositorio y proceso | [Historial progresivo](https://github.com/1Mejor2345/la-rosinelda-vibethon/commits/main/), [código](src) e [instrucciones locales](#ejecutar-en-local) |

</details>

## Más funciones para probar

### Ideas opcionales de las bases

| Idea del anexo | Dónde probarla |
| --- | --- |
| **Constructor paso a paso** | En [Arma tu helado](https://la-rosinelda.vercel.app/#arma-tu-helado), elige cono, copa, vaso o banana split. La primera bola está incluida. Añade hasta dos más y elige toppings. **Ver detalle** permite editar la combinación y consultar el precio con IVA en vivo. |
| **Caja táctil** | En una tablet o un teléfono, toca los productos en [Caja](https://la-rosinelda.vercel.app/pos), ajusta cantidades y abre **Pedido** en la vista compacta. Al cobrar en efectivo puedes elegir un billete o el importe exacto. |
| **Carga y errores** | Las [pantallas del personal](src/components/StaffLoading.tsx) muestran esqueletos de carga. Si cambia un precio durante el cobro, la caja pide revisar el pedido. Si se interrumpe la conexión, permite comprobar el intento. |
| **Helado del día** | El **Favorito de hoy** es el producto disponible con más unidades vendidas en la jornada. Si aún no hay ventas aptas, la [carta](https://la-rosinelda.vercel.app/#catalogo) muestra **De la casa**. En el armador, **Sabor de la semana** cuenta las bolas vendidas en los últimos siete días. |
| **Ticket con QR** | En [Facturas](https://la-rosinelda.vercel.app/facturacion), imprime un comprobante nuevo y escanea el QR para seguir la compra desde el celular. La reimpresión conserva el enlace. |
| **Pantalla de cocina** | En [Cocina](https://la-rosinelda.vercel.app/cocina), pasa un pedido de **En preparación** a **Listo para retirar** y luego a **Entregado**. El cliente ve el cambio desde su enlace. |
| **Reposición sugerida** | Si un insumo alcanza el mínimo o queda por debajo, [Inventario](https://la-rosinelda.vercel.app/admin/inventario) indica cuánto pedir para volver al doble del mínimo. |
| **Huellitas de Rosi** | En [Tu pedido](https://la-rosinelda.vercel.app/carta#pedido), pulsa **Crear mi tarjeta gratis**. Cada compra pagada con la tarjeta vinculada suma una huella en tienda o caja. Canjea diez por un cono sencillo o vaso de una bola. Los extras se cobran aparte. |
| **Ventas por hora y por sabor** | El [panel](https://la-rosinelda.vercel.app/admin/panel) grafica ventas por hora y ordena los productos más vendidos. Toca una columna o usa las flechas para consultar el importe. Los sabores se usan en la [recomendación semanal](tests/sabor-semana.spec.ts). El panel no incluye una gráfica independiente por sabor. |

### Seguir un pedido con Rosi

1. **Programa el retiro.** En [Tu pedido](https://la-rosinelda.vercel.app/carta#pedido), elige **Lo antes posible** o un turno de hoy o mañana. Los turnos se ofrecen cada 15 minutos, con al menos 15 minutos de anticipación dentro del horario de Ibarra.
2. **Sigue la preparación.** Confirma el pago simulado y pulsa **Seguir mi pedido**. En otra pantalla, entra a Cocina con el perfil Caja, compara el código y la hora y pulsa **Marcar listo**. Mientras el pedido está pendiente y las páginas están visibles, ambas consultan los cambios cada tres segundos.
3. **Entrega y califica.** Verifica el código y pulsa **Marcar entregado**. El cliente puede dar de una a cinco estrellas una sola vez. Al actualizar el panel aparecen el promedio y la cantidad de calificaciones del día para ventas vigentes.

<details>
<summary><strong>Recuperar pedidos y guardar la tarjeta de huellas</strong></summary>

- **Mis pedidos** conserva en el navegador los enlaces de los diez últimos pedidos web. **Borrar de este navegador** quita esos enlaces y el último comprobante local. El carrito y los pedidos siguen vigentes.
- El **QR es privado**. Quien tenga el enlace puede ver ese pedido y calificarlo tras la entrega. Para probar con dos dispositivos usa la URL de producción. Los comprobantes antiguos que preceden al seguimiento conservan un QR de demostración.
- Guarda el **código de 16 caracteres** de Huellitas antes de desvincular la tarjeta. Permite recuperarla en otro dispositivo, presentarla en caja y gastar las huellas. El canje excluye el descuento manual. Una anulación revierte tanto las huellas obtenidas como las canjeadas.

</details>

<details>
<summary><strong>Más extras · Chat, recorridos guiados, álbum, mapa e idiomas</strong></summary>

- **Rosi y tu presupuesto.** Pregunta «¿Dos affogatos por $8?». Rosi consulta precios, ofertas, IVA y existencias, incluidos los ingredientes compartidos. Prueba «Muéstrame la Copa Rosinelda en video» y luego «¿Y cuánto cuesta?». Las consultas sobre alérgenos se derivan al equipo mediante un formulario.
- **Guías interactivas.** Abre la guía desde el chat de la tienda. Avanza tocando la zona iluminada o usa el recorrido automático. Puedes pausar o salir con Escape. El personal puede practicar el cobro con su guía sin registrar una venta.
- **Un carrito en dos idiomas.** Añade un [waffle](https://la-rosinelda.vercel.app/carta?producto=waffle-fresas-helado) desde su ficha, cambia a [inglés](https://la-rosinelda.vercel.app/en) y abre el pedido. La carta, las promociones y el [álbum](https://la-rosinelda.vercel.app/galeria) comparten el carrito. **Compartir producto** permite copiar el enlace de la ficha o compartirlo por WhatsApp sin incluir el pedido.
- **Fotos y video.** Abre una ficha para recorrer las imágenes con flechas o gestos. Con movimiento reducido el video espera a que pulses reproducir. En los conos puedes elegir un sabor por bola o repetirlo.
- **Mapa de Ibarra.** En [Te esperamos en Ibarra](https://la-rosinelda.vercel.app/#contacto), pulsa **Explorar mapa**. Los controles cambian la escala entre el local, la ciudad, Imbabura y Ecuador. La web sirve su propia [cartografía](public/cartografia/fuentes.txt).

</details>

## Arquitectura

La tienda, la caja y la administración se despliegan en **un solo proyecto de Vercel**. Los datos de negocio se consultan en Turso a través del backend propio. El navegador nunca decide cuánto cobrar.

| Capa | Implementación |
| --- | --- |
| Interfaz | [Next.js 16 con App Router](src/app), React, TypeScript, HTML semántico y Tailwind CSS 4. |
| Backend | [Rutas de API](src/app/api) del mismo proyecto. [Caja](src/app/api/sales/route.ts) y [pedidos web](src/app/api/pickup/route.ts) comparten la [lógica de cobro](src/lib/checkout.ts). |
| Datos | [Turso y libSQL](src/db/client.ts) con esquema propio y transacciones de escritura. Los [cálculos de dinero](src/lib/money.ts) usan centavos enteros. |
| Multimedia | Vercel Blob para imágenes del catálogo, fotografías, videos y expresiones de Rosi. La portada sirve su primera imagen desde la aplicación y hay copias locales en [public](public). |
| Verificación | [Playwright y axe](tests) en Chromium, [GitHub Actions](.github/workflows/checks.yml) y Lighthouse sobre la URL de producción. |

### Mapa de la base de datos

[Ver la explicación del pitch · 03:02](https://youtu.be/qOmxyBgGzO4?t=182) · [Esquema SQL](src/db/schema.ts) · [Traducciones](src/db/menu-english.ts)

La tabla `sales` conecta la compra con el pago y la factura. `product_recipes` indica qué requiere un producto. `sale_consumptions` conserva lo que se usó en esa venta para poder devolver la cantidad exacta aunque la receta cambie.

```mermaid
erDiagram
    users ||--o{ sales : registra
    sales ||--|{ sale_items : contiene
    products ||--o{ sale_items : figura_en
    products ||--o{ product_recipes : requiere
    supplies ||--o{ product_recipes : compone
    sales |o--o{ payments : vincula
    sales ||--|| invoices : genera
    sales ||--o{ sale_consumptions : consume
    supplies ||--o{ sale_consumptions : identifica
    invoices |o--o{ inventory_movements : origina
    supplies ||--o{ inventory_movements : registra
```

<details>
<summary><strong>Ver las 23 tablas con sus claves y relaciones</strong></summary>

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

</details>

### Qué pasa al cobrar

- **Precio.** Se aplica la mayor promoción vigente por producto. El servidor redondea el precio unitario al centavo, multiplica por la cantidad, resta el descuento de caja y calcula el IVA una vez sobre la base total. La factura conserva el detalle de la oferta aplicada.
- **Aprobación.** Una única [transacción de escritura](src/lib/checkout.ts) guarda venta, líneas, pago, siguiente número de factura y movimientos de inventario. Si falla una escritura, se revierte la operación. Una tarjeta rechazada deja un intento en `payments` con `sale_id` vacío.
- **Reintento.** `checkout_attempts` vincula al cajero y la clave del intento con la solicitud y su resultado. Si se corta la conexión, repetir la misma solicitud recupera el resultado sin volver a cobrar.
- **Anulación.** El [servicio de facturas](src/app/api/invoices) registra el motivo y el responsable, repone los consumos originales y excluye la venta del [resumen diario](src/lib/dashboard.ts).

<details>
<summary><strong>Seguimiento, privacidad y datos auxiliares</strong></summary>

- `pickup_orders` identifica la recogida y `pickup_schedule` guarda la hora elegida. Para consultar [el seguimiento](src/app/api/tracking/route.ts), el navegador envía la clave privada del enlace en la cabecera de autorización. La respuesta omite identidad, pagos y notas libres. Solo se acepta un voto tras la entrega de una venta vigente.
- `rosi_stamps` guarda el hash SHA-256 del código de la tarjeta y el movimiento por venta. El [saldo](src/db/loyalty.ts) suma huellas ganadas y resta canjes de ventas vigentes.
- `settings` guarda el IVA, los datos del local y la revisión del catálogo. La revisión cambia junto con los datos que consulta Caja. `sequences` conserva el correlativo de facturas y `support_tickets` las consultas al equipo.
- `menu_english` vincula cada texto español a su traducción. Si se edita un nombre o descripción, la carta inglesa muestra el nuevo texto en español hasta que se traduzca.

</details>

## Identidad visual y uso de IA

La guía de marca y el [material del local](https://drive.google.com/drive/folders/1WhP_0C_lXEAQc6H4IK0sZdtAuNAv_fCa) orientaron el diseño. Los titulares usan **Myriad Pro Bold** y el texto de lectura usa **Open Sans**. La firma horizontal procede de la sección 05 del manual. La guía visual específica de la heladería define estos siete tonos del logo.

- Marrón `#61340E` · Marrón claro `#875C38` · Beige `#D9C090` · Blanco `#FFFFFF`
- Rojo `#BB1F34` · Amarillo `#FBD356` · Celeste `#7DCBE3`

**Material original.** [Entre cucharadas](https://la-rosinelda.vercel.app/galeria) reúne 21 artes de portada, 24 fotografías y [22 videos](https://la-rosinelda.vercel.app/galeria#videos). Los 20 clips individuales enlazan sus especialidades y los dos montajes generales abren la tienda. Las piezas del álbum enlazan sus originales. [Fotografías y artes](https://drive.google.com/drive/folders/1ZmNBYM5ojsx-7bq9JIQXv1pVOzBKtF0l) · [Videos originales](https://drive.google.com/drive/folders/1JyISBocBttEAw_zro25TZTreVhTd1mZP)

**Herramientas de IA durante el desarrollo**

- **Antigravity** ayudó a construir la primera versión de la aplicación, los módulos de gestión y los recursos para productos que carecían de fotografía.
- **Codex** ayudó a rediseñar la interfaz, editar los videos originales y mejorar la caja. Las guías `frontend-design`, `accessibility` y `web-design-guidelines` orientaron las revisiones de diseño y accesibilidad.
- **Ilustración.** Las imágenes del armador se generaron con IA tomando como referencia los platos del álbum. El cono sencillo se ilustró a partir del doble. Las ocho expresiones de Rosi parten de una lámina aportada por el autor. Precios, cantidades de receta y vaso para llevar son propuestas de demostración.

**Cómo responde Rosi.** En producción, [el asistente](src/app/api/assistant/route.ts) consulta Turso y aplica [reglas en español e inglés](src/lib/rosi-replies.ts) al catálogo y al contexto de la conversación. Funciona sin una API externa de IA. [Ver el desarrollo en el pitch · 03:29](https://youtu.be/qOmxyBgGzO4?t=209).

## Ejecutar en local

Con **Node.js 24** y npm, clona el repositorio e instala las dependencias.

```sh
git clone https://github.com/1Mejor2345/la-rosinelda-vibethon.git
cd la-rosinelda-vibethon
npm ci
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Crea `.env.local` en la raíz. Sustituye el valor de `SESSION_SECRET` por la clave que imprimió el último comando. La base local permite probar el flujo de venta sin credenciales de Turso Cloud.

```dotenv
TURSO_DATABASE_URL=file:local-dev.db
SESSION_SECRET=pega_aqui_la_clave_generada
```

```sh
npm run db:seed
npm run dev
```

El [script de carga](src/db/seed-core.ts) crea usuarios, productos, recetas, insumos y movimientos de ejemplo. Abre [la tienda local](http://localhost:3000/) o [el acceso del personal](http://localhost:3000/login) con las [credenciales de demostración](#probar-la-aplicación).

### Comprobar el flujo completo

```sh
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

[Playwright](playwright.config.ts) inicia la compilación de producción en el puerto `3278` con una base libSQL nueva en `.next/` por ejecución. La suite cubre [permisos, facturas e inventario](tests/transactions.spec.ts), [cambios de precio entre sesiones](tests/pos-price-sync.spec.ts), [compras móviles y accesibilidad](tests/shop-and-till.spec.ts), [seguimiento](tests/tracking-api.spec.ts) y [canjes](tests/rosi-loyalty.spec.ts).

Una [prueba de concurrencia](tests/checkout-concurrency.spec.ts) enfrenta dos cajas que intentan vender la última porción. El resultado esperado es una sola factura, un pago y una salida de inventario. La misma suite comprueba los reintentos tras un cobro.

Para ejecutar únicamente las pruebas de API con un servidor de pruebas ya iniciado, usa `npm run verify`. Por defecto apunta a `http://127.0.0.1:3099`. Define `VERIFY_URL` si usas otro puerto. Estas pruebas escriben datos, así que utiliza una base aislada.

### Rendimiento en producción

[GitHub Actions](https://github.com/1Mejor2345/la-rosinelda-vibethon/actions/workflows/checks.yml) ejecuta la suite en cada pull request y actualización de `main`. Si pasa en `main`, tres máquinas miden la portada con Lighthouse 13.8.0, primero en móvil y luego en escritorio con perfiles nuevos de Chrome.

En la [ejecución del 12 de diciembre de 2026](https://github.com/1Mejor2345/la-rosinelda-vibethon/actions/runs/49015670857), las seis visitas obtuvieron **100/100 en accesibilidad, buenas prácticas y SEO**. El rendimiento varió en móvil.

| Visita | Móvil | Escritorio |
| --- | ---: | ---: |
| Primera | 100 | 100 |
| Segunda | 86 | 100 |
| Tercera | 96 | 100 |

Los informes HTML y JSON se generan como artefactos `lighthouse-production-1`, `-2` y `-3`.

## Infraestructura del concurso

El proyecto de Vercel está conectado al repositorio de GitHub. Para otro despliegue, configura cuatro variables de entorno en Vercel. `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` conectan la base remota, `SESSION_SECRET` firma las sesiones y `BLOB_READ_WRITE_TOKEN` permite subir imágenes a Vercel Blob. Ejecuta `npm run db:seed` con las variables de la base nueva. Mantén las claves fuera del repositorio.

El [sitemap XML](https://la-rosinelda.vercel.app/sitemap.xml) incluye portada, carta y álbum en español e inglés. La carta entrega productos, descripciones y precios en el HTML. El sitio incorpora la etiqueta y el [archivo de verificación de Google Search Console](public/googlef91f4fd776da7f06.html).

<details>
<summary><strong>Actualizar el catálogo de una instalación anterior</strong></summary>

Para incorporar nuevos medios, ejecuta primero `npm run blob:upload -- --missing` con las variables del despliegue correspondiente. Aplica solo las actualizaciones que falten.

| Comando | Qué incorpora |
| --- | --- |
| `npm run db:seed -- --pickup-menu` | Especialidades de recogida y recetas. Conserva las existencias de insumos ya creados. |
| `npm run db:seed -- --cone-flavors` | Recetas de conos según los sabores elegidos. Conserva las fotos y recetas que haya modificado el personal. |
| `npm run db:seed -- --sundae-options` | Vaso, banana split personalizable, queso y barquillo. |
| `npm run db:seed -- --product-videos` | Videos en las fichas de productos. |
| `npm run db:seed -- --gallery-photos` | Vistas adicionales de Copa Tropical, Banana Split y Heladito de Palo. |

</details>

<p align="center">
  <a href="#la-rosinelda">Volver al inicio ↑</a> &nbsp; · &nbsp;
  <a href="https://la-rosinelda.vercel.app/">Visitar La Rosinelda</a> &nbsp; · &nbsp;
  <a href="DEMO.md">Repetir las dos compras</a>
</p>
