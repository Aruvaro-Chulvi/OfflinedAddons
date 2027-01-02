/* 🏁 Ruido suave (value noise con interpolación quíntica) y fbm, con semilla */
export function makeNoise(seed = 1) {
  const P = new Uint8Array(512);
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const base = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
  for (let i = 0; i < 512; i++) P[i] = base[i & 255];
  const V = new Float32Array(256); for (let i = 0; i < 256; i++) V[i] = rnd() * 2 - 1;
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const at = (x, z) => V[P[(P[x & 255] + z) & 511]];
  function n2(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = fade(xf), v = fade(zf);
    const a = at(xi, zi), b = at(xi + 1, zi), c = at(xi, zi + 1), d = at(xi + 1, zi + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  function fbm(x, z, oct = 5, lac = 2, gain = 0.5) {
    let s2 = 0, a = 1, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { s2 += a * n2(x * f, z * f); norm += a; a *= gain; f *= lac; }
    return s2 / norm;
  }
  function ridge(x, z, oct = 5) {
    let s2 = 0, a = 1, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { s2 += a * (1 - Math.abs(n2(x * f, z * f))); norm += a; a *= 0.5; f *= 2; }
    return s2 / norm;
  }
  return { n2, fbm, ridge, rnd };
}
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
