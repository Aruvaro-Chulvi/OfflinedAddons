/* ═══════════════════════════════════════════════════════════════════════════
   🌦️ Offlined Karts — el tiempo de decorado y más vida
   · Tiempo (solo de decorado, no cambia cómo se conduce): lluvia con charcos
     y agua que salpican los karts, niebla baja, viento con arena.
   · Vida: gente que pasea por las aceras y el paseo, gaviotas posadas que
     salen volando cuando pasa un kart, un tranvía elevado por la ciudad,
     un ferry que cruza la bahía.
   Todo barato: una malla por cosa, sin luces nuevas.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { scatter, merge } from "./rc-props.js";
import { particles, bird } from "./rc-life.js";
import { wrapI } from "./rc-track.js";

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rnd = (() => { let s = 12345; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const vcm = () => new THREE.MeshLambertMaterial({ vertexColors: true });

/** Lluvia: rayitas que caen en una caja que acompaña a cada cámara (una malla para todas las vistas) */
function rain(group, night) {
  const N = 5000, pos = new Float32Array(N * 6), e = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const x = rnd(), y = rnd(), z = rnd(); pos.set([x, y, z, x, y, z], i * 6); e[i * 2] = 0; e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("e", new THREE.BufferAttribute(e, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uBox: { value: new THREE.Vector3(56, 30, 56) }, uC: { value: new THREE.Color(night ? 0x6a7aa0 : 0xc8d4e2) } },
    vertexShader: `attribute float e; uniform vec3 uCam; uniform float uT; uniform vec3 uBox; varying float vA;
      void main(){ vec3 p = fract(position + vec3(uT * 0.05, -uT * 0.65, uT * 0.02)) * uBox - uBox * 0.5; p += uCam;
        p += vec3(0.25, -1.0, 0.1) * e * 1.7;   // la raya: un poco inclinada por el viento
        vA = 1.0 - smoothstep(8.0, 28.0, length(p - uCam));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 uC; varying float vA; void main(){ gl_FragColor = vec4(uC, 0.55 * vA); }`,
    transparent: true, depthWrite: false,
  });
  const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 3; group.add(l);
  return { tick: t => { m.uniforms.uT.value = t; }, view: cam => { m.uniforms.uCam.value.copy(cam.position); } };
}

/** La nieve: copos (puntos redondos) que caen despacio y se mecen, en una caja que sigue a cada cámara */
function snowfall(group, night) {
  const N = 2200, pos = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) pos[i] = rnd();
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uBox: { value: new THREE.Vector3(60, 30, 60) }, uH: { value: 600 }, uC: { value: new THREE.Color(night ? 0x9aa6c8 : 0xffffff) } },
    vertexShader: `uniform vec3 uCam; uniform float uT; uniform vec3 uBox; uniform float uH; varying float vA;
      void main(){ vec3 q = position; vec3 p = fract(q + vec3(sin(uT * 0.3 + q.y * 20.0) * 0.01, -uT * 0.03, cos(uT * 0.25 + q.x * 20.0) * 0.01)) * uBox - uBox * 0.5 + uCam;
        vec4 mv = viewMatrix * vec4(p, 1.0); vA = 1.0 - smoothstep(10.0, 28.0, length(p - uCam));
        gl_PointSize = 0.14 * projectionMatrix[1][1] * uH * 0.5 / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.2, d) * vA * 0.9; if (a < 0.02) discard; gl_FragColor = vec4(uC, a); }`,
    transparent: true, depthWrite: false,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 3; group.add(p);
  return { tick: t => { m.uniforms.uT.value = t; }, view: h => { m.uniforms.uH.value = h; }, cam: cam => { m.uniforms.uCam.value.copy(cam.position); } };
}

/** Charcos en el asfalto: manchas oscuras y brillantes (fuera del estilo de dibujo: reflejan el cielo) */
function puddles(group, T, night) {
  const list = [];
  for (let s = 10; s < T.len; s += 18 + rnd() * 22) {
    let i = 0; while (i < T.n - 1 && T.s[i] < s) i++;
    const lat = (rnd() * 2 - 1) * (T.hw[i] - 1.5);
    list.push([T.x[i] - T.tz[i] * lat, T.y[i] - lat * Math.tan(T.bank[i] || 0) + 0.16, T.z[i] + T.tx[i] * lat, Math.atan2(T.tz[i], T.tx[i]) + (rnd() - 0.5), 1.2 + rnd() * 2.8, 0.6 + rnd() * 1.2]);
  }
  const g = new THREE.CircleGeometry(1, 20); g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshPhongMaterial({ color: night ? 0x141a2c : 0x2c343e, specular: night ? 0x8090c0 : 0xdfe8f0, shininess: 90, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  mat.userData.keep = true;
  const im = new THREE.InstancedMesh(g, mat, list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, r, a, b], k) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.set(a, 1, b); o.updateMatrix(); im.setMatrixAt(k, o.matrix); });
  im.computeBoundingSphere(); im.receiveShadow = true; group.add(im);
}

/** Niebla baja: bancos blancos y suaves pegados al suelo, que se mueven muy despacio */
function mist(group, T, heightAt, night, alpha = 0.3, tint = 0xf2f4f4) {
  const N = 260, pos = [], sz = [];
  for (let k = 0; k < N; k++) {
    const i = Math.floor(rnd() * T.n), lat = (rnd() < 0.5 ? -1 : 1) * (T.hw[i] + 6 + rnd() * 60), x = T.x[i] - T.tz[i] * lat, z = T.z[i] + T.tx[i] * lat;
    pos.push(x, heightAt(x, z) + 1 + rnd() * 2, z); sz.push(55 + rnd() * 45);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("size", new THREE.Float32BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uH: { value: 600 }, uT: { value: 0 }, uC: { value: new THREE.Color(night ? 0x4a5478 : tint) }, uA: { value: alpha } }]),
    vertexShader: `attribute float size; uniform float uH; uniform float uT; varying float vA;
      #include <fog_pars_vertex>
      void main(){ vec3 p = position + vec3(sin(uT * 0.05 + position.z * 0.01) * 6.0, 0.0, cos(uT * 0.04 + position.x * 0.01) * 6.0);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); float d = -mvPosition.z;
        vA = smoothstep(6.0, 30.0, d);   // de cerca no tapa la vista
        gl_PointSize = size * projectionMatrix[1][1] * uH * 0.5 / max(1.0, d); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uC; uniform float uA; varying float vA;
      #include <fog_pars_fragment>
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * smoothstep(0.5, 0.0, d) * uA * vA; if (a < 0.01) discard; gl_FragColor = vec4(uC, a);
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 2; group.add(p);
  return { tick: t => { m.uniforms.uT.value = t; }, viewH: h => { m.uniforms.uH.value = h; } };
}

/** Gente que pasea: van y vienen por un tramo de acera, con un leve vaivén al andar */
function walkers(group, T, heightAt, clear, theme, S) {
  const W = i => T.hw[i] + T.edge[i];
  const want = theme === "city" ? 60 : theme === "park" ? 70 : theme === "coast" || theme === "port" || theme === "tropic" ? 30 : 14, off0 = theme === "city" ? 1.9 : 3.2;
  const CC = ["#d94a3a", "#3f7fd0", "#e0a020", "#3aa35b", "#f2f2f2", "#8e5bc4", "#1d1f22", "#e06aa0"];
  const walk = [];
  for (let tries = 0; tries < want * 6 && walk.length < want; tries++) {
    const i0 = Math.floor(rnd() * T.n), sg = rnd() < 0.5 ? 1 : -1, len = 14 + Math.floor(rnd() * 18), off = sg * (W(i0) + off0 + rnd() * 0.8);
    const pts = [];
    let ok = true;
    for (let q = 0; q <= len; q += 2) {
      const i = wrapI(T, i0 + q), x = T.x[i] - T.tz[i] * off, z = T.z[i] + T.tx[i] * off;
      if (!clear(x, z, 0.4)) { ok = false; break; }
      pts.push([x, heightAt(x, z), z]);
    }
    if (!ok || pts.length < 4) continue;
    walk.push({ pts, u: rnd(), dir: rnd() < 0.5 ? 1 : -1, sp: (1.0 + rnd() * 0.5) / ((pts.length - 1) * 4), ph: rnd() * 6, col: CC[walk.length % CC.length] });
  }
  if (!walk.length) return () => { };
  const ims = scatter(group, "person", walk.map(w => [...w.pts[0], 0, 1, w.col]), { shadow: false, keepOrder: true }) || [];
  for (const im of ims) im.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  return (t, dt) => {
    walk.forEach((w, k) => {
      w.u += w.dir * w.sp * dt;
      if (w.u > 1) { w.u = 1; w.dir = -1; } else if (w.u < 0) { w.u = 0; w.dir = 1; }
      const f = w.u * (w.pts.length - 1), a = Math.min(w.pts.length - 2, Math.floor(f)), b = a + 1, r = f - a, A = w.pts[a], B = w.pts[b];
      const x = A[0] + (B[0] - A[0]) * r, y = A[1] + (B[1] - A[1]) * r, z = A[2] + (B[2] - A[2]) * r;
      const yaw = Math.atan2(B[0] - A[0], B[2] - A[2]) + (w.dir < 0 ? Math.PI : 0) - Math.PI / 2;
      q.setFromAxisAngle(up, -yaw);
      m.compose(v.set(x, y + Math.abs(Math.sin(t * 7 + w.ph)) * 0.06, z), q, s);
      for (const im of ims) im.setMatrixAt(k, m);
    });
    for (const im of ims) im.instanceMatrix.needsUpdate = true;
  };
}

/** Gaviotas posadas junto a la pista: cuando pasa un kart cerca, salen volando y vuelven al rato */
function perchedGulls(group, T, heightAt, clear, water) {
  const W = i => T.hw[i] + T.edge[i], gulls = [];
  for (let tries = 0; tries < 200 && gulls.length < 16; tries++) {
    const i = Math.floor(rnd() * T.n), sg = rnd() < 0.5 ? 1 : -1, off = sg * (W(i) + 1.6 + rnd() * 1.5), x = T.x[i] - T.tz[i] * off, z = T.z[i] + T.tx[i] * off;
    if (!clear(x, z, 0.5)) continue;
    const y = heightAt(x, z); if (y < water + 0.5) continue;
    const b = bird({ body: 0xf4f4f2, wing: 0xe8eaec, tip: 0x3a3d42, span: 0.55, len: 0.45 }); b.position.set(x, y + 0.2, z); b.rotation.y = rnd() * 6; b.userData.flap(-1.2); group.add(b);
    gulls.push({ b, home: [x, y + 0.2, z], st: 0, t: 0, dx: sg * -T.tz[i], dz: sg * T.tx[i], yaw: b.rotation.y });
  }
  return (t, dt, karts) => {
    for (const g of gulls) {
      if (g.st === 0) {   // posada: picotea a ratos
        g.b.rotation.z = Math.max(0, Math.sin(t * 2 + g.home[0])) * 0.3;
        for (const k of karts) if (Math.abs(k.v) > 6 && Math.hypot(k.x - g.home[0], k.z - g.home[2]) < 16) { g.st = 1; g.t = 0; break; }
      } else if (g.st === 1) {   // sale volando, hacia fuera y hacia arriba
        g.t += dt; const u = g.t;
        g.b.position.set(g.home[0] + g.dx * u * 7 + Math.sin(u * 1.3) * 3, g.home[1] + Math.min(40, u * u * 3 + u * 2), g.home[2] + g.dz * u * 7);
        g.b.rotation.set(0, -Math.atan2(g.dz, g.dx), 0); g.b.rotateZ(0.35);
        g.b.userData.flap(Math.sin(t * 16) * 0.7);
        if (u > 6) { g.st = 2; g.b.visible = false; g.t = 0; }
      } else {   // vuelve a posarse cuando no hay nadie cerca
        g.t += dt;
        if (g.t > 12 && !karts.some(k => Math.hypot(k.x - g.home[0], k.z - g.home[2]) < 40)) { g.st = 0; g.b.visible = true; g.b.position.set(...g.home); g.b.rotation.set(0, g.yaw, 0); g.b.userData.flap(-1.2); }
      }
    }
  };
}

/** La ciudad: un tranvía elevado que cruza por encima de los tejados, de punta a punta */
function skyTram(group, T, heightAt) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
  const LZ = z1 + 70, X0 = x0 - 260, X1 = x1 + 260;
  let top = -1e9; for (let x = X0; x <= X1; x += 15) top = Math.max(top, heightAt(x, LZ));
  const deck = top + 24, parts = [];
  parts.push([box(X1 - X0, 1.2, 3.6), "#d8d4cc", M((X0 + X1) / 2, deck - 0.6, LZ)]);
  for (let x = X0; x <= X1; x += 36) { const h = deck - heightAt(x, LZ); parts.push([box(1.6, h, 1.6), "#c9c4ba", M(x, deck - h / 2, LZ)], [box(3.0, 0.6, 4.2), "#bdb8ae", M(x, deck - 1.3, LZ)]); }
  group.add(new THREE.Mesh(merge(parts), vcm()));
  const tp = [];
  for (let c = 0; c < 3; c++) {
    const ox = -c * 12.4;
    tp.push([box(12, 3.2, 3.0), c === 0 ? "#e8403a" : "#f2f0ea", M(ox, 1.9, 0)], [box(12.1, 0.9, 3.05), "#2f7fbf", M(ox, 2.6, 0)], [box(11.4, 0.3, 2.6), "#5a5f68", M(ox, 3.6, 0)]);
    for (let w = -4; w <= 4; w += 2) for (const sg of [1, -1]) tp.push([box(1.4, 1.0, 0.05), "#2a3b55", M(ox + w, 2.55, sg * 1.53)]);
  }
  tp.push([box(1.0, 2.0, 2.6), "#2a3b55", M(6.1, 2.2, 0)]);
  const tram = new THREE.Mesh(merge(tp), vcm()); group.add(tram);
  return t => { const L = X1 - X0 - 60, u = (t * 16) % (2 * L), x = X0 + 30 + (u < L ? u : 2 * L - u); tram.position.set(x, deck, LZ); tram.rotation.y = u < L ? 0 : Math.PI; };
}

/** La costa: un ferry blanco que cruza la bahía, con su estela */
function ferry(group, water) {
  const p = [];
  p.push([box(26, 3.2, 7), "#f4f2ec", M(0, 1.2, 0)], [box(4, 3.2, 5), "#f4f2ec", M(14, 1.2, 0)], [box(26.2, 0.8, 7.1), "#2f6fa8", M(0, -0.2, 0)]);
  p.push([box(16, 2.6, 6), "#f8f6f0", M(-2, 4.1, 0)], [box(9, 2.2, 5), "#f8f6f0", M(-3, 6.5, 0)], [box(2.2, 3.2, 2.2), "#d94a3a", M(-6, 9.0, 0)], [box(2.3, 0.6, 2.3), "#2b2c30", M(-6, 10.7, 0)]);
  for (let w = -8; w <= 5; w += 1.6) for (const sg of [1, -1]) p.push([box(1.0, 0.9, 0.05), "#2a3b55", M(w, 4.3, sg * 3.02)]);
  const f = new THREE.Mesh(merge(p), vcm()); group.add(f);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(60, 9).rotateX(-Math.PI / 2).translate(-42, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
  wake.position.y = 0.08; f.add(wake);
  return t => { const x = ((t * 7 + 300) % 2600) - 1100; f.position.set(x, water + Math.sin(t * 0.9) * 0.15, 640); f.rotation.z = Math.sin(t * 0.7) * 0.015; };
}

/**
 * weather: "clear" | "rain" | "fog" | "wind"
 * Devuelve { tick(t, dt, karts), view(h, cam) } y, con lluvia, si los karts salpican.
 */
export function addAmbient({ group, def, T, S = 1, heightAt, clear, water = 0, weather = "clear", night = false, verge = "#c9a070" }) {
  const ticks = [], views = [];
  let R = null, Mi = null, SN = null;
  const P = particles(700); group.add(P.obj);
  views.push(h => { P.mat.uniforms.uH.value = h; });
  ticks.push((t, dt) => P.update(dt));
  // la vida
  ticks.push(walkers(group, T, heightAt, clear, def.theme, S));
  if (def.theme === "coast") { ticks.push(perchedGulls(group, T, heightAt, clear, water)); ticks.push(ferry(group, water)); }
  if (def.theme === "city") ticks.push(skyTram(group, T, heightAt));
  // en el pueblo nevado siempre nieva un poco (copos que caen despacio alrededor de cada cámara)
  if (def.theme === "snow" && weather !== "rain") { const S2 = snowfall(group, night); ticks.push(t => S2.tick(t)); views.push((h, cam) => S2.view(h)); SN = S2; }
  // el tiempo
  if (weather === "rain" || weather === "wet") {
    if (weather === "rain") { R = rain(group, night); ticks.push(t => R.tick(t)); }
    puddles(group, T, night);
    // agua que levantan los karts
    const acc = new WeakMap();
    ticks.push((t, dt, karts) => {
      for (const k of karts) {
        const sp = Math.hypot(k.vx, k.vz); if (sp < 8 || k.air) continue;
        let a = (acc.get(k) || 0) + dt * 22 * Math.min(1, sp / 30) * Math.min(1, 3 / karts.length);
        const fx = Math.cos(k.yaw), fz = Math.sin(k.yaw);
        while (a >= 1) { a -= 1; const sg = rnd() < 0.5 ? 1 : -1; P.emit(k.x - fx * 0.9 - fz * sg * 0.6, k.y + 0.2, k.z - fz * 0.9 + fx * sg * 0.6, k.vx * 0.3 + (rnd() - 0.5) * 2, 0.8 + rnd(), k.vz * 0.3 + (rnd() - 0.5) * 2, 0.6, 0.3, 1.4, 0.35, night ? "#6a7698" : "#dfe6ee"); }
        acc.set(k, a);
      }
    });
  } else if (weather === "mist") {
    // neblina suave y dorada entre los árboles, y hojas que caen despacio alrededor de los karts
    Mi = mist(group, T, heightAt, night, 0.1, 0xffe6c0); ticks.push(t => Mi.tick(t)); views.push(h => Mi.viewH(h));
    let a = 0; const LEAF = ["#d9541e", "#e8892a", "#f0b42c", "#b8441a"];
    ticks.push((t, dt, karts) => { a += dt * 14 * Math.max(1, Math.min(4, karts.length));
      while (a >= 1 && karts.length) { a -= 1; const k = karts[Math.floor(rnd() * karts.length)], r = 4 + rnd() * 26, an = k.yaw + (rnd() - 0.5) * 2, x = k.x + Math.cos(an) * r, z = k.z + Math.sin(an) * r;
        P.emit(x, k.y + 5 + rnd() * 5, z, Math.sin(t + r) * 0.8, -0.8 - rnd() * 0.5, Math.cos(t * 0.7 + r) * 0.8, 6 + rnd() * 3, 0.22, 0.2, 0.95, LEAF[Math.floor(rnd() * 4)]); } });
  } else if (weather === "haze") {
    // calima: motas de polvo que flotan, pocas y lentas
    let a = 0;
    ticks.push((t, dt, karts) => { a += dt * 30 * Math.max(1, Math.min(4, karts.length));
      while (a >= 1 && karts.length) { a -= 1; const k = karts[Math.floor(rnd() * karts.length)], r = 8 + rnd() * 40, an = k.yaw + (rnd() - 0.5) * 2.4, x = k.x + Math.cos(an) * r, z = k.z + Math.sin(an) * r;
        P.emit(x, heightAt(x, z) + 0.5 + rnd() * 4, z, 2 + rnd() * 2, rnd() * 0.3, (rnd() - 0.5), 3 + rnd() * 2, 1.2, 4, 0.18, "#f2c48e"); } });
  } else if (weather === "fog") {
    Mi = mist(group, T, heightAt, night); ticks.push(t => Mi.tick(t)); views.push(h => Mi.viewH(h));
  } else if (weather === "wind") {
    // ráfagas de arena o de polvo que cruzan la pista
    const dust = def.theme === "canyon" ? "#f2c48e" : def.theme === "coast" ? "#f2e2b8" : def.theme === "forest" ? "#d8bc84" : "#e6e2da";
    let a = 0;
    ticks.push((t, dt, karts) => {
      const gust = 0.55 + 0.45 * Math.sin(t * 0.7) * Math.sin(t * 0.23 + 1);
      a += dt * 170 * gust * Math.min(1, 4 / Math.max(1, karts.length)) * Math.max(1, karts.length);
      while (a >= 1 && karts.length) { a -= 1; const k = karts[Math.floor(rnd() * karts.length)];
        const r = 6 + rnd() * 30, an = k.yaw + (rnd() - 0.5) * 2.2, x = k.x + Math.cos(an) * r - 10, z = k.z + Math.sin(an) * r;
        P.emit(x, heightAt(x, z) + 0.3 + rnd() * 2.5, z, 16 + rnd() * 8, rnd() * 0.6, (rnd() - 0.5) * 3, 1.4 + rnd(), 0.6, 3.6, 0.62, dust); }
    });
  }
  let last = null;
  return {
    tick(t, dt, karts) { if (dt == null) { dt = last == null ? 0 : Math.max(0, Math.min(0.05, t - last)); } last = t; for (const f of ticks) f(t, dt, karts || []); },
    view(h, cam) { for (const f of views) f(h, cam); if (R && cam) R.view(cam); if (SN && cam) SN.cam(cam); },
  };
}
