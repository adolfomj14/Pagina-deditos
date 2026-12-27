/* =========================================================
   Deditos Cali — Bot Asistente en Página
   Conversa, arma cajas, agenda bloques, calcula domicilio,
   registra en Supabase y entrega enlaces de agenda y rastreo.
   ========================================================= */
(() => {
  const C = window.DEDITOS_CONFIG;
  const A = window.DEDITOS_APP;
  if (!C || !A) return;

  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const fab = $('#botFab');
  const drawer = $('#botDrawer');
  const msgsEl = $('#botMsgs');
  const optsEl = $('#botQuick');
  const formEl = $('#botInputForm');
  const inputEl = $('#botInput');
  if (!fab || !drawer || !msgsEl || !optsEl) return;

  let state = null;
  let botMap = null;
  let botMarker = null;

  function freshState() {
    return {
      step: 'welcome',
      draft: { mode: 'fritos', size: 'tradicional', line: 'clasicos', combo: 1, flavors: [], boxQty: null, count: 1 },
      items: [],
      usingStoreCart: false,
      delivery: 'domicilio',
      latlng: null, km: null, zone: null,
      barrio: '', address: '', addressRef: '',
      when: null, date: null, time: null,
      name: '', phone: '', notes: '',
      payment: null,
      submitting: false,
      lastOrder: null
    };
  }

  function addMsg(who, html) {
    const div = document.createElement('div');
    div.className = `bot-msg ${who}`;
    div.innerHTML = `<div class="bot-bubble">${html}</div>`;
    msgsEl.appendChild(div);
    msgsEl.scrollTop = msgsEl.scrollHeight;
    return div;
  }
  const botSay = html => addMsg('bot', html);
  const userSay = txt => addMsg('user', esc(txt));

  function setOptions(buttons = [], placeholder = 'Escribe aquí…', allowText = true) {
    optsEl.innerHTML = '';
    buttons.forEach(b => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bot-chip ${b.primary ? 'primary' : ''} ${b.active ? 'active' : ''}`;
      btn.innerHTML = b.label;
      if (b.disabled) btn.disabled = true;
      btn.onclick = () => b.onClick && b.onClick(btn);
      optsEl.appendChild(btn);
    });
    inputEl.placeholder = placeholder;
    inputEl.disabled = !allowText;
    formEl.classList.toggle('hidden', !allowText);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  function deliveryFee() {
    return state.zone ? state.zone.price : 0;
  }
  function itemsTotal() {
    return state.items.reduce((s, i) => s + i.unit * i.count, 0);
  }
  function totalDeditos() {
    return A.itemsDeditos(state.items);
  }
  function whenText() {
    if (state.when === 'asap') return 'Entrega inmediata (espera confirmación por WhatsApp)';
    if (state.when === 'programado' && state.date && state.time) {
      const d = state.date;
      const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
      return `${dayNames[d.getDay()]} ${d.getDate()} de ${A.MONTHS[d.getMonth()]} · ${state.time}`;
    }
    return '';
  }

  function openWelcome() {
    state = freshState();
    msgsEl.innerHTML = '';
    const lastTrack = JSON.parse(localStorage.getItem(A.LS_TRACK) || 'null');
    const hasTrack = lastTrack && lastTrack.trackToken && (Date.now() - (lastTrack.createdAt || 0) < 36 * 3600e3);
    const storeCart = A.getCart();
    const lastOrder = JSON.parse(localStorage.getItem(A.LS_LAST) || 'null');

    botSay(`¡Hola! Soy el asistente de <b>${esc(C.business.name)}</b> 🥢<br>Puedo ayudarte a armar tu caja, agendar fecha y hora, calcular el domicilio y darte al instante tu <b>enlace de agenda y rastreo en vivo</b>.`);

    const opts = [];
    if (storeCart.length) {
      opts.push({
        label: `🛒 Continuar con mi carrito (${A.money(A.productsTotal())})`,
        primary: true,
        onClick: () => {
          userSay('Usar mi carrito actual');
          state.items = storeCart;
          state.usingStoreCart = true;
          goStep('cartReview');
        }
      });
    }
    opts.push({
      label: '🥢 Armar pedido nuevo',
      primary: !storeCart.length,
      onClick: () => {
        userSay('Armar pedido nuevo');
        goStep('mode');
      }
    });
    if (lastOrder && lastOrder.length) {
      opts.push({
        label: '🔄 Repetir último pedido',
        onClick: () => {
          const paused = lastOrder.some(i => Array.isArray(i.flavors) && i.flavors.some(fid => A.disabledFlavors().has(fid)));
          userSay('Repetir último pedido');
          if (paused) {
            botSay('Uno de los sabores de tu último pedido está pausado hoy. Armemos una caja nueva 😋');
            goStep('mode');
            return;
          }
          state.items = lastOrder.map(i => ({ ...i, key: i.key + '_b' + Date.now().toString().slice(-3) }));
          goStep('cartReview');
        }
      });
    }
    if (hasTrack) {
      const trUrl = A.trackPageUrl(lastTrack.trackToken);
      const receiptTxt = lastTrack.waMsg
        ? `Hola, envío mi comprobante de pago del pedido #${lastTrack.code}:\n\n${lastTrack.waMsg}`
        : `Hola, envío el comprobante de pago de mi pedido #${lastTrack.code} en Deditos Cali.`;
      const waReceiptUrl = `https://wa.me/${C.business.whatsappNumber}?text=${encodeURIComponent(receiptTxt)}`;
      const gcal = (lastTrack.whenType === 'programado' && lastTrack.scheduledDate)
        ? A.googleCalendarUrl({ code: lastTrack.code, scheduledDate: lastTrack.scheduledDate, whenText: lastTrack.whenText, trackUrl: trUrl })
        : null;
      botSay(`Tienes un pedido reciente <b>#${esc(lastTrack.code)}</b>${lastTrack.whenText ? ` (${esc(lastTrack.whenText)})` : ''}:<div class="bot-links">
        <a class="bot-link-btn primary" href="${trUrl}" target="_blank">📍 Ver estado y rastreo en vivo</a>
        <a class="bot-link-btn" href="${waReceiptUrl}" target="_blank">💬 Enviar comprobante por WhatsApp</a>
        ${gcal ? `<a class="bot-link-btn" href="${gcal}" target="_blank">📅 Guardar en Google Calendar</a>` : ''}
      </div>`);
    }
    setOptions(opts, 'Escribe "nuevo", "carrito" o "rastreo"…', true);
  }

  function goStep(step) {
    state.step = step;

    if (step === 'mode') {
      botSay('¿Cómo prefieres tus deditos?');
      setOptions(C.modes.map(m => {
        const minP = Math.min(...Object.values(C.boxes[m.id]).flat().map(b => b.price));
        return {
          label: `${m.emoji} ${m.name} (desde ${A.money(minP)})`,
          onClick: () => {
            userSay(m.name);
            state.draft = { mode: m.id, size: 'tradicional', line: 'clasicos', combo: 1, flavors: [], boxQty: null, count: 1 };
            goStep('size');
          }
        };
      }), 'Elige Fritos o Congelados…', true);
      return;
    }

    if (step === 'size') {
      botSay('¿Qué tamaño quieres? 📏');
      setOptions(C.sizes.map(z => {
        const minP = Math.min(...C.boxes[state.draft.mode][z.id].map(b => b.price));
        return {
          label: `${z.name} (${z.lengthCm}×${z.widthCm} cm · desde ${A.money(minP)})`,
          onClick: () => {
            userSay(z.name);
            state.draft.size = z.id;
            if (z.id === 'mini') {
              state.draft.line = 'clasicos';
              goStep('combo');
            } else {
              goStep('line');
            }
          }
        };
      }), 'Escribe Tradicional o Mini…', true);
      return;
    }

    if (step === 'line') {
      const dis = A.disabledFlavors();
      const hasPrem = (C.premiumFlavors || []).some(p => !dis.has(p.id));
      if (!hasPrem) { state.draft.line = 'clasicos'; return goStep('combo'); }
      botSay('¿Línea <b>Clásica</b> (queso, jamón, bocadillo, tocineta) o <b>Premium</b> ⭐ (Chocoqueso / Chocolate)?');
      setOptions([
        { label: '🧀 Clásicos', primary: true, onClick: () => { userSay('Clásicos'); state.draft.line = 'clasicos'; goStep('combo'); } },
        { label: '⭐ Premium', onClick: () => { userSay('Premium'); state.draft.line = 'premium'; state.draft.combo = 1; state.draft.flavors = []; goStep('flavors'); } }
      ], 'Elige Clásicos o Premium…', true);
      return;
    }

    if (step === 'combo') {
      botSay('¿Quieres la caja de <b>un solo sabor</b> o combinar varios?');
      setOptions(Object.entries(C.combineFees).map(([k, f]) => ({
        label: `${k == 1 ? '1 sabor' : k + ' sabores'}${f ? ` (+${A.money(f)})` : ' (sin costo extra)'}`,
        onClick: () => {
          userSay(k == 1 ? '1 sabor' : `${k} sabores`);
          state.draft.combo = +k;
          state.draft.flavors = [];
          goStep('flavors');
        }
      })), 'Elige 1, 2, 3 o 4…', true);
      return;
    }

    if (step === 'flavors') {
      const dis = A.disabledFlavors();
      if (state.draft.line === 'premium') {
        const list = (C.premiumFlavors || []).filter(p => !dis.has(p.id));
        botSay('Escoge tu sabor <b>Premium</b> ⭐:');
        setOptions(list.map(p => ({
          label: `${p.emoji} ${p.name}`,
          onClick: () => {
            userSay(p.name);
            state.draft.flavors = [p.id];
            goStep('boxQty');
          }
        })), 'Elige un sabor premium…', true);
        return;
      }
      const list = (C.classicFlavors || []).filter(f => !dis.has(f.id));
      const rem = state.draft.combo - state.draft.flavors.length;
      if (state.draft.flavors.length === 0) {
        botSay(state.draft.combo === 1
          ? '¿De qué sabor quieres tu caja? 🧀'
          : `Escoge <b>${state.draft.combo} sabores</b> distintos (${rem} por elegir):`);
      }
      const renderFlavorChips = () => {
        const chosenNames = state.draft.flavors.map(id => A.byId(C.classicFlavors, id)?.name).filter(Boolean);
        const need = state.draft.combo - state.draft.flavors.length;
        const btns = list.map(f => {
          const on = state.draft.flavors.includes(f.id);
          return {
            label: `${on ? '✓ ' : ''}${f.emoji} ${f.name}`,
            active: on,
            onClick: () => {
              const i = state.draft.flavors.indexOf(f.id);
              if (i >= 0) state.draft.flavors.splice(i, 1);
              else if (state.draft.flavors.length < state.draft.combo) state.draft.flavors.push(f.id);
              if (state.draft.flavors.length === state.draft.combo) {
                const names = state.draft.flavors.map(id => A.byId(C.classicFlavors, id).name).join(', ');
                userSay(names);
                goStep('boxQty');
              } else {
                renderFlavorChips();
              }
            }
          };
        });
        const ph = chosenNames.length ? `Elegidos: ${chosenNames.join(', ')} (faltan ${need})` : 'Toca o escribe un sabor…';
        setOptions(btns, ph, true);
      };
      renderFlavorChips();
      return;
    }

    if (step === 'boxQty') {
      const d = state.draft;
      const fee = d.line === 'clasicos' ? (C.combineFees[d.combo] || 0) : 0;
      const boxes = d.line === 'premium'
        ? (A.byId(C.premiumFlavors, d.flavors[0])?.prices[d.mode] || [])
        : (C.boxes[d.mode][d.size] || []);
      botSay('¿De cuántas unidades quieres la caja? 📦');
      setOptions(boxes.map(b => ({
        label: `x${b.qty} und · ${A.money(b.price + fee)}`,
        onClick: () => {
          const sizeObj = A.byId(C.sizes, d.size);
          const modeObj = A.byId(C.modes, d.mode);
          const names = d.flavors.map(fid => (A.byId(C.classicFlavors, fid) || A.byId(C.premiumFlavors, fid))?.name).filter(Boolean);
          const unit = b.price + fee;
          state.items.push({
            key: 'bot_' + Date.now(),
            type: 'box',
            mode: d.mode,
            size: d.size,
            boxQty: b.qty,
            flavors: [...d.flavors],
            title: `Caja x${b.qty} ${sizeObj.name} · ${modeObj.name}`,
            detail: `${d.line === 'premium' ? '⭐ ' : ''}${names.join(', ')}${fee ? ` (combinación ${d.flavors.length} sabores +${A.money(fee)})` : ''}`,
            unit,
            count: 1
          });
          userSay(`Caja x${b.qty} (${A.money(unit)})`);
          goStep('addons');
        }
      })), 'Elige cantidad (ej: 10, 15, 25)…', true);
      return;
    }

    if (step === 'addons') {
      botSay('¿Deseas agregar <b>Arequipe</b> o <b>Salsa de la casa</b>? 🍯');
      const btns = (C.addons || []).map(a => ({
        label: `+ ${a.emoji} ${a.name} (${A.money(a.price)})`,
        onClick: () => {
          const ex = state.items.find(x => x.type === 'addon' && x.id === a.id);
          if (ex) ex.count++;
          else state.items.push({ key: 'a' + a.id, type: 'addon', id: a.id, title: a.name, emoji: a.emoji, unit: a.price, count: 1 });
          userSay(`+ 1 ${a.name}`);
          goStep('cartReview');
        }
      }));
      btns.push({ label: 'Sin adicionales →', primary: true, onClick: () => { userSay('Sin adicionales'); goStep('cartReview'); } });
      setOptions(btns, 'Elige un adicional o continúa…', true);
      return;
    }

    if (step === 'cartReview') {
      if (!state.items.length) return goStep('mode');
      const listHtml = state.items.map(i => `• ${i.count}× <b>${esc(i.title)}</b> (${A.money(i.unit * i.count)})${i.detail ? `<br><small>${esc(i.detail)}</small>` : ''}`).join('<br>');
      botSay(`<b>Tu pedido hasta ahora (${totalDeditos()} deditos):</b><br>${listHtml}<br><b>Subtotal: ${A.money(itemsTotal())}</b>`);
      setOptions([
        { label: '✅ Continuar a domicilio →', primary: true, onClick: () => { userSay('Continuar a domicilio'); goStep('location'); } },
        { label: '➕ Agregar otra caja', onClick: () => { userSay('Agregar otra caja'); goStep('mode'); } },
        { label: '🗑️ Empezar de cero', onClick: () => { userSay('Empezar de cero'); state.items = []; state.usingStoreCart = false; goStep('mode'); } }
      ], 'Elige una opción…', true);
      return;
    }

    if (step === 'location') {
      const saved = JSON.parse(localStorage.getItem(A.LS_CUST) || 'null');
      const mapBoxId = 'botMap_' + Date.now();
      botSay(`¿A dónde enviamos el pedido? 📍<br>Usa tu GPS o toca tu ubicación en el mapa para calcular el domicilio:
        <div class="bot-map-wrap"><div id="${mapBoxId}" class="bot-map"></div><div id="botZoneStatus" class="bot-zone-lbl">${state.zone ? `✅ ${esc(state.zone.name)} (${state.km.toFixed(1)} km) · ${A.money(state.zone.price)}` : 'Toca el mapa o usa tu ubicación'}</div></div>`);

      setTimeout(() => {
        const el = document.getElementById(mapBoxId);
        if (!el || !window.L) return;
        const st = A.storeLocation;
        botMap = L.map(mapBoxId, { zoomControl: true }).setView(state.latlng ? [state.latlng.lat, state.latlng.lng] : [st.lat, st.lng], 13);
        const tileUrl = A.geoKey
          ? `https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey=${A.geoKey}`
          : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
        L.tileLayer(tileUrl, { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(botMap);
        [...A.zones].reverse().forEach(z => L.circle([st.lat, st.lng], { radius: z.maxKm * 1000, color: z.color, weight: 1.5, fillColor: z.color, fillOpacity: .07 }).addTo(botMap));
        L.marker([st.lat, st.lng], { icon: L.divIcon({ className: '', html: '<div style="font-size:20px">🥢</div>', iconSize: [24, 24], iconAnchor: [12, 12] }) }).addTo(botMap);

        const setPin = (ll, pan = false) => {
          state.latlng = { lat: ll.lat, lng: ll.lng };
          const calc = A.calcZone(state.latlng);
          state.km = calc.km;
          state.zone = calc.zone;
          if (!botMarker) {
            botMarker = L.marker([ll.lat, ll.lng], { draggable: true }).addTo(botMap);
            botMarker.on('dragend', () => setPin(botMarker.getLatLng()));
          } else {
            botMarker.setLatLng([ll.lat, ll.lng]);
          }
          if (pan) botMap.setView([ll.lat, ll.lng], 15);
          const lbl = $('#botZoneStatus');
          if (lbl) {
            lbl.innerHTML = state.zone
              ? `✅ <b>${esc(state.zone.name)}</b> (${state.km.toFixed(1)} km) · Domicilio: <b>${A.money(state.zone.price)}</b>`
              : `😕 ${state.km.toFixed(1)} km (fuera de zona máx. 16 km)`;
          }
          renderLocBtns();
        };

        botMap.on('click', e => setPin(e.latlng));
        if (state.latlng) setPin(state.latlng);
      }, 60);

      const renderLocBtns = () => {
        const btns = [];
        if (saved && saved.latlng && saved.address && saved.barrio) {
          const calc = A.calcZone(saved.latlng);
          if (calc.zone) {
            btns.push({
              label: `🏠 Usar guardada: ${saved.barrio} (${saved.address})`,
              primary: !state.zone,
              onClick: () => {
                state.latlng = saved.latlng;
                state.km = calc.km;
                state.zone = calc.zone;
                state.barrio = saved.barrio || '';
                state.address = saved.address || '';
                state.addressRef = saved.ref || '';
                if (!state.name && saved.name) state.name = saved.name;
                if (!state.phone && saved.phone) state.phone = saved.phone;
                userSay(`${saved.address}, ${saved.barrio}`);
                botSay(`✅ Ubicación lista: <b>${esc(state.address)}</b>, ${esc(state.barrio)} (${esc(state.zone.name)} · ${A.money(state.zone.price)}).`);
                goStep('whenType');
              }
            });
          }
        }
        btns.push({
          label: '📍 Usar mi ubicación GPS',
          onClick: () => {
            if (!navigator.geolocation) return A.toast('Tu navegador no permite ubicación');
            A.toast('Buscando tu ubicación… 📡');
            navigator.geolocation.getCurrentPosition(p => {
              const ll = { lat: p.coords.latitude, lng: p.coords.longitude };
              if (botMap) {
                state.latlng = ll;
                const calc = A.calcZone(ll);
                state.km = calc.km;
                state.zone = calc.zone;
                botMap.setView([ll.lat, ll.lng], 15);
                if (!botMarker) botMarker = L.marker([ll.lat, ll.lng], { draggable: true }).addTo(botMap);
                else botMarker.setLatLng([ll.lat, ll.lng]);
                const lbl = $('#botZoneStatus');
                if (lbl) lbl.innerHTML = state.zone ? `✅ <b>${esc(state.zone.name)}</b> (${state.km.toFixed(1)} km) · <b>${A.money(state.zone.price)}</b>` : `😕 ${state.km.toFixed(1)} km (fuera de zona)`;
                renderLocBtns();
              }
            }, () => A.toast('No pudimos obtener GPS. Toca el mapa 👆'), { enableHighAccuracy: true, timeout: 10000 });
          }
        });
        if (state.zone) {
          btns.push({
            label: `✅ Confirmar zona (${A.money(state.zone.price)}) →`,
            primary: true,
            onClick: () => {
              userSay(`Zona ${state.zone.name} (${state.km.toFixed(1)} km)`);
              goStep('barrio');
            }
          });
        }
        setOptions(btns, 'Marca tu punto en el mapa…', false);
      };
      renderLocBtns();
      return;
    }

    if (step === 'barrio') {
      botSay('¿En qué <b>barrio de Cali</b> estás? Escribe el nombre para buscarlo o toca uno:');
      const showMatches = (q = '') => {
        const nq = norm(q.trim());
        const list = nq ? A.barrios.filter(b => norm(b).includes(nq)) : A.barrios;
        const btns = list.slice(0, 12).map(b => ({
          label: b,
          onClick: () => { state.barrio = b; userSay(b); goStep('address'); }
        }));
        if (q.trim().length >= 3 && !list.length) {
          btns.push({ label: `Usar "${q.trim()}"`, primary: true, onClick: () => { state.barrio = q.trim(); userSay(q.trim()); goStep('address'); } });
        }
        setOptions(btns, 'Escribe tu barrio (ej: El Ingenio, Pance…)', true);
      };
      state._barrioFilter = showMatches;
      showMatches('');
      return;
    }

    if (step === 'address') {
      botSay('Escribe la <b>dirección exacta</b> (ej: Calle 16 # 85-20):');
      setOptions([], 'Escribe tu dirección exacta…', true);
      return;
    }

    if (step === 'addressRef') {
      botSay('Indícanos <b>apartamento, casa, torre o punto de referencia</b>:');
      setOptions([], 'Ej: Casa reja blanca / Torre 2 Apto 401', true);
      return;
    }

    if (step === 'whenType') {
      A.fetchStockSilent();
      A.fetchSlotUsage();
      const canAsap = A.hasStockForAsap(state.items);
      const hrsMsg = A.isSupportOpen() ? '' : `<br><small>🌙 Atención al cliente: ${A.fmtHour(C.business.supportOpenHour ?? 8)} – ${A.fmtHour(C.business.supportCloseHour ?? 17)}. Puedes programar para recibir confirmación automática.</small>`;
      botSay(canAsap
        ? `¿Para cuándo deseas recibir tu pedido? 🗓️${hrsMsg}`
        : `En este momento no hay stock inmediato para todos los sabores de tu pedido, pero podemos <b>programar tu fecha y bloque de entrega</b> 📅.`);

      const btns = [];
      if (canAsap) {
        btns.push({
          label: '⚡ Entrega inmediata',
          onClick: () => {
            if (!A.hasStockForAsap(state.items)) {
              botSay('⚠️ Se agotó la disponibilidad inmediata. Escoge <b>Programar fecha y hora</b>:');
              return goStep('whenDate');
            }
            userSay('Entrega inmediata');
            state.when = 'asap';
            state.date = new Date();
            state.time = null;
            goStep('custName');
          }
        });
      }
      btns.push({
        label: '📅 Programar fecha y hora',
        primary: true,
        onClick: () => {
          userSay('Programar fecha y hora');
          state.when = 'programado';
          goStep('whenDate');
        }
      });
      setOptions(btns, 'Elige entrega inmediata o programar…', false);
      return;
    }

    if (step === 'whenDate') {
      const qty = totalDeditos();
      const lead = A.requiredLeadHours(qty);
      const days = A.availableDates(qty);
      if (!days.length) {
        botSay('No encontramos fechas disponibles en los próximos días.');
        return setOptions([{ label: '← Volver', onClick: () => goStep('whenType') }], '', false);
      }
      const now = new Date();
      const nowK = A.isoDate(now);
      const tomK = A.isoDate(new Date(now.getTime() + 864e5));
      botSay(`📅 Escoge el <b>día</b> para agendar (${qty} deditos requiere ${lead}h hábiles de anticipación):`);
      setOptions(days.slice(0, 8).map(d => {
        const k = A.isoDate(d);
        const tag = k === nowK ? 'Hoy' : (k === tomK ? 'Mañana' : A.DAYS[d.getDay()]);
        return {
          label: `${tag} ${d.getDate()} ${A.MONTHS[d.getMonth()]}`,
          onClick: () => {
            state.date = d;
            state.time = null;
            userSay(`${tag} ${d.getDate()} ${A.MONTHS[d.getMonth()]}`);
            goStep('whenTime');
          }
        };
      }), 'Toca un día disponible…', false);
      return;
    }

    if (step === 'whenTime') {
      const qty = totalDeditos();
      const slots = A.slotsFor(state.date, qty).filter(s => s.ok);
      if (!slots.length) {
        botSay('Ese día ya no tiene bloques disponibles. Escoge otro día:');
        return goStep('whenDate');
      }
      botSay('⏰ Escoge el <b>bloque de entrega (1 hora)</b>:');
      setOptions(slots.map(s => ({
        label: s.label,
        onClick: () => {
          state.time = s.label;
          userSay(s.label);
          goStep('custName');
        }
      })), 'Elige un bloque horario…', false);
      return;
    }

    if (step === 'custName') {
      const saved = JSON.parse(localStorage.getItem(A.LS_CUST) || 'null');
      const suggested = state.name || (saved && saved.name) || '';
      botSay('¿A qué <b>nombre</b> registramos el pedido? 🙋');
      const btns = suggested ? [{ label: `Usar "${esc(suggested)}"`, primary: true, onClick: () => { state.name = suggested; userSay(suggested); goStep('custPhone'); } }] : [];
      setOptions(btns, 'Escribe tu nombre y apellido…', true);
      return;
    }

    if (step === 'custPhone') {
      const saved = JSON.parse(localStorage.getItem(A.LS_CUST) || 'null');
      const suggested = state.phone || (saved && saved.phone) || '';
      botSay('¿Cuál es tu <b>celular WhatsApp</b> (10 dígitos, ej: 3001234567)? 📱');
      const btns = suggested ? [{ label: `Usar ${esc(suggested)}`, primary: true, onClick: () => { state.phone = suggested; userSay(suggested); goStep('notes'); } }] : [];
      setOptions(btns, 'Ej: 3001234567', true);
      return;
    }

    if (step === 'notes') {
      botSay('¿Alguna <b>nota especial</b> para tu pedido? (máx. 250 caracteres)');
      setOptions([{ label: 'Sin notas · Seguir a pago →', primary: true, onClick: () => { state.notes = ''; userSay('Sin notas'); goStep('payment'); } }], 'Escribe una nota opcional o toca continuar…', true);
      return;
    }

    if (step === 'payment') {
      const grand = itemsTotal() + deliveryFee();
      botSay(`Total a pagar: <b>${A.money(grand)}</b> (Productos ${A.money(itemsTotal())} + Domicilio ${A.money(deliveryFee())}).<br>Elige tu <b>método de pago</b> 💳:`);
      setOptions((C.business.paymentMethods || []).map(m => ({
        label: m,
        onClick: () => {
          state.payment = m;
          userSay(m);
          goStep('confirm');
        }
      })), 'Elige Nequi, Bancolombia o Breb…', false);
      return;
    }

    if (step === 'confirm') {
      const det = C.business.paymentDetails && C.business.paymentDetails[state.payment];
      const grand = itemsTotal() + deliveryFee();
      const payHtml = det && det.value
        ? `<div class="bot-pay-card"><small>${esc(det.label)}</small><b>${esc(det.value)}</b>${det.note ? `<small>${esc(det.note)}</small>` : ''}</div>`
        : '';
      botSay(`<b>📋 Resumen listo para agendar:</b><br>
        🗓️ ${esc(whenText())}<br>
        📍 ${esc(state.address)}, ${esc(state.barrio)} (${esc(state.addressRef)})<br>
        🙋 ${esc(state.name)} · ${esc(state.phone)}<br>
        💵 <b>Total: ${A.money(grand)}</b> · ${esc(state.payment)}
        ${payHtml}`);

      const btns = [];
      if (det && det.value) {
        btns.push({
          label: `📋 Copiar ${det.value}`,
          onClick: async () => {
            try { await navigator.clipboard.writeText(det.value); A.toast(`✅ Copiado: ${det.value}`); }
            catch (e) { A.toast(`Dato: ${det.value}`); }
          }
        });
      }
      btns.push({
        label: '✅ Confirmar y agendar pedido',
        primary: true,
        onClick: () => submitBotOrder()
      });
      setOptions(btns, 'Confirma para agendar automáticamente…', false);
      return;
    }

    if (step === 'done' && state.lastOrder) {
      const o = state.lastOrder;
      const trUrl = o.trackToken ? A.trackPageUrl(o.trackToken) : null;
      const gcal = (o.whenType === 'programado' && o.scheduledDate)
        ? A.googleCalendarUrl({ code: o.code, scheduledDate: o.scheduledDate, whenText: o.whenText, trackUrl: trUrl })
        : null;

      botSay(`🎉 <b>¡Pedido #${esc(o.code)} agendado automáticamente!</b><br>
        Ya entró a nuestro panel de cocina.<br>
        ${trUrl ? `<br><b>📍 Tu enlace de seguimiento y rastreo en vivo:</b><br>Aquí ves el avance y, apenas salga el domiciliario, se activa el mapa en tiempo real:<div class="bot-links">
          <a class="bot-link-btn primary" href="${trUrl}" target="_blank">📍 Abrir seguimiento / rastreo</a>
          ${gcal ? `<a class="bot-link-btn" href="${gcal}" target="_blank">📅 Guardar en Google Calendar</a>` : ''}
        </div>` : ''}`);

      const btns = [];
      if (trUrl) {
        btns.push({
          label: '📋 Copiar enlace de rastreo',
          onClick: async () => {
            try { await navigator.clipboard.writeText(trUrl); A.toast('📋 Enlace de rastreo copiado'); }
            catch (e) { prompt('Copia tu enlace:', trUrl); }
          }
        });
      }
      if (o.whenType === 'programado' && o.scheduledDate) {
        btns.push({
          label: '📥 Descargar recordatorio (.ics)',
          onClick: () => A.downloadOrderIcs({ code: o.code, scheduledDate: o.scheduledDate, whenText: o.whenText, trackUrl: trUrl })
        });
      }
      btns.push({
        label: '💬 Enviar comprobante por WhatsApp',
        onClick: () => {
          const wa = `https://wa.me/${C.business.whatsappNumber}?text=${encodeURIComponent(o.waMsg)}`;
          window.open(wa, '_blank');
        }
      });
      btns.push({ label: '🔄 Hacer otro pedido', onClick: () => openWelcome() });
      setOptions(btns, '¿Necesitas algo más?', true);
    }
  }

  async function submitBotOrder() {
    if (state.submitting) return;
    state.submitting = true;
    setOptions([{ label: '⏳ Agendando pedido…', disabled: true, primary: true }], '', false);

    const p = itemsTotal();
    const f = deliveryFee();
    const fallbackCode = 'DC-' + Date.now().toString().slice(-5);
    const schedDate = state.when === 'programado' && state.date ? A.isoDate(state.date) : A.isoDate(new Date());
    const wTxt = whenText();

    const payload = {
      order_code: fallbackCode,
      status: 'nuevo',
      customer_name: state.name.trim(),
      customer_phone: state.phone.trim(),
      address: state.address.trim(),
      barrio: state.barrio.trim() || null,
      address_ref: state.addressRef.trim() || null,
      lat: state.latlng ? state.latlng.lat : null,
      lng: state.latlng ? state.latlng.lng : null,
      zone_name: state.zone ? state.zone.name : null,
      distance_km: state.km != null ? +state.km.toFixed(2) : null,
      delivery_fee: f,
      products_total: p,
      total: p + f,
      when_type: state.when,
      when_text: wTxt,
      scheduled_date: schedDate,
      payment_method: state.payment,
      notes: state.notes.trim() || null,
      items: state.items.map(i => ({ type: i.type, mode: i.mode || null, size: i.size || null, boxQty: i.boxQty || null, flavors: i.flavors || [], title: i.title, detail: i.detail || null, count: i.count, unit: i.unit, total: i.unit * i.count }))
    };

    localStorage.setItem(A.LS_CUST, JSON.stringify({
      name: payload.customer_name, phone: payload.customer_phone,
      address: payload.address, barrio: payload.barrio, ref: payload.address_ref, latlng: state.latlng
    }));
    localStorage.setItem(A.LS_LAST, JSON.stringify(state.items));

    const res = await A.submitOrderPayload(payload, fallbackCode);
    state.submitting = false;
    if (!res.ok) {
      botSay(`⚠️ ${esc(res.error)}`);
      return goStep(state.when === 'programado' ? 'whenDate' : 'whenType');
    }

    if (state.usingStoreCart) A.clearCart();
    else A.renderRepeatHero();

    A.confetti();
    const waMsg = A.buildMessageFromData({ ...payload, delivery: 'domicilio' }, res.code);
    state.lastOrder = { code: res.code, trackToken: res.trackToken, whenType: state.when, whenText: wTxt, scheduledDate: schedDate, waMsg };
    goStep('done');
  }

  function handleTextInput(raw) {
    const txt = raw.trim();
    if (!txt || !state) return;
    const nt = norm(txt);

    if (/^(reiniciar|empezar|inicio|menu|reset)$/.test(nt)) {
      userSay(txt);
      return openWelcome();
    }

    if (state.step === 'barrio') {
      const exact = A.barrios.find(b => norm(b) === nt);
      if (exact) { state.barrio = exact; userSay(exact); return goStep('address'); }
      if (state._barrioFilter) state._barrioFilter(txt);
      return;
    }

    if (state.step === 'address') {
      userSay(txt);
      if (txt.length < 4) return botSay('Escribe una dirección más completa (ej: Calle 16 # 85-20):');
      state.address = txt;
      return goStep('addressRef');
    }

    if (state.step === 'addressRef') {
      userSay(txt);
      if (txt.length < 2) return botSay('Indícanos casa, apto o alguna referencia:');
      state.addressRef = txt;
      return goStep('whenType');
    }

    if (state.step === 'custName') {
      userSay(txt);
      if (txt.length < 2 || txt.length > 60 || !/[a-zA-ZáéíóúÁÉÍÓÚñÑ]{2}/.test(txt)) {
        return botSay('Escribe un nombre válido (solo letras, mínimo 2 caracteres):');
      }
      state.name = txt;
      return goStep('custPhone');
    }

    if (state.step === 'custPhone') {
      userSay(txt);
      const digits = txt.replace(/\D/g, '').replace(/^57(?=\d{10}$)/, '');
      if (!/^3\d{9}$/.test(digits)) {
        return botSay('Escribe un celular colombiano válido de 10 dígitos empezando por 3 (ej: 3001234567):');
      }
      state.phone = digits;
      return goStep('notes');
    }

    if (state.step === 'notes') {
      userSay(txt);
      state.notes = txt.slice(0, 250);
      return goStep('payment');
    }

    // Coincidencia con los botones rápidos actuales en otros pasos
    const chips = [...optsEl.querySelectorAll('button:not(:disabled)')];
    const hit = chips.find(b => norm(b.textContent).includes(nt));
    if (hit) { hit.click(); return; }

    userSay(txt);
    botSay('Usa uno de los botones de abajo para continuar rápido 👇 (o escribe <b>reiniciar</b> para empezar de nuevo).');
  }

  formEl.onsubmit = e => {
    e.preventDefault();
    const v = inputEl.value;
    inputEl.value = '';
    handleTextInput(v);
  };

  function toggleBot(open) {
    drawer.classList.toggle('hidden', !open);
    fab.classList.toggle('hidden', open);
    if (open && !state) openWelcome();
    if (open && botMap) setTimeout(() => botMap.invalidateSize(), 120);
  }

  fab.onclick = () => toggleBot(true);
  $('#botClose').onclick = () => toggleBot(false);
  $('#botReset').onclick = () => openWelcome();

  // Ajusta altura del botón flotante cuando hay barra inferior móvil (#floatBar o #mbar)
  function syncFabOffset() {
    const hasBar = ($('#floatBar') && !$('#floatBar').classList.contains('hidden')) || ($('#mbar') && !$('#mbar').classList.contains('hidden'));
    fab.classList.toggle('lift', !!hasBar);
  }
  const obs = new MutationObserver(syncFabOffset);
  if ($('#floatBar')) obs.observe($('#floatBar'), { attributes: true, attributeFilter: ['class'] });
  if ($('#mbar')) obs.observe($('#mbar'), { attributes: true, attributeFilter: ['class'] });
  syncFabOffset();
})();
