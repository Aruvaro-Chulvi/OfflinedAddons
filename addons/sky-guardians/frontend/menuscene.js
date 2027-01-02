/* ═══════════════════════════════════════════════════════════════════════════
   🌅 Arcade Flow Sky Defender — escena 3D de «Mi nave»
   La nave elegida, girando en una avenida de la ciudad del juego (la misma, arena.js), a la hora dorada, con la torre detrás.
   ═══════════════════════════════════════════════════════════════════════════ */
import { createTower, TOWER_SCALE } from "./tower.js";
import { disposeModel } from "./models.js";

const SHIP = [0, 105, -1500];                 // dónde está la nave: en la avenida principal, a 1,5 km de la torre

const HOUR = 3;                               // la hora del cielo (minuto de partida: tarde dorada, sky.js)

// La portada se dibuja a 30 fps como mucho: es un fondo, y a 60 fps (o más) gastaba GPU y batería
// mientras solo se leen los menús. Con «Rendimiento» (opts.lite), además a resolución 1×.
// Tiene su propio contexto WebGL: menu.js la crea al enseñar el menú y la libera entera (dispose) al empezar la
// partida, para que no ocupe memoria de la gráfica durante el combate. Un lienzo con el contexto perdido no se puede
// reutilizar: cada escena nueva va en un lienzo nuevo.
const MENU_FRAME_MS = 1000 / 30;
const pixelRatio = lite => (lite ? 1 : Math.min(devicePixelRatio, 2));
export function createMenuScene(api, canvas, opts = {}) {
  const { THREE } = api;
  const dummy = { start() { }, stop() { }, plane() { }, setLite() { }, dispose() { } };
  let r = null; try { r = new THREE.WebGLRenderer({ canvas, antialias: !api.Post }); } catch { return dummy; }
  r.setPixelRatio(pixelRatio(opts.lite)); r.toneMapping = THREE.NoToneMapping;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // Con el motor v5, los mismos contornos de tinta que en la partida
  let post = null; if (api.Post) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; post = new api.Post(r); post.setToon(true); post.setQuality("mid"); }

  const sc = new THREE.Scene();
  sc.fog = new THREE.Fog(0xf0c8a0, 4800, 15500);
  const cam = new THREE.PerspectiveCamera(42, 1, 3, 20000);
  // El cielo, la luz y sus colores son los de la ciudad (sky.js), a una hora fija
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1), sun = new THREE.DirectionalLight(0xffffff, 2); sc.add(hemi, sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 1.4;
  Object.assign(sun.shadow.camera, { left: -500, right: 500, top: 500, bottom: -500, near: 50, far: 7000 });
  const C = () => new THREE.Color(), SKY = { zen: C(), hor: C(), sun: C(), hemS: C(), hemG: C() };
  function light() {
    city.sky.set(HOUR); const h = city.skyTint(SKY, null);
    hemi.color.copy(SKY.hemS); hemi.groundColor.copy(SKY.hemG); hemi.intensity = SKY.hemI; sun.color.copy(SKY.sun); sun.intensity = SKY.sunI; sc.fog.color.copy(SKY.hor);
    sun.target.position.set(SHIP[0], 0, SHIP[2] + 300); sun.position.copy(sun.target.position).addScaledVector(h.light, 3000); sun.target.updateMatrixWorld();
  }

  // ── Torre ──
  const tower = createTower(THREE, { seed: 7, scale: TOWER_SCALE }); sc.add(tower.root);

  // ── Nave del jugador ──
  let plane = null, planeId = null, planeKey = null, run = false, snap = true, last = 0;
  function setPlane(id) {
    const P = api.AIRCRAFT.find(a => a.id === id); if (!P) return;
    const key = id + ":" + (P.livery || ""); if (key === planeKey) return; planeKey = key; planeId = id;
    if (plane) disposeModel(plane);   // la anterior (otra nave o librea): fuera y liberada
    plane = api.buildModel(P); plane.traverse(c => { if (c.name === "cockpit" || c.name === "gear") c.visible = false; }); sc.add(plane);
  }
  const camPos = V(0, 0, 0), camLook = V(0, 0, 0), wantPos = V(0, 0, 0), wantLook = V(0, 0, 0);

  function frame(now) {
    if (!run) return; requestAnimationFrame(frame);
    if (now - last < MENU_FRAME_MS - 1) return;   // 30 fps como mucho
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * r.getPixelRatio()) || canvas.height !== Math.floor(h * r.getPixelRatio())) {
      r.setSize(w, h, false); if (post) post.setSize(canvas.width, canvas.height); cam.aspect = w / Math.max(1, h);
      const shift = w <= 700 ? 0 : w * 0.24;           // la nave, a la derecha del panel
      if (shift) cam.setViewOffset(w, h, -shift, 0, w, h); else cam.clearViewOffset();
      cam.updateProjectionMatrix();
    }
    const P = planeId && api.AIRCRAFT.find(a => a.id === planeId);

    if (plane && P) {
      const L = Math.max(P.len, P.span);
      plane.position.set(...SHIP); plane.rotation.set(0, now / 4000, 0);
      wantPos.set(SHIP[0] + L * 0.12, SHIP[1] + L * 0.3, SHIP[2] - L * 1.75); wantLook.set(SHIP[0] + L * 0.16, SHIP[1] + L * 0.34, SHIP[2]);
    }
    if (city) { light(); city.update(dt, cam); }
    if (snap) { snap = false; camPos.copy(wantPos); camLook.copy(wantLook); }   // al abrir, la cámara ya en su sitio
    camPos.lerp(wantPos, 1 - Math.exp(-dt * 2.2)); camLook.lerp(wantLook, 1 - Math.exp(-dt * 2.2));
    cam.position.copy(camPos); cam.lookAt(camLook);
    const scale = r.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360));
    tower.update(dt, { night: false, light: 1, camPos: cam.position, scale });
    if (post) post.render(sc, cam, {}); else r.render(sc, cam);
  }
  camPos.set(SHIP[0], SHIP[1], SHIP[2] - 40); camLook.set(...SHIP);
  // La ciudad es la del juego: se toma prestada mientras se mira la nave (un objeto solo puede estar en una escena)
  let city = null;
  function borrow() {
    const a = opts.city && opts.city(); if (!a) return;
    if (city && city !== a) giveBack();
    city = a; if (a.root.parent !== sc) sc.add(a.root);
    a.resetLife(); a.showGates(false);
    tower.root.position.y = a.groundAt(0, 0);
  }
  function giveBack() { if (city && city.root.parent === sc) sc.remove(city.root); city = null; }
  // Liberarlo todo: lo propio de la escena, la torre, las naves y el contexto WebGL
  let dead = false;
  function dispose() {
    if (dead) return; dead = true; run = false;
    giveBack();   // antes de liberar nada: la ciudad es de la partida
    if (plane) { disposeModel(plane); plane = null; }
    tower.dispose();
    const geos = new Set(), mats = new Set(), texs = new Set();
    sc.traverse(o => {
      if (o.geometry) geos.add(o.geometry);
      for (const m of o.material ? [].concat(o.material) : []) { mats.add(m); for (const v of Object.values(m)) if (v && v.isTexture) texs.add(v); }
    });
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    for (const x of texs) x.dispose();
    sc.clear(); if (post) post.dispose();
    r.dispose(); r.forceContextLoss();   // el contexto, fuera ya (sin esperar al recolector)
  }
  return {
    start() { if (dead) return; borrow(); if (!run) { run = snap = true; last = performance.now(); requestAnimationFrame(frame); } },
    stop() { run = false; },
    plane: setPlane,
    /** «Rendimiento» cambiado en Ajustes con la portada a la vista */
    setLite(on) { if (!dead) r.setPixelRatio(pixelRatio(on)); },   // frame() ajusta el tamaño al ver el cambio
    dispose,
  };
}
