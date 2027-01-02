/* ═══════════════════════════════════════════════════════════════════════════
   🏁 Offlined Karts — la vida del escenario
   Lo que se mueve alrededor de la carrera, sin tocar el juego:
     · humo al derrapar y polvo al salirse (en el cañón, también una estela
       de polvo a toda velocidad), con un único sistema de partículas;
     · costa: gaviotas que planean en corro y olas que rompen en la playa;
     · bosque: hojas que caen cerca de cada kart y patos en el lago;
     · cañón: halcones planeando muy alto;
     · las gradas: el público salta cuando pasan los karts.
   Todo es barato: unas pocas mallas, matrices de instancias y un Points.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { mergeColored } from "./rc-kart.js";
import { wrapI } from "./rc-track.js";

const rnd = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

// ── Partículas (humo y polvo): un Points con tamaño en metros y transparencia por partícula ──
export function particles(max = 1100) {
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 3), size = new Float32Array(max), alpha = new Float32Array(max);
  const vel = new Float32Array(max * 3), life = new Float32Array(max), age = new Float32Array(max), s0 = new Float32Array(max), s1 = new Float32Array(max), a0 = new Float32Array(max), grav = new Float32Array(max);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("size", new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("alpha", new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uH: { value: 600 } }]),
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; uniform float uH; varying float vA; varying vec3 vC;
      #include <fog_pars_vertex>
      void main() { vA = alpha; vC = color; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = alpha > 0.0 ? size * projectionMatrix[1][1] * uH * 0.5 / max(0.3, -mvPosition.z) : 0.0;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying float vA; varying vec3 vC;
      #include <fog_pars_fragment>
      void main() { float d = length(gl_PointCoord - 0.5); float a = vA * smoothstep(0.5, 0.15, d); if (a < 0.01) discard;
        gl_FragColor = vec4(vC, a);
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 2;
  let next = 0;
  const c = new THREE.Color();
  return {
    obj: pts, mat,
    emit(x, y, z, vx, vy, vz, l, sa, sb, a, hex, gr = 0) {
      const i = next; next = (next + 1) % max;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
      life[i] = l; age[i] = 0; grav[i] = gr; s0[i] = sa; s1[i] = sb; a0[i] = a; c.set(hex); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    },
    update(dt) {
      for (let i = 0; i < max; i++) {
        if (life[i] <= 0) { alpha[i] = 0; continue; }
        age[i] += dt; const u = age[i] / life[i];
        if (u >= 1) { life[i] = 0; alpha[i] = 0; continue; }
        const dr = Math.exp(-dt * (grav[i] ? 0.6 : 1.6));
        vel[i * 3] *= dr; vel[i * 3 + 2] *= dr; vel[i * 3 + 1] = grav[i] ? vel[i * 3 + 1] - grav[i] * dt : vel[i * 3 + 1] * Math.exp(-dt * 0.8);
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        size[i] = s0[i] + (s1[i] - s0[i]) * Math.sqrt(u);
        alpha[i] = grav[i] ? a0[i] * (1 - u) : a0[i] * Math.min(1, u * 6) * (1 - u) * (1 - u);   // las chispas, de golpe
      }
      for (const k of ["position", "color", "size", "alpha"]) g.attributes[k].needsUpdate = true;
    },
  };
}

// ── Pájaros: cuerpo y dos alas que aletean (gaviotas y halcones) ──
export function bird({ body, wing, tip, span, len }) {
  const b = new THREE.Group();
  const mB = new THREE.MeshLambertMaterial({ color: body }), mW = new THREE.MeshLambertMaterial({ color: wing, side: THREE.DoubleSide });
  const bd = new THREE.Mesh(new THREE.CapsuleGeometry(len * 0.13, len * 0.6, 2, 6), mB); bd.rotation.z = Math.PI / 2; b.add(bd);
  const wings = [];
  for (const sg of [1, -1]) {
    const piv = new THREE.Group(); piv.position.z = sg * len * 0.08;
    const gW = new THREE.BufferGeometry();
    // ala en flecha: borde de ataque recto, punta hacia atrás
    const v = [0.18 * len, 0, 0, -0.22 * len, 0, 0, -0.2 * len, 0, sg * span, -0.05 * len, 0, sg * span * 0.55];
    gW.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); gW.setIndex([0, 1, 3, 1, 2, 3]); gW.computeVertexNormals();
    const w = new THREE.Mesh(gW, mW); piv.add(w);
    if (tip) { const gT = new THREE.BufferGeometry(); gT.setAttribute("position", new THREE.Float32BufferAttribute([-0.05 * len, 0.001, sg * span * 0.75, -0.2 * len, 0.001, sg * span, -0.12 * len, 0.001, sg * span * 0.6], 3)); gT.computeVertexNormals(); piv.add(new THREE.Mesh(gT, new THREE.MeshLambertMaterial({ color: tip, side: THREE.DoubleSide }))); }
    b.add(piv); wings.push([piv, sg]);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(len * 0.1, len * 0.3, 4), mB); tail.rotation.z = Math.PI / 2; tail.position.x = -len * 0.45; b.add(tail);
  mergeColored(b);   // cuerpo y cola, una sola malla
  for (const c of b.children) if (c.isGroup) mergeColored(c, new Set(), { side: THREE.DoubleSide });   // cada ala con su punta, una malla
  b.userData.flap = a => { for (const [p, sg] of wings) p.rotation.x = -sg * a; };
  return b;
}
function flock(group, n, make, where) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const b = make(); const w = where(k);
    group.add(b);
    out.push({ b, ...w, a: rnd() * Math.PI * 2, ph: rnd() * 10 });
  }
  return t => {
    for (const f of out) {
      const ang = f.a + t * f.w, x = f.cx + Math.cos(ang) * f.r, z = f.cz + Math.sin(ang) * f.r * f.e;
      const y = f.y + Math.sin(t * 0.4 + f.ph) * 2.5;
      f.b.position.set(x, y, z);
      // mira hacia donde va (la derivada del círculo), inclinada hacia dentro
      const dx = -Math.sin(ang) * f.r * f.w, dz = Math.cos(ang) * f.r * f.e * f.w;
      f.b.rotation.set(0, -Math.atan2(dz, dx), 0); f.b.rotateX(Math.sign(f.w) * 0.35);
      // aletea a ratos y planea el resto
      const cyc = (t + f.ph) % f.cycle, flapping = cyc < f.flapT;
      f.b.userData.flap(flapping ? Math.sin(t * f.fq) * 0.55 : 0.12 + Math.sin(t * 1.3 + f.ph) * 0.04);
    }
  };
}

// ── Olas: una franja de espuma a lo largo de la orilla, que llega y se retira ──
function waves(group, heightAt, water, x0, x1) {
  const pts = [];
  for (let x = x0; x <= x1; x += 5) {
    let z = null; for (let zz = 40; zz < 700; zz += 1.5) if (heightAt(x, zz) < water + 0.15) { z = zz; break; }
    if (z !== null) pts.push([x, z]);
  }
  if (pts.length < 4) return null;
  // la orilla un poco suave (sin dientes)
  for (let k = 0; k < 3; k++) for (let i = 1; i < pts.length - 1; i++) pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4;
  const pos = [], uv = [], idx = [], W = 14;
  pts.forEach(([x, z], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nz < 0) { nx = -nx; nz = -nz; }   // hacia el mar (al sur)
    pos.push(x - nx * 2.5, water + 0.06, z - nz * 2.5, x + nx * W, water + 0.06, z + nz * W);
    uv.push(x / 40, 0, x / 40, 1);
    if (i) { const q = (i - 1) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 } }]),
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vUv; uniform float uT;
      #include <fog_pars_fragment>
      float h(float x) { return fract(sin(x * 127.1) * 43758.5); }
      void main() {
        float a = 0.0;
        for (int k = 0; k < 2; k++) {
          float p = fract(uT * 0.11 + float(k) * 0.5 + sin(vUv.x * 2.1) * 0.06);
          float f = 1.0 - p * 1.05;                               // el frente de la ola, del mar a la orilla
          float band = smoothstep(0.14, 0.0, abs(vUv.y - f)) * smoothstep(0.0, 0.25, p);
          float foam = 0.85 + 0.15 * sin(vUv.x * 9.0 + float(k) * 3.0 + uT * 0.5);
          a += band * foam * (1.0 - p * 0.5);
          a += smoothstep(0.85, 1.0, p) * smoothstep(0.25, 0.0, vUv.y) * 0.5;   // la espuma que deja en la arena al retirarse
        }
        a *= smoothstep(1.0, 0.75, vUv.y) * smoothstep(0.0, 0.08, vUv.y);
        if (a < 0.01) discard;
        gl_FragColor = vec4(1.0, 1.0, 1.0, min(0.85, a));
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 1; group.add(m);
  return t => { mat.uniforms.uT.value = t; };
}

// ── Hojas que caen (bosque), alrededor de los karts ──
function leaves(group, heightAt, colors, N = 260) {
  const g = new THREE.PlaneGeometry(0.2, 0.14);
  const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), N);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false;
  const L = [], c = new THREE.Color();
  for (let i = 0; i < N; i++) { L.push({ x: 0, y: -999, z: 0, vy: 0, ph: rnd() * 10, sp: 1 + rnd() * 2, rest: 0 }); im.setColorAt(i, c.set(colors[i % colors.length])); }
  group.add(im);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  return (t, dt, karts) => {
    if (!karts.length) return;
    for (let i = 0; i < N; i++) {
      const f = L[i], k = karts[i % karts.length];
      const far = Math.hypot(f.x - k.x, f.z - k.z) > 45;
      if (f.y < -900 || far || (f.rest > 0 && (f.rest -= dt) <= 0)) {
        const a = rnd() * Math.PI * 2, r = 4 + rnd() * 34;
        // un poco por delante del kart, que es lo que se ve
        f.x = k.x + Math.cos(a) * r + Math.cos(k.yaw) * 14; f.z = k.z + Math.sin(a) * r + Math.sin(k.yaw) * 14;
        f.y = heightAt(f.x, f.z) + 3 + rnd() * 10; f.vy = 0.7 + rnd() * 0.6; f.rest = 0;
      }
      if (f.rest > 0) continue;
      f.y -= f.vy * dt; f.x += Math.sin(t * 0.9 + f.ph) * 0.6 * dt + 0.25 * dt; f.z += Math.cos(t * 0.7 + f.ph) * 0.5 * dt;
      const gy = heightAt(f.x, f.z) + 0.03;
      if (f.y <= gy) { f.y = gy; f.rest = 2 + rnd() * 3; }   // se queda un rato en el suelo
      e.set(f.rest > 0 ? -Math.PI / 2 : t * f.sp + f.ph, t * f.sp * 0.7, f.ph);
      m.compose(v.set(f.x, f.y, f.z), q.setFromEuler(e), s); im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  };
}

// ── Patos en el lago ──
function ducks(group, heightAt, water, box, n = 7) {
  const tpl = new THREE.Group();
  const mBody = new THREE.MeshLambertMaterial({ color: 0x8a6a48 }), mHead = new THREE.MeshLambertMaterial({ color: 0x1f6a3a }), mBeak = new THREE.MeshLambertMaterial({ color: 0xe8a020 }), mW = new THREE.MeshLambertMaterial({ color: 0xece6d8 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 7), mBody); body.scale.set(1.5, 0.75, 1); tpl.add(body);
  const neck = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), mW); neck.position.set(0.22, 0.16, 0); tpl.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mHead); head.position.set(0.26, 0.26, 0); tpl.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 5), mBeak); beak.rotation.z = -Math.PI / 2; beak.position.set(0.4, 0.24, 0); tpl.add(beak);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 5), mBody); tail.rotation.z = Math.PI / 2 + 0.5; tail.position.set(-0.32, 0.08, 0); tpl.add(tail);
  const D = [];
  const wet = (x, z) => heightAt(x, z) < water - 0.6;
  for (let k = 0, tries = 0; k < n && tries < 400; tries++) {
    const x = box[0] + rnd() * (box[1] - box[0]), z = box[2] + rnd() * (box[3] - box[2]);
    if (!wet(x, z)) continue;
    const d = tpl.clone(); d.scale.setScalar(k === 0 ? 1.15 : 0.85 + rnd() * 0.3);
    if (k >= 3) d.children[2].material = mBody;   // las hembras, todas pardas
    mergeColored(d);   // cada pato, una sola malla
    group.add(d); D.push({ d, x, z, h: rnd() * 6.28, ph: rnd() * 10, sp: 0.25 + rnd() * 0.25 }); k++;
  }
  return (t, dt) => {
    for (const f of D) {
      f.h += Math.sin(t * 0.3 + f.ph) * 0.4 * dt;
      let nx = f.x + Math.cos(f.h) * f.sp * dt, nz = f.z + Math.sin(f.h) * f.sp * dt;
      if (!wet(nx + Math.cos(f.h) * 2, nz + Math.sin(f.h) * 2)) { f.h += 2.2 * dt * 3; nx = f.x; nz = f.z; }   // la orilla: da la vuelta
      f.x = nx; f.z = nz;
      f.d.position.set(f.x, water + 0.02 + Math.sin(t * 2 + f.ph) * 0.02, f.z); f.d.rotation.set(Math.sin(t * 1.7 + f.ph) * 0.05, -f.h, 0);
    }
  };
}

// ── El público: salta cuando pasan karts cerca de su grada ──
function crowd(crowds) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  for (const c of crowds) { c.e = 0; c.ph = c.list.map((p, i) => (i * 2.399) % 6.28); }
  return (t, dt, karts) => {
    for (const c of crowds) {
      let near = 0; for (const k of karts) { const d = Math.hypot(k.x - c.c[0], k.z - c.c[2]); if (d < c.r + 25) near = Math.max(near, Math.min(1, Math.abs(k.v) / 8)); }
      c.e = near > c.e ? Math.min(1, c.e + dt * 4) : Math.max(0, c.e - dt * 0.6);
      if (c.e <= 0.001 && c.still) continue;
      c.still = c.e <= 0.001;
      c.list.forEach(([x, y, z, rot], i) => {
        const j = c.e * Math.max(0, Math.sin(t * 10 + c.ph[i])) * 0.32;
        q.setFromAxisAngle(up, rot + c.e * Math.sin(t * 3 + c.ph[i]) * 0.3);
        m.compose(v.set(x, y + j, z), q, s);
        for (const im of c.ims) im.setMatrixAt(i, m);
      });
      for (const im of c.ims) im.instanceMatrix.needsUpdate = true;
    }
  };
}

// ── Marcas de derrape y de frenada: tiras oscuras en el asfalto, detrás de las ruedas de atrás ──
function skids(group, T, N = 9000) {   // las marcas duran toda la carrera
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x141414, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), N);
  im.count = 0; im.frustumCulled = false; im.renderOrder = 1; group.add(im);
  let next = 0, used = 0;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
  // la altura del asfalto en un punto (con su peralte), cerca de la muestra del kart
  const groundY = (i, x, z) => {
    const n = T.n; let pr = (x - T.x[i]) * T.tx[i] + (z - T.z[i]) * T.tz[i];
    if (pr < 0) { i = wrapI(T, i - 1); pr += 2; }
    const j = wrapI(T, i + 1), u = Math.max(0, Math.min(1, pr / 2)), lat = (x - T.x[i]) * -T.tz[i] + (z - T.z[i]) * T.tx[i];
    return T.y[i] + (T.y[j] - T.y[i]) * u - lat * Math.tan(T.bank[i] + (T.bank[j] - T.bank[i]) * u);
  };
  const last = new WeakMap();
  return (t, dt, karts) => {
    let changed = false;
    for (const k of karts) {
      const sp = Math.hypot(k.vx, k.vz), off = Math.abs(k.lat) > T.hw[k.idx] + 0.2;
      const marking = !k.air && !off && sp > 6 && (k.drift || Math.abs(k.slip) > 0.16 || k.braking);
      let L = last.get(k);
      if (!marking) { if (L) last.delete(k); continue; }
      const fx = Math.cos(k.yaw), fz = Math.sin(k.yaw), rx = -fz, rz = fx;
      const wh = [-1, 1].map(sg => [k.x - fx * 0.62 + rx * sg * 0.56, k.z - fz * 0.62 + rz * sg * 0.56]);
      if (!L) { last.set(k, wh); continue; }
      if (Math.hypot(wh[0][0] - L[0][0], wh[0][1] - L[0][1]) < 0.9) continue;
      for (let w = 0; w < 2; w++) {
        const [ax, az] = L[w], [bx, bz] = wh[w], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        if (len > 3) continue;   // un salto (reaparecer, frame lento): sin raya
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        q.setFromAxisAngle(up, -Math.atan2(dz, dx));
        m.compose(v.set(mx, groundY(k.idx, mx, mz) + 0.025, mz), q, s.set(len + 0.05, 1, 0.2));
        im.setMatrixAt(next, m); next = (next + 1) % N; used = Math.min(N, used + 1);
      }
      last.set(k, wh); changed = true;
    }
    if (changed) { im.count = used; im.instanceMatrix.needsUpdate = true; }
  };
}

/** Toda la vida de un escenario. Devuelve tick(t, dt, karts) y view(altura de la vista en píxeles) */
export function addLife({ group, def, S = 1, T, heightAt, water, verge, crowds, leafColors }) {
  const ticks = [];
  const P = particles(); group.add(P.obj);
  const dustCol = verge, canyon = def.theme === "canyon";
  // humo y polvo de cada kart (por tiempo: con 8 karts no se dispara)
  const acc = new WeakMap();
  ticks.push((t, dt, karts) => {
    const many = Math.min(1, 2.5 / Math.max(1, karts.length));   // con muchos karts juntos, menos partículas por kart
    for (const k of karts) {
      const a = acc.get(k) || { s: 0, d: 0 }; acc.set(k, a);
      const sp = Math.hypot(k.vx, k.vz), fx = Math.cos(k.yaw), fz = Math.sin(k.yaw), rx = -fz, rz = fx;
      if (k.air) { acc.set(k, a); continue; }
      const off = Math.abs(k.lat) > T.hw[k.idx] + 0.35;
      // humo al derrapar (o al patinar mucho)
      const smoky = (k.drift && sp > 6) || (Math.abs(k.slip) > 0.22 && sp > 8 && !off);
      if (smoky) {
        a.s += dt * (k.drift ? 34 : 18) * many;
        while (a.s >= 1) { a.s -= 1; const sg = rnd() < 0.5 ? 1 : -1;
          P.emit(k.x - fx * 0.75 + rx * sg * 0.55, k.y + 0.15, k.z - fz * 0.75 + rz * sg * 0.55, k.vx * 0.15 + (rnd() - 0.5), 0.5 + rnd() * 0.5, k.vz * 0.15 + (rnd() - 0.5), 1.1 + rnd() * 0.5, 0.45, 2.2, 0.42, k.boost > 0 ? "#e8eef6" : "#d8d8d8"); }
      }
      // polvo: fuera de la pista; en el cañón, también una estela fina a toda velocidad
      if ((off && sp > 4) || (canyon && sp > 14)) {
        a.d += dt * (off ? 30 : 7) * Math.min(1, sp / 15) * many;
        while (a.d >= 1) { a.d -= 1; const sg = rnd() < 0.5 ? 1 : -1;
          if (off) P.emit(k.x - fx * 0.9 + rx * sg * 0.5, k.y + 0.1, k.z - fz * 0.9 + rz * sg * 0.5, k.vx * 0.25 + (rnd() - 0.5) * 1.5, 0.6 + rnd() * 0.8, k.vz * 0.25 + (rnd() - 0.5) * 1.5, 1.6, 0.6, 3, 0.5, dustCol);
          else P.emit(k.x - fx * 1.0 + rx * sg * 0.5, k.y + 0.05, k.z - fz * 1.0 + rz * sg * 0.5, k.vx * 0.1 + (rnd() - 0.5) * 0.8, 0.15 + rnd() * 0.2, k.vz * 0.1 + (rnd() - 0.5) * 0.8, 0.9, 0.4, 1.3, 0.13, dustCol); }
      }
    }
    P.update(dt);
  });
  // chispas al rozar el muro
  ticks.push((t, dt, karts) => {
    for (const k of karts) {
      if (!(k.scrapeT > 0 && k.scrape > 3)) continue;
      const n = Math.min(4, Math.ceil(k.scrape / 6));
      for (let q = 0; q < n; q++)
        P.emit(k.wallX, k.y + 0.25 + rnd() * 0.2, k.wallZ, k.vx * 0.55 + (rnd() - 0.5) * 3, 1.5 + rnd() * 2.5, k.vz * 0.55 + (rnd() - 0.5) * 3, 0.3 + rnd() * 0.25, 0.14, 0.06, 1, rnd() < 0.5 ? "#ffd27a" : "#ff9a3a", 9.8);
    }
  });
  if (T.custom) ticks.unshift(skids(group, T));
  if (crowds && crowds.length) ticks.push(crowd(crowds));
  if (def.theme === "coast") {
    const gull = () => bird({ body: 0xf4f4f2, wing: 0xe8eaec, tip: 0x3a3d42, span: 0.75, len: 0.55 });
    ticks.push(flock(group, 9, gull, k => ({ cx: (60 + (k % 3) * 70) * S, cz: (150 + (k % 2) * 30) * S, r: 18 + rnd() * 26, e: 0.7 + rnd() * 0.3, w: (rnd() < 0.5 ? -1 : 1) * (0.22 + rnd() * 0.12), y: 14 + rnd() * 14, cycle: 5 + rnd() * 3, flapT: 1.6, fq: 11 })));
    ticks.push(flock(group, 5, gull, k => ({ cx: 190 * S, cz: -262 * S, r: 14 + rnd() * 20, e: 1, w: (rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.1), y: heightAt(190 * S, -262 * S) + 30 + rnd() * 12, cycle: 6, flapT: 1.4, fq: 11 })));
    let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); }
    const w = waves(group, heightAt, water, x0 - 380, x1 + 380); if (w) ticks.push(w);
  } else if (def.theme === "forest") {
    ticks.push(leaves(group, heightAt, leafColors));
    ticks.push(ducks(group, heightAt, water, [18 * S, 118 * S, 64 * S, 192 * S]));
  } else if (canyon) {
    const hawk = () => bird({ body: 0x6a4a30, wing: 0x7a5636, tip: 0x3a2a1c, span: 1.15, len: 0.8 });
    ticks.push(flock(group, 3, hawk, k => ({ cx: (80 + k * 140) * S, cz: (60 + (k % 2) * 60) * S, r: 45 + rnd() * 40, e: 0.8, w: (k % 2 ? -1 : 1) * (0.09 + rnd() * 0.04), y: 70 + k * 12, cycle: 14, flapT: 1.2, fq: 7 })));
  }
  let last = null;
  return {
    tick(t, dt, karts) { if (dt == null) { dt = last == null ? 0 : Math.max(0, Math.min(0.05, t - last)); } last = t; for (const f of ticks) f(t, dt, karts || []); },
    view(h) { P.mat.uniforms.uH.value = h; },
  };
}
