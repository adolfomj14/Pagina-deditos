/* =========================================================
   Deditos Cali — Menú interactivo + domicilio + WhatsApp
   Toda la información del negocio vive en config.js
   ========================================================= */
(() => {
  const C = window.DEDITOS_CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const money = n => '$' + Math.round(n).toLocaleString('es-CO');
  const byId = (arr, id) => arr.find(x => x.id === id);
  const LS_CART = 'deditos_cart_v1';
  const LS_CUST = 'deditos_customer_v1';
  const LS_LAST = 'deditos_last_order_v1';
  const LS_TRACK = 'deditos_last_track_v1';

  /* ---------------- Estado ---------------- */
  const B = { step: 0, mode: 'fritos', size: 'tradicional', line: 'clasicos', combo: 1, flavors: [], premium: null, boxQty: null, count: 1, addons: {} };
  let cart = JSON.parse(localStorage.getItem(LS_CART) || '[]');
  const CO = { delivery: 'domicilio', latlng: null, km: null, zone: null, when: null, date: null, time: null, payment: null, addrTouched: false, asapAccepted: false };
  let coStep = 0;
  let disabledFlavors = new Set();
  let blockedDates = new Set();
  let blockedSlots = new Set();

  // Carga sabores pausados, precios, pagos, tarifas de domicilio y bloqueos desde Admin (Supabase)
  async function fetchMenuOverrides() {
    const sb = C.supabase;
    if (!sb || !sb.url || !sb.anonKey) return;
    try {
      const base = sb.url.replace(/\/$/, '');
      const headers = { 'apikey': sb.anonKey, 'Authorization': `Bearer ${sb.anonKey}` };
      let r = await fetch(`${base}/rest/v1/menu_overrides?id=eq.default&select=disabled_flavors,price_overrides,payment_overrides,delivery_overrides,blocked_slots`, { headers });
      if (!r.ok) {
        r = await fetch(`${base}/rest/v1/menu_overrides?id=eq.default&select=disabled_flavors,price_overrides,payment_overrides`, { headers });
      }
      if (!r.ok) return;
      const rows = await r.json();
      if (!rows || !rows[0]) return;
      const ov = rows[0];
      disabledFlavors = new Set(Array.isArray(ov.disabled_flavors) ? ov.disabled_flavors : []);
      const po = ov.price_overrides || {};
      Object.entries(po).forEach(([k, val]) => {
        const num = +val;
        if (!(num > 0)) return;
        const parts = k.split(':');
        if (parts[0] === 'premium' && parts.length === 4) {
          const pf = byId(C.premiumFlavors, parts[1]);
          const box = pf && pf.prices[parts[2]] && pf.prices[parts[2]].find(b => b.qty == parts[3]);
          if (box) box.price = num;
        } else if (parts.length === 3) {
          const arr = C.boxes[parts[0]] && C.boxes[parts[0]][parts[1]];
          const box = arr && arr.find(b => b.qty == parts[2]);
          if (box) box.price = num;
        }
      });
      // Aplica tarifas de domicilio actualizadas desde Admin
      const delOv = ov.delivery_overrides || {};
      if (Object.keys(delOv).length) {
        (C.deliveryZones || []).forEach(z => {
          const v = +delOv[String(z.maxKm)];
          if (v > 0) z.price = v;
        });
        if ($('#zonesLegend')) {
          $('#zonesLegend').innerHTML = zones.map((z, i) => `<span class="zone-chip" data-i="${i}"><i style="background:${z.color}"></i>${z.name} · hasta ${z.maxKm} km · <b>${money(z.price)}</b></span>`).join('');
        }
        renderDelivery();
      }
      // Aplica días y franjas bloqueadas desde Admin
      const blk = ov.blocked_slots || {};
      blockedDates = new Set(Array.isArray(blk.dates) ? blk.dates : []);
      blockedSlots = new Set(Array.isArray(blk.slots) ? blk.slots : []);
      // Aplica métodos de pago activos y cuentas actualizadas desde Admin
      const payOv = ov.payment_overrides || {};
      if (Object.keys(payOv).length) {
        C.business.paymentDetails = C.business.paymentDetails || {};
        C.business.paymentMethods = C.business.paymentMethods.filter(m => !payOv[m] || payOv[m].enabled !== false);
        Object.entries(payOv).forEach(([m, info]) => {
          if (!info) return;
          const prev = C.business.paymentDetails[m] || { label: m };
          C.business.paymentDetails[m] = { label: prev.label || m, value: info.value != null ? info.value : (prev.value || ''), note: info.note != null ? info.note : (prev.note || '') };
        });
        if (CO.payment && !C.business.paymentMethods.includes(CO.payment)) CO.payment = null;
        renderPayMethods();
      }
      // Limpia sabores pausados que estuvieran seleccionados
      B.flavors = B.flavors.filter(id => !disabledFlavors.has(id));
      if (B.premium && disabledFlavors.has(B.premium)) B.premium = null;
      renderSizes();
      renderCalc();
      renderBuilder();
      if (typeof renderHeroDynamic === 'function') renderHeroDynamic();
      if (CO.when === 'programado') renderDates();
    } catch (e) { /* usa precios locales de config.js */ }
  }

  const STEPS = ['Preparación', 'Tamaño', 'Sabores', 'Cantidad', 'Extras'];

  /* =========================================================
     SVG del dedito (vertical, con espiral y relleno visible)
     ========================================================= */
  function deditoSVG({ lengthCm, widthCm, px, mode = 'fritos', fills = [], uid = Math.random().toString(36).slice(2, 7) }) {
    const w = widthCm * px, h = lengthCm * px, pad = 4;
    const W = w + pad * 2, H = h + pad * 2;
    const dough = mode === 'congelados' ? ['#F6E7C6', '#E3CC9E', '#CDB283'] : ['#F5B354', '#E08B2E', '#B8641A'];
    const bands = [];
    const n = Math.max(3, Math.round(lengthCm * 0.75));
    for (let i = 1; i <= n; i++) {
      const y = pad + (h / (n + 0.6)) * i + w * 0.15;
      bands.push(`<path d="M${pad - 2},${y} Q${pad + w * 0.55},${y - w * 0.05} ${pad + w + 2},${y - w * 0.55}" stroke="${dough[2]}" stroke-width="${Math.max(1.5, px * 0.09)}" fill="none" opacity=".55" stroke-linecap="round"/>`);
      bands.push(`<path d="M${pad - 2},${y + px * 0.12} Q${pad + w * 0.55},${y + px * 0.07} ${pad + w + 2},${y - w * 0.55 + px * 0.12}" stroke="#fff" stroke-width="${Math.max(1, px * 0.05)}" fill="none" opacity=".25"/>`);
    }
    // Relleno visible en la punta (corte)
    let cap = '';
    if (fills.length) {
      const cx = pad + w / 2, cy = pad + w * 0.42, rx = w * 0.36, ry = w * 0.2;
      const stripeW = (rx * 2) / fills.length;
      const stripes = fills.map((c, i) => `<rect x="${cx - rx + i * stripeW}" y="${cy - ry}" width="${stripeW + .5}" height="${ry * 2}" fill="${c}"/>`).join('');
      cap = `<clipPath id="cap${uid}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>
        <ellipse cx="${cx}" cy="${cy}" rx="${rx + px * 0.08}" ry="${ry + px * 0.06}" fill="${dough[2]}" opacity=".6"/>
        <g clip-path="url(#cap${uid})">${stripes}</g>
        <ellipse cx="${cx - rx * 0.3}" cy="${cy - ry * 0.3}" rx="${rx * 0.25}" ry="${ry * 0.25}" fill="#fff" opacity=".35"/>`;
    } else {
      const cx = pad + w / 2, cy = pad + w * 0.42;
      cap = `<path d="M${cx - w * 0.22},${cy} a${w * 0.22},${w * 0.18} 0 1 1 ${w * 0.3},${w * 0.05}" stroke="${dough[2]}" stroke-width="${Math.max(1.5, px * .09)}" fill="none" opacity=".7" stroke-linecap="round"/>`;
    }
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g${uid}" x1="0" x2="1"><stop offset="0" stop-color="${dough[1]}"/><stop offset=".45" stop-color="${dough[0]}"/><stop offset="1" stop-color="${dough[2]}"/></linearGradient>
        <clipPath id="c${uid}"><rect x="${pad}" y="${pad}" width="${w}" height="${h}" rx="${w / 2}"/></clipPath>
      </defs>
      <rect x="${pad}" y="${pad}" width="${w}" height="${h}" rx="${w / 2}" fill="url(#g${uid})"/>
      <g clip-path="url(#c${uid})">${bands.join('')}</g>
      ${cap}
    </svg>`;
  }

  /* =========================================================
     SECCIÓN TAMAÑOS + regla
     ========================================================= */
  let selectedSizeView = 'tradicional';
  const PX_PER_CM = 37.8; // 1 cm CSS ≈ tamaño real en la mayoría de celulares
  function renderSizes() {
    const px = PX_PER_CM;
    const stage = $('#rulerStage');
    const ruler = $('#ruler');
    const maxCm = 9;
    ruler.style.top = 'auto';
    ruler.style.bottom = '3rem';
    ruler.style.height = (maxCm * px) + 'px';
    let ticks = '';
    for (let i = 0; i <= maxCm * 2; i++) {
      const cm = i / 2, y = maxCm * px - cm * px;
      ticks += `<div class="tick ${i % 2 === 0 ? 'cm' : 'half'}" style="top:${y}px"></div>`;
      if (i % 2 === 0) ticks += `<span class="lbl" style="top:${y}px">${cm}</span>`;
    }
    ruler.innerHTML = ticks + `<span class="lbl" style="top:-14px;left:0">cm</span>`;
    stage.style.minHeight = (maxCm * px + 110) + 'px';

    $('#sizeFigures').innerHTML = C.sizes.map(s => `
      <div class="size-fig ${selectedSizeView === s.id ? 'active' : 'dim'}" data-size="${s.id}">
        <span class="tag">${s.name}</span>
        <span class="dims">${s.lengthCm} cm × ${s.widthCm} cm</span>
        <div class="svgwrap">${deditoSVG({ lengthCm: s.lengthCm, widthCm: s.widthCm, px, mode: 'fritos' })}</div>
      </div>`).join('');
    $$('#sizeFigures .size-fig').forEach(el => el.onclick = () => { selectedSizeView = el.dataset.size; renderSizes(); });

    $('#sizeInfoCards').innerHTML = C.sizes.map(s => {
      const from = Math.min(...C.boxes.congelados[s.id].map(b => b.price / b.qty));
      const boxes = C.boxes.fritos[s.id].map(b => 'x' + b.qty).join(' · ');
      return `<div class="size-card ${selectedSizeView === s.id ? 'active' : ''}" data-size="${s.id}">
        <img src="assets/frito-${s.id}.jpg" alt="Dedito ${s.name}"/>
        <div><h4>${s.name} · ${s.lengthCm} cm</h4><p>${s.desc}</p><p>Cajas: ${boxes}</p>
        <div class="from">Desde ${money(from)} c/u</div></div></div>`;
    }).join('');
    $$('#sizeInfoCards .size-card').forEach(el => el.onclick = () => {
      selectedSizeView = el.dataset.size; renderSizes();
      B.size = el.dataset.size; if (B.size === 'mini') B.line = 'clasicos'; B.boxQty = null; renderBuilder();
    });
  }

  /* =========================================================
     CALCULADORA DE ANTOJO
     ========================================================= */
  const PER_PERSON = { algo: { tradicional: 3, mini: 5 }, fiesta: { tradicional: 2, mini: 4 }, hambre: { tradicional: 5, mini: 8 } };
  let occasion = 'algo';

  function bestCombo(boxes, need) {
    // DP: costo mínimo para llegar a >= need unidades
    const maxQ = Math.max(...boxes.map(b => b.qty));
    const lim = need + maxQ;
    const dp = Array(lim + 1).fill(Infinity), pick = Array(lim + 1).fill(-1);
    dp[0] = 0;
    for (let u = 1; u <= lim; u++) boxes.forEach((b, i) => {
      if (b.qty <= u && dp[u - b.qty] + b.price < dp[u]) { dp[u] = dp[u - b.qty] + b.price; pick[u] = i; }
    });
    let best = -1;
    for (let u = need; u <= lim; u++) if (dp[u] < Infinity && (best < 0 || dp[u] < dp[best])) best = u;
    const combo = {}; let u = best;
    while (u > 0) { const b = boxes[pick[u]]; combo[b.qty] = (combo[b.qty] || 0) + 1; u -= b.qty; }
    return { units: best, price: dp[best], combo };
  }

  function renderCalc() {
    const people = +$('#peopleRange').value;
    $('#peopleCount').textContent = people;
    const html = C.sizes.map(s => {
      const need = people * PER_PERSON[occasion][s.id];
      const r = bestCombo(C.boxes.fritos[s.id], need);
      const desc = Object.entries(r.combo).sort((a, b) => b[0] - a[0]).map(([q, n]) => `${n} × Caja x${q}`).join(' + ');
      const first = Object.entries(r.combo).sort((a, b) => b[0] - a[0])[0];
      return `<div class="rec"><div><b>${s.name}</b><small>${need} deditos aprox. → ${desc} (${r.units} und)</small>
        <button class="btn btn-primary" data-size="${s.id}" data-qty="${first[0]}" data-count="${first[1]}" style="padding:.45rem .9rem;font-size:.82rem">Armar esta</button></div>
        <div class="price">${money(r.price)}<small>fritos</small></div></div>`;
    }).join('');
    $('#calcResult').innerHTML = `<h4>Te recomendamos para ${people} ${people === 1 ? 'persona' : 'personas'}:</h4>${html}
      <small style="color:#bfae9f">Congelados son más económicos. Puedes combinar hasta 4 sabores por caja.</small>`;
    $$('#calcResult button').forEach(b => b.onclick = () => {
      B.size = b.dataset.size; B.line = 'clasicos'; B.premium = null; B.boxQty = +b.dataset.qty; B.count = +b.dataset.count;
      B.step = 2; renderBuilder(); renderSizesSync();
      showView('armar');
      toast('¡Listo! Ahora escoge tus sabores 😋');
    });
  }
  function renderSizesSync() { selectedSizeView = B.size; renderSizes(); }
  $('#peopleRange').oninput = renderCalc;
  segInit('#occasionSeg', v => { occasion = v; renderCalc(); });

  /* =========================================================
     CONSTRUCTOR DE CAJA
     ========================================================= */
  function boxOptions() {
    if (B.line === 'premium') {
      const p = byId(C.premiumFlavors, B.premium) || C.premiumFlavors[0];
      return p.prices[B.mode];
    }
    return C.boxes[B.mode][B.size];
  }
  function combineFee() { return B.line === 'clasicos' ? (C.combineFees[B.combo] || 0) : 0; }
  function boxUnitPrice() {
    const b = boxOptions().find(x => x.qty === B.boxQty);
    return b ? b.price + combineFee() : 0;
  }
  function addonsTotal() { return Object.entries(B.addons).reduce((s, [id, n]) => s + byId(C.addons, id).price * n, 0); }
  function builderTotal() { return boxUnitPrice() * B.count + addonsTotal(); }
  function flavorColors() {
    if (B.line === 'premium') { const p = byId(C.premiumFlavors, B.premium); return p ? [p.color] : []; }
    return B.flavors.map(id => byId(C.classicFlavors, id).color);
  }
  function flavorNames() {
    if (B.line === 'premium') { const p = byId(C.premiumFlavors, B.premium); return p ? [p.name] : []; }
    return B.flavors.map(id => byId(C.classicFlavors, id).name);
  }

  function stepValid(i) {
    if (i === 2) return B.line === 'premium' ? !!B.premium : B.flavors.length === B.combo;
    if (i === 3) return !!B.boxQty && B.count > 0;
    return true;
  }

  function renderStepper() {
    $('#stepper').innerHTML = STEPS.map((s, i) => `<li class="${i < B.step ? 'done' : ''} ${i === B.step ? 'current' : ''}" data-i="${i}"><div class="bar"><i></i></div><span class="lbl">${i + 1}. ${s}</span></li>`).join('');
    $$('#stepper li').forEach(li => li.onclick = () => {
      const t = +li.dataset.i;
      for (let k = 0; k < t; k++) if (!stepValid(k)) { B.step = k; renderBuilder(); return toast(k === 2 ? 'Escoge al menos un sabor' : 'Escoge una caja'); }
      B.step = t; renderBuilder();
    });
  }

  function renderStep() {
    const P = $('#stepPanel');
    P.style.animation = 'none'; void P.offsetWidth; P.style.animation = '';
    const s = B.step;

    if (s === 0) {
      P.innerHTML = `<h3>¿Cómo los quieres?</h3><p class="sub">Los precios cambian según la preparación.</p>
        <div class="opt-grid">${C.modes.map(m => {
          const from = Math.min(...Object.values(C.boxes[m.id]).flat().map(b => b.price));
          return `<button class="opt ${B.mode === m.id ? 'active' : ''}" data-v="${m.id}">
            <span class="check">✓</span>
            <img class="thumb" src="assets/${m.id === 'fritos' ? 'frito' : 'congelado'}-tradicional.jpg" alt="${m.name}"/>
            <h4>${m.emoji} ${m.name}</h4><p>${m.desc}</p><span class="per">Cajas desde</span><span class="price">${money(from)}</span></button>`;
        }).join('')}</div>`;
      $$('.opt', P).forEach(b => b.onclick = () => { B.mode = b.dataset.v; renderBuilder(); });
    }

    if (s === 1) {
      P.innerHTML = `<h3>Escoge el tamaño</h3><p class="sub">Los dos tienen relleno de punta a punta.</p>
        <div class="opt-grid">${C.sizes.map(z => {
          const bx = C.boxes[B.mode][z.id];
          const per = Math.min(...bx.map(b => b.price / b.qty));
          return `<button class="opt ${B.size === z.id ? 'active' : ''}" data-v="${z.id}">
            <span class="check">✓</span>
            <div style="display:flex;align-items:flex-end;gap:1rem;min-height:120px">
              ${deditoSVG({ lengthCm: z.lengthCm, widthCm: z.widthCm, px: 14, mode: B.mode })}
              <div><h4>${z.name}</h4><p>${z.lengthCm} cm de largo × ${z.widthCm} cm</p></div>
            </div>
            <p>${z.desc}</p>
            <p>Cajas: ${bx.map(b => 'x' + b.qty).join(', ')}</p>
            <span class="per">desde ${money(per)} c/u</span></button>`;
        }).join('')}</div>`;
      $$('.opt', P).forEach(b => b.onclick = () => {
        B.size = b.dataset.v; if (B.size === 'mini' && B.line === 'premium') { B.line = 'clasicos'; B.premium = null; }
        B.boxQty = null; renderBuilder(); renderSizesSync();
      });
    }

    if (s === 2) {
      const premiumAllowed = B.size === 'tradicional';
      let inner = '';
      if (B.line === 'clasicos') {
        const n = B.combo;
        const comboCards = Object.entries(C.combineFees).map(([k, f]) => `
          <button class="combo-card ${n == k ? 'active' : ''}" data-combo="${k}">
            <span class="combo-icon">${'<i></i>'.repeat(+k)}</span>
            <b>${k == 1 ? 'Un solo sabor' : k + ' sabores'}</b>
            <small>${f ? '+' + money(f) + ' por caja' : 'Sin costo extra'}</small>
          </button>`).join('');
        const slots = Array.from({ length: n }, (_, i) => {
          const f = byId(C.classicFlavors, B.flavors[i]);
          return f
            ? `<button class="slot filled" data-rm="${f.id}"><span class="flavor-dot sm" style="background:${f.color}">${f.emoji}</span>${f.name}<span class="x">✕</span></button>`
            : `<span class="slot ${i === B.flavors.length ? 'next' : ''}">${n > 1 ? 'Sabor ' + (i + 1) : 'Tu sabor'}</span>`;
        }).join('');
        const missing = n - B.flavors.length;
        inner = `
          <div class="q"><span class="qn">1</span> ¿Quieres un solo sabor o combinar?</div>
          <div class="combo-grid">${comboCards}</div>
          <div class="q"><span class="qn">2</span> ${n === 1 ? 'Escoge tu sabor' : `Escoge tus ${n} sabores`}</div>
          <div class="slots">${slots}</div>
          <p class="slot-hint">${missing > 0
            ? (B.flavors.length === 0 ? (n === 1 ? '👇 Toca el sabor que quieres' : `👇 Toca ${n} sabores distintos`) : `👇 Te falta${missing > 1 ? 'n' : ''} ${missing} sabor${missing > 1 ? 'es' : ''}`)
            : (n === 1 ? '✅ ¡Listo! Toca otro sabor si quieres cambiarlo.' : `✅ ¡Listo! Tu caja vendrá repartida en ${n} sabores.`)}</p>
          <div class="flavor-grid">${C.classicFlavors.map(f => {
            const idx = B.flavors.indexOf(f.id);
            const off = disabledFlavors.has(f.id);
            return `<button class="flavor-card ${idx >= 0 ? 'active' : ''} ${off ? 'disabled' : ''}" ${off ? 'disabled' : ''} data-v="${f.id}">
              <div class="fphoto" style="${f.photo ? `background-image:url('${f.photo}')` : `background:${f.color}`}">${f.photo ? '' : `<span>${f.emoji}</span>`}</div>
              <span class="fname">${f.name}${off ? ' (Agotado)' : ''}</span>
              ${idx >= 0 ? `<span class="fbadge">${n > 1 ? idx + 1 : '✓'}</span>` : ''}
            </button>`;
          }).join('')}</div>`;
      } else {
        inner = `<div class="info-banner">⭐ Los sabores premium vienen solo en tamaño tradicional y en cajas de un solo sabor (x10 o x25).</div>
          <div class="opt-grid">${C.premiumFlavors.map(p => {
            const pr = p.prices[B.mode];
            const off = disabledFlavors.has(p.id);
            return `<button class="opt flavor-opt ${B.premium === p.id ? 'active' : ''} ${off ? 'disabled' : ''}" ${off ? 'disabled' : ''} data-v="${p.id}">
              <span class="flavor-dot" style="background:${p.color}">${p.emoji.slice(0, 2)}</span>
              <div><h4>${p.name}${off ? ' (Agotado)' : ''}</h4><p>${pr.map(b => `x${b.qty} ${money(b.price)}`).join(' · ')}</p></div>
              <span class="check">✓</span></button>`;
          }).join('')}</div>`;
      }
      P.innerHTML = `<h3>Escoge tus sabores</h3>
        <div class="seg line-tabs" id="lineSeg">
          <button data-v="clasicos" class="${B.line === 'clasicos' ? 'active' : ''}">🧀 Clásicos</button>
          <button data-v="premium" class="${B.line === 'premium' ? 'active' : ''}" ${premiumAllowed ? '' : 'disabled style="opacity:.4"'}>⭐ Premium ${premiumAllowed ? '' : '(solo tradicional)'}</button>
        </div>${inner}`;
      $$('#lineSeg button', P).forEach(b => b.onclick = () => {
        if (b.disabled) return;
        if (B.line !== b.dataset.v) { B.line = b.dataset.v; B.boxQty = null; }
        renderBuilder();
      });
      $$('.combo-card', P).forEach(b => b.onclick = () => {
        B.combo = +b.dataset.combo;
        if (B.flavors.length > B.combo) B.flavors = B.flavors.slice(0, B.combo);
        renderBuilder();
      });
      $$('.slot.filled', P).forEach(b => b.onclick = () => { B.flavors = B.flavors.filter(x => x !== b.dataset.rm); renderBuilder(); });
      $$('.flavor-card', P).forEach(b => b.onclick = () => {
        const v = b.dataset.v, i = B.flavors.indexOf(v);
        if (i >= 0) B.flavors.splice(i, 1);
        else if (B.combo === 1) B.flavors = [v];                 // un sabor: cambia directo
        else if (B.flavors.length < B.combo) B.flavors.push(v);
        else return toast(`Ya escogiste ${B.combo} sabores. Quita uno o elige ${B.combo < C.maxFlavorsPerBox ? (B.combo + 1) + ' sabores' : 'otra combinación'}.`);
        renderBuilder();
        if (B.flavors.length === B.combo && window.innerWidth < 960) setTimeout(() => toast('¡Sabores listos! 👉 Toca Siguiente'), 150);
      });
      $$('.opt', P).forEach(b => b.onclick = () => {
        B.premium = b.dataset.v;
        if (B.boxQty && !boxOptions().some(x => x.qty === B.boxQty)) B.boxQty = null;
        renderBuilder();
      });
    }

    if (s === 3) {
      const opts = boxOptions();
      const bestPer = Math.min(...opts.map(b => b.price / b.qty));
      P.innerHTML = `<h3>¿Qué caja quieres?</h3><p class="sub">Entre más grande, más económico sale cada dedito.</p>
        <div class="opt-grid">${opts.map(b => {
          const per = b.price / b.qty;
          const total = b.price + combineFee();
          return `<button class="opt ${B.boxQty === b.qty ? 'active' : ''}" data-v="${b.qty}">
            ${per === bestPer && opts.length > 1 ? '<span class="badge">Mejor precio</span>' : ''}
            <span class="check">✓</span>
            <h4>Caja x${b.qty}</h4>
            <span class="price">${money(total)}</span>
            <span class="per">${money(per)} c/u${combineFee() ? ` · incluye +${money(combineFee())} por combinar` : ''}</span>
          </button>`;
        }).join('')}</div>
        <div class="boxes-count"><div><b>¿Cuántas cajas iguales?</b><br><small style="color:#a8968a">Mismos sabores y tamaño</small></div>
          <div class="stepper-qty"><button data-d="-1">−</button><span>${B.count}</span><button data-d="1">+</button></div></div>`;
      $$('.opt', P).forEach(b => b.onclick = () => { B.boxQty = +b.dataset.v; renderBuilder(); });
      $$('.stepper-qty button', P).forEach(b => b.onclick = () => { B.count = Math.max(1, Math.min(20, B.count + +b.dataset.d)); renderBuilder(); });
    }

    if (s === 4) {
      P.innerHTML = `<h3>¿Le agregas algo?</h3><p class="sub">Acompaña tus deditos (opcional).</p>
        ${C.addons.map(a => `<div class="addon-row"><div class="l"><span class="e">${a.emoji}</span><div><h4>${a.name}</h4><p>+${money(a.price)}</p></div></div>
          <div class="stepper-qty"><button data-id="${a.id}" data-d="-1">−</button><span>${B.addons[a.id] || 0}</span><button data-id="${a.id}" data-d="1">+</button></div></div>`).join('')}
        <div class="info-banner" style="margin-top:1rem">✅ ¡Todo listo! Toca <b>Agregar al pedido</b> para sumar esta caja. Puedes armar otra caja con sabores distintos después.</div>`;
      $$('.stepper-qty button', P).forEach(b => b.onclick = () => {
        const id = b.dataset.id; B.addons[id] = Math.max(0, Math.min(20, (B.addons[id] || 0) + +b.dataset.d));
        if (!B.addons[id]) delete B.addons[id];
        renderBuilder();
      });
    }

    $('#prevStep').style.visibility = s === 0 ? 'hidden' : 'visible';
    $('#nextStep').style.display = s === STEPS.length - 1 ? 'none' : '';
  }

  let lastTotal = 0;
  function renderPreview() {
    const size = byId(C.sizes, B.size), mode = byId(C.modes, B.mode);
    $('#previewPhoto').style.backgroundImage = `url('assets/${B.mode === 'fritos' ? 'frito' : 'congelado'}-${B.size}.jpg')`;
    $('#previewPhoto').innerHTML = `<span class="ptag">${mode.emoji} ${mode.name} · ${size.name}</span>`;
    const fills = flavorColors();
    $('#previewDedito').innerHTML = `<div style="transform:rotate(-90deg)">${deditoSVG({ lengthCm: size.lengthCm, widthCm: size.widthCm, px: 13, mode: B.mode, fills })}</div>`;

    // Caja visual
    const qty = B.boxQty || boxOptions()[0].qty;
    const cols = B.size === 'mini' ? (qty >= 50 ? 10 : 5) : 5;
    const doughCol = B.mode === 'congelados' ? '#EAD7B0' : '#E59A3E';
    const cols2 = fills.length ? fills : ['transparent'];
    const per = Math.ceil(qty / cols2.length);
    let html = '';
    for (let i = 0; i < qty; i++) html += `<div class="mini-ded" style="background:${doughCol};--fc:${cols2[Math.min(cols2.length - 1, Math.floor(i / per))]};animation-delay:${Math.min(i * 8, 400)}ms;${B.size === 'mini' ? 'height:10px' : ''}"></div>`;
    const box = $('#previewBox');
    box.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    box.style.opacity = B.boxQty ? 1 : .45;
    box.innerHTML = html;

    const names = flavorNames();
    const rows = [
      ['Sabores', names.length ? names.join(', ') : '<span style="color:#c9a98e">Sin escoger</span>'],
      ['Caja', B.boxQty ? `x${B.boxQty} unidades${B.count > 1 ? ` · ${B.count} cajas` : ''}` : '<span style="color:#c9a98e">Sin escoger</span>'],
    ];
    if (combineFee()) rows.push([`Combinar ${B.flavors.length} sabores`, '+' + money(combineFee()) + (B.count > 1 ? ' c/caja' : '')]);
    Object.entries(B.addons).forEach(([id, n]) => { const a = byId(C.addons, id); rows.push([`${n} × ${a.name}`, money(a.price * n)]); });
    $('#previewSummary').innerHTML = rows.map(r => `<div class="row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');

    const t = builderTotal();
    const el = $('#previewTotal');
    el.textContent = money(t);
    if (t !== lastTotal) { el.classList.remove('price-flash'); void el.offsetWidth; el.classList.add('price-flash'); lastTotal = t; }
    $('#addToCart').disabled = !(stepValid(2) && stepValid(3));
    $('#addToCart').textContent = !stepValid(2)
      ? (B.line === 'premium' ? 'Escoge un sabor' : `Escoge ${B.combo === 1 ? 'un sabor' : B.combo + ' sabores'}`)
      : !stepValid(3) ? 'Escoge tu caja' : 'Agregar al pedido 🛒';
    updateMbar();
  }

  function renderBuilder() { renderStepper(); renderStep(); renderPreview(); }

  $('#prevStep').onclick = () => { if (B.step > 0) { B.step--; renderBuilder(); } };
  $('#nextStep').onclick = () => {
    if (!stepValid(B.step)) return toast(B.step === 2 ? (B.line === 'premium' ? 'Escoge un sabor premium ⭐' : `Escoge ${B.combo === 1 ? 'un sabor' : B.combo + ' sabores'} 🧀`) : 'Escoge una caja 📦');
    B.step = Math.min(STEPS.length - 1, B.step + 1); renderBuilder();
    if (window.innerWidth < 960) $('#stepper').scrollIntoView({ block: 'start' });
  };
  $('#mbarBtn').onclick = () => {
    if (B.step === STEPS.length - 1) $('#addToCart').click();
    else $('#nextStep').click();
  };

  $('#addToCart').onclick = () => {
    if (!stepValid(2) || !stepValid(3)) return;
    const size = byId(C.sizes, B.size), mode = byId(C.modes, B.mode);
    const chosenFlavors = B.line === 'premium' ? [B.premium] : [...B.flavors];
    cart.push({
      key: 'b' + Date.now(), type: 'box', mode: B.mode, size: B.size,
      boxQty: B.boxQty, flavors: chosenFlavors,
      title: `Caja x${B.boxQty} ${size.name} · ${mode.name}`,
      detail: `${B.line === 'premium' ? '⭐ ' : ''}${flavorNames().join(', ')}${combineFee() ? ` (combinación ${B.flavors.length} sabores +${money(combineFee())})` : ''}`,
      unit: boxUnitPrice(), count: B.count
    });
    Object.entries(B.addons).forEach(([id, n]) => {
      const a = byId(C.addons, id);
      const ex = cart.find(x => x.type === 'addon' && x.id === id);
      if (ex) ex.count += n; else cart.push({ key: 'a' + id, type: 'addon', id, title: a.name, emoji: a.emoji, unit: a.price, count: n });
    });
    const addedTitle = `Caja x${B.boxQty} ${size.name} · ${mode.name} (${flavorNames().join(', ')})`;
    saveCart();
    confetti();
    $('#cartBtn').classList.remove('bump'); void $('#cartBtn').offsetWidth; $('#cartBtn').classList.add('bump');
    Object.assign(B, { flavors: [], premium: null, boxQty: null, count: 1, addons: {}, step: 2 });
    renderBuilder();
    $('#addedSummary').textContent = addedTitle;
    $('#addedModal').classList.remove('hidden');
  };

  $('#goToCartBtn').onclick = () => {
    $('#addedModal').classList.add('hidden');
    coStep = 0;
    showView('pedido');
  };
  $('#keepShoppingBtn').onclick = () => {
    $('#addedModal').classList.add('hidden');
  };
  $('#addedModal').onclick = e => {
    if (e.target === $('#addedModal')) $('#addedModal').classList.add('hidden');
  };

  /* =========================================================
     TIPS
     ========================================================= */
  const TIPS = {
    freir: [
      ['🧊', 'Saca tus deditos del congelador (no los descongeles).'],
      ['🔥', 'Calienta suficiente aceite (que cubra los deditos) a <b>fuego alto</b> por 3–5 minutos.'],
      ['🥢', 'Echa de <b>4 a 6 deditos</b> congelados y fríelos 2–3 minutos a fuego medio bajo.'],
      ['🔄', '¡Ahora un par de vueltas! Déjalos 2–3 minutos más.'],
      ['😋', '¡Y listo! Doraditos y crujientes.']
    ],
    airfryer: [
      ['🥚', 'Bate un huevo.'],
      ['🖌️', 'Pinta de 5 a 8 deditos congelados con el huevo.'],
      ['💨', 'Mételos a la freidora de aire a máxima temperatura <b>(200 °C / 400 °F) por 14 minutos</b>.'],
      ['🔄', 'A la mitad del tiempo (7 min) ábrela y voltéalos.'],
      ['😋', 'Sácalos, espera que enfríen un poco ¡y disfruta!']
    ]
  };
  function renderTips(v) {
    const photoEl = $('#tipsPhoto');
    if (photoEl) {
      const src = v === 'freir' ? 'assets/tips-freir.jpg' : 'assets/tips-airfryer.jpg';
      const alt = v === 'freir' ? 'Deditos congelados fritos en aceite' : 'Deditos preparados en Air Fryer';
      photoEl.innerHTML = `<img src="${src}" alt="${alt}" loading="lazy" />`;
    }
    const warn = v === 'freir'
      ? '⚠️ Si no puedes despegar los deditos, golpea unos con otros. Para el mejor resultado recomendamos freírlos en aceite.'
      : '⚠️ El resultado ideal es en aceite, pero si prefieres Air Fryer sigue estos pasos con el huevo para que queden dorados.';
    $('#tipsContent').innerHTML = TIPS[v].map((t, i) => `<div class="tip" style="animation-delay:${i * 70}ms"><span class="n">${i + 1}</span><div class="e">${t[0]}</div><p>${t[1]}</p></div>`).join('') + `<div class="tip-warning">${warn}</div>`;
  }
  segInit('#tipsSeg', renderTips);

  /* =========================================================
     CARRITO
     ========================================================= */
  function saveCart() { localStorage.setItem(LS_CART, JSON.stringify(cart)); renderCart(); }
  const productsTotal = () => cart.reduce((s, i) => s + i.unit * i.count, 0);
  const itemsCount = () => cart.reduce((s, i) => s + i.count, 0);

  function renderCart() {
    $('#cartCount').textContent = itemsCount();
    $('#floatCount').textContent = itemsCount();
    $('#floatTotal').textContent = money(productsTotal() + (deliveryFee() || 0));
    const L = $('#cartList');
    if (!cart.length) {
      L.innerHTML = `<div class="cart-empty"><div class="e">🥢</div><p>Aún no tienes deditos en tu pedido.</p><a href="#armar" class="btn btn-primary" data-go="armar">Armar mi caja</a></div>`;
    } else {
      L.innerHTML = cart.map(i => `<div class="cart-item">
        ${i.type === 'box' ? `<img src="assets/${i.mode === 'fritos' ? 'frito' : 'congelado'}-${i.size}.jpg" alt=""/>` : `<div class="ci-emoji">${i.emoji}</div>`}
        <div class="info"><h4>${i.title}</h4>${i.detail ? `<p>${i.detail}</p>` : ''}<p>${money(i.unit)} c/u</p></div>
        <div class="r"><b>${money(i.unit * i.count)}</b>
          <div class="stepper-qty qty-light"><button data-k="${i.key}" data-d="-1">−</button><span>${i.count}</span><button data-k="${i.key}" data-d="1">+</button></div>
        </div></div>`).join('') + `<a href="#armar" class="link-btn" data-go="armar">+ Armar otra caja</a>`;
      $$('#cartList .stepper-qty button').forEach(b => b.onclick = () => {
        const it = cart.find(x => x.key === b.dataset.k);
        it.count += +b.dataset.d;
        if (it.count <= 0) cart = cart.filter(x => x !== it);
        saveCart();
      });
    }
    $$('#cartList [data-go]').forEach(el => el.onclick = e => { e.preventDefault(); showView(el.dataset.go); });
    const up = $('#cartUpsell');
    if (up) {
      const addons = C.addons || [];
      if (cart.length && addons.length) {
        up.classList.remove('hidden');
        up.innerHTML = `<span class="cart-upsell-title">¿Le agregas salsa o arequipe en 1 toque?</span>
          <div class="cart-upsell-row">${addons.map(a => `<button type="button" class="upsell-btn" data-up="${a.id}">${a.emoji} + ${a.name} (${money(a.price)})</button>`).join('')}</div>`;
        $$('.upsell-btn', up).forEach(b => b.onclick = () => {
          const a = byId(C.addons, b.dataset.up);
          if (!a) return;
          const ex = cart.find(x => x.type === 'addon' && x.id === a.id);
          if (ex) ex.count++; else cart.push({ key: 'a' + a.id, type: 'addon', id: a.id, title: a.name, emoji: a.emoji, unit: a.price, count: 1 });
          saveCart();
          toast(`${a.emoji} ${a.name} agregado al carrito`);
        });
      } else {
        up.classList.add('hidden');
      }
    }
    renderSummary();
    renderAsapNote();
    if (CO.when === 'programado') renderDates();
    if (typeof updateFloat === 'function') updateFloat();
  }
  $('#cartBtn').onclick = () => showView('pedido');

  /* =========================================================
     MAPA Y DOMICILIO
     ========================================================= */
  const store = C.business.storeLocation;
  const zones = [...C.deliveryZones].sort((a, b) => a.maxKm - b.maxKm);
  let map, homeMarker, mapFitted = false;
  const geoKey = (() => {
    const raw = (C.map && C.map.geoapifyApiKey || '').trim();
    const m = raw.match(/apiKey=([^&]+)/i);
    return m ? m[1] : raw;
  })();

  function fitMapZones() {
    if (!map) return;
    map.fitBounds(L.latLng(store.lat, store.lng).toBounds(zones[zones.length - 1].maxKm * 2000), { padding: [12, 12] });
  }

  function haversine(a, b) {
    const R = 6371, toR = d => d * Math.PI / 180;
    const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function initMap() {
    if (!window.L) { $('#map').innerHTML = '<p style="padding:1rem">No se pudo cargar el mapa. Revisa tu conexión.</p>'; return; }
    map = L.map('map', { scrollWheelZoom: false }).setView([store.lat, store.lng], 12);
    const tileUrl = geoKey
      ? `https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=${geoKey}`
      : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
    const primaryTiles = L.tileLayer(tileUrl, { maxZoom: 19, attribution: geoKey ? '© Geoapify · © OpenStreetMap' : '© Esri · OpenStreetMap' }).addTo(map);
    let fellBack = false;
    primaryTiles.on('tileerror', () => {
      if (fellBack) return; fellBack = true;
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    });
    [...zones].reverse().forEach(z => L.circle([store.lat, store.lng], { radius: z.maxKm * 1000, color: z.color, weight: 2, fillColor: z.color, fillOpacity: .07, dashArray: '6 6' }).addTo(map).bindTooltip(`${z.name}: ${money(z.price)}`, { sticky: true }));
    L.marker([store.lat, store.lng], { icon: L.divIcon({ className: '', html: '<div class="store-marker" style="width:38px;height:38px">🥢</div>', iconSize: [38, 38], iconAnchor: [19, 19] }) }).addTo(map).bindPopup('<b>Deditos Cali</b><br>Aquí cocinamos 🔥');
    fitMapZones();
    map.on('click', e => setHome(e.latlng, true));
    $('#zonesLegend').innerHTML = zones.map((z, i) => `<span class="zone-chip" data-i="${i}"><i style="background:${z.color}"></i>${z.name} · hasta ${z.maxKm} km · <b>${money(z.price)}</b></span>`).join('');
  }

  function setHome(latlng, reverse) {
    const ll = { lat: latlng.lat, lng: latlng.lng };
    CO.latlng = ll;
    if (!homeMarker) {
      homeMarker = L.marker([ll.lat, ll.lng], { draggable: true, icon: L.divIcon({ className: '', html: '<div class="home-marker">📍</div>', iconSize: [34, 34], iconAnchor: [17, 32] }) }).addTo(map);
      homeMarker.on('dragend', () => setHome(homeMarker.getLatLng(), true));
    } else homeMarker.setLatLng([ll.lat, ll.lng]);
    $('#mapHint').textContent = '✋ Puedes arrastrar el pin para ajustar';
    CO.km = haversine(store, ll);
    CO.zone = zones.find(z => CO.km <= z.maxKm) || null;
    renderDelivery();
    if (reverse) reverseGeocode(ll);
  }

  function deliveryFee() {
    if (CO.delivery === 'recoger') return 0;
    return CO.zone ? CO.zone.price : null;
  }

  function renderDelivery() {
    const r = $('#deliveryResult');
    $$('.zone-chip').forEach(c => c.classList.toggle('active', CO.zone && zones[+c.dataset.i] === CO.zone));
    if (!CO.latlng) { r.className = 'delivery-result'; r.innerHTML = '📍 Ubica tu dirección en el mapa para calcular el domicilio.'; }
    else if (CO.zone) { r.className = 'delivery-result ok'; r.innerHTML = `✅ ¡Llegamos! Estás a ${CO.km.toFixed(1)} km · ${CO.zone.name}<span class="big">${money(CO.zone.price)}</span>`; }
    else { r.className = 'delivery-result out'; r.innerHTML = `😕 Estás a ${CO.km.toFixed(1)} km, fuera de nuestra zona de cobertura. Escríbenos y miramos cómo te lo hacemos llegar.`; }
    renderSummary();
  }

  async function reverseGeocode(ll) {
    try {
      const res = await fetch(`https://photon.komoot.io/reverse?lat=${ll.lat}&lon=${ll.lng}`);
      const d = await res.json();
      const p = (d.features && d.features[0] && d.features[0].properties) || {};
      if (!CO.addrTouched && p.street) $('#address').value = [p.street, p.housenumber].filter(Boolean).join(' # ');
      if (!$('#barrio').dataset.touched && (p.district || p.suburb || p.locality)) $('#barrio').value = p.district || p.suburb || p.locality;
    } catch (e) { /* sin conexión: el cliente escribe la dirección */ }
  }

  $('#geoBtn').onclick = () => {
    if (!navigator.geolocation) return toast('Tu navegador no permite ubicación');
    toast('Buscando tu ubicación… 📡');
    navigator.geolocation.getCurrentPosition(p => {
      const ll = { lat: p.coords.latitude, lng: p.coords.longitude };
      map.setView([ll.lat, ll.lng], 16); setHome(ll, true);
    }, () => toast('No pudimos obtener tu ubicación. Toca el mapa 👆'), { enableHighAccuracy: true, timeout: 10000 });
  };

  // Lista desplegable de barrios de Cali
  const BARRIOS = (C.caliBarrios || []).slice().sort((a, b) => a.localeCompare(b, 'es'));
  function renderBarrioList(q = '') {
    const ul = $('#barrioList');
    if (!ul) return;
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const nq = norm(q.trim());
    const matches = nq ? BARRIOS.filter(b => norm(b).includes(nq)) : BARRIOS;
    if (!matches.length) { ul.classList.add('hidden'); return; }
    ul.innerHTML = matches.slice(0, 40).map(b => `<li>${b}</li>`).join('');
    ul.classList.remove('hidden');
    $$('li', ul).forEach(li => li.onmousedown = e => {
      e.preventDefault();
      $('#barrio').value = li.textContent;
      $('#barrio').dataset.touched = 1;
      ul.classList.add('hidden');
    });
  }
  $('#barrio').onfocus = () => renderBarrioList($('#barrio').value);
  $('#barrio').oninput = () => { $('#barrio').dataset.touched = 1; renderBarrioList($('#barrio').value); };
  $('#barrio').onblur = () => setTimeout(() => { if ($('#barrioList')) $('#barrioList').classList.add('hidden'); }, 150);

  $('#address').oninput = () => { CO.addrTouched = true; };
  $('#custPhone').oninput = () => {
    $('#custPhone').value = $('#custPhone').value.replace(/[^\d+\s-]/g, '').slice(0, 15);
  };
  $('#notes').oninput = () => {
    if ($('#notes').value.length > 250) $('#notes').value = $('#notes').value.slice(0, 250);
    $('#notesCount').textContent = `${$('#notes').value.length} / 250`;
  };

  segInit('#deliverySeg', v => {
    CO.delivery = v;
    $('#deliveryBlock').classList.toggle('hidden', v !== 'domicilio');
    $('#pickupBlock').classList.toggle('hidden', v !== 'recoger');
    if (v === 'domicilio' && map) setTimeout(() => map.invalidateSize(), 50);
    renderSummary();
  });
  $('#pickupBlock').innerHTML = `🏠 <b>Recoges en nuestro punto:</b> ${C.business.storeAddressText}<br><small>Te enviamos la ubicación exacta por WhatsApp al confirmar.</small>`;
  if (!C.business.pickupEnabled) {
    $('#deliverySeg').classList.add('hidden');
    $('#pickupBlock').classList.add('hidden');
  }

  /* =========================================================
     PROGRAMACIÓN (fecha / hora)
     ========================================================= */
  const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fmtHour = (h, m = 0) => `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  const dateKey = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const isoDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  let stockMap = null;      // uso interno: solo para validar entrega inmediata sin mostrar cantidades
  let slotUsageMap = {};    // { "YYYY-MM-DD|bloque": { count, max } }

  function itemsDeditos(list = cart) {
    return list.reduce((s, it) => s + (it.type === 'box' && it.boxQty ? it.boxQty * (it.count || 1) : 0), 0);
  }
  function cartDeditos() {
    return itemsDeditos(cart);
  }

  async function fetchStockSilent() {
    const sb = C.supabase;
    if (!sb || !sb.url || !sb.anonKey) return;
    try {
      const r = await fetch(`${sb.url.replace(/\/$/, '')}/rest/v1/inventory?select=id,stock_units`, {
        headers: { 'apikey': sb.anonKey, 'Authorization': `Bearer ${sb.anonKey}` }
      });
      if (!r.ok) return;
      const rows = await r.json();
      if (Array.isArray(rows) && rows.some(x => (x.stock_units || 0) !== 0)) {
        stockMap = {};
        rows.forEach(x => { stockMap[x.id] = x.stock_units || 0; });
        if (CO.when === 'asap') renderAsapNote();
      }
    } catch (e) {}
  }

  function hasStockForAsap(items = cart) {
    if (!stockMap) return true;
    const needed = {};
    items.forEach(it => {
      if (it.type !== 'box' || !it.boxQty || !Array.isArray(it.flavors) || !it.flavors.length) return;
      const units = it.boxQty * (it.count || 1);
      const base = Math.floor(units / it.flavors.length);
      let rem = units % it.flavors.length;
      it.flavors.forEach(fid => {
        const add = base + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        const k = `${it.size}:${fid}`;
        needed[k] = (needed[k] || 0) + add;
      });
    });
    return Object.entries(needed).every(([k, req]) => {
      const avail = Object.prototype.hasOwnProperty.call(stockMap, k) ? stockMap[k] : null;
      return avail === null || avail >= req;
    });
  }

  async function fetchSlotUsage() {
    const sb = C.supabase;
    if (!sb || !sb.url || !sb.anonKey) return;
    try {
      const from = new Date();
      const to = new Date(from.getTime() + (C.business.maxDaysAhead + 1) * 864e5);
      const r = await fetch(`${sb.url.replace(/\/$/, '')}/rest/v1/rpc/get_slot_usage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': sb.anonKey, 'Authorization': `Bearer ${sb.anonKey}` },
        body: JSON.stringify({ p_from: isoDate(from), p_to: isoDate(to) })
      });
      if (!r.ok) return;
      const rows = await r.json();
      slotUsageMap = {};
      (rows || []).forEach(x => {
        const part = String(x.when_text || '').split(' · ')[1] || x.when_text;
        slotUsageMap[`${x.scheduled_date}|${part}`] = { count: x.order_count || 0, max: x.max_deditos || 0 };
      });
      if (CO.when === 'programado') renderDates();
    } catch (e) {}
  }

  function requiredLeadHours(qty = cartDeditos()) {
    const rules = C.business.leadHoursByQty || [{ maxUnits: 40, hours: 2 }, { maxUnits: 100, hours: 4 }, { maxUnits: 999999, hours: 6 }];
    const hit = rules.find(r => qty <= r.maxUnits);
    return hit ? hit.hours : (C.business.minLeadHours || 2);
  }

  // Suma horas de anticipación solo dentro del horario hábil de cocina (ej: 7 AM - 5 PM, sin contar 12-1 PM ni la noche)
  function earliestWorkingTime(fromMs, leadHours) {
    const prepOpen = (C.business.prepOpenHour ?? 7) * 60;
    const prepClose = (C.business.prepCloseHour ?? 17) * 60;
    const blocked = C.business.blockedHours || [];
    const closed = C.business.closedWeekdays || [];

    const intervals = [];
    let start = prepOpen;
    for (let h = C.business.prepOpenHour ?? 7; h < (C.business.prepCloseHour ?? 17); h++) {
      if (blocked.includes(h)) {
        if (h * 60 > start) intervals.push([start, h * 60]);
        start = (h + 1) * 60;
      }
    }
    if (prepClose > start) intervals.push([start, prepClose]);

    let rem = leadHours * 60;
    const cur = new Date(fromMs);
    for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
      const day = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + dayOffset, 0, 0, 0, 0);
      if (closed.includes(day.getDay())) continue;
      const curMin = dayOffset === 0 ? (cur.getHours() * 60 + cur.getMinutes()) : 0;
      for (const [a, b] of intervals) {
        const eff = Math.max(a, curMin);
        if (b > eff) {
          const avail = b - eff;
          if (rem <= avail) {
            const targetMin = eff + rem;
            return new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(targetMin / 60), targetMin % 60, 0, 0).getTime();
          }
          rem -= avail;
        }
      }
    }
    return fromMs + leadHours * 3600e3;
  }

  function slotsFor(date, myDeditos = cartDeditos()) {
    const out = [];
    const { openHour, closeHour, blockedHours = [] } = C.business;
    const leadH = requiredLeadHours(myDeditos);
    const minTime = earliestWorkingTime(Date.now(), leadH);
    const dStr = isoDate(date);
    const dayClosed = blockedDates.has(dStr);

    for (let h = openHour; h < closeHour; h++) {
      if (blockedHours.includes(h)) continue; // ej: 12 PM - 1 PM bloqueado
      const d = new Date(date); d.setHours(h, 0, 0, 0);
      const label = `${fmtHour(h)} - ${fmtHour(h + 1)}`;
      const slotClosed = dayClosed || blockedSlots.has(`${dStr}|${label}`);
      const usage = slotUsageMap[`${dStr}|${label}`] || { count: 0, max: 0 };
      const fullByCap = usage.count >= 2 || usage.max > 100 || (usage.count >= 1 && myDeditos > 100);
      out.push({ label, ok: !slotClosed && d.getTime() >= minTime && !fullByCap, full: fullByCap || slotClosed });
    }
    return out;
  }

  function availableDates(myDeditos = cartDeditos()) {
    const days = [];
    const now = new Date();
    for (let i = 0; i <= C.business.maxDaysAhead; i++) {
      const d = new Date(now); d.setDate(now.getDate() + i); d.setHours(0, 0, 0, 0);
      if (C.business.closedWeekdays.includes(d.getDay())) continue;
      if (!slotsFor(d, myDeditos).some(s => s.ok)) continue;
      days.push(d);
    }
    return days;
  }

  function renderDates() {
    const leadH = requiredLeadHours();
    const qty = cartDeditos();
    const prepO = fmtHour(C.business.prepOpenHour ?? 7), prepC = fmtHour(C.business.prepCloseHour ?? 17);
    if ($('#leadNote')) {
      $('#leadNote').innerHTML = `⏳ Tu pedido (${qty} deditos) requiere <b>${leadH} horas hábiles</b> de anticipación (contadas en horario de cocina ${prepO} – ${prepC}).`;
    }
    const days = [];
    const now = new Date();
    for (let i = 0; i <= C.business.maxDaysAhead; i++) {
      const d = new Date(now); d.setDate(now.getDate() + i); d.setHours(0, 0, 0, 0);
      if (C.business.closedWeekdays.includes(d.getDay())) continue;
      if (!slotsFor(d).some(s => s.ok)) continue;
      days.push(d);
    }
    if (!days.length) {
      $('#dateChips').innerHTML = '<span style="color:var(--muted);font-size:.85rem">No hay fechas disponibles.</span>';
      $('#timeChips').innerHTML = '';
      return;
    }
    if (!CO.date || !days.some(d => dateKey(d) === dateKey(CO.date))) CO.date = days[0];
    $('#dateChips').innerHTML = days.map((d, i) => {
      const lbl = i === 0 && dateKey(d) === dateKey(now) ? 'Hoy' : (dateKey(d) === dateKey(new Date(now.getTime() + 864e5)) ? 'Mañana' : DAYS[d.getDay()]);
      return `<button class="chip date ${dateKey(d) === dateKey(CO.date) ? 'active' : ''}" data-k="${d.getTime()}"><small>${lbl}</small><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()]}</small></button>`;
    }).join('');
    $$('#dateChips .chip').forEach(b => b.onclick = () => { CO.date = new Date(+b.dataset.k); CO.time = null; renderDates(); });
    const slots = slotsFor(CO.date);
    if (CO.time && !slots.find(s => s.label === CO.time && s.ok)) CO.time = null;
    $('#timeChips').innerHTML = slots.map(s => `<button class="chip ${CO.time === s.label ? 'active' : ''}" ${s.ok ? '' : 'disabled'} data-t="${s.label}">${s.label}${s.full ? ' (Lleno)' : ''}</button>`).join('');
    $$('#timeChips .chip').forEach(b => b.onclick = () => { CO.time = b.dataset.t; renderDates(); });
    renderSummary();
  }

  function isSupportOpen() {
    const n = new Date(), h = n.getHours() + n.getMinutes() / 60;
    const o = C.business.supportOpenHour ?? 8, c = C.business.supportCloseHour ?? 17;
    return !C.business.closedWeekdays.includes(n.getDay()) && h >= o && h < c;
  }
  function renderAsapNote() {
    const o = C.business.supportOpenHour ?? 8, c = C.business.supportCloseHour ?? 17;
    if (!hasStockForAsap()) {
      CO.asapAccepted = false;
      $('#asapNote').innerHTML = `
        <div class="asap-alert">
          <b>⏳ No disponible para entrega inmediata</b>
          <p>En este momento no tenemos disponibilidad inmediata para tu pedido. Por favor elige <b>Programar fecha y hora</b>.</p>
        </div>`;
      return;
    }
    const hrs = isSupportOpen() ? '' : `<p style="margin:.3rem 0 0">🌙 Atención al cliente: ${fmtHour(o)} – ${fmtHour(c)}. Te recomendamos programar.</p>`;
    $('#asapNote').innerHTML = `
      <div class="asap-alert">
        <b>⚠️ Requiere confirmación por WhatsApp</b>
        <p>Sin nuestra confirmación por WhatsApp, la entrega inmediata <b>no es válida</b>.</p>
        ${hrs}
        <label class="asap-check">
          <input type="checkbox" id="asapConfirm" ${CO.asapAccepted ? 'checked' : ''} />
          <span>Entiendo que debo esperar confirmación por WhatsApp.</span>
        </label>
      </div>`;
    $('#asapConfirm').onchange = e => { CO.asapAccepted = e.target.checked; };
  }
  $$('#whenSeg .when-opt').forEach(b => b.onclick = () => {
    CO.when = b.dataset.v;
    $$('#whenSeg .when-opt').forEach(x => x.classList.toggle('active', x === b));
    $('#scheduleBlock').classList.toggle('hidden', CO.when !== 'programado');
    $('#asapNote').classList.toggle('hidden', CO.when !== 'asap');
    if (CO.when === 'programado') { fetchSlotUsage(); renderDates(); }
    else { fetchStockSilent(); renderAsapNote(); renderSummary(); }
  });

  /* ---------------- Pago ---------------- */
  function renderPayInfo() {
    const box = $('#payInfoBox');
    const det = CO.payment && C.business.paymentDetails && C.business.paymentDetails[CO.payment];
    if (!det || !det.value) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    box.classList.remove('hidden');
    box.innerHTML = `<div><small>${det.label}</small><b>${det.value}</b>${det.note ? `<small>${det.note}</small>` : ''}</div>
      <button type="button" class="copy-btn" id="copyPayBtn">📋 Copiar</button>`;
    $('#copyPayBtn').onclick = async () => {
      try { await navigator.clipboard.writeText(det.value); toast(`✅ Copiado: ${det.value}`); }
      catch (e) { toast(`Copia este dato: ${det.value}`); }
    };
  }
  function renderPayMethods() {
    $('#payChips').innerHTML = C.business.paymentMethods.map(p => `<button class="chip ${CO.payment === p ? 'active' : ''}" data-p="${p}">${p}</button>`).join('');
    $$('#payChips .chip').forEach(b => b.onclick = () => {
      CO.payment = b.dataset.p;
      $$('#payChips .chip').forEach(x => x.classList.toggle('active', x === b));
      renderPayInfo();
      renderSummary();
    });
    renderPayInfo();
  }
  renderPayMethods();

  /* =========================================================
     RESUMEN + WHATSAPP
     ========================================================= */
  function whenText() {
    if (!CO.when) return null;
    if (CO.when === 'asap') return 'Entrega inmediata (espera confirmación por WhatsApp)';
    if (!CO.date || !CO.time) return null;
    const d = CO.date;
    return `${['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]} · ${CO.time}`;
  }

  /* =========================================================
     PASOS OBLIGATORIOS DEL CHECKOUT
     ========================================================= */
  const CO_STEPS = ['1. Carrito', '2. Domicilio', '3. Cuándo', '4. Datos'];

  function coStepError(step) {
    $$('.field').forEach(f => f.classList.remove('error'));
    const mark = id => $('#' + id).closest('.field').classList.add('error');
    if (step === 0 && !cart.length) return 'Agrega al menos una caja de deditos antes de continuar.';
    if (step === 1 && CO.delivery === 'domicilio') {
      if (!CO.latlng) return 'Ubica tu dirección en el mapa usando tu ubicación o tocando el mapa.';
      if (!CO.zone) return 'Tu dirección está fuera de la zona de cobertura.';
      if (!$('#address').value.trim()) { mark('address'); return 'Escribe tu dirección exacta.'; }
      if (!$('#barrio').value.trim()) { mark('barrio'); return 'Escribe o selecciona tu barrio.'; }
      if (!$('#addressRef').value.trim()) { mark('addressRef'); return 'Escribe apto, casa o indicaciones.'; }
    }
    if (step === 2) {
      if (!CO.when) return 'Elige si quieres Entrega inmediata o Programar fecha y hora.';
      if (CO.when === 'programado' && (!CO.date || !CO.time)) return 'Escoge el día y el bloque de hora.';
      if (CO.when === 'asap') {
        if (!hasStockForAsap()) return 'No hay disponibilidad para entrega inmediata. Programa fecha y hora.';
        if (!CO.asapAccepted) return 'Marca la casilla confirmando que esperarás verificación por WhatsApp.';
      }
    }
    if (step === 3) {
      const name = $('#custName').value.trim();
      if (name.length < 2 || name.length > 60 || !/[a-zA-ZáéíóúÁÉÍÓÚñÑ]{2}/.test(name)) {
        mark('custName');
        return 'Escribe un nombre válido (solo letras, mínimo 2 caracteres).';
      }
      const digits = $('#custPhone').value.replace(/\D/g, '').replace(/^57(?=\d{10}$)/, '');
      if (!/^3\d{9}$/.test(digits)) {
        mark('custPhone');
        return 'Escribe un celular colombiano válido de 10 dígitos (ej: 3001234567).';
      }
      if (!CO.payment) return 'Escoge un método de pago.';
      if ($('#notes').value.length > 250) return 'La nota no puede pasar de 250 caracteres.';
    }
    return null;
  }

  function renderCheckoutStep() {
    $('#coStepper').innerHTML = CO_STEPS.map((lbl, i) =>
      `<li class="${i < coStep ? 'done' : ''} ${i === coStep ? 'current' : ''}" data-co="${i}"><b>${i + 1}</b><span>${lbl.replace(/^\d+\.\s*/, '')}</span></li>`
    ).join('');
    $$('#coStepper li').forEach(li => li.onclick = () => {
      const target = +li.dataset.co;
      for (let k = 0; k < target; k++) {
        const err = coStepError(k);
        if (err) { coStep = k; renderCheckoutStep(); return toast(err); }
      }
      coStep = target; renderCheckoutStep();
    });

    $$('.co-step').forEach(el => el.classList.toggle('active', +el.dataset.co === coStep));
    $('#coPrev').style.visibility = coStep === 0 ? 'hidden' : 'visible';
    $('#coNext').style.display = coStep === CO_STEPS.length - 1 ? 'none' : '';
    $('#coNext').textContent = coStep === 0 ? 'Continuar a domicilio →'
      : coStep === 1 ? 'Continuar a fecha y hora →'
      : 'Continuar a tus datos →';

    const readyToSend = coStep === CO_STEPS.length - 1;
    $('#sendWhatsApp').disabled = !readyToSend;
    $('#sendWhatsApp').style.opacity = readyToSend ? '1' : '.5';

    if (coStep === 1 && map) setTimeout(() => {
      map.invalidateSize();
      if (!mapFitted && !CO.latlng) { fitMapZones(); mapFitted = true; }
    }, 60);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  $('#coPrev').onclick = () => { if (coStep > 0) { coStep--; renderCheckoutStep(); } };
  $('#coNext').onclick = () => {
    const err = coStepError(coStep);
    if (err) return toast(err);
    coStep = Math.min(CO_STEPS.length - 1, coStep + 1);
    renderCheckoutStep();
  };

  function renderSummary() {
    const p = productsTotal(), f = deliveryFee();
    $('#sumProducts').textContent = money(p);
    $('#sumDelivery').textContent = CO.delivery === 'recoger' ? 'Gratis (recoges)' : (f == null ? (CO.latlng ? 'Fuera de zona' : 'Ubícate en el mapa') : money(f));
    $('#sumTotal').textContent = money(p + (f || 0));
    $('#floatTotal').textContent = money(p + (f || 0));
    const meta = [];
    if (CO.delivery === 'domicilio' && CO.zone) meta.push(`🛵 ${CO.zone.name} · ${CO.km.toFixed(1)} km`);
    if (CO.delivery === 'recoger') meta.push('🏠 Recoges en el punto');
    const w = whenText(); if (w) meta.push('🗓️ ' + w);
    if (CO.payment) meta.push('💳 ' + CO.payment);
    $('#sumMeta').innerHTML = meta.map(m => `<span>${m}</span>`).join('');
  }

  function validate() {
    const errs = [];
    for (let s = 0; s < CO_STEPS.length; s++) {
      const e = coStepError(s);
      if (e) errs.push(e);
    }
    $('#formErrors').innerHTML = errs.length ? `<b>Antes de enviar:</b><ul>${errs.map(e => `<li>${e}</li>`).join('')}</ul>` : '';
    if (errs.length) {
      for (let s = 0; s < CO_STEPS.length; s++) {
        if (coStepError(s)) { coStep = s; renderCheckoutStep(); break; }
      }
    }
    return !errs.length;
  }

  const trackPageUrl = tok => new URL('track.html?t=' + encodeURIComponent(tok), location.href).href;

  function parseSlotWindow(scheduledDate, wText) {
    if (!scheduledDate || !wText) return null;
    const m = String(wText).match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!m) return null;
    let h = +m[1];
    const min = +m[2];
    const ap = m[3].toUpperCase();
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    const p2 = n => String(n).padStart(2, '0');
    const ymd = String(scheduledDate).slice(0, 10).replace(/-/g, '');
    return { ymd, startLocal: `${ymd}T${p2(h)}${p2(min)}00`, endLocal: `${ymd}T${p2(h + 1)}${p2(min)}00` };
  }

  function googleCalendarUrl({ code, scheduledDate, whenText: wText, trackUrl }) {
    const slot = parseSlotWindow(scheduledDate, wText);
    if (!slot) return null;
    const title = `Entrega Deditos Cali #${code || ''}`;
    const details = `Pedido #${code || ''} en Deditos Cali (${wText}).${trackUrl ? `\nSigue tu pedido y rastreo en vivo aquí:\n${trackUrl}` : ''}`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${slot.startLocal}/${slot.endLocal}&ctz=America/Bogota&details=${encodeURIComponent(details)}`;
  }

  function downloadOrderIcs({ code, scheduledDate, whenText: wText, trackUrl }) {
    const slot = parseSlotWindow(scheduledDate, wText);
    if (!slot) return false;
    const title = `Entrega Deditos Cali #${code || ''}`;
    const desc = `Pedido #${code || ''} (${wText})${trackUrl ? ' · Rastreo: ' + trackUrl : ''}`;
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Deditos Cali//ES',
      'BEGIN:VEVENT',
      `UID:deditos-${code || 'order'}-${slot.ymd}@deditoscali`,
      `DTSTART;TZID=America/Bogota:${slot.startLocal}`,
      `DTEND;TZID=America/Bogota:${slot.endLocal}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${desc}`,
      trackUrl ? `URL:${trackUrl}` : '',
      'END:VEVENT', 'END:VCALENDAR'
    ].filter(Boolean).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = `deditos-pedido-${code || 'agenda'}.ics`;
    a.click();
    return true;
  }

  function buildMessageFromData(data, orderCode) {
    const id = orderCode || ('DC-' + Date.now().toString().slice(-5));
    const L = [];
    L.push(`*🥢 NUEVO PEDIDO · ${C.business.name}*`);
    L.push(`Pedido #${id}`, '');

    // 1. ENTREGA
    L.push('*1. ENTREGA*');
    L.push(`🗓️ *Para:* ${data.when_text}`);
    if (data.delivery !== 'recoger') {
      L.push(`📍 ${data.address}${data.barrio ? ', ' + data.barrio : ''}`);
      if (data.address_ref) L.push(`🏢 ${data.address_ref}`);
      if (data.lat != null && data.lng != null) L.push(`🗺️ https://maps.google.com/?q=${Number(data.lat).toFixed(6)},${Number(data.lng).toFixed(6)}`);
    } else {
      L.push('🏠 Recoge en el punto');
    }
    L.push(`🙋 ${data.customer_name} · ${data.customer_phone}`, '');

    // 2. PRODUCTO
    L.push('*2. PRODUCTO*');
    (data.items || []).forEach(i => {
      L.push(`• ${i.count} × ${i.title} — ${money(i.unit * i.count)}`);
      if (i.detail) L.push(`   Sabores: ${i.detail}`);
    });
    if (data.notes) L.push(`📝 Notas: ${data.notes}`);
    L.push('');

    // 3. TOTAL
    L.push('*3. TOTAL*');
    L.push(`Subtotal: ${money(data.products_total)}`);
    if (data.zone_name && data.distance_km != null) L.push(`Domicilio (${data.zone_name} · ${Number(data.distance_km).toFixed(1)} km): ${money(data.delivery_fee)}`);
    L.push(`*TOTAL: ${money(data.total)}*`);
    L.push(`💳 *Pago:* ${data.payment_method}`);
    return L.join('\n');
  }

  function buildMessage(orderCode) {
    const p = productsTotal(), f = deliveryFee() || 0;
    return buildMessageFromData({
      when_text: whenText(),
      delivery: CO.delivery,
      address: $('#address').value.trim(),
      barrio: $('#barrio').value.trim(),
      address_ref: $('#addressRef').value.trim(),
      lat: CO.latlng ? CO.latlng.lat : null,
      lng: CO.latlng ? CO.latlng.lng : null,
      customer_name: $('#custName').value.trim(),
      customer_phone: $('#custPhone').value.trim(),
      items: cart,
      notes: $('#notes').value.trim(),
      products_total: p,
      delivery_fee: f,
      total: p + f,
      zone_name: CO.zone ? CO.zone.name : null,
      distance_km: CO.km,
      payment_method: CO.payment
    }, orderCode);
  }

  async function submitOrderPayload(payload, fallbackCode) {
    const sb = C.supabase;
    if (!sb || !sb.url || !sb.anonKey) return { ok: true, code: fallbackCode, trackToken: null };
    const baseUrl = sb.url.replace(/\/$/, '');
    const headers = { 'Content-Type': 'application/json', 'apikey': sb.anonKey, 'Authorization': `Bearer ${sb.anonKey}` };
    const saveTrackMeta = (code, trackToken) => {
      if (!trackToken) return;
      const waMsg = buildMessageFromData({ ...payload, delivery: payload.address === 'Recoge en punto' ? 'recoger' : 'domicilio' }, code);
      localStorage.setItem(LS_TRACK, JSON.stringify({
        code: String(code),
        trackToken: String(trackToken),
        whenType: payload.when_type,
        whenText: payload.when_text,
        scheduledDate: payload.scheduled_date,
        total: payload.total,
        paymentMethod: payload.payment_method,
        waMsg,
        lastStatus: 'nuevo',
        dismissed: false,
        createdAt: Date.now()
      }));
      renderRepeatHero();
      renderActiveOrderBar();
    };
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4500);
      // 1) RPC completa (genera #001 + track_token para agenda y rastreo en vivo)
      const rFull = await fetch(`${baseUrl}/rest/v1/rpc/place_order_full`, {
        method: 'POST', headers, body: JSON.stringify({ p: payload }), signal: ctrl.signal, keepalive: true
      });
      clearTimeout(t);
      if (rFull.ok) {
        const resJson = await rFull.json();
        if (resJson && resJson.order_code) {
          saveTrackMeta(resJson.order_code, resJson.track_token);
          return { ok: true, code: String(resJson.order_code), trackToken: resJson.track_token || null };
        }
      } else {
        const err = await rFull.json().catch(() => ({}));
        if (err && err.message && /pedido|segundos|minutos|inválid|bloque|horario|deditos/i.test(err.message)) {
          if (/bloque|horario/i.test(err.message)) fetchSlotUsage();
          return { ok: false, error: err.message };
        }
      }

      // 2) Respaldo RPC place_order clásica
      const r = await fetch(`${baseUrl}/rest/v1/rpc/place_order`, {
        method: 'POST', headers, body: JSON.stringify({ p: payload }), keepalive: true
      });
      if (r.ok) {
        const code = await r.json();
        if (code) return { ok: true, code: String(code), trackToken: null };
      } else {
        const err = await r.json().catch(() => ({}));
        if (err && err.message && /pedido|segundos|minutos|inválid|bloque|horario|deditos/i.test(err.message)) {
          if (/bloque|horario/i.test(err.message)) fetchSlotUsage();
          return { ok: false, error: err.message };
        }
      }

      // 3) Respaldo directo si ninguna RPC existe aún
      await fetch(`${baseUrl}/rest/v1/orders`, {
        method: 'POST', headers: { ...headers, 'Prefer': 'return=minimal' }, body: JSON.stringify(payload), keepalive: true
      });
    } catch (e) { /* No bloquea el registro local / WhatsApp */ }
    return { ok: true, code: fallbackCode, trackToken: null };
  }

  async function saveOrderToSupabase(fallbackCode) {
    const p = productsTotal(), f = deliveryFee() || 0;
    const payload = {
      order_code: fallbackCode,
      status: 'nuevo',
      customer_name: $('#custName').value.trim(),
      customer_phone: $('#custPhone').value.trim(),
      address: CO.delivery === 'domicilio' ? $('#address').value.trim() : 'Recoge en punto',
      barrio: $('#barrio').value.trim() || null,
      address_ref: $('#addressRef').value.trim() || null,
      lat: CO.latlng ? CO.latlng.lat : null,
      lng: CO.latlng ? CO.latlng.lng : null,
      zone_name: CO.zone ? CO.zone.name : null,
      distance_km: CO.km != null ? +CO.km.toFixed(2) : null,
      delivery_fee: f,
      products_total: p,
      total: p + f,
      when_type: CO.when,
      when_text: whenText() || 'Entrega inmediata (espera confirmación por WhatsApp)',
      scheduled_date: CO.when === 'programado' && CO.date
        ? isoDate(CO.date)
        : isoDate(new Date()),
      payment_method: CO.payment,
      notes: $('#notes').value.trim() || null,
      items: cart.map(i => ({ type: i.type, mode: i.mode || null, size: i.size || null, boxQty: i.boxQty || null, flavors: i.flavors || [], title: i.title, detail: i.detail || null, count: i.count, unit: i.unit, total: i.unit * i.count }))
    };
    return submitOrderPayload(payload, fallbackCode);
  }

  let sendCooldownUntil = 0;
  let lastWaUrl = '';
  $('#sendWhatsApp').onclick = async () => {
    if ($('#websiteTrap') && $('#websiteTrap').value.trim()) return; // trampa anti-bots
    if (Date.now() < sendCooldownUntil) return toast('Espera unos segundos antes de enviar otro pedido.');
    if (!validate()) { $('#formErrors').scrollIntoView({ block: 'center' }); return; }

    const btn = $('#sendWhatsApp');
    btn.disabled = true;
    const fallbackCode = 'DC-' + Date.now().toString().slice(-5);
    localStorage.setItem(LS_CUST, JSON.stringify({ name: $('#custName').value, phone: $('#custPhone').value, address: $('#address').value, barrio: $('#barrio').value, ref: $('#addressRef').value, latlng: CO.latlng }));
    localStorage.setItem(LS_LAST, JSON.stringify(cart));
    renderRepeatHero();

    const res = await saveOrderToSupabase(fallbackCode);
    if (!res.ok) {
      btn.disabled = false;
      toast('⚠️ ' + res.error);
      return;
    }

    sendCooldownUntil = Date.now() + 10000;
    setTimeout(() => { if (coStep === CO_STEPS.length - 1) btn.disabled = false; }, 10000);

    lastWaUrl = `https://wa.me/${C.business.whatsappNumber}?text=${encodeURIComponent(buildMessage(res.code))}`;
    confetti();
    $('#sentTitle').textContent = `¡Pedido #${res.code} agendado!`;
    const sentPayBox = $('#sentPayBox');
    if (sentPayBox) {
      const det = CO.payment && C.business.paymentDetails && C.business.paymentDetails[CO.payment];
      if (det && det.value) {
        sentPayBox.classList.remove('hidden');
        sentPayBox.innerHTML = `<div class="sent-pay-pill"><div><small>${det.label}</small><b>${det.value}</b></div><button type="button" class="copy-btn" id="sentCopyPay">Copiar</button></div>`;
        $('#sentCopyPay').onclick = async () => {
          try { await navigator.clipboard.writeText(det.value); toast(`Copiado: ${det.value}`); }
          catch (e) { toast(`Dato: ${det.value}`); }
        };
      } else {
        sentPayBox.classList.add('hidden');
      }
    }
    const trLink = $('#sentTrackLink');
    if (trLink) {
      if (res.trackToken) {
        trLink.href = trackPageUrl(res.trackToken);
        trLink.classList.remove('hidden');
      } else {
        trLink.classList.add('hidden');
      }
    }
    // Limpia el carrito una vez registrado el pedido para evitar duplicados
    cart = [];
    saveCart();
    coStep = 0;
    $('#sentModal').classList.remove('hidden');
  };

  $('#clearAfterSendBtn').onclick = () => {
    $('#sentModal').classList.add('hidden');
    showView('inicio');
  };
  $('#reopenWaBtn').onclick = () => {
    if (lastWaUrl) window.open(lastWaUrl, '_blank');
  };
  $('#sentModal').onclick = e => {
    if (e.target === $('#sentModal')) { $('#sentModal').classList.add('hidden'); showView('inicio'); }
  };

  /* =========================================================
     Utilidades UI
     ========================================================= */
  function segInit(sel, cb) {
    $$(sel + ' button').forEach(b => b.onclick = () => {
      $$(sel + ' button').forEach(x => x.classList.toggle('active', x === b));
      cb(b.dataset.v);
    });
  }
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function confetti() {
    const cv = $('#confetti'), ctx = cv.getContext('2d');
    cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['#F37A1F', '#F5B841', '#fde68a', '#7A3E12', '#22c55e', '#fff'];
    const ps = Array.from({ length: 120 }, () => ({ x: innerWidth / 2, y: innerHeight * .4, vx: (Math.random() - .5) * 16, vy: Math.random() * -14 - 4, r: Math.random() * 6 + 3, c: cols[Math.random() * cols.length | 0], a: Math.random() * 6, w: Math.random() > .5 }));
    let f = 0;
    (function loop() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .45; p.vx *= .99; p.a += .2; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; p.w ? ctx.fillRect(-p.r, -p.r / 3, p.r * 2.4, p.r / 1.3) : (ctx.beginPath(), ctx.arc(0, 0, p.r / 1.5, 0, 7), ctx.fill()); ctx.restore(); });
      if (++f < 110) requestAnimationFrame(loop); else ctx.clearRect(0, 0, cv.width, cv.height);
    })();
  }

  // Navegación por ventanas independientes
  const VIEWS = ['inicio', 'tamanos', 'armar', 'tips', 'pedido'];
  let currentView = 'inicio';
  const navLinks = $$('#layerNav a, #layerBar a');

  function showView(id, pushHash = true) {
    if (!VIEWS.includes(id)) id = 'inicio';
    currentView = id;
    $$('.view').forEach(v => v.classList.toggle('active', v.dataset.view === id));
    navLinks.forEach(a => a.classList.toggle('active', a.dataset.sec === id));
    if (pushHash) history.replaceState(null, '', '#' + id);
    window.scrollTo({ top: 0, behavior: 'instant' });
    updateMbar();
    updateFloat();
    if (id === 'pedido') { fetchStockSilent(); fetchSlotUsage(); renderCheckoutStep(); }
  }

  $$('#layerNav a, #layerBar a, [data-go], .brand, #floatBar').forEach(el => {
    el.addEventListener('click', e => {
      const target = el.dataset.go || el.dataset.sec || (el.getAttribute('href') || '').replace('#', '');
      if (VIEWS.includes(target)) { e.preventDefault(); showView(target); }
    });
  });
  window.addEventListener('hashchange', () => {
    const h = location.hash.replace('#', '');
    if (VIEWS.includes(h)) showView(h, false);
  });

  // Barras flotantes en móvil (mbar dentro de ventana 'armar', floatBar fuera de 'armar' y 'pedido')
  function updateMbar() {
    const show = currentView === 'armar' && window.innerWidth <= 960;
    $('#mbar').classList.toggle('hidden', !show);
    if (!show) return;
    $('#mbarTotal').textContent = money(builderTotal());
    const isLast = B.step === STEPS.length - 1;
    $('#mbarBtn').textContent = isLast ? 'Agregar al pedido 🛒' : 'Siguiente →';
    $('#mbarBtn').disabled = isLast ? !(stepValid(2) && stepValid(3)) : false;
  }
  function updateFloat() {
    const show = cart.length > 0 && currentView !== 'pedido' && currentView !== 'armar' && window.innerWidth <= 960;
    $('#floatBar').classList.toggle('hidden', !show);
  }
  window.addEventListener('resize', () => { updateMbar(); updateFloat(); });

  // Cliente frecuente: recuperar datos
  function restoreCustomer() {
    const c = JSON.parse(localStorage.getItem(LS_CUST) || 'null');
    if (!c) return;
    $('#custName').value = c.name || ''; $('#custPhone').value = c.phone || '';
    $('#address').value = c.address || ''; $('#barrio').value = c.barrio || ''; $('#addressRef').value = c.ref || '';
    if (c.address) CO.addrTouched = true;
    if (c.barrio) $('#barrio').dataset.touched = 1;
    if (c.latlng && map) setHome(c.latlng, false);
  }

  $('#igLink').href = `https://instagram.com/${C.business.instagram}`;
  $('#igLink').textContent = '@' + C.business.instagram;

  /* ---------------- Init ---------------- */
  renderSizes();
  renderCalc();
  renderBuilder();
  renderTips('freir');
  initMap();
  renderDelivery();
  renderAsapNote();
  function repeatLastOrder() {
    const last = JSON.parse(localStorage.getItem(LS_LAST) || 'null');
    if (!last || !last.length) return;
    const hasPaused = last.some(i => Array.isArray(i.flavors) && i.flavors.some(fid => disabledFlavors.has(fid)));
    if (hasPaused) {
      toast('⚠️ Uno de los sabores de tu último pedido está agotado hoy. Arma una caja nueva.');
      showView('armar');
      return;
    }
    cart = last.map(i => ({ ...i, key: i.key + '_' + Date.now().toString().slice(-3) }));
    saveCart();
    coStep = 0;
    showView('pedido');
    toast('🔄 ¡Último pedido cargado!');
  }

  function renderRepeatHero() {
    const last = JSON.parse(localStorage.getItem(LS_LAST) || 'null');
    const lastTrack = JSON.parse(localStorage.getItem(LS_TRACK) || 'null');
    const hasRecentTrack = lastTrack && lastTrack.trackToken && (Date.now() - (lastTrack.createdAt || 0) < 36 * 3600e3);
    const box = $('#repeatHeroBox');
    if (!box) return;
    if ((!last || !last.length) && !hasRecentTrack) { box.classList.add('hidden'); return; }
    const summary = (last && last.length) ? last.map(i => `${i.count}× ${i.title}`).slice(0, 2).join(' + ') : `Pedido #${lastTrack.code}`;
    box.classList.remove('hidden');
    box.innerHTML = `<div><small>${hasRecentTrack ? `Último pedido #${lastTrack.code}` : 'Tu último pedido'}</small><b>${summary}</b></div>
      <div style="display:flex;gap:.4rem;flex-wrap:wrap">
        ${hasRecentTrack ? `<a class="btn btn-ghost" href="${trackPageUrl(lastTrack.trackToken)}" target="_blank" style="padding:.5rem .85rem;font-size:.82rem">📍 Seguir</a>` : ''}
        ${last && last.length ? '<button type="button" class="btn btn-primary" id="repeatHeroBtn" style="padding:.5rem .95rem;font-size:.82rem">🔄 Repetir</button>' : ''}
      </div>`;
    if ($('#repeatHeroBtn')) $('#repeatHeroBtn').onclick = repeatLastOrder;
  }

  let activeBarTimer = null;
  function renderActiveOrderBar() {
    const bar = $('#activeOrderBar');
    if (!bar) return;
    const t = JSON.parse(localStorage.getItem(LS_TRACK) || 'null');
    if (!t || !t.trackToken || t.dismissed || (Date.now() - (t.createdAt || 0) > 36 * 3600e3)) {
      bar.classList.add('hidden');
      if (activeBarTimer) { clearInterval(activeBarTimer); activeBarTimer = null; }
      return;
    }
    const statusMap = {
      nuevo: '⏳ Recibido',
      aceptado: '✅ Agendado',
      preparando: '🔥 Preparando',
      por_despachar: '📦 Listo para salir',
      camino: '🛵 ¡En camino!',
      entregado: '✅ Entregado',
      cancelado: '✖ Cancelado'
    };
    const stLbl = statusMap[t.lastStatus || 'nuevo'] || '⏳ En proceso';
    const trUrl = trackPageUrl(t.trackToken);
    const receiptTxt = t.waMsg
      ? `Hola, envío mi comprobante de pago del pedido #${t.code} (${money(t.total || 0)} por ${t.paymentMethod || ''}):\n\n${t.waMsg}`
      : `Hola, envío el comprobante de pago de mi pedido #${t.code} en Deditos Cali.`;
    const waUrl = `https://wa.me/${C.business.whatsappNumber}?text=${encodeURIComponent(receiptTxt)}`;
    const gcal = (t.whenType === 'programado' && t.scheduledDate && t.lastStatus !== 'entregado' && t.lastStatus !== 'cancelado')
      ? googleCalendarUrl({ code: t.code, scheduledDate: t.scheduledDate, whenText: t.whenText, trackUrl: trUrl })
      : null;

    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div><b>Pedido #${t.code} · ${stLbl}</b>${t.whenText ? ` <small style="color:var(--muted)">· ${t.whenText}</small>` : ''}</div>
      <div class="aob-btns">
        <a class="aob-btn go" href="${trUrl}" target="_blank">📍 Ver rastreo</a>
        ${t.lastStatus !== 'entregado' && t.lastStatus !== 'cancelado' ? `<a class="aob-btn wa" href="${waUrl}" target="_blank">💬 Enviar comprobante</a>` : ''}
        ${gcal ? `<a class="aob-btn" href="${gcal}" target="_blank">📅 Agenda</a>` : ''}
        <button type="button" class="aob-x" id="dismissActiveBar" title="Ocultar">✕</button>
      </div>`;
    $('#dismissActiveBar').onclick = () => {
      const cur = JSON.parse(localStorage.getItem(LS_TRACK) || 'null');
      if (cur) { cur.dismissed = true; localStorage.setItem(LS_TRACK, JSON.stringify(cur)); }
      bar.classList.add('hidden');
    };
  }

  async function refreshActiveOrderStatus() {
    const sb = C.supabase;
    const t = JSON.parse(localStorage.getItem(LS_TRACK) || 'null');
    if (!sb || !sb.url || !sb.anonKey || !t || !t.trackToken || t.dismissed) return;
    if (t.lastStatus === 'entregado' || t.lastStatus === 'cancelado') return;
    try {
      const r = await fetch(`${sb.url.replace(/\/$/, '')}/rest/v1/rpc/get_public_tracking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': sb.anonKey, 'Authorization': `Bearer ${sb.anonKey}` },
        body: JSON.stringify({ p_track_token: t.trackToken })
      });
      if (!r.ok) return;
      const d = await r.json();
      if (d && d.ok && d.status) {
        t.lastStatus = d.status;
        localStorage.setItem(LS_TRACK, JSON.stringify(t));
        renderActiveOrderBar();
      }
    } catch (e) {}
  }

  function renderHeroDynamic() {
    // 1. Precios "desde" calculados dinámicamente desde config + overrides
    const minF = Math.min(...Object.values(C.boxes.fritos || {}).flat().map(b => b.price));
    const minC = Math.min(...Object.values(C.boxes.congelados || {}).flat().map(b => b.price));
    if ($('#heroMinFritos') && isFinite(minF)) $('#heroMinFritos').innerHTML = `🔥 Fritos desde <b>${money(minF)}</b>`;
    if ($('#heroMinCong') && isFinite(minC)) $('#heroMinCong').innerHTML = `❄️ Congelados desde <b>${money(minC)}</b>`;

    // 2. Estado de horario en vivo + próximo bloque sugerido
    const stEl = $('#storeStatusBadge');
    if (stEl) {
      const o = C.business.supportOpenHour ?? 8, c = C.business.supportCloseHour ?? 17;
      if (isSupportOpen()) {
        stEl.className = 'status-pill open';
        stEl.innerHTML = `<i></i> Atención activa (${fmtHour(o)} – ${fmtHour(c)})`;
      } else {
        const nextMs = earliestWorkingTime(Date.now(), requiredLeadHours(15));
        const nd = new Date(nextMs);
        const dayLbl = dateKey(nd) === dateKey(new Date()) ? 'hoy' : (dateKey(nd) === dateKey(new Date(Date.now() + 864e5)) ? 'mañana' : DAYS[nd.getDay()]);
        let nextH = Math.max(C.business.openHour ?? 6, nd.getHours() + (nd.getMinutes() > 0 ? 1 : 0));
        while ((C.business.blockedHours || []).includes(nextH)) nextH++;
        stEl.className = 'status-pill closed';
        stEl.textContent = `🌙 Fuera de horario · Programa desde ${dayLbl} ${fmtHour(nextH)}`;
      }
    }

    // 3. Sello de confianza (reversible vía config.js -> business.showTrustStrip)
    if ($('#trustStrip')) {
      $('#trustStrip').classList.toggle('hidden', C.business.showTrustStrip === false);
    }

    // 4. Tarjetas de "Los más pedidos" (agregar en 1 toque)
    const qpGrid = $('#quickPicksGrid');
    if (!qpGrid) return;
    const PICKS = [
      { id: 'qp1', tag: 'Favorito', mode: 'fritos', size: 'tradicional', qty: 10, flavors: ['queso'], img: 'assets/frito-tradicional.jpg', name: 'Caja x10 Fritos · Queso', desc: 'Tradicional 8×2 cm, listos y crujientes.' },
      { id: 'qp2', tag: 'Para casa', mode: 'congelados', size: 'tradicional', qty: 25, flavors: ['queso'], img: 'assets/congelado-tradicional.jpg', name: 'Caja x25 Congelados · Queso', desc: 'Tradicional para freír cuando quieras.' },
      { id: 'qp3', tag: 'Combinada', mode: 'fritos', size: 'tradicional', qty: 20, flavors: ['queso', 'bocadillo'], img: 'assets/sabor-queso.jpg', name: 'Caja x20 Queso + Bocadillo', desc: 'Mitad queso, mitad queso bocadillo.' },
      { id: 'qp4', tag: 'Para compartir', mode: 'fritos', size: 'mini', qty: 30, flavors: ['queso'], img: 'assets/frito-mini.jpg', name: 'Caja x30 Mini Fritos · Queso', desc: 'Mini 5×2 cm, ideales para picar.' }
    ];
    const activePicks = PICKS.map(p => {
      if (p.flavors.some(fid => disabledFlavors.has(fid))) return null;
      const bx = (C.boxes[p.mode] && C.boxes[p.mode][p.size] || []).find(b => b.qty === p.qty);
      if (!bx) return null;
      const comboExtra = p.flavors.length > 1 ? (C.combineFees[p.flavors.length] || 0) : 0;
      return { ...p, unit: bx.price + comboExtra, comboExtra };
    }).filter(Boolean);

    $('#quickPicks').classList.toggle('hidden', !activePicks.length);
    qpGrid.innerHTML = activePicks.map(p => `
      <article class="qp-card">
        <div class="qp-img">
          <img src="${p.img}" alt="${p.name}" loading="lazy" />
          <span class="qp-tag">${p.tag}</span>
        </div>
        <div class="qp-body">
          <h3>${p.name}</h3>
          <p>${p.desc}</p>
          <div class="qp-foot">
            <b>${money(p.unit)}</b>
            <button type="button" class="qp-add" data-qp="${p.id}">+ Agregar</button>
          </div>
        </div>
      </article>`).join('');

    $$('.qp-add', qpGrid).forEach(b => b.onclick = () => {
      const p = activePicks.find(x => x.id === b.dataset.qp);
      if (!p) return;
      const sz = byId(C.sizes, p.size), md = byId(C.modes, p.mode);
      const fNames = p.flavors.map(fid => byId(C.classicFlavors, fid)?.name).filter(Boolean).join(', ');
      cart.push({
        key: 'qp_' + Date.now(), type: 'box', mode: p.mode, size: p.size,
        boxQty: p.qty, flavors: [...p.flavors],
        title: `Caja x${p.qty} ${sz.name} · ${md.name}`,
        detail: `${fNames}${p.comboExtra ? ` (combinación ${p.flavors.length} sabores +${money(p.comboExtra)})` : ''}`,
        unit: p.unit, count: 1
      });
      saveCart();
      confetti();
      $('#cartBtn').classList.remove('bump'); void $('#cartBtn').offsetWidth; $('#cartBtn').classList.add('bump');
      $('#addedSummary').textContent = `${p.name} — ${money(p.unit)}`;
      $('#addedModal').classList.remove('hidden');
    });
  }

  renderCart();
  restoreCustomer();
  renderHeroDynamic();
  renderRepeatHero();
  renderActiveOrderBar();
  refreshActiveOrderStatus();
  if (!activeBarTimer) activeBarTimer = setInterval(() => { if (document.visibilityState === 'visible') refreshActiveOrderStatus(); }, 20000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshActiveOrderStatus(); });
  fetchMenuOverrides();
  fetchStockSilent();
  const initialHash = location.hash.replace('#', '');
  showView(VIEWS.includes(initialHash) ? initialHash : 'inicio', false);

  // API compartida con bot.js (misma lógica de precios, stock, horarios y agenda)
  window.DEDITOS_APP = {
    money, byId, geoKey, barrios: BARRIOS, storeLocation: store, zones,
    LS_CUST, LS_LAST, LS_TRACK,
    getCart: () => cart.map(x => ({ ...x })),
    setCart: next => { cart = next; saveCart(); },
    clearCart: () => { cart = []; saveCart(); },
    productsTotal, itemsDeditos, haversine,
    disabledFlavors: () => disabledFlavors,
    fetchStockSilent, hasStockForAsap,
    fetchSlotUsage, requiredLeadHours, slotsFor, availableDates, isSupportOpen,
    fmtHour, isoDate, DAYS, MONTHS,
    trackPageUrl, googleCalendarUrl, downloadOrderIcs,
    buildMessageFromData, submitOrderPayload,
    renderRepeatHero, showView, toast, confetti,
    calcZone: ll => {
      const km = haversine(store, ll);
      const zone = zones.find(z => km <= z.maxKm) || null;
      return { km, zone };
    }
  };
})();
