/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — la presentación del circuito
   Tres planos cortos unidos por fundidos, antes de la cuenta atrás:
     1. un vuelo bajo por un tramo bonito del circuito,
     2. la parrilla vista de frente,
     3. detrás de cada kart, acercándose hasta el sitio exacto de la cámara de carrera.
   La cámara va SIEMPRE por encima del asfalto y a la altura de un kart: es el único sitio
   que está libre en todos los circuitos, así que no puede atravesar casas, árboles ni gradas.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { STEP, wrapI } from "./rc-track.js";

export const INTRO = { fly: 2.8, grid: 1.7, back: 1.7 };          // segundos de cada plano
export const INTRO_T = INTRO.fly + INTRO.grid + INTRO.back;
const FLY_H = 3.6, FLY_V = 17, FADE = 0.24;                          // altura y velocidad del vuelo; medio fundido
/** Dónde empieza el vuelo (parte del recorrido, 0–1). El resto de circuitos usa DEF */
const DEF = 0.24, SHOW = {   // elegidos mirando los 24: nunca dentro de un túnel, y con algo que ver (la noria, los toris, la cascada, el mar…)
  savanna: 0.43, port2: 0.6, canyon2: 0.46, desert: 0.84, city: 0.5, canals: 0.56, port: 0.12, city2: 0.48,
  snow: 0.3, fjord: 0.48, snow2: 0.25, mountain: 0.38, tropic2: 0.68, forest: 0.37, vineyard: 0.36, japan: 0.45,
  park: 0.51, tropic: 0.38, canyon: 0.56, jungle: 0.1, coast: 0.27, park2: 0.64, forest2: 0.38, coast2: 0.39,
};

const ease = u => u * u * (3 - 2 * u), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Punto de la línea central en la muestra f (con decimales), con el alto suavizado y `lat` metros a la izquierda */
function at(T, f, lat, out) {
  const i = Math.floor(f), u = f - i, a = wrapI(T, i), b = wrapI(T, i + 1), L = q => q[a] + (q[b] - q[a]) * u;
  let y = 0; for (let k = -4; k <= 4; k++) y += T.y[wrapI(T, i + k)] * (1 - u) + T.y[wrapI(T, i + k + 1)] * u;
  return out.set(L(T.x) - L(T.tz) * lat, y / 9, L(T.z) + L(T.tx) * lat);
}

export class Intro {
  constructor(R, el) {
    this.R = R; this.el = el; this.full = true; this.focus = new THREE.Vector3();
    const c0 = R.racers[0].cam; this.cam = new THREE.PerspectiveCamera(55, R.W / R.H, c0.near, c0.far);
    this.look = new THREE.Vector3(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3();
    const T = R.T, a = T.startIdx || 0, z = T.loop ? T.n : T.finishIdx;
    this.f0 = a + (z - a) * (SHOW[R.c.id] ?? DEF);
    this.set(0, 0);
  }
  /** Coloca la cámara en el segundo t. Devuelve false al terminar */
  set(t, dt) {
    const R = this.R, T = R.T, { fly, grid } = INTRO, cam = this.cam;
    this.full = t < fly + grid;
    this.fade(t);
    if (t < fly) {
      const f = this.f0 + t * FLY_V / STEP;
      at(T, f, 0, cam.position).y += FLY_H;
      // la mirada, a la media de varios puntos por delante: gira con suavidad en las curvas
      this.look.set(0, 0, 0); for (const d of [14, 20, 26, 32]) this.look.addScaledVector(at(T, f + d / STEP, 0, this.v), 0.25);
      this.look.y += 3.4; this.fov(56); cam.lookAt(this.look); this.focus.copy(this.look);
    } else if (this.full) {
      const u = ease((t - fly) / grid), ks = R.racers.map(p => p.kart), i = ks[0].idx, m = this.w.set(0, 0, 0);
      for (const k of ks) { m.x += k.x / ks.length; m.y += k.y / ks.length; m.z += k.z / ks.length; }
      let half = 0; for (const k of ks) half = Math.max(half, Math.hypot(k.x - m.x, k.z - m.z));
      const FOV = 40, near = Math.max(5.6, 1.5 + (half + 1.6) / (Math.tan(FOV * Math.PI / 360) * R.W / R.H)), d = near + (1 - u) * 3.5;
      at(T, i + d / STEP, clamp(T.hw[i] * 0.45, 0, 2.6) * (1 - 1.5 * u), cam.position).y += 1.5 - 0.35 * u;
      this.look.copy(m); this.look.y += 0.75; this.fov(FOV); cam.lookAt(this.look); this.focus.copy(m);
    } else {
      const u = clamp((t - fly - grid) / INTRO.back, 0, 1), f = (1 - u) ** 3;   // llega frenando, sin tirón al empezar la cuenta
      for (const p of R.racers) {
        const k = p.kart; p.chase.update(dt, k);
        // más atrás siguiendo la propia pista; en un recorrido de ida, sin pasar de la valla del principio
        const room = T.loop ? 7 : clamp(k.idx * STEP - p.chase.cp.back - 1.5, 0, 7), b = f * room / STEP;
        at(T, k.idx - b, 0, this.v).sub(at(T, k.idx, 0, this.w));
        p.cam.position.add(this.v); p.cam.position.y += f * 0.9; p.cam.lookAt(p.chase.l);
      }
    }
  }
  fov(v) { const c = this.cam; c.fov = v; c.aspect = this.R.W / this.R.H; c.updateProjectionMatrix(); }
  /** Negro al empezar y en cada corte */
  fade(t) {
    const c1 = INTRO.fly, c2 = c1 + INTRO.grid, k = Math.max(1 - t / 0.5, 1 - Math.abs(t - c1) / FADE, 1 - Math.abs(t - c2) / FADE, 0);
    this.el.style.opacity = ease(Math.min(1, k)).toFixed(3); this.el.hidden = k <= 0;
  }
  end() { this.el.hidden = true; this.full = false; }
}
