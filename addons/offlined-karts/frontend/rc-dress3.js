/* ═══════════════════════════════════════════════════════════════════════════
   🐑 Offlined Karts — más vida en el decorado
   · Chimeneas con humo en las casas del pueblo (costa, nieve, parque).
   · Rebaños de ovejas que pastan y se mueven despacio, con su pastor (y su
     cayado) y un perro que da vueltas alrededor (costa y bosque).
   · Molinos de viento con las aspas girando en las lomas (costa y parque).
   · Esquiadores bajando por las laderas del pueblo nevado.
   Todo instanciado: unas pocas mallas, y lo que se mueve se actualiza barato.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { merge, scatter } from "./rc-props.js";
import { particles } from "./rc-life.js";

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, s = 8) => new THREE.CylinderGeometry(r1, r2, h, s);
const sph = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
const vcm = (side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ vertexColors: true, side });
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Un sitio libre a cierta distancia de la pista */
function spotNear(T, clear, heightAt, i, dMin, dMax, seed, test = () => true) {
  for (let k = 0; k < 12; k++) {
    const j = (i + Math.floor(hash(seed, k) * 40)) % T.n, sg = hash(k, seed) > 0.5 ? 1 : -1, d = T.hw[j] + T.edge[j] + dMin + hash(seed + k, 3) * (dMax - dMin);
    const x = T.x[j] - T.tz[j] * sg * d, z = T.z[j] + T.tx[j] * sg * d;
    if (clear(x, z, 6) && test(x, z, heightAt(x, z))) return [x, z];
  }
  return null;
}

export function dressMore({ group, def, T, heightAt, clear, water = null, scan = group }) {
  const ticks = [], th = def.theme;
  const P = particles(420); group.add(P.obj); P.mat.uniforms.uH.value = 700;
  let lastT = null;
  ticks.push(t => { const dt = lastT == null ? 0 : Math.max(0, Math.min(0.05, t - lastT)); lastT = t; P.update(dt); });

  // ── chimeneas con humo en las casas ──
  if (["coast", "snow", "park"].includes(th)) {
    const chims = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    scan.traverse(o => {
      if (!o.isInstancedMesh || !/^house[123]$/.test(o.name) || o.userData.lod === "low") return;
      const W = { house1: [8, 7, 3.25], house2: [9, 8, 6.15], house3: [7, 7, 6.15] }[o.name];   // ancho, fondo, altura del alero (la chimenea ya viene con la casa)
      for (let k = 0; k < o.count; k++) {
        if (hash(k, o.count) > 0.45) continue;
        o.getMatrixAt(k, m); m.decompose(v, q, s);
        const off = new THREE.Vector3(W[0] * 0.28, 0, W[1] * 0.15).applyQuaternion(q).multiplyScalar(s.x);
        chims.push([v.x + off.x, v.y + (W[2] + 2.15) * s.y, v.z + off.z]);
      }
    });
    if (chims.length) {
      let acc = 0;
      ticks.push(t => {   // una bocanada cada poco en alguna chimenea: el humo sube, se ensancha y se va con el viento
        acc += 0.016 * Math.min(40, chims.length) * 0.9;
        while (acc >= 1) { acc -= 1; const [x, y, z] = chims[Math.floor(Math.random() * chims.length)];
          P.emit(x, y + 0.2, z, 0.6 + Math.random() * 0.5, 1.4 + Math.random() * 0.6, 0.3 + Math.random() * 0.3, 4 + Math.random() * 2, 0.6, 3.6, 0.5, Math.random() < 0.5 ? "#e8e6e2" : "#cfccc8"); }
      });
    }
  }

  // ── rebaños de ovejas con pastor y perro ──
  if (["coast", "forest"].includes(th)) {
    const sheepG = merge([[sph(0.62, 10, 7), "#f4f2ea", M(0, 0.85, 0, 0, 0, 0, 1.25, 0.82, 0.85), true], [sph(0.3, 8, 6), "#2b2420", M(0.78, 0.95, 0, 0, 0, 0, 1.2, 0.95, 0.85), true],
      [sph(0.24, 8, 6), "#f4f2ea", M(0.62, 1.12, 0), true], [box(0.06, 0.12, 0.2), "#2b2420", M(0.78, 1.1, 0.18, 0.6, 0, 0)], [box(0.06, 0.12, 0.2), "#2b2420", M(0.78, 1.1, -0.18, -0.6, 0, 0)],
      ...[[0.4, 0.22], [0.4, -0.22], [-0.4, 0.22], [-0.4, -0.22]].map(([x, z]) => [cyl(0.06, 0.05, 0.55, 5), "#2b2420", M(x, 0.28, z)])]);
    const dogG = merge([[sph(0.3, 8, 6), "#6a4a30", M(0, 0.45, 0, 0, 0, 0, 1.6, 0.8, 0.8), true], [sph(0.2, 8, 6), "#6a4a30", M(0.48, 0.62, 0), true], [sph(0.08, 6, 4), "#f4f2ea", M(0.6, 0.6, 0)],
      [cyl(0.03, 0.02, 0.35, 4), "#6a4a30", M(-0.45, 0.6, 0, 0, 0, 0.8)], ...[[0.25, 0.12], [0.25, -0.12], [-0.25, 0.12], [-0.25, -0.12]].map(([x, z]) => [cyl(0.045, 0.04, 0.32, 5), "#4a3220", M(x, 0.16, z)])]);
    const staffG = merge([[cyl(0.03, 0.03, 1.9, 5), "#7a5a3a", M(0.32, 0.95, 0.15)], [new THREE.TorusGeometry(0.1, 0.025, 4, 8, Math.PI), "#7a5a3a", M(0.32, 1.92, 0.25, Math.PI / 2, 0, 0)], [cyl(0.32, 0.36, 0.06, 10), "#6a4a30", M(0, 1.83, 0)], [cyl(0.2, 0.22, 0.18, 10), "#6a4a30", M(0, 1.93, 0)]]);
    const flocks = [];
    for (let f = 0; f < 3; f++) {
      const c = spotNear(T, clear, heightAt, Math.floor(T.n * (0.15 + f * 0.3)), 25, 70, 40 + f, (x, z, h) => water == null || h > water + 2);
      if (!c) continue;
      const n = 9 + Math.floor(hash(f, 7) * 6), sheep = [];
      for (let k = 0; k < n; k++) { const a = hash(k, f) * 6.28, r = 2 + hash(f, k) * 9; sheep.push({ x: c[0] + Math.cos(a) * r, z: c[1] + Math.sin(a) * r, yaw: hash(k, k + f) * 6.28, tx: 0, tz: 0, wait: hash(k, 3) * 5, ph: k }); }
      flocks.push({ c, sheep, dogA: hash(f, 1) * 6.28, sh: [c[0] + 11, c[1] - 6] });
    }
    if (flocks.length) {
      const all = flocks.flatMap(f => f.sheep), sim = new THREE.InstancedMesh(sheepG, vcm(), all.length), dog = new THREE.InstancedMesh(dogG, vcm(), flocks.length);
      sim.frustumCulled = false; dog.frustumCulled = false; group.add(sim, dog);
      // los pastores: una persona más (del catálogo) con cayado y sombrero
      const shep = flocks.map((f, k) => { const [x, z] = f.sh; return [x, heightAt(x, z), z, hash(k, 2) * 6, 1, ["#5a6a3a", "#7a5a3a", "#3a5a7a"][k % 3]]; });
      scatter(group, "person", shep, { shadow: false, keepOrder: true });
      const st = new THREE.InstancedMesh(staffG, vcm(), shep.length); shep.forEach(([x, y, z, r], k) => st.setMatrixAt(k, M(x, y, z, 0, -r, 0))); st.computeBoundingSphere(); group.add(st);
      let last = null;
      ticks.push(t => {
        const dt = last == null ? 0 : Math.max(0, Math.min(0.05, t - last)); last = t;
        let k = 0;
        for (const f of flocks) {
          for (const s of f.sheep) {
            // pacen un rato y luego dan unos pasos hacia otro sitio cercano (sin alejarse del rebaño)
            s.wait -= dt;
            if (s.wait <= 0 && !s.go) { const a = Math.random() * 6.28, r = 1.5 + Math.random() * 9; s.tx = f.c[0] + Math.cos(a) * r; s.tz = f.c[1] + Math.sin(a) * r; s.go = true; }
            let bob = Math.sin(t * 2 + s.ph) * 0.03, head = 0;
            if (s.go) { const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz); if (d < 0.3) { s.go = false; s.wait = 3 + Math.random() * 6; } else { const yw = Math.atan2(dz, dx); s.yaw += Math.atan2(Math.sin(yw - s.yaw), Math.cos(yw - s.yaw)) * Math.min(1, dt * 3); s.x += Math.cos(s.yaw) * 0.9 * dt; s.z += Math.sin(s.yaw) * 0.9 * dt; bob = Math.abs(Math.sin(t * 9 + s.ph)) * 0.06; } }
            else head = 0.35 + Math.sin(t * 1.5 + s.ph) * 0.08;   // cabeza abajo: comiendo
            sim.setMatrixAt(k++, M(s.x, heightAt(s.x, s.z) + bob, s.z, 0, -s.yaw, -head * 0.4));
          }
          // el perro da vueltas alrededor del rebaño
          f.dogA += dt * 0.5; const r = 14 + Math.sin(t * 0.3) * 3, dx = f.c[0] + Math.cos(f.dogA) * r, dz = f.c[1] + Math.sin(f.dogA) * r;
          dog.setMatrixAt(flocks.indexOf(f), M(dx, heightAt(dx, dz) + Math.abs(Math.sin(t * 12)) * 0.08, dz, 0, -(f.dogA + Math.PI / 2), 0));
        }
        sim.instanceMatrix.needsUpdate = true; dog.instanceMatrix.needsUpdate = true;
      });
    }
  }

  // ── molinos de viento en las lomas ──
  if (["coast", "park"].includes(th)) {
    const mills = [];
    for (let k = 0; k < 4; k++) { const c = spotNear(T, clear, heightAt, Math.floor(T.n * (0.1 + k * 0.23)), 40, 120, 70 + k, (x, z, h) => water == null || h > water + 3); if (c) mills.push([c[0], heightAt(c[0], c[1]), c[1], hash(k, 4) * 6.28]); }
    if (mills.length) {
      const tower = merge([[cyl(2.0, 2.6, 9, 14), "#f4f2ea", M(0, 4.5, 0), true], [new THREE.ConeGeometry(2.4, 2.4, 14), "#a24a32", M(0, 10.2, 0)], [box(0.9, 1.6, 0.2), "#6a4a30", M(0, 0.8, 2.45)], [box(0.7, 0.8, 0.15), "#2f6fa8", M(0, 5.5, 2.25)]]);
      const sails = merge([[cyl(0.25, 0.25, 0.8, 8), "#6a4a30", M(0, 0, 0.4, Math.PI / 2, 0, 0)], ...[0, 1, 2, 3].flatMap(k => [[box(0.25, 5.2, 0.12), "#7a5a3a", M(Math.cos(k * Math.PI / 2) * 2.6, Math.sin(k * Math.PI / 2) * 2.6, 0.75, 0, 0, k * Math.PI / 2 - Math.PI / 2)], [box(1.1, 4.4, 0.05), "#f4f2ea", M(Math.cos(k * Math.PI / 2) * 2.9 + Math.cos(k * Math.PI / 2 + Math.PI / 2) * 0.6, Math.sin(k * Math.PI / 2) * 2.9 + Math.sin(k * Math.PI / 2 + Math.PI / 2) * 0.6, 0.8, 0, 0, k * Math.PI / 2 - Math.PI / 2)]])]);
      const tw = new THREE.InstancedMesh(tower, vcm(), mills.length), sl = new THREE.InstancedMesh(sails, vcm(THREE.DoubleSide), mills.length);
      mills.forEach(([x, y, z, r], k) => tw.setMatrixAt(k, M(x, y - 0.3, z, 0, r, 0))); tw.computeBoundingSphere(); tw.castShadow = true; sl.frustumCulled = false; group.add(tw, sl);
      ticks.push(t => { mills.forEach(([x, y, z, r], k) => { const o = new THREE.Vector3(0, 8.2, 2.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), r); sl.setMatrixAt(k, new THREE.Matrix4().makeRotationY(r).multiply(new THREE.Matrix4().makeRotationZ(t * 0.7 + k)).setPosition(x + o.x, y + o.y, z + o.z)); }); sl.instanceMatrix.needsUpdate = true; });
    }
  }

  // ── esquiadores bajando por las laderas (pueblo nevado) ──
  if (th === "snow") {
    const runs = [];
    for (let k = 0; k < 6; k++) { const c = spotNear(T, clear, heightAt, Math.floor(T.n * k / 6), 60, 160, 90 + k); if (!c) continue;
      // la dirección de bajada: hacia donde baja el terreno
      const e = 4, gx = heightAt(c[0] + e, c[1]) - heightAt(c[0] - e, c[1]), gz = heightAt(c[0], c[1] + e) - heightAt(c[0], c[1] - e), L = Math.hypot(gx, gz) || 1;
      const r = { x0: c[0] + gx / L * 40, z0: c[1] + gz / L * 40, dx: -gx / L, dz: -gz / L, len: 80, ph: hash(k, 1) * 80 };
      let ok = true; for (let u = 0; u <= 80 && ok; u += 4) for (const w of [-6, 0, 6]) if (!clear(r.x0 + r.dx * u - r.dz * w, r.z0 + r.dz * u + r.dx * w, 3)) ok = false;   // la bajada entera, lejos de la pista
      if (ok) runs.push(r); }
    if (runs.length) {
      const skier = merge([[sph(0.18, 8, 6), "#e8c4a0", M(0, 1.5, 0)], [sph(0.19, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), "#d8332a", M(0, 1.55, 0)], [cyl(0.2, 0.24, 0.7, 8), "#2f7fbf", M(0, 1.0, 0, 0, 0, -0.25)],
        [cyl(0.08, 0.07, 0.7, 5), "#2b2c30", M(-0.05, 0.4, 0.12, 0, 0, 0.3)], [cyl(0.08, 0.07, 0.7, 5), "#2b2c30", M(-0.05, 0.4, -0.12, 0, 0, 0.3)],
        [box(1.7, 0.04, 0.1), "#f2c230", M(0.1, 0.03, 0.14)], [box(1.7, 0.04, 0.1), "#f2c230", M(0.1, 0.03, -0.14)], [cyl(0.015, 0.015, 1.2, 4), "#9aa0a6", M(0.2, 0.7, 0.35, 0, 0, -0.5)], [cyl(0.015, 0.015, 1.2, 4), "#9aa0a6", M(0.2, 0.7, -0.35, 0, 0, -0.5)]]);
      const im = new THREE.InstancedMesh(skier, vcm(), runs.length); im.frustumCulled = false; group.add(im);
      ticks.push(t => {
        runs.forEach((r, k) => { const u = (t * 7 + r.ph) % r.len, wig = Math.sin(u * 0.25) * 6, nx = -r.dz, nz = r.dx;
          const x = r.x0 + r.dx * u + nx * wig, z = r.z0 + r.dz * u + nz * wig; im.setMatrixAt(k, M(x, heightAt(x, z), z, Math.cos(u * 0.25) * 0.25, -Math.atan2(r.dz + nz * Math.cos(u * 0.25) * 0.4, r.dx + nx * Math.cos(u * 0.25) * 0.4), 0));
          if (Math.random() < 0.3) P.emit(x, heightAt(x, z) + 0.1, z, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), 0.8, 0.3, 1.4, 0.5, "#ffffff"); });
        im.instanceMatrix.needsUpdate = true;
      });
    }
  }
  return t => ticks.forEach(f => f(t));
}
