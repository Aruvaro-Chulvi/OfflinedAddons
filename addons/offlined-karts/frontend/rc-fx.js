/* ═══════════════════════════════════════════════════════════════════════════
   🎉 Offlined Karts — efectos de fiesta: confeti
   Papelitos de colores (una sola malla instanciada) que salen disparados,
   caen dando vueltas y se balancean con el aire. Sin luces ni sombras:
   colores planos, como el resto del dibujo.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";

const COLORS = [0xff4a3d, 0xffd23a, 0x3dbb5a, 0x2f8ff0, 0xe86aa8, 0x9a6ad0, 0xffffff, 0xff9a2a];

export class Confetti {
  constructor(parent, max = 600) {
    this.max = max; this.n = 0; this.next = 0;
    const g = new THREE.PlaneGeometry(0.22, 0.13);
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), max);
    this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.r = new Float32Array(max * 3); this.w = new Float32Array(max * 3); this.life = new Float32Array(max);
    const c = new THREE.Color();
    for (let i = 0; i < max; i++) this.mesh.setColorAt(i, c.setHex(COLORS[i % COLORS.length]));
    this.o = new THREE.Object3D();
    parent.add(this.mesh);
  }
  /** Una explosión de papelitos en (x, y, z), hacia arriba y a los lados */
  burst(x, y, z, n = 160, power = 9, spread = 1.5) {
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % this.max; this.n = Math.min(this.max, this.n + 1);
      this.p[i * 3] = x + (Math.random() - 0.5) * spread; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z + (Math.random() - 0.5) * spread;
      const a = Math.random() * Math.PI * 2, s = power * (0.35 + Math.random() * 0.65);
      this.v[i * 3] = Math.cos(a) * s * 0.55; this.v[i * 3 + 1] = s * (0.6 + Math.random() * 0.6); this.v[i * 3 + 2] = Math.sin(a) * s * 0.55;
      for (let q = 0; q < 3; q++) { this.r[i * 3 + q] = Math.random() * 6; this.w[i * 3 + q] = (Math.random() - 0.5) * 12; }
      this.life[i] = 5 + Math.random() * 3;
    }
    this.mesh.count = this.n;
  }
  /** Lluvia suave desde arriba (para el podio) */
  rain(x, y, z, wdt, n) {
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % this.max; this.n = Math.min(this.max, this.n + 1);
      this.p[i * 3] = x + (Math.random() - 0.5) * wdt; this.p[i * 3 + 1] = y + Math.random() * 2; this.p[i * 3 + 2] = z + (Math.random() - 0.5) * wdt * 0.5;
      this.v[i * 3] = 0; this.v[i * 3 + 1] = -1; this.v[i * 3 + 2] = 0;
      for (let q = 0; q < 3; q++) { this.r[i * 3 + q] = Math.random() * 6; this.w[i * 3 + q] = (Math.random() - 0.5) * 10; }
      this.life[i] = 7;
    }
    this.mesh.count = this.n;
  }
  tick(dt, t) {
    if (!this.n) return;
    const o = this.o;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { o.position.set(0, -9999, 0); o.scale.setScalar(0); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); continue; }
      this.life[i] -= dt;
      const j = i * 3;
      // el aire frena mucho los papelitos: enseguida caen despacio y se mecen
      this.v[j] *= 1 - Math.min(1, dt * 2.2); this.v[j + 2] *= 1 - Math.min(1, dt * 2.2);
      this.v[j + 1] = Math.max(-2.2, this.v[j + 1] - 14 * dt);
      if (this.v[j + 1] < 0) this.v[j + 1] += (-1.4 - this.v[j + 1]) * Math.min(1, dt * 3);
      this.p[j] += (this.v[j] + Math.sin(t * 2 + i) * 0.6) * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += (this.v[j + 2] + Math.cos(t * 1.7 + i) * 0.6) * dt;
      for (let q = 0; q < 3; q++) this.r[j + q] += this.w[j + q] * dt;
      o.position.set(this.p[j], this.p[j + 1], this.p[j + 2]); o.rotation.set(this.r[j], this.r[j + 1], this.r[j + 2]);
      o.scale.setScalar(Math.min(1, this.life[i]));
      o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Fuegos artificiales: un cohete sube con su estela y estalla en una palmera de chispas que caen (suma de luz) */
export class Fireworks {
  constructor(parent, max = 2400) {
    this.max = max; this.next = 0;
    this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.life = new Float32Array(max); this.age = new Float32Array(max); this.kind = new Uint8Array(max);
    this.alpha = new Float32Array(max); this.size = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("color", new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("alpha", new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("size", new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.g = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uH: { value: 600 } },
      vertexShader: `attribute float alpha; attribute float size; attribute vec3 color; uniform float uH; varying float vA; varying vec3 vC;
        void main(){ vA = alpha; vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = alpha > 0.0 ? size * projectionMatrix[1][1] * uH * 0.5 / max(1.0, -mv.z) : 0.0; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = vA * smoothstep(0.5, 0.0, d); if (a < 0.01) discard; gl_FragColor = vec4(vC * a * 1.6 + vec3(pow(a, 4.0)), a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = 4;
    parent.add(this.obj);
    this.rockets = []; this.c = new THREE.Color();
  }
  view(h) { this.mat.uniforms.uH.value = h; }
  _p(x, y, z, vx, vy, vz, life, col, kind, size) {
    const i = this.next; this.next = (this.next + 1) % this.max;
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3); this.col.set([col.r, col.g, col.b], i * 3);
    this.life[i] = life; this.age[i] = 0; this.kind[i] = kind; this.size[i] = size;
  }
  /** Lanza un cohete desde (x, y, z) que estalla a unos h metros */
  launch(x, y, z, h = 45) {
    const hues = [0xff4a3d, 0xffd23a, 0x3dff7a, 0x4ab0ff, 0xff6ad0, 0xb48aff, 0xffffff, 0xff9a2a];
    this.rockets.push({ x, y, z, vy: Math.sqrt(2 * 12 * h), vx: (Math.random() - 0.5) * 4, vz: (Math.random() - 0.5) * 4, col: hues[Math.floor(Math.random() * hues.length)], col2: hues[Math.floor(Math.random() * hues.length)], t: 0 });
  }
  tick(dt) {
    if (this.idle && !this.rockets.length) return;
    const c = this.c; let alive = 0;
    for (let r = this.rockets.length - 1; r >= 0; r--) {
      const k = this.rockets[r];
      k.t += dt; k.vy -= 12 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
      c.setHex(0xffd8a0); this._p(k.x, k.y, k.z, (Math.random() - 0.5), -1, (Math.random() - 0.5), 0.5, c, 1, 0.9);   // la estela
      if (k.vy <= 2) {   // ¡pum!
        if (this.onBoom) this.onBoom();
        const n = 110;
        for (let q = 0; q < n; q++) {
          const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), sp = 14 + Math.random() * 3;
          c.setHex(q % 3 ? k.col : k.col2);
          this._p(k.x, k.y, k.z, Math.cos(a) * s * sp, u * sp, Math.sin(a) * s * sp, 1.6 + Math.random() * 0.8, c, 2, 1.5);
        }
        this.rockets.splice(r, 1);
      }
    }
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.age[i] += dt; const u = this.age[i] / this.life[i];
      if (u >= 1) { this.life[i] = 0; this.alpha[i] = 0; continue; }
      alive++;
      const j = i * 3, drag = this.kind[i] === 2 ? Math.exp(-dt * 1.8) : 1;
      this.vel[j] *= drag; this.vel[j + 2] *= drag; this.vel[j + 1] = this.vel[j + 1] * drag - 5 * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      this.alpha[i] = this.kind[i] === 2 ? (1 - u) * (u > 0.6 ? (Math.random() > 0.3 ? 1 : 0.3) : 1) : (1 - u) * 0.8;   // al final, las chispas titilan
    }
    for (const k of ["position", "color", "alpha", "size"]) this.g.attributes[k].needsUpdate = true;
    this.idle = alive === 0;
  }
}

/** Las marcas de goma: donde el kart va de lado (o frena a fondo) queda una raya bajo cada rueda de atrás, más oscura cuanto más
 *  desliza. Se acaba justo donde vuelve a agarrar. Todas en una sola malla: cuando se llena, las nuevas borran las más viejas */
export class Skids {
  constructor(parent, karts = 1) {
    const n = this.max = karts > 2 ? 2400 : 1600; this.next = 0; this.last = [];
    this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 16); const ix = new Uint16Array(n * 6);
    for (let i = 0; i < n; i++) ix.set([0, 2, 1, 1, 2, 3].map(k => i * 4 + k), i * 6);
    const g = this.g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("color", new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.visible = false; parent.add(this.mesh);
  }
  clear() { this.pos.fill(0); this.col.fill(0); this.last = []; this.next = 0; this.dirty(); this.mesh.visible = false; }
  dirty() { this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true; }
  tick(racers) {
    let ch = false;
    racers.forEach((p, i) => {
      const k = p.kart, v = Math.abs(k.v), a = k.air || v < 5 ? 0 : k.drift ? 0.12 + 0.5 * k.sl : k.braking ? 0.26 : 0;
      const c = Math.cos(k.yaw), s = Math.sin(k.yaw), hv = v > 1 ? Math.atan2(k.vz, k.vx) : k.yaw, wx = -Math.sin(hv) * 0.17, wz = Math.cos(hv) * 0.17;
      for (const q of [0, 1]) {
        const id = i * 2 + q, sg = q ? 0.8 : -0.8, L = this.last[id];
        if (a < 0.03) { this.last[id] = null; continue; }
        const x = k.x - c * 1.32 - s * sg, z = k.z - s * 1.32 + c * sg, y = k.y - 1.32 * k.slope - sg * Math.tan(k.roll || 0) + 0.025;
        if (L && Math.hypot(x - L[0], z - L[2]) < 0.45) continue;
        const N = [x, y, z, wx, wz, a];
        if (L && Math.hypot(x - L[0], z - L[2]) < 6) {
          const j = this.next; this.next = (j + 1) % this.max; ch = true;
          [[L, 1], [L, -1], [N, 1], [N, -1]].forEach(([e, u], h) => { this.pos.set([e[0] + e[3] * u, e[1], e[2] + e[4] * u], j * 12 + h * 3); this.col.set([0.004, 0.004, 0.006, e[5]], j * 16 + h * 4); });
        }
        this.last[id] = N;
      }
    });
    if (ch) { this.mesh.visible = true; this.dirty(); }
  }
}
