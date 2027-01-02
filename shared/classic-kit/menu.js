/* Classic Games — menú común: portada, nueva partida, estadísticas, ajustes y cómo se juega. MIT.
 * No guarda nada ni duplica la lógica del juego: muda a sus pantallas los controles que ya existen en panel.html (con
 * sus manejadores) y llama a los ganchos que le pasa app.js. Los textos de cada juego están en menu-i18n.js.
 * Se edita en shared/classic-kit y se copia con tools/sync_classic_kit.py. */
(function () {
  'use strict';
  const TX = {
    en: { cont: 'Continue', how: 'How to play', back: 'Back', start: 'Start', menu: 'Menu', full: 'Full screen', fullOff: 'Exit full screen', codeH: 'Got a code from someone? Play the very same board.', replace: 'Replaces your unfinished game.' },
    es: { cont: 'Continuar', how: 'Cómo se juega', back: 'Volver', start: 'Empezar', menu: 'Menú', full: 'Pantalla completa', fullOff: 'Salir de pantalla completa', codeH: '¿Te han pasado un código? Juega exactamente el mismo tablero.', replace: 'Sustituye la partida que tienes a medias.' },
    fr: { cont: 'Continuer', how: 'Comment jouer', back: 'Retour', start: 'Commencer', menu: 'Menu', full: 'Plein écran', fullOff: 'Quitter le plein écran', codeH: 'On vous a donné un code ? Jouez exactement la même grille.', replace: 'Remplace votre partie en cours.' },
    pt: { cont: 'Continuar', how: 'Como se joga', back: 'Voltar', start: 'Começar', menu: 'Menu', full: 'Ecrã inteiro', fullOff: 'Sair do ecrã inteiro', codeH: 'Deram-te um código? Joga exatamente o mesmo tabuleiro.', replace: 'Substitui o jogo que tens a meio.' },
    it: { cont: 'Continua', how: 'Come si gioca', back: 'Indietro', start: 'Inizia', menu: 'Menu', full: 'Schermo intero', fullOff: 'Esci da schermo intero', codeH: 'Ti hanno dato un codice? Gioca esattamente la stessa griglia.', replace: 'Sostituisce la partita in corso.' },
    de: { cont: 'Weiter', how: 'So wird gespielt', back: 'Zurück', start: 'Starten', menu: 'Menü', full: 'Vollbild', fullOff: 'Vollbild beenden', codeH: 'Hast du einen Code bekommen? Spiele genau dasselbe Rätsel.', replace: 'Ersetzt dein angefangenes Spiel.' },
    zh: { cont: '继续', how: '玩法说明', back: '返回', start: '开始', menu: '菜单', full: '全屏', fullOff: '退出全屏', codeH: '别人给了你代码？可以玩完全相同的一局。', replace: '将替换你未完成的对局。' },
    hi: { cont: 'जारी रखें', how: 'कैसे खेलें', back: 'वापस', start: 'शुरू करें', menu: 'मेनू', full: 'पूर्ण स्क्रीन', fullOff: 'पूर्ण स्क्रीन से बाहर', codeH: 'किसी ने कोड दिया है? बिल्कुल वही बोर्ड खेलें।', replace: 'यह आपके अधूरे खेल की जगह लेगा।' },
    ar: { cont: 'متابعة', how: 'طريقة اللعب', back: 'رجوع', start: 'ابدأ', menu: 'القائمة', full: 'ملء الشاشة', fullOff: 'إنهاء ملء الشاشة', codeH: 'هل أعطاك أحد رمزًا؟ العب اللوحة نفسها تمامًا.', replace: 'ستحل محل لعبتك غير المكتملة.' },
    ru: { cont: 'Продолжить', how: 'Как играть', back: 'Назад', start: 'Начать', menu: 'Меню', full: 'Во весь экран', fullOff: 'Выйти из полного экрана', codeH: 'Вам дали код? Сыграйте точно на таком же поле.', replace: 'Заменит вашу незаконченную игру.' },
  };
  const $ = (s, r) => (r || document).querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

  // Dibujos de los niveles
  const ART = {
    grid(R, C, dots) {
      const u = Math.min(150 / C, 80 / R), w = C * u, h = R * u, x0 = (160 - w) / 2, y0 = (84 - h) / 2;
      let s = '';
      if (dots) { for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) s += `<circle cx="${x0 + c * u}" cy="${y0 + r * u}" r="${Math.max(1, u * 0.12)}" fill="#55565c"/>`; } else {
        for (let r = 1; r < R; r++) s += `<path d="M${x0} ${y0 + r * u}h${w}" stroke="#a5a6ac" stroke-width=".7"/>`;
        for (let c = 1; c < C; c++) s += `<path d="M${x0 + c * u} ${y0}v${h}" stroke="#a5a6ac" stroke-width=".7"/>`;
        s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#2b2b2f" stroke-width="2"/>`;
      }
      return `<svg viewBox="-2 -2 164 88" aria-hidden="true">${s}</svg>`;
    },
    bars: (k, n) => `<svg viewBox="0 0 64 56" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<rect x="${i * 8}" y="${44 - i * 5.4}" width="6" height="${12 + i * 5.4}" rx="1.5" fill="${i < k ? '#2b2b2f' : '#cfd0d5'}"/>`).join('')}</svg>`,
    piece: (id) => `<svg class="pc" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`,
  };

  let H = null, root = null, page = 'home', T = TX.en, GT = null, shown = false, lastFocus = {};
  const pages = {};

  function button(cls, text, fn) { const b = el('button', 'cg-b ' + cls, text); b.type = 'button'; b.onclick = fn; return b; }

  function buildHome() {
    const p = el('div', 'cg-home'), m = el('div', 'cg-menu');
    const h1 = el('h1', 'cg-logo'); h1.append(el('small', '', 'Classic Games'), el('span', '', GT.name));
    m.append(h1, el('p', 'cg-tag', GT.tag));
    p.cont = button('go1', T.cont, resume); p.contSub = el('small'); p.cont.append(p.contSub);
    p.neu = button('', H.t('newGame'), () => go('new'));
    p.full = button('sm exit', T.full, () => fsSet(!fsOn));
    m.append(p.cont, p.neu, button('', H.t('myStats'), () => go('stats')), button('', H.t('settings'), () => go('set')), button('', T.how, () => go('how')), p.full);
    m.append($('.side .user'));
    p.append(m);
    return p;
  }
  function frame(title) {
    const p = el('div', 'cg-page'), h = el('div', 'cg-head'), b = el('div', 'cg-body');
    p.in = el('div', 'cg-in');
    h.append(button('sm', T.back, () => go('home')), el('h2', '', title));
    b.append(p.in); p.append(h, b);
    return p;
  }
  const panel = (title) => { const d = el('div', 'cg-pan'); if (title) d.append(el('h3', '', title)); return d; };

  function buildNew() {
    const p = frame(H.t('newGame')), box = el('div', 'cg-lvls' + (H.rows ? ' row' : ''));
    box.style.setProperty('--n', H.cols);
    p.lv = H.levels.map((L, i) => {
      const b = el('button', 'cg-lv'), d = el('div'); b.type = 'button';
      b.innerHTML = L.art;
      d.append(el('b', '', L.name)); if (L.sub) d.append(el('em', '', L.sub)); if (L.desc) d.append(el('i', '', L.desc));
      b.append(d);
      b.onclick = () => { document.querySelectorAll('#levels .lvl')[i].click(); syncNew(); };
      box.append(b);
      return b;
    });
    const two = el('div', 'cg-two'), now = panel(H.t('thisGame'));
    for (const r of H.now) {
      if (r.label) { const o = el('div', 'opt'); o.append(el('span', '', r.label), r.node); now.append(o); continue; }
      const help = r.node.nextElementSibling;
      now.append(r.node); if (help && help.classList.contains('help')) now.append(help);
    }
    two.append(now);
    if ($('#codeForm')) { const c = panel(H.t('codeLabel')); const h = el('div', 'help', T.codeH); h.style.marginTop = '0'; c.append(h, $('#codeForm'), $('#codeErr')); two.append(c); }
    p.in.append(box, two);
    const f = el('div', 'cg-foot'), tx = el('div');
    p.sum = el('b'); p.warn = el('small', '', T.replace); tx.append(p.sum, p.warn);
    p.main = button('go1', T.start, () => $(H.startBtn).click());
    f.append(tx, p.main); p.append(f);
    return p;
  }
  function syncNew() {
    const p = pages.new;
    document.querySelectorAll('#levels .lvl').forEach((b, i) => {
      const on = b.classList.contains('on'), L = H.levels[i];
      p.lv[i].classList.toggle('on', on); p.lv[i].setAttribute('aria-pressed', String(on));
      if (on) p.sum.textContent = L.name + (L.sub ? ' · ' + L.sub : '');
    });
    p.warn.hidden = !H.saved();
  }
  function buildSet() {
    const p = frame(H.t('settings')), d = panel();
    d.append(...$('#themeSeg').closest('.sec-b').children);
    p.in.append(d);
    return p;
  }
  function buildStats() { const p = frame(H.t('myStats')); p.pan = panel(); p.in.append(p.pan); return p; }
  function syncStats() {
    const s = H.stats(), tb = el('table', 'cg-t'), hd = el('thead'), bd = el('tbody'), tr = el('tr');
    tr.append(el('td')); for (const x of s.head) { const th = el('th', '', x); th.scope = 'col'; tr.append(th); }
    hd.append(tr);
    s.rows.forEach((r, i) => { const row = el('tr'), th = el('th', '', H.levels[i].name); th.scope = 'row'; row.append(th); for (const x of r) row.append(el('td', '', String(x))); bd.append(row); });
    tb.append(hd, bd); pages.stats.pan.replaceChildren(tb);
  }
  function buildHow() {
    const p = frame(T.how), d = panel(), ol = el('ol');
    for (const x of GT.how) ol.append(el('li', '', x));
    d.append(ol); if (H.keys) d.append(el('p', 'cg-keys', H.keys));
    p.in.append(d);
    return p;
  }

  function fit() { // el nombre ocupa como mucho el ancho del menú, en cualquier idioma
    const l = $('.cg-logo', root), s = l && l.querySelector('span'); if (!s || !l.clientWidth) return;
    l.style.fontSize = '';
    if (s.offsetWidth > l.clientWidth) l.style.fontSize = Math.floor(parseFloat(getComputedStyle(l).fontSize) * l.clientWidth / s.offsetWidth) + 'px';
  }
  function go(name) {
    const from = page;
    if (root.contains(document.activeElement)) lastFocus[from] = document.activeElement;
    page = name;
    for (const k in pages) pages[k].hidden = k !== name;
    if (name === 'home') {
      const line = H.saved(), h = pages.home;
      h.cont.hidden = !line; h.contSub.textContent = line || ''; h.neu.classList.toggle('go1', !line);
      fit();
    } else if (name === 'new') syncNew();
    else if (name === 'stats') syncStats();
    let f = null;
    if (name === 'home') f = from !== 'home' && lastFocus.home && lastFocus.home.isConnected && !lastFocus.home.hidden ? lastFocus.home : pages.home.cont.hidden ? pages.home.neu : pages.home.cont;
    else f = name === 'new' ? pages.new.lv.find((b) => b.classList.contains('on')) : pages[name].querySelector('.cg-head button');
    if (f) f.focus({ preventScroll: true });
  }
  function open(name) {
    if (!root) return;
    if (!shown) { shown = true; H.pause(); }
    root.hidden = false; $('#app').inert = true; $('#app').classList.remove('drawer');
    page = 'home'; lastFocus = {};
    go(name || 'home');
  }
  function hide() {
    if (!root || !shown) return;
    shown = false;
    root.hidden = true; $('#app').inert = false;
  }
  function resume() { hide(); H.resume(); }

  // Pantalla completa, como en Arcade Flow y Edu Games: dentro de Offlined la pone la ventana principal
  const inApp = window.parent !== window;
  let fsOn = false;
  function fsSet(on) {
    if (inApp) window.parent.postMessage({ action: on ? 'requestFullscreen' : 'exitFullscreen' }, location.origin);
    else if (on) { const r = document.documentElement.requestFullscreen; if (r) r.call(document.documentElement).catch(() => {}); } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  function fsState(on) { fsOn = on; if (pages.home) pages.home.full.textContent = on ? T.fullOff : T.full; }
  window.addEventListener('message', (e) => { if (inApp && e.source === window.parent && e.data && e.data.type === 'fullscreenState') fsState(!!e.data.value); });
  document.addEventListener('fullscreenchange', () => { if (!inApp) fsState(!!document.fullscreenElement); });

  // Con el menú abierto los atajos del tablero no actúan; con un diálogo encima, manda el diálogo
  window.addEventListener('keydown', (e) => {
    if (!shown || document.querySelector('.overlay.show')) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape' && page !== 'home') { e.preventDefault(); go('home'); }
  }, true);
  window.addEventListener('resize', () => { if (shown && page === 'home') fit(); });

  function mount(hooks) {
    H = hooks; T = TX[H.lang] || TX.en;
    const all = window.CG_GAME_TEXT; GT = all[H.lang] || all.en;
    document.title = 'Classic Games ' + GT.name;
    root = el('div', 'cg'); root.hidden = true;
    // el código de la partida en curso se queda en el juego, con el resto de sus datos
    const info = document.getElementById(H.infoId).closest('.sec-b'), code = $('.side .code'); if (code) info.append(code);
    const top = el('div', 'cg-top'), mb = el('button', 'btn cta', T.menu);
    mb.type = 'button'; mb.onclick = () => open('home');
    top.append(el('small', '', 'Classic Games'), el('b', '', GT.name), mb);
    const close = $('#drawerClose');
    pages.home = buildHome(); pages.new = buildNew(); pages.set = buildSet(); pages.stats = buildStats(); pages.how = buildHow();
    for (const s of document.querySelectorAll('.side .sec')) if (!s.contains(info)) s.hidden = true;
    $('.side').prepend(top); if (close) close.tabIndex = -1;
    root.append(...Object.values(pages)); document.body.append(root);
    document.body.classList.remove('cg-boot');
  }
  window.ClassicMenu = { mount, open, hide, ART, isOpen: () => shown };
})();
