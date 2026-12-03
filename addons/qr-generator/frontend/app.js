/* QR Generator addon for Offlined — the panel. MIT licence. */
(function () {
  'use strict';

  const ID = 'qr-generator';
  const Q = window.QREngine, R = window.QRRender;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  // ── Language ────────────────────────────────────────────────────────────────────────────────────────
  const I18N = window.QR_I18N;
  let lang = (params.get('lang') || navigator.language || 'en').slice(0, 2).toLowerCase();
  if (!I18N[lang]) lang = 'en';
  const t = (k, vars) => {
    let s = I18N[lang][k] !== undefined ? I18N[lang][k] : I18N.en[k];
    if (s === undefined) s = k;
    if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]);
    return s;
  };
  document.documentElement.lang = lang;
  if (lang === 'ar') document.documentElement.dir = 'rtl';
  function applyTexts() {
    document.title = t('appName');
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-tt]').forEach((el) => { el.title = t(el.dataset.tt); el.setAttribute('aria-label', t(el.dataset.tt)); });
    document.querySelectorAll('#tabs button').forEach((b) => { b.title = b.textContent.trim(); });
    $('search').placeholder = t('search');
    $('nameIn').placeholder = t('namePh');
    $('caption').placeholder = t('captionPh');
    document.querySelectorAll('#eccSeg button').forEach((b) => { b.innerHTML = ''; b.append(b.dataset.v); const s = document.createElement('small'); s.textContent = t('ecc_' + b.dataset.v); b.append(s); });
  }

  // ── Accesibilidad: interruptores y botones de elección anuncian su estado ───────────────────────────
  function swSet(b, on) { b.classList.toggle('on', !!on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }
  function pressSet(b, on) { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }

  // ── Theme ───────────────────────────────────────────────────────────────────────────────────────────
  let DB = null, storeMode = 'offlined', saveTimer = null;
  let offlinedTheme = params.get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  function applyTheme() {
    const pref = DB ? settings().theme : 'auto';
    document.documentElement.dataset.theme = pref === 'auto' ? offlinedTheme : pref;
  }
  window.addEventListener('message', (e) => {
    // solo Offlined (mismo origen) puede cambiar el tema; cualquier otra ventana se ignora
    if (e.origin !== location.origin) return;
    if (e.data && e.data.type === 'theme' &&(e.data.value === 'light' || e.data.value === 'dark')) { offlinedTheme = e.data.value; applyTheme(); }
  });
  applyTheme();

  // ── Storage (one section per Offlined user) ─────────────────────────────────────────────────────────
  const DEF_SETTINGS = { theme: 'auto', size: 1024 };
  const DEF_DESIGN = { fg: '#000000', bg: '#ffffff', fg2: '#4b5563', gradient: false, gradDir: 'diag', transparent: false, eyeSame: true, eyeColor: '#000000',
    body: 'square', eyes: 'square', margin: 4, ecl: 'M', caption: '', logo: null };
  async function loadDB() {
    try {
      const r = await fetch(`/api/addons/${ID}/storage`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      DB = (await r.json()).data;
    } catch (_) {
      storeMode = 'local';
      try { DB = JSON.parse(localStorage.getItem('ofl_qr') || '{}'); } catch (__) { DB = {}; }
    }
    if (!DB || typeof DB !== 'object') DB = {};
    DB.v = 2;
    DB.users = DB.users && typeof DB.users === 'object' ? DB.users : {};
    unpackLogos();
  }
  // Biblioteca de logos: en el almacén cada imagen va una sola vez (DB.logos[hash]) y los diseños la
  // citan con logo.ref. Una data-URL pesa decenas de KB y repetida en cada QR (duplicados, varios QR con
  // el mismo logo) inflaba el JSON hasta pasar el límite de keepalive y perder el último cambio al salir.
  // En memoria los diseños siguen llevando logo.src; solo cambia lo que se escribe.
  const logoHash = new Map();   // src → hash, para no volver a calcularlo en cada guardado
  function hashOf(src) {
    let h = logoHash.get(src);
    if (h) return h;
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < src.length; i++) { const c = src.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    h = (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36) + src.length.toString(36);
    logoHash.set(src, h);
    return h;
  }
  function unpackLogos() {
    // datos v2: logo.ref → logo.src. Los v1 (src dentro de cada diseño) ya están como en memoria y se
    // reescriben en el formato nuevo en el siguiente guardado: esa es la migración.
    const lib = DB.logos && typeof DB.logos === 'object' ? DB.logos : {};
    delete DB.logos;
    for (const uid in DB.users) {
      const items = DB.users[uid] && Array.isArray(DB.users[uid].items) ? DB.users[uid].items : [];
      for (const it of items) {
        const lg = it && it.design && it.design.logo;
        if (!lg || lg.src || !lg.ref) continue;
        if (typeof lib[lg.ref] === 'string') { lg.src = lib[lg.ref]; logoHash.set(lg.src, lg.ref); delete lg.ref; }
        else it.design.logo = null;   // imagen perdida: mejor sin logo que con un hueco vacío
      }
    }
  }
  function packDB() {
    const logos = {};
    // «logos» va la última clave, así el replacer ya ha visto todos los diseños cuando llega a ella
    return JSON.stringify(Object.assign({}, DB, { logos: null }), function (k, v) {
      if (k === 'logo' && v && typeof v.src === 'string') {
        const h = hashOf(v.src); logos[h] = v.src;
        const o = Object.assign({}, v); delete o.src; o.ref = h; return o;
      }
      if (k === 'logos' && this && this.users === DB.users) return logos;
      return v;
    });
  }
  function save(now) { clearTimeout(saveTimer); saveTimer = setTimeout(doSave, now ? 0 : 600); }
  function doSave() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!DB) return;
    const json = packDB();
    if (storeMode === 'local') { try { localStorage.setItem('ofl_qr', json); } catch (_) {} return; }
    const body = '{"data":' + json + '}';
    fetch(`/api/addons/${ID}/storage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000 }).catch(() => {});
  }
  // Guardar ya lo pendiente: al ocultarse el panel (cambiar de sección, cerrar, minimizar) o al salir de un
  // campo no se esperan los 600 ms, porque la página puede descargarse antes y perder el último cambio.
  const flushSave = () => { if (saveTimer) doSave(); };
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
  document.addEventListener('focusout', (e) => { if (e.target && e.target.matches && e.target.matches('input, textarea, select')) flushSave(); });
  let UID = 'default', USER = { name: '', color: '', photo: false, id: null };
  async function loadUser() {
    try {
      const s = await (await fetch('/api/users/session', { cache: 'no-store' })).json();
      const id = s.active || s.last_user;
      if (id) UID = String(id);
      const u = (s.users || []).find((x) => x.id === id);
      if (u) USER = { name: u.name || '', color: u.color || '', photo: !!u.has_photo, id: u.id };
    } catch (_) {}
  }
  function me() {
    const u = DB.users[UID] || (DB.users[UID] = {});
    if (!u.settings || typeof u.settings !== 'object') u.settings = {};
    for (const k in DEF_SETTINGS) if (!(k in u.settings)) u.settings[k] = DEF_SETTINGS[k];   // same object every call
    u.items = Array.isArray(u.items) ? u.items : [];
    return u;
  }
  const settings = () => (DB ? me().settings : DEF_SETTINGS);

  // ── Items ───────────────────────────────────────────────────────────────────────────────────────────
  // item: {id, name, type, fields: {<type>: {...}}, design, created, updated}
  let cur = null;           // item being edited (may be a draft not yet in the list)
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function newItem(type) {
    const last = me().items[0];
    // reuse the last colours and shapes, but not its logo: copying the picture into every new code made the
    // storage grow with each one (add it again when this code needs it)
    const design = Object.assign({}, DEF_DESIGN, last ? JSON.parse(JSON.stringify(last.design)) : {}, { caption: '', logo: null });
    return { id: newId(), name: '', type: type || 'url', fields: {}, design, created: Date.now(), updated: Date.now() };
  }
  // zona horaria del sistema: la que se propone en los eventos
  let SYS_TZ = '';
  try { SYS_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) {}
  const fieldsOf = (it) => {
    const f = it.fields[it.type] || (it.fields[it.type] = defaultFields(it.type));
    // eventos guardados antes de haber zona: la del sistema, como los nuevos
    if (it.type === 'event' && f.tz === undefined) f.tz = SYS_TZ || 'floating';
    return f;
  };
  function defaultFields(type) {
    if (type === 'wifi') return { security: 'WPA' };
    if (type === 'vcard') return { format: 'vcard' };
    if (type === 'event') return { tz: SYS_TZ || 'floating' };
    return {};
  }
  const payloadOf = (it) => R.payload(it.type, fieldsOf(it));
  // El estándar EPC (pago SEPA) obliga a la corrección M: sin subirla y sin logo, que la exigiría H
  const isSepa = (it) => it.type === 'sepa';
  const designOf = (it) => (isSepa(it) && it.design.logo ? Object.assign({}, it.design, { logo: null }) : it.design);
  // Con logo: corrección H y una versión mínima, para que el hueco no se coma lo esencial del código
  const encodeItem = (it, p) => isSepa(it) ? Q.encode(p, { ecl: 'M', boostEcl: false })
    : Q.encode(p, it.design.logo ? { ecl: 'H', minVersion: R.LOGO_MIN_VERSION } : { ecl: it.design.ecl });
  const inList = (it) => me().items.indexOf(it) >= 0;

  function autoName(it) {
    const f = fieldsOf(it);
    switch (it.type) {
      case 'url': { const u = String(f.url || '').trim(); return u.replace(/^[a-z]+:\/\//i, '').replace(/\/$/, '').slice(0, 40); }
      case 'wifi': return f.ssid ? 'Wi‑Fi · ' + f.ssid : '';
      case 'vcard': return [f.first, f.last].filter(Boolean).join(' ') || f.org || '';
      case 'email': return f.to || '';
      case 'phone': case 'sms': case 'whatsapp': return f.number ? t('t_' + it.type) + ' · ' + f.number : '';
      case 'geo': return String(f.label || '').trim().slice(0, 40) || (f.lat && f.lon ? t('t_geo') + ' · ' + f.lat + ', ' + f.lon : '');
      case 'sepa': return f.payee ? String(f.payee).trim().slice(0, 34) + (R.epcAmount(f.amount) ? ' · ' + String(f.amount).trim() + ' €' : '') : '';
      case 'event': return f.summary || '';
      case 'text': return String(f.text || '').split('\n')[0].slice(0, 40);
    }
    return '';
  }
  const displayName = (it) => (it.name || '').trim() || autoName(it) || t('untitled');

  // Draft enters the list as soon as it has content; after that every change is saved.
  function touch() {
    if (!cur) return;
    cur.updated = Date.now();
    if (!inList(cur)) {
      if (!payloadOf(cur)) { renderPreview(); return; }
      me().items.unshift(cur);
    }
    me().current = cur.id;
    save();
    flashSaved();
    renderPreview();
    renderList();
  }
  let savedTimer = null;
  function flashSaved() { $('savedMark').hidden = false; clearTimeout(savedTimer); savedTimer = setTimeout(() => { $('savedMark').hidden = true; }, 1500); }

  function open(it) {
    cur = it;
    if (inList(it)) { me().current = it.id; save(); }
    $('nameIn').value = it.name || '';
    $('nameIn').placeholder = autoName(it) || t('namePh');
    renderTypes(); renderFields(); renderDesign(); renderPreview(); renderList();
    closeDrawer();
  }

  // ── Sidebar list ────────────────────────────────────────────────────────────────────────────────────
  // Solo la última miniatura de cada QR (id → {updated, svg}): con la clave id:updated cada pulsación dejaba
  // una entrada nueva y la caché crecía sin límite mientras se escribía.
  const thumbCache = new Map();
  function thumbSvg(it) {
    const c = thumbCache.get(it.id);
    if (c && c.updated === it.updated) return c.svg;
    let s = '';
    const p = payloadOf(it);
    if (p) { try { s = R.svg(encodeItem(it, p), Object.assign({}, designOf(it), { caption: '', margin: 1 })).svg; } catch (_) {} }
    thumbCache.set(it.id, { updated: it.updated, svg: s });
    return s;
  }
  // fuera de la caché los QR que ya no están (borrados, o de otro usuario)
  function pruneThumbs() {
    const ids = new Set(me().items.map((it) => it.id));
    for (const id of thumbCache.keys()) if (!ids.has(id)) thumbCache.delete(id);
  }
  const fmtDate = (ms) => { try { return new Date(ms).toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_) { return ''; } };
  function renderList() {
    pruneThumbs();
    const q = $('search').value.trim().toLowerCase();
    const list = $('list');
    list.innerHTML = '';
    const items = me().items.filter((it) => !q || (displayName(it) + ' ' + payloadOf(it)).toLowerCase().indexOf(q) >= 0);
    if (!items.length) {
      const d = document.createElement('div'); d.className = 'empty-list'; d.textContent = me().items.length ? t('noMatch') : t('emptyList'); list.append(d);
      return;
    }
    for (const it of items) {
      const b = document.createElement('button');
      b.className = 'item' + (cur && cur.id === it.id ? ' on' : '');
      const th = document.createElement('span'); th.className = 'th';
      const s = thumbSvg(it);
      if (s) th.innerHTML = s; else th.innerHTML = '<svg class="i"><use href="#i-qr"/></svg>';
      if (it.design.transparent) th.style.background = '#fff';
      else th.style.background = it.design.bg;
      const tx = document.createElement('span'); tx.className = 'tx';
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = displayName(it);
      const mt = document.createElement('div'); mt.className = 'mt';
      mt.innerHTML = '<svg class="i"><use href="#i-' + R.TYPES[it.type].icon + '"/></svg>';
      mt.append(t('t_' + it.type) + ' · ' + fmtDate(it.updated));
      tx.append(nm, mt);
      b.append(th, tx);
      b.title = displayName(it);
      b.onclick = () => open(it);
      list.append(b);
    }
  }

  // ── Type chips + fields ─────────────────────────────────────────────────────────────────────────────
  const FIELD = {
    text: { kind: 'textarea', full: true, ph: 'ph_text', big: true },
    url: { kind: 'url', full: true, ph: 'ph_url' },
    ssid: { kind: 'text', full: true }, security: { kind: 'select', opts: ['WPA', 'SAE', 'WPA2-EAP', 'WEP', 'nopass'], lbl: 'sec_' }, password: { kind: 'password' }, hidden: { kind: 'check', full: true },
    // Enterprise: métodos que no necesitan certificado de cliente (TLS lo necesita y no cabe en un QR)
    eap: { kind: 'select', opts: ['PEAP', 'TTLS', 'PWD'] }, phase2: { kind: 'select', opts: ['', 'MSCHAPV2', 'GTC', 'PAP'], lbl: 'ph2_' },
    identity: { kind: 'text' }, anon: { kind: 'text' },
    format: { kind: 'select', opts: ['vcard', 'mecard'], lbl: 'fmt_', full: true },
    label: { kind: 'text', full: true },
    tz: { kind: 'select', opts: () => tzList(), lbl: 'tz_', full: true },
    payee: { kind: 'text', full: true, max: 70 }, iban: { kind: 'text', full: true, ph: 'ph_iban', mono: true }, bic: { kind: 'text', ph: 'ph_bic', mono: true },
    amount: { kind: 'num', ph: 'ph_amount' }, remit: { kind: 'text', full: true, max: 140 }, ref: { kind: 'text', full: true, ph: 'ph_ref', mono: true },
    first: { kind: 'text' }, last: { kind: 'text' }, org: { kind: 'text' }, title: { kind: 'text' }, mobile: { kind: 'tel', ph: 'ph_number' }, phone: { kind: 'tel' },
    email: { kind: 'email', ph: 'ph_email' }, web: { kind: 'url', ph: 'ph_url' }, street: { kind: 'text', full: true }, zip: { kind: 'text' }, city: { kind: 'text' },
    region: { kind: 'text' }, country: { kind: 'text' }, note: { kind: 'textarea', full: true },
    to: { kind: 'email', full: true, ph: 'ph_email' }, subject: { kind: 'text', full: true }, body: { kind: 'textarea', full: true },
    number: { kind: 'tel', full: true, ph: 'ph_number' }, message: { kind: 'textarea', full: true },
    lat: { kind: 'num', ph: 'ph_lat' }, lon: { kind: 'num', ph: 'ph_lon' },
    summary: { kind: 'text', full: true }, location: { kind: 'text', full: true }, allDay: { kind: 'check', full: true },
    start: { kind: 'when' }, end: { kind: 'when' }, description: { kind: 'textarea', full: true },
  };
  function renderTypes() {
    const box = $('types');
    box.innerHTML = '';
    for (const type of Object.keys(R.TYPES)) {
      const b = document.createElement('button');
      b.className = 'type'; b.type = 'button'; pressSet(b, cur.type === type);
      b.innerHTML = '<svg class="i"><use href="#i-' + R.TYPES[type].icon + '"/></svg>';
      const s = document.createElement('span'); s.textContent = t('t_' + type); b.append(s);
      b.onclick = () => { if (cur.type === type) return; cur.type = type; renderTypes(); renderFields(); renderDesignState(); touch(); $('nameIn').placeholder = autoName(cur) || t('namePh'); };
      box.append(b);
    }
  }
  function renderFields() {
    const f = fieldsOf(cur);
    $('typeHelp').textContent = t('h_' + cur.type);
    const box = $('fields');
    box.innerHTML = '';
    const changed = () => { $('nameIn').placeholder = autoName(cur) || t('namePh'); touch(); };
    if (contactsOk && PICK_TYPES.indexOf(cur.type) >= 0) {
      const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'btn pick-btn';
      pb.innerHTML = '<svg class="i"><use href="#i-contact"/></svg>';
      const ps = document.createElement('span'); ps.textContent = t('pickContact'); pb.append(ps);
      pb.onclick = openPicker;
      box.append(pb);
    }
    const ent = cur.type === 'wifi' && f.security === 'WPA2-EAP';
    const hide = {
      password: cur.type === 'wifi' && f.security === 'nopass',
      eap: !ent, identity: !ent, anon: !ent || f.eap === 'PWD', phase2: !ent || f.eap === 'PWD',
      title: cur.type === 'vcard' && f.format === 'mecard',   // MeCard no tiene cargo
      tz: cur.type === 'event' && !!f.allDay,                 // un día entero no tiene hora ni zona
    };
    for (const key of R.TYPES[cur.type].fields) {
      const def = FIELD[key];
      if (hide[key]) continue;
      const wrap = document.createElement('label');
      wrap.className = 'field' + (def.full ? ' full' : '') + (def.kind === 'check' ? ' check' : '');
      const lab = document.createElement('span'); lab.textContent = t('f_' + key);
      wrap.append(lab);
      let input;
      if (def.kind === 'check') {
        input = document.createElement('button'); input.type = 'button';
        input.className = 'sw'; input.setAttribute('role', 'switch');
        lab.id = 'fl-' + key; input.setAttribute('aria-labelledby', lab.id);
        swSet(input, f[key]);
        input.onclick = (e) => { e.preventDefault(); f[key] = !f[key]; swSet(input, f[key]); if (key === 'allDay') renderFields(); changed(); };
        wrap.append(input);
        box.append(wrap);
        continue;
      }
      if (def.kind === 'select') {
        input = document.createElement('select');
        const opts = typeof def.opts === 'function' ? def.opts() : def.opts;
        for (const o of opts) {
          const op = document.createElement('option'); op.value = o;
          // zonas: nombre IANA legible; el resto, su texto (o el nombre técnico si no lleva traducción)
          op.textContent = !def.lbl ? o : def.lbl === 'tz_' && o !== 'floating' ? o.replace(/_/g, ' ') : t(def.lbl + (o || 'auto'));
          input.append(op);
        }
        input.value = f[key] != null && opts.indexOf(f[key]) >= 0 ? f[key] : opts[0];
        input.onchange = () => { f[key] = input.value; if (key === 'security' || key === 'format' || key === 'eap') renderFields(); changed(); };
        wrap.append(input);
        box.append(wrap);
        continue;
      }
      if (def.kind === 'textarea') {
        input = document.createElement('textarea');
        if (def.big) input.rows = 6;
      } else {
        input = document.createElement('input');
        input.type = { url: 'text', tel: 'tel', email: 'email', num: 'text', password: 'password', when: f.allDay ? 'date' : 'datetime-local' }[def.kind] || 'text';
        if (def.kind === 'num') input.inputMode = 'decimal';
        if (def.kind === 'url') { input.inputMode = 'url'; input.autocapitalize = 'off'; }
        input.autocomplete = 'off';
        input.spellcheck = false;
      }
      if (def.ph) input.placeholder = t(def.ph);
      if (def.max) input.maxLength = def.max;   // límites del estándar EPC (nombre 70, concepto 140)
      if (def.mono) { input.classList.add('mono'); input.autocapitalize = 'characters'; }
      let val = f[key] == null ? '' : String(f[key]);
      if (def.kind === 'when' && val) val = f.allDay ? val.slice(0, 10) : (val.length === 10 ? val + 'T09:00' : val);
      input.value = val;
      input.oninput = () => { f[key] = input.value; changed(); if (def.big) updateCount(); };
      if (def.kind === 'password') {
        const row = document.createElement('div'); row.className = 'pw';
        const eye = document.createElement('button'); eye.type = 'button'; eye.className = 'icon-btn'; eye.title = t('showPwd');
        eye.innerHTML = '<svg class="i"><use href="#i-eye"/></svg>';
        eye.onclick = (e) => { e.preventDefault(); input.type = input.type === 'password' ? 'text' : 'password'; };
        row.append(input, eye); wrap.append(row);
      } else wrap.append(input);
      if (def.big) { const c = document.createElement('div'); c.className = 'count'; c.id = 'textCount'; wrap.append(c); }
      box.append(wrap);
    }
    // notas sobre qué lectores entienden la opción elegida
    const note = cur.type === 'wifi' && f.security === 'SAE' ? 'n_SAE' : ent ? 'n_EAP' : cur.type === 'vcard' && f.format === 'mecard' ? 'n_mecard' : '';
    if (note) { const n = document.createElement('div'); n.className = 'help note'; n.textContent = t(note); box.append(n); }
    updateCount();
  }

  // ── Zonas horarias para los eventos ─────────────────────────────────────────────────────────────────
  let tzCache = null;
  function tzList() {
    if (!tzCache) {
      let all = [];
      try { all = Intl.supportedValuesOf('timeZone'); } catch (_) {}
      tzCache = ['floating'].concat(all);
      if (SYS_TZ && tzCache.indexOf(SYS_TZ) < 0) tzCache.splice(1, 0, SYS_TZ);
      if (tzCache.indexOf('UTC') < 0) tzCache.push('UTC');
    }
    // una zona guardada que este equipo no conoce sigue en la lista para no perderla
    const f = cur && cur.type === 'event' ? fieldsOf(cur) : null;
    return f && f.tz && tzCache.indexOf(f.tz) < 0 ? tzCache.concat([f.tz]) : tzCache;
  }

  // ── Elegir de los Contactos de Offlined (/api/contacts, solo lectura) ───────────────────────────────
  const PICK_TYPES = ['vcard', 'phone', 'sms', 'whatsapp', 'email'];
  let contactsOk = false;
  // Solo se mira si hay al menos un contacto (limit=1); la lista completa se lee al abrir el selector.
  // Si el endpoint no existe o falla, el botón no aparece.
  async function probeContacts() {
    try {
      const r = await fetch('/api/contacts?limit=1', { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      contactsOk = Array.isArray(j) && j.length > 0;
    } catch (_) {}
  }
  const cName = (c) => [c.firstName, c.lastName].filter(Boolean).join(' ') || c.company || c.nickname || '';
  const vals = (arr) => (Array.isArray(arr) ? arr : []).filter((x) => x && String(x.value || '').trim());
  const lblTxt = (l) => (['mobile', 'work', 'home', 'other'].indexOf(l) >= 0 ? t('lbl_' + l) : String(l || ''));
  let pickRows = [];
  async function openPicker() {
    const type = cur.type;
    $('pickSearch').value = ''; $('pickSearch').placeholder = t('search');
    $('pickList').innerHTML = '';
    $('pickDlg').classList.add('show');
    let list = [];
    try {
      const r = await fetch('/api/contacts', { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      list = await r.json();
      if (!Array.isArray(list)) throw new Error('fmt');
    } catch (_) { pickRows = []; renderPick(t('pickFail')); return; }
    if (cur.type !== type || !$('pickDlg').classList.contains('show')) return;
    // una fila por contacto (vCard) o por cada teléfono / correo del contacto
    pickRows = [];
    for (const c of list) {
      if (!c || typeof c !== 'object') continue;
      const name = cName(c);
      if (type === 'vcard') {
        const sub = (vals(c.phones)[0] || vals(c.emails)[0] || {}).value || c.company || '';
        if (name || sub) pickRows.push({ name: name || sub, sub: name ? sub : '', c });
      } else {
        const src = type === 'email' ? vals(c.emails) : vals(c.phones);
        for (const x of src) pickRows.push({ name: name || x.value, sub: String(x.value).trim() + (x.label ? ' · ' + lblTxt(x.label) : ''), c, value: String(x.value).trim() });
      }
    }
    pickRows.sort((a, b) => a.name.localeCompare(b.name, lang));
    renderPick();
    $('pickSearch').focus();
  }
  function renderPick(msg) {
    const box = $('pickList'), q = $('pickSearch').value.trim().toLowerCase();
    box.innerHTML = '';
    const rows = pickRows.filter((r) => !q || (r.name + ' ' + r.sub + ' ' + (r.c.company || '')).toLowerCase().indexOf(q) >= 0).slice(0, 300);
    if (msg || !rows.length) { const d = document.createElement('div'); d.className = 'empty-list'; d.textContent = msg || t('pickEmpty'); box.append(d); return; }
    for (const r of rows) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'item';
      const tx = document.createElement('span'); tx.className = 'tx';
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = r.name;
      const mt = document.createElement('div'); mt.className = 'mt'; mt.textContent = r.sub;
      tx.append(nm, mt); b.append(tx);
      b.onclick = () => { fillFromContact(r); $('pickDlg').classList.remove('show'); };
      box.append(b);
    }
  }
  function fillFromContact(r) {
    const f = fieldsOf(cur), c = r.c;
    if (cur.type === 'vcard') {
      const ph = vals(c.phones), em = vals(c.emails), web = vals(c.websites);
      const mobile = ph.find((p) => p.label === 'mobile') || ph.find((p) => p.label !== 'work');
      const work = ph.find((p) => p.label === 'work' && p !== mobile);
      // la dirección de Contactos es un solo texto ya formateado: va entera en «Calle»; las notas no se copian
      Object.assign(f, { first: c.firstName || '', last: c.lastName || '', org: c.company || '', title: c.jobTitle || '',
        mobile: mobile ? mobile.value : '', phone: work ? work.value : '', email: em[0] ? em[0].value : '', web: web[0] ? web[0].value : '',
        street: c.address || ((vals(c.addresses)[0] || {}).value || ''), zip: '', city: '', region: '', country: '' });
    } else if (cur.type === 'email') f.to = r.value;
    else f.number = r.value;
    renderFields();
    $('nameIn').placeholder = autoName(cur) || t('namePh');
    touch();
  }
  $('pickSearch').oninput = () => renderPick();
  $('pickClose').onclick = () => $('pickDlg').classList.remove('show');
  function updateCount() {
    const c = $('textCount');
    if (!c) return;
    const n = [...String(fieldsOf(cur).text || '')].length;
    c.textContent = n ? n + ' · ' + (lastInfo && lastInfo.ok ? t('fill', { p: lastInfo.pct }) : '') : '';
  }

  // ── Design controls ─────────────────────────────────────────────────────────────────────────────────
  const PRESETS = {
    classic: { fg: '#000000', bg: '#ffffff', gradient: false, eyeSame: true, body: 'square', eyes: 'square' },
    soft:    { fg: '#2d2d2d', bg: '#ffffff', gradient: false, eyeSame: true, body: 'rounded', eyes: 'rounded' },
    dots:    { fg: '#1f1f1f', bg: '#ffffff', gradient: false, eyeSame: true, body: 'dots', eyes: 'circle' },
    ink:     { fg: '#1e3a8a', bg: '#ffffff', fg2: '#5b21b6', gradient: true, gradDir: 'diag', eyeSame: true, body: 'rounded', eyes: 'leaf' },
    forest:  { fg: '#14532d', bg: '#f3f7f1', gradient: false, eyeSame: false, eyeColor: '#3f6212', body: 'thin', eyes: 'rounded' },
    sunset:  { fg: '#9f1239', bg: '#fffaf5', fg2: '#9a3412', gradient: true, gradDir: 'vert', eyeSame: true, body: 'dots', eyes: 'circle' },
  };
  const BODIES = ['square', 'rounded', 'dots', 'thin', 'diamond'];
  const EYES = ['square', 'rounded', 'circle', 'leaf'];
  let sample = null;
  const sampleQR = () => sample || (sample = Q.encode('Offlined', { ecl: 'L', mask: 2 }));

  function buildDesignStatic() {
    const pbox = $('presets');
    for (const k of Object.keys(PRESETS)) {
      const b = document.createElement('button'); b.className = 'preset'; b.dataset.k = k;
      b.innerHTML = R.svg(sampleQR(), Object.assign({}, DEF_DESIGN, PRESETS[k], { margin: 1 })).svg;
      const s = document.createElement('span'); s.dataset.t = 'pr_' + k; b.append(s);
      b.onclick = () => { Object.assign(cur.design, PRESETS[k]); if (!PRESETS[k].fg2) cur.design.fg2 = DEF_DESIGN.fg2; renderDesign(); touch(); };
      pbox.append(b);
    }
    const bbox = $('bodySeg');
    for (const k of BODIES) {
      const b = document.createElement('button'); b.className = 'shape'; b.dataset.v = k;
      b.innerHTML = R.svg(sampleQR(), Object.assign({}, DEF_DESIGN, { fg: 'currentColor', transparent: true, body: k, margin: 0 })).svg.replace(/viewBox="[^"]*"/, 'viewBox="7 7 7 7"');
      const s = document.createElement('span'); s.dataset.t = 'body_' + k; b.append(s);
      b.onclick = () => { cur.design.body = k; renderDesign(); touch(); };
      bbox.append(b);
    }
    const ebox = $('eyeSeg');
    for (const k of EYES) {
      const b = document.createElement('button'); b.className = 'shape'; b.dataset.v = k;
      b.innerHTML = R.svg(sampleQR(), Object.assign({}, DEF_DESIGN, { fg: 'currentColor', transparent: true, eyes: k, margin: 0 })).svg.replace(/viewBox="[^"]*"/, 'viewBox="-0.5 -0.5 8 8"');
      const s = document.createElement('span'); s.dataset.t = 'eyes_' + k; b.append(s);
      b.onclick = () => { cur.design.eyes = k; renderDesign(); touch(); };
      ebox.append(b);
    }
    const color = (id, key) => { $(id).oninput = () => { cur.design[key] = $(id).value; renderDesignState(); touch(); }; };
    color('cFg', 'fg'); color('cFg2', 'fg2'); color('cBg', 'bg'); color('cEye', 'eyeColor');
    document.querySelectorAll('.card .sw[data-k]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.k, d = cur.design;
        if (k === 'logoPad' || k === 'logoRound') { if (!d.logo) return; const p = k === 'logoPad' ? 'pad' : 'round'; d.logo[p] = d.logo[p] === undefined ? (p === 'pad' ? false : true) : !d.logo[p]; }
        else d[k] = !d[k];
        renderDesignState(); touch();
      };
    });
    document.querySelectorAll('#gradSeg button').forEach((b) => { b.onclick = () => { cur.design.gradDir = b.dataset.v; renderDesignState(); touch(); }; });
    document.querySelectorAll('#eccSeg button').forEach((b) => { b.onclick = () => { if (cur.design.logo || isSepa(cur)) return; cur.design.ecl = b.dataset.v; renderDesignState(); touch(); }; });
    $('margin').min = R.MARGIN_MIN; $('margin').max = R.MARGIN_MAX;
    $('margin').oninput = () => { cur.design.margin = +$('margin').value; $('marginVal').textContent = $('margin').value; touch(); };
    $('caption').oninput = () => { cur.design.caption = $('caption').value; touch(); };
    $('logoSize').oninput = () => { if (cur.design.logo) { cur.design.logo.size = +$('logoSize').value / 100; touch(); } };
    $('logoAdd').onclick = () => $('logoFile').click();
    $('logoDel').onclick = () => { cur.design.logo = null; renderDesign(); touch(); };
    $('logoFile').onchange = () => { const file = $('logoFile').files[0]; $('logoFile').value = ''; if (file) loadLogo(file); };
    $('resetDesign').onclick = () => { cur.design = Object.assign({}, DEF_DESIGN); renderDesign(); touch(); };
  }
  function loadLogo(file) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // 512 px: a 240 el logo se pixelaba en un PNG de 2048. El peso ya no se multiplica (biblioteca de
      // logos: cada imagen se guarda una vez). Los logos guardados antes siguen igual, solo más pequeños.
      const max = 512, k =Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let src = c.toDataURL('image/webp', 0.9);
      if (src.indexOf('data:image/webp') !== 0) src = c.toDataURL('image/png');
      cur.design.logo = { src, size: 0.22, pad: true, round: false };
      renderDesign(); touch();
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast(t('imgTooBig'), true); };
    img.src = url;
  }
  function renderDesign() {
    const d = cur.design;
    // el control solo admite el rango del render; un valor guardado fuera de él se ajusta
    if (d.margin != null) d.margin = Math.max(R.MARGIN_MIN, Math.min(R.MARGIN_MAX, d.margin | 0));
    $('cFg').value = d.fg; $('cFg2').value = d.fg2 || DEF_DESIGN.fg2; $('cBg').value = d.bg; $('cEye').value = d.eyeColor || d.fg;
    $('margin').value = d.margin; $('marginVal').textContent = d.margin;
    $('caption').value = d.caption || '';
    renderDesignState();
  }
  function renderDesignState() {
    const d = cur.design;
    const sw = (k, on) => { const b = document.querySelector('.card .sw[data-k="' + k + '"]'); if (b) swSet(b, on); };
    sw('gradient', d.gradient); sw('transparent', d.transparent); sw('eyeSame', d.eyeSame !== false);
    sw('logoPad', d.logo && d.logo.pad !== false); sw('logoRound', d.logo && d.logo.round);
    $('gradSeg').hidden = !d.gradient;
    $('cFg2Wrap').classList.toggle('off', !d.gradient);
    $('cBgWrap').classList.toggle('off', !!d.transparent);
    $('cEyeWrap').classList.toggle('off', d.eyeSame !== false);
    document.querySelectorAll('#gradSeg button').forEach((b) => pressSet(b, b.dataset.v === (d.gradDir || 'diag')));
    // pago SEPA: M fija (estándar EPC); con logo: H fija
    const fixed = isSepa(cur) ? 'M' : d.logo ? 'H' : '';
    const ecl = fixed || d.ecl;
    document.querySelectorAll('#eccSeg button').forEach((b) => { pressSet(b, b.dataset.v === ecl); b.disabled = !!fixed && b.dataset.v !== fixed; });
    document.querySelectorAll('#bodySeg .shape').forEach((b) => pressSet(b, b.dataset.v === d.body));
    document.querySelectorAll('#eyeSeg .shape').forEach((b) => pressSet(b, b.dataset.v === d.eyes));
    document.querySelectorAll('#presets .preset').forEach((b) => {
      const p = PRESETS[b.dataset.k];
      pressSet(b, Object.keys(p).every((k) => k === 'fg2' && !d.gradient ? true : String(d[k]) === String(p[k]) || (k === 'eyeColor' && d.eyeSame !== false)));
    });
    $('logoOpts').hidden = !d.logo;
    $('logoDel').hidden = !d.logo;
    $('logoPrev').innerHTML = d.logo ? '<img alt="" src="' + d.logo.src + '">' : '<svg class="i"><use href="#i-image"/></svg>';
    if (d.logo) $('logoSize').value = Math.round((d.logo.size || 0.22) * 100);
  }

  // ── Preview ─────────────────────────────────────────────────────────────────────────────────────────
  let lastInfo = null, lastQR = null;
  function currentQR() {
    const p = payloadOf(cur);
    if (!p) { const c = R.check(cur.type, fieldsOf(cur)); return c.errors.length ? { error: c.errors[0] } : { empty: true }; }
    try { return { qr: encodeItem(cur, p), payload: p }; }
    catch (e) { return { tooLong: true, payload: p }; }
  }
  function renderPreview() {
    const r = currentQR();
    const box = $('qrBox'), emp = $('qrEmpty'), warns = $('warns');
    warns.innerHTML = '';
    $('payload').textContent = r.payload || '';
    $('payloadBtn').hidden = !r.payload;
    if (!r.payload) showPayload(false);
    const exp = ['pngBtn', 'svgBtn', 'copyBtn', 'printBtn'];
    lastQR = r.qr || null;
    if (!r.qr) {
      lastInfo = null;
      box.hidden = true; emp.hidden = false;
      emp.classList.toggle('err', !!(r.tooLong || r.error));
      // con logo la corrección está fijada en H: proponer bajarla no serviría de nada
      $('qrEmptyTxt').textContent = r.error ? t(r.error) : r.tooLong ? t(cur.design.logo && !isSepa(cur) ? 'tooLongLogo' : 'tooLong') : t('empty');
      $('qrInfo').textContent = '';
      exp.forEach((id) => { $(id).disabled = true; });
      updateCount();
      return;
    }
    exp.forEach((id) => { $(id).disabled = false; });
    const q = r.qr, d = designOf(cur);
    box.hidden = false; emp.hidden = true;
    box.parentElement.classList.toggle('checker', !!d.transparent);
    box.innerHTML = R.svg(q, d).svg;
    lastInfo = { ok: true, pct: Math.round((q.dataBits / q.capacityBits) * 100) };
    const W = q.size + 2 * (d.margin == null ? 4 : d.margin);
    const cm = Math.max(1.5, Math.ceil(W * 0.045 * 2) / 2);   // ~0.45 mm per module
    $('qrInfo').textContent = t('info', { v: q.version, n: q.size, e: q.ecl }) + ' · ' + t('fill', { p: lastInfo.pct });
    $('qrInfo').title = t('minPrint', { cm: cm.toLocaleString(lang) });
    const c = R.contrast(d);
    const warn = (txt) => { const w = document.createElement('div'); w.className = 'warn'; w.innerHTML = '<svg class="i"><use href="#i-alert"/></svg>'; const s = document.createElement('span'); s.textContent = txt; w.append(s); warns.append(w); };
    // Fondo transparente: no hay fondo propio, así que el contraste depende de la superficie donde se ponga
    // (se mide contra blanco solo para avisar de puntos demasiado claros). Con logo el código ya ha perdido
    // módulos, así que se pide más contraste antes de darlo por bueno.
    if (d.transparent) warn(t('warnTransparent'));
    if (c.inverted && !d.transparent) warn(t('warnInverted'));
    else if (c.ratio < (d.logo ? 4.5 : 3.2)) warn(t(d.logo ? 'warnContrastLogo' : 'warnContrast'));
    if ((d.margin == null ? 4 : d.margin) < 2) warn(t('warnMargin'));
    for (const k of R.check(cur.type, fieldsOf(cur)).warns) warn(t(k));
    // el diseño pedía otra corrección o un logo, pero el estándar EPC manda M y sin logo
    if (isSepa(cur) && (cur.design.logo || cur.design.ecl !== 'M')) warn(t('w_sepaFixed'));
    const tip = document.createElement('div'); tip.className = 'info'; tip.textContent = t('minPrint', { cm: cm.toLocaleString(lang) }); warns.append(tip);
    updateCount();
  }

  // ── Export ──────────────────────────────────────────────────────────────────────────────────────────
  const fileBase = () => (displayName(cur).replace(/[\\/:*?"<>|\x00-\x1f]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 60) || 'QR') ;
  async function saveFile(blob, filename) {
    try {
      const fd = new FormData();
      fd.append('file', blob, filename);
      fd.append('filename', filename);
      const r = await fetch('/api/exports/save-file', { method: 'POST', body: fd });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      toast(t('savedTo', { f: j.name || filename }));
    } catch (_) {
      // Dentro de Offlined el iframe no tiene allow-downloads: el enlace de descarga no hace nada y decir
      // «Descargado» sería mentira. Solo se intenta fuera de Offlined (panel abierto suelto en un navegador).
      if (window.parent !== window) { toast(t('saveFail'), true); return; }
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = filename;
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        toast(t('downloaded', { f: filename }));
      } catch (__) { toast(t('exportFail'), true); }
    }
  }
  async function pngBlob() {
    const o = R.svg(lastQR, designOf(cur));
    return R.png(o.svg, o.w, o.h, settings().size || 1024);
  }
  $('pngBtn').onclick = async () => { if (!lastQR) return; try { saveFile(await pngBlob(), fileBase() + '.png'); } catch (_) { toast(t('exportFail'), true); } };
  $('svgBtn').onclick = () => {
    if (!lastQR) return;
    const o = R.svg(lastQR, designOf(cur), { px: settings().size || 1024 });
    saveFile(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + o.svg], { type: 'image/svg+xml' }), fileBase() + '.svg');
  };
  $('copyBtn').onclick = async () => {
    if (!lastQR) return;
    try {
      if (!navigator.clipboard || !window.ClipboardItem) throw new Error('no');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob() })]);
      toast(t('copied'));
    } catch (_) { toast(t('copyFail'), true); }
  };
  // Size menu (applies to PNG, copy and the SVG's width/height)
  const sizeMenu = $('sizeMenu');
  $('sizeBtn').onclick = (e) => { e.stopPropagation(); sizeMenu.classList.toggle('show'); };
  sizeMenu.querySelectorAll('button').forEach((b) => { b.onclick = () => { settings().size = +b.dataset.v; renderSettings(); save(); sizeMenu.classList.remove('show'); }; });
  // What the code contains
  function showPayload(on) { $('payloadPop').classList.toggle('show', !!on); $('payloadBtn').classList.toggle('on', !!on); }
  $('payloadBtn').onclick = (e) => { e.stopPropagation(); showPayload(!$('payloadPop').classList.contains('show')); };
  $('payloadClose').onclick = () => showPayload(false);
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#sizeMenu, #sizeBtn')) sizeMenu.classList.remove('show');
    if (!e.target.closest('#payloadPop, #payloadBtn')) showPayload(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { sizeMenu.classList.remove('show'); showPayload(false); } });

  // Print
  let printN = 1, printCap = true;
  $('printBtn').onclick = () => {
    if (!lastQR) return;
    document.querySelectorAll('#printOpts .popt').forEach((b) => pressSet(b, +b.dataset.v === printN));
    swSet($('printCap'), printCap);
    $('printDlg').classList.add('show');
  };
  document.querySelectorAll('#printOpts .popt').forEach((b) => { b.onclick = () => { printN = +b.dataset.v; document.querySelectorAll('#printOpts .popt').forEach((x) => pressSet(x, x === b)); }; });
  $('printCap').onclick = () => { printCap = !printCap; swSet($('printCap'), printCap); };
  $('printNo').onclick = () => $('printDlg').classList.remove('show');
  $('printGo').onclick = () => {
    $('printDlg').classList.remove('show');
    const area = $('printArea');
    area.innerHTML = '';
    const sheet = document.createElement('div'); sheet.className = 'p-sheet n' + printN;
    const svgStr = R.svg(lastQR, designOf(cur)).svg;
    for (let i = 0; i < printN; i++) {
      const c = document.createElement('div'); c.className = 'p-cell';
      c.innerHTML = svgStr;
      if (printCap && !(cur.design.caption || '').trim()) { const n = document.createElement('div'); n.textContent = displayName(cur); c.append(n); }
      sheet.append(c);
    }
    area.append(sheet);
    setTimeout(() => { window.print(); }, 50);
  };
  window.addEventListener('afterprint', () => { $('printArea').innerHTML = ''; });

  // ── Toast & confirm ─────────────────────────────────────────────────────────────────────────────────
  let toastTimer = null;
  function toast(text, err) {
    // el aviso es una región aria-live: el texto se pone ya visible, porque los lectores de pantalla no
    // anuncian cambios en una región oculta (display: none)
    $('toast').classList.toggle('err', !!err);
    $('toast').classList.add('show');
    $('toastTxt').textContent = '';
    requestAnimationFrame(() => { $('toastTxt').textContent = text; });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3500);
  }
  function confirmBox(text, onYes) {
    $('confirmTxt').textContent = text;
    $('confirmDlg').classList.add('show');
    $('confirmNo').onclick = () => $('confirmDlg').classList.remove('show');
    $('confirmYes').onclick = () => { $('confirmDlg').classList.remove('show'); onYes(); };
  }
  document.querySelectorAll('.overlay').forEach((o) => o.addEventListener('pointerdown', (e) => { if (e.target === o) o.classList.remove('show'); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.overlay.show').forEach((o) => o.classList.remove('show')); });

  // ── Top bar & sidebar actions ───────────────────────────────────────────────────────────────────────
  $('nameIn').oninput = () => { cur.name = $('nameIn').value; touch(); };
  $('newBtn').onclick = () => open(newItem(cur ? cur.type : 'url'));
  // «X» → «X (2)», y duplicar «X (2)» da «X (3)» (no «X (2) (2)»): el primer número libre entre los QR del usuario
  function copyName(name) {
    const base = name.replace(/\s*\((\d+)\)$/, '');
    const used = new Set(me().items.map((it) => displayName(it)));
    let n = 2;
    while (used.has(base + ' (' + n + ')')) n++;
    return base + ' (' + n + ')';
  }
  $('dupBtn').onclick = () => {
    if (!cur || !inList(cur)) return;
    const c = JSON.parse(JSON.stringify(cur));
    c.id = newId(); c.created = c.updated = Date.now();
    c.name = copyName(displayName(cur));
    me().items.unshift(c);
    save(); open(c);
  };
  $('delBtn').onclick = () => {
    if (!cur) return;
    if (!inList(cur)) { open(newItem(cur.type)); return; }
    confirmBox(t('confirmDelete', { n: displayName(cur) }), () => {
      const items = me().items, i = items.indexOf(cur);
      items.splice(i, 1);
      save(true);
      open(items[Math.min(i, items.length - 1)] || newItem(cur.type));
    });
  };
  $('search').oninput = renderList;
  document.querySelector('#setSec .sec-h').onclick = () => $('setSec').classList.toggle('closed');
  document.querySelectorAll('#themeSeg button').forEach((b) => { b.onclick = () => { settings().theme = b.dataset.v; renderSettings(); applyTheme(); save(); }; });
  function renderSettings() {
    document.querySelectorAll('#themeSeg button').forEach((b) => pressSet(b, b.dataset.v === settings().theme));
    const size = +settings().size || 1024;
    sizeMenu.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.v === size));
    $('sizeVal').textContent = size;
  }

  // ── Layout: three zones, two zones (tabbed panel + QR) or stacked, by the width actually available ──────
  const app = $('app'), main = $('main');
  const phone = matchMedia('(max-width: 760px)');
  let mode = '', tab = 'style';
  function setTab(name) {
    if (name === 'content' && mode === 'wide') name = settings().tab && settings().tab !== 'content' ? settings().tab : 'style';
    tab = name;
    document.querySelectorAll('#tabs button').forEach((b) => { const on = b.dataset.tab === name; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    document.querySelectorAll('.pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === name));
    const titles = { content: 'content', style: 'presets', colors: 'colors', shapes: 'shapes', logo: 'logo', text: 'textMargin', ecc: 'ecc' };
    $('paneTitle').textContent = t(titles[name]);
    $('resetDesign').hidden = name === 'content';
    $('paneHead').hidden = name === 'content';
  }
  const pickTab = (name) => { setTab(name); if (DB) { settings().tab = tab; save(); } };
  document.querySelectorAll('#tabs button').forEach((b) => {
    const pane = document.querySelector('.pane[data-pane="' + b.dataset.tab + '"]');
    b.setAttribute('role', 'tab'); b.type = 'button'; b.id = 'tab-' + b.dataset.tab;
    if (pane) { if (!pane.id) pane.id = 'pane-' + b.dataset.tab; pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', b.id); b.setAttribute('aria-controls', pane.id); }
    b.onclick = () => pickTab(b.dataset.tab);
  });
  // Flechas, Inicio y Fin mueven entre pestañas (las ocultas, como «Contenido» en ventana ancha, se saltan)
  $('tabs').addEventListener('keydown', (e) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (keys.indexOf(e.key) < 0) return;
    const tabs = [...document.querySelectorAll('#tabs button')].filter((b) => b.offsetParent !== null);
    if (!tabs.length) return;
    let i = tabs.indexOf(document.activeElement);
    if (i < 0) i = Math.max(0, tabs.findIndex((b) => b.dataset.tab === tab));
    const rtl = document.documentElement.dir === 'rtl';
    if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = tabs.length - 1;
    else i = (i + ((e.key === 'ArrowRight') !== rtl ? 1 : -1) + tabs.length) % tabs.length;
    e.preventDefault();
    pickTab(tabs[i].dataset.tab);
    tabs[i].focus();
  });
  function layout() {
    const w = main.clientWidth;
    const m = w >= 980 ? 'wide' : w >= 620 ? 'mid' : 'narrow';
    app.classList.toggle('compact', w < 860);
    app.classList.toggle('tiny', w < 520);
    if (m === mode) return;
    const was = mode;
    mode = m;
    app.classList.remove('wide', 'mid', 'narrow');
    app.classList.add(m);
    const body = $('contentBody');
    if (m === 'wide') { $('contentZone').append(body); if (tab === 'content' || !was) setTab('content'); }
    else { $('contentPane').append(body); if (was === 'wide' || !was) setTab('content'); }
  }
  new ResizeObserver(layout).observe(main);

  // Sidebar: folded to thumbnails on wide windows, a drawer on phones
  const openDrawer = () => app.classList.add('drawer');
  const closeDrawer = () => app.classList.remove('drawer');
  function renderSide() {
    const slim = !phone.matches && !!settings().slim;
    app.classList.toggle('slim', slim);
    const k = phone.matches ? 'menu' : slim ? 'expand' : 'collapse';
    $('sideBtn').title = t(k); $('sideBtn').setAttribute('aria-label', t(k));
  }
  $('sideBtn').onclick = () => {
    if (phone.matches) { openDrawer(); return; }
    settings().slim = !settings().slim; save(); renderSide();
  };
  phone.addEventListener('change', () => { closeDrawer(); renderSide(); });
  $('drawerClose').onclick = closeDrawer;
  $('main').addEventListener('pointerdown', (e) => { if (!e.target.closest('#sideBtn')) closeDrawer(); });
  // In the folded strip, the settings button unfolds the list first
  document.querySelector('#setSec .sec-h').addEventListener('click', () => {
    if (app.classList.contains('slim')) { settings().slim = false; save(); renderSide(); $('setSec').classList.remove('closed'); }
  });

  function renderUser() {
    $('userName').textContent = USER.name || t('appName');
    const av = $('avatar');
    if (USER.color) { av.style.background = USER.color; av.style.color = '#fff'; }
    av.textContent = (USER.name || 'QR').slice(0, 1).toUpperCase();
    if (USER.photo && USER.id) av.innerHTML = '<img alt="" src="/api/users/' + encodeURIComponent(USER.id) + '/avatar">';
  }

  document.querySelectorAll('.sw').forEach((b) => { b.setAttribute('role', 'switch'); if (!b.hasAttribute('aria-checked')) b.setAttribute('aria-checked', 'false'); });

  // ── Start ───────────────────────────────────────────────────────────────────────────────────────────
  (async function init() {
    applyTexts();
    await Promise.all([loadDB(), loadUser(), probeContacts()]);
    applyTheme();
    $('storeNote').hidden = storeMode !== 'local';
    renderUser();
    buildDesignStatic();
    applyTexts();
    renderSettings();
    renderSide();
    layout();
    setTab(mode === 'wide' ? 'content' : tab);
    const u = me();
    open(u.items.find((x) => x.id === u.current) || u.items[0] || newItem('url'));
  })();
})();
