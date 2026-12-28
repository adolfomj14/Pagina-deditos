/* =========================================================
   Deditos Cali · Panel Admin en tiempo real (Supabase)
   Pedidos + Inventario sincronizado + Comanda 58mm + Sonido
   ========================================================= */
(() => {
  const C = window.DEDITOS_CONFIG;
  const $ = s => document.querySelector(s);
  const money = n => '$' + Math.round(n || 0).toLocaleString('es-CO');
  const IC = {
    orders: '<svg class="ic" viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>',
    box: '<svg class="ic" viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    bell: '<svg class="ic" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    dollar: '<svg class="ic" viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
    flame: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
    clock: '<svg class="ic ic-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    pin: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    phone: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    msg: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    print: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    check: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    pkg: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>',
    chev: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>',
    undo: '<svg class="ic ic-sm" viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
    x: '<svg class="ic ic-sm" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    send: '<svg class="ic ic-sm" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    copy: '<svg class="ic ic-sm" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    alert: '<svg class="ic" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
  };
  const STATUSES = [
    { id: 'todos', label: 'Todos', color: '#18181B' },
    { id: 'nuevo', label: 'Nuevos', color: '#E11D48' },
    { id: 'aceptado', label: 'Por preparar', color: '#4F46E5' },
    { id: 'preparando', label: 'Preparando', color: '#D97706' },
    { id: 'por_despachar', label: 'Por despachar', color: '#0284C7' },
    { id: 'camino', label: 'En camino', color: '#0D9488' },
    { id: 'entregado', label: 'Entregados', color: '#16A34A' },
    { id: 'cancelado', label: 'Rechazados', color: '#64748B' }
  ];
  const STATUS_LABELS = {
    nuevo: 'Nuevo',
    aceptado: 'Por preparar',
    preparando: 'Preparando',
    por_despachar: 'Por despachar',
    camino: 'En camino',
    entregado: 'Entregado',
    cancelado: 'Rechazado'
  };

  if (!C.supabase || !C.supabase.url || !C.supabase.anonKey) {
    $('#setupWarn').classList.remove('hidden');
    return;
  }

  const sb = window.supabase.createClient(C.supabase.url, C.supabase.anonKey);
  let orders = [];
  let knownOrderIds = new Set();
  let trackingMap = {};
  let knownActiveTracks = new Set();
  let dismissedTrackBanners = new Set();
  let loadedRanges = new Set();
  let loadingRanges = new Set();
  let inventory = [];
  let expenses = [];
  let chartInstances = {};
  let menuOverrides = { disabled_flavors: [], price_overrides: {}, payment_overrides: {}, delivery_overrides: {}, blocked_slots: { dates: [], slots: [] } };
  let filter = 'todos';
  let orderSearchQuery = '';
  let viewDensity = localStorage.getItem('deditos_admin_density') || 'compact';
  let expandedOrderIds = new Set();
  let kitchenOpen = false;
  let invFilter = 'todos';
  let reportPeriod = 'hoy';
  let calDate = new Date();
  let calSelectedDay = null;
  let openModalOrderId = null;

  const normPhone = p => String(p || '').replace(/\D/g, '').replace(/^57/, '');
  const driverPageUrl = tok => new URL('driver.html?t=' + encodeURIComponent(tok), location.href).href;
  const trackPageUrl = tok => new URL('track.html?t=' + encodeURIComponent(tok), location.href).href;
  const lowLimit = r => (r && r.size === 'mini' ? 50 : 30);
  const medLimit = r => lowLimit(r) * 2;
  const isLowStock = r => (r.stock_units || 0) <= lowLimit(r);
  let soundOn = true;
  let autoWaOn = localStorage.getItem('deditos_admin_autowa') !== '0';
  let pendingWaPrompt = null;
  let channel = null;
  let pollTimer = null;
  let serialPort = null;

  function openTrackModal(trackToken) {
    const url = trackPageUrl(trackToken);
    if ($('#trackFrame')) $('#trackFrame').src = url;
    if ($('#trackExtLink')) $('#trackExtLink').href = url;
    if ($('#trackModal')) $('#trackModal').classList.remove('hidden');
  }

  function waNotifyUrl(o) {
    const first = String(o.customer_name || '').trim().split(/\s+/)[0] || 'cliente';
    const phone = '57' + normPhone(o.customer_phone);
    const code = o.order_code || '';
    const whenTxt = o.when_text ? ` (${o.when_text})` : '';
    const tr = trackingMap[o.id];
    const trLine = (tr && tr.track_token) ? `\n\n📍 Sigue tu pedido y rastreo en vivo aquí:\n${trackPageUrl(tr.track_token)}` : '';
    const msgs = {
      nuevo: `¡Hola ${first}! Recibimos tu pedido #${code} en Deditos Cali${whenTxt}. En breve te confirmamos 🙌${trLine}`,
      aceptado: `¡Hola ${first}! Tu pedido #${code} de Deditos Cali fue confirmado ✅. Lo tendremos listo para ${o.when_text || 'la hora acordada'}.${trLine}`,
      preparando: `¡Hola ${first}! Ya estamos preparando tu pedido #${code} en Deditos Cali 🔥🧀${trLine}`,
      por_despachar: `¡Hola ${first}! Tu pedido #${code} de Deditos Cali ya está listo para despachar 📦 (Total: ${money(o.total)}).${trLine}`,
      camino: `¡Hola ${first}! Tu pedido #${code} de Deditos Cali ya salió en camino hacia tu dirección 🛵💨 (Total: ${money(o.total)}).${trLine}`,
      entregado: `¡Hola ${first}! Tu pedido #${code} fue entregado ✅. ¡Gracias por elegir Deditos Cali! Cuéntanos qué tal te parecieron 🥰`,
      cancelado: `¡Hola ${first}! Te escribimos respecto a tu pedido #${code} de Deditos Cali.`
    };
    return `https://wa.me/${phone}?text=${encodeURIComponent(msgs[o.status] || msgs.nuevo)}`;
  }

  // Mapa de sabores desde config.js (fuente única para evitar conflictos)
  const flavorMeta = {};
  [...(C.classicFlavors || []), ...(C.premiumFlavors || [])].forEach(f => { flavorMeta[f.id] = f; });

  // AudioContext desbloqueado en la primera interacción del usuario
  let audioCtx = null;
  function unlockAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  }
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });

  async function playChime() {
    if (!soundOn) return;
    try {
      unlockAudio();
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      const now = audioCtx.currentTime;
      [880, 1174.66, 1567.98].forEach((freq, i) => {
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.frequency.value = freq;
        osc.type = 'triangle';
        const t = now + i * 0.12;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(t); osc.stop(t + 0.4);
      });
    } catch (e) { /* navegador bloqueó audio */ }
  }

  let toastT;
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function calcOrderDeditos(order) {
    const byKey = {};
    let totalTrad = 0, totalMini = 0;

    (order.items || []).forEach(it => {
      if (it.type && it.type !== 'box') return;
      const boxQty = it.boxQty || (() => {
        const m = String(it.title || '').match(/x(\d+)/i);
        return m ? +m[1] : 0;
      })();
      const size = it.size || (/mini/i.test(it.title || '') ? 'mini' : 'tradicional');
      const totalUnits = boxQty * (it.count || 1);
      if (!totalUnits) return;
      if (size === 'mini') totalMini += totalUnits; else totalTrad += totalUnits;

      const flavors = Array.isArray(it.flavors) && it.flavors.length ? it.flavors : [];
      if (!flavors.length) return;
      const base = Math.floor(totalUnits / flavors.length);
      let rem = totalUnits % flavors.length;
      flavors.forEach(fid => {
        const add = base + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        const k = `${size}:${fid}`;
        byKey[k] = (byKey[k] || 0) + add;
      });
    });

    return { total: totalTrad + totalMini, totalTrad, totalMini, byKey };
  }

  async function checkAuth() {
    const { data: { session } } = await sb.auth.getSession();
    if (session) showDash(); else showLogin();
  }

  function showLogin() {
    document.body.classList.add('login-mode');
    $('#loginView').classList.remove('hidden');
    $('#dashView').classList.add('hidden');
    $('#topActions').classList.add('hidden');
    if (channel) { sb.removeChannel(channel); channel = null; }
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  async function showDash() {
    document.body.classList.remove('login-mode');
    $('#loginView').classList.add('hidden');
    $('#dashView').classList.remove('hidden');
    $('#topActions').classList.remove('hidden');
    await Promise.all([loadOrders(false), loadTracking(false), loadInventory(), loadMenuOverrides(), loadExpenses()]);
    await syncMenuFlavors(true);
    syncPushSubscription();
    subscribeRealtime();
    if (!pollTimer) {
      // Respaldo cada 12s por si el celular suspende el WebSocket de Realtime
      pollTimer = setInterval(() => {
        if (document.visibilityState === 'visible') {
          loadOrders(true);
          loadTracking(true);
        }
      }, 12000);
    }
  }

  async function loadOrders(detectNew = false) {
    const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(500);
    if (error) { console.error(error); return; }
    const rows = data || [];
    if (detectNew && knownOrderIds.size) {
      const incoming = rows.filter(o => !knownOrderIds.has(o.id) && o.status === 'nuevo');
      if (incoming.length) {
        playChime();
        incoming.forEach(o => notifyNewOrder(o));
        toast(`🔔 ${incoming.length === 1 ? `Nuevo pedido #${incoming[0].order_code}` : `${incoming.length} pedidos nuevos`}`);
      }
    }
    rows.forEach(o => knownOrderIds.add(o.id));
    if (loadedRanges.size) {
      const seen = new Set(rows.map(o => o.id));
      const extras = orders.filter(o => !seen.has(o.id));
      orders = rows.concat(extras).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else {
      orders = rows;
    }
    render();
  }

  async function ensureOrdersLoaded(key, fromIso, toIso, orExpr) {
    if (loadedRanges.has(key) || loadingRanges.has(key)) return;
    loadingRanges.add(key);
    try {
      let q = sb.from('orders').select('*').order('created_at', { ascending: false }).limit(2000);
      if (orExpr) {
        q = q.or(orExpr);
      } else {
        if (fromIso) q = q.gte('created_at', fromIso);
        if (toIso) q = q.lte('created_at', toIso);
      }
      const { data, error } = await q;
      if (error) { console.error(error); return; }
      const map = new Map(orders.map(o => [o.id, o]));
      (data || []).forEach(o => { map.set(o.id, o); knownOrderIds.add(o.id); });
      orders = [...map.values()].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      loadedRanges.add(key);
      render();
    } finally {
      loadingRanges.delete(key);
    }
  }

  async function loadInventory() {
    const { data, error } = await sb.from('inventory').select('*').order('size', { ascending: false }).order('flavor_name');
    if (error) { console.error(error); return; }
    inventory = data || [];
    renderInventory();
  }

  async function loadMenuOverrides() {
    const { data, error } = await sb.from('menu_overrides').select('*').eq('id', 'default').maybeSingle();
    if (!error && data) {
      const blk = data.blocked_slots || {};
      menuOverrides = {
        disabled_flavors: Array.isArray(data.disabled_flavors) ? data.disabled_flavors : [],
        price_overrides: data.price_overrides || {},
        payment_overrides: data.payment_overrides || {},
        delivery_overrides: data.delivery_overrides || {},
        blocked_slots: {
          dates: Array.isArray(blk.dates) ? blk.dates : [],
          slots: Array.isArray(blk.slots) ? blk.slots : []
        }
      };
      renderMenuAdmin();
    }
  }

  async function loadExpenses() {
    const { data, error } = await sb.from('expenses').select('*').order('expense_date', { ascending: false }).order('created_at', { ascending: false }).limit(5000);
    if (error) { console.warn('Tabla expenses pendiente:', error.message); return; }
    expenses = data || [];
    renderReport();
  }

  async function loadTracking(detectActive = false) {
    const { data, error } = await sb.from('order_tracking').select('*').order('updated_at', { ascending: false }).limit(200);
    if (error) { console.warn('Tabla order_tracking pendiente:', error.message); return; }
    const nextMap = {};
    const newlyActive = [];
    (data || []).forEach(r => {
      nextMap[r.order_id] = r;
      if (r.active) {
        if (detectActive && !knownActiveTracks.has(r.order_id)) newlyActive.push(r);
        knownActiveTracks.add(r.order_id);
      } else {
        knownActiveTracks.delete(r.order_id);
        dismissedTrackBanners.delete(r.order_id);
      }
    });
    trackingMap = nextMap;
    if (newlyActive.length) {
      playChime();
      toast(`🛵 Domiciliario inició pedido #${newlyActive[0].order_code} · ¡Envía el rastreo!`);
    }
    render();
  }

  async function ensureTrackingForOrder(orderId) {
    if (trackingMap[orderId]) return trackingMap[orderId];
    const { data, error } = await sb.rpc('ensure_order_tracking', { p_order_id: orderId });
    if (error || !data) {
      alert('No se pudo generar el enlace de rastreo: ' + (error ? error.message : 'Ejecuta el SQL actualizado.'));
      return null;
    }
    trackingMap[orderId] = data;
    render();
    return data;
  }

  async function copyUrlText(url, okMsg) {
    try {
      await navigator.clipboard.writeText(url);
      toast(okMsg);
    } catch (e) {
      prompt('Copia este enlace:', url);
    }
  }

  function sendTrackToCustomer(o, tr) {
    const first = String(o.customer_name || '').trim().split(/\s+/)[0] || 'cliente';
    const phone = '57' + normPhone(o.customer_phone);
    const url = trackPageUrl(tr.track_token);
    const txt = `¡Hola ${first}! Tu pedido #${o.order_code} de Deditos Cali ya va en camino 🛵💨.\n\nSigue la ubicación del domiciliario en tiempo real aquí:\n${url}`;
    dismissedTrackBanners.add(o.id);
    render();
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(txt)}`, '_blank');
  }

  // Sincroniza automáticamente los sabores reales de config.js sin duplicados
  async function syncMenuFlavors(silent = false) {
    const expected = [];
    [...(C.classicFlavors || []), ...(C.premiumFlavors || [])].forEach(f => {
      expected.push({ id: `tradicional:${f.id}`, size: 'tradicional', flavor_id: f.id, flavor_name: f.name, stock_units: 0 });
    });
    (C.classicFlavors || []).forEach(f => {
      expected.push({ id: `mini:${f.id}`, size: 'mini', flavor_id: f.id, flavor_name: f.name, stock_units: 0 });
    });

    const missing = expected.filter(e => !inventory.some(r => r.id === e.id));
    if (!missing.length) {
      if (!silent) toast('✅ Todos los sabores del menú ya están sincronizados');
      return;
    }
    const { error } = await sb.from('inventory').insert(missing);
    if (error) {
      if (!silent) alert('No se pudo sincronizar: ' + error.message);
      return;
    }
    await loadInventory();
    if (!silent) toast(`✅ ${missing.length} sabor(es) sincronizado(s)`);
  }

  function subscribeRealtime() {
    if (channel) return;
    channel = sb.channel('admin-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, payload => {
        if (!orders.some(o => o.id === payload.new.id)) {
          knownOrderIds.add(payload.new.id);
          orders.unshift(payload.new);
          playChime();
          notifyNewOrder(payload.new);
          toast(`🔔 Nuevo pedido #${payload.new.order_code}`);
          render();
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, payload => {
        const idx = orders.findIndex(o => o.id === payload.new.id);
        if (idx >= 0) orders[idx] = payload.new;
        render();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, () => {
        loadInventory();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_tracking' }, payload => {
        const r = payload.new;
        if (!r || !r.order_id) return;
        const becameActive = r.active && !knownActiveTracks.has(r.order_id);
        trackingMap[r.order_id] = r;
        if (r.active) {
          knownActiveTracks.add(r.order_id);
          if (becameActive) {
            playChime();
            toast(`🛵 Domiciliario inició pedido #${r.order_code} · ¡Envía el rastreo!`);
          }
        } else {
          knownActiveTracks.delete(r.order_id);
          dismissedTrackBanners.delete(r.order_id);
        }
        render();
      })
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          if (channel) { sb.removeChannel(channel); channel = null; }
          setTimeout(() => { if (!$('#dashView').classList.contains('hidden')) subscribeRealtime(); }, 3000);
        }
      });
  }

  // Al volver a la app o recuperar internet en el celular, sincroniza al instante
  function syncOnResume() {
    if ($('#dashView').classList.contains('hidden')) return;
    loadOrders(true);
    loadTracking(true);
    loadInventory();
    if (!channel) subscribeRealtime();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      requestWakeLock();
      syncOnResume();
    }
  });
  window.addEventListener('focus', syncOnResume);
  window.addEventListener('online', syncOnResume);

  // Descuenta (-1) o devuelve (+1) los deditos de un pedido al inventario
  async function adjustInventoryForOrder(order, direction) {
    const { byKey } = calcOrderDeditos(order);
    const entries = Object.entries(byKey);
    for (const [invId, qty] of entries) {
      const row = inventory.find(x => x.id === invId);
      if (!row) continue;
      // Permite saldo negativo para reflejar dedos faltantes por producir (ej. 5 - 25 = -20)
      const next = (row.stock_units || 0) + direction * qty;
      await sb.from('inventory').update({ stock_units: next, updated_at: new Date().toISOString() }).eq('id', invId);
      row.stock_units = next;
    }
    const deducted = direction < 0;
    await sb.from('orders').update({ inventory_deducted: deducted }).eq('id', order.id);
    order.inventory_deducted = deducted;
    renderInventory();
    render();
  }

  // Calcula el timestamp de inicio del bloque programado (para alerta de +3 horas de anticipación)
  function scheduledStartMs(order) {
    if (!order || order.when_type !== 'programado' || !order.scheduled_date) return null;
    const m = String(order.when_text || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!m) return null;
    let h = +m[1];
    const min = +m[2];
    const ampm = m[3].toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    const [y, mo, d] = String(order.scheduled_date).slice(0, 10).split('-').map(Number);
    if (!y || !mo || !d) return null;
    return new Date(y, mo - 1, d, h, min, 0, 0).getTime();
  }

  async function togglePaid(id, btn) {
    const order = orders.find(o => o.id === id);
    if (!order) return;
    const next = !order.paid;
    if (btn) btn.disabled = true;
    const { error } = await sb.from('orders').update({ paid: next }).eq('id', id);
    if (error) {
      if (btn) btn.disabled = false;
      alert('No se pudo actualizar estado de pago (ejecuta supabase-setup.sql si falta la columna paid): ' + error.message);
      return;
    }
    order.paid = next;
    toast(next ? `Pago verificado · #${order.order_code}` : `Marcado por cobrar · #${order.order_code}`);
    render();
  }

  async function setStatus(id, status, btn) {
    const order = orders.find(o => o.id === id);
    if (!order || order.status === status) return;

    // Alerta si se pasa a preparar o despachar sin haber marcado el pago verificado
    if ((status === 'preparando' || status === 'por_despachar') && !order.paid) {
      const okPay = confirm(`⚠️ Pago sin verificar\n\nEl pedido #${order.order_code} (${order.customer_name} · ${money(order.total)}) aún figura como POR COBRAR.\n\n¿Seguro que quieres pasarlo a "${STATUS_LABELS[status] || status}"?`);
      if (!okPay) return;
    }

    // Alerta si se pasa a preparar con más de 3 horas de anticipación
    if (status === 'preparando') {
      const startMs = scheduledStartMs(order);
      if (startMs && (startMs - Date.now()) > 3 * 3600e3) {
        const hrs = ((startMs - Date.now()) / 3600e3).toFixed(1);
        const ok = confirm(`⚠️ ¡Alerta de anticipación!\n\nEste pedido (#${order.order_code}) está programado para dentro de ${hrs} horas (más de 3 horas de anticipación).\n\n¿Seguro que quieres pasarlo a preparación ahora?`);
        if (!ok) return;
      }
    }

    if (btn) btn.disabled = true;

    const { error } = await sb.from('orders').update({ status }).eq('id', id);
    if (error) {
      if (btn) btn.disabled = false;
      alert('No se pudo actualizar: ' + error.message);
      return;
    }
    order.status = status;
    if (status === 'por_despachar' || (autoWaOn && status !== 'cancelado')) {
      if (!trackingMap[id]) await ensureTrackingForOrder(id);
    }
    if (status === 'entregado' || status === 'cancelado') {
      if (trackingMap[id]) trackingMap[id].active = false;
      knownActiveTracks.delete(id);
      dismissedTrackBanners.delete(id);
    }

    // Si se rechaza/cancela y estaba descontado, devuelve los deditos al inventario
    if (status === 'cancelado' && order.inventory_deducted) {
      await adjustInventoryForOrder(order, +1);
      toast('✖ Pedido rechazado · Deditos devueltos al inventario');
    }
    // Si se reactiva o pasa a activo sin estar descontado, descuenta del inventario
    else if (status !== 'cancelado' && !order.inventory_deducted) {
      await adjustInventoryForOrder(order, -1);
      toast('📦 Deditos descontados del inventario');
    } else {
      render();
    }

    if (autoWaOn && ['aceptado', 'preparando', 'por_despachar', 'camino', 'entregado'].includes(status)) {
      const waUrl = waNotifyUrl(order);
      const w = window.open(waUrl, '_blank');
      if (!w) {
        pendingWaPrompt = { name: order.customer_name, code: order.order_code, url: waUrl };
        render();
        toast('📲 Toca "Abrir WhatsApp" arriba para avisar al cliente');
      }
    }
  }

  async function printEscPos(o) {
    if (!serialPort || !serialPort.writable) return false;
    try {
      const enc = new TextEncoder();
      const clean = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const line = (s = '') => clean(s) + '\n';
      const sep = '--------------------------------\n';
      const dt = new Date(o.created_at).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      const dInfo = calcOrderDeditos(o);
      const addrFull = [o.address, o.barrio].filter(Boolean).join(', ');

      const chunks = [];
      const pushBytes = arr => chunks.push(new Uint8Array(arr));
      const pushText = txt => chunks.push(enc.encode(txt));

      pushBytes([0x1B, 0x40]); // Init
      pushBytes([0x1B, 0x61, 0x01]); // Center
      pushBytes([0x1B, 0x45, 0x01]); // Bold
      pushText(line(C.business.name || 'DEDITOS CALI'));
      pushText(line(`COMANDA #${o.order_code}`));
      pushBytes([0x1B, 0x45, 0x00]); // Bold off
      pushText(line(dt));
      pushBytes([0x1B, 0x61, 0x00]); // Left
      pushText(sep);

      // 1. ENTREGA
      pushBytes([0x1B, 0x45, 0x01]);
      pushText(line('1. ENTREGA'));
      pushBytes([0x1B, 0x45, 0x00]);
      pushText(line(`Para: ${o.when_text}`));
      pushText(line(`Dir: ${addrFull}`));
      if (o.address_ref) pushText(line(`Ref: ${o.address_ref}`));
      pushText(line(`Cliente: ${o.customer_name} ${o.customer_phone}`));
      pushText(sep);

      // 2. PRODUCTO
      pushBytes([0x1B, 0x45, 0x01]);
      pushText(line('2. PRODUCTO'));
      pushBytes([0x1B, 0x45, 0x00]);
      (o.items || []).forEach(i => {
        pushBytes([0x1B, 0x45, 0x01]);
        pushText(line(`${i.count}x ${i.title} ${money(i.total)}`));
        pushBytes([0x1B, 0x45, 0x00]);
        if (i.detail) pushText(line(`  ${i.detail}`));
      });
      if (dInfo.total) pushText(line(`Total dedos: ${dInfo.total}`));
      if (o.notes) pushText(line(`Notas: ${o.notes}`));
      pushText(sep);

      // 3. TOTAL
      pushBytes([0x1B, 0x45, 0x01]);
      pushText(line('3. TOTAL'));
      pushBytes([0x1B, 0x45, 0x00]);
      pushText(line(`Subtotal: ${money(o.products_total)}`));
      pushText(line(`Domicilio: ${money(o.delivery_fee)}`));
      pushBytes([0x1B, 0x45, 0x01]);
      pushText(line(`TOTAL: ${money(o.total)}`));
      pushBytes([0x1B, 0x45, 0x00]);
      pushText(line(`Pago: ${o.payment_method}`));
      pushText('\n\n\n');
      pushBytes([0x1D, 0x56, 0x41, 0x10]); // Cut

      const writer = serialPort.writable.getWriter();
      for (const ch of chunks) await writer.write(ch);
      writer.releaseLock();
      toast('🖨️ Comanda enviada a impresora 58mm');
      return true;
    } catch (e) {
      serialPort = null;
      $('#printerBtn').textContent = '🔌 Impresora 58mm';
      return false;
    }
  }

  async function printComanda(o) {
    if (serialPort && await printEscPos(o)) return;
    const dt = new Date(o.created_at).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const dInfo = calcOrderDeditos(o);
    const dParts = Object.entries(dInfo.byKey).map(([k, qty]) => {
      const [sz, fid] = k.split(':');
      return `${qty} ${(flavorMeta[fid] && flavorMeta[fid].name) || fid} (${sz === 'mini' ? 'Mini' : 'Trad.'})`;
    });
    const addrFull = [o.address, o.barrio].filter(Boolean).join(', ');
    const itemsHtml = (o.items || []).map(i => `
      <div class="it">
        <div class="row"><b>${i.count} x ${esc(i.title)}</b><span>${money(i.total)}</span></div>
        ${i.detail ? `<div class="sub">Sabores: ${esc(i.detail)}</div>` : ''}
      </div>`).join('');

    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Comanda #${esc(o.order_code)}</title>
      <style>
        @page { size: 58mm auto; margin: 2mm; }
        body { font-family: 'Courier New', monospace; width: 54mm; margin: 0 auto; padding: 4px; color: #000; font-size: 12px; line-height: 1.3; }
        h1 { font-size: 15px; text-align: center; margin: 0 0 2px; }
        .c { text-align: center; font-size: 11px; margin-bottom: 6px; }
        .hr { border-top: 1px dashed #000; margin: 6px 0; }
        .row { display: flex; justify-content: space-between; gap: 6px; }
        .it { margin-bottom: 5px; }
        .sub { font-size: 11px; padding-left: 6px; }
        .tot { font-size: 14px; font-weight: 700; }
        .blk { margin: 4px 0; font-size: 11.5px; }
      </style></head><body>
      <h1>${esc(C.business.name || 'Deditos Cali')}</h1>
      <div class="c">COMANDA #${esc(o.order_code)}<br>${esc(dt)}</div>
      <div class="hr"></div>
      <div class="blk"><b>1. ENTREGA</b></div>
      <div class="blk"><b>Para:</b> ${esc(o.when_text)}</div>
      <div class="blk"><b>Dir:</b> ${esc(addrFull)}${o.address_ref ? `<br><b>Ref:</b> ${esc(o.address_ref)}` : ''}</div>
      <div class="blk"><b>Cliente:</b> ${esc(o.customer_name)} · ${esc(o.customer_phone)}</div>
      <div class="hr"></div>
      <div class="blk"><b>2. PRODUCTO</b></div>
      ${itemsHtml}
      ${dInfo.total ? `<div class="blk"><b>Total dedos: ${dInfo.total}</b>${dParts.length ? `<br>${esc(dParts.join(' · '))}` : ''}</div>` : ''}
      ${o.notes ? `<div class="blk"><b>Notas:</b> ${esc(o.notes)}</div>` : ''}
      <div class="hr"></div>
      <div class="blk"><b>3. TOTAL</b></div>
      <div class="row"><span>Subtotal:</span><span>${money(o.products_total)}</span></div>
      <div class="row"><span>Domicilio${o.zone_name ? ` (${esc(o.zone_name)})` : ''}:</span><span>${money(o.delivery_fee)}</span></div>
      <div class="row tot"><span>TOTAL:</span><span>${money(o.total)}</span></div>
      <div class="blk" style="margin-top:4px"><b>Pago:</b> ${esc(o.payment_method)}</div>
      <div class="hr"></div>
      <div class="c">¡Gracias por tu pedido!</div>
      <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),400);};<\/script>
    </body></html>`;

    const w = window.open('', '_blank', 'width=340,height=600');
    if (!w) { alert('Permite las ventanas emergentes para imprimir la comanda.'); return; }
    w.document.open(); w.document.write(html); w.document.close();
  }

  async function updateStock(invId, newStock) {
    const clean = Math.max(0, Math.round(newStock));
    const { error } = await sb.from('inventory').update({ stock_units: clean, updated_at: new Date().toISOString() }).eq('id', invId);
    if (error) { alert('No se pudo actualizar inventario: ' + error.message); return; }
    const row = inventory.find(x => x.id === invId);
    if (row) row.stock_units = clean;
    renderInventory();
    toast('✅ Inventario actualizado');
  }

  function render() {
    const today = new Date().toDateString();
    const todayOrders = orders.filter(o => new Date(o.created_at).toDateString() === today);
    const todaySales = todayOrders.filter(o => o.status !== 'cancelado').reduce((s, o) => s + (o.total || 0), 0);
    const pendingCount = orders.filter(o => o.status === 'nuevo').length;
    const todayDeditos = todayOrders.filter(o => o.status !== 'cancelado').reduce((s, o) => s + calcOrderDeditos(o).total, 0);

    document.title = pendingCount ? `(${pendingCount}) Nuevo · Admin Deditos Cali` : 'Admin · Deditos Cali';
    $('#tabOrders').innerHTML = `<span class="ti">${IC.orders}</span><span>Pedidos</span>${pendingCount ? `<span class="tbadge">${pendingCount}</span>` : ''}`;

    const banner = $('#newBanner');
    if (pendingCount) {
      banner.classList.remove('hidden');
      banner.innerHTML = `<span style="display:inline-flex;align-items:center;gap:.45rem">${IC.bell} Tienes ${pendingCount} pedido${pendingCount > 1 ? 's nuevos' : ' nuevo'} por revisar</span>${filter !== 'nuevo' ? '<button id="viewNewBtn">Ver nuevos</button>' : ''}`;
      if ($('#viewNewBtn')) $('#viewNewBtn').onclick = () => { filter = 'nuevo'; render(); };
    } else {
      banner.classList.add('hidden');
    }

    const tBanner = $('#trackBanner');
    const liveTrackOrders = orders.filter(o =>
      o.status !== 'entregado' && o.status !== 'cancelado' &&
      trackingMap[o.id] && trackingMap[o.id].active && !dismissedTrackBanners.has(o.id)
    );
    if (tBanner) {
      if (liveTrackOrders.length) {
        const firstO = liveTrackOrders[0];
        const firstTr = trackingMap[firstO.id];
        const extraTxt = liveTrackOrders.length > 1 ? ` (+${liveTrackOrders.length - 1} más)` : '';
        tBanner.classList.remove('hidden');
        tBanner.innerHTML = `
          <span>Domiciliario en ruta · Pedido <b>#${esc(firstO.order_code)}</b> (${esc(firstO.customer_name)})${extraTxt}</span>
          <div class="track-banner-btns">
            <button type="button" id="sendTrackBannerBtn">${IC.send} Enviar rastreo</button>
            <button type="button" id="viewTrackBannerBtn" style="background:rgba(255,255,255,.22);color:#fff">${IC.pin} Ver mapa</button>
          </div>`;
        $('#sendTrackBannerBtn').onclick = () => sendTrackToCustomer(firstO, firstTr);
        $('#viewTrackBannerBtn').onclick = () => openTrackModal(firstTr.track_token);
      } else {
        tBanner.classList.add('hidden');
      }
    }

    const waBan = $('#waPendingBanner');
    if (waBan) {
      if (pendingWaPrompt) {
        waBan.classList.remove('hidden');
        waBan.innerHTML = `
          <span>Aviso listo para WhatsApp · <b>#${esc(pendingWaPrompt.code)}</b> (${esc(pendingWaPrompt.name)})</span>
          <div class="track-banner-btns">
            <a href="${pendingWaPrompt.url}" target="_blank" id="openPendingWaBtn" style="color:#15803D">${IC.msg} Abrir WhatsApp</a>
            <button type="button" id="dismissPendingWaBtn" style="background:rgba(255,255,255,.22);color:#fff">✕</button>
          </div>`;
        $('#openPendingWaBtn').onclick = () => { pendingWaPrompt = null; waBan.classList.add('hidden'); };
        $('#dismissPendingWaBtn').onclick = () => { pendingWaPrompt = null; waBan.classList.add('hidden'); };
      } else {
        waBan.classList.add('hidden');
      }
    }

    $('#kpis').innerHTML = `
      <div class="kpi ${pendingCount ? 'neg' : 'accent'}"><div class="kpi-body"><small>Nuevos</small><b>${pendingCount}</b></div><div class="kpi-ic">${IC.bell}</div></div>
      <div class="kpi"><div class="kpi-body"><small>Pedidos hoy</small><b>${todayOrders.length}</b></div><div class="kpi-ic">${IC.orders}</div></div>
      <div class="kpi"><div class="kpi-body"><small>Dedos hoy</small><b>${todayDeditos}</b></div><div class="kpi-ic">${IC.box}</div></div>
      <div class="kpi pos"><div class="kpi-body"><small>Ventas hoy</small><b>${money(todaySales)}</b></div><div class="kpi-ic">${IC.dollar}</div></div>`;

    // Resumen de cocina (pedidos activos por preparar / preparando)
    const kEl = $('#kitchenSummary');
    if (kEl) {
      const activeOrders = orders.filter(o => o.status === 'nuevo' || o.status === 'aceptado' || o.status === 'preparando');
      const byFlavorMode = {};
      let totPend = 0, totFritos = 0, totCong = 0;
      activeOrders.forEach(o => {
        (o.items || []).forEach(it => {
          if (it.type && it.type !== 'box') return;
          const units = (it.boxQty || 0) * (it.count || 1);
          if (!units) return;
          const sz = it.size || (/mini/i.test(it.title || '') ? 'mini' : 'tradicional');
          const mode = it.mode === 'congelados' ? 'congelados' : 'fritos';
          totPend += units;
          if (mode === 'congelados') totCong += units; else totFritos += units;
          const fls = Array.isArray(it.flavors) && it.flavors.length ? it.flavors : ['sin_sabor'];
          const base = Math.floor(units / fls.length);
          let rem = units % fls.length;
          fls.forEach(fid => {
            const add = base + (rem > 0 ? 1 : 0);
            if (rem > 0) rem--;
            const key = `${sz}:${fid}`;
            if (!byFlavorMode[key]) byFlavorMode[key] = { sz, fid, fritos: 0, cong: 0, total: 0 };
            byFlavorMode[key].total += add;
            if (mode === 'congelados') byFlavorMode[key].cong += add; else byFlavorMode[key].fritos += add;
          });
        });
      });
      if (activeOrders.length && totPend > 0) {
        const invById = Object.fromEntries(inventory.map(r => [r.id, r.stock_units || 0]));
        const chips = Object.values(byFlavorMode).sort((a, b) => b.total - a.total).map(x => {
          const fname = (flavorMeta[x.fid] && flavorMeta[x.fid].name) || (x.fid === 'sin_sabor' ? 'Sin sabor' : x.fid);
          const szLbl = x.sz === 'mini' ? 'Mini' : 'Trad.';
          const stVal = invById[`${x.sz}:${x.fid}`];
          const isShort = stVal != null && stVal < 0;
          const mDetail = [x.fritos ? `${x.fritos} frito` : '', x.cong ? `${x.cong} cong.` : ''].filter(Boolean).join(' · ');
          return `<span class="kitem ${isShort ? 'short' : ''}"><b>${x.total}</b> ${esc(fname)} <small>${szLbl} (${mDetail})${isShort ? ` · faltan ${Math.abs(stVal)}` : ''}</small></span>`;
        }).join('');
        kEl.classList.remove('hidden');
        kEl.innerHTML = `
          <button type="button" class="kitchen-head" id="kitchenToggleBtn">
            <span style="display:inline-flex;align-items:center;gap:.45rem">${IC.flame} <span>Cocina pendiente: <b>${totPend} deditos</b></span> <small>(${activeOrders.length} ped. · ${totFritos} fritos / ${totCong} cong.)</small></span>
            <span style="display:inline-flex;align-items:center;gap:.2rem;color:var(--muted);font-size:.73rem">${kitchenOpen ? 'Ocultar' : 'Desglose'} ${IC.chev}</span>
          </button>
          <div class="kitchen-body ${kitchenOpen ? '' : 'hidden'}">
            <div class="kitchen-grid">${chips}</div>
          </div>`;
        $('#kitchenToggleBtn').onclick = () => {
          kitchenOpen = !kitchenOpen;
          kEl.querySelector('.kitchen-body').classList.toggle('hidden', !kitchenOpen);
          $('#kitchenToggleBtn').lastElementChild.innerHTML = `${kitchenOpen ? 'Ocultar' : 'Desglose'} ${IC.chev}`;
        };
      } else {
        kEl.classList.add('hidden');
      }
    }

    $('#filters').innerHTML = STATUSES.map(s => {
      const cnt = s.id === 'todos' ? orders.length : orders.filter(o => o.status === s.id).length;
      const dot = s.id === 'todos' ? '' : `<i class="cdot" style="background:${s.color}"></i>`;
      return `<button class="chip ${filter === s.id ? 'active' : ''}" data-f="${s.id}">${dot}<span>${s.label}</span><span class="ccnt">${cnt}</span></button>`;
    }).join('');
    document.querySelectorAll('#filters .chip').forEach(b => b.onclick = () => { filter = b.dataset.f; render(); });

    const qNorm = orderSearchQuery.trim().toLowerCase();
    const list = orders.filter(o => {
      if (filter !== 'todos' && o.status !== filter) return false;
      if (!qNorm) return true;
      const hay = `${o.order_code || ''} ${o.customer_name || ''} ${o.customer_phone || ''} ${o.barrio || ''} ${o.address || ''}`.toLowerCase();
      return hay.includes(qNorm);
    });
    const grid = $('#ordersGrid');
    grid.classList.toggle('detailed', viewDensity === 'detailed');
    if (!list.length) {
      grid.innerHTML = `<div class="empty">${qNorm ? `Sin resultados para "${esc(orderSearchQuery)}".` : 'No hay pedidos en esta vista todavía.'}</div>`;
      renderCalendar();
      renderReport();
      return;
    }

    const itemsSig = o => (o.items || []).map(i => `${i.title}|${i.detail || ''}|${i.count}`).sort().join(';');
    function findConflict(o) {
      if (o.status === 'cancelado' || o.duplicate_reviewed) return null;
      const ph = normPhone(o.customer_phone), sig = itemsSig(o);
      if (!ph || !sig) return null;
      const t = new Date(o.created_at).getTime();
      return orders.find(x =>
        x.id !== o.id &&
        x.status !== 'cancelado' &&
        normPhone(x.customer_phone) === ph &&
        itemsSig(x) === sig &&
        Math.abs(t - new Date(x.created_at).getTime()) <= 12 * 3600e3
      ) || null;
    }

    window._orderCardHtml = o => {
      const dt = new Date(o.created_at);
      const timeStr = dt.toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      const waPhone = '57' + normPhone(o.customer_phone);
      const mapUrl = o.lat && o.lng ? `https://maps.google.com/?q=${Number(o.lat)},${Number(o.lng)}` : null;
      const conflict = findConflict(o);
      const isExpanded = expandedOrderIds.has(o.id);

      const conflictHtml = conflict ? `
        <div class="conflict-box">
          <b>Posible pedido repetido (#${esc(conflict.order_code)})</b>
          <span>Mismo celular y productos en menos de 12 h. Confirma si es real:</span>
          <div class="conflict-actions">
            <button class="c-ok" data-valid="${esc(o.id)}">Es válido</button>
            <button class="c-del" data-id="${esc(o.id)}" data-s="cancelado">Cancelar repetido</button>
          </div>
        </div>` : '';

      const items = o.items || [];
      const itemsHtml = items.map(i => `
        <div class="oitem">
          <div><b>${i.count} × ${esc(i.title)}</b>${i.detail ? `<small>${esc(i.detail)}</small>` : ''}</div>
          <b class="num">${money(i.total)}</b>
        </div>`).join('');
      const compactProdTxt = items.map(i => `${i.count}× ${i.title}`).join(' · ') || 'Sin detalle';

      const dInfo = calcOrderDeditos(o);
      const flavorChipsHtml = Object.entries(dInfo.byKey).map(([k, qty]) => {
        const [sz, fid] = k.split(':');
        return `<span class="ftag">${qty} ${esc((flavorMeta[fid] && flavorMeta[fid].name) || fid)} · ${sz === 'mini' ? 'Mini' : 'Trad.'}</span>`;
      }).join('');

      const statusTxt = STATUS_LABELS[o.status] || o.status;
      const tr = trackingMap[o.id];
      const trLive = !!(tr && tr.active && o.status !== 'entregado' && o.status !== 'cancelado');

      let liveTrackBanner = '';
      if (trLive) {
        const updAgo = tr.updated_at ? Math.max(0, Math.round((Date.now() - new Date(tr.updated_at).getTime()) / 1000)) : 0;
        const updLbl = updAgo < 60 ? `hace ${updAgo} s` : `hace ${Math.round(updAgo / 60)} min`;
        liveTrackBanner = `
          <div class="track-box live">
            <div class="tb-top"><span>● Domiciliario en ruta · ${updLbl}</span><button type="button" data-trk-view="${tr.track_token}" style="border:0;background:transparent;color:#0F766E;font-weight:800;padding:0;font-size:.74rem">Ver mapa →</button></div>
            <div class="tb-actions">
              <button type="button" class="tb-go" data-trk-wa="${o.id}">${IC.send} Enviar rastreo</button>
              <button type="button" data-trk-copy="${o.id}">${IC.copy} Copiar link</button>
            </div>
          </div>`;
      }

      const dispatchTrackBox = (!trLive && (o.status === 'preparando' || o.status === 'por_despachar' || o.status === 'camino')) ? `
        <div class="track-box">
          <div class="tb-top"><span>Enlace domiciliario</span><small style="color:var(--muted)">${tr ? 'Listo · esperando inicio' : 'Sin enviar'}</small></div>
          <div class="tb-actions">
            <button type="button" data-drv-wa="${o.id}">${IC.send} Enviar a domi</button>
            <button type="button" data-drv-copy="${o.id}">${IC.copy} Copiar link</button>
          </div>
        </div>` : '';

      let primaryBtn = '';
      if (o.status === 'nuevo') primaryBtn = `<button class="btn-main" data-id="${o.id}" data-s="aceptado">${IC.check} Aceptar</button>`;
      else if (o.status === 'aceptado') primaryBtn = `<button class="btn-main" data-id="${o.id}" data-s="preparando">${IC.flame} Preparar</button>`;
      else if (o.status === 'preparando') primaryBtn = `<button class="btn-main" data-id="${o.id}" data-s="por_despachar">${IC.pkg} Por despachar</button>`;
      else if (o.status === 'por_despachar' || o.status === 'camino') primaryBtn = `<button class="btn-main" data-id="${o.id}" data-s="entregado">${IC.check} Entregado</button>`;
      else if (o.status === 'cancelado') primaryBtn = `<button class="btn-main" data-id="${o.id}" data-s="nuevo">${IC.undo} Reactivar</button>`;

      const secBtns = [];
      if (o.status === 'preparando') secBtns.push(`<button type="button" data-id="${o.id}" data-s="aceptado">${IC.undo} Por preparar</button>`);
      if (o.status === 'por_despachar' || o.status === 'camino') secBtns.push(`<button type="button" data-id="${o.id}" data-s="preparando">${IC.undo} Preparar</button>`);
      if (o.status !== 'cancelado' && o.status !== 'entregado') secBtns.push(`<button type="button" class="danger" data-id="${o.id}" data-s="cancelado">${IC.x} Rechazar</button>`);

      const shortPlace = [o.customer_name, o.barrio || o.address].filter(Boolean).join(' · ');

      return `<article class="ocard st-${esc(o.status)} ${conflict ? 'conflict' : ''} ${isExpanded ? 'expanded' : ''}" data-card="${esc(o.id)}">
        <div class="ohead">
          <div class="ohead-l">
            <span class="ocode">#${esc(o.order_code)}</span>
            <span class="badge"><i></i>${esc(statusTxt)}</span>
            <span class="otime">${esc(timeStr)}</span>
          </div>
          <span class="ohead-total">${money(o.total)}</span>
        </div>

        <div class="obody">
          ${conflictHtml}

          <!-- 1. Entrega (resumen compacto siempre visible) -->
          <div class="ostep-row">
            <span class="ostep-n">1</span>
            <div class="ostep-c">
              <div class="owhen">${IC.clock} <span>${esc(o.when_text)}</span></div>
              <div class="oplace">
                <span class="oplace-txt">${esc(shortPlace)}</span>
                <span class="oquick-icons">
                  <a class="qico" href="tel:${esc(o.customer_phone)}" title="Llamar">${IC.phone}</a>
                  <a class="qico wa" href="https://wa.me/${waPhone}" target="_blank" title="Chat WhatsApp">${IC.msg}</a>
                  ${mapUrl ? `<a class="qico" href="${mapUrl}" target="_blank" title="Ver en Google Maps">${IC.pin}</a>` : ''}
                </span>
              </div>
            </div>
          </div>

          <!-- 2. Producto (resumen escaneable) -->
          <div class="ostep-row">
            <span class="ostep-n">2</span>
            <div class="ostep-c oprod-compact">
              ${dInfo.total ? `<span class="dedos-pill">${dInfo.total} und</span>` : ''}
              <span class="oprod-line">${esc(compactProdTxt)}</span>
              ${o.notes ? '<span class="note-flag">Nota</span>' : ''}
            </div>
          </div>

          <!-- 3. Total y pago -->
          <div class="ostep-row">
            <span class="ostep-n">3</span>
            <div class="ostep-c opay-strip">
              <span style="display:inline-flex;align-items:center;gap:.32rem;flex-wrap:wrap">
                <span class="pay-pill">${esc(o.payment_method)}</span>
                ${o.status !== 'cancelado' ? `<button type="button" class="paid-btn ${o.paid ? 'is-paid' : 'unpaid'}" data-paid="${o.id}" title="Cambiar estado de pago">${o.paid ? `${IC.check} Pagado` : 'Por cobrar'}</button>` : ''}
              </span>
              <span class="num">Prod ${money(o.products_total)} + Envío ${money(o.delivery_fee)}</span>
            </div>
          </div>

          ${liveTrackBanner}

          <!-- Detalle expandible (en orden 1. Entrega -> 2. Producto -> 3. Total) -->
          <div class="odetails">
            <div>
              <div class="osec">1. Entrega completa</div>
              <div class="ometa-full">
                <span><b>Dirección:</b> ${esc(o.address)}${o.barrio ? ', ' + esc(o.barrio) : ''}${o.address_ref ? ` (${esc(o.address_ref)})` : ''}</span>
                ${o.zone_name ? `<span><b>Zona:</b> ${esc(o.zone_name)} (${o.distance_km} km) ${mapUrl ? `· <a href="${mapUrl}" target="_blank">Ver mapa ↗</a>` : ''}</span>` : ''}
                <span><b>Cliente:</b> ${esc(o.customer_name)} · <a href="tel:${esc(o.customer_phone)}">${esc(o.customer_phone)}</a></span>
              </div>
            </div>
            <div>
              <div class="osec">2. Detalle de producto ${o.inventory_deducted ? '· Inventario descontado' : '· Sin descontar'}</div>
              <div class="oitems">${itemsHtml}</div>
              ${flavorChipsHtml ? `<div class="flavor-tags" style="margin-top:.4rem">${flavorChipsHtml}</div>` : ''}
              ${o.notes ? `<div class="onotes" style="margin-top:.4rem"><b>Nota:</b> ${esc(o.notes)}</div>` : ''}
            </div>
            ${dispatchTrackBox}
            ${secBtns.length ? `<div class="osec-actions">${secBtns.join('')}</div>` : ''}
          </div>

          <!-- Barra de acciones limpia -->
          <div class="oactions">
            ${primaryBtn}
            <button type="button" class="btn-ico wa" data-wa="${o.id}" title="Avisar estado por WhatsApp">${IC.msg}</button>
            <button type="button" class="btn-ico" data-print="${o.id}" title="Imprimir comanda">${IC.print}</button>
            <button type="button" class="btn-ico btn-toggle" data-toggle-detail="${o.id}" title="Ver detalle">${isExpanded ? 'Ocultar' : 'Detalle'} ${IC.chev}</button>
          </div>
        </div>
      </article>`;
    };

    window._bindOrderActions = root => {
      root.querySelectorAll('button[data-s]').forEach(b => b.onclick = () => setStatus(b.dataset.id, b.dataset.s, b));
      root.querySelectorAll('button[data-paid]').forEach(b => b.onclick = () => togglePaid(b.dataset.paid, b));
      root.querySelectorAll('.conflict-actions button[data-valid]').forEach(b => b.onclick = async () => {
        b.disabled = true;
        const { error } = await sb.from('orders').update({ duplicate_reviewed: true }).eq('id', b.dataset.valid);
        if (error) { b.disabled = false; alert(error.message); return; }
        const ord = orders.find(x => x.id === b.dataset.valid);
        if (ord) ord.duplicate_reviewed = true;
        toast('Marcado como pedido válido');
        render();
      });
      root.querySelectorAll('button[data-toggle-detail]').forEach(b => b.onclick = () => {
        const id = b.dataset.toggleDetail;
        const card = b.closest('.ocard');
        if (!card) return;
        const open = !card.classList.contains('expanded');
        card.classList.toggle('expanded', open);
        if (open) expandedOrderIds.add(id); else expandedOrderIds.delete(id);
        b.innerHTML = `${open ? 'Ocultar' : 'Detalle'} ${IC.chev}`;
      });
      root.querySelectorAll('.oactions button[data-wa]').forEach(b => b.onclick = () => {
        const o = orders.find(x => x.id === b.dataset.wa);
        if (o) window.open(waNotifyUrl(o), '_blank');
      });
      root.querySelectorAll('button[data-drv-wa]').forEach(b => b.onclick = async () => {
        const o = orders.find(x => x.id === b.dataset.drvWa);
        if (!o) return;
        const tr = trackingMap[o.id] || await ensureTrackingForOrder(o.id);
        if (!tr) return;
        const drvUrl = driverPageUrl(tr.driver_token);
        const msg = `🛵 Domicilio Deditos Cali · Pedido #${o.order_code}\n👤 ${o.customer_name} (${o.customer_phone})\n📍 ${o.address}${o.barrio ? ', ' + o.barrio : ''}${o.address_ref ? ' (' + o.address_ref + ')' : ''}\n💵 ${money(o.total)} · ${o.payment_method}\n\nAbre este enlace al salir para compartir tu ubicación en vivo:\n${drvUrl}`;
        const w = window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
        if (!w) copyUrlText(drvUrl, 'Enlace de domiciliario copiado');
      });
      root.querySelectorAll('button[data-drv-copy]').forEach(b => b.onclick = async () => {
        const tr = trackingMap[b.dataset.drvCopy] || await ensureTrackingForOrder(b.dataset.drvCopy);
        if (tr) copyUrlText(driverPageUrl(tr.driver_token), 'Link de domiciliario copiado');
      });
      root.querySelectorAll('button[data-trk-wa]').forEach(b => b.onclick = () => {
        const o = orders.find(x => x.id === b.dataset.trkWa);
        const tr = trackingMap[b.dataset.trkWa];
        if (o && tr) sendTrackToCustomer(o, tr);
      });
      root.querySelectorAll('button[data-trk-copy]').forEach(b => b.onclick = () => {
        const tr = trackingMap[b.dataset.trkCopy];
        if (tr) copyUrlText(trackPageUrl(tr.track_token), 'Enlace de rastreo copiado');
      });
      root.querySelectorAll('button[data-trk-view]').forEach(b => b.onclick = () => {
        openTrackModal(b.dataset.trkView);
      });
      root.querySelectorAll('.oactions button[data-print]').forEach(b => b.onclick = () => {
        const o = orders.find(x => x.id === b.dataset.print);
        if (o) printComanda(o);
      });
    };

    grid.innerHTML = list.map(window._orderCardHtml).join('');
    window._bindOrderActions(grid);
    renderCalendar();
    renderReport();
    if (openModalOrderId) {
      const cur = orders.find(x => x.id === openModalOrderId);
      if (cur) { $('#orderModalBody').innerHTML = window._orderCardHtml(cur); window._bindOrderActions($('#orderModalBody')); }
    }
  }

  function renderInventory() {
    const trad = inventory.filter(x => x.size === 'tradicional');
    const mini = inventory.filter(x => x.size === 'mini');
    const sum = arr => arr.reduce((s, x) => s + (x.stock_units || 0), 0);
    const lowCount = inventory.filter(isLowStock).length;

    $('#tabInventory').innerHTML = `<span class="ti">${IC.box}</span><span>Stock</span>${lowCount ? `<span class="tbadge">${lowCount}</span>` : ''}`;
    $('#invKpis').innerHTML = `
      <div class="kpi accent"><div class="kpi-body"><small>Tradicionales</small><b>${sum(trad)}</b></div><div class="kpi-ic">${IC.box}</div></div>
      <div class="kpi"><div class="kpi-body"><small>Mini</small><b>${sum(mini)}</b></div><div class="kpi-ic">${IC.box}</div></div>
      <div class="kpi ${lowCount ? 'neg' : 'pos'}"><div class="kpi-body"><small>Stock bajo (≤30 / ≤50)</small><b>${lowCount}</b></div><div class="kpi-ic">${IC.alert}</div></div>`;

    const INV_FILTERS = [
      { id: 'todos', label: 'Todos' },
      { id: 'tradicional', label: 'Tradicional (8×2 cm)' },
      { id: 'mini', label: 'Mini (5×2 cm)' },
      { id: 'bajo', label: `⚠️ Stock bajo (${lowCount})` }
    ];
    $('#invFilters').innerHTML = INV_FILTERS.map(f =>
      `<button class="chip ${invFilter === f.id ? 'active' : ''}" data-if="${f.id}">${f.label}</button>`
    ).join('');
    document.querySelectorAll('#invFilters .chip').forEach(b => b.onclick = () => { invFilter = b.dataset.if; renderInventory(); });

    const cardHtml = r => {
      const meta = flavorMeta[r.flavor_id] || {};
      const st = r.stock_units || 0;
      const cls = st <= lowLimit(r) ? 'low' : (st <= medLimit(r) ? 'med' : '');
      const pct = Math.max(0, Math.min(100, Math.round((st / medLimit(r)) * 100)));
      const subLbl = st < 0 ? `⚠️ Faltan ${Math.abs(st)} por producir` : (r.size === 'mini' ? 'Mini 5×2 cm · mín 50' : 'Tradicional 8×2 cm · mín 30');
      return `
        <div class="inv-card ${cls}">
          <div class="inv-top">
            <div class="inv-name">
              <span class="inv-dot" style="background:${meta.color || '#FFE3CC'}">${meta.emoji || '🥢'}</span>
              <div><b>${r.flavor_name}</b><small>${subLbl}</small></div>
            </div>
            <div class="inv-stock">${st}<small>und</small></div>
          </div>
          <div class="inv-bar"><i style="width:${pct}%"></i></div>
          <div class="inv-controls">
            <div class="inv-btns">
              <button data-inv="${r.id}" data-d="-10">−10</button>
              <button data-inv="${r.id}" data-d="-5">−5</button>
              <button data-inv="${r.id}" data-d="10">+10</button>
              <button data-inv="${r.id}" data-d="25">+25</button>
              <button data-inv="${r.id}" data-d="50">+50</button>
            </div>
            <div class="inv-set">
              <input type="number" min="0" value="${st}" data-set="${r.id}" aria-label="Stock ${r.flavor_name}" />
              <button data-save="${r.id}">Guardar</button>
            </div>
          </div>
        </div>`;
    };

    const groupHtml = (title, items) => items.length ? `
      <div class="inv-group">
        <h2>${title}</h2>
        <div class="inv-grid">${items.map(cardHtml).join('')}</div>
      </div>` : '';

    let html = '';
    if (invFilter === 'bajo') {
      const lows = inventory.filter(isLowStock);
      html = lows.length ? groupHtml('⚠️ Sabores con stock bajo (≤30 Trad / ≤50 Mini)', lows) : '<div class="empty">🎉 ¡Todo tu inventario está por encima del mínimo (30 Tradicional / 50 Mini)!</div>';
    } else if (invFilter === 'tradicional') {
      html = groupHtml('📏 Tamaño Tradicional (8 × 2 cm)', trad);
    } else if (invFilter === 'mini') {
      html = groupHtml('📏 Tamaño Mini (5 × 2 cm)', mini);
    } else {
      html = groupHtml('📏 Tamaño Tradicional (8 × 2 cm)', trad) + groupHtml('📏 Tamaño Mini (5 × 2 cm)', mini);
    }

    $('#inventoryBody').innerHTML = inventory.length
      ? html
      : '<div class="empty">Haz clic en <b>🔄 Sincronizar sabores del menú</b> para inicializar el inventario.</div>';

    document.querySelectorAll('.inv-btns button[data-inv]').forEach(b => b.onclick = () => {
      const row = inventory.find(x => x.id === b.dataset.inv);
      if (row) updateStock(row.id, (row.stock_units || 0) + +b.dataset.d);
    });
    document.querySelectorAll('.inv-set input[data-set]').forEach(inp => inp.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); updateStock(inp.dataset.set, +inp.value); }
    });
    document.querySelectorAll('.inv-set button[data-save]').forEach(b => b.onclick = () => {
      const inp = document.querySelector(`.inv-set input[data-set="${b.dataset.save}"]`);
      if (inp) updateStock(b.dataset.save, +inp.value);
    });
  }

  // ---------------- Calendario de pedidos + Modal ----------------
  function orderDateKey(o) {
    if (o.scheduled_date) return String(o.scheduled_date).slice(0, 10);
    const d = new Date(o.created_at);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function openOrderModal(orderId) {
    const o = orders.find(x => x.id === orderId);
    if (!o || !window._orderCardHtml) return;
    openModalOrderId = orderId;
    $('#orderModalBody').innerHTML = window._orderCardHtml(o);
    window._bindOrderActions($('#orderModalBody'));
    $('#orderModal').classList.remove('hidden');
  }
  $('#closeOrderModal').onclick = () => { openModalOrderId = null; $('#orderModal').classList.add('hidden'); };
  $('#orderModal').onclick = e => { if (e.target === $('#orderModal')) { openModalOrderId = null; $('#orderModal').classList.add('hidden'); } };

  function renderCalendar() {
    const y = calDate.getFullYear(), m = calDate.getMonth();
    const calPane = $('#calendarPane');
    if (calPane && !calPane.classList.contains('hidden')) {
      const mStart = new Date(y, m, 1, 0, 0, 0, 0).toISOString();
      const mEnd = new Date(y, m + 1, 0, 23, 59, 59, 999).toISOString();
      const ymStart = `${y}-${String(m + 1).padStart(2, '0')}-01`;
      const ymEnd = `${y}-${String(m + 1).padStart(2, '0')}-${String(new Date(y, m + 1, 0).getDate()).padStart(2, '0')}`;
      ensureOrdersLoaded(`cal:${y}-${m}`, null, null, `and(created_at.gte.${mStart},created_at.lte.${mEnd}),and(scheduled_date.gte.${ymStart},scheduled_date.lte.${ymEnd})`);
    }
    const todayD = new Date();
    const todayKey = `${todayD.getFullYear()}-${String(todayD.getMonth() + 1).padStart(2, '0')}-${String(todayD.getDate()).padStart(2, '0')}`;
    if (!calSelectedDay) calSelectedDay = todayKey;

    $('#calTitle').textContent = new Date(y, m, 1).toLocaleString('es-CO', { month: 'long', year: 'numeric' });
    const byDay = {};
    orders.filter(o => o.status !== 'cancelado').forEach(o => {
      const k = orderDateKey(o);
      if (!byDay[k]) byDay[k] = [];
      byDay[k].push(o);
    });

    const firstDow = (new Date(y, m, 1).getDay() + 6) % 7; // Lunes = 0
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const dows = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => `<div class="cal-dow">${d}</div>`).join('');
    let cells = dows + '<div class="cal-day empty"></div>'.repeat(firstDow);

    for (let day = 1; day <= daysInMonth; day++) {
      const k = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const list = byDay[k] || [];
      const pills = list.slice(0, 3).map(o =>
        `<div class="cal-pill st-${esc(o.status)}" data-open="${esc(o.id)}">#${esc(o.order_code)} ${esc(o.customer_name.split(' ')[0])}</div>`
      ).join('') + (list.length > 3 ? `<div class="cal-pill">+${list.length - 3} más</div>` : '');
      cells += `<div class="cal-day ${k === todayKey ? 'today' : ''} ${k === calSelectedDay ? 'sel' : ''}" data-day="${k}">
        <div class="cal-num"><span>${day}</span>${list.length ? `<span class="cal-cnt">${list.length}</span>` : ''}</div>
        ${pills}
      </div>`;
    }
    $('#calGrid').innerHTML = cells;

    document.querySelectorAll('#calGrid .cal-pill[data-open]').forEach(p => p.onclick = e => {
      e.stopPropagation();
      openOrderModal(p.dataset.open);
    });
    document.querySelectorAll('#calGrid .cal-day[data-day]').forEach(c => c.onclick = () => {
      calSelectedDay = c.dataset.day;
      renderCalendar();
    });

    const dayList = byDay[calSelectedDay] || [];
    $('#calDayTitle').textContent = `Pedidos del ${calSelectedDay} (${dayList.length})`;
    if (window._orderCardHtml) {
      $('#calDayOrders').innerHTML = dayList.length
        ? dayList.map(window._orderCardHtml).join('')
        : '<div class="empty">No hay pedidos para esta fecha.</div>';
      window._bindOrderActions($('#calDayOrders'));
    }
  }
  $('#calPrev').onclick = () => { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); };
  $('#calNext').onclick = () => { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); };

  // ---------------- Menú, Tarifas y Bloqueos de Agenda ----------------
  const fmtSlotHour = h => `${((h + 11) % 12) + 1}:00 ${h < 12 ? 'AM' : 'PM'}`;
  function allScheduleSlots() {
    const out = [];
    const o = C.business.openHour ?? 6, cl = C.business.closeHour ?? 19, blk = C.business.blockedHours || [12];
    for (let h = o; h < cl; h++) {
      if (blk.includes(h)) continue;
      out.push(`${fmtSlotHour(h)} - ${fmtSlotHour(h + 1)}`);
    }
    return out;
  }

  async function saveMenuOverrides() {
    const { error } = await sb.from('menu_overrides').upsert({
      id: 'default',
      disabled_flavors: menuOverrides.disabled_flavors,
      price_overrides: menuOverrides.price_overrides,
      payment_overrides: menuOverrides.payment_overrides || {},
      delivery_overrides: menuOverrides.delivery_overrides || {},
      blocked_slots: menuOverrides.blocked_slots || { dates: [], slots: [] },
      updated_at: new Date().toISOString()
    });
    if (error) { alert('No se pudo guardar (si agregaste tarifas/bloqueos, ejecuta primero supabase-setup.sql): ' + error.message); return; }
    toast('Configuración actualizada en la tienda');
    renderMenuAdmin();
  }

  function renderMenuAdmin() {
    const pane = $('#menuPane');
    if (!pane) return;
    const dis = new Set(menuOverrides.disabled_flavors || []);
    const po = menuOverrides.price_overrides || {};
    const allFlavors = [...(C.classicFlavors || []), ...(C.premiumFlavors || [])];

    const boxInputs = [];
    ['fritos', 'congelados'].forEach(mode => {
      ['tradicional', 'mini'].forEach(sz => {
        (C.boxes[mode][sz] || []).forEach(b => {
          const k = `${mode}:${sz}:${b.qty}`;
          const val = po[k] != null ? po[k] : b.price;
          boxInputs.push(`<div class="price-row"><span>${mode === 'fritos' ? '🔥' : '❄️'} ${sz === 'mini' ? 'Mini' : 'Trad.'} x${b.qty}</span><input type="number" min="1000" step="500" data-pk="${k}" value="${val}" /></div>`);
        });
      });
    });
    (C.premiumFlavors || []).forEach(pf => {
      ['fritos', 'congelados'].forEach(mode => {
        (pf.prices[mode] || []).forEach(b => {
          const k = `premium:${pf.id}:${mode}:${b.qty}`;
          const val = po[k] != null ? po[k] : b.price;
          boxInputs.push(`<div class="price-row"><span>⭐ ${pf.name} ${mode === 'fritos' ? 'Frito' : 'Cong.'} x${b.qty}</span><input type="number" min="1000" step="500" data-pk="${k}" value="${val}" /></div>`);
        });
      });
    });

    const payOv = menuOverrides.payment_overrides || {};
    const payMethods = C.business.paymentMethods || [];
    const payRowsHtml = payMethods.map(m => {
      const cfgDet = (C.business.paymentDetails && C.business.paymentDetails[m]) || {};
      const ov = payOv[m] || {};
      const enabled = ov.enabled !== false;
      const val = ov.value != null ? ov.value : (cfgDet.value || '');
      const note = ov.note != null ? ov.note : (cfgDet.note || '');
      return `<div class="price-row" style="flex-direction:column;align-items:stretch;gap:.45rem">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem">
          <b>${esc(m)}</b>
          <button type="button" class="tog-btn ${enabled ? '' : 'off'}" style="padding:.28rem .65rem;font-size:.76rem" data-pay-tog="${esc(m)}">${enabled ? '✅ Activo' : '⏸️ Pausado'}</button>
        </div>
        <input type="text" data-pay-val="${esc(m)}" value="${esc(val)}" placeholder="Número / cuenta / llave (opcional)" style="width:100%;text-align:left" />
        <input type="text" data-pay-note="${esc(m)}" value="${esc(note)}" placeholder="Nota para el cliente (opcional)" style="width:100%;text-align:left;font-weight:400" />
      </div>`;
    }).join('');

    pane.innerHTML = `
      <div class="menu-sec">
        <h3>🧀 Activar o pausar sabores en la tienda</h3>
        <div class="tog-grid">${allFlavors.map(f => {
          const off = dis.has(f.id);
          return `<button class="tog-btn ${off ? 'off' : ''}" data-tog="${f.id}"><span>${f.emoji} ${f.name}</span><span>${off ? '⏸️ Pausado' : '✅ Activo'}</span></button>`;
        }).join('')}</div>
      </div>
      <div class="menu-sec">
        <h3>💳 Métodos de pago y cuentas</h3>
        <div class="price-grid">${payRowsHtml}</div>
        <div style="margin-top:1rem;display:flex;justify-content:flex-end">
          <button class="btn btn-primary" id="savePayBtn">💾 Guardar métodos de pago</button>
        </div>
      </div>
      <div class="menu-sec">
        <h3>💲 Editar precios de cajas</h3>
        <div class="price-grid">${boxInputs.join('')}</div>
        <div style="margin-top:1rem;display:flex;justify-content:flex-end">
          <button class="btn btn-primary" id="savePricesBtn">💾 Guardar precios</button>
        </div>
      </div>
      <div class="menu-sec">
        <h3>📊 Costo unitario estimado por dedito (para Reporte)</h3>
        <div class="price-grid">
          <div class="price-row"><span>🥖 Tradicional (8×2 cm) c/u</span><input type="number" min="0" step="50" data-pk="cost:tradicional" value="${po['cost:tradicional'] != null ? po['cost:tradicional'] : ''}" placeholder="Ej: 1100" /></div>
          <div class="price-row"><span>🤏 Mini (5×2 cm) c/u</span><input type="number" min="0" step="50" data-pk="cost:mini" value="${po['cost:mini'] != null ? po['cost:mini'] : ''}" placeholder="Ej: 750" /></div>
        </div>
        <div style="margin-top:1rem;display:flex;justify-content:flex-end">
          <button class="btn btn-primary" id="saveCostBtn">💾 Guardar costos</button>
        </div>
      </div>
      <div class="menu-sec">
        <h3>🛵 Tarifas de domicilio por radio (km)</h3>
        <div class="price-grid">${(C.deliveryZones || []).map(z => {
          const delOv = menuOverrides.delivery_overrides || {};
          const val = delOv[String(z.maxKm)] != null ? delOv[String(z.maxKm)] : z.price;
          return `<div class="price-row"><span>${esc(z.name)} (hasta ${z.maxKm} km)</span><input type="number" min="0" step="500" data-dk="${z.maxKm}" value="${val}" /></div>`;
        }).join('')}</div>
        <div style="margin-top:1rem;display:flex;justify-content:flex-end">
          <button class="btn btn-primary" id="saveDeliveryBtn">💾 Guardar tarifas de domicilio</button>
        </div>
      </div>
      <div class="menu-sec">
        <h3>🚫 Cerrar fechas o franjas horarias (Agenda)</h3>
        <p style="font-size:.78rem;color:var(--muted);margin:0 0 .75rem">Bloquea un día festivo, cierre puntual o una franja horaria específica para que no se puedan agendar pedidos en la tienda ni en el bot.</p>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center">
          <input type="date" id="blkDateIn" style="border:1px solid var(--border);border-radius:10px;padding:.45rem .65rem;font-family:inherit;font-size:.82rem;background:var(--surface-2)" />
          <button type="button" class="btn btn-ghost" id="blkAddDateBtn">Cerrar día completo</button>
          <select id="blkSlotSel" style="border:1px solid var(--border);border-radius:10px;padding:.45rem .65rem;font-family:inherit;font-size:.82rem;background:var(--surface-2)">${allScheduleSlots().map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select>
          <button type="button" class="btn btn-primary" id="blkAddSlotBtn">Bloquear franja</button>
        </div>
        <div class="blk-chips" id="blkChipsList">${
          ((menuOverrides.blocked_slots && menuOverrides.blocked_slots.dates) || []).map(d =>
            `<span class="blk-chip">Día cerrado: ${esc(d)} <button type="button" data-unblk-date="${esc(d)}">✕</button></span>`
          ).concat(
            ((menuOverrides.blocked_slots && menuOverrides.blocked_slots.slots) || []).map(s =>
              `<span class="blk-chip">${esc(s.replace('|', ' · '))} <button type="button" data-unblk-slot="${esc(s)}">✕</button></span>`
            )
          ).join('') || '<small style="color:var(--muted)">No hay fechas ni franjas bloqueadas manualmente.</small>'
        }</div>
      </div>`;

    pane.querySelectorAll('.tog-btn[data-tog]').forEach(b => b.onclick = () => {
      const id = b.dataset.tog;
      if (dis.has(id)) dis.delete(id); else dis.add(id);
      menuOverrides.disabled_flavors = [...dis];
      saveMenuOverrides();
    });
    pane.querySelectorAll('[data-pay-tog]').forEach(b => b.onclick = () => {
      const m = b.dataset.payTog;
      const cur = (menuOverrides.payment_overrides && menuOverrides.payment_overrides[m]) || {};
      const nextEnabled = cur.enabled === false;
      menuOverrides.payment_overrides = { ...menuOverrides.payment_overrides, [m]: { ...cur, enabled: nextEnabled } };
      saveMenuOverrides();
    });
    $('#savePayBtn').onclick = () => {
      const nextPay = { ...(menuOverrides.payment_overrides || {}) };
      payMethods.forEach(m => {
        const valEl = pane.querySelector(`[data-pay-val="${CSS.escape(m)}"]`);
        const noteEl = pane.querySelector(`[data-pay-note="${CSS.escape(m)}"]`);
        const cur = nextPay[m] || {};
        nextPay[m] = {
          enabled: cur.enabled !== false,
          value: valEl ? valEl.value.trim() : (cur.value || ''),
          note: noteEl ? noteEl.value.trim() : (cur.note || '')
        };
      });
      menuOverrides.payment_overrides = nextPay;
      saveMenuOverrides();
    };
    const savePriceOverrides = () => {
      const next = {};
      pane.querySelectorAll('.price-row input[data-pk]').forEach(inp => {
        const v = Math.round(+inp.value);
        if (v > 0) next[inp.dataset.pk] = v;
      });
      menuOverrides.price_overrides = next;
      saveMenuOverrides();
    };
    $('#savePricesBtn').onclick = savePriceOverrides;
    $('#saveCostBtn').onclick = savePriceOverrides;
    $('#saveDeliveryBtn').onclick = () => {
      const nextDel = {};
      pane.querySelectorAll('.price-row input[data-dk]').forEach(inp => {
        const v = Math.round(+inp.value);
        if (v > 0) nextDel[inp.dataset.dk] = v;
      });
      menuOverrides.delivery_overrides = nextDel;
      saveMenuOverrides();
    };
    const todayLocalIso = (() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; })();
    if ($('#blkDateIn')) $('#blkDateIn').value = todayLocalIso;
    $('#blkAddDateBtn').onclick = () => {
      const d = $('#blkDateIn').value;
      if (!d) return;
      const cur = menuOverrides.blocked_slots || { dates: [], slots: [] };
      const dates = new Set(cur.dates || []);
      dates.add(d);
      menuOverrides.blocked_slots = { dates: [...dates].sort(), slots: cur.slots || [] };
      saveMenuOverrides();
    };
    $('#blkAddSlotBtn').onclick = () => {
      const d = $('#blkDateIn').value;
      const s = $('#blkSlotSel').value;
      if (!d || !s) return;
      const cur = menuOverrides.blocked_slots || { dates: [], slots: [] };
      const slots = new Set(cur.slots || []);
      slots.add(`${d}|${s}`);
      menuOverrides.blocked_slots = { dates: cur.dates || [], slots: [...slots].sort() };
      saveMenuOverrides();
    };
    pane.querySelectorAll('[data-unblk-date]').forEach(b => b.onclick = () => {
      const cur = menuOverrides.blocked_slots || { dates: [], slots: [] };
      menuOverrides.blocked_slots = { dates: (cur.dates || []).filter(x => x !== b.dataset.unblkDate), slots: cur.slots || [] };
      saveMenuOverrides();
    });
    pane.querySelectorAll('[data-unblk-slot]').forEach(b => b.onclick = () => {
      const cur = menuOverrides.blocked_slots || { dates: [], slots: [] };
      menuOverrides.blocked_slots = { dates: cur.dates || [], slots: (cur.slots || []).filter(x => x !== b.dataset.unblkSlot) };
      saveMenuOverrides();
    });
  }

  // ---------------- Contabilidad, Gastos, Gráficos y CSV ----------------
  function periodBounds(period) {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    const startOfToday = new Date(y, m, d, 0, 0, 0, 0);
    if (period === 'hoy') return { from: startOfToday, to: new Date(y, m, d, 23, 59, 59, 999) };
    if (period === '7d') return { from: new Date(y, m, d - 6, 0, 0, 0, 0), to: new Date(y, m, d, 23, 59, 59, 999) };
    if (period === 'mes') return { from: new Date(y, m, 1, 0, 0, 0, 0), to: new Date(y, m + 1, 0, 23, 59, 59, 999) };
    if (period === 'mes_ant') return { from: new Date(y, m - 1, 1, 0, 0, 0, 0), to: new Date(y, m, 0, 23, 59, 59, 999) };
    return { from: null, to: null };
  }

  function inPeriod(dateObj, bounds) {
    if (!bounds.from) return true;
    return dateObj >= bounds.from && dateObj <= bounds.to;
  }

  function destroyCharts() {
    Object.values(chartInstances).forEach(ch => { try { ch.destroy(); } catch (e) {} });
    chartInstances = {};
  }

  function renderReport() {
    const pane = $('#reportPane');
    if (!pane || pane.classList.contains('hidden')) return;
    destroyCharts();

    const bounds = periodBounds(reportPeriod);
    if (reportPeriod === 'mes' || reportPeriod === 'mes_ant') {
      ensureOrdersLoaded(`rep:${reportPeriod}:${bounds.from.toISOString().slice(0, 7)}`, bounds.from.toISOString(), bounds.to.toISOString());
    } else if (reportPeriod === 'todo') {
      ensureOrdersLoaded('rep:todo', null, null);
    }
    const allInPeriod = orders.filter(o => inPeriod(new Date(o.created_at), bounds));
    const valid = allInPeriod.filter(o => o.status !== 'cancelado');
    const canceled = allInPeriod.filter(o => o.status === 'cancelado');
    const expList = expenses.filter(e => {
      const [yy, mm, dd] = String(e.expense_date).slice(0, 10).split('-').map(Number);
      return inPeriod(new Date(yy, mm - 1, dd, 12, 0, 0), bounds);
    });

    const totalSales = valid.reduce((s, o) => s + (o.total || 0), 0);
    const totalPaidSales = valid.filter(o => o.paid).reduce((s, o) => s + (o.total || 0), 0);
    const totalUnpaidSales = totalSales - totalPaidSales;
    const totalDelivery = valid.reduce((s, o) => s + (o.delivery_fee || 0), 0);
    const totalProducts = valid.reduce((s, o) => s + (o.products_total || 0), 0);
    const totalExpenses = expList.reduce((s, e) => s + (e.amount || 0), 0);
    const netProfit = totalSales - totalExpenses;
    const marginPct = totalSales > 0 ? Math.round((netProfit / totalSales) * 100) : 0;
    const avgTicket = valid.length ? Math.round(totalSales / valid.length) : 0;
    let totalDeditos = 0, totalTradDeditos = 0, totalMiniDeditos = 0;
    valid.forEach(o => {
      const di = calcOrderDeditos(o);
      totalDeditos += di.total;
      totalTradDeditos += di.totalTrad;
      totalMiniDeditos += di.totalMini;
    });
    const po = menuOverrides.price_overrides || {};
    const costTrad = Number(po['cost:tradicional']) || 0;
    const costMini = Number(po['cost:mini']) || 0;
    const hasUnitCost = costTrad > 0 || costMini > 0;
    const estProdCost = totalTradDeditos * costTrad + totalMiniDeditos * costMini;
    const grossProdProfit = totalProducts - estProdCost;
    const prodMarginPct = totalProducts > 0 ? Math.round((grossProdProfit / totalProducts) * 100) : 0;

    // Agregaciones
    const byPay = {};        // método -> { count, income, expense }
    const byFlavor = {};     // sabor -> unidades
    const byMix = { 'Fritos · Tradicional': 0, 'Fritos · Mini': 0, 'Congelados · Tradicional': 0, 'Congelados · Mini': 0 };
    const dailyMap = {};     // YYYY-MM-DD -> { inc, exp }

    const addDaily = (key, inc, exp) => {
      if (!dailyMap[key]) dailyMap[key] = { inc: 0, exp: 0 };
      dailyMap[key].inc += inc;
      dailyMap[key].exp += exp;
    };

    valid.forEach(o => {
      const pm = o.payment_method || 'Otro';
      if (!byPay[pm]) byPay[pm] = { count: 0, income: 0, expense: 0 };
      byPay[pm].count += 1;
      byPay[pm].income += (o.total || 0);

      const d = new Date(o.created_at);
      const dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      addDaily(dk, o.total || 0, 0);

      (o.items || []).forEach(it => {
        if (it.type && it.type !== 'box') return;
        const units = (it.boxQty || 0) * (it.count || 1);
        if (!units) return;
        const mLbl = (it.mode === 'congelados' ? 'Congelados' : 'Fritos') + ' · ' + (it.size === 'mini' ? 'Mini' : 'Tradicional');
        if (byMix[mLbl] != null) byMix[mLbl] += units;
      });

      Object.entries(calcOrderDeditos(o).byKey).forEach(([k, q]) => {
        const fid = k.split(':')[1];
        const name = (flavorMeta[fid] && flavorMeta[fid].name) || fid;
        byFlavor[name] = (byFlavor[name] || 0) + q;
      });
    });

    expList.forEach(e => {
      const pm = e.payment_method || 'Otro';
      if (!byPay[pm]) byPay[pm] = { count: 0, income: 0, expense: 0 };
      byPay[pm].expense += (e.amount || 0);
      addDaily(String(e.expense_date).slice(0, 10), 0, e.amount || 0);
    });

    const payRows = Object.entries(byPay).sort((a, b) => b[1].income - a[1].income).map(([k, v]) => {
      const net = v.income - v.expense;
      return `<div class="rep-row">
        <div><b>${esc(k)}</b><small style="display:block;color:var(--muted);font-size:.74rem">${v.count} ped. · Gastos: ${money(v.expense)}</small></div>
        <div style="text-align:right"><b>${money(v.income)}</b><small style="display:block;color:${net >= 0 ? '#15803d' : '#dc2626'};font-size:.74rem">Neto: ${money(net)}</small></div>
      </div>`;
    }).join('') || '<p style="color:var(--muted);font-size:.85rem">Sin movimientos en este periodo.</p>';

    const expRows = expList.map(e => `
      <div class="rep-row">
        <div><span class="exp-tag">${esc(e.category)}</span><b>${esc(e.description)}</b><small style="display:block;color:var(--muted);font-size:.74rem">${esc(e.expense_date)} · ${esc(e.payment_method)}</small></div>
        <div style="display:flex;align-items:center;gap:.45rem"><b style="color:#dc2626">-${money(e.amount)}</b><button class="exp-del" data-del-exp="${esc(e.id)}" title="Eliminar">✕</button></div>
      </div>`).join('') || '<p style="color:var(--muted);font-size:.85rem">No hay gastos registrados en este periodo.</p>';

    const todayIso = (() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; })();
    const payOpts = (C.business.paymentMethods || ['Nequi']).concat(['Efectivo / Caja']).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');

    pane.innerHTML = `
      <div class="inv-toolbar">
        <div class="filters" style="margin:0">
          <button class="chip ${reportPeriod === 'hoy' ? 'active' : ''}" data-rp="hoy">Hoy</button>
          <button class="chip ${reportPeriod === '7d' ? 'active' : ''}" data-rp="7d">7 días</button>
          <button class="chip ${reportPeriod === 'mes' ? 'active' : ''}" data-rp="mes">Este mes</button>
          <button class="chip ${reportPeriod === 'mes_ant' ? 'active' : ''}" data-rp="mes_ant">Mes pasado</button>
          <button class="chip ${reportPeriod === 'todo' ? 'active' : ''}" data-rp="todo">Todo</button>
        </div>
        <div style="display:flex;gap:.45rem;flex-wrap:wrap">
          <button class="btn btn-primary" id="exportCsvBtn">📥 Ventas CSV</button>
          <button class="btn btn-ghost" id="exportExpCsvBtn">📥 Gastos CSV</button>
        </div>
      </div>

      <div class="kpis">
        <div class="kpi accent"><div class="kpi-body"><small>Ingresos totales</small><b>${money(totalSales)}</b><small class="sub">${valid.length} válidos · ${canceled.length} rechazados</small></div><div class="kpi-ic">${IC.dollar}</div></div>
        <div class="kpi ${totalUnpaidSales > 0 ? 'neg' : 'pos'}"><div class="kpi-body"><small>Cobrado / Por cobrar</small><b>${money(totalPaidSales)}</b><small class="sub">${totalUnpaidSales > 0 ? `Por cobrar: ${money(totalUnpaidSales)}` : 'Todo cobrado ✓'}</small></div><div class="kpi-ic">${IC.check}</div></div>
        <div class="kpi"><div class="kpi-body"><small>Ventas producto</small><b>${money(totalProducts)}</b><small class="sub">${totalDeditos} deditos vendidos</small></div><div class="kpi-ic">${IC.box}</div></div>
        <div class="kpi"><div class="kpi-body"><small>Domicilios</small><b>${money(totalDelivery)}</b><small class="sub">Ticket prom: ${money(avgTicket)}</small></div><div class="kpi-ic">${IC.pin}</div></div>
        <div class="kpi neg"><div class="kpi-body"><small>Gastos / Compras</small><b>${money(totalExpenses)}</b><small class="sub">${expList.length} registro(s)</small></div><div class="kpi-ic">${IC.alert}</div></div>
        <div class="kpi ${netProfit >= 0 ? 'pos' : 'neg'}"><div class="kpi-body"><small>Utilidad neta</small><b>${money(netProfit)}</b><small class="sub">Margen: ${marginPct}%</small></div><div class="kpi-ic">${IC.check}</div></div>
        <div class="kpi ${hasUnitCost ? (grossProdProfit >= 0 ? 'pos' : 'neg') : ''}"><div class="kpi-body"><small>Ganancia s/ producto</small><b>${hasUnitCost ? money(grossProdProfit) : 'Sin costo'}</b><small class="sub">${hasUnitCost ? `Costo prod: ${money(estProdCost)} · Margen ${prodMarginPct}%` : 'Configura costo en Menú'}</small></div><div class="kpi-ic">${IC.dollar}</div></div>
      </div>

      <div class="rep-grid">
        <div class="rep-card"><h3>📈 Ingresos vs Gastos diarios</h3><div class="chart-wrap"><canvas id="chartDaily"></canvas></div></div>
        <div class="rep-card"><h3>💳 Ingresos por cuenta / pago</h3><div class="chart-wrap"><canvas id="chartPay"></canvas></div></div>
        <div class="rep-card"><h3>🥢 Top sabores (deditos)</h3><div class="chart-wrap"><canvas id="chartFlavors"></canvas></div></div>
        <div class="rep-card"><h3>📦 Fritos vs Congelados</h3><div class="chart-wrap"><canvas id="chartMix"></canvas></div></div>
      </div>

      <div class="rep-grid">
        <div class="rep-card">
          <h3>🏦 Cuadre por cuenta</h3>
          ${payRows}
        </div>
        <div class="rep-card">
          <h3>🧾 Registrar gasto / compra</h3>
          <form class="exp-form" id="expForm">
            <select id="expCat" required>
              <option value="Insumos">🧀 Insumos</option>
              <option value="Domicilios">🛵 Domicilios</option>
              <option value="Empaques">📦 Empaques</option>
              <option value="Servicios">⚡ Servicios</option>
              <option value="Publicidad">📣 Publicidad</option>
              <option value="Otros">📝 Otros</option>
            </select>
            <input type="date" id="expDate" value="${todayIso}" required />
            <input type="text" id="expDesc" class="span-2" maxlength="100" placeholder="Ej: Queso costeño 5kg, aceite, bolsas..." required />
            <input type="number" id="expAmt" min="500" step="500" placeholder="Valor ($)" required />
            <select id="expPay">${payOpts}</select>
            <button type="submit" class="btn btn-primary span-2" style="justify-content:center">💾 Guardar gasto</button>
          </form>
          <div style="max-height:260px;overflow-y:auto">${expRows}</div>
        </div>
      </div>`;

    // Gráficos con Chart.js
    if (window.Chart) {
      const daysSorted = Object.keys(dailyMap).sort();
      const chartOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 11, font: { size: 11 } } } } };

      chartInstances.daily = new Chart($('#chartDaily'), {
        type: 'bar',
        data: {
          labels: daysSorted.map(d => d.slice(5)),
          datasets: [
            { label: 'Ingresos', data: daysSorted.map(d => dailyMap[d].inc), backgroundColor: '#F37A1F', borderRadius: 6 },
            { label: 'Gastos', data: daysSorted.map(d => dailyMap[d].exp), backgroundColor: '#ef4444', borderRadius: 6 }
          ]
        },
        options: chartOpts
      });

      const payLabels = Object.keys(byPay).filter(k => byPay[k].income > 0);
      chartInstances.pay = new Chart($('#chartPay'), {
        type: 'doughnut',
        data: {
          labels: payLabels.length ? payLabels : ['Sin datos'],
          datasets: [{ data: payLabels.length ? payLabels.map(k => byPay[k].income) : [1], backgroundColor: payLabels.length ? ['#F37A1F', '#7A3E12', '#22c55e', '#3b82f6', '#eab308'] : ['#eadbcb'] }]
        },
        options: chartOpts
      });

      const flavSorted = Object.entries(byFlavor).sort((a, b) => b[1] - a[1]).slice(0, 7);
      chartInstances.flav = new Chart($('#chartFlavors'), {
        type: 'bar',
        data: {
          labels: flavSorted.map(x => x[0]),
          datasets: [{ label: 'Deditos', data: flavSorted.map(x => x[1]), backgroundColor: '#7A3E12', borderRadius: 6 }]
        },
        options: { ...chartOpts, indexAxis: 'y', plugins: { legend: { display: false } } }
      });

      chartInstances.mix = new Chart($('#chartMix'), {
        type: 'doughnut',
        data: {
          labels: Object.keys(byMix),
          datasets: [{ data: Object.values(byMix), backgroundColor: ['#F37A1F', '#F5B841', '#3b82f6', '#93c5fd'] }]
        },
        options: chartOpts
      });
    }

    pane.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { reportPeriod = b.dataset.rp; renderReport(); });

    $('#expForm').onsubmit = async e => {
      e.preventDefault();
      const payload = {
        category: $('#expCat').value,
        expense_date: $('#expDate').value,
        description: $('#expDesc').value.trim(),
        amount: Math.round(+$('#expAmt').value),
        payment_method: $('#expPay').value
      };
      const { error } = await sb.from('expenses').insert(payload);
      if (error) { alert('No se pudo guardar el gasto: ' + error.message); return; }
      toast('💾 Gasto registrado');
      await loadExpenses();
    };

    pane.querySelectorAll('[data-del-exp]').forEach(b => b.onclick = async () => {
      if (!confirm('¿Eliminar este gasto?')) return;
      const { error } = await sb.from('expenses').delete().eq('id', b.dataset.delExp);
      if (error) { alert(error.message); return; }
      toast('🗑️ Gasto eliminado');
      await loadExpenses();
    });

    const downloadCsv = (filename, headers, rows) => {
      const q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
      const lines = [headers.join(',')].concat(rows.map(r => r.map(q).join(',')));
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
    };

    $('#exportCsvBtn').onclick = () => {
      const headers = ['Orden', 'Fecha', 'Estado', 'Cliente', 'Celular', 'Direccion', 'Barrio', 'Zona', 'Productos', 'Subtotal', 'Domicilio', 'Total', 'Pago', 'Entrega'];
      const rows = valid.map(o => {
        const itemsTxt = (o.items || []).map(i => `${i.count}x ${i.title}${i.detail ? ' (' + i.detail + ')' : ''}`).join(' | ');
        return [o.order_code, o.created_at, o.status, o.customer_name, o.customer_phone, o.address, o.barrio || '', o.zone_name || '', itemsTxt, o.products_total, o.delivery_fee, o.total, o.payment_method, o.when_text];
      });
      downloadCsv(`deditos-ventas-${reportPeriod}.csv`, headers, rows);
    };

    $('#exportExpCsvBtn').onclick = () => {
      const headers = ['Fecha', 'Categoria', 'Descripcion', 'Valor', 'Cuenta'];
      const rows = expList.map(e => [e.expense_date, e.category, e.description, e.amount, e.payment_method]);
      downloadCsv(`deditos-gastos-${reportPeriod}.csv`, headers, rows);
    };
  }

  function switchTab(t) {
    const mapTabs = { orders: ['#tabOrders', '#ordersPane'], calendar: ['#tabCalendar', '#calendarPane'], inventory: ['#tabInventory', '#inventoryPane'], menu: ['#tabMenu', '#menuPane'], report: ['#tabReport', '#reportPane'] };
    Object.entries(mapTabs).forEach(([k, [btn, pane]]) => {
      $(btn).classList.toggle('active', k === t);
      $(pane).classList.toggle('hidden', k !== t);
    });
    if (t === 'calendar') renderCalendar();
    if (t === 'menu') renderMenuAdmin();
    if (t === 'report') renderReport();
  }
  $('#tabOrders').onclick = () => switchTab('orders');
  $('#tabCalendar').onclick = () => switchTab('calendar');
  $('#tabInventory').onclick = () => switchTab('inventory');
  $('#tabMenu').onclick = () => switchTab('menu');
  $('#tabReport').onclick = () => switchTab('report');

  if ($('#orderSearch')) {
    $('#orderSearch').oninput = e => {
      orderSearchQuery = e.target.value || '';
      render();
    };
  }
  if ($('#densitySeg')) {
    const syncDensityBtns = () => {
      document.querySelectorAll('#densitySeg button').forEach(b => b.classList.toggle('active', b.dataset.d === viewDensity));
    };
    syncDensityBtns();
    document.querySelectorAll('#densitySeg button').forEach(b => b.onclick = () => {
      viewDensity = b.dataset.d;
      localStorage.setItem('deditos_admin_density', viewDensity);
      syncDensityBtns();
      render();
    });
  }

  // ---------------- Pedido Manual desde Admin (WhatsApp / Instagram) ----------------
  let moItems = [];
  function initManualOrderModal() {
    const modal = $('#manualOrderModal');
    if (!modal || !$('#newManualOrderBtn')) return;

    const getBoxPrice = (mode, size, qty, isPrem, premId) => {
      const po = menuOverrides.price_overrides || {};
      if (isPrem) {
        const k = `premium:${premId}:${mode}:${qty}`;
        if (po[k] > 0) return +po[k];
        const pf = (C.premiumFlavors || []).find(x => x.id === premId);
        const bx = pf && pf.prices[mode] && pf.prices[mode].find(b => b.qty == qty);
        return bx ? bx.price : 0;
      }
      const k = `${mode}:${size}:${qty}`;
      if (po[k] > 0) return +po[k];
      const bx = (C.boxes[mode][size] || []).find(b => b.qty == qty);
      return bx ? bx.price : 0;
    };

    const renderMoBoxesAndFlavors = () => {
      const mode = $('#moMode').value, size = $('#moSize').value;
      const boxes = C.boxes[mode][size] || [];
      $('#moBox').innerHTML = boxes.map(b => {
        const pr = getBoxPrice(mode, size, b.qty, false);
        return `<option value="${b.qty}">x${b.qty} (${money(pr)})</option>`;
      }).join('');
      const fls = size === 'tradicional'
        ? [...(C.classicFlavors || []), ...(C.premiumFlavors || [])]
        : (C.classicFlavors || []);
      $('#moFlavors').innerHTML = fls.map(f =>
        `<label><input type="checkbox" value="${esc(f.id)}" data-prem="${(C.premiumFlavors || []).some(p => p.id === f.id) ? '1' : '0'}" />${esc(f.name)}</label>`
      ).join('');
    };

    const renderMoItems = () => {
      const pTot = moItems.reduce((s, i) => s + i.unit * i.count, 0);
      const delFee = Number($('#moZone').value) || 0;
      $('#moTotalTxt').textContent = money(pTot + delFee);
      $('#moItemsList').innerHTML = moItems.map((it, idx) => `
        <div class="mo-item-row">
          <span><b>${it.count}× ${esc(it.title)}</b>${it.detail ? ` <small style="color:var(--muted)">(${esc(it.detail)})</small>` : ''}</span>
          <span style="display:inline-flex;align-items:center;gap:.4rem"><b class="num">${money(it.unit * it.count)}</b><button type="button" class="exp-del" data-rm-mo="${idx}">✕</button></span>
        </div>`).join('') || '<small style="color:var(--muted)">Aún no has agregado cajas al pedido.</small>';
      $('#moItemsList').querySelectorAll('[data-rm-mo]').forEach(b => b.onclick = () => {
        moItems.splice(+b.dataset.rmMo, 1);
        renderMoItems();
      });
    };

    const openMo = () => {
      moItems = [];
      $('#manualOrderForm').reset();
      $('#moBarrioList').innerHTML = (C.caliBarrios || []).map(b => `<option value="${esc(b)}"></option>`).join('');
      const delOv = menuOverrides.delivery_overrides || {};
      $('#moZone').innerHTML = `<option value="0" data-zn="Sin domicilio">Sin domicilio ($0)</option>` +
        (C.deliveryZones || []).map(z => {
          const p = delOv[String(z.maxKm)] != null ? delOv[String(z.maxKm)] : z.price;
          return `<option value="${p}" data-zn="${esc(z.name)}">${esc(z.name)} (${z.maxKm} km · ${money(p)})</option>`;
        }).join('');
      $('#moPay').innerHTML = (C.business.paymentMethods || ['Nequi']).concat(['Efectivo']).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
      $('#moSlot').innerHTML = allScheduleSlots().map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
      const now = new Date();
      $('#moDate').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      $('#moDateWrap').classList.add('hidden');
      $('#moSlotWrap').classList.add('hidden');
      renderMoBoxesAndFlavors();
      renderMoItems();
      modal.classList.remove('hidden');
    };

    $('#newManualOrderBtn').onclick = openMo;
    $('#closeManualOrder').onclick = () => modal.classList.add('hidden');
    modal.onclick = e => { if (e.target === modal) modal.classList.add('hidden'); };
    $('#moMode').onchange = renderMoBoxesAndFlavors;
    $('#moSize').onchange = renderMoBoxesAndFlavors;
    $('#moZone').onchange = renderMoItems;
    $('#moWhenType').onchange = () => {
      const prog = $('#moWhenType').value === 'programado';
      $('#moDateWrap').classList.toggle('hidden', !prog);
      $('#moSlotWrap').classList.toggle('hidden', !prog);
    };

    $('#moAddBoxBtn').onclick = () => {
      const mode = $('#moMode').value, size = $('#moSize').value;
      const qty = +$('#moBox').value, count = Math.max(1, +$('#moCount').value || 1);
      const checked = [...$('#moFlavors').querySelectorAll('input:checked')];
      if (!checked.length || checked.length > 4) { toast('Elige entre 1 y 4 sabores'); return; }
      const flIds = checked.map(c => c.value);
      const isPrem = checked.length === 1 && checked[0].dataset.prem === '1';
      let unit = getBoxPrice(mode, size, qty, isPrem, flIds[0]);
      if (!unit) unit = getBoxPrice(mode, size, qty, false);
      const comboExtra = !isPrem && C.combineFees ? (C.combineFees[flIds.length] || 0) : 0;
      unit += comboExtra;
      const fNames = flIds.map(id => (flavorMeta[id] && flavorMeta[id].name) || id).join(', ');
      moItems.push({
        type: 'box', mode, size, boxQty: qty, flavors: flIds,
        title: `Caja x${qty} ${size === 'mini' ? 'Mini' : 'Tradicional'} · ${mode === 'congelados' ? 'Congelados' : 'Fritos'}`,
        detail: `${fNames}${comboExtra ? ` (+${money(comboExtra)})` : ''}`,
        unit, count, total: unit * count
      });
      checked.forEach(c => { c.checked = false; });
      renderMoItems();
    };

    $('#moAddAddonBtn').onclick = () => {
      const addons = C.addons || [];
      if (!addons.length) return;
      const pick = addons.length === 1 ? 0 : (prompt(`Elige adicional:\n${addons.map((a, i) => `${i + 1}. ${a.name} (${money(a.price)})`).join('\n')}`, '1') - 1);
      const a = addons[pick];
      if (!a) return;
      const ex = moItems.find(x => x.type === 'addon' && x.id === a.id);
      if (ex) { ex.count++; ex.total = ex.unit * ex.count; }
      else moItems.push({ type: 'addon', id: a.id, title: a.name, unit: a.price, count: 1, total: a.price, flavors: [] });
      renderMoItems();
    };

    $('#manualOrderForm').onsubmit = async e => {
      e.preventDefault();
      if (!moItems.length) { toast('Agrega al menos una caja antes de guardar'); return; }
      const btn = $('#moSubmitBtn');
      btn.disabled = true;
      const pTot = moItems.reduce((s, i) => s + i.unit * i.count, 0);
      const delFee = Number($('#moZone').value) || 0;
      const zoneOpt = $('#moZone').selectedOptions[0];
      const zoneName = delFee > 0 && zoneOpt ? zoneOpt.dataset.zn : null;
      const wt = $('#moWhenType').value;
      const sDate = $('#moDate').value;
      const whenTxt = wt === 'programado'
        ? `${sDate} · ${$('#moSlot').value}`
        : 'Entrega inmediata (Manual Admin)';
      const payload = {
        status: 'aceptado',
        customer_name: $('#moName').value.trim(),
        customer_phone: $('#moPhone').value.trim(),
        address: $('#moAddr').value.trim(),
        barrio: $('#moBarrio').value.trim() || null,
        address_ref: $('#moRef').value.trim() || null,
        zone_name: zoneName,
        delivery_fee: delFee,
        products_total: pTot,
        total: pTot + delFee,
        when_type: wt,
        when_text: whenTxt,
        scheduled_date: sDate,
        payment_method: $('#moPay').value,
        notes: $('#moNotes').value.trim() || null,
        items: moItems,
        paid: $('#moPaid').checked
      };
      const { data, error } = await sb.rpc('create_admin_order', { p: payload });
      btn.disabled = false;
      if (error) {
        alert('Error al guardar pedido manual (ejecuta supabase-setup.sql si falta create_admin_order): ' + error.message);
        return;
      }
      modal.classList.add('hidden');
      toast(`Pedido manual #${(data && data.order_code) || ''} registrado`);
      await Promise.all([loadOrders(false), loadTracking(false), loadInventory()]);
    };
  }
  initManualOrderModal();

  if ('serial' in navigator) {
    $('#printerBtn').classList.remove('hidden');
    $('#printerBtn').onclick = async () => {
      try {
        serialPort = await navigator.serial.requestPort();
        await serialPort.open({ baudRate: 9600 });
        $('#printerBtn').textContent = '🖨️ Impresora: Lista';
        toast('✅ Impresora térmica 58mm conectada');
      } catch (e) { toast('No se conectó la impresora'); }
    };
  }

  $('#gearBtn').onclick = e => {
    e.stopPropagation();
    $('#settingsMenu').classList.toggle('hidden');
  };
  document.addEventListener('click', e => {
    const m = $('#settingsMenu');
    if (m && !m.classList.contains('hidden') && !e.target.closest('.menu-wrap')) m.classList.add('hidden');
  });

  $('#loginForm').onsubmit = async e => {
    e.preventDefault();
    unlockAudio();
    $('#loginErr').textContent = '';
    const { error } = await sb.auth.signInWithPassword({ email: $('#loginEmail').value.trim(), password: $('#loginPass').value });
    if (error) $('#loginErr').textContent = 'Credenciales inválidas: ' + error.message;
    else showDash();
  };
  $('#logoutBtn').onclick = async () => { await sb.auth.signOut(); showLogin(); };
  $('#soundBtn').onclick = () => {
    soundOn = !soundOn;
    $('#soundBtn').textContent = soundOn ? '🔊 Sonido: ON' : '🔇 Sonido: OFF';
    if (soundOn) { unlockAudio(); playChime(); toast('🔊 Sonido activado'); }
  };
  if ($('#autoWaBtn')) {
    $('#autoWaBtn').textContent = autoWaOn ? '📲 Auto-WhatsApp: ON' : '📲 Auto-WhatsApp: OFF';
    $('#autoWaBtn').onclick = () => {
      autoWaOn = !autoWaOn;
      localStorage.setItem('deditos_admin_autowa', autoWaOn ? '1' : '0');
      $('#autoWaBtn').textContent = autoWaOn ? '📲 Auto-WhatsApp: ON' : '📲 Auto-WhatsApp: OFF';
      toast(autoWaOn ? '📲 Abrirá WhatsApp al cambiar estado' : '📲 Auto-WhatsApp desactivado');
    };
  }
  if ($('#closeTrackModal')) {
    const closeTrk = () => { $('#trackModal').classList.add('hidden'); if ($('#trackFrame')) $('#trackFrame').src = 'about:blank'; };
    $('#closeTrackModal').onclick = closeTrk;
    $('#trackModal').onclick = e => { if (e.target === $('#trackModal')) closeTrk(); };
  }

  // ---------------- PWA: Service Worker + Instalar App + Notificaciones ----------------
  let swReg = null;
  let deferredPrompt = null;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').then(r => {
      swReg = r;
      syncPushSubscription();
    }).catch(() => {});
  }

  function urlBase64ToUint8Array(b64) {
    const pad = '='.repeat((4 - b64.length % 4) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
  }

  async function syncPushSubscription() {
    const pub = C.supabase && C.supabase.pushPublicKey;
    if (!pub || !('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return false;
    try {
      const reg = swReg || await navigator.serviceWorker.ready;
      const { data: { session } } = await sb.auth.getSession();
      if (!session || !reg) return false;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(pub)
        });
      }
      const json = sub.toJSON();
      if (!json.endpoint || !json.keys) return false;
      const { error } = await sb.from('push_subscriptions').upsert({
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        user_id: session.user.id
      }, { onConflict: 'endpoint' });
      return !error;
    } catch (e) { return false; }
  }

  function showInstallBtns() {
    if (isStandalone) return;
    if ($('#installBtn')) $('#installBtn').classList.remove('hidden');
    if ($('#topInstallBtn')) $('#topInstallBtn').classList.remove('hidden');
  }
  function hideInstallBtns() {
    if ($('#installBtn')) $('#installBtn').classList.add('hidden');
    if ($('#topInstallBtn')) $('#topInstallBtn').classList.add('hidden');
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallBtns();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hideInstallBtns();
    toast('✅ ¡Deditos Admin instalada como App!');
  });

  if (!isStandalone) showInstallBtns();

  async function triggerInstallApp() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') hideInstallBtns();
      deferredPrompt = null;
      return;
    }
    const body = $('#installHelpBody');
    if (!body || !$('#installHelpModal')) return;
    if (isIOS) {
      body.innerHTML = `<ol style="padding-left:1.2rem;margin:.3rem 0 0">
        <li>Abre esta página en <b>Safari</b>.</li>
        <li>Toca el botón <b>Compartir</b> (cuadrado con flecha hacia arriba ⬆️).</li>
        <li>Elige <b>"Agregar a pantalla de inicio"</b> y toca <b>Agregar</b>.</li>
      </ol>`;
    } else {
      const httpsWarn = location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1'
        ? `<p style="background:#fef3c7;border-radius:10px;padding:.5rem .65rem;color:#92400e;margin:.5rem 0 0">⚠️ La instalación directa requiere abrir la web publicada con <b>HTTPS</b> (por ejemplo en tu dominio de Vercel).</p>`
        : '';
      body.innerHTML = `<ol style="padding-left:1.2rem;margin:.3rem 0 0">
        <li>Toca el menú del navegador (<b>⋮</b> arriba a la derecha en Android Chrome, o el ícono de instalar en la barra de dirección en PC).</li>
        <li>Elige <b>"Instalar aplicación"</b> o <b>"Agregar a pantalla de inicio"</b>.</li>
        <li>Se creará el ícono de <b>Deditos Admin</b> separado de tus pestañas normales.</li>
      </ol>${httpsWarn}`;
    }
    $('#installHelpModal').classList.remove('hidden');
  }

  if ($('#installBtn')) $('#installBtn').onclick = triggerInstallApp;
  if ($('#topInstallBtn')) $('#topInstallBtn').onclick = triggerInstallApp;
  if ($('#closeInstallHelp')) {
    const closeHelp = () => $('#installHelpModal').classList.add('hidden');
    $('#closeInstallHelp').onclick = closeHelp;
    $('#installHelpModal').onclick = e => { if (e.target === $('#installHelpModal')) closeHelp(); };
  }

  function updateNotifyBtn() {
    if (!('Notification' in window)) { $('#notifyBtn').classList.add('hidden'); return; }
    const p = Notification.permission;
    $('#notifyBtn').textContent = p === 'granted' ? '🔔 Avisos: ON' : (p === 'denied' ? '🔕 Avisos bloqueados' : '🔔 Activar avisos');
  }

  async function notifyNewOrder(order) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const title = `🥢 Nuevo pedido #${order.order_code}`;
    const body = `${order.customer_name} · ${money(order.total)} · ${order.when_text}`;
    try {
      const reg = ('serviceWorker' in navigator) ? (swReg || await navigator.serviceWorker.ready) : null;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/assets/logo.jpg',
          badge: '/assets/logo.jpg',
          tag: 'order-' + order.order_code,
          renotify: true,
          vibrate: [250, 100, 250]
        });
      } else {
        new Notification(title, { body, icon: '/assets/logo.jpg' });
      }
    } catch (e) { /* fallback silencioso */ }
  }

  $('#notifyBtn').onclick = async () => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'denied') {
      alert('Las notificaciones están bloqueadas en tu navegador. Actívalas en el ícono de candado junto a la dirección web.');
      return;
    }
    const res = await Notification.requestPermission();
    updateNotifyBtn();
    if (res === 'granted') {
      const pushOk = await syncPushSubscription();
      toast(pushOk ? '✅ Avisos y Push activados' : '✅ Avisos en pantalla activados');
      try {
        const reg = ('serviceWorker' in navigator) ? (swReg || await navigator.serviceWorker.ready) : null;
        if (reg && reg.showNotification) {
          await reg.showNotification('Deditos Admin listo 🥢', {
            body: pushOk ? 'Push activo: te avisará incluso con la app cerrada.' : 'Avisos activos mientras la app esté abierta.',
            icon: '/assets/logo.jpg'
          });
        }
      } catch (e) {}
    }
  };

  // Mantener pantalla despierta en cocina/caja cuando el Admin está abierto
  let wakeLock = null;
  async function requestWakeLock() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  requestWakeLock();
  updateNotifyBtn();

  checkAuth();
})();
