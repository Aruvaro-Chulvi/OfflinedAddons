/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — la portada: tu kart en el garaje
   Un garaje pequeño, con el mismo estilo de dibujo: tu kart girando en una
   plataforma, herramientas en la pared, neumáticos apilados y, por el
   portón abierto, el paisaje del circuito que tienes elegido.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { kartModel } from "./rc-kart.js";
import { toonify } from "./rc-toon.js";
import { backdrop } from "./rc-cards.js";

export class Garage {
  constructor(canvas) {
    this.cv = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(38, 2, 0.3, 120);
    this.run = false; this.t0 = performance.now(); this.kart = null; this.theme = null;
    const S = this.scene, L = (c) => new THREE.MeshLambertMaterial({ color: c });
    S.add(new THREE.HemisphereLight(0xfff2e0, 0x6a6a88, 1.2));
    const sun = new THREE.DirectionalLight(0xfff6e6, 1.9); sun.position.set(4, 9, 7); S.add(sun);
    // suelo de hormigón, paredes y techo
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), L(0x9a9ca2)); floor.rotation.x = -Math.PI / 2; S.add(floor);
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.25), L(0xf2c230)); stripe.rotation.x = -Math.PI / 2; stripe.position.set(0, 0.01, 2.8); S.add(stripe);
    const wallM = L(0xd9cfbf), dark = L(0x2d3034);
    // la pared del fondo, con el hueco del portón (4 piezas alrededor)
    const W = 20, H = 6.5, dw = 8.5, dh = 4.4;
    for (const [w, h, x, y] of [[(W - dw) / 2, H, -(W + dw) / 4, H / 2], [(W - dw) / 2, H, (W + dw) / 4, H / 2], [dw, H - dh, 0, dh + (H - dh) / 2]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), wallM); m.position.set(x, y, -5); S.add(m); }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.4, 0.35, 0.5), dark); lintel.position.set(0, dh, -4.9); S.add(lintel);
    for (const sg of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, dh, 0.5), dark); p.position.set(sg * (dw / 2 + 0.05), dh / 2, -4.9); S.add(p); }
    // el portón enrollado arriba
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, dw, 12).rotateZ(Math.PI / 2), L(0x8a8f98)); roll.position.set(0, dh + 0.25, -4.6); S.add(roll);
    for (const sg of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, H, 10), wallM); m.position.set(sg * 10, H / 2, 0); S.add(m); }
    // el paisaje del fondo (un dibujo, por el portón)
    this.bdMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(26, 12), this.bdMat); bd.position.set(0, 4, -12); S.add(bd);
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(dw, 7), L(0x5b6070)); apron.rotation.x = -Math.PI / 2; apron.position.set(0, 0.005, -8.5); S.add(apron);
    // la plataforma que gira
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.5, 0.22, 40), L(0x3a3d44)); plat.position.y = 0.11; S.add(plat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.06, 6, 48).rotateX(Math.PI / 2), L(0xf2c230)); ring.position.y = 0.23; S.add(ring);
    this.plat = plat;
    // la pared: panel de herramientas, estantería con neumáticos, un banderín y un cartel
    const peg = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.08), L(0x8a6a4a)); peg.position.set(-7.4, 2.6, -4.8); S.add(peg);
    const tools = [[-8.6, 2.9, 0x2f7fbf, 0.12, 1.0], [-8.0, 2.7, 0xd94a3a, 0.14, 0.8], [-7.4, 3.0, 0x6a6d74, 0.1, 1.1], [-6.8, 2.8, 0xf2c230, 0.16, 0.7], [-6.2, 2.6, 0x3aa35b, 0.12, 0.9]];
    for (const [x, y, c, w, h] of tools) { const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), L(c)); t.position.set(x, y, -4.72); S.add(t); }
    for (let k = 0; k < 4; k++) { const ty = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.2, 8, 18).rotateX(Math.PI / 2), L(0x24252c)); ty.position.set(7.6, 0.2 + k * 0.4, -3.6); S.add(ty); }
    for (let k = 0; k < 3; k++) { const ty = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.2, 8, 18).rotateX(Math.PI / 2), L(0x24252c)); ty.position.set(8.6, 0.2 + k * 0.4, -2.6); S.add(ty); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.8), L(0xd94a3a)); box.position.set(-8.4, 0.45, -3.8); S.add(box);
    const box2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 0.8), L(0xb83a2e)); box2.position.set(-8.4, 1.1, -3.8); S.add(box2);
    const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.5, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x2d3034, side: THREE.DoubleSide })); lamp.position.set(0, 6.0, 0); S.add(lamp);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c8 })); bulb.position.set(0, 5.8, 0); S.add(bulb);
    toonify(S);
    this.resize(); addEventListener("resize", () => this.resize());
  }
  resize() { const w = this.cv.clientWidth || 600, h = this.cv.clientHeight || 260; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  setKart(look) {
    const key = JSON.stringify(look); if (key === this.key) return; this.key = key;
    if (this.kart) this.scene.remove(this.kart);
    this.kart = kartModel(look); toonify(this.kart); this.kart.position.y = 0.22; this.scene.add(this.kart); this.hop = performance.now();
  }
  setTheme(theme) { if (theme === this.theme) return; this.theme = theme; const t = new THREE.CanvasTexture(backdrop(theme)); t.colorSpace = THREE.SRGBColorSpace; this.bdMat.map = t; this.bdMat.needsUpdate = true; }
  start() { if (this.run) return; this.run = true; this.resize(); const tick = () => { if (!this.run) return; this.frame(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  stop() { this.run = false; }
  frame() {
    const t = (performance.now() - this.t0) / 1000;
    this.plat.rotation.y = t * 0.5;
    if (this.kart) { this.kart.rotation.y = t * 0.5; const a = Math.min(1, (performance.now() - this.hop) / 500); this.kart.position.y = 0.22 + Math.sin(a * Math.PI) * 0.5 * (1 - a * 0.3); }
    this.cam.position.set(Math.sin(t * 0.12) * 1.2, 2.4, 7.4); this.cam.lookAt(0, 1.0, -1.2);
    this.r.render(this.scene, this.cam);
  }
}
