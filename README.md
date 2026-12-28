# 🥢 Deditos Cali — Tienda Web + Panel Admin en Tiempo Real

Aplicación web móvil-primero para pedir deditos rellenos en Cali y administrarlos en tiempo real desde un panel PWA conectado a **Supabase**, alojada en **Vercel** desde **GitHub**.

---

## ✨ Funcionalidades de la tienda (`index.html`)

La tienda funciona por **ventanas independientes** (Inicio, Tamaños, Arma tu caja, Tips y Domicilio) con navegación rápida arriba por ícono y nombre:

1. **Inicio editorial + Repetir último pedido:**
   - Fotos reales del producto y resumen claro de precios de entrada.
   - Si el cliente ya realizó un pedido antes, muestra la tarjeta **🔄 Repetir** para cargar su última orden en 1 clic (validando que ningún sabor haya sido pausado).
2. **Tamaños en escala real + Calculadora de antojo:**
   - Comparador visual en centímetros reales aproximados: **Tradicional (8 × 2 cm)** y **Mini (5 × 2 cm)**.
   - Calculadora según número de personas y ocasión (*algo/onces*, *fiesta*, *mucha hambre*).
3. **Constructor paso a paso ("Arma tu caja"):**
   - **Preparación:** Fritos 🔥 o Congelados ❄️.
   - **Tamaño:** Tradicional o Mini.
   - **Sabores:** Clásicos (primero se elige *1 sabor* o *combinar 2, 3 o 4 sabores* con su recargo transparente) y Premium (*Chocoqueso* y *Chocolate*, solo en Tradicional x10 y x25). Los sabores pausados desde el Admin aparecen como agotados.
   - **Cantidad y Extras:** Cajas según preparación/tamaño + Arequipe 3 oz y Salsa de la casa 3 oz.
   - Al agregar al carrito muestra la ventana de confirmación (**🛒 Ver carrito y pedir** / **🥢 Seguir comprando**).
4. **Tips de preparación:**
   - Pasos ilustrados para preparar congelados en aceite (recomendado) o Air Fryer.
5. **Pedido obligatorio en 4 pasos (`Tu pedido y domicilio`):**
   - **Paso 1 · Carrito:** revisión y ajuste de cantidades.
   - **Paso 2 · Domicilio:** solo envío a domicilio (sin recogida en punto). Mapa de Cali con botón **📍 Usar mi ubicación** o toque/arrastre manual del pin, radios de **5 km, 8 km, 11 km y 16 km**, más campos obligatorios de **Dirección exacta**, **Barrio** (lista desplegable filtrable de barrios de Cali) y **Apto / casa / indicaciones**.
   - **Paso 3 · Cuándo (sin pre-selección):**
     - **⚡ Entrega inmediata:** validación silenciosa de inventario (sin mostrar cantidades al cliente; si no hay stock disponible, pide programar) + casilla obligatoria confirmando que espera verificación por WhatsApp. Atención al cliente de **8:00 AM a 5:00 PM**.
     - **📅 Programar fecha y hora:** bloques de **1 hora** desde **6:00 AM a 7:00 PM** (`6:00 AM - 7:00 AM` hasta `6:00 PM - 7:00 PM`), **con el rango de 12:00 PM a 1:00 PM bloqueado**.
       - **Anticipación en horas hábiles (7:00 AM – 5:00 PM, sin contar noche ni 12–1 PM):** hasta **40 deditos = 2 horas**, de **41 a 100 deditos = 4 horas**, más de **100 deditos = 6 horas** (ej. un pedido hecho a las 6:00 PM o 7:00 PM de ≤40 deditos arranca desde las 9:00 AM del día siguiente).
       - **Capacidad por bloque:** **máximo 2 pedidos por bloque**, siempre que ninguno supere **100 deditos** (un pedido de más de 100 deditos bloquea el bloque completo).
   - **Paso 4 · Datos y pago:** validación de nombre (2–60 caracteres), celular colombiano (10 dígitos empezando por `3`), métodos de pago dinámicos (**Nequi**, **Transferencia Bancolombia**, **Breb**) con datos copiables, nota con límite de **250 caracteres**, campo trampa anti-bots (*honeypot*) y *cooldown* de envío.
   - Registra la orden en Supabase vía `place_order` (con número secuencial mensual `#001`, `#002`... y límite anti-spam de máximo 3 pedidos cada 15 min / sin duplicados en 60s) y abre WhatsApp en el orden **`1. ENTREGA` → `2. PRODUCTO` → `3. TOTAL`** y entrega el enlace de seguimiento y agenda (`track.html` + Google Calendar / `.ics`), mostrando un modal de confirmación (**🧹 Vaciar carrito y terminar**, **📲 Reabrir WhatsApp** o **🛒 Mantener carrito**).
6. **Bot Asistente en Página (`💬 Pedir por chat` en `bot.js`):**
   - Chat guiado que arma cajas, usa el carrito actual o repite el último pedido, ubica el punto en mini-mapa GPS, valida stock inmediato o agenda bloques de 1 hora, registra el pedido directo en Supabase y entrega al instante los enlaces de **seguimiento/rastreo en vivo (`track.html`)** y **agenda (Google Calendar / `.ics`)**, dejando WhatsApp opcional para enviar comprobante.

---

## 🛠️ Funcionalidades del Panel Admin (`admin.html`)

Panel PWA instalable como app en celular o PC (`admin-manifest.webmanifest` + `sw.js`), protegido con **Supabase Auth**:

1. **Navegación adaptativa (barra lateral fija en PC / dock flotante en celular, 5 vistas):**
   - **📋 Pedidos:** comandas compactas/detalladas con buscador en vivo en orden **1. Entrega → 2. Producto → 3. Total**, **Resumen de cocina** plegable (total pendiente por sabor, tamaño y frito/congelado), botón **`+ Pedido`** para registrar pedidos manuales de WhatsApp/Instagram (`create_admin_order`), control de **Pago verificado (`Pagado` / `Por cobrar`)** con alerta antes de preparar/despachar sin pago, detección de **posible pedido repetido (conflicto)** y flujo de estados:
     - **🆕 Nuevo** *(descuenta automáticamente del inventario al entrar)* → **✅ Aceptar** (`⏳ Por preparar`) o **✖ Rechazar** *(devuelve lo descontado al inventario)*.
     - **⏳ Por preparar** → **🔥 Preparar** *(si se intenta preparar con más de **3 horas** de anticipación respecto al bloque programado, muestra alerta de confirmación)*.
     - **🔥 Preparando** → **📦 Por despachar**.
     - **📦 Por despachar / 🛵 En camino** → botón **📲 Enviar ruta a domiciliario** (`driver.html`): el domiciliario inicia el recorrido compartiendo su GPS en tiempo real (`camino`), a Admin le salta una alerta con el botón **📲 Enviar rastreo al cliente** (`track.html`) y el rastreo se apaga automáticamente cuando el domiciliario o el Admin marca **✅ Entregado** (o rechazado).
   - **📅 Agenda / Calendario:** vista mensual por fecha programada (o fecha del día) con carga automática desde Supabase al cambiar de mes; al tocar un día lista sus órdenes y al tocar cualquier orden abre el modal completo con sus acciones.
   - **📦 Inventario:** control en vivo de deditos **Tradicionales** y **Mini** por sabor (incluye saldos negativos para detectar faltantes por producir), alertas de stock bajo diferenciadas (**≤ 30 Tradicional / ≤ 50 Mini**), filtros rápidos y ajuste manual o por botones (`−10`, `−5`, `+10`, `+25`, `+50`).
   - **⚙️ Menú:** activar o pausar sabores, editar métodos de pago y cuentas, precios de cajas, **costo unitario estimado por dedito**, **tarifas de domicilio (5 / 8 / 11 / 16 km)** y **cierre manual de fechas o franjas horarias** en vivo sin tocar código.
   - **📊 Reporte y Contabilidad:** resumen financiero por periodo (*Hoy, 7 días, Este mes, Mes pasado, Todo* con carga histórica desde Supabase) con **Cobrado vs Por cobrar**, ingresos de producto vs domicilios, registro de gastos/compras (`expenses` hasta 5000 registros), utilidad neta, margen %, **ganancia estimada sobre producto**, 4 gráficos interactivos (**Ingresos vs Gastos diarios**, **Cuentas/Pagos**, **Top sabores** y **Fritos vs Congelados**), cuadre neto por cuenta y descarga de **Ventas CSV** y **Gastos CSV** (Excel).
2. **Menú de opciones (⚙️ arriba a la derecha):**
   - **📲 Instalar App** (PWA descargable directo desde la barra superior o menú `⚙️`, con íconos PNG 192/512, caché en `sw.js` e instrucciones automáticas para Android, Chrome/Edge PC y Safari iOS).
   - **🔌 Impresora 58mm** (impresión directa ESC/POS por USB/Serial en Chrome/Edge, con respaldo automático a ventana de impresión 58 mm sin enlace de Google Maps y en orden `1. Entrega → 2. Producto → 3. Total`).
   - **🔔 Avisos** (notificaciones del sistema + Web Push en segundo plano).
   - **🔊 Sonido** (alerta sonora al entrar pedidos, más sincronización automática al volver a la app y respaldo cada 12 s).
   - **📲 Auto-WhatsApp** (abre WhatsApp automáticamente con el estado actualizado y el enlace de rastreo al aceptar/preparar/despachar/entregar; el mapa en vivo se abre en modal dentro de Admin sin sacarte del panel, y `driver.html` funciona como PWA separada con `driver-manifest.webmanifest`).

---

## 📁 Estructura del proyecto

```text
deditos-cali-web/
├── index.html                           # Tienda web por ventanas
├── styles.css                           # Estilos móvil-primero
├── app.js                               # Lógica de tienda, mapa, bloques horarios, WhatsApp y Supabase
├── bot.js                               # Bot asistente conversacional en página (pedido, agenda y enlaces)
├── config.js                            # Configuración central (horarios, precios, zonas, barrios, claves)
├── admin.html                           # Panel Admin PWA
├── admin.js                             # Lógica Admin (pedidos, calendario, inventario, menú, reporte, rastreo, ESC/POS)
├── driver.html                          # Vista móvil para el domiciliario (iniciar ruta, GPS en vivo, marcar entregado)
├── track.html                           # Mapa público en tiempo real para el cliente
├── admin-manifest.webmanifest           # Manifiesto PWA del Admin (aislado a /admin.html)
├── driver-manifest.webmanifest          # Manifiesto PWA independiente del Domiciliario (/driver.html)
├── sw.js                                # Service Worker (PWA instalable, caché shell y Web Push)
├── supabase-setup.sql                   # Tablas, triggers, funciones RPC, RLS y Realtime
├── supabase/functions/notify-order/
│   └── index.ts                         # Edge Function para Web Push en segundo plano
├── .github/workflows/
│   ├── build-admin-apk.yml              # Compila DeditosAdmin.apk automáticamente y lo publica en Releases
│   └── keep-supabase-alive.yml          # Cron cada 4 días para evitar pausa del plan gratis de Supabase
├── mobile-admin/                        # Proyecto Capacitor para empaquetar Admin como APK Android
├── assets/                              # Fotos reales, logos e íconos PNG 192/512
└── README.md                            # Esta documentación
```

---

## ⚙️ Qué debes personalizar en `config.js`

Revisa los comentarios `[PENDIENTE]` en [`config.js`](config.js):

| Campo | Qué configurar |
|---|---|
| `business.whatsappNumber` | Tu WhatsApp con `57` adelante, sin `+` ni espacios (ej. `"573001234567"`). |
| `business.instagram` | Tu usuario de Instagram sin `@`. |
| `business.storeLocation` | Coordenadas `{ lat, lng }` de tu cocina en Cali. |
| `business.paymentDetails` | Tus números reales de *Nequi*, *Bancolombia* y *Breb* (también editables desde Admin → Menú). |
| `deliveryZones` | Precios reales para los radios de `5`, `8`, `11` y `16` km. |
| `map.geoapifyApiKey` | Tu API key de Geoapify para los tiles del mapa. |
| `supabase` | `url`, `anonKey` y `pushPublicKey` de tu proyecto Supabase. |

---

## 🚀 Despliegue (Supabase + GitHub + Vercel)

1. **Base de datos en Supabase:**
   - En **SQL Editor**, pega y ejecuta completo [`supabase-setup.sql`](supabase-setup.sql) *(es idempotente: puedes volver a correrlo tras cada actualización sin perder datos)*.
   - En **Authentication → Users**, crea el correo y contraseña de tu usuario Admin.
2. **Notificaciones Push con app cerrada (opcional):**
   - En **Edge Functions → Secrets** agrega `VAPID_PUBLIC_KEY` (la `pushPublicKey` de `config.js`), `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` (`mailto:tu@correo.com`).
   - Despliega [`supabase/functions/notify-order/index.ts`](supabase/functions/notify-order/index.ts) con nombre `notify-order` y JWT desactivado.
   - En **Database → Webhooks** crea un hook en `public.orders` → evento `Insert` → Edge Function `notify-order`.
3. **Keep-Alive en GitHub (para que Supabase gratis no se pause):**
   - En GitHub ve a **Settings → Secrets and variables → Actions** y crea `SUPABASE_URL` y `SUPABASE_ANON_KEY`.
   - El workflow [`.github/workflows/keep-supabase-alive.yml`](.github/workflows/keep-supabase-alive.yml) hará ping a `keepalive` cada 4 días.
4. **Publicar en Vercel:**
   - Importa el repositorio desde [vercel.com](https://vercel.com) (Framework: `Other`, sin comando de build).
   - Tienda: `https://tu-proyecto.vercel.app` · Admin: `https://tu-proyecto.vercel.app/admin.html`.
5. **Descargar Admin como App Android (`.apk`) desde GitHub Releases:**
   - En tu repositorio de GitHub ve a **Settings → Secrets and variables → Actions → Variables** y crea una variable `ADMIN_URL` con tu enlace real (ej. `https://tu-proyecto.vercel.app/admin.html`), **o** cámbialo en [`mobile-admin/capacitor.config.json`](mobile-admin/capacitor.config.json).
   - Ve a la pestaña **Actions → Build Deditos Admin APK → Run workflow** (la primera vez).
   - Al terminar, entra en **Releases → `Deditos Admin App (Android)`** y descarga **`DeditosAdmin.apk`** directo en tu celular Android. Como apunta a Vercel, los cambios que hagas en la web se reflejan al instante sin reinstalar el APK.

---

## 🧪 Probar en local

```bash
cd deditos-cali-web
python -m http.server 5173
```

Abre `http://localhost:5173` (tienda) o `http://localhost:5173/admin.html` (admin).
