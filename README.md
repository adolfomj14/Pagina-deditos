# 🥢 Deditos Cali — Menú Interactivo y Pedidos por WhatsApp

Web móvil-primero para que tus clientes entiendan los tamaños reales de tus deditos, armen su caja paso a paso, calculen el valor del domicilio en el mapa de Cali, programen fecha/hora y te envíen el pedido listo por WhatsApp.

No requiere backend, base de datos ni mensualidades: funciona con archivos estáticos (`HTML + CSS + JS`) que puedes subir gratis a internet.

---

## ✨ Qué incluye

1. **Comparador de tamaños en escala real aproximada (cm):**
   - Muestra **Tradicional (8 × 2 cm)** y **Mini (5 × 2 cm)** junto a una regla en centímetros para que el cliente dimensione el tamaño real en su celular.
   - Incluye **Calculadora de antojo** según número de personas y ocasión (*algo/onces*, *fiesta*, *mucha hambre*), con botón directo para armar la caja recomendada.
2. **Constructor paso a paso ("Arma tu caja"):**
   - **Paso 1 · Preparación:** Fritos 🔥 o Congelados ❄️ (con sus precios reales de tus menús).
   - **Paso 2 · Tamaño:** Tradicional o Mini.
   - **Paso 3 · Sabores:**
     - **Clásicos:** Primero el cliente elige si quiere *Un solo sabor* o *Combinar 2, 3 o 4 sabores* (mostrando el recargo por caja al valor total), y luego llena los espacios tocando los sabores. Así nunca hay confusión sobre cuánto cuesta combinar.
     - **Premium:** *Chocoqueso* y *Chocolate* (solo tamaño Tradicional, cajas x10 o x25).
   - **Paso 4 · Cantidad:** Cajas según tamaño/línea y cuántas cajas iguales desea.
   - **Paso 5 · Extras:** Arequipe 3 oz y Salsa de la casa 3 oz.
   - Vista previa en vivo con foto real, ilustración del relleno, dibujo de la caja y barra inferior fija en celular.
3. **Tips de preparación:** Guía interactiva para freír en aceite (recomendado) o Air Fryer.
4. **Mapa interactivo de Cali y cálculo de domicilio:**
   - Mapa con Leaflet + CartoDB Voyager y círculos concéntricos por distancia desde tu cocina (sin necesidad de API key de Google Maps).
   - Buscador de direcciones en Cali (vía Photon + respaldo Nominatim), botón de geolocalización (`📍`) o toque/arrastre manual del pin.
   - Si en algún momento habilitas recogida en punto, puedes activarla cambiando `pickupEnabled: true` en `config.js`.
5. **Entrega inmediata o programada + WhatsApp:**
   - Selector de fecha y franjas horarias disponibles según tu horario y anticipación mínima.
   - Valida los datos del cliente y abre WhatsApp con el mensaje formateado, incluyendo link directo de Google Maps con el pin del cliente.

---

## 📁 Estructura del proyecto

```text
deditos-cali-web/
├── index.html          # Estructura de la página
├── styles.css          # Estilos y diseño responsive (optimizado para celular)
├── app.js              # Lógica interactiva, calculadora, mapa y WhatsApp
├── config.js           # 👈 ÚNICO ARCHIVO QUE DEBES EDITAR para cambiar datos/precios
├── README.md           # Esta guía
└── assets/             # Fotos reales y logo
    ├── logo.jpg
    ├── hero-real.jpg
    ├── frito-tradicional.jpg
    ├── frito-mini.jpg
    ├── congelado-tradicional.jpg
    ├── congelado-mini.jpg
    ├── sabor-queso.jpg
    └── sabor-jamon.jpg
```

---

## ⚙️ Qué debes personalizar antes de publicar

Abre [`config.js`](config.js) y busca los comentarios marcados con `[PENDIENTE]`:

| Campo en `config.js` | Qué poner |
|---|---|
| `business.whatsappNumber` | Tu número de WhatsApp con `57` adelante, sin `+` ni espacios (ej. `"573001234567"`). |
| `business.instagram` | Tu usuario de Instagram sin `@` (actualmente `"deditoscali"`). |
| `business.storeLocation` | Coordenadas `{ lat, lng }` de tu cocina en Cali (búscala en Google Maps → clic derecho → copiar coordenadas). |
| `business.storeAddressText` | Dirección o barrio que verán quienes elijan *Recoger en el punto*. |
| `business.openHour` / `closeHour` | Horario de atención (en formato 24h, ej. `9` a `19`). |
| `business.minLeadHours` | Horas mínimas de anticipación para pedidos programados (ej. `2`). |
| `business.closedWeekdays` | Días que no atiendes (`0` = domingo, `1` = lunes … `6` = sábado). |
| `business.paymentMethods` | Medios de pago aceptados (Nequi, Daviplata, Bancolombia, Efectivo…). |
| `deliveryZones` | Radios en km desde tu cocina con su precio y color en el mapa. |

### Cómo agregar más fotos reales de sabores
En `config.js`, dentro de `classicFlavors` o `premiumFlavors`, agrega la propiedad `photo`:

```js
{ id: "hawaiano", name: "Hawaiano", color: "#fcd34d", emoji: "🍍", photo: "assets/sabor-hawaiano.jpg" }
```

Guarda la imagen dentro de la carpeta `assets/` con ese mismo nombre. Si un sabor no tiene `photo`, mostrará automáticamente su color y emoji.

---

## 🧪 Cómo probarlo en tu computador

Por seguridad del navegador (el mapa y los íconos funcionan mejor sobre HTTP), ábrelo con un servidor local:

```bash
cd deditos-cali-web
python -m http.server 5173
```

Luego entra desde tu navegador a `http://localhost:5173` (puedes activar el modo celular con `F12` → ícono de teléfono).

---

## 🛠️ Panel Admin + Supabase + Vercel + Keep-Alive (GitHub)

La carpeta ya incluye:
- `admin.html` y `admin.js`: panel visual en tiempo real (con sonido de alerta, KPIs del día y cambio de estado: *Nuevo → Preparando → En camino → Entregado*).
- `supabase-setup.sql`: script para crear la tabla `orders`, la tabla `keepalive`, políticas de seguridad (RLS) y Realtime.
- `.github/workflows/keep-supabase-alive.yml`: tarea automática en GitHub Actions que consulta Supabase cada 4 días para que **el plan gratuito nunca se pause por inactividad**.

### Pasos para activarlo

1. **Crear proyecto en Supabase (gratis):**
   - Entra a [supabase.com](https://supabase.com), crea un proyecto.
   - Ve a **SQL Editor**, pega todo el contenido de [`supabase-setup.sql`](supabase-setup.sql) y presiona **Run**.
   - Ve a **Authentication → Users → Add user** y crea el correo y contraseña con los que entrarás a `admin.html`.
2. **Conectar la web (`config.js`):**
   - Ve a **Project Settings → API** en Supabase y copia **Project URL** y **anon / public key**.
   - Pégalos en `config.js` dentro de `supabase: { url: "...", anonKey: "..." }`.
3. **Activar el Keep-Alive en GitHub (para que Supabase no se cierre/pause):**
   - En tu repositorio de GitHub ve a **Settings → Secrets and variables → Actions → New repository secret**.
   - Crea dos secrets:
     - `SUPABASE_URL`: tu Project URL (sin `/` al final).
     - `SUPABASE_ANON_KEY`: tu anon key.
   - Puedes probarlo de una vez en la pestaña **Actions → Keep Supabase Alive → Run workflow**.
4. **Publicar en Vercel:**
   - Entra a [vercel.com](https://vercel.com), importa tu repositorio de GitHub y haz clic en **Deploy** (no necesita comando de build, es estático).
   - Tu tienda quedará en `https://tu-proyecto.vercel.app` y tu panel en `https://tu-proyecto.vercel.app/admin.html`.
5. **Notificaciones Push con la app Admin cerrada (opcional):**
   - En Supabase → **Edge Functions → Secrets** agrega:
     - `VAPID_PUBLIC_KEY` (la misma `pushPublicKey` de `config.js`)
     - `VAPID_PRIVATE_KEY` (tu llave privada VAPID)
     - `VAPID_SUBJECT` (`mailto:tu@correo.com`)
   - Despliega la función [`supabase/functions/notify-order/index.ts`](supabase/functions/notify-order/index.ts) (desde Supabase CLI `supabase functions deploy notify-order --no-verify-jwt` o pegándola en el editor de Edge Functions en el panel de Supabase).
   - En Supabase → **Database → Webhooks → Create a new hook**:
     - Table: `orders` · Event: `INSERT` · Type: `Supabase Edge Functions` → `notify-order`.
   - Abre `admin.html` en tu celular, instala la app y toca **🔔 Activar avisos** una sola vez.


