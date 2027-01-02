/* ═══════════════════════════════════════════════════════════════════════════
   ☀️ Offlined Karts — luz y agua
   · Rayos de sol: haces suaves que bajan del sol entre los árboles (bosque,
     cañón): dos planos cruzados, aditivos, que se apagan de cerca.
   · La orilla: espuma que va y viene a lo largo de la costa, como olas que
     rompen (manchas blancas que laten, cada una a su ritmo).
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from "three";

const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

export function sunRays({ group, T, heightAt, clear, sunDir, color = "#ffe2a8", count = 18, strength = 0.09 }) {
  const sd = sunDir.clone().normalize(), L = 46;
  if (sd.y < 0.08) return () => { };
  const pos = [], uv = [], idx = [], seed = [];
  const up = sd.clone(), side = new THREE.Vector3(-sd.z, 0, sd.x).normalize(), side2 = new THREE.Vector3().crossVectors(up, side).normalize();
  let k = 0;
  for (let n = 0; n < count * 3 && k < count; n++) {
    const i = Math.floor(hash(n, 7) * T.n), sg = hash(n, 3) > 0.5 ? 1 : -1, d = T.hw[i] + T.edge[i] + 6 + hash(n, 9) * 30;
    const x = T.x[i] - T.tz[i] * sg * d, z = T.z[i] + T.tx[i] * sg * d;
    if (!clear(x, z, 2)) continue;
    const y = heightAt(x, z), w = 3 + hash(n, 1) * 4, base = new THREE.Vector3(x, y, z);
    for (const sv of [side, side2]) {   // dos planos cruzados: se ve desde cualquier lado
      const o = pos.length / 3, a = base.clone().addScaledVector(sv, -w / 2), b = base.clone().addScaledVector(sv, w / 2), c = b.clone().addScaledVector(up, L), e = a.clone().addScaledVector(up, L);
      pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...e.toArray()); uv.push(0, 0, 1, 0, 1, 1, 0, 1); seed.push(n, n, n, n);
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    k++;
  }
  if (!k) return () => { };
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("seed", new THREE.Float32BufferAttribute(seed, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uT: { value: 0 }, uS: { value: strength } },
    vertexShader: `attribute float seed; varying vec2 vUv; varying float vD; varying float vSeed; void main(){ vUv = uv; vSeed = seed; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uT; uniform float uS; varying vec2 vUv; varying float vD; varying float vSeed;
      void main(){ float across = sin(3.14159 * vUv.x); across *= across;
        float along = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
        float shimmer = 0.75 + 0.25 * sin(uT * 0.6 + vSeed * 1.7);
        float a = across * along * shimmer * uS * smoothstep(8.0, 30.0, vD) * (1.0 - smoothstep(250.0, 420.0, vD));
        if (a < 0.002) discard; gl_FragColor = vec4(uC * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  m.userData.keep = true;
  const mesh = new THREE.Mesh(g, m); mesh.name = "sunRays"; mesh.renderOrder = 3; mesh.frustumCulled = false; group.add(mesh);
  return t => { m.uniforms.uT.value = t; };
}

export function shoreFoam({ group, x0, z0, x1, z1, heightAt, water, near = () => true, max = 2600 }) {
  const list = [], STEP = 3;
  for (let z = z0; z < z1 && list.length < max; z += STEP) for (let x = x0; x < x1 && list.length < max; x += STEP) {
    const h = heightAt(x, z);
    if (h > water + 0.05 || h < water - 0.9 || !near(x, z)) continue;
    // en la orilla: algún vecino ya está fuera del agua
    if (Math.max(heightAt(x + STEP, z), heightAt(x - STEP, z), heightAt(x, z + STEP), heightAt(x, z - STEP)) < water + 0.05) continue;
    const gx = heightAt(x + 1, z) - heightAt(x - 1, z), gz = heightAt(x, z + 1) - heightAt(x, z - 1);   // hacia tierra
    list.push([x + (hash(x, z) - 0.5) * 2, z + (hash(z, x) - 0.5) * 2, Math.atan2(gz, gx), hash(x * 0.3, z * 0.7) * 6.28]);
  }
  if (!list.length) return () => { };
  const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
  const ph = new Float32Array(list.length); list.forEach((l, i) => (ph[i] = l[3]));
  pg.setAttribute("ph", new THREE.InstancedBufferAttribute(ph, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    vertexShader: `attribute float ph; uniform float uT; varying vec2 vUv; varying float vA; varying float vD;
      void main(){ vUv = uv; float w = fract(uT * 0.16 + ph / 6.2831); vA = sin(3.14159 * w);
        vec3 p = position; p.x += (w - 0.5) * 1.6; p.xz *= 0.8 + 0.5 * w;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying float vA; varying float vD;
      void main(){ vec2 q = vUv - 0.5; float r = length(q * vec2(0.8, 1.6)); float a = smoothstep(0.5, 0.2, r) * vA * 0.8 * (1.0 - smoothstep(260.0, 420.0, vD));
        float lace = 0.6 + 0.4 * sin(vUv.x * 18.0 + vUv.y * 7.0); a *= lace; if (a < 0.02) discard; gl_FragColor = vec4(vec3(1.0), a); }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  m.userData.keep = true;
  const im = new THREE.InstancedMesh(pg, m, list.length), o = new THREE.Object3D();
  list.forEach(([x, z, r], i) => { o.position.set(x, water + 0.04, z); o.rotation.set(0, -r, 0); o.scale.set(4.2, 1, 2.4); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.frustumCulled = false; im.name = "foam"; im.renderOrder = 2; group.add(im);
  return t => { m.uniforms.uT.value = t; };
}
