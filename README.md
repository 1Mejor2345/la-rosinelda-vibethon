# La Rosinelda — Sistema de Gestión POS e Identidad Digital

Aplicación web integral (sitio promocional público + punto de venta + facturación + inventario por recetas + panel gerencial) diseñada para **La Rosinelda**, heladería, frutería y cafetería tradicional de **Ibarra, Ecuador** (*desde 1988*), para el **VIBETHON 2026 · IEEE Computer Society UTN SBC**.

- **Repositorio:** `https://github.com/1Mejor2345/la-rosinelda-vibethon`
- **Producción en Vercel:** *(en proceso de enlace final con Turso Cloud — actualizar tras despliegue)*

---

## 1. Stack Técnico

| Capa | Tecnología | Uso en el proyecto |
|---|---|---|
| **Framework Full-Stack** | Next.js 16 (App Router) + TypeScript | Vistas públicas e internas + API Routes serverless en un solo proyecto |
| **Base de Datos** | **Turso (libSQL)** vía `@libsql/client` | Persistencia relacional transaccional en la nube y dinero entero en centavos |
| **Imágenes** | **Vercel Blob** (`@vercel/blob`) | Almacenamiento público de fotografías HD de catálogo, hero y cargas desde admin |
| **UI / Estilos** | Tailwind CSS v4 + CSS `light-dark()` + `lucide-react` | Diseño responsivo móvil/desktop, `<dialog>` nativos y tablas adaptativas `@container` |
| **Comprobantes QR** | `qrcode` + `@media print` | Generación de código QR de demostración e impresión limpia |
| **Hosting** | **Vercel** | Despliegue automático desde `main` y variables de entorno seguras |

---

## 2. Módulos Implementados

| Módulo | Ruta | Qué incluye |
|---|---|---|
| **1. Catálogo** | `/admin/catalogo` | CRUD de sabores, conos, copas, toppings, bebidas y postres; subida de fotos a Vercel Blob, estado activo/inactivo y edición de recetas. |
| **2. Punto de Venta** | `/pos` | Pantalla táctil responsiva, búsqueda y categorías, constructor **Arma un Helado**, descuentos (`%` o `$`), **IVA configurable (15 %)** y validación de stock por receta. |
| **3. Pago Simulado** | `/pos` (Modal) | Efectivo (cálculo de vuelto al centavo), Tarjeta simulada (regla de prueba aprueba/rechaza) y Transferencia (# referencia). Todo intento queda registrado en `payments`. |
| **4. Facturación** | `/facturacion` | Secuencial atómico (`001-001-XXXXXXXXX`), Consumidor final o CI/RUC ficticio, consulta con filtros, vista imprimible con QR y **anulación con motivo** devolviendo stock exacto. |
| **5. Inventario** | `/admin/inventario` | 14 insumos reales (`g`, `ml`, `u`), alertas de stock bajo con sugerencia automática de reposición, ingresos/ajustes e historial completo de movimientos. |
| **6. Panel de Gestión** | `/admin/panel` | Ventas netas del día, facturas emitidas/anuladas, ticket promedio, desglose exacto por forma de pago, top productos, «Helado del día», gráfico por hora e IVA editable. |
| **7. Acceso por Rol** | `/login` + APIs RBAC | Sesiones firmadas HMAC en cookie `HttpOnly`. **Administrador** tiene control total; **Cajero** solo vende y consulta (bloqueado con HTTP `403` en edición/admin). |
| **8. Sitio Promocional** | `/` | Página pública sin login con historia desde 1988, catálogo vivo desde Turso, promociones vigentes, **Arma tu Helado** interactivo y contacto en Ibarra. |
| **Extra · Cocina** | `/cocina` | Tablero de pedidos del día (`En preparación` → `Listo` → `Entregado`). |

---

## 3. Identidad Visual y Vibe Pack

- **Logotipo Vectorial SVG (`src/components/RosineldaLogo.tsx`):** Emblema tradicional *"La Rosinelda · desde 1988"* con el espiral tricolor y tipografía *Fraunces* + *Plus Jakarta Sans*.
- **Paleta oficial de 3 colores HEX (Branding Rosinelda):**
  - `#E81F76` — Rosa Frambuesa (promociones, acentos principales, CTA de marca)
  - `#2B5597` — Azul Ibarra (acciones primarias de caja y gestión)
  - `#F5CE3E` — Amarillo Mango (distintivos de tradición 1988, estrella del día y alertas)
- **Interacciones implementadas:**
  1. **Modo Claro / Modo Oscuro nativo (`ThemeToggle`):** Basado en `<meta name="color-scheme">` y `light-dark()` con script mínimo anti-FOUC y sincronización entre pestañas.
  2. **Menú Lateral Animado (`AppShell`):** Navigation Drawer móvil sobre `<dialog>` nativo con animaciones respetando `prefers-reduced-motion` y cierre por teclado (`Esc`) o clic externo.
  3. **Parallax Sutil en Hero:** Desplazamiento reactivo en la fotografía principal del sitio público.

---

## 4. Mapa de la Base de Datos (Turso / libSQL)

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

    products ||--o{ product_recipes : "consume"
    supplies ||--o{ product_recipes : "compone"
    products ||--o{ promotions : "destaca"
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
```

### Decisiones clave de diseño
1. **Dinero en centavos enteros (`INTEGER`):** Todos los montos y cálculos fiscales (`subtotal_cents`, `tax_cents`, `total_cents`) se calculan con enteros en servidor para evitar errores de redondeo decimal.
2. **Transacciones atómicas (`db.transaction("write")`):** Una venta aprobada inserta `sales`, `sale_items`, incrementa `sequences` (`invoice_seq`), crea `invoices`, registra `payments`, descuenta `supplies.current_stock` e inserta `inventory_movements` en una única transacción; si falta un insumo compartido por varios ítems del carrito, todo se revierte sin registros parciales.
3. **Auditoría de rechazos (`payments.sale_id NULL`):** Un pago rechazado se persiste como intento `rejected` sin generar venta, factura ni avance en el secuencial.
4. **Devolución exacta al anular (`sale_consumptions`):** Guardar el consumo exacto al momento de vender garantiza que anular una factura devuelva exactamente lo descontado, incluso si el administrador edita una receta después.

---

## 5. Uso de Inteligencia Artificial durante el Desarrollo

Durante el desarrollo se emplearon herramientas de IA para:
- **Arquitectura y base de datos:** Diseño normalizado del esquema relacional en Turso/libSQL, cálculo entero en centavos y prevención de condiciones de carrera en recetas compartidas.
- **Desarrollo acelerado:** Construcción de las API Routes transaccionales, control de acceso por rol (RBAC), vistas responsivas en Next.js 16 y generación de comprobantes imprimibles con QR.
- **Activos visuales complementarios:** Generación de fotografías de estudio en alta resolución para categorías faltantes (conos, bolas de sabores, barra de toppings y mesa hero), integradas junto a las fotografías reales del catálogo de La Rosinelda almacenadas en Vercel Blob.
- **Auditoría y pruebas automatizadas:** Creación del script E2E (`scripts/verify-all.ts`) e inspección visual en navegador (desktop y móvil, modo claro y oscuro, consola y red).

---

## 6. Credenciales y Guía de Pruebas para el Jurado

En `/login` hay botones de acceso en 1 clic con las credenciales visibles:

| Rol | Correo | Contraseña | Permisos |
|---|---|---|---|
| **Administrador** | `admin@rosinelda.ec` | `Admin123!` | Acceso total: POS, Facturación, Anulaciones, Catálogo, Promociones, Inventario, Panel e IVA. |
| **Cajero** | `cajero@rosinelda.ec` | `Cajero123!` | Vender en POS, consultar/imprimir facturas, ver cocina y consultar inventario (bloqueado con `403` si intenta modificar catálogo/precios/stock/IVA). |

### Flujo recomendado de verificación
1. **Sitio público (`/`):** Visitar sin iniciar sesión, filtrar categorías y probar **Arma tu Helado**.
2. **Catálogo vivo (`/admin/catalogo`):** Como Admin, editar el precio de un producto o activar una promoción y recargar `/` o `/pos` para ver el cambio al instante.
3. **Pago rechazado vs. aprobado (`/pos`):**
   - **Tarjeta aprobada:** usar botón rápido `Probar Aprobada (4242)` (cualquier número distinto de `0000`/`0002` y CVV distinto de `000`). Emite factura con QR y descuenta insumos.
   - **Tarjeta rechazada:** usar botón rápido `Probar Rechazada (0002)` o CVV `000`. Devuelve error, **no** crea factura ni descuenta stock, pero aparece registrado en **Facturación → Intentos de Pago**.
   - **Efectivo:** ingresar monto recibido para comprobar cálculo exacto de vuelto.
   - **Transferencia:** ingresar número de referencia.
4. **Anulación con motivo (`/facturacion`):** En una factura `Emitida`, hacer clic en **Anular**, escribir motivo y confirmar; verificar en **Inventario → Movimientos** que regresó exactamente el stock descontado y en `/admin/panel` que el total del día coincide con las formas de pago vigentes.

---

## 7. Ejecución Local y Pruebas

```bash
npm install
cp .env.example .env.local   # Configura TURSO_DATABASE_URL (o file:local-dev.db) y SESSION_SECRET
npm run db:seed              # Crea esquema, usuarios, insumos, recetas, 23 productos y ventas demo
npm run dev                  # Inicia servidor de desarrollo en http://localhost:3000
```

Para validar automáticamente todas las reglas del reto (con el servidor corriendo en `http://127.0.0.1:3099`):

```bash
npm run build
npx next start -p 3099
npm run verify
```
