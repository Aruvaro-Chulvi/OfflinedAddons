/* QR Generator addon for Offlined — payload builders and SVG / PNG rendering. MIT licence. */
(function () {
  'use strict';

  // ── Payloads: what each kind of QR code contains ──────────────────────────────────────────────────
  const escWifi = (s) => String(s || '').replace(/([\\;,:"])/g, '\\$1');
  const escV = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([;,])/g, '\\$1');
  // MeCard (DoCoMo): «\ ; : ,» van con barra invertida; no admite saltos de línea, pasan a espacio
  const escM = (s) => String(s || '').replace(/\s*\r?\n\s*/g, ' ').replace(/([\\;:,])/g, '\\$1');
  const digits = (s) => String(s || '').replace(/[^\d+]/g, '');

  // ── Zona horaria del evento ──────────────────────────────────────────────────────────────────────
  // Las horas se pasan a UTC («Z») en vez de poner TZID: un TZID sin su bloque VTIMEZONE no es iCalendar
  // válido y el lector de Android (ZXing / Google Calendar) lo trata como hora flotante, y el de iOS a veces
  // también; la hora en UTC la entienden los dos y el móvil la enseña en su propia zona. Meter un
  // VTIMEZONE completo engordaría el código sin ganar nada.
  const tzFmt = new Map();
  function tzOffsetMin(tz, ms) {   // minutos que la zona va por delante de UTC en ese instante
    let f = tzFmt.get(tz);
    if (!f) {
      f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
      tzFmt.set(tz, f);
    }
    const p = {};
    for (const x of f.formatToParts(new Date(ms))) p[x.type] = +x.value;
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ms / 1000) * 1000) / 60000;
  }
  // «AAAAMMDDTHHMMSS» de reloj en esa zona → «AAAAMMDDTHHMMSSZ»; si la zona no existe se deja flotante
  function icsUtc(local, tz) {
    const m = local.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/);
    if (!m || !tz) return local;
    try {
      const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
      let t = wall - tzOffsetMin(tz, wall) * 60000;
      t = wall - tzOffsetMin(tz, t) * 60000;   // segunda vuelta: el desfase en la hora ya corregida (cambio de hora)
      return new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    } catch (_) { return local; }
  }

  // ── Pago SEPA (EPC069-12, «GiroCode») ────────────────────────────────────────────────────────────
  // Longitud del IBAN de cada país del esquema SEPA; un país que no está aquí se avisa pero no se bloquea
  const SEPA_LEN = { AD: 24, AL: 28, AT: 20, BE: 16, BG: 22, CH: 21, CY: 28, CZ: 24, DE: 22, DK: 18, EE: 20, ES: 24, FI: 18, FR: 27,
    GB: 22, GI: 23, GR: 27, HR: 21, HU: 28, IE: 22, IS: 26, IT: 27, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MD: 24, ME: 22, MK: 19,
    MT: 31, NL: 18, NO: 15, PL: 28, PT: 25, RO: 24, SE: 24, SI: 19, SK: 24, SM: 27, VA: 22 };
  const EPC_MAX_BYTES = 331;
  // resto módulo 97 con las letras como 10..35 (ISO 13616 para el IBAN, ISO 11649 para la referencia RF)
  function mod97(s) {
    let r = 0;
    for (const ch of s) {
      const d = ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch;
      for (const c of d) r = (r * 10 + (c.charCodeAt(0) - 48)) % 97;
    }
    return r;
  }
  const cleanIban = (s) => String(s || '').replace(/[\s-]/g, '').toUpperCase();
  function ibanError(raw) {
    const s = cleanIban(raw);
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return 'e_iban';
    const len = SEPA_LEN[s.slice(0, 2)];
    if (len && s.length !== len) return 'e_ibanLen';
    return mod97(s.slice(4) + s.slice(0, 4)) === 1 ? '' : 'e_iban';
  }
  const cleanRef = (s) => String(s || '').replace(/\s+/g, '').toUpperCase();
  // referencia estructurada: RF + 2 dígitos de control + hasta 21 caracteres (ISO 11649)
  const refOk = (s) => /^RF\d{2}[A-Z0-9]{1,21}$/.test(s) && mod97(s.slice(4) + s.slice(0, 4)) === 1;
  // importe: hasta 9 enteros y 2 decimales, con punto o coma → «EUR12.50»; '' sin importe, null si no vale
  function epcAmount(raw) {
    const s = String(raw == null ? '' : raw).trim().replace(/\s/g, '');
    if (!s) return '';
    const m = s.match(/^(\d{1,9})(?:[.,](\d{1,2}))?$/);
    if (!m) return null;
    const cents = +m[1] * 100 + +((m[2] || '0') + '0').slice(0, 2);
    if (cents < 1) return null;
    return 'EUR' + Math.floor(cents / 100) + '.' + String(cents % 100).padStart(2, '0');
  }
  // El texto del código; versión 002 (el BIC es opcional), juego de caracteres 1 = UTF-8, SCT. Las líneas
  // vacías del final se quitan (lo permite el estándar) y van separadas por LF.
  function epcText(f) {
    const v = (k) => String(f[k] == null ? '' : f[k]).trim();
    const ref = cleanRef(v('ref'));
    const L = ['BCD', '002', '1', 'SCT', v('bic').replace(/\s/g, '').toUpperCase(), v('payee'), cleanIban(v('iban')),
      epcAmount(v('amount')) || '', '', ref, ref ? '' : v('remit')];
    while (L.length && L[L.length - 1] === '') L.pop();
    return L.join('\n');
  }
  const utf8Len = (s) => { let n = 0; for (const ch of s) { const c = ch.codePointAt(0); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; } return n; };
  const hasPrefix = (s) => /^(\+|00)/.test(String(s || '').replace(/[\s().-]/g, ''));

  // Errores (claves de texto) que impiden hacer el código y avisos que no lo impiden
  function check(type, f) {
    f = f || {};
    const v = (k) => String(f[k] == null ? '' : f[k]).trim();
    const errors = [], warns = [];
    if (type === 'wifi' && f.security === 'WPA2-EAP' && v('ssid') && !v('identity')) errors.push('e_identity');
    if (type === 'whatsapp' && v('number') && !hasPrefix(v('number'))) warns.push('w_waPrefix');
    if (type === 'sepa') {
      if (!v('payee') || !v('iban')) return { errors, warns };   // aún vacío: no es un error
      if (v('payee').length > 70) errors.push('e_payee');
      const ie = ibanError(v('iban'));
      if (ie) errors.push(ie);
      else if (!SEPA_LEN[cleanIban(v('iban')).slice(0, 2)]) warns.push('w_ibanNonSepa');
      if (v('bic') && !/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(v('bic').replace(/\s/g, '').toUpperCase())) errors.push('e_bic');
      if (epcAmount(v('amount')) === null) errors.push('e_amount');
      if (v('ref') && v('remit')) errors.push('e_refBoth');
      else if (v('ref') && !refOk(cleanRef(v('ref')))) errors.push('e_ref');
      if (v('remit').length > 140) errors.push('e_remit');
      if (!errors.length && utf8Len(epcText(f)) > EPC_MAX_BYTES) errors.push('e_epcLong');
    }
    return { errors, warns };
  }
  // plusDay: an all-day DTEND is exclusive in iCalendar (the event ends *before* that day), so the last day
  // the person picked must become the next day or a one-day event would last nothing.
  const icsDate = (v, allDay, plusDay) => {
    if (!v) return '';
    const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
    if (!m) return '';
    if (!allDay && !m[4]) return m[1] + m[2] + m[3] + 'T090000';   // a date without time: the 09:00 the form shows
    if (allDay) {
      if (!plusDay) return m[1] + m[2] + m[3];
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + 1));
      return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
    }
    return m[1] + m[2] + m[3] + 'T' + m[4] + m[5] + '00';
  };

  const TYPES = {
    text:  { icon: 'type',     fields: ['text'] },
    url:   { icon: 'link',     fields: ['url'] },
    wifi:  { icon: 'wifi',     fields: ['ssid', 'security', 'eap', 'phase2', 'identity', 'anon', 'password', 'hidden'] },
    vcard: { icon: 'contact',  fields: ['format', 'first', 'last', 'org', 'title', 'mobile', 'phone', 'email', 'web', 'street', 'zip', 'city', 'region', 'country', 'note'] },
    email: { icon: 'mail',     fields: ['to', 'subject', 'body'] },
    phone: { icon: 'phone',    fields: ['number'] },
    sms:   { icon: 'sms',      fields: ['number', 'message'] },
    whatsapp: { icon: 'chat',  fields: ['number', 'message'] },
    geo:   { icon: 'pin',      fields: ['lat', 'lon', 'label'] },
    event: { icon: 'calendar', fields: ['summary', 'location', 'allDay', 'start', 'end', 'tz', 'description'] },
    sepa:  { icon: 'euro',     fields: ['payee', 'iban', 'bic', 'amount', 'remit', 'ref'] },
  };

  function payload(type, f) {
    f = f || {};
    const v = (k) => String(f[k] == null ? '' : f[k]).trim();
    switch (type) {
      case 'text': return String(f.text || '');
      case 'url': {
        const u = v('url');
        if (!u) return '';
        return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : 'https://' + u;
      }
      case 'wifi': {
        // Formato de facto de ZXing («WIFI:T:…;S:…;P:…;H:…;;»). Quién lo entiende:
        // · WPA / WEP / nopass: cámara de Android 10+ y de iOS 11+, y cualquier lector basado en ZXing.
        //   «WPA» también vale para redes WPA2 y WPA3 en modo de transición (WPA2+WPA3).
        // · SAE (WPA3 solo): cámara y ajustes de Android 10+ (AOSP WifiQrCode); en iOS no está garantizado.
        // · WPA2-EAP (Enterprise): solo lectores ZXing de Android (Barcode Scanner y derivados), con los
        //   campos E: (método EAP), PH2: (fase 2), I: (identidad) y A: (identidad anónima). La cámara de
        //   Android y la de iOS no configuran redes Enterprise desde un QR; los certificados no caben.
        if (!v('ssid')) return '';
        const sec = f.security || 'WPA';
        let s = 'WIFI:T:' + sec + ';S:' + escWifi(f.ssid) + ';';
        if (sec === 'WPA2-EAP') {
          if (!v('identity')) return '';
          const eap = f.eap || 'PEAP';
          s += 'E:' + eap + ';';
          if (eap !== 'PWD' && f.phase2) s += 'PH2:' + f.phase2 + ';';
          s += 'I:' + escWifi(v('identity')) + ';';
          if (v('anon') && eap !== 'PWD') s += 'A:' + escWifi(v('anon')) + ';';
        }
        if (sec !== 'nopass') s += 'P:' + escWifi(f.password) + ';';
        if (f.hidden) s += 'H:true;';
        return s + ';';
      }
      case 'vcard': {
        const first = v('first'), last = v('last');
        if (!first && !last && !v('org') && !v('mobile') && !v('phone') && !v('email')) return '';
        if (f.format === 'mecard') {
          // MeCard: menos campos (sin cargo ni tipo de teléfono) pero un QR bastante más pequeño. La
          // dirección va en un solo texto legible, como la pone el generador de ZXing: los lectores la
          // guardan tal cual, y las 7 partes con comas del DoCoMo salían como «,,Calle…».
          let s = 'MECARD:N:' + (first || last ? escM(last) + ',' + escM(first) : escM(v('org'))) + ';';
          if (v('org') && (first || last)) s += 'ORG:' + escM(v('org')) + ';';
          if (v('mobile')) s += 'TEL:' + digits(v('mobile')) + ';';
          if (v('phone')) s += 'TEL:' + digits(v('phone')) + ';';
          if (v('email')) s += 'EMAIL:' + escM(v('email')) + ';';
          if (v('web')) s += 'URL:' + escM(v('web')) + ';';
          const adr = [v('street'), [v('zip'), v('city')].filter(Boolean).join(' '), v('region'), v('country')].filter(Boolean).join(', ');
          if (adr) s += 'ADR:' + escM(adr) + ';';
          if (v('note')) s += 'NOTE:' + escM(v('note')) + ';';
          return s + ';';
        }
        const L = ['BEGIN:VCARD', 'VERSION:3.0'];
        L.push('N:' + escV(last) + ';' + escV(first) + ';;;');
        L.push('FN:' + escV([first, last].filter(Boolean).join(' ') || v('org')));
        if (v('org')) L.push('ORG:' + escV(v('org')));
        if (v('title')) L.push('TITLE:' + escV(v('title')));
        if (v('mobile')) L.push('TEL;TYPE=CELL:' + digits(v('mobile')));
        if (v('phone')) L.push('TEL;TYPE=WORK,VOICE:' + digits(v('phone')));
        if (v('email')) L.push('EMAIL:' + v('email'));
        if (v('web')) L.push('URL:' + v('web'));
        if (v('street') || v('city') || v('zip') || v('region') || v('country'))
          L.push('ADR;TYPE=HOME:;;' + [v('street'), v('city'), v('region'), v('zip'), v('country')].map(escV).join(';'));
        if (v('note')) L.push('NOTE:' + escV(v('note')));
        L.push('END:VCARD');
        return L.join('\r\n');
      }
      case 'email': {
        // RFC 6068: cada destinatario codificado (una «?», «&» o «%» en la dirección rompía el enlace; la
        // @ se deja tal cual), varios separados por comas, y los saltos de línea del cuerpo como CRLF
        const to = v('to').split(/[,;]/).map((a) => a.trim()).filter(Boolean).map((a) => encodeURIComponent(a).replace(/%40/g, '@')).join(',');
        if (!to) return '';
        const q = [];
        if (v('subject')) q.push('subject=' + encodeURIComponent(v('subject')));
        if (String(f.body || '').trim()) q.push('body=' + encodeURIComponent(String(f.body).replace(/\r\n|\r|\n/g, '\r\n')));
        return 'mailto:' + to + (q.length ? '?' + q.join('&') : '');
      }
      case 'phone': return v('number') ? 'tel:' + digits(v('number')) : '';
      case 'sms': return v('number') ? 'SMSTO:' + digits(v('number')) + ':' + String(f.message || '') : '';
      case 'whatsapp': {
        const n = digits(v('number')).replace(/^\+/, '').replace(/^00/, '');
        if (!n) return '';
        return 'https://wa.me/' + n + (String(f.message || '').trim() ? '?text=' + encodeURIComponent(String(f.message)) : '');
      }
      case 'geo': {
        const lat = parseFloat(String(f.lat).replace(',', '.')), lon = parseFloat(String(f.lon).replace(',', '.'));
        if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return '';
        const ll = +lat.toFixed(6) + ',' + +lon.toFixed(6);
        // etiqueta: «?q=lat,lon(Nombre)», la forma que entienden Google Maps y los lectores de Android;
        // los paréntesis del nombre se codifican para no cerrar la etiqueta antes de tiempo
        const label = v('label') ? encodeURIComponent(v('label')).replace(/[()!'*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()) : '';
        return 'geo:' + ll + (label ? '?q=' + ll + '(' + label + ')' : '');
      }
      case 'event': {
        if (!v('summary') || !v('start')) return '';
        const ad = !!f.allDay;
        // con zona, las horas van en UTC; «floating» (o sin zona) = hora local del móvil que lo escanee
        const tz = !ad && f.tz && f.tz !== 'floating' ? String(f.tz) : '';
        const start = tz ? icsUtc(icsDate(v('start'), ad), tz) : icsDate(v('start'), ad);
        if (!start) return '';
        const end = v('end') ? (tz ? icsUtc(icsDate(v('end'), ad, ad), tz) : icsDate(v('end'), ad, ad)) : '';
        // UID and DTSTAMP are required by RFC 5545; both come from the event itself so the code stays the same
        let h = 2166136261;
        for (const ch of v('summary') + '|' + start) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
        const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Offlined//QR//EN', 'BEGIN:VEVENT',
          'UID:' + (h >>> 0).toString(16) + '@offlined', 'DTSTAMP:' + start.slice(0, 8) + 'T000000Z', 'SUMMARY:' + escV(v('summary'))];
        L.push('DTSTART' + (ad ? ';VALUE=DATE:' : ':') + start);
        if (end && end > start) L.push('DTEND' + (ad ? ';VALUE=DATE:' : ':') + end);   // an end before the start is left out
        if (v('location')) L.push('LOCATION:' + escV(v('location')));
        if (v('description')) L.push('DESCRIPTION:' + escV(v('description')));
        L.push('END:VEVENT', 'END:VCALENDAR');
        return L.join('\r\n');
      }
      case 'sepa': {
        if (!v('payee') || !v('iban') || check(type, f).errors.length) return '';
        return epcText(f);
      }
    }
    return '';
  }

  // ── Colours ───────────────────────────────────────────────────────────────────────────────────────
  function lum(hex) {
    const m = String(hex || '').match(/^#?([0-9a-f]{6})$/i);
    if (!m) return 1;
    const n = parseInt(m[1], 16);
    return [n >> 16, (n >> 8) & 255, n & 255].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); })
      .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  }
  // → {ratio, inverted}: contrast between the darker of the dark colours and the background
  function contrast(d) {
    const bg = d.transparent ? '#ffffff' : d.bg;
    const fgs = [d.fg]; if (d.gradient) fgs.push(d.fg2); if (d.eyeColor && !d.eyeSame) fgs.push(d.eyeColor);
    const lb = lum(bg);
    let worst = Infinity, inverted = false;
    for (const c of fgs) {
      const lf = lum(c);
      if (lf > lb) inverted = true;
      const r = (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
      worst = Math.min(worst, r);
    }
    return { ratio: worst, inverted };
  }

  // ── SVG ───────────────────────────────────────────────────────────────────────────────────────────
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n3 = (x) => +x.toFixed(3);

  function rr(x, y, w, h, tl, tr, br, bl) {
    // rounded rect path, each corner its own radius
    return 'M' + n3(x + tl) + ' ' + n3(y) + 'H' + n3(x + w - tr) + (tr ? 'A' + tr + ' ' + tr + ' 0 0 1 ' + n3(x + w) + ' ' + n3(y + tr) : '') +
      'V' + n3(y + h - br) + (br ? 'A' + br + ' ' + br + ' 0 0 1 ' + n3(x + w - br) + ' ' + n3(y + h) : '') +
      'H' + n3(x + bl) + (bl ? 'A' + bl + ' ' + bl + ' 0 0 1 ' + n3(x) + ' ' + n3(y + h - bl) : '') +
      'V' + n3(y + tl) + (tl ? 'A' + tl + ' ' + tl + ' 0 0 1 ' + n3(x + tl) + ' ' + n3(y) : '') + 'Z';
  }
  // ring/eye frame (7×7 outer, 5×5 hole) and ball (3×3) for each corner style
  function eyePaths(x, y, style) {
    const R = { square: [0, 0, 0], rounded: [2, 1.2, 0.9], circle: [3.5, 2.5, 1.5], leaf: [2.6, 1.8, 1.1] }[style] || [0, 0, 0];
    const leaf = style === 'leaf';
    const c = (r, i) => (leaf && (i === 1 || i === 3) ? 0 : r);  // leaf: two opposite sharp corners
    const sq = (ox, oy, s, r) => rr(ox, oy, s, s, c(r, 0), c(r, 1), c(r, 2), c(r, 3));
    // outer + inner hole drawn with evenodd
    const frame = sq(x, y, 7, R[0]) + sq(x + 1, y + 1, 5, R[1]);
    const ball = sq(x + 2, y + 2, 3, R[2]);
    return { frame, ball };
  }

  function inEye(x, y, n) {
    return (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  }

  // Margen que admite el render (en módulos); el panel limita su control a este rango.
  const MARGIN_MIN = 0, MARGIN_MAX = 10;

  // Ancho aproximado de un texto en «em» para la fuente del pie (Segoe UI 600). No se puede medir en el
  // SVG sin un navegador, así que se estima por tipo de carácter, por lo alto para que nunca se salga.
  function textEm(s) {
    let w = 0;
    for (const ch of s) {
      const c = ch.codePointAt(0);
      if (c >= 0x1100 && (c <= 0x115f || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe4f) || (c >= 0xff00 && c <= 0xff60) || (c >= 0xffe0 && c <= 0xffe6) || c >= 0x1f300)) w += 1.0;
      else if (ch === ' ') w += 0.28;
      else if (/[ilj.,:;'!|()[\]ft]/.test(ch)) w += 0.34;
      else if (/[mwMW@%]/.test(ch)) w += 0.9;
      else if (/[A-Z0-9]/.test(ch)) w += 0.68;
      else w += 0.6;
    }
    return w;
  }
  // Parte un pie largo en dos líneas por el espacio más cercano al centro (o por la mitad si no hay espacios).
  function splitTwo(s) {
    const chars = [...s], half = textEm(s) / 2;
    let best = -1, bestD = Infinity, acc = 0;
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] === ' ') { const d = Math.abs(acc - half); if (d < bestD) { bestD = d; best = i; } }
      acc += textEm(chars[i]);
    }
    if (best > 0) return [chars.slice(0, best).join('').trim(), chars.slice(best + 1).join('').trim()];
    let i = 0; acc = 0;
    while (i < chars.length && acc + textEm(chars[i]) <= half) acc += textEm(chars[i++]);
    i = Math.max(1, i);
    return [chars.slice(0, i).join(''), chars.slice(i).join('')];
  }
  // → {lines, fs}: tamaño que cabe en el ancho W; si hace falta bajar de un mínimo legible, dos líneas.
  function captionLayout(cap, W) {
    const base = W * 0.075, minFs = W * 0.05, avail = W * 0.9;
    const one = textEm(cap);
    if (one * base <= avail) return { lines: [cap], fs: base };
    if (avail / one >= minFs) return { lines: [cap], fs: avail / one };
    const two = splitTwo(cap);
    return { lines: two, fs: Math.min(base, avail / Math.max(textEm(two[0]), textEm(two[1]))) };
  }

  // Hueco del logo en coordenadas de módulo. Nunca incluye módulos de función (buscadores, sincronismo,
  // alineación, formato, versión): sin ellos el lector no encuentra ni orienta el código.
  function logoHole(qr, d) {
    if (!d.logo || !d.logo.src) return null;
    const n = qr.size, F = qr.isFunction;
    const frac = Math.max(0.1, Math.min(0.3, d.logo.size || 0.22));
    let s = Math.round(n * frac);
    if ((s & 1) !== (n & 1)) s++;
    const p = d.logo.pad === false ? 0 : 1;
    const a = (n - s) / 2;
    const ex0 = a - p * 0.5, ex1 = a + s + p * 0.5;
    const inside = (x, y) => x + 1 > ex0 && x < ex1 && y + 1 > ex0 && y < ex1;
    const isF = (x, y) => !!(F && F[y] && F[y][x]);
    // módulos de función que caen bajo el logo: se vuelven a pintar encima para que sigan intactos
    const keep = [];
    for (let y = Math.max(0, Math.floor(ex0)); y < Math.min(n, Math.ceil(ex1)); y++)
      for (let x = Math.max(0, Math.floor(ex0)); x < Math.min(n, Math.ceil(ex1)); x++)
        if (inside(x, y) && isF(x, y)) keep.push([x, y]);
    return { a, s, ex0, ex1, keep, cut: (x, y) => inside(x, y) && !isF(x, y) };
  }

  /* qr: QREngine result. d: design. Returns {svg, w, h} in module units (w = n + 2·margin). */
  function svg(qr, d, o) {
    o = o || {};
    const n = qr.size, m = Math.max(MARGIN_MIN, Math.min(MARGIN_MAX, d.margin == null ? 4 : d.margin | 0));
    const W = n + 2 * m;
    const cap = String(d.caption || '').trim();
    const capL = cap ? captionLayout(cap, W) : null;
    const capFs = capL ? capL.fs : 0, capLh = capFs * 1.2;
    // una línea: el mismo alto de antes (1,9·fs); cada línea más suma su interlineado
    const capH = cap ? capFs * 1.9 + (capL.lines.length - 1) * capLh + (m < 2 ? capFs * 0.4 : 0) : 0;
    const H = W + capH;
    const px = o.px || 0;
    const fg = d.fg || '#000000', bg = d.bg || '#ffffff';
    const eyeCol = d.eyeSame !== false || !d.eyeColor ? null : d.eyeColor;
    const uid = 'q' + Math.random().toString(36).slice(2, 8);

    // Logo hole (module coords, centred)
    const hole = logoHole(qr, d);
    const cut = (x, y) => !!hole && hole.cut(x, y);

    const body = d.body || 'square';
    const M = qr.modules;
    const dark = (x, y) => x >= 0 && y >= 0 && x < n && y < n && M[y][x] && !inEye(x, y, n) && !cut(x, y);
    let p = '';
    for (let y = 0; y < n; y++) {
      if (body === 'square') {
        for (let x = 0; x < n; x++) {
          if (!dark(x, y)) continue;
          let e = x; while (dark(e + 1, y)) e++;
          p += 'M' + (x + m) + ' ' + (y + m) + 'h' + (e - x + 1) + 'v1h-' + (e - x + 1) + 'z';
          x = e;
        }
        continue;
      }
      for (let x = 0; x < n; x++) {
        if (!dark(x, y)) continue;
        const X = x + m, Y = y + m;
        if (body === 'dots') { p += 'M' + (X + 0.5) + ' ' + (Y + 0.09) + 'a0.41 0.41 0 1 1 0 0.82a0.41 0.41 0 1 1 0-0.82z'; continue; }
        if (body === 'thin') { p += 'M' + (X + 0.12) + ' ' + (Y + 0.12) + 'h0.76v0.76h-0.76z'; continue; }
        if (body === 'diamond') { p += 'M' + (X + 0.5) + ' ' + (Y + 0.02) + 'L' + (X + 0.98) + ' ' + (Y + 0.5) + 'L' + (X + 0.5) + ' ' + (Y + 0.98) + 'L' + (X + 0.02) + ' ' + (Y + 0.5) + 'z'; continue; }
        // rounded (fluid): round only free corners
        const up = dark(x, y - 1), dn = dark(x, y + 1), lf = dark(x - 1, y), rt = dark(x + 1, y), r = 0.5;
        p += rr(X, Y, 1, 1, !up && !lf ? r : 0, !up && !rt ? r : 0, !dn && !rt ? r : 0, !dn && !lf ? r : 0);
      }
    }

    const eyes = [[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => eyePaths(x + m, y + m, d.eyes || 'square'));
    // fill va tal cual en atributos: el color se escapa ya aquí (el degradado es una url(#id) propia)
    let defs = '', fill = esc(fg);
    if (d.gradient && d.fg2) {
      const dir = d.gradDir || 'diag';
      const g = dir === 'radial'
        ? '<radialGradient id="' + uid + 'g" gradientUnits="userSpaceOnUse" cx="' + W / 2 + '" cy="' + W / 2 + '" r="' + W * 0.6 + '">'
        : '<linearGradient id="' + uid + 'g" gradientUnits="userSpaceOnUse" x1="' + m + '" y1="' + m + '" x2="' + (dir === 'vert' ? m : m + n) + '" y2="' + (dir === 'horiz' ? m : m + n) + '">';
      defs += g + '<stop offset="0" stop-color="' + esc(fg) + '"/><stop offset="1" stop-color="' + esc(d.fg2) + '"/>' + (dir === 'radial' ? '</radialGradient>' : '</linearGradient>');
      fill = 'url(#' + uid + 'g)';
    }
    const eyeFill = eyeCol ? esc(eyeCol) : fill;

    let out = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + n3(W) + ' ' + n3(H) + '"' +
      (px ? ' width="' + px + '" height="' + Math.round((px * H) / W) + '"' : '') + (body === 'square' ? ' shape-rendering="crispEdges"' : '') + '>';
    if (defs) out += '<defs>' + defs + '</defs>';
    if (!d.transparent) out += '<rect width="' + n3(W) + '" height="' + n3(H) + '" fill="' + esc(bg) + '"/>';
    out += '<path fill="' + fill + '" d="' + p + '"/>';
    out += '<path fill="' + eyeFill + '" fill-rule="evenodd" shape-rendering="geometricPrecision" d="' + eyes.map((e) => e.frame).join('') + '"/>';
    out += '<path fill="' + eyeFill + '" shape-rendering="geometricPrecision" d="' + eyes.map((e) => e.ball).join('') + '"/>';
    if (hole) {
      const a = hole.a + m, s = hole.s;
      if (d.logo.pad !== false && !d.transparent) {
        out += '<rect x="' + n3(a - 0.25) + '" y="' + n3(a - 0.25) + '" width="' + n3(s + 0.5) + '" height="' + n3(s + 0.5) + '" rx="' + n3(s * 0.12) + '" fill="' + esc(bg) + '"/>';
      }
      const clip = d.logo.round ? ' clip-path="url(#' + uid + 'c)"' : '';
      if (d.logo.round) out += '<clipPath id="' + uid + 'c"><circle cx="' + n3(a + s / 2) + '" cy="' + n3(a + s / 2) + '" r="' + n3(s / 2) + '"/></clipPath>';
      out += '<image x="' + n3(a) + '" y="' + n3(a) + '" width="' + s + '" height="' + s + '" preserveAspectRatio="xMidYMid meet" href="' + esc(d.logo.src) + '" xlink:href="' + esc(d.logo.src) + '"' + clip + '/>';
      // módulos de función bajo el logo (alineación central desde la versión 7): encima del logo, con su fondo
      if (hole.keep.length) {
        let lp = '', dp = '';
        for (const [x, y] of hole.keep) {
          const sq = 'M' + (x + m) + ' ' + (y + m) + 'h1v1h-1z';
          if (M[y][x]) dp += sq; else lp += sq;
        }
        if (lp && !d.transparent) out += '<path fill="' + esc(bg) + '" shape-rendering="crispEdges" d="' + lp + '"/>';
        if (dp) out += '<path fill="' + fill + '" shape-rendering="crispEdges" d="' + dp + '"/>';
      }
    }
    if (cap) {
      // centro del bloque de texto en el hueco del pie; la primera línea sube medio interlineado por línea extra
      const cy = W - (m < 2 ? 0 : m * 0.45) + capH / 2 + capFs * 0.35 - (capL.lines.length - 1) * capLh / 2;
      out += '<text x="' + n3(W / 2) + '" y="' + n3(cy) + '" text-anchor="middle" font-family="Segoe UI, system-ui, -apple-system, Arial, sans-serif" font-weight="600" font-size="' + n3(capFs) + '" fill="' + esc(fg) + '">' +
        capL.lines.map((l, i) => '<tspan x="' + n3(W / 2) + '"' + (i ? ' dy="' + n3(capLh) + '"' : '') + '>' + esc(l) + '</tspan>').join('') + '</text>';
    }
    out += '</svg>';
    return { svg: out, w: W, h: H };
  }

  // SVG string → PNG Blob of `px` pixels wide
  function png(svgStr, w, h, px) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = px; c.height = Math.round((px * h) / w);
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = true;
        g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png');
      };
      img.onerror = () => reject(new Error('svg'));
      img.src = url;
    });
  }

  // Con logo se pide al menos esta versión: en las más pequeñas el hueco se come buena parte del código
  // (y en la 1 llega al sincronismo).
  const LOGO_MIN_VERSION = 4;

  window.QRRender = { TYPES, payload, check, ibanError, epcAmount, EPC_MAX_BYTES, svg, png, contrast, logoHole, captionLayout, textEm, MARGIN_MIN, MARGIN_MAX, LOGO_MIN_VERSION };
})();
