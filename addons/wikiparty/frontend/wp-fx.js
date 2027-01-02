/* Edu Games Wiki Party — efectos de la tele (2026-12-19). MIT.
 * · WPFx.bg(cat, color): fondo animado muy suave con formas de la categoría (estrellas en
 *   Espacio, hojas en Seres vivos, notas en Música…). WPFx.bg(null) lo apaga.
 * · WPFx.confetti(colors): confeti a pantalla completa unos segundos.
 * Un solo lienzo detrás de todo y otro delante solo mientras hay confeti. Con «reducir
 * movimiento» del sistema no se mueve nada; con la pestaña oculta se para. */
(function (root) {
  "use strict";
  const REDUCED = !!(root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const SHAPE = { space: "star", nobel: "star", sports: "star", myth: "star", comics: "star", life: "leaf", dinos: "leaf", health: "heart",
    music: "note", film: "note", tv: "square", games: "square", history: "tri", monuments: "tri", rulers: "tri", science: "ring", inventions: "ring",
    geo: "ring", flags: "tri", cuisine: "ring", family: "heart", paintings: "square", art: "ring", anime: "star", books: "square", langs: "square" };

  let bgCv = null, bgG = null, parts = [], bgColor = "#888", bgShape = "dot", bgRaf = 0, bgOn = false;
  function bgCanvas() {
    if (bgCv) return;
    bgCv = document.createElement("canvas");
    bgCv.className = "wp-bgfx"; bgCv.setAttribute("aria-hidden", "true");
    document.body.prepend(bgCv);
    bgG = bgCv.getContext("2d");
    const fit = () => { bgCv.width = innerWidth; bgCv.height = innerHeight; };
    fit(); addEventListener("resize", fit);
  }
  function drawShape(g, s, x, y, r, rot) {
    g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
    if (s === "star") { for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); }
    else if (s === "leaf") { g.ellipse(0, 0, r * 0.55, r, 0, 0, Math.PI * 2); g.fill(); }
    else if (s === "heart") { g.moveTo(0, r * 0.7); g.bezierCurveTo(-r * 1.2, -r * 0.2, -r * 0.5, -r, 0, -r * 0.35); g.bezierCurveTo(r * 0.5, -r, r * 1.2, -r * 0.2, 0, r * 0.7); g.fill(); }
    else if (s === "note") { g.ellipse(-r * 0.3, r * 0.5, r * 0.45, r * 0.32, -0.4, 0, Math.PI * 2); g.fill(); g.fillRect(r * 0.05, -r, r * 0.16, r * 1.5); }
    else if (s === "square") { g.rect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); g.fill(); }
    else if (s === "tri") { g.moveTo(0, -r); g.lineTo(r * 0.9, r * 0.7); g.lineTo(-r * 0.9, r * 0.7); g.closePath(); g.fill(); }
    else if (s === "ring") { g.lineWidth = r * 0.25; g.arc(0, 0, r * 0.8, 0, Math.PI * 2); g.stroke(); }
    else { g.arc(0, 0, r * 0.5, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  function bgFrame() {
    bgRaf = 0;
    if (!bgOn || document.hidden) return;
    const g = bgG, W = bgCv.width, H = bgCv.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = g.strokeStyle = bgColor;
    for (const p of parts) {
      p.y -= p.v; p.x += Math.sin((p.y + p.ph) / 90) * 0.25; p.rot += p.vr;
      if (p.y < -40) { p.y = H + 40; p.x = Math.random() * W; }
      g.globalAlpha = p.a;
      drawShape(g, bgShape, p.x, p.y, p.r, p.rot);
    }
    g.globalAlpha = 1;
    bgRaf = requestAnimationFrame(bgFrame);
  }
  /** Fondo de una categoría (null: apagado). */
  function bg(cat, color) {
    if (REDUCED || document.documentElement.classList.contains("wp-contrast")) cat = null;
    if (!cat) { bgOn = false; if (bgCv) { bgG.clearRect(0, 0, bgCv.width, bgCv.height); bgCv.style.opacity = "0"; } return; }
    bgCanvas();
    bgColor = color || "#888";
    bgShape = SHAPE[cat] || "dot";
    if (!parts.length) parts = Array.from({ length: 26 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 8 + Math.random() * 18,
      v: 0.15 + Math.random() * 0.35, a: 0.05 + Math.random() * 0.07, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.006, ph: Math.random() * 500 }));
    bgCv.style.opacity = "1";
    bgOn = true;
    if (!bgRaf) bgRaf = requestAnimationFrame(bgFrame);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && bgOn && !bgRaf) bgRaf = requestAnimationFrame(bgFrame); });

  /** Confeti a pantalla completa (≈3 s). */
  function confetti(colors) {
    if (REDUCED) return;
    const cv = document.createElement("canvas");
    cv.className = "wp-confetti"; cv.setAttribute("aria-hidden", "true");
    cv.width = innerWidth; cv.height = innerHeight;
    document.body.appendChild(cv);
    const g = cv.getContext("2d"), W = cv.width, H = cv.height;
    const pal = (colors && colors.length ? colors : ["#ef8a1f", "#43a047", "#7e57c2", "#00897b", "#ec407a", "#f9a825", "#1e88e5"]);
    const P = Array.from({ length: 160 }, (_, i) => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 18, vy: -6 - Math.random() * 14,
      w: 6 + Math.random() * 8, h: 4 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: pal[i % pal.length] }));
    const t0 = performance.now();
    const step = (now) => {
      const k = (now - t0) / 1000;
      g.clearRect(0, 0, W, H);
      for (const p of P) {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.max(0, 1 - Math.max(0, k - 2.2) / 0.8);
        g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 1); g.restore();
      }
      if (k < 3) requestAnimationFrame(step); else cv.remove();
    };
    requestAnimationFrame(step);
  }
  root.WPFx = { bg, confetti };
})(window);
