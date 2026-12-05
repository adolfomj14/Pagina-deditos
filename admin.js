/* =========================================================
   Deditos Cali · Panel Admin en tiempo real (Supabase)
   Pedidos + Inventario sincronizado + Comanda 58mm + Sonido
   ========================================================= */
(() => {
  const C = window.DEDITOS_CONFIG;
  const $ = s => document.querySelector(s);
  const money = n => '$' + Math.round(n || 0).toLocaleString('es-CO');
  const STATUSES = [
    { id: 'todos', label: 'Todos' },
    { id: 'nuevo', label: '🔴 Nuevos' },
    { id: 'preparando', label: '🔥 Preparando' },
    { id: 'camino', label: '🛵 En camino' },
    { id: 'entregado', label: '✅ Entregados' },
    { id: 'cancelado', label: '✖ Cancelados' }
  ];

  if (!C.supabase || !C.supabase.url || !C.supabase.anonKey) {
    $('#setupWarn').classList.remove('hidden');
    return;
  }

  const sb = window.supabase.createClient(C.supabase.url, C.supabase.anonKey);
  let orders = [];
  let knownOrderIds = new Set();
  let inventory = [];
  let menuOverrides = { disabled_flavors: [], price_overrides: {}, payment_overrides: {} };
  let filter = 'todos';
  let invFilter = 'todos';
  let reportPeriod = 'hoy';
  let calDate = new Date();
  let calSelectedDay = null;
  let openModalOrderId = null;
  let soundOn = true;
  let channel = null;
  let pollTimer = null;
  let serialPort = null;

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
    $('#loginView').classList.remove('hidden');
    $('#dashView').classList.add('hidden');
    $('#topActions').classList.add('hidden');
    if (channel) { sb.removeChannel(channel); channel = null; }
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  async function showDash() {
    $('#loginView').classList.add('hidden');
    $('#dashView').classList.remove('hidden');
    $('#topActions').classList.remove('hidden');
    await Promise.all([loadOrders(false), loadInventory(), loadMenuOverrides()]);
    await syncMenuFlavors(true);
    syncPushSubscription();
    subscribeRealtime();
    if (!pollTimer) {
      // Respaldo cada 12s por si el celular suspende el WebSocket de Realtime
      pollTimer = setInterval(() => {
        if (document.visibilityState === 'visible') loadOrders(true);
      }, 12000);
    }
  }

  async function loadOrders(detectNew = false) {
    const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(120);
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
    orders = rows;
    render();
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
      menuOverrides = {
        disabled_flavors: Array.isArray(data.disabled_flavors) ? data.disabled_flavors : [],
        price_overrides: data.price_overrides || {},
        payment_overrides: data.payment_overrides || {}
      };
      renderMenuAdmin();
    }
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

  async function setStatus(id, status, btn) {
    const order = orders.find(o => o.id === id);
    if (!order || order.status === status) return;
    if (btn) btn.disabled = true;

    const { error } = await sb.from('orders').update({ status }).eq('id', id);
    if (error) {
      if (btn) btn.disabled = false;
      alert('No se pudo actualizar: ' + error.message);
      return;
    }
    order.status = status;

    // Al pasar a preparar/camino/entregado, descuenta si no se había descontado
    if (['preparando', 'camino', 'entregado'].includes(status) && !order.inventory_deducted) {
      await adjustInventoryForOrder(order, -1);
      toast('📦 Deditos descontados del inventario');
    }
    // Si se cancela o vuelve a nuevo y estaba descontado, devuelve el stock
    else if (['cancelado', 'nuevo'].includes(status) && order.inventory_deducted) {
      await adjustInventoryForOrder(order, +1);
      toast('↩ Deditos devueltos al inventario');
    } else {
      render();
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

      (o.items || []).forEach(i => {
        pushBytes([0x1B, 0x45, 0x01]);
        pushText(line(`${i.count}x ${i.title} ${money(i.total)}`));
        pushBytes([0x1B, 0x45, 0x00]);
        if (i.detail) pushText(line(`  ${i.detail}`));
      });
      if (dInfo.total) pushText(line(`Total dedos: ${dInfo.total}`));
      pushText(sep);
      pushText(line(`Subtotal: ${money(o.products_total)}`));
      pushText(line(`Domicilio: ${money(o.delivery_fee)}`));
      pushBytes([0x1B, 0x45, 0x01]);
      pushText(line(`TOTAL: ${money(o.total)}`));
      pushBytes([0x1B, 0x45, 0x00]);
      pushText(sep);
      pushText(line(`Dir: ${addrFull}`));
      if (o.address_ref) pushText(line(`Ref: ${o.address_ref}`));
      pushText(line(`Para: ${o.when_text}`));
      pushText(line(`Pago: ${o.payment_method}`));
      pushText(line(`Cliente: ${o.customer_name} ${o.customer_phone}`));
      if (o.notes) pushText(line(`Notas: ${o.notes}`));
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
      <div class="blk"><b>PRODUCTOS:</b></div>
      ${itemsHtml}
      ${dInfo.total ? `<div class="blk"><b>Total dedos: ${dInfo.total}</b>${dParts.length ? `<br>${esc(dParts.join(' · '))}` : ''}</div>` : ''}
      <div class="hr"></div>
      <div class="row"><span>Subtotal:</span><span>${money(o.products_total)}</span></div>
      <div class="row"><span>Domicilio${o.zone_name ? ` (${esc(o.zone_name)})` : ''}:</span><span>${money(o.delivery_fee)}</span></div>
      <div class="row tot"><span>TOTAL:</span><span>${money(o.total)}</span></div>
      <div class="hr"></div>
      <div class="blk"><b>Entrega:</b> Domicilio</div>
      <div class="blk"><b>Dir:</b> ${esc(addrFull)}${o.address_ref ? `<br><b>Ref:</b> ${esc(o.address_ref)}` : ''}</div>
      <div class="blk"><b>Para:</b> ${esc(o.when_text)}</div>
      <div class="blk"><b>Pago:</b> ${esc(o.payment_method)}</div>
      <div class="blk"><b>Cliente:</b> ${esc(o.customer_name)} · ${esc(o.customer_phone)}</div>
      ${o.notes ? `<div class="blk"><b>Notas:</b> ${esc(o.notes)}</div>` : ''}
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
    $('#tabOrders').innerHTML = `<span class="ti">📋</span><span>${pendingCount ? `Pedidos (${pendingCount})` : 'Pedidos'}</span>`;

    const banner = $('#newBanner');
    if (pendingCount) {
      banner.classList.remove('hidden');
      banner.innerHTML = `<span>🔔 Tienes ${pendingCount} pedido${pendingCount > 1 ? 's nuevos' : ' nuevo'} por revisar</span>${filter !== 'nuevo' ? '<button id="viewNewBtn">Ver nuevos</button>' : ''}`;
      if ($('#viewNewBtn')) $('#viewNewBtn').onclick = () => { filter = 'nuevo'; render(); };
    } else {
      banner.classList.add('hidden');
    }

    $('#kpis').innerHTML = `
      <div class="kpi accent"><small>Nuevos por atender</small><b>${pendingCount}</b></div>
      <div class="kpi"><small>Pedidos hoy</small><b>${todayOrders.length}</b></div>
      <div class="kpi"><small>Dedos vendidos hoy</small><b>${todayDeditos}</b></div>
      <div class="kpi"><small>Ventas de hoy</small><b>${money(todaySales)}</b></div>`;

    $('#filters').innerHTML = STATUSES.map(s => {
      const cnt = s.id === 'todos' ? orders.length : orders.filter(o => o.status === s.id).length;
      return `<button class="chip ${filter === s.id ? 'active' : ''}" data-f="${s.id}">${s.label} (${cnt})</button>`;
    }).join('');
    document.querySelectorAll('#filters .chip').forEach(b => b.onclick = () => { filter = b.dataset.f; render(); });

    const list = filter === 'todos' ? orders : orders.filter(o => o.status === filter);
    if (!list.length) {
      $('#ordersGrid').innerHTML = '<div class="empty">No hay pedidos en esta vista todavía.</div>';
      return;
    }

    const normPhone = p => String(p || '').replace(/\D/g, '').replace(/^57/, '');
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
      const itemsHtml = (o.items || []).map(i => `<div class="oitem"><b>${i.count} × ${esc(i.title)}</b> — ${money(i.total)}${i.detail ? `<small>${esc(i.detail)}</small>` : ''}</div>`).join('');
      const waPhone = '57' + normPhone(o.customer_phone);
      const mapUrl = o.lat && o.lng ? `https://maps.google.com/?q=${Number(o.lat)},${Number(o.lng)}` : null;
      const conflict = findConflict(o);
      const conflictHtml = conflict ? `
        <div class="conflict-box">
          <b>⚠️ POSIBLE PEDIDO REPETIDO (CONFLICTO)</b>
          <span>Este mismo celular tiene un pedido igual (#${esc(conflict.order_code)}). Confirma si es otro pedido real o repetido:</span>
          <div class="conflict-actions">
            <button class="c-ok" data-valid="${esc(o.id)}">✅ Es válido</button>
            <button class="c-del" data-id="${esc(o.id)}" data-s="cancelado">🗑️ Cancelar repetido</button>
          </div>
        </div>` : '';

      const dInfo = calcOrderDeditos(o);
      const dParts = Object.entries(dInfo.byKey).map(([k, qty]) => {
        const [sz, fid] = k.split(':');
        return `${qty} ${esc((flavorMeta[fid] && flavorMeta[fid].name) || fid)} (${sz === 'mini' ? 'Mini' : 'Trad.'})`;
      });
      const dedosSummary = dInfo.total
        ? `<div class="dedos-box">🥢 <b>${dInfo.total} deditos</b>${dParts.length ? `: ${dParts.join(' · ')}` : ''} ${o.inventory_deducted ? '· ✅ Descontado' : '· ⏳ Sin descontar'}</div>`
        : '';

      return `<article class="ocard st-${esc(o.status)} ${conflict ? 'conflict' : ''}">
        <div class="ohead">
          <div><span class="ocode">#${esc(o.order_code)}</span> <span class="otime">· ${esc(timeStr)}</span></div>
          <span class="badge b-${esc(o.status)}">${o.status === 'nuevo' ? '🆕 NUEVO' : esc(o.status)}</span>
        </div>
        ${conflictHtml}
        <div class="oitems">${itemsHtml}</div>
        ${dedosSummary}
        <div class="ometa">
          <span>🙋 <b>${esc(o.customer_name)}</b> · <a href="tel:${esc(o.customer_phone)}">${esc(o.customer_phone)}</a> · <a href="https://wa.me/${waPhone}" target="_blank">💬 WhatsApp</a></span>
          <span>📍 ${esc(o.address)}${o.barrio ? ', ' + esc(o.barrio) : ''}${o.address_ref ? ` (${esc(o.address_ref)})` : ''}</span>
          ${o.zone_name ? `<span>🛵 ${esc(o.zone_name)} (${o.distance_km} km) · Envío ${money(o.delivery_fee)} ${mapUrl ? `· <a href="${mapUrl}" target="_blank">🗺️ Ver mapa</a>` : ''}</span>` : ''}
          <span>🗓️ <b>Para:</b> ${esc(o.when_text)}</span>
          <span>💳 <b>Pago:</b> ${esc(o.payment_method)}</span>
        </div>
        ${o.notes ? `<div class="onotes">📝 ${esc(o.notes)}</div>` : ''}
        <div class="ototal"><span>Total</span><strong>${money(o.total)}</strong></div>
        <div class="oactions">
          ${o.status === 'nuevo' ? `<button class="go" data-id="${o.id}" data-s="preparando">🔥 Preparar</button>` : ''}
          ${o.status === 'preparando' ? `<button class="go" data-id="${o.id}" data-s="camino">🛵 En camino</button><button data-id="${o.id}" data-s="nuevo">↩ Nuevo</button>` : ''}
          ${o.status === 'camino' ? `<button class="go" data-id="${o.id}" data-s="entregado">✅ Entregado</button><button data-id="${o.id}" data-s="preparando">↩ Preparar</button>` : ''}
          ${o.status === 'cancelado' ? `<button data-id="${o.id}" data-s="nuevo">↩ Reactivar</button>` : ''}
          <button data-print="${o.id}">🖨️ Imprimir</button>
          ${o.status !== 'cancelado' && o.status !== 'entregado' ? `<button data-id="${o.id}" data-s="cancelado">✖ Cancelar</button>` : ''}
        </div>
      </article>`;
    };

    window._bindOrderActions = root => {
      root.querySelectorAll('.oactions button[data-s], .conflict-actions button[data-s]').forEach(b => b.onclick = () => setStatus(b.dataset.id, b.dataset.s, b));
      root.querySelectorAll('.conflict-actions button[data-valid]').forEach(b => b.onclick = async () => {
        b.disabled = true;
        const { error } = await sb.from('orders').update({ duplicate_reviewed: true }).eq('id', b.dataset.valid);
        if (error) { b.disabled = false; alert(error.message); return; }
        const ord = orders.find(x => x.id === b.dataset.valid);
        if (ord) ord.duplicate_reviewed = true;
        toast('✅ Marcado como pedido válido');
        render();
      });
      root.querySelectorAll('.oactions button[data-print]').forEach(b => b.onclick = () => {
        const o = orders.find(x => x.id === b.dataset.print);
        if (o) printComanda(o);
      });
    };

    $('#ordersGrid').innerHTML = list.map(window._orderCardHtml).join('');
    window._bindOrderActions($('#ordersGrid'));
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
    const lowCount = inventory.filter(x => (x.stock_units || 0) <= 20).length;

    $('#tabInventory').innerHTML = `<span class="ti">📦</span><span>${lowCount ? `Stock (${lowCount})` : 'Inventario'}</span>`;
    $('#invKpis').innerHTML = `
      <div class="kpi accent"><small>Total Tradicionales</small><b>${sum(trad)}</b></div>
      <div class="kpi"><small>Total Mini</small><b>${sum(mini)}</b></div>
      <div class="kpi"><small>Sabores con stock bajo (≤20)</small><b>${lowCount}</b></div>`;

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
      const cls = st <= 20 ? 'low' : (st <= 40 ? 'med' : '');
      const pct = Math.max(0, Math.min(100, Math.round((st / 100) * 100)));
      const subLbl = st < 0 ? `⚠️ Faltan ${Math.abs(st)} por producir` : (r.size === 'mini' ? 'Mini 5×2 cm' : 'Tradicional 8×2 cm');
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
      const lows = inventory.filter(x => (x.stock_units || 0) <= 20);
      html = lows.length ? groupHtml('⚠️ Sabores con stock bajo (≤ 20 und)', lows) : '<div class="empty">🎉 ¡Todo tu inventario está por encima de 20 unidades!</div>';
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

  // ---------------- Menú y Precios dinámicos ----------------
  async function saveMenuOverrides() {
    const { error } = await sb.from('menu_overrides').upsert({
      id: 'default',
      disabled_flavors: menuOverrides.disabled_flavors,
      price_overrides: menuOverrides.price_overrides,
      payment_overrides: menuOverrides.payment_overrides || {},
      updated_at: new Date().toISOString()
    });
    if (error) { alert('No se pudo guardar menú: ' + error.message); return; }
    toast('✅ Menú y precios actualizados en la tienda');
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
    $('#savePricesBtn').onclick = () => {
      const next = {};
      pane.querySelectorAll('.price-row input[data-pk]').forEach(inp => {
        const v = Math.round(+inp.value);
        if (v > 0) next[inp.dataset.pk] = v;
      });
      menuOverrides.price_overrides = next;
      saveMenuOverrides();
    };
  }

  // ---------------- Reporte / Cierre + Exportar CSV ----------------
  function renderReport() {
    const pane = $('#reportPane');
    if (!pane) return;
    const now = new Date();
    const todayStr = now.toDateString();
    const ym = `${now.getFullYear()}-${now.getMonth()}`;
    const valid = orders.filter(o => o.status !== 'cancelado').filter(o => {
      const d = new Date(o.created_at);
      if (reportPeriod === 'hoy') return d.toDateString() === todayStr;
      if (reportPeriod === 'mes') return `${d.getFullYear()}-${d.getMonth()}` === ym;
      return true;
    });

    const totalSales = valid.reduce((s, o) => s + (o.total || 0), 0);
    const totalDelivery = valid.reduce((s, o) => s + (o.delivery_fee || 0), 0);
    const totalDeditos = valid.reduce((s, o) => s + calcOrderDeditos(o).total, 0);

    const byPay = {};
    const byFlavor = {};
    valid.forEach(o => {
      byPay[o.payment_method] = (byPay[o.payment_method] || 0) + (o.total || 0);
      Object.entries(calcOrderDeditos(o).byKey).forEach(([k, q]) => {
        const fid = k.split(':')[1];
        const name = (flavorMeta[fid] && flavorMeta[fid].name) || fid;
        byFlavor[name] = (byFlavor[name] || 0) + q;
      });
    });

    const payRows = Object.entries(byPay).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="rep-row"><span>${esc(k)}</span><b>${money(v)}</b></div>`).join('') || '<p style="color:var(--muted);font-size:.85rem">Sin datos</p>';
    const flavRows = Object.entries(byFlavor).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="rep-row"><span>${esc(k)}</span><b>${v} deditos</b></div>`).join('') || '<p style="color:var(--muted);font-size:.85rem">Sin datos</p>';

    pane.innerHTML = `
      <div class="inv-toolbar">
        <div class="filters" style="margin:0">
          <button class="chip ${reportPeriod === 'hoy' ? 'active' : ''}" data-rp="hoy">Hoy</button>
          <button class="chip ${reportPeriod === 'mes' ? 'active' : ''}" data-rp="mes">Este mes</button>
          <button class="chip ${reportPeriod === 'todo' ? 'active' : ''}" data-rp="todo">Todo</button>
        </div>
        <button class="btn btn-primary" id="exportCsvBtn">📥 Descargar CSV (Excel)</button>
      </div>
      <div class="kpis">
        <div class="kpi accent"><small>Ventas</small><b>${money(totalSales)}</b></div>
        <div class="kpi"><small>Pedidos válidos</small><b>${valid.length}</b></div>
        <div class="kpi"><small>Total deditos</small><b>${totalDeditos}</b></div>
        <div class="kpi"><small>En domicilios</small><b>${money(totalDelivery)}</b></div>
      </div>
      <div class="rep-grid">
        <div class="rep-card"><h3>💳 Por método de pago</h3>${payRows}</div>
        <div class="rep-card"><h3>🥢 Deditos por sabor</h3>${flavRows}</div>
      </div>`;

    pane.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { reportPeriod = b.dataset.rp; renderReport(); });
    $('#exportCsvBtn').onclick = () => {
      const q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
      const headers = ['Orden', 'Fecha', 'Estado', 'Cliente', 'Celular', 'Direccion', 'Barrio', 'Zona', 'Productos', 'Subtotal', 'Domicilio', 'Total', 'Pago', 'Entrega'];
      const lines = [headers.join(',')].concat(valid.map(o => {
        const itemsTxt = (o.items || []).map(i => `${i.count}x ${i.title}${i.detail ? ' (' + i.detail + ')' : ''}`).join(' | ');
        return [o.order_code, o.created_at, o.status, o.customer_name, o.customer_phone, o.address, o.barrio || '', o.zone_name || '', itemsTxt, o.products_total, o.delivery_fee, o.total, o.payment_method, o.when_text].map(q).join(',');
      }));
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `deditos-cali-${reportPeriod}.csv`;
      a.click();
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

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    if (!isStandalone) $('#installBtn').classList.remove('hidden');
  });

  if (isIOS && !isStandalone) {
    $('#installBtn').classList.remove('hidden');
  }

  $('#installBtn').onclick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') $('#installBtn').classList.add('hidden');
      deferredPrompt = null;
    } else if (isIOS) {
      alert('En iPhone/iPad: toca el botón Compartir (cuadrado con flecha) en Safari y elige "Agregar a pantalla de inicio".');
    }
  };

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
