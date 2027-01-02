/* ═══════════════════════════════════════════════════════════════════════════
   🚀 Arcade Flow Sky Defender — los cascos de las naves: la tuya (blanca y de color, tres motores azules, como la de la
   portada) y las enemigas (negras y rojas, angulosas). Diseños propios.
   Todas miran hacia −Z. Se hacen con dos piezas: hull (casco por secciones) y slab (placa con forma), de caras planas.
   ═══════════════════════════════════════════════════════════════════════════ */

const flat = (THREE, tris) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3)); g.computeVertexNormals(); return g; };
/** Casco: secciones [z, medio ancho, alto, bajo, (x del centro), (y del centro)] de seis lados, de proa a popa */
function hull(THREE, secs, mat) {
  const T = [], ring = ([z, w, t, b, cx = 0, cy = 0]) => [[w, 0], [w * 0.55, t], [-w * 0.55, t], [-w, 0], [-w * 0.55, b], [w * 0.55, b]].map(([x, y]) => [x + cx, y + cy, z]);
  const R = secs.map(ring), tri = (a, b, c) => T.push(...a, ...b, ...c);
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, a = R[k][i], b = R[k][j], c = R[k + 1][j], d = R[k + 1][i]; tri(a, b, c); tri(a, c, d); }
  const A = R[0], Z = R[R.length - 1]; for (let i = 1; i < 5; i++) { tri(A[0], A[i + 1], A[i]); tri(Z[0], Z[i], Z[i + 1]); }
  return new THREE.Mesh(flat(THREE, T), mat);
}
/** Placa: polígono convexo [[x, z]…] visto desde arriba, con grosor th; y0 en x = 0 y caída dh por metro. mir: también la del otro lado */
function slab(THREE, pts, { y = 0, th = 0.2, dh = 0, mir = true, bev = 0.18 }, mat) {
  const T = [], tri = (a, b, c) => T.push(...a, ...b, ...c);
  for (const s of mir ? [1, -1] : [1]) {
    let P = pts.map(([x, z]) => [x * s, z]); let ar = 0; P.forEach(([x, z], i) => { const [u, v] = P[(i + 1) % P.length]; ar += x * v - u * z; });
    if (ar > 0) P = P.slice().reverse();                        // siempre el mismo sentido: las caras, hacia fuera
    const cx = P.reduce((q, p) => q + p[0], 0) / P.length, cz = P.reduce((q, p) => q + p[1], 0) / P.length;
    const Y = x => y + Math.abs(x) * dh, up = P.map(([x, z]) => { const X = x + (cx - x) * bev, Z = z + (cz - z) * bev; return [X, Y(X) + th / 2, Z]; }), dn = P.map(([x, z]) => { const X = x + (cx - x) * bev, Z = z + (cz - z) * bev; return [X, Y(X) - th / 2, Z]; }), md = P.map(([x, z]) => [x, Y(x), z]);
    const n = P.length;
    for (let i = 1; i < n - 1; i++) { tri(up[0], up[i], up[i + 1]); tri(dn[0], dn[i + 1], dn[i]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(md[i], md[j], up[j]); tri(md[i], up[j], up[i]); tri(dn[i], dn[j], md[j]); tri(dn[i], md[j], md[i]); }
  }
  return new THREE.Mesh(flat(THREE, T), mat);
}
const glow = (THREE, c) => new THREE.MeshBasicMaterial({ color: c });
function nozzle(THREE, K, g, x, y, z, r, dark, lit) {
  const n = K.cyl(r * 1.12, r, r * 1.5, dark, 14); n.rotation.x = Math.PI / 2; n.position.set(x, y, z - r * 0.5); g.add(n);
  const c = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 16), lit); c.position.set(x, y, z + r * 0.27); g.add(c);
}

/** La nave del jugador. P.color: el color de la librea · P.trim: detalles · P.liv.belly: los paneles claros */
export function buildShip(THREE, K, P, L) {
  // vivos: con algo de luz propia, para que el color de cada uno se reconozca también de noche
  const vivid = (c, gl, k) => { const m = K.paint(c, gl).clone(); if (m.emissive) m.emissive.set(c).multiplyScalar(k); return m; };
  const g = new THREE.Group(), base = vivid(P.color, 95, 0.42), trim = vivid(P.trim, 80, 0.4), light = vivid(new THREE.Color(L.belly).getHex(), 95, 0.22), dark = K.paint(0x14161d, 60), lit = glow(THREE, 0x9fe8ff);
  g.add(hull(THREE, [[-6.2, 0.1, 0.05, -0.05], [-4.6, 0.55, 0.22, -0.22], [-2.2, 1.15, 0.5, -0.42], [1.2, 1.45, 0.66, -0.55], [3.9, 1.25, 0.6, -0.5], [4.5, 0.95, 0.45, -0.4]], light));
  g.add(hull(THREE, [[-5.0, 0.16, 0.3, 0.1], [-2.4, 0.5, 0.62, 0.3], [1.4, 0.62, 0.86, 0.4], [4.2, 0.45, 0.74, 0.35]], base));                 // lomo de color
  for (const s of [-1, 1]) {
    g.add(hull(THREE, [[-3.3, 0.16, 0.16, -0.16, s * 1.35, -0.1], [-1.4, 0.55, 0.42, -0.42, s * 1.7, -0.08], [2.6, 0.72, 0.5, -0.5, s * 1.85, -0.06], [4.3, 0.55, 0.42, -0.42, s * 1.85, -0.06]], base));   // góndolas
    g.add(hull(THREE, [[-3.6, 0.09, 0.1, -0.1, s * 1.37, -0.1], [-3.0, 0.14, 0.14, -0.14, s * 1.42, -0.1]], dark));
    const gun = K.cyl(0.07, 0.07, 1.7, dark, 8); gun.rotation.x = Math.PI / 2; gun.position.set(s * 2.9, -0.42, -1.5); g.add(gun);
  }
  const can = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), K.GLASS()); can.scale.set(1, 1.15, 2.3); can.position.set(0, 0.5, -1.6); g.add(can);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.06, 6, 24).rotateX(Math.PI / 2), trim); rim.scale.set(1, 1, 2.3); rim.position.set(0, 0.52, -1.6); g.add(rim);
  // Alas en garra: placa de color, franja clara y punta curvada hacia atrás
  const dh = -0.1, y = 0.12;
  g.add(slab(THREE, [[1.9, -1.5], [3.7, -0.9], [3.7, 1.9], [1.9, 2.7]], { y, th: 0.34, dh, bev: 0.08 }, base));
  g.add(slab(THREE, [[3.7, -0.95], [4.4, -0.6], [4.4, 1.95], [3.7, 1.9]], { y, th: 0.36, dh, bev: 0.06 }, light));
  g.add(slab(THREE, [[4.4, -0.6], [5.5, 0.5], [6.0, 2.0], [4.4, 1.95]], { y, th: 0.3, dh, bev: 0.1 }, base));
  g.add(slab(THREE, [[5.15, 1.95], [6.0, 2.0], [6.15, 3.9]], { y, th: 0.22, dh, bev: 0.12 }, trim));
  g.add(slab(THREE, [[1.9, -1.62], [4.4, -0.72], [4.4, -0.52], [1.9, -1.36]], { y: y + 0.04, th: 0.3, dh, bev: 0.05 }, trim));   // borde de ataque
  for (const s of [-1, 1]) { const f = K.fin({ root: 1.5, tip: 0.6, height: 1.25, sweep: 0.9, thick: 0.1, mat: base }); f.position.set(s * 1.85, 0.36, 3.0); f.rotation.z = -s * 0.42; g.add(f); }
  nozzle(THREE, K, g, 0, 0.05, 4.95, 0.82, dark, lit); for (const s of [-1, 1]) nozzle(THREE, K, g, s * 1.85, -0.06, 4.7, 0.52, dark, lit);
  // Llamas (crecen al acelerar: shipFlames)
  const fl = new THREE.Group(); fl.name = "sgflames"; fl.position.z = 5.1;
  const outer = new THREE.MeshBasicMaterial({ color: 0x0a7dff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), core = new THREE.MeshBasicMaterial({ color: 0x8fe6ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const [x, yy, r, l] of [[0, 0.05, 0.72, 3.6], [-1.85, -0.06, 0.45, 2.5], [1.85, -0.06, 0.45, 2.5]]) for (const [m, k, q] of [[outer, 1, 1], [core, 0.55, 0.62]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r * k, l * q, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, l * q / 2), m); c.position.set(x, yy, 0); c.renderOrder = 4; fl.add(c);
  }
  g.add(fl);
  return g;
}
/** Las llamas de una nave, según el acelerador (0–1) y el turbo */
export function shipFlames(model, thr, turbo) {
  const u = model.userData, fl = u.sgfl === undefined ? (u.sgfl = model.getObjectByName("sgflames") || null) : u.sgfl; if (!fl) return;
  const k = (0.35 + 0.75 * thr + (turbo ? 1.1 : 0)) * (0.88 + Math.random() * 0.24), w = turbo ? 1.25 : 1; fl.scale.set(w, w, k);
}

// ── Bando enemigo: pizarra violeta, rojo y motores encendidos ──
const K0 = (THREE, K) => ({ body: K.paint(0x5c5674, 80), plate: K.paint(0x8d86a6, 60), red: K.paint(0xff3a2a, 80), lit: glow(THREE, 0xff2a14), hot: glow(THREE, 0xff7a3a) });
const burn = (THREE, g, m, x, y, z, r, l) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, l, 8).rotateX(Math.PI / 2), m.lit); c.position.set(x, y, z + l / 2); g.add(c); };
const wrap = (THREE, k, f) => { const g = new THREE.Group(), i = new THREE.Group(); f(i); i.scale.setScalar(k); g.add(i); return g; };

/** Caza: flecha larga con dos cuchillas hacia delante */
export const raider = (THREE, K) => wrap(THREE, 1.25, g => {
  const m = K0(THREE, K);
  g.add(hull(THREE, [[-6.6, 0.06, 0.04, -0.04], [-3.4, 0.55, 0.32, -0.3], [0.4, 0.95, 0.55, -0.45], [3.6, 0.8, 0.45, -0.4], [4.4, 0.5, 0.3, -0.3]], m.body));
  g.add(hull(THREE, [[-3.6, 0.12, 0.42, 0.2], [-1.6, 0.34, 0.66, 0.3], [0.8, 0.3, 0.72, 0.4]], m.red));
  g.add(slab(THREE, [[0.6, -0.4], [2.6, -2.6], [2.9, 0.4], [0.7, 3.0]], { y: 0, th: 0.26, dh: -0.06 }, m.plate));
  g.add(slab(THREE, [[2.45, -3.6], [2.95, -2.2], [2.95, 1.0], [2.45, 0.6]], { y: 0, th: 0.3, dh: -0.06 }, m.red));
  g.add(slab(THREE, [[2.9, -0.6], [4.9, 2.4], [4.4, 3.4], [2.9, 1.2]], { y: 0, th: 0.16, dh: -0.06 }, m.body));
  g.add(slab(THREE, [[0.75, 1.0], [1.05, 1.0], [1.05, 3.0], [0.75, 3.0]], { y: 0.46, th: 0.1 }, m.lit));
  for (const s of [-1, 1]) { const f = K.fin({ root: 1.8, tip: 0.5, height: 1.3, sweep: 1.4, thick: 0.1, mat: m.red }); f.position.set(s * 0.7, 0.3, 2.4); f.rotation.z = -s * 0.5; g.add(f); burn(THREE, g, m, s * 0.42, 0, 4.4, 0.34, 1.7); }
});
/** Nave de ataque: casco ancho con dos brazos y un cañón a cada lado */
export const striker = (THREE, K) => wrap(THREE, 1.3, g => {
  const m = K0(THREE, K);
  g.add(hull(THREE, [[-4.6, 0.3, 0.16, -0.2], [-2.0, 0.95, 0.5, -0.5], [2.0, 1.25, 0.65, -0.6], [4.2, 0.9, 0.5, -0.45]], m.body));
  g.add(hull(THREE, [[-3.0, 0.2, 0.42, 0.2], [-0.6, 0.5, 0.78, 0.3], [2.8, 0.42, 0.72, 0.4]], m.red));
  g.add(slab(THREE, [[1.0, -1.4], [3.4, -1.0], [3.4, 1.8], [1.0, 2.8]], { y: 0, th: 0.36, dh: 0.05 }, m.plate));
  for (const s of [-1, 1]) {
    g.add(hull(THREE, [[-4.4, 0.14, 0.14, -0.14, s * 3.7, 0.15], [-2.4, 0.42, 0.36, -0.36, s * 3.7, 0.15], [2.6, 0.5, 0.42, -0.42, s * 3.7, 0.15], [3.4, 0.34, 0.3, -0.3, s * 3.7, 0.15]], m.body));
    g.add(slab(THREE, [[s * 4.0, -1.4], [s * 5.6, 1.6], [s * 5.3, 2.9], [s * 4.0, 1.6]], { y: 0.1, th: 0.18, dh: 0.05, mir: false }, m.red));
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 3.4), m.lit); e.position.set(s * 3.7, 0.6, 0); g.add(e);
    burn(THREE, g, m, s * 3.7, 0.15, 3.4, 0.3, 1.4); burn(THREE, g, m, s * 0.5, 0, 4.2, 0.36, 1.6);
  }
});
/** Dron: punta de flecha con un ojo rojo */
export const dart = (THREE, K) => wrap(THREE, 1.5, g => {
  const m = K0(THREE, K);
  g.add(hull(THREE, [[-1.9, 0.05, 0.03, -0.03], [-0.4, 0.34, 0.24, -0.2], [1.3, 0.26, 0.18, -0.16]], m.body));
  g.add(slab(THREE, [[0.2, -0.7], [1.6, 1.3], [1.3, 1.8], [0.2, 1.0]], { y: 0, th: 0.12, dh: 0.08 }, m.red));
  const e = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), m.lit); e.position.set(0, 0.1, -1.0); g.add(e); burn(THREE, g, m, 0, 0, 1.3, 0.17, 1.0);
});
/** Misil de crucero (y, en pequeño, el del helicóptero) */
export const lance = (THREE, K) => wrap(THREE, 1.2, g => {
  const m = K0(THREE, K);
  g.add(hull(THREE, [[-3.6, 0.04, 0.04, -0.04], [-2.4, 0.34, 0.32, -0.32], [2.4, 0.36, 0.34, -0.34], [2.9, 0.24, 0.22, -0.22]], m.body));
  for (const z of [-1.7, 1.2]) g.add(hull(THREE, [[z, 0.4, 0.38, -0.38], [z + 0.35, 0.4, 0.38, -0.38]], m.lit));
  g.add(slab(THREE, [[0.3, 0.2], [1.5, 1.2], [1.5, 1.6], [0.3, 1.3]], { y: 0, th: 0.08 }, m.red));
  for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.7), m.red); f.position.z = 2.4; f.rotation.z = k * Math.PI / 2 + Math.PI / 4; f.translateY(0.55); g.add(f); }
  burn(THREE, g, m, 0, 0, 2.9, 0.28, 2.0);
});
/** Cañonera: dos rotores carenados a los lados (giran: «rotor» y «trotor») */
export const gunship = (THREE, K) => {
  const m = K0(THREE, K), g = new THREE.Group();
  g.add(hull(THREE, [[-5.6, 0.3, 0.2, -0.35], [-3.0, 1.0, 0.75, -0.8], [1.5, 1.35, 1.0, -0.95], [5.0, 0.7, 0.6, -0.4], [6.4, 0.3, 0.4, 0]], m.body));
  g.add(hull(THREE, [[-4.4, 0.35, 0.6, 0.1], [-2.6, 0.7, 1.05, 0.3], [0.0, 0.6, 1.15, 0.5]], m.red));
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 0.5), m.lit); visor.position.set(0, 0.35, -4.4); g.add(visor);
  g.add(slab(THREE, [[1.0, -0.9], [3.0, -0.6], [3.0, 0.8], [1.0, 1.3]], { y: 0.1, th: 0.34 }, m.plate));
  for (const s of [-1, 1]) {
    const x = s * 5.1, duct = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.3, 6, 24).rotateX(Math.PI / 2), m.body); duct.position.set(x, 0.1, 0); g.add(duct);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.09, 5, 24).rotateX(Math.PI / 2), m.lit); ring.position.set(x, 0.42, 0); g.add(ring);
    const r = new THREE.Group(); r.name = s < 0 ? "rotor" : "trotor"; r.position.set(x, 0.12, 0); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.06, 0.34), m.plate); b.rotation.y = k * Math.PI / 3; r.add(b); } g.add(r);
    const pod = hull(THREE, [[-2.6, 0.2, 0.2, -0.2, s * 2.0, -0.6], [0.8, 0.3, 0.3, -0.3, s * 2.0, -0.6]], m.red); g.add(pod);
  }
  for (const s of [-1, 1]) { const f = K.fin({ root: 1.6, tip: 0.7, height: 1.8, sweep: 1.0, thick: 0.12, mat: m.red }); f.position.set(s * 0.5, 0.4, 4.6); f.rotation.z = -s * 0.5; g.add(f); }
  return g;
};
/** Bombardero (y, a lo grande, el jefe): ala volante negra con venas rojas. Guarda dónde están los motores para los impactos */
export function bigWing(THREE, K, P) {
  const m = K0(THREE, K), g = new THREE.Group(), big = !!P.boss, s = big ? 1.9 : 1, S = a => a.map(([x, z]) => [x * s, z * s]);
  g.add(hull(THREE, [[-12.5, 0.3, 0.2, -0.2], [-8, 1.6, 1.0, -0.9], [0, 2.4, 1.5, -1.3], [7, 1.9, 1.2, -1.0], [9.5, 1.0, 0.7, -0.6]].map(a => a.map(v => v * s)), m.body));
  g.add(hull(THREE, [[-9.5, 0.5, 1.1, 0.4], [-5.5, 1.0, 1.75, 0.6], [2, 0.9, 2.0, 0.9], [6, 0.5, 1.6, 0.8]].map(a => a.map(v => v * s)), m.red));
  g.add(slab(THREE, S([[1.6, -6.5], [6.5, -0.5], [6.5, 4.8], [1.6, 6.8]]), { y: 0, th: 1.0 * s, dh: 0.02 }, m.plate));
  g.add(slab(THREE, S([[6.5, -0.5], [12.5, 5.6], [12.0, 8.2], [6.5, 4.8]]), { y: 0, th: 0.6 * s, dh: 0.02 }, m.body));
  g.add(slab(THREE, S([[1.9, -6.6], [12.6, 5.4], [12.6, 5.9], [1.9, -5.9]]), { y: 0.06 * s, th: 0.5 * s, dh: 0.02, bev: 0.02 }, m.red));
  g.add(slab(THREE, S([[2.6, 4.9], [6.3, 3.6], [6.3, 4.0], [2.6, 5.4]]), { y: 0.62 * s, th: 0.14 * s }, m.lit));
  for (const q of [-1, 1]) { const f = K.fin({ root: 4 * s, tip: 1.6 * s, height: 3.4 * s, sweep: 2.8 * s, thick: 0.3 * s, mat: m.red }); f.position.set(q * 2.2 * s, 0.8 * s, 5.2 * s); f.rotation.z = -q * 0.45; g.add(f); }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.7 * s, 0.22 * s, 0.6 * s), m.lit); nose.position.set(0, 0.55 * s, -9.6 * s); g.add(nose);
  const engines = [];
  for (const x of big ? [-7.6, -4.4, 4.4, 7.6] : [-4.6, 4.6]) {
    const z = (big ? 1.4 : 1.8) * s, y = 0.75 * s, r = (big ? 0.95 : 0.85) * s;
    const n = hull(THREE, [[-3 * s, r * 0.7, r * 0.7, -r * 0.7], [-1 * s, r, r, -r], [3 * s, r * 0.9, r * 0.9, -r * 0.9]], m.body); n.position.set(x * s, y, z); g.add(n);
    const h = hull(THREE, [[-0.4 * s, r * 1.08, r * 1.08, -r * 1.08], [0.1 * s, r * 1.08, r * 1.08, -r * 1.08]], m.lit); h.position.set(x * s, y, z); g.add(h);
    burn(THREE, g, m, x * s, y, z + 3 * s, r * 0.75, 3.4 * s); engines.push([x * s, y, z]);
  }
  for (const [y, z] of big ? [[1.9, -3], [0.2, 9.8]] : [[0.2, 9.8]]) { const t = new THREE.Mesh(new THREE.SphereGeometry(0.6 * s, 12, 8), m.red); t.position.set(0, y * s, z * s); g.add(t); }
  g.userData.engines = engines;
  return g;
}
