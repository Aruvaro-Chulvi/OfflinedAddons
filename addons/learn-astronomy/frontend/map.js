/* Aprende Astronomía — mapa del cielo propio (d3 3.5 + canvas, sin nombres).
   Implementa la interfaz MAP del motor común. El cielo se ve "desde dentro":
   el este queda a la izquierda, así que las longitudes se reflejan (-AR). */
"use strict";

const MAP = {
  C: { focus: "#fbbf24", ok: "#4ade80", err: "#f87171", guess: "#60a5fa" },
  onPick: null, ready: false, view: "atlas", geo: null, date: null,
  focus: [], markers: [], lines: [], w: 0, h: 0, dpr: 1,
  center: [90, 10], scale: 300, _anim: null,

  init(theme) {
    const host = document.getElementById("map");
    host.innerHTML = `<canvas id="skyCanvas"></canvas><div class="sky-attr">Hipparcos · IAU · d3-celestial</div>`;
    this.canvas = host.querySelector("canvas");
    this.ctx = this.canvas.getContext("2d");
    this.proj = d3.geo.stereographic().clipAngle(120).precision(0.4);
    this.path = d3.geo.path().projection(this.proj).context(this.ctx);
    this.graticule = d3.geo.graticule().step([15, 10])();
    this._resize();
    new ResizeObserver(() => { this._resize(); this.draw(); }).observe(host);
    this._bind();
    this.ready = true;
    this.home(false);
    return Promise.resolve();
  },
  setTheme() { this.draw(); },
  _resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = window.devicePixelRatio || 1;
    this.w = Math.max(50, r.width); this.h = Math.max(50, r.height);
    this.canvas.width = this.w * this.dpr; this.canvas.height = this.h * this.dpr;
    this.canvas.style.width = this.w + "px"; this.canvas.style.height = this.h + "px";
    // al cambiar de tamaño se conserva el zoom relativo (la sección puede arrancar oculta, con tamaño 0)
    const base = Math.min(this.w, this.h) * 0.42, old = this._baseScale;
    this.scale = old ? this.scale * base / old : base;
    this._baseScale = base;
  },
  // [AR, Dec] reales ↔ coordenadas reflejadas de dibujo
  m: ([lon, lat]) => [-lon, lat],
  mg(g) {   // refleja una geometría GeoJSON
    const f = a => typeof a[0] === "number" ? [-a[0], a[1]] : a.map(f);
    const out = { type: g.type, coordinates: f(g.coordinates) };
    // reflejar invierte el sentido de los anillos: d3 tomaría cada polígono como "todo el cielo menos él"
    const fix = rings => d3.geo.area({ type: "Polygon", coordinates: rings }) > 2 * Math.PI ? rings.map(r => r.slice().reverse()) : rings;
    if (g.type === "Polygon") out.coordinates = fix(out.coordinates);
    else if (g.type === "MultiPolygon") out.coordinates = out.coordinates.map(fix);
    return out;
  },
  _applyProj() {
    this.proj.scale(this.scale).translate([this.w / 2 + (this.shiftX || 0), this.h / 2]).rotate([this.center[0], -this.center[1], 0]);
  },

  // ── Dibujo ─────────────────────────────────────────────────────────────
  draw() {
    if (!this.ctx || !ASTRO.stars.length) return;
    this._applyProj();
    const c = this.ctx, p = this.path, k = this.scale / this._baseScale;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = "#050a18"; c.fillRect(0, 0, this.w, this.h);
    c.beginPath(); p({ type: "Sphere" }); c.fillStyle = "#08122a"; c.fill();
    c.lineWidth = 0.5; c.strokeStyle = "rgba(120,150,210,.12)"; c.beginPath(); p(this.mGraticule || (this.mGraticule = this.mg(this.graticule))); c.stroke();
    // Vía Láctea (tenue)
    if (ASTRO.mw) { c.fillStyle = "rgba(170,190,255,.035)"; for (const g of ASTRO.mw) { c.beginPath(); p(g); c.fill(); } }
    // Fronteras y figuras de las constelaciones
    c.setLineDash([2, 4]); c.strokeStyle = "rgba(120,150,210,.22)"; c.lineWidth = 0.6;
    c.beginPath(); for (const cn of ASTRO.consts) p(cn.mBounds); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "rgba(140,180,255,.38)"; c.lineWidth = 1;
    c.beginPath(); for (const cn of ASTRO.consts) p(cn.mLines); c.stroke();
    // Estrellas (tamaño por magnitud, color por índice B-V)
    const lim = 3.2 + Math.min(2.8, k * 1.2);
    for (const s of ASTRO.stars) {
      if (s.mag > lim) continue;
      const xy = this._pt(s.ml); if (!xy) continue;
      const r = Math.max(0.45, (4.2 - 0.62 * s.mag) * Math.min(1.8, 0.75 + k * 0.25));
      c.fillStyle = s.col; c.beginPath(); c.arc(xy[0], xy[1], r, 0, 7); c.fill();
    }
    // Sol, Luna y planetas en su posición de ahora
    for (const b of ASTRO.solar) {
      if (!b.sky) continue;
      const xy = this._ptLL(b.ll); if (!xy) continue;
      c.fillStyle = b.color; c.beginPath(); c.arc(xy[0], xy[1], b.id === "sol" || b.id === "lun" ? 6 : 3.4, 0, 7); c.fill();
    }
    // Resaltados de la pregunta / ficha
    for (const f of this.focus) this._drawFocus(f);
    c.lineWidth = 2; c.setLineDash([5, 4]);
    for (const l of this.lines) {
      c.strokeStyle = l.color; c.beginPath();
      p({ type: "LineString", coordinates: [this.m([l.a[1], l.a[0]]), this.m([l.b[1], l.b[0]])] }); c.stroke();
    }
    c.setLineDash([]);
    // Horizonte (vista "esta noche")
    if (this.view === "tonight" && this.geo) this._drawHorizon();
    for (const mk of this.markers) this._drawMarker(mk);
  },
  // Punto en pantalla de un elemento: ll = [Dec, AR] (lat, lon), como en el resto del juego
  _ptLL(ll) { return this._pt(this.m([ll[1], ll[0]])); },
  _pt(ml) {
    const r = d3.geo.distance(ml, [-this.proj.rotate()[0], -this.proj.rotate()[1]]);
    if (r > 120 * DEG) return null;
    return this.proj(ml);
  },
  _drawFocus(f) {
    const c = this.ctx, p = this.path, it = f.item;
    c.strokeStyle = f.color; c.fillStyle = f.color;
    if (it.k === "const") {
      c.globalAlpha = 0.16; c.beginPath(); p(it.mBounds); c.fill();
      c.globalAlpha = 1; c.lineWidth = 2.5; c.beginPath(); p(it.mLines); c.stroke();
      return;
    }
    const xy = this._ptLL(it.ll); if (!xy) return;
    c.lineWidth = 2.5; c.beginPath(); c.arc(xy[0], xy[1], 11, 0, 7); c.stroke();
    c.globalAlpha = 0.25; c.beginPath(); c.arc(xy[0], xy[1], 11, 0, 7); c.fill(); c.globalAlpha = 1;
  },
  _drawMarker(mk) {
    const xy = this._pt(this.m([mk.lon, mk.lat])); if (!xy) return;
    const c = this.ctx;
    if (mk.cls === "pin") { c.font = "22px system-ui"; c.textAlign = "center"; c.fillText("📍", xy[0], xy[1] - 4); return; }
    if (mk.cls === "letter") {   // candidatas A/B/C de "Localizar sin perderse"
      // la etiqueta va arriba a la derecha, unida al punto, para no tapar la estrella
      const bx = xy[0] + 22, by = xy[1] - 22;
      c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(xy[0] + 8, xy[1] - 8); c.lineTo(bx - 9, by + 9); c.stroke();
      c.fillStyle = "#1d4ed8"; c.strokeStyle = "#fff"; c.lineWidth = 2;
      c.beginPath(); c.arc(bx, by, 13, 0, 7); c.fill(); c.stroke();
      c.font = "700 15px Segoe UI, system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff";
      c.fillText(mk.text, bx, by + 1); c.textBaseline = "alphabetic"; return;
    }
    c.font = "600 12px Segoe UI, system-ui"; c.textAlign = "center";
    const tw = c.measureText(mk.text).width + 14;
    c.fillStyle = "rgba(10,15,30,.85)"; c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1;
    c.beginPath(); c.roundRect ? c.roundRect(xy[0] - tw / 2, xy[1] - 11, tw, 22, 11) : c.rect(xy[0] - tw / 2, xy[1] - 11, tw, 22); c.fill(); c.stroke();
    c.fillStyle = "#fff"; c.fillText(mk.text, xy[0], xy[1] + 4);
  },
  _drawHorizon() {
    const c = this.ctx, p = this.path, date = this.date || new Date();
    const z = zenith(this.geo, date);
    const circle = d3.geo.circle().origin(this.m(z)).angle(90)();
    c.beginPath(); p({ type: "Sphere" }); p(circle);
    c.fillStyle = "rgba(24,32,24,.82)"; c.fill("evenodd");
    c.strokeStyle = "rgba(160,200,140,.6)"; c.lineWidth = 1.5; c.beginPath(); p(circle); c.stroke();
    c.font = "700 14px Segoe UI, system-ui"; c.textAlign = "center"; c.fillStyle = "#cfe8c0";
    for (const [az, key] of [[0, "dir_n"], [90, "dir_e"], [180, "dir_s"], [270, "dir_w"]]) {
      const eq = horToEq(3, az, this.geo, date), xy = this._pt(this.m(eq));
      if (xy) c.fillText(t(key), xy[0], xy[1]);
    }
  },

  // ── Interacción: arrastrar gira, rueda amplía, clic responde ───────────
  _bind() {
    let down = null;
    this.canvas.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, c: [...this.center], moved: false }; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener("pointermove", e => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) down.moved = true;
      if (!down.moved) return;
      const f = 57.3 / this.scale;
      this.center = [down.c[0] + dx * f, Math.max(-89, Math.min(89, down.c[1] + dy * f))];
      this._stopAnim(); this.draw();
    });
    this.canvas.addEventListener("pointerup", e => {
      if (down && !down.moved && this.onPick) {
        const r = this.canvas.getBoundingClientRect();
        const ll = this.proj.invert([e.clientX - r.left, e.clientY - r.top]);
        if (ll && isFinite(ll[0])) this.onPick(ll[1], norm180(-ll[0]));
      }
      down = null;
    });
    this.canvas.addEventListener("wheel", e => {
      e.preventDefault();
      this.scale = Math.max(this._baseScale * 0.7, Math.min(this._baseScale * 14, this.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      this._stopAnim(); this.draw();
    }, { passive: false });
    const zoomBtns = document.createElement("div");
    zoomBtns.className = "sky-zoom";
    zoomBtns.innerHTML = `<button type="button" class="icon-btn" data-z="1">+</button><button type="button" class="icon-btn" data-z="-1">−</button>`;
    zoomBtns.addEventListener("click", e => { const b = e.target.closest("[data-z]"); if (!b) return; this.animateTo(this.center, this.scale * (b.dataset.z === "1" ? 1.4 : 1 / 1.4)); });
    this.canvas.parentElement.appendChild(zoomBtns);
  },
  // Temporizador (no requestAnimationFrame): la animación termina aunque la sección esté oculta
  _stopAnim() { if (this._anim) { clearTimeout(this._anim); this._anim = null; } },
  // Centro de la vista en coordenadas de dibujo: center = [AR, Dec] reales
  animateTo(center, scale, ms = 650) {
    this._stopAnim();
    const c0 = [...this.center], s0 = this.scale, t0 = performance.now();
    const dLon = norm180(center[0] - c0[0]);
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.center = [c0[0] + dLon * e, c0[1] + (center[1] - c0[1]) * e];
      this.scale = s0 + (scale - s0) * e;
      this.draw();
      this._anim = k < 1 ? setTimeout(() => step(performance.now()), 16) : null;
    };
    this._anim = setTimeout(() => step(performance.now()), 0);
  },
  // Centrar en un punto real (AR, Dec) con un campo de visión (grados)
  lookAt(lon, lat, fovDeg) {
    const scale = Math.min(this.w, this.h) / 2 / (2 * Math.tan((fovDeg / 2) * DEG / 2));
    this.animateTo([lon, lat], Math.max(this._baseScale * 0.7, Math.min(this._baseScale * 14, scale)));
  },

  // ── Interfaz MAP del motor común ───────────────────────────────────────
  clear() { this.focus = []; this.markers = []; this.lines = []; this.draw(); },
  focusItem(item, color, add = false) { this.focus = add ? [...this.focus, { item, color }] : [{ item, color }]; this.draw(); },
  focusMany(list) { this.focus = list; this.draw(); },
  fitItem(item) {
    if (item.k === "const") return this.lookAt(item.ll[1], item.ll[0], Math.max(35, item.radius * 2.6));
    this.lookAt(item.ll[1], item.ll[0], 55);
  },
  fitPoints(points) {
    let x = 0, y = 0, z = 0;
    for (const [lat, lon] of points) { x += Math.cos(lat * DEG) * Math.cos(lon * DEG); y += Math.cos(lat * DEG) * Math.sin(lon * DEG); z += Math.sin(lat * DEG); }
    const lon = Math.atan2(y, x) / DEG, lat = Math.atan2(z, Math.hypot(x, y)) / DEG;
    let span = 0;
    for (const a of points) for (const b of points) span = Math.max(span, haversine(a[0], a[1], b[0], b[1], R_DEG));
    this.lookAt(lon, lat, Math.max(40, Math.min(170, span * 1.6)));
  },
  home() {
    if (this.view === "tonight" && this.geo) { const z = zenith(this.geo, this.date || new Date()); return this.animateTo([z[0], z[1]], this._baseScale * 0.95); }
    const sun = bodyPosition("sol");   // el cielo de esta época del año: el lado opuesto al Sol
    this.animateTo([norm180(sun[0] + 180), 10], this._baseScale);
  },
  region(f) {
    const lon = this.center[0];
    if (f === "north") this.animateTo([lon, 60], this._baseScale);
    else if (f === "south") this.animateTo([lon, -60], this._baseScale);
    else if (f === "zodiac") this.animateTo([lon, 0], this._baseScale);
    else this.home();
  },
  flyTo(lat, lon, fov = 60) { this.lookAt(lon, lat, fov); },
  addMarker(lat, lon, html, cls = "") { this.markers.push({ lat, lon, cls, text: String(html).replace(/<[^>]+>/g, "") }); this.draw(); },
  addLine(a, b, color) { this.lines.push({ a, b, color }); this.draw(); },
  nearestPoint(lat, lon, item) {
    if (item.k !== "const") return item.ll;
    let best = item.ll, bd = Infinity;
    const walk = a => { if (typeof a[0] === "number") { const d = haversine(lat, lon, a[1], a[0], R_DEG); if (d < bd) { bd = d; best = [a[1], a[0]]; } } else a.forEach(walk); };
    walk(item.lines.coordinates);
    return best;
  },
  setView(view, geo) { this.view = view; this.geo = geo || this.geo; this.proj.clipAngle(view === "tonight" ? 110 : 120); this.home(); },
};

// Horizonte → ecuatoriales: altura y azimut (desde el norte, hacia el este)
function horToEq(alt, az, geo, date = new Date()) {
  const a = alt * DEG, A = az * DEG, L = geo.lat * DEG;
  const sd = Math.sin(a) * Math.sin(L) + Math.cos(a) * Math.cos(L) * Math.cos(A);
  const dec = Math.asin(sd);
  const H = Math.atan2(-Math.sin(A) * Math.cos(a), Math.cos(L) * Math.sin(a) - Math.sin(L) * Math.cos(a) * Math.cos(A));
  return [norm180(localSiderealDeg(date, geo.lon) - H / DEG), dec / DEG];
}

// Figura SVG de una constelación (para la pregunta "¿Qué constelación es esta figura?")
function figureSVG(item, size = 190) {
  const pr = d3.geo.stereographic().rotate([item.ll[1], -item.ll[0], 0]).scale(1).translate([0, 0]);
  const segs = item.lines.coordinates.map(l => l.map(pt => pr([-pt[0], pt[1]])));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  segs.forEach(l => l.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }));
  const sc = (size - 30) / Math.max(x1 - x0, y1 - y0, 1e-6), ox = (size - (x1 - x0) * sc) / 2, oy = (size - (y1 - y0) * sc) / 2;
  const P = ([x, y]) => [((x - x0) * sc + ox).toFixed(1), ((y - y0) * sc + oy).toFixed(1)];
  const d = segs.map(l => "M" + l.map(pt => P(pt).join(",")).join("L")).join("");
  const dots = segs.flat().map(pt => { const [x, y] = P(pt); return `<circle cx="${x}" cy="${y}" r="3.2"/>`; }).join("");
  return `<svg class="figure" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><path d="${d}"/>${dots}</svg>`;
}
