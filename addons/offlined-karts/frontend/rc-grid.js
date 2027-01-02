/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — la parrilla de salida (en la sala)
   Una escena pequeña en 3D, con el mismo estilo de dibujo: asfalto con las
   casillas pintadas, la línea de salida y el pórtico. Cada jugador que entra
   aparece con SU kart (color, casco, dorsal y pegatina que elige en el móvil)
   en su casilla y con su nombre encima; al entrar cae con un pequeño rebote
   y, si cambia algo en el móvil, el kart se rehace al momento.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { kartModel } from "./rc-kart.js";
import { toonify } from "./rc-toon.js";
import * as TX from "./rc-tex.js";

const SLOTS = 8;
const slotPos = i => [-(Math.floor(i / 2)) * 7.5 - 3, i % 2 ? -2.6 : 2.6];   // dos filas escalonadas, la primera junto a la línea

export function nameTag(name, color) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d");
  g.font = "800 58px system-ui, sans-serif"; const w = Math.min(470, g.measureText(name).width + 110);
  g.fillStyle = "rgba(20,22,28,0.82)"; g.beginPath(); g.roundRect((512 - w) / 2, 18, w, 92, 46); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc((512 - w) / 2 + 46, 64, 22, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#ffffff"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(name, (512 - w) / 2 + 82, 66, w - 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(4.6, 1.15, 1); s.renderOrder = 10;
  return s;
}

export class Grid {
  constructor(canvas) {
    this.cv = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(34, 2, 0.5, 300);
    this.slots = new Map();   // id → { g, kart, tag, key, born, i }
    this.run = false; this.t0 = performance.now();
    const S = this.scene;
    S.add(new THREE.HemisphereLight(0xd4f0ff, 0x8a90b8, 1.3));
    const sun = new THREE.DirectionalLight(0xfff6e6, 2.2); sun.position.set(-12, 22, 10); S.add(sun);
    // el asfalto, con las casillas pintadas y la línea de salida a cuadros
    const asph = new THREE.Mesh(new THREE.PlaneGeometry(60, 16), new THREE.MeshLambertMaterial({ color: 0x5b6070 })); asph.rotation.x = -Math.PI / 2; S.add(asph);
    for (const sg of [1, -1]) { const k = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.8), new THREE.MeshLambertMaterial({ color: 0xd8332a })); k.rotation.x = -Math.PI / 2; k.position.set(0, 0.01, sg * 7.6); S.add(k); }
    const white = new THREE.MeshLambertMaterial({ color: 0xf4f1e8 });
    for (let i = 0; i < SLOTS; i++) {
      const [x, z] = slotPos(i);
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 2.6), white); l.rotation.x = -Math.PI / 2; l.position.set(x + 1.9, 0.02, z); S.add(l);
      for (const sg of [1, -1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.2), white); b.rotation.x = -Math.PI / 2; b.position.set(x + 1.3, 0.02, z + sg * 1.2); S.add(b); }
    }
    const chk = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 15.2), new THREE.MeshLambertMaterial({ map: TX.checker(4) })); chk.rotation.x = -Math.PI / 2; chk.position.set(3.2, 0.02, 0); S.add(chk);
    // el pórtico
    const dark = new THREE.MeshLambertMaterial({ color: 0x2d3034 });
    for (const sg of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.4, 0.6), dark); p.position.set(3.2, 3.2, sg * 8.2); S.add(p); }
    const ban = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 17), [dark, new THREE.MeshLambertMaterial({ map: TX.banner("OFFLINED KARTS", 4) }), dark, dark, dark, dark]);
    ban.position.set(3.2, 6.1, 0); S.add(ban);
    toonify(S);
    this.resize();
    addEventListener("resize", () => this.resize());
  }
  resize() {
    const w = this.cv.clientWidth || 600, h = this.cv.clientHeight || 300;
    this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  /** La lista de jugadores: [{ id, name, color, look }] (en orden de casilla) */
  set(list) {
    const seen = new Set();
    list.slice(0, SLOTS).forEach((p, i) => {
      seen.add(p.id);
      const key = JSON.stringify([p.look, p.name, p.color]);
      let s = this.slots.get(p.id);
      if (s && s.key === key && s.i === i) return;
      if (s) this.scene.remove(s.g);
      const g = new THREE.Group(), kart = kartModel(p.look); toonify(kart); g.add(kart);
      const tag = nameTag(p.name, p.color); tag.position.set(0, 2.9, 0); g.add(tag);
      const [x, z] = slotPos(i); g.position.set(x, 0, z); this.scene.add(g);
      this.slots.set(p.id, { g, kart, tag, key, born: s && s.i === i ? s.born : performance.now(), i });
    });
    for (const [id, s] of this.slots) if (!seen.has(id)) { this.scene.remove(s.g); this.slots.delete(id); }
  }
  start() { if (this.run) return; this.run = true; this.resize(); const tick = () => { if (!this.run) return; this.frame(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  stop() { this.run = false; }
  frame() {
    const now = performance.now(), t = (now - this.t0) / 1000;
    for (const s of this.slots.values()) {
      const a = Math.min(1, (now - s.born) / 700);   // al entrar: cae y rebota
      const drop = (1 - a) * 4, bounce = a < 1 ? Math.abs(Math.sin(a * Math.PI * 2.5)) * (1 - a) * 1.2 : 0;
      s.kart.position.y = drop + bounce + Math.sin(t * 3 + s.i) * 0.03;
      s.kart.rotation.y = (1 - a) * Math.PI * 2;
    }
    // la cámara pasea un poco por delante de la parrilla
    const cx = -10, ang = Math.sin(t * 0.18) * 0.22;
    this.cam.position.set(cx + 21 * Math.cos(ang + 1.1), 8, 21 * Math.sin(ang + 1.1));
    this.cam.lookAt(cx, 1.0, 0);
    this.r.render(this.scene, this.cam);
  }
}
