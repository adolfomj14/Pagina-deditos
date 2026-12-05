/**
 * ============================================================
 *  CONFIGURACIÓN DE DEDITOS CALI — EDITA SOLO ESTE ARCHIVO
 * ============================================================
 *  Precios tomados de los menús oficiales (Fritos y Congelados).
 *  ⚠️ Los campos marcados con  [PENDIENTE]  son de ejemplo:
 *     cámbialos por tus datos reales.
 */
window.DEDITOS_CONFIG = {
  business: {
    name: "Deditos Cali",
    tagline: "Relleno de punta a punta",
    whatsappNumber: "573053741695",            // [PENDIENTE] tu WhatsApp con 57 delante, sin + ni espacios
    instagram: "deditoscali",                   // [PENDIENTE] confirma tu usuario
    // [PENDIENTE] Coordenadas de tu cocina (búscala en Google Maps > clic derecho > copiar coordenadas)
    storeLocation: { lat: 3.414305913204554, lng: -76.52466401779127 },
    storeAddressText: "Cali, Valle del Cauca",
    pickupEnabled: false,
    // [PENDIENTE] Horario de entregas y días de anticipación para programar
    openHour: 9,          // 9:00 AM
    closeHour: 19,        // 7:00 PM
    slotMinutes: 60,
    minLeadHours: 2,      // mínimo de horas de anticipación para un pedido programado
    maxDaysAhead: 15,
    closedWeekdays: [],   // 0 = domingo, 1 = lunes ... ej. [0] para no atender domingos
    paymentMethods: ["Nequi", "Daviplata", "Transferencia Bancolombia", "Efectivo contra entrega", "Breb"], // [PENDIENTE]
    // Datos que ve el cliente al elegir un método de pago (deja vacío "" si no aplica copiar)
    paymentDetails: {
      "Nequi": { label: "Número Nequi", value: "300 000 0000", note: "Envía el comprobante por WhatsApp." }, // [PENDIENTE]
      "Daviplata": { label: "Número Daviplata", value: "300 000 0000", note: "Envía el comprobante por WhatsApp." }, // [PENDIENTE]
      "Transferencia Bancolombia": { label: "Cuenta Ahorros Bancolombia", value: "000-000000-00", note: "Envía el comprobante por WhatsApp." }, // [PENDIENTE]
      "Breb": { label: "Llave Bre-B", value: "@deditoscali", note: "Envía el comprobante por WhatsApp." } // [PENDIENTE]
    }
  },

  // Mapa: pega aquí tu API key gratuita de Geoapify (si está vacía usa mapa estándar sin key)
  map: {
    geoapifyApiKey: "1d81554a45f543aca6cf52505d763989" // tu API key de Geoapify
  },

  // Supabase (para guardar pedidos y verlos en admin.html)
  // Encuentra ambos datos en Supabase > Project Settings > API
  supabase: {
    url: "https://thagfncmjmtwlimsccyv.supabase.co",
    anonKey: "sb_publishable_Hj04YbmXKOZRocWw1lAdXg_qbShSqRa",
    pushPublicKey: "BHZGfE8lvIGQuif9A8kfjcEfCXso5ObpPiySyj37nqia2FnVyTea8nz2Yi-PM3RECcGKsdaaxDkItY00lMSeQbw"
  },

  // [PENDIENTE] Radios de domicilio desde tu cocina (en km) con su precio
  deliveryZones: [
    { name: "Zona 1", maxKm: 2,  price: 5000,  color: "#22c55e" },
    { name: "Zona 2", maxKm: 4,  price: 7000,  color: "#eab308" },
    { name: "Zona 3", maxKm: 6,  price: 10000,  color: "#f97316" },
    { name: "Zona 4", maxKm: 10, price: 16000, color: "#ef4444" }
  ],

  // Modos de preparación (precios distintos por modo)
  modes: [
    { id: "fritos",     name: "Fritos",     emoji: "🔥", desc: "Listos para comer, doraditos y crujientes." },
    { id: "congelados", name: "Congelados", emoji: "❄️", desc: "Para freír en casa cuando quieras. Incluyen tips de preparación." }
  ],

  // Tamaños (medidas reales del menú)
  sizes: [
    { id: "tradicional", name: "Tradicional", lengthCm: 8, widthCm: 2, desc: "El clásico, ideal como algo o para compartir." },
    { id: "mini",        name: "Mini",        lengthCm: 5, widthCm: 2, desc: "Perfecto para eventos, fiestas y pasabocas." }
  ],

  // Precios por caja — Sabores clásicos
  boxes: {
    fritos: {
      tradicional: [ { qty: 10, price: 29000 }, { qty: 20, price: 55000 }, { qty: 25, price: 65000 }, { qty: 30, price: 76000 } ],
      mini:        [ { qty: 15, price: 28000 }, { qty: 30, price: 54000 }, { qty: 50, price: 83000 }, { qty: 100, price: 155000 } ]
    },
    congelados: {
      tradicional: [ { qty: 10, price: 25000 }, { qty: 20, price: 46000 }, { qty: 25, price: 56000 }, { qty: 30, price: 67000 } ],
      mini:        [ { qty: 15, price: 24000 }, { qty: 30, price: 45000 }, { qty: 50, price: 73000 }, { qty: 100, price: 138000 } ]
    }
  },

  classicFlavors: [
    // photo: opcional, foto real del sabor (si no hay, se muestra el emoji)
    { id: "queso",     name: "Queso",           color: "#fde68a", emoji: "🧀", photo: "assets/sabor-queso.jpg" },
    { id: "jamon",     name: "Jamón y queso",   color: "#fda4af", emoji: "🥓", photo: "assets/sabor-jamon.jpg" },
    { id: "hawaiano",  name: "Hawaiano",        color: "#fcd34d", emoji: "🍍" },
    { id: "bocadillo", name: "Queso bocadillo", color: "#f87171", emoji: "❤️" },
    { id: "tocineta",  name: "Queso tocineta",  color: "#c2410c", emoji: "🥓" }
  ],

  // Recargo por combinar sabores clásicos en una misma caja (al valor total)
  combineFees: { 1: 0, 2: 1000, 3: 2000, 4: 3000 },
  maxFlavorsPerBox: 4,

  // Sabores premium (solo tamaño tradicional, caja de un solo sabor)
  premiumFlavors: [
    {
      id: "chocoqueso", name: "Chocoqueso", color: "#7c3f1d", emoji: "🍫🧀",
      prices: {
        fritos:     [ { qty: 10, price: 35000 }, { qty: 25, price: 70000 } ],
        congelados: [ { qty: 10, price: 33000 }, { qty: 25, price: 68000 } ]
      }
    },
    {
      id: "chocolate", name: "Chocolate", color: "#4a2511", emoji: "🍫",
      prices: {
        fritos:     [ { qty: 10, price: 45000 }, { qty: 25, price: 90000 } ],
        congelados: [ { qty: 10, price: 43000 }, { qty: 25, price: 88000 } ]
      }
    }
  ],

  // Adiciones
  addons: [
    { id: "arequipe", name: "Arequipe 3 oz",        price: 3000, emoji: "🍯" },
    { id: "salsa",    name: "Salsa de la casa 3 oz", price: 3000, emoji: "🥣" }
  ]
};
