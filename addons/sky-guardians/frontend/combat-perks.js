/* ═══════════════════════════════════════════════════════════════════════════
   Arcade Flow Sky Defender — combate: kits de reparación y anillo, potenciadores y ventajas entre oleadas
   Parte de combat.js (que lo junta todo): lo compartido va en C (estado, funciones de los otros módulos y
   vectores de trabajo C.T, los mismos para todos como cuando era un solo archivo).
   ═══════════════════════════════════════════════════════════════════════════ */
import { POWER, POWER_P, PERKS, KIT_REPAIR, STREAK_KIT } from "./combat-data.js";
import { toon } from "./toon.js";

export function initPerks(C) {
  const { api, THREE, S, scene, t, snd, rum, V, rnd, game, pl, pk, maxHull, maxShield, ammoMax, flaresMax, reach, banner } = C;
  const { _e1 } = C.T;
  // ── Kits de reparación: caen en paracaídas; se recogen volando por encima y se entregan en el anillo verde ──
  const kits = [];
  const ring = { mesh: null, for: null, pos: V() };
  const kitMatBox = toon(THREE, { color: 0x4f6b3a, roughness: 0.7 }), kitMatWhite = toon(THREE, { color: 0xf2f2ee, roughness: 0.6 });
  const kitMatChute = toon(THREE, { color: 0xf08a24, roughness: 0.8, side: THREE.DoubleSide });
  const kitGlow = new THREE.MeshBasicMaterial({ color: 0x6dff8a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  // Geometrías de los kits: una sola vez para todos; el brillo, un material por kit (cada uno parpadea a su ritmo)
  const KG = { box: new THREE.BoxGeometry(2.4, 1.8, 2.4), cross: new THREE.BoxGeometry(1.6, 0.45, 0.05),
    chute: new THREE.SphereGeometry(5, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), line: new THREE.CylinderGeometry(0.03, 0.03, 8.5, 4), glow: new THREE.SphereGeometry(4, 12, 8) };
  // Columna de luz sobre los premios: se ve por encima de los tejados
  const beamGeo = new THREE.CylinderGeometry(2.4, 2.4, 420, 10, 1, true).translate(0, 215, 0);
  const beamMat = css => new THREE.MeshBasicMaterial({ color: css, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beamKit = beamMat(0x35ff6a), beam = mat => { const b = new THREE.Mesh(beamGeo, mat); b.name = "beam"; return b; };
  const HOVER = 62;   // en la ciudad, los premios se quedan flotando en la calle a esta altura
  function kitMesh() {
    const g = new THREE.Group();
    const box = new THREE.Mesh(KG.box, kitMatBox); g.add(box);
    for (const r of [0, Math.PI / 2]) { const c = new THREE.Mesh(KG.cross, kitMatWhite); c.position.z = 1.23; c.rotation.z = r; const c2 = c.clone(); c2.position.z = -1.23; g.add(c, c2); }
    const chute = new THREE.Mesh(KG.chute, kitMatChute); chute.position.y = 9; chute.name = "chute"; g.add(chute);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; const l = new THREE.Mesh(KG.line, kitMatWhite); l.position.set(Math.cos(a) * 2, 4.8, Math.sin(a) * 2); l.rotation.set(Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38); g.add(l); }
    const glow = new THREE.Mesh(KG.glow, kitGlow.clone()); glow.name = "glow"; g.add(glow);
    g.userData.glow = glow; g.add(beam(beamKit));
    return g;
  }
  function addKit(at) {
    if (C.city && !game.training) at = C.street(at, Math.min(240, Math.max(120, at.y)));   // cae a la calle más cercana
    const mesh = kitMesh(); mesh.position.copy(at); scene.add(mesh); kits.push({ p: at.clone(), city: !!C.city && !game.training, state: "fall", t: 0, mesh }); }
  function removeKit(i) { const k = kits[i]; scene.remove(k.mesh); k.mesh.userData.glow.material.dispose(); kits.splice(i, 1); }
  /** La torre acaba de bajar de un límite: un kit seguro en una calle cercana */
  function sosKit() {
    const a = C.rng(500 + game.sos)() * 6.283; addKit(_e1.set(Math.cos(a) * 1300, 150, Math.sin(a) * 1300).clone());
    game.feed.push({ txt: t("kit"), t: 3 });
  }
  function maybeKit(e) {
    if (!["attacker", "bomber", "heli", "boss"].includes(e.kind) || kits.length >= 2 * C.N || game.over) return;
    const p = game.D.kitP * (1 + 0.3 * pk("kits")) * Math.max(0.4, 1 - game.wave * 0.04) * (1 + STREAK_KIT * Math.max(0, pl.streak - 1)) * (e.kind === "boss" ? 3 : e.kind === "bomber" ? 1.5 : 1);
    // sin suerte: cada derribo suma su parte y, al llenar la cuenta, cae un kit. A igual juego, los mismos kits
    if ((game.kitAcc += p) < 1) return; game.kitAcc -= 1;
    addKit(e.pos);
    game.feed.push({ txt: t("kit"), t: 2 });
  }
  const flying = () => S.flight && pl.alive && !(S.crashT > 0);
  function updateKits(dt) {
    for (let i = kits.length - 1; i >= 0; i--) {
      const k = kits[i]; k.t += dt;
      const roof = api.roofAt ? api.roofAt(k.p.x, k.p.z) : null;   // si cae sobre un edificio, se queda en la azotea
      const g = k.city ? api.groundAt(k.p.x, k.p.z) + HOVER : Math.max(api.groundAt(k.p.x, k.p.z), roof ?? -Infinity);
      if (k.state === "fall") { k.p.y -= (k.city ? 14 : 7) * dt; k.p.x += Math.sin(k.t * 0.8) * 2 * dt; if (k.p.y <= g + 0.9) { k.p.y = g + 0.9; k.state = "ground"; k.t = 0; const ch = k.mesh.getObjectByName("chute"); if (ch) ch.visible = false; } }
      else if (k.t > 45) { removeKit(i); continue; }
      k.mesh.position.copy(k.p); k.mesh.rotation.y += dt * 0.6;
      k.mesh.userData.glow.material.opacity = 0.35 + 0.3 * Math.sin(k.t * 6);
      if (C.find(() => flying() && !pl.kit && S.flight.pos.distanceTo(k.p) < reach(42))) {
        pl.kit = true; removeKit(i);
        banner(t("kitGot"), 2.5, "good"); snd("kit"); C.use(0);
      }
    }
    // Anillo verde junto a la torre, mientras se lleva un kit
    const carried = C.any(() => pl.kit);
    if (carried && !game.over) {
      if (!ring.for || ring.for.hp <= 0) {
        ring.for = C.liveTower();
        if (ring.for) {
          const o = ring.for, out = _e1.set(o.x, 0, o.z); if (out.lengthSq() < 1) out.set(1, 0, 0); out.normalize();
          const rd = Math.max(300, C.tR(o) * 3); ring.pos.set(o.x + out.x * rd, o.tw.root.position.y + (C.city ? 170 : Math.max(85 / 132 * C.tH(o), 160)), o.z + out.z * rd);
          if (!ring.mesh) { ring.mesh = new THREE.Mesh(new THREE.TorusGeometry(26, 1.6, 10, 48), new THREE.MeshBasicMaterial({ color: 0x5dff7a, transparent: true, opacity: 0.85 })); scene.add(ring.mesh); }
          ring.mesh.position.copy(ring.pos); ring.mesh.lookAt(o.x, ring.pos.y, o.z);
        }
      }
      if (ring.mesh) { ring.mesh.visible = !!ring.for; ring.mesh.material.opacity = 0.55 + 0.35 * Math.sin(game.time * 5); }
      if (ring.for && C.find(() => pl.kit && flying() && S.flight.pos.distanceTo(ring.pos) < reach(28))) {
        const o = ring.for; C.setTowerHp(o, o.hp + KIT_REPAIR + 5 * pk("kits"), false);
        pl.kit = false; game.kitsDelivered++;
        banner(t("repaired", { n: o.n, p: Math.round(o.hp) }), 2.5, "good"); C.sparkBurst(ring.pos, 40, 20); snd("repair"); C.use(0);
      }
    } else if (ring.mesh) ring.mesh.visible = false;
    if (!carried) ring.for = null;
  }

  // ── Potenciadores ──
  const powers = [];
  const pwGeo = new THREE.OctahedronGeometry(3.2, 0), pwGlowGeo = new THREE.SphereGeometry(7, 12, 8), pwMat = {};
  function powerMesh(k) {
    const m = pwMat[k] ||= { core: new THREE.MeshBasicMaterial({ color: POWER[k].css }),
      glow: new THREE.MeshBasicMaterial({ color: POWER[k].css, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }), beam: beamMat(POWER[k].css) };
    const g = new THREE.Group(), glow = new THREE.Mesh(pwGlowGeo, m.glow); glow.name = "glow";
    g.add(new THREE.Mesh(pwGeo, m.core), glow); g.scale.setScalar(1.6); const b = beam(m.beam); b.scale.set(0.6, 0.62, 0.6); g.add(b); return g;
  }
  function dropPower(k, at) {
    const p = C.city && !game.training ? C.street(at, 70) : at.clone(); if (!C.city || game.training) p.y = Math.max(p.y, api.groundAt(p.x, p.z) + 120);
    const mesh = powerMesh(k); mesh.position.copy(p); scene.add(mesh);
    powers.push({ k, p, mesh, t: 0 }); game.feed.push({ txt: t("pw_" + k), t: 2, col: POWER[k].css });
  }
  const PW_TURN = ["rapid", "guard", "ammo", "repair"];   // por turno, no al azar
  function streetPower(at) { dropPower(PW_TURN[game.pwN++ % 4], at); const w = powers[powers.length - 1]; w.life = 34; }
  function maybePower(e) {
    if (game.over || game.training || powers.length >= 2 * C.N || (game.pwAcc += (POWER_P[e.kind] || 0) * (pk("power") ? 1.4 : 1)) < 1) return;
    game.pwAcc -= 1;
    let k = PW_TURN[game.pwN++ % 4];
    if (k === "repair" && pl.hull >= maxHull() * 0.8) k = "guard";
    dropPower(k, e.pos);
  }
  function updatePowers(dt) {
    C.each(() => { for (const k in pl.pw) if (pl.pw[k] > 0) pl.pw[k] = Math.max(0, pl.pw[k] - dt); });
    for (let i = powers.length - 1; i >= 0; i--) {
      const w = powers[i]; w.t += dt;
      const life = w.life || 25; if (w.t > life || game.over) { scene.remove(w.mesh); powers.splice(i, 1); continue; }
      w.mesh.position.set(w.p.x, w.p.y + Math.sin(w.t * 2) * 3, w.p.z); w.mesh.rotation.y += dt * 2;
      w.mesh.visible = w.t < life - 5 || (w.t * 6 | 0) % 2 === 0;   // parpadea los 5 últimos segundos
      const gl = w.mesh.getObjectByName("glow"); if (gl) gl.material.opacity = 0.25 + 0.15 * Math.sin(w.t * 7);
      if (C.find(() => flying() && S.flight.pos.distanceTo(w.p) < reach(45))) {
        scene.remove(w.mesh); powers.splice(i, 1);
        if (w.k === "repair") { pl.hull = maxHull(); pl.shield = maxShield(); } else pl.pw[w.k] = POWER[w.k].dur * (pk("power") ? 1.5 : 1);
        if (w.k === "ammo") { pl.ammo = ammoMax(); pl.reloadT = 0; }
        if (w.k === "rapid") { pl.heat = 0; pl.over = false; }
        banner(t("pw_" + w.k), 2, "good"); snd("powerup"); rum(0.2, 0.3, 150); C.use(0);
      }
    }
  }

  // ── Ventajas: 3 al azar, a un lado y sin parar el combate (sin las que ya están al máximo); se elige con 1-2-3, la cruceta o el ratón ──
  const PERK_KEYS = ["Digit1", "Digit2", "Digit3", "Numpad1", "Numpad2", "Numpad3"];
  const perkCss = document.createElement("style");
  perkCss.textContent = `#sg-perks { position: fixed; right: 16px; top: 128px; z-index: 46; font: 13px/1.3 system-ui, sans-serif; color: #e9e9ea; width: min(250px, 34vw); }
  #sg-perks .t { font-weight: 800; font-size: .95rem; margin-bottom: 6px; color: #ffd23a; } #sg-perks .t small { display: none; }
  #sg-perks .cards { display: grid; gap: 6px; }
  #sg-perks button { font: inherit; color: inherit; text-align: start; background: rgba(23,24,26,.82); border: 1px solid #3a3d44; border-radius: 10px; padding: 7px 9px; cursor: pointer; pointer-events: auto;
    display: grid; grid-template-columns: auto auto 1fr; column-gap: 8px; align-items: center; }
  #sg-perks button:hover { border-color: #8a8f98; background: rgba(42,44,49,.95); }
  #sg-perks kbd { font: 700 .85rem system-ui; background: #222327; border: 1px solid #3a3d44; border-radius: 5px; padding: 1px 7px; order: -1; }
  #sg-perks i { font-style: normal; font-size: 1.25rem; line-height: 1; }
  #sg-perks span { grid-column: 1 / -1; color: #b9c0c8; font-size: .76rem; margin-top: 3px; } #sg-perks small { display: none; }
  #sg-perks.sg-hide { display: none; }`;
  document.head.appendChild(perkCss);
  const perkBox = document.createElement("div"); perkBox.id = "sg-perks"; perkBox.className = "sg-hide"; document.body.appendChild(perkBox);
  perkBox.onclick = e => { const b = e.target && e.target.closest && e.target.closest("[data-i]"); if (b) choosePerk(+b.dataset.i); };
  function offerPerks() {
    if (game.training || game.over) return;
    if (game.offer) { game.offersDue = (game.offersDue || 0) + 1; return; }   // aún no ha elegido la anterior: después, otra
    const pool = Object.keys(PERKS).filter(k => pk(k) < PERKS[k].max && !(k === "aa" && !C.turrets.length)), out = [];
    const r = C.rng(300 + game.perkList.length + C.cur * 40);   // la primera, la segunda… siempre las mismas (según lo que ya se tenga)
    while (out.length < 3 && pool.length) out.push(pool.splice((r() * pool.length) | 0, 1)[0]);
    if (!out.length) return;
    game.offer = out; snd("powerup");
    if (C.src) { C.src.offer(out.map(k => ({ k, icon: PERKS[k].icon, name: t("perk_" + k), desc: t("perkd_" + k), lv: PERKS[k].max > 1 ? t("perkLv", { n: pk(k) + 1, m: PERKS[k].max }) : "" }))); return; }   // en familia se elige en el móvil
    const pad = !!C.padNow;
    perkBox.innerHTML = `<div class="t">${t("perkTitle")}<small>${t("perkSub")}</small></div><div class="cards">${out.map((k, i) => {
      const lv = pk(k);
      return `<button data-i="${i}"><i>${PERKS[k].icon}</i><b>${t("perk_" + k)}</b><span>${t("perkd_" + k)}</span><small>${lv ? t("perkLv", { n: lv + 1, m: PERKS[k].max }) : PERKS[k].max > 1 ? t("perkLv", { n: 1, m: PERKS[k].max }) : t("perkOnce")}</small><kbd>${pad ? ["←", "↓", "→"][i] : i + 1}</kbd></button>`; }).join("")}</div>`;
    perkBox.classList.remove("sg-hide");
  }
  function choosePerk(i) {
    const k = game.offer && game.offer[i]; if (!k) return;
    game.perks[k] = pk(k) + 1; game.perkList.push(k); game.offer = null;
    if (C.src) C.src.offer(null); else perkBox.classList.add("sg-hide");
    // lo que se nota al momento
    if (k === "armor") pl.hull = Math.min(maxHull(), pl.hull + 25);
    if (k === "shield") pl.shield = Math.min(maxShield(), pl.shield + 20);
    if (k === "sec") pl.ammo = ammoMax();
    if (k === "flares") pl.flares = Math.min(flaresMax(), pl.flares + 1);
    game.feed.push({ txt: PERKS[k].icon + " " + t("perk_" + k), t: 2, col: "#7ee08a" }); snd("powerup"); rum(0.2, 0.3, 150);
    if (game.offersDue > 0) { game.offersDue--; offerPerks(); }
  }

  Object.assign(C, { kits, ring, kitMatBox, kitMatWhite, kitMatChute, kitGlow, KG, kitMesh, addKit, sosKit, removeKit, maybeKit, updateKits, powers, pwGeo, pwGlowGeo, pwMat, powerMesh, dropPower, streetPower, maybePower, updatePowers, PERK_KEYS, perkBox, offerPerks, choosePerk });
}
