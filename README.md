# La Rosinelda

Vitrina y punto de venta de La Rosinelda, heladería, cafetería y frutería de Ibarra desde 1988. La carta pública y la caja comparten el catálogo. Una venta aprobada genera la factura, descuenta los ingredientes de la receta y actualiza el panel de gestión.

[Visitar la heladería](https://la-rosinelda.vercel.app/) · [Entrar a la caja de demostración](https://la-rosinelda.vercel.app/login) · [Repositorio de GitHub](https://github.com/1Mejor2345/la-rosinelda-vibethon)

## Probar la aplicación

La portada es pública. Recorre la vitrina, consulta la carta por categorías y arma una combinación en el constructor. Las promociones, los precios y los datos del local provienen del backend de la aplicación. El cobro se realiza desde el área del personal.

En `/login` puedes usar los botones de demostración o estas credenciales del jurado:

| Rol | Correo | Contraseña | Acceso |
| --- | --- | --- | --- |
| Administrador | `admin@rosinelda.ec` | `Admin123!` | Gestión del catálogo, recetas, promociones, stock, IVA, facturas y ventas |
| Cajero | `cajero@rosinelda.ec` | `Cajero123!` | Caja, consulta de facturas y cocina |

### Recorrido de la venta

1. Entra como administrador. En `/admin/catalogo`, elige un producto, ajusta su precio y guarda. Abre la carta pública de nuevo y revisa el precio en `/pos`.
2. Entra como cajero. Añade dos unidades al pedido, aplica un descuento y comprueba el subtotal, el IVA y el total. El IVA inicial es del 15 % y puede ajustarse desde el panel.
3. En la pantalla de pago, usa la tarjeta de prueba rechazada. El intento queda en el historial y puedes volver al pedido. Elige efectivo, introduce un monto mayor que el total y confirma el vuelto. También puedes probar una tarjeta aprobada o una transferencia con referencia ficticia.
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
| Imágenes | Vercel Blob para fotografías del catálogo y cargas del administrador. El repositorio incluye copias WebP de los productos de demostración |
| Comprobantes | Número secuencial único, QR y estilos de impresión |

### Mapa de la base de datos

```mermaid
erDiagram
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

    products ||--o{ product_recipes : "consume"
    supplies ||--o{ product_recipes : "compone"
    products |o--o{ promotions : "destaca"
    users ||--o{ sales : "registra"
    sales ||--|{ sale_items : "detalla"
    products ||--o{ sale_items : "aparece_en"
    sales ||--o{ sale_consumptions : "snapshot_insumos"
    supplies ||--o{ sale_consumptions : "descontado"
    sales |o--o{ payments : "cierra"
    users ||--o{ payments : "intenta"
    sales ||--|| invoices : "emite"
    supplies ||--o{ inventory_movements : "traza"
    invoices |o--o{ inventory_movements : "origina"
    users |o--o{ inventory_movements : "registra"
    users |o--o{ invoices : "anula"
```

El servidor calcula el IVA y los descuentos en centavos. En una sola transacción registra la venta, sus líneas, el pago aprobado, el siguiente número de factura y los movimientos de inventario. Un intento de tarjeta rechazado se conserva en `payments` con `sale_id` vacío. La anulación repone las cantidades guardadas en `sale_consumptions`, incluso si el administrador cambió la receta después de cobrar.

`settings` guarda el IVA y los datos editables del local. `sequences` conserva el correlativo de facturación y `support_tickets` las consultas. El esquema completo está en [schema.ts](src/db/schema.ts).

## Identidad visual y uso de IA

La carta parte del logotipo vectorial del concurso, la tipografía Myriad Pro Bold y las fotografías entregadas por el local. La guía visual específica establece siete colores de marca.

| Marrón | Marrón claro | Beige | Rojo | Amarillo | Celeste | Blanco |
| --- | --- | --- | --- | --- | --- | --- |
| `#61340E` | `#875C38` | `#D9C090` | `#BB1F34` | `#FBD356` | `#7DCBE3` | `#FFFFFF` |

La fotografía de producto, las interacciones de la vitrina y la selección de ingredientes trasladan la identidad de la heladería a la pantalla. Las imágenes complementarias de cono, sabores, toppings, portada de estudio y los sprites de Rosi se prepararon con IA. Las veinte fotografías originales del negocio incluyen las copas, los crepes, los waffles y las bebidas.

Antigravity participó en la primera implementación de la base, los módulos de gestión y los activos complementarios. Codex intervino en el rediseño, la revisión de accesibilidad y la comprobación de los recorridos del sitio. Las skills `frontend-design`, `accessibility` y `web-design-guidelines` orientaron las decisiones de presentación y revisión.

## Ejecutar en local

Instala las dependencias con `npm ci`. Para trabajar con una base local, configura `TURSO_DATABASE_URL=file:local-dev.db` en `.env.local`, en la raíz del proyecto. Para la sesión, genera una clave con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y guárdala como `SESSION_SECRET` en el mismo archivo.

```sh
npm run db:seed
npm run dev
```

Abre [la web local](http://localhost:3000/). La carga inicial crea usuarios de demostración, catálogo, recetas, insumos y movimientos de ejemplo.

### Comprobar el flujo completo

Usa una base de pruebas con los datos iniciales y el IVA al 15 %. La verificación cambia un precio, registra intentos de pago, emite y anula una factura y comprueba el IVA.

```sh
npm run lint
npm run build
npm run start -- -p 3099
```

Con el servidor abierto, ejecuta en otra terminal:

```sh
npm run verify
```

El script consulta por defecto `http://127.0.0.1:3099`. Puedes indicar otro servidor de pruebas con `VERIFY_URL`.

## Infraestructura del concurso

El proyecto de Vercel utiliza el repositorio de GitHub y la base remota de Turso. Configura `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `SESSION_SECRET` y `BLOB_READ_WRITE_TOKEN` en las variables de entorno del proyecto de Vercel. Para una base nueva, ejecuta la carga inicial con las variables de esa base. Las claves pertenecen al entorno del servidor.

Las bases del VibeThon piden el repositorio público con historial, la URL de producción y un vídeo de YouTube de **2 a 4 minutos**, grabado en la URL de producción. En el vídeo se presenta la heladería, se muestran la vista móvil y la de escritorio, se explica el mapa de datos y se completa una venta hasta comprobar la factura, el inventario y los totales del panel. El cierre se cuenta desde el stream de inauguración, a las 72 horas.
