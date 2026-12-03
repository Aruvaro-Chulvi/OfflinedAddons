/* ═══════════════════════════════════════════════════════════════════════════
   📡 Compartir en la red local — addon de Offlined (antes sección nativa de
   Archivos, 2026-11-24; addon desde el 2026-12-01).
   Descarga Jellyfin (servidor multimedia libre, GPL-2.0) a petición, lo
   enciende/apaga y elige qué carpetas de Media ven las teles, móviles y
   consolas de casa. Un único usuario para toda la casa, solo ver, con una clave
   numérica (PIN) por defecto desde la 1.1.0 (se puede cambiar o quitar).

   El trabajo lo hace Offlined (/api/lanshare/*, backend/features/lan_share.py):
   un addon no puede llevar código de servidor. Todo lo de Jellyfin vive en
   «Offlined Data/Jellyfin», no en el addon: desinstalarlo apaga Jellyfin y
   guarda su configuración; al volver a instalarlo, todo sigue como estaba.
   El control parental bloquea descargar, encender/apagar, cambiar carpetas y
   desinstalar (rutas en features/parental.py).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const DEVICE_TABS = [
    { id: "tv",    icon: "tv",         steps: ["tv1", "tv2", "find", "login"] },
    { id: "box",   icon: "cast",       steps: ["box1", "find", "login"] },
    { id: "phone", icon: "smartphone", steps: ["phone1", "find", "login"] },
    { id: "xbox",  icon: "gamepad-2",  steps: ["xbox1", "find", "login"] },
    { id: "web",   icon: "globe",      steps: ["web1", "login"] },
  ];
  const FOLDER_ICONS = { video: "clapperboard", music: "music", images: "image", books: "library" };
  // Nombre del usuario de la casa en cada idioma (el mismo que _LIB_NAMES de Offlined);
  // si ya está configurado, manda el de Offlined (s.user: el idioma con que se creó)
  const HOME_NAMES = { es: "Casa", en: "Home", fr: "Maison", pt: "Casa", it: "Casa", de: "Zuhause", zh: "家庭", hi: "घर", ar: "المنزل", ru: "Дом" };

  const LANG = (() => {
    const l = (new URLSearchParams(location.search).get("lang") || "en").slice(0, 2).toLowerCase();
    return TX[l] ? l : "en";
  })();
  document.documentElement.lang = LANG;
  if (LANG === "ar") document.documentElement.dir = "rtl";
  const lang = () => LANG;

  function T(k, vars) {
    let s = (TX[lang()] || TX.en)[k] ?? TX.en[k] ?? k;
    if (s.includes("{mode}")) s = s.split("{mode}").join(T("mode"));
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.split("{" + a + "}").join(b);
    return s;
  }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = n => `<svg class="lucide-icon i-${n}" aria-hidden="true"><use href="#lucide-${n}"></use></svg>`;
  const mb = b => b >= 1e9 ? (b / 1e9).toFixed(1) + " GB" : b >= 1e6 ? Math.round(b / 1e6) + " MB" : Math.max(0, Math.round(b / 1e3)) + " KB";
  const $ = id => document.getElementById(id);

  // ── Tema: Offlined avisa cuando cambia ──
  window.addEventListener("message", e => {
    if (e.origin !== location.origin) return;
    if (e.data && e.data.type === "theme") document.documentElement.setAttribute("data-theme", e.data.value === "dark" ? "dark" : "light");
  });

  // ── Aviso breve ──
  let toastT = null;
  function say(m, ms) {
    const el = $("lnsToast");
    el.textContent = String(m);
    el.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("show"), ms || 2800);
  }

  // ── Ventana de confirmación ──
  function ask({ title, message, extra, note, confirmLabel, cancelLabel, danger, input }) {
    return new Promise(resolve => {
      const back = document.createElement("div");
      back.className = "lns-dlg-back";
      back.innerHTML = `<div class="lns-dlg" role="alertdialog" aria-modal="true"><h3></h3><p></p>${note ? '<p class="lns-dlg-note"></p>' : ""}${extra ? '<p class="lns-dlg-extra"></p>' : ""}
        ${input ? '<input class="lns-dlg-input" type="text" autocomplete="off" spellcheck="false"><p class="lns-dlg-err" aria-live="polite"></p>' : ""}
        <div class="lns-dlg-btns"><button type="button" class="ui-btn ui-btn--secondary" data-a="no"></button>
        <button type="button" class="ui-btn ${danger ? "ui-btn--secondary is-danger" : "ui-btn--primary"}" data-a="yes"></button></div></div>`;
      back.querySelector("h3").textContent = title;
      back.querySelector("p").textContent = message;
      if (extra) back.querySelector(".lns-dlg-extra").textContent = extra;
      if (note) back.querySelector(".lns-dlg-note").textContent = note;
      back.querySelector('[data-a="no"]').textContent = cancelLabel || T("cancel");
      back.querySelector('[data-a="yes"]').textContent = confirmLabel;
      const field = back.querySelector(".lns-dlg-input");
      if (field) {
        field.value = input.value || "";
        if (input.inputmode) field.inputMode = input.inputmode;
        if (input.maxlength) field.maxLength = input.maxlength;
        field.setAttribute("aria-label", title);
      }
      const close = v => { back.remove(); document.removeEventListener("keydown", onKey, true); resolve(v); };
      // con campo: se devuelve el texto si es válido (input.check devuelve el error a mostrar, o "")
      const yes = () => {
        if (!field) return close(true);
        const v = field.value.trim(), err = input.check ? input.check(v) : "";
        if (err) { back.querySelector(".lns-dlg-err").textContent = err; field.focus(); return; }
        close(v);
      };
      const onKey = e => {
        if (e.key === "Escape") { e.preventDefault(); close(false); }
        else if (e.key === "Enter" && field && document.activeElement === field) { e.preventDefault(); yes(); }
      };
      back.addEventListener("click", e => {
        if (e.target === back) return close(false);
        const b = e.target.closest("button[data-a]");
        if (b) { if (b.dataset.a === "yes") yes(); else close(false); }
      });
      document.addEventListener("keydown", onKey, true);
      document.body.appendChild(back);
      if (field) { field.focus(); field.select(); } else back.querySelector('[data-a="yes"]').focus();
    });
  }

  // ── Control parental: Offlined bloquea las rutas; aquí solo se avisa antes ──
  let parental = false;
  fetch("/api/parental/status").then(r => r.json()).then(j => { parental = !!(j && j.enabled); }).catch(() => {});
  const guard = () => { if (parental) say(T("e_parental_lock"), 5000); return parental; };

  // ── Enlaces a internet: se abren en el navegador del sistema, tras avisar ──
  async function openExt(url) {
    if (!url) return;
    const ok = await ask({ title: T("extTitle"), message: T("extMsg"), extra: url, confirmLabel: T("extOpen") });
    if (ok) fetch("/api/open_url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) }).catch(() => {});
  }

  async function api(path, body) {
    const opt = body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
    const r = await fetch(`/api/lanshare/${path}`, opt);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.detail || `HTTP ${r.status}`); e.status = r.status; throw e; }
    return j;
  }
  function errText(e) {
    const raw = String(e || "");
    const code = raw.split(":")[0].trim();
    const vars = { on: T("turnOn"), repair: T("repair"), adv: T("advTitle"), addon: T("title") };
    if (TX.en["e_" + code]) return T("e_" + code, vars);
    console.warn("[lan-share]", raw);   // el detalle técnico, solo aquí
    // Jellyfin contestó con un error HTTP (JfError: «HTTP 401 …») o lo devolvió Offlined sin código
    if (/^HTTP \d{3}\b/.test(raw)) return T("e_jellyfin", vars);
    // Sin conexión (con Jellyfin o con internet): urllib, sockets de Windows, fetch del navegador
    if (/urlopen|timed? ?out|WinError|Errno|refused|reset by peer|getaddrinfo|Connection|Failed to fetch|NetworkError|Load failed|SSL/i.test(raw)) return T("e_network", vars);
    return T("e_generic", { msg: raw });
  }

  // ── Estado de la vista ──
  const ui = { timer: null, st: null, info: null, lastErr: null, sig: "", tab: "tv", openDetails: new Set(), openedAt: null, first: true };
  try { ui.tab = localStorage.getItem("lnsTab") || "tv"; } catch {}

  function qrSvg(text) {
    if (typeof qrcode !== "function" || !text) return "";
    try {
      qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
      const qr = qrcode(0, "M");
      qr.addData(text, "Byte");
      qr.make();
      return qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
    } catch { return ""; }
  }

  const card = (id, title, ic, body, cls = "") =>
    `<section class="lns-card ${cls}" data-card="${id}"><h3 class="lns-card-title">${icon(ic)} ${esc(title)}</h3>${body}</section>`;
  // LAN-M10: interruptores (checkbox) que los lectores de pantalla anuncian como tales
  const sw = on => `role="switch" aria-checked="${!!on}"`;
  const setSw = (el, on) => { el.checked = !!on; el.setAttribute("aria-checked", String(!!on)); };
  const details = (id, summary, body, cls = "") =>
    `<details class="lns-details ${cls}" data-det="${id}" ${ui.openDetails.has(id) ? "open" : ""}><summary>${esc(summary)}</summary><div class="lns-det-body">${body}</div></details>`;

  const progressText = job => T("ph_" + (job.phase || "connect")) +
    (job.phase === "download" && job.bytes_total ? ` · ${mb(job.bytes_done)} / ${mb(job.bytes_total)}` : "");
  // Offlined dice si se puede cancelar (descarga/instalación, o encendiéndose); uno antiguo, solo sin instalar
  const canCancel = s => { const job = s.job || {}; return "can_cancel" in job ? !!job.can_cancel : !s.installed; };

  function progressHtml(s) {
    const job = s.job || {};
    if (!job.active) return "";
    const bar = ["download", "extract"].includes(job.phase);
    return `<div class="lns-progress" role="status">
      <div class="lns-progress-label"><span class="lns-spin"></span> <span class="lns-progress-text">${esc(progressText(job))}</span></div>
      ${bar ? `<div class="lns-bar"><span style="width:${job.pct || 0}%"></span></div>` : ""}
      ${canCancel(s) ? `<div><button type="button" class="ui-btn ui-btn--secondary" data-lns="cancel">${esc(T("cancel"))}</button></div>` : ""}
    </div>`;
  }
  // Durante la descarga solo cambian el texto y la barra: se tocan en su sitio (sin repintar ni perder el foco)
  function updateProgress(s) {
    const job = s.job || {};
    if (!job.active) return;
    const txt = progressText(job);
    document.querySelectorAll(".lns-progress-text").forEach(el => { if (el.textContent !== txt) el.textContent = txt; });
    document.querySelectorAll(".lns-bar > span").forEach(el => { el.style.width = (job.pct || 0) + "%"; });
  }

  function privacyCard(user, net, pin) {
    const li = [pin ? "priv1Pin" : "priv1", net ? "privNet" : "priv2", "priv3", "priv4", "priv5", "priv6"]
      .map(k => `<li class="${k === "privNet" ? "lns-warn-li" : ""}">${esc(T(k, { user }))}</li>`).join("");
    return card("priv", T("privTitle"), "shield", `<ul class="lns-list">${li}</ul>`);
  }

  // Aviso: Offlined y Jellyfin son proyectos independientes (siempre visible)
  function disclaimerCard() {
    return `<aside class="lns-card lns-disc" role="note">
      <h3 class="lns-card-title">${icon("info")} ${esc(T("discTitle"))}</h3>
      ${["disc1", "disc2", "disc3", "disc4"].map(k => `<p class="lns-note">${esc(T(k))}</p>`).join("")}
      <p class="lns-note"><a href="#" data-lns-ext="https://jellyfin.org">jellyfin.org</a></p>
    </aside>`;
  }

  function licenseLine(s) {
    return `<p class="lns-note">${esc(T("license"))} <a href="#" data-lns-ext="${esc(s.source_url)}">${esc(T("source"))}</a></p>`;
  }

  function renderNotInstalled(s) {
    const user = HOME_NAMES[lang()] || HOME_NAMES.en;
    const hero = `<section class="lns-card lns-hero">
        <div class="lns-hero-icon">${icon("tv")}</div>
        <div class="lns-hero-main">
          <h3 class="lns-hero-title">${esc(T("heroTitle"))}</h3>
          <p class="lns-lead">${esc(T("intro"))}</p>
          ${progressHtml(s) || `<div class="lns-actions"><button type="button" class="ui-btn ui-btn--primary" data-lns="install">${icon("download")} ${esc(T("install"))}</button></div>
            <p class="lns-note">${icon("shield")} ${esc(T("installFw"))}</p>`}
          ${s.partial_bytes && !(s.job || {}).active ? `<p class="lns-note">${esc(T("partial", { n: mb(s.partial_bytes) }))}</p>` : ""}
        </div></section>`;
    const need = card("need", T("needTitle"), "list-checks",
      `<ul class="lns-list">${["need1", "need2", "need3"].map(k => `<li>${esc(T(k))}</li>`).join("")}</ul>`);
    const size = card("size", T("sizeTitle"), "package",
      `<ul class="lns-list"><li>${esc(T("size1", { dl: mb(s.approx_download), inst: mb(s.approx_installed) }))}</li><li>${esc(T("size2"))}</li></ul>${licenseLine(s)}`);
    return `${hero}${disclaimerCard()}<div class="lns-grid2">${need}${size}</div>${privacyCard(user, false, true)}`;
  }

  // Clave de «Casa»: siempre a la vista en «Conectar», con cambiar / quitar
  function pinBlock(s) {
    if (!("pin" in s)) return "";   // Offlined sin el motor de la 1.1.0
    const dis = (s.job || {}).active ? "disabled" : "";
    return `<div class="lns-pin">
        <div class="lns-pin-main">
          <div class="lns-label">${icon("key-round")} ${esc(T("pinTitle"))}</div>
          ${s.pin ? `<div class="lns-pin-val">${esc(s.pin)}</div>` : `<p class="lns-note lns-warn">${icon("triangle-alert")} ${esc(T("pinNone"))}</p>`}
          ${s.pin_pending && !s.running ? `<p class="lns-note">${esc(T("pinLater"))}</p>` : ""}
        </div>
        <div class="lns-pin-acts">
          <button type="button" class="ui-btn ui-btn--secondary" data-lns="pin-change" ${dis}>${esc(s.pin ? T("pinChange") : T("pinAdd"))}</button>
          ${s.pin ? `<button type="button" class="ui-btn ui-btn--secondary" data-lns="pin-remove" ${dis}>${esc(T("pinRemove"))}</button>` : ""}
        </div>
      </div>`;
  }

  // Aviso: Windows hay que ajustarlo (cortafuegos / red pública). Un permiso de administrador.
  function fwBlock(s) {
    const fw = s.firewall || {};
    if (fw.state !== "fix") return "";
    const net = (s.net && s.net.name) || "";
    const dis = (s.job || {}).active ? "disabled" : "";
    return `<div class="lns-alert" role="note">
        <p class="lns-alert-title">${icon("shield")} ${esc(T("fwTitle"))}</p>
        <ul>${(fw.reasons || []).map(r => `<li>${esc(T("fw_" + r, { net }))}</li>`).join("")}</ul>
        <div class="lns-actions"><button type="button" class="ui-btn ui-btn--primary" data-lns="firewall" ${dis}>${icon("shield")} ${esc(T("fwBtn"))}</button>
          <span class="lns-note">${esc(T("fwUac"))}</span></div>
      </div>`;
  }
  // Aviso: no se comparte porque esta red no es de confianza
  function heldBlock(s) {
    if (s.running || !s.enabled || !s.held || (s.job || {}).active) return "";
    const net = (s.net && s.net.name) || s.held;
    return `<div class="lns-alert" role="status">
        <p class="lns-alert-title">${icon("wifi")} ${esc(T("heldMsg", { net }))}</p>
        <div class="lns-actions"><button type="button" class="ui-btn ui-btn--secondary" data-lns="share-here">${esc(T("shareHere"))}</button></div>
      </div>`;
  }
  // ¿Encender aquí? Si la red no es de confianza, se pregunta (y se recuerda)
  async function confirmNet() {
    const n = ui.st && ui.st.net;
    if (!n || n.trusted) return true;
    return ask({ title: T("trustAskTitle", { net: n.name }), message: T("trustAsk"),
      note: n.category === "Public" ? T("trustPublic") : "", confirmLabel: T("shareHere") });
  }

  // ── LAN-M2: quién está conectado · LAN-M3: el equipo no se duerme ──
  const hms = sec => {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, x = String(sec % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
  };
  function ago(ts) {
    if (!ts) return "";
    const d = Math.max(0, Date.now() / 1000 - ts);
    let rtf;
    try { rtf = new Intl.RelativeTimeFormat(LANG, { numeric: "auto" }); } catch { return ""; }
    if (d < 60) return rtf.format(0, "second");
    if (d < 3600) return rtf.format(-Math.floor(d / 60), "minute");
    if (d < 86400) return rtf.format(-Math.floor(d / 3600), "hour");
    return rtf.format(-Math.floor(d / 86400), "day");
  }
  function sessionHtml(x, dis) {
    const p = x.playing;
    let now = `<p class="lns-note">${esc(T("whoIdle"))}</p>`;
    if (p) {
      const pct = p.dur ? Math.min(100, Math.round(p.pos * 100 / p.dur)) : 0;
      const tr = x.transcoding;
      let conv = "";
      if (tr) {
        const nums = [tr.speed ? tr.speed + "×" : "", tr.fps ? tr.fps + " fps" : ""].filter(Boolean).join(" · ");
        conv = `<p class="lns-note">${esc(T(tr.video ? "whoTrans" : "whoTransAudio"))}${nums ? ` · <span dir="ltr">${esc(nums)}</span>` : ""}</p>`
          + (tr.speed && tr.speed < 1 ? `<p class="lns-note lns-warn">${icon("triangle-alert")} ${esc(T("whoSlow"))}</p>` : "");
      } else if (p.method) {
        conv = `<p class="lns-note">${esc(T("whoDirect"))}</p>`;
      }
      now = `<div class="lns-who-now">
          <span class="lns-who-state">${icon(p.paused ? "pause" : "play")} ${esc(T(p.paused ? "whoPaused" : "whoPlaying"))}</span>
          <strong class="lns-who-title">${esc(p.title)}</strong>${p.sub ? ` <span class="lns-note">· ${esc(p.sub)}</span>` : ""}
        </div>
        ${p.dur ? `<div class="lns-who-prog"><div class="lns-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(p.title)}"><span style="width:${pct}%"></span></div>
          <span class="lns-note" dir="ltr">${hms(p.pos)} / ${hms(p.dur)}</span></div>` : ""}
        ${conv}`;
    }
    return `<li class="lns-who-item">
        <div class="lns-who-head">
          <span class="lns-who-dev">${icon("tv")} <strong>${esc(x.device || "?")}</strong></span>
          <span class="lns-note">${esc([x.app, x.app_version].filter(Boolean).join(" "))}${x.user ? " · " + esc(T("whoUser", { user: x.user })) : ""}</span>
        </div>
        ${now}
        <div class="lns-who-foot">
          <span class="lns-note">${esc(T("whoLast", { t: ago(x.last) }))}</span>
          <button type="button" class="ui-btn ui-btn--secondary" data-lns-dev="${esc(x.device_id)}" data-lns-devname="${esc(x.device)}" data-lns-online="1" ${dis}>${esc(T("whoLogout"))}</button>
        </div>
      </li>`;
  }
  function whoHtml(s) {
    const w = ui.who;
    const dis = (s.job || {}).active ? "disabled" : "";
    const awake = w ? !!w.awake : !!s.awake;
    const awakeLine = s.awake_supported
      ? `<p class="lns-note lns-awake ${awake ? "is-on" : ""}">${icon("coffee")} ${esc(T(awake ? "awakeOn" : "awakeNote"))}</p>` : "";
    if (!w) return `${awakeLine}<p class="lns-note"><span class="lns-spin"></span></p>`;
    const ses = w.sessions || [];
    const list = ses.length ? `<ul class="lns-who">${ses.map(x => sessionHtml(x, dis)).join("")}</ul>` : `<p class="lns-note">${esc(T("whoNone"))}</p>`;
    const devs = w.devices || [];
    const devList = devs.length ? `<ul class="lns-nets lns-devs">${devs.map(d => `<li>
        <span class="lns-dev-text"><strong>${esc(d.name || "?")}</strong>
          <span class="lns-note">${esc([d.app, d.user ? T("whoUser", { user: d.user }) : "", ago(d.last)].filter(Boolean).join(" · "))}${d.online ? ` · <em>${esc(T("devOnline"))}</em>` : ""}</span></span>
        <button type="button" class="ui-btn ui-btn--secondary" data-lns-dev="${esc(d.id)}" data-lns-devname="${esc(d.name)}" ${d.online ? 'data-lns-online="1"' : ""} ${dis}>${esc(T("forget"))}</button></li>`).join("")}</ul>`
      : `<p class="lns-note">${esc(T("devNone"))}</p>`;
    return awakeLine + list + details("devs", T("devTitle", { n: devs.length }), `<p class="lns-note">${esc(T("devIntro"))}</p>${devList}`);
  }
  // Se repinta solo la tarjeta, conservando el foco en su botón si lo tenía
  function updateWho() {
    const box = $("lnsWho");
    if (!box || !ui.st) return;
    const html = whoHtml(ui.st);
    if (html === ui.whoSig) return;
    ui.whoSig = html;
    const a = document.activeElement;
    const keep = a && box.contains(a) ? (a.dataset.lnsDev ? `[data-lns-dev="${CSS.escape(a.dataset.lnsDev)}"]` : a.tagName === "SUMMARY" ? "summary" : "") : "";
    box.innerHTML = html;
    if (keep) box.querySelector(keep)?.focus();
  }
  async function pollWho() {
    clearTimeout(ui.whoT);
    ui.whoT = null;
    const s = ui.st;
    if (!s || !s.running || !("awake_supported" in s) || ui.noSessions || document.hidden) { ui.who = null; return; }
    ui.whoBusy = true;
    try {
      const j = await api("sessions");
      if (j.ok) { ui.who = j; updateWho(); }
    } catch (e) {
      if (e && e.status === 404) { ui.noSessions = true; ui.whoBusy = false; render(true); return; }   // Offlined sin LAN-M2
    }
    ui.whoBusy = false;
    if (!document.hidden && ui.st && ui.st.running) ui.whoT = setTimeout(pollWho, 5000);
  }

  function renderInstalled(s) {
    const job = s.job || {};
    const user = s.user || HOME_NAMES[lang()] || HOME_NAMES.en;
    const addrs = (s.addresses || []).filter(a => !/\/\/127\./.test(a));
    const main = addrs[0] || "";

    // 1. Conectar
    let connect;
    if (!s.running) {
      const held = heldBlock(s);   // esperando una red de confianza: su aviso ya trae el botón
      const crashed = s.crashed && !job.active ? `<div class="lns-alert" role="alert">
          <p class="lns-alert-title">${icon("triangle-alert")} ${esc(errText("crashed"))}</p></div>` : "";
      connect = crashed + (held || `<p class="lns-off">${esc(job.active ? T("ph_" + (job.phase || "starting")) : T("offHint"))}</p>
        ${job.active ? "" : `<div class="lns-actions"><button type="button" class="ui-btn ui-btn--primary" data-lns="start">${icon("play")} ${esc(T("turnOn"))}</button></div>`}`);
      connect += pinBlock(s);
    } else {
      const addrBlock = addrs.length ? `<div class="lns-addr-wrap">
          <div class="lns-addr-main">
            <div class="lns-label">${esc(T("addrLabel"))}</div>
            ${addrs.map((a, i) => `<div class="lns-addr ${i ? "is-alt" : ""}"><code dir="ltr">${esc(a)}</code>
              <button type="button" class="ui-btn ui-btn--secondary lns-icon-btn" data-lns-copy="${esc(a)}" title="${esc(T("copy"))}" aria-label="${esc(T("copy"))}">${icon("copy")}</button></div>`).join("")}
          </div>
          <figure class="lns-qr">${qrSvg(main)}<figcaption>${esc(T("qrHint"))}</figcaption></figure>
        </div>` : `<p class="lns-note">${esc(T("noAddr"))}</p>`;
      // LAN-M10: pestañas accesibles (tablist/tab/tabpanel, foco móvil con flechas, Inicio y Fin)
      const dev = DEVICE_TABS.find(d => d.id === ui.tab) || DEVICE_TABS[0];
      const tabs = `<div class="lns-tabs" role="tablist" aria-label="${esc(T("tabsLabel"))}">${DEVICE_TABS.map(d => {
        const on = d.id === dev.id;
        return `<button type="button" role="tab" id="lnsTab-${d.id}" class="lns-tab ${on ? "is-sel" : ""}" aria-selected="${on}" aria-controls="lnsTabPanel" tabindex="${on ? 0 : -1}" data-lns-tab="${d.id}">${icon(d.icon)} ${esc(T("tab_" + d.id))}</button>`;
      }).join("")}</div>`;
      const steps = `<div class="lns-tabpanel" role="tabpanel" id="lnsTabPanel" aria-labelledby="lnsTab-${dev.id}" tabindex="0">
        <ol class="lns-steps">${dev.steps.map(k => `<li>${esc(T(k === "login" && s.pin ? "loginPin" : k, { user, pin: s.pin }))}</li>`).join("")}</ol></div>`;
      const netLine = s.net && s.net.trusted ? `<p class="lns-note lns-netline">${icon("wifi")} ${esc(T("netLine", { net: s.net.name }))}</p>` : "";
      connect = addrBlock + netLine + pinBlock(s) + tabs + steps;
    }
    const connectCard = card("connect", T("connectTitle"), "cast", fwBlock(s) + connect, "lns-connect");
    // LAN-M2: quién está conectado (se rellena aparte cada 5 s: ver pollWho)
    const whoCard = s.running && "awake_supported" in s && !ui.noSessions
      ? card("who", T("whoTitle"), "users", `<div id="lnsWho">${whoHtml(s)}</div>`) : "";

    // 2. Carpetas
    const sel = new Set(s.folders || []);
    const fi = (ui.info && ui.info.folders) || {};
    const tiles = (s.all_folders || []).map(k => {
      const f = fi[k];
      const count = f ? T(f.capped ? "filesMany" : "files", { n: f.files.toLocaleString(), size: mb(f.bytes) }) : T("counting");
      return `<label class="lns-folder ${sel.has(k) ? "is-on" : ""}">
        <input type="checkbox" class="lns-switch" ${sw(sel.has(k))} data-lns-folder="${esc(k)}" ${sel.has(k) ? "checked" : ""} ${job.active ? "disabled" : ""}>
        <span class="lns-folder-icon">${icon(FOLDER_ICONS[k] || "folder")}</span>
        <span class="lns-folder-text"><strong>${esc(T("f_" + k))}</strong>
          <span class="lns-folder-desc">${esc(T("f_" + k + "_d"))}</span>
          <span class="lns-folder-count">${esc(count)}</span></span>
      </label>`;
    }).join("");
    const folders = card("folders", T("foldersTitle"), "folder-open", `
      <p class="lns-note">${esc(T("foldersIntro"))}</p>
      <div class="lns-folders">${tiles}</div>
      <div class="lns-scan">
        <button type="button" class="ui-btn ui-btn--secondary" data-lns="scan" ${s.running && !job.active ? "" : "disabled"}>${icon("refresh-cw")} ${esc(T("scan"))}</button>
        <span class="lns-note">${esc(T("scanHint"))}</span>
      </div>
      <p class="lns-note lns-never">${icon("lock")} ${esc(T("never"))}</p>`);

    // 3. Privacidad · 4. Problemas
    const faq = card("faq", T("faqTitle"), "circle-help",
      [1, 2, 3, 4, 5, 6].map(i => details("q" + i, T("q" + i),
        `<p>${esc(T("a" + i))}${i === 4 && !s.internet_meta ? " " + esc(T("a4b")) : ""}${i === 1 ? " " + esc(T("a1fw", { conn: T("connectTitle") })) : ""}</p>`)).join(""));

    // 5. Avanzado
    const used = ui.info ? mb(ui.info.jellyfin_bytes) : T("counting");
    const subs = (ui.info && ui.info.video_subdirs) || [];
    const dis = job.active ? "disabled" : "";
    const sel1 = (id, cur, other) => `<select class="lns-select" data-lns-vt="${id}" ${dis}>
        <option value="">${esc(T("mvNone"))}</option>
        ${subs.filter(d => d !== other).map(d => `<option value="${esc(d)}" ${d === cur ? "selected" : ""}>${esc(d)}</option>`).join("")}</select>`;
    const typed = !!(s.movies_dir || s.shows_dir);
    const mvBlock = `<div class="lns-sub">
        <h4 class="lns-sub-title">${icon("clapperboard")} ${esc(T("mvTitle"))}</h4>
        <p class="lns-note">${esc(T("mvIntro"))}</p>
        ${subs.length || typed ? `<div class="lns-vt-row">
            <label>${esc(T("mvMovies"))} ${sel1("movies_dir", s.movies_dir, s.shows_dir)}</label>
            <label>${esc(T("mvShows"))} ${sel1("shows_dir", s.shows_dir, s.movies_dir)}</label></div>`
          : `<p class="lns-note">${esc(T("mvNoSubs"))}</p>`}
        ${typed && ui.info && ui.info.video_root_files ? `<p class="lns-note lns-warn">${icon("triangle-alert")} ${esc(T("mvRootWarn", { n: ui.info.video_root_files }))}</p>` : ""}
      </div>`;
    const netBlock = `<div class="lns-sub">
        <div class="lns-net-head">
          <h4 class="lns-sub-title">${icon("globe")} ${esc(T("netTitle"))}</h4>
          <label class="lns-net-toggle"><span>${esc(s.internet_meta ? T("netOn") : T("netOff"))}</span>
            <input type="checkbox" class="lns-switch lns-switch--inline" ${sw(s.internet_meta)} data-lns-net ${s.internet_meta ? "checked" : ""} ${dis}></label>
        </div>
        <p class="lns-note">${esc(T("netDesc"))}</p>
        <p class="lns-note">${esc(T("netNeedsTypes"))}</p>
        ${s.offline_mode ? `<p class="lns-note lns-warn">${icon("shield")} ${esc(T("netOffline"))}</p>` : ""}
        ${s.internet_meta ? `<p class="lns-note">${esc(T("netKept"))}</p>` : ""}
      </div>`;
    // LAN-S11: permitir descargar los archivos originales desde las apps (Offlined 4 con el motor de la ronda 3)
    const dlBlock = "allow_download" in s ? `<div class="lns-sub">
        <div class="lns-net-head">
          <h4 class="lns-sub-title">${icon("download")} ${esc(T("dlTitle"))}</h4>
          <label class="lns-net-toggle"><span>${esc(s.allow_download ? T("netOn") : T("netOff"))}</span>
            <input type="checkbox" class="lns-switch lns-switch--inline" ${sw(s.allow_download)} data-lns-dl ${s.allow_download ? "checked" : ""} ${dis}></label>
        </div>
        <p class="lns-note">${esc(T(s.allow_download ? "dlDescOn" : "dlDescOff", { user }))}</p>
      </div>` : "";
    const nets = s.trusted_nets || [];
    const curKey = s.net && s.net.key;
    const netsBlock = "trusted_nets" in s ? `<div class="lns-sub">
        <h4 class="lns-sub-title">${icon("wifi")} ${esc(T("trustedTitle"))}</h4>
        <p class="lns-note">${esc(T("trustedIntro"))}</p>
        ${nets.length ? `<ul class="lns-nets">${nets.map(n => `<li><span>${icon("wifi")} ${esc(n.name || "?")}${n.key === curKey ? ` · <em>${esc(T("thisNet"))}</em>` : ""}</span>
            <button type="button" class="ui-btn ui-btn--secondary" data-lns-forget="${esc(n.key)}" ${dis}>${esc(T("forget"))}</button></li>`).join("")}</ul>`
          : `<p class="lns-note">${esc(T("trustedNone"))}</p>`}
      </div>` : "";
    // Versión probada de Jellyfin: buscar y actualizar
    const upd = ui.upd;
    const updBlock = !("firewall" in s) ? "" : `<div class="lns-actions lns-upd">
        <button type="button" class="ui-btn ui-btn--secondary" data-lns="check-update" ${s.offline_mode || job.active || ui.checking ? "disabled" : ""}>${icon("refresh-cw")} ${esc(ui.checking ? T("checking") : T("checkUpdate"))}</button>
        ${upd && upd.newer ? `<span class="lns-note">${esc(T("updAvail", { v: upd.latest }))}</span>
          <button type="button" class="ui-btn ui-btn--primary" data-lns="update" ${job.active ? "disabled" : ""}>${icon("download")} ${esc(T("updateBtn"))}</button>`
          : upd ? `<span class="lns-note">${esc(T("upToDate"))}</span>` : ""}
      </div>`;
    const adv = details("adv", T("advTitle"), `
      ${netsBlock}
      ${mvBlock}
      ${netBlock}
      ${dlBlock}
      <dl class="lns-dl">
        <dt>${esc(T("version"))}</dt><dd>Jellyfin ${esc(s.version || "")}</dd>
        <dt>${esc(T("used"))}</dt><dd>${esc(used)}</dd>
        <dt>${esc(T("where"))}</dt><dd><code dir="ltr">${esc((ui.info && ui.info.data_dir) || "")}</code></dd>
      </dl>
      ${updBlock}
      ${licenseLine(s)}
      ${"pin" in s ? `<p class="lns-note">${esc(T("repairHint", { user }))}</p>` : ""}
      <div class="lns-actions">
        ${"pin" in s ? `<button type="button" class="ui-btn ui-btn--secondary" data-lns="repair" ${s.running && !job.active ? "" : "disabled"}>${icon("wrench")} ${esc(T("repair"))}</button>` : ""}
        ${s.running ? `<button type="button" class="ui-btn ui-btn--secondary" data-lns="web" title="${esc(T("openWebHint", { user }))}">${icon("external-link")} ${esc(T("openWeb"))}</button>` : ""}
        <button type="button" class="ui-btn ui-btn--secondary lns-danger" data-lns="uninstall" ${job.active ? "disabled" : ""}>${icon("trash-2")} ${esc(T("uninstall"))}</button>
      </div>`, "lns-card lns-adv");

    return `${progressHtml(s)}${connectCard}${whoCard}${folders}<div class="lns-grid2">${privacyCard(user, s.internet_meta, !!s.pin)}${faq}</div>${adv}${disclaimerCard()}`;
  }

  function renderHeader(s) {
    const job = s.job || {};
    const pill = $("lanSharePill"), acts = $("lanShareHeadActs");
    const k = !s.installed ? "" : s.running ? "on" : job.active ? "starting" : "off";
    const hsig = k + "|" + (s.installed && !job.active ? (s.running ? "stop" : "start") : "");
    if (hsig === ui.hsig) return;
    ui.hsig = hsig;
    pill.className = "lns-pill" + (k ? " is-" + k : "");
    pill.innerHTML = k ? `<span class="lns-dot"></span>${esc(T(k))}` : "";
    acts.innerHTML = s.installed && !job.active
      ? `<button type="button" class="ui-btn ui-btn--secondary" data-lns="${s.running ? "stop" : "start"}">${icon(s.running ? "square" : "play")} ${esc(s.running ? T("turnOff") : T("turnOn"))}</button>` : "";
  }

  function render(force) {
    const s = ui.st;
    if (!s) return;
    const job = s.job || {};
    // Un error de antes de abrir el panel (p. ej. de ayer) no se enseña (LAN-B10):
    // Offlined apunta su hora (error_at); uno antiguo sin ella, se da por visto al abrir
    const stale = job.error && ("error_at" in job ? job.error_at < ui.openedAt : ui.first);
    // con la hora, el mismo error repetido en otro intento también se avisa
    const errKey = job.error ? job.error + "@" + (job.error_at || "") : null;
    if (job.error && !stale && errKey !== ui.lastErr && job.error !== "cancelled") say(errText(job.error), 6000);
    ui.lastErr = errKey;
    ui.first = false;
    if (ui.updating && !job.active) { ui.updating = false; if (!job.error) say(T("updated", { v: s.version }), 6000); ui.upd = null; }
    if (ui.fwing && !job.active) { ui.fwing = false; if (!job.error) say(T("fwDone"), 5000); }
    if (ui.repairing && !job.active) { ui.repairing = false; if (!job.error) say(T("repaired", { user: s.user || "" }), 5000); }
    renderHeader(s);
    // Solo se repinta el cuerpo si algo cambió (no pierde scroll ni foco)
    // Sin el porcentaje ni los bytes: eso lo actualiza updateProgress en su sitio
    const sig = JSON.stringify([s.installed, s.running, s.folders, s.addresses, s.version, s.partial_bytes,
      job.active, job.phase, !!job.bytes_total, job.can_cancel, s.crashed, ui.tab, ui.info && ui.info.t0,
      s.internet_meta, s.offline_mode, s.movies_dir, s.shows_dir, s.pin, s.pin_pending, s.enabled, s.held,
      JSON.stringify(s.net), JSON.stringify(s.firewall), JSON.stringify(s.trusted_nets), JSON.stringify(ui.upd), ui.checking, s.allow_download]);
    if (force || sig !== ui.sig) {
      ui.sig = sig;
      const body = $("lanShareBody");
      const y = body.scrollTop;
      body.innerHTML = `<div class="lns-wrap">${s.installed ? renderInstalled(s) : renderNotInstalled(s)}</div>`;
      body.scrollTop = y;
    }
    updateProgress(s);
  }

  async function loadInfo() {
    try { ui.info = await api("folders-info"); ui.info.t0 = Date.now(); render(); } catch {}
  }

  async function refresh() {
    clearTimeout(ui.timer);
    ui.timer = null;
    try {
      const s = await api("status");
      if (ui.openedAt == null) ui.openedAt = typeof s.now === "number" ? s.now : 0;
      ui.st = s;
      render();
      if (s.running && !ui.whoT && !ui.whoBusy) pollWho();   // LAN-M2: su propio ritmo (5 s)
    } catch (e) {
      // Offlined sin el motor (anterior a la 4): /status no existe y antes giraba para siempre
      if (e && e.status === 404 && !ui.st) { noEngine(); return; }
      /* si no, Offlined reiniciándose */
    }
    if (document.hidden) return;   // con el panel oculto no se pregunta; se sigue al volver
    ui.timer = setTimeout(refresh, ui.st && ui.st.job && ui.st.job.active ? 1000 : 4000);
  }
  function noEngine() {
    $("lanShareBody").innerHTML = `<div class="lns-wrap"><section class="lns-card"><p class="lns-note lns-warn">${icon("triangle-alert")} ${esc(T("e_no_engine"))}</p></section></div>`;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { clearTimeout(ui.timer); ui.timer = null; clearTimeout(ui.whoT); ui.whoT = null; }
    else if (!ui.timer) refresh();
  });

  async function act(fn) {
    try {
      const j = await fn();
      if (j && j.ok === false && j.detail) say(errText(j.detail), 5000);
    } catch (e) { say(errText(e.message), 6000); }
    refresh();
  }

  // LAN-M10: elegir pestaña deja el foco en ella (el repintado lo quitaría)
  function selectTab(id) {
    ui.tab = id;
    try { localStorage.setItem("lnsTab", ui.tab); } catch {}
    render(true);
    $("lnsTab-" + id)?.focus();
  }
  document.addEventListener("keydown", e => {
    const tab = e.target.closest && e.target.closest("[data-lns-tab]");
    if (!tab) return;
    const ids = DEVICE_TABS.map(d => d.id);
    const i = ids.indexOf(tab.dataset.lnsTab);
    const rtl = document.documentElement.dir === "rtl";   // en árabe, la flecha derecha va hacia atrás
    let j = null;
    if (e.key === "ArrowRight") j = i + (rtl ? -1 : 1);
    else if (e.key === "ArrowLeft") j = i + (rtl ? 1 : -1);
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = ids.length - 1;
    if (j === null) return;
    e.preventDefault();
    selectTab(ids[(j + ids.length) % ids.length]);
  });

  // LAN-M2: «Cerrar sesión de este aparato» / «Olvidar»
  async function forgetDevice(btn) {
    if (guard()) return;
    const s = ui.st || {};
    const dev = btn.dataset.lnsDevname || "?", user = s.user || "";
    const online = btn.dataset.lnsOnline === "1";
    if (!await ask({ title: T(online ? "logoutAskTitle" : "forgetAskTitle", { dev }), message: T(online ? "logoutAsk" : "forgetAsk", { user }),
      note: s.pin ? "" : T("logoutNoPin", { conn: T("connectTitle") }), danger: true, confirmLabel: T(online ? "whoLogout" : "forget") })) return;
    await act(async () => { const j = await api("devices/forget", { id: btn.dataset.lnsDev }); if (j.ok) say(T(online ? "loggedOut" : "forgotten")); return j; });
    pollWho();
  }

  // ── Clics y cambios ──
  document.addEventListener("click", async e => {
    const ext = e.target.closest("[data-lns-ext]");
    if (ext) { e.preventDefault(); openExt(ext.dataset.lnsExt); return; }
    const cp = e.target.closest("[data-lns-copy]");
    if (cp) { try { await navigator.clipboard.writeText(cp.dataset.lnsCopy); say(T("copied")); } catch {} return; }
    const tab = e.target.closest("[data-lns-tab]");
    if (tab) { selectTab(tab.dataset.lnsTab); return; }
    const dv = e.target.closest("[data-lns-dev]");
    if (dv) { forgetDevice(dv); return; }
    const fg = e.target.closest("[data-lns-forget]");
    if (fg) { if (guard()) return; return act(() => api("forget-net", { key: fg.dataset.lnsForget })); }
    const b = e.target.closest("[data-lns]");
    if (!b) return;
    const a = b.dataset.lns;
    if (a === "web") {
      // Jellyfin en este equipo (127.0.0.1): no es internet, se abre sin aviso
      fetch("/api/open_url", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: (ui.st && ui.st.local_url) || "http://127.0.0.1:8096" }) }).catch(() => {});
      return;
    }
    if (a === "cancel") return act(() => api("cancel", {}));
    if (a === "scan") return act(async () => { const j = await api("scan", {}); if (j.ok) { say(T("scanned"), 4000); setTimeout(loadInfo, 3000); } return j; });
    if (guard()) return;
    if (a === "install") return act(() => api("install", { lang: lang() }));
    if (a === "start" || a === "share-here") {
      if (!await confirmNet()) return;
      return act(() => api("start", { lang: lang(), trust: true }));
    }
    if (a === "check-update") {
      ui.checking = true; render(true);
      try {
        const j = await api("check-update", {});
        if (j.ok) ui.upd = j; else say(errText(j.detail), 5000);
      } catch { say(T("e_check_failed"), 5000); }
      ui.checking = false; render(true);
      return;
    }
    if (a === "update") {
      const u = ui.upd || {};
      if (!await ask({ title: T("updAskTitle", { v: u.latest }), message: T("updAsk", { size: mb(u.size || 209e6) }), confirmLabel: T("updateBtn") })) return;
      return act(async () => { const j = await api("update", { lang: lang() }); if (j.ok) ui.updating = true; return j; });
    }
    if (a === "firewall") return act(async () => { const j = await api("firewall", {}); if (j.ok) ui.fwing = true; return j; });
    if (a === "stop") return act(() => api("stop", {}));
    if (a === "pin-change") {
      const user = (ui.st && ui.st.user) || "";
      const fresh = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
      const pin = await ask({ title: T("pinAskTitle", { user }), message: T("pinAskMsg"), confirmLabel: T("pinSave"),
        input: { value: fresh, inputmode: "numeric", maxlength: 8, check: v => /^\d{4,8}$/.test(v) ? "" : T("e_bad_pin") } });
      if (pin === false) return;
      return act(async () => { const j = await api("pin", { pin }); if (j.ok) say(T("pinSaved")); return j; });
    }
    if (a === "pin-remove") {
      if (!await ask({ title: T("pinRemove"), message: T("pinRemoveAsk"), danger: true, confirmLabel: T("pinRemove") })) return;
      return act(async () => { const j = await api("pin", { pin: "" }); if (j.ok) say(T("pinRemoved")); return j; });
    }
    if (a === "repair") {
      return act(async () => { const j = await api("repair", { lang: lang() }); if (j.ok) ui.repairing = true; return j; });
    }
    if (a === "uninstall") {
      const msg = T("uninstallAsk", { inst: mb((ui.info && ui.info.jellyfin_bytes) || (ui.st && ui.st.approx_installed) || 430e6) });
      if (!await ask({ title: T("title"), message: msg, danger: true, confirmLabel: T("uninstall") })) return;
      return act(async () => { const j = await api("uninstall", {}); if (j.ok) { say(T("uninstalled")); ui.info = null; } return j; });
    }
  });

  document.addEventListener("change", async e => {
    // «Avanzado» → Películas / Series
    const vt = e.target.closest("[data-lns-vt]");
    if (vt) {
      if (guard()) { render(true); return; }
      const pick = k => document.querySelector(`[data-lns-vt="${k}"]`)?.value || "";
      return act(() => api("video-types", { movies_dir: pick("movies_dir"), shows_dir: pick("shows_dir"), lang: lang() }))
        .then(() => setTimeout(loadInfo, 1500));
    }
    // «Avanzado» → carátulas e información de internet (aviso antes de encender)
    const net = e.target.closest("[data-lns-net]");
    if (net) {
      const on = net.checked;
      setSw(net, !on);   // hasta que se confirme
      if (guard()) return;
      if (on) {
        if (ui.st && ui.st.offline_mode) { say(T("e_offline_mode"), 6000); return; }
        if (!await ask({ title: T("netAskTitle"), message: T("netAsk"), confirmLabel: T("netConfirm") })) return;
      }
      return act(async () => {
        const j = await api("internet", { on, lang: lang() });
        if (j.ok && on && ui.st && ui.st.running) say(T("netOnToast"), 5000);
        return j;
      });
    }
    // «Avanzado» → descargar los archivos originales (LAN-S11)
    const dl = e.target.closest("[data-lns-dl]");
    if (dl) {
      const on = dl.checked;
      if (guard()) { setSw(dl, !on); return; }
      setSw(dl, on);
      return act(() => api("download-originals", { on }));
    }
    const cb = e.target.closest("[data-lns-folder]");
    if (!cb) return;
    if (guard()) { setSw(cb, !cb.checked); return; }
    setSw(cb, cb.checked);
    cb.closest(".lns-folder")?.classList.toggle("is-on", cb.checked);
    const folders = [...document.querySelectorAll("[data-lns-folder]:checked")].map(x => x.dataset.lnsFolder);
    act(() => api("folders", { folders, lang: lang() }));
  });

  // Recordar qué desplegables están abiertos entre repintados
  document.addEventListener("toggle", e => {
    const d = e.target.closest && e.target.closest("[data-det]");
    if (!d) return;
    if (d.open) ui.openDetails.add(d.dataset.det); else ui.openDetails.delete(d.dataset.det);
  }, true);

  // ── Arranque ──
  document.title = T("title");
  $("lanShareTitle").innerHTML = `${icon("tv")} ${esc(T("title"))}`;
  $("lanShareBody").innerHTML = `<div class="lns-wrap"><p class="lns-note"><span class="lns-spin"></span></p></div>`;
  refresh();
  loadInfo();
})();
