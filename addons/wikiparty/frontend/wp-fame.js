/* ═══════════════════════════════════════════════════════════════════════════
   🏆 Edu Games Wiki Party — Salón de la fama de la casa (2026-12-19)
   Inspirado en el de Arcade Flow Offlined Karts, pero propio: aquí no hay tiempos,
   hay aciertos.
   · Personas: partidas, victorias, aciertos, robos, mejor racha y aciertos por
     categoría. Una persona = su perfil de Offlined (uid) o, si es invitada, su nombre.
   · Medallas por categoría 🥇🥈🥉: las tres personas con mejor % de aciertos en esa
     categoría (a partir de MIN_A preguntas; empate → más preguntas). Si superas a
     alguien, te quedas su medalla.
   · Trofeos: se ganan una vez y quedan en la vitrina.
   · Novedades: «Ana le quita el oro de Cine a Pablo», «Leo consigue el trofeo…».
   Los datos viven en Shared settings/wikiparty.json («fame», vía /api/party/fame):
   son de toda la casa. Sin DOM salvo render*(): se puede probar en Node.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  "use strict";

  const MIN_A = 12;          // preguntas mínimas en una categoría para optar a medalla
  const EV_MAX = 80;
  const MED = ["", "🥇", "🥈", "🥉"];

  // Trofeos: id, icono y cuándo se gana (p = la persona ya sumada; g = lo de esta partida)
  const TROPHIES = [
    { id: "firstWin", e: "🏆", ok: (p) => p.wins >= 1 },
    { id: "wins10", e: "👑", ok: (p) => p.wins >= 10 },
    { id: "games25", e: "🎉", ok: (p) => p.games >= 25 },
    { id: "right100", e: "💯", ok: (p) => p.right >= 100 },
    { id: "right1000", e: "🧠", ok: (p) => p.right >= 1000 },
    { id: "perfect", e: "✨", ok: (p, g) => g.answered >= 8 && g.right === g.answered },
    { id: "thief", e: "🦊", ok: (p, g) => g.steals >= 3 },
    { id: "run10", e: "🔥", ok: (p, g) => g.bestRun >= 10 },
    { id: "lightning", e: "⚡", ok: (p) => (p.flashes || 0) >= 3 },
    { id: "express", old: true, e: "🏎️",   // («old»: de modos retirados el 2026-12-22; se enseñan solo si alguien los tiene)
      ok: (p, g) => g.won && g.mode === "express" },
    { id: "theme", old: true, e: "🎯", ok: (p, g) => g.won && g.mode === "theme" },
    { id: "coop", old: true, e: "🤝", ok: (p, g) => g.mode === "coop" && g.won },
    { id: "rainbow", e: "🌈", ok: (p, g) => g.won && g.mode === "classic" && g.target >= 8 },
    { id: "allround", e: "🌳", ok: (p, g, ctx) => ctx.std.every((c) => (((p.cats || {})[c] || {}).r || 0) >= 5) },
    { id: "explorer", e: "🧭", ok: (p, g, ctx) => ctx.packs.length > 0 && ctx.packs.every((c) => ((p.cats || {})[c] || {}).r > 0) },
  ];

  const blank = () => ({ v: 1, people: {}, ev: [], rec: {} });

  // Récords de la casa (en una partida): más es mejor, salvo los tiempos (ms)
  const RECORDS = [
    { id: "run", e: "🔥", v: (g) => g.bestRun || null },
    { id: "right", e: "✅", v: (g) => g.right || null },
    { id: "pct", e: "🎯", v: (g) => (g.answered >= 10 ? Math.round((100 * g.right) / g.answered) : null) },
    { id: "steals", e: "🦊", v: (g) => g.steals || null },
    { id: "fastSteal", e: "⚡", v: (g) => g.fastSteal || null, low: true },
    { id: "fastRight", e: "🚀", v: (g) => g.fast || null, low: true },
  ];
  const recVal = (R, v) => (R.low ? `${(v / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 })} s` : R.id === "pct" ? `${v} %` : String(v));

  // Títulos por persona, según lo jugado: puntos = aciertos + 25 por victoria
  const TITLES = [{ k: "ttl1", min: 0 }, { k: "ttl2", min: 60 }, { k: "ttl3", min: 200 }, { k: "ttl4", min: 500 }, { k: "ttl5", min: 1200 }, { k: "ttl6", min: 3000 }];
  const titleScore = (P) => (P.right || 0) + 25 * (P.wins || 0);
  function titleOf(P, tx) {
    if (!P || !P.games) return "";
    let k = TITLES[0].k;
    for (const T of TITLES) if (titleScore(P) >= T.min) k = T.k;
    return tx(k);
  }

  /** Las medallas de una categoría: [clave del oro, de la plata, del bronce] (las que haya). */
  function medalsOf(DB, cat) {
    const list = Object.entries(DB.people || {})
      .map(([k, p]) => ({ k, c: (p.cats || {})[cat] }))
      .filter((x) => x.c && x.c.a >= MIN_A)
      .sort((a, z) => (z.c.r / z.c.a - a.c.r / a.c.a) || (z.c.a - a.c.a))
      .map((x) => x.k);
    // Duelos ganados, por orden: quien gana un duelo se pone justo por delante de quien perdió
    for (const d of ((DB.duels || {})[cat] || [])) {
      if (!DB.people[d.w]) continue;
      const iL = list.indexOf(d.l), iW = list.indexOf(d.w);
      if (iL < 0 || (iW >= 0 && iW < iL)) continue;
      if (iW >= 0) list.splice(iW, 1);
      list.splice(list.indexOf(d.l), 0, d.w);
    }
    return list.slice(0, 3);
  }
  const allCats = (DB) => [...new Set(Object.values(DB.people || {}).flatMap((p) => Object.keys(p.cats || {})))];

  /** Suma una partida. players: [{key, name, color, won, right, answered, steals, bestRun, flashes, cats:{cat:{r,a}}}];
   *  game: {mode, target}; ctx: {std:[ids], packs:[ids]}.
   *  Devuelve las novedades de esta partida: [{t:"medal"|"trophy", key, …}]. */
  function addGame(DB, players, game, ctx) {
    if (!DB.people) DB.people = {};
    const cats = new Set(allCats(DB));
    for (const p of players) for (const c of Object.keys(p.cats || {})) cats.add(c);
    const before = {};
    for (const c of cats) before[c] = medalsOf(DB, c);
    const now = Date.now(), news = [];
    for (const g of players) {
      const P = DB.people[g.key] ||= { n: g.name, games: 0, wins: 0, right: 0, answered: 0, steals: 0, bestRun: 0, flashes: 0, cats: {}, tro: {} };
      P.n = g.name; P.color = g.color; P.last = now;
      P.games++; if (g.won) P.wins++;
      P.right += g.right; P.answered += g.answered; P.steals += g.steals; P.flashes = (P.flashes || 0) + (g.flashes || 0);
      P.bestRun = Math.max(P.bestRun || 0, g.bestRun || 0);
      for (const [c, x] of Object.entries(g.cats || {})) { const k = P.cats[c] ||= { r: 0, a: 0 }; k.r += x.r; k.a += x.a; }
      P.tro ||= {};
      for (const T of TROPHIES) if (!P.tro[T.id] && T.ok(P, g, ctx)) { P.tro[T.id] = now; news.push({ t: "trophy", key: g.key, id: T.id }); }
    }
    if (game.duel && game.duel.w && game.duel.l) {   // retar por una medalla: el resultado del duelo cuenta
      const D = (DB.duels ||= {})[game.duel.cat] ||= [];
      D.push({ w: game.duel.w, l: game.duel.l, d: now });
      if (D.length > 30) D.splice(0, D.length - 30);
      if (game.duel.challengerWon) news.push({ t: "duel", key: game.duel.w, from: game.duel.l, cat: game.duel.cat, m: game.duel.m || 1 });
    }
    DB.rec ||= {};
    for (const R of RECORDS) {
      let best = null;
      for (const g of players) {
        const v = R.v(g);
        if (v === null || v === undefined) continue;
        if (!best || (R.low ? v < best.v : v > best.v)) best = { k: g.key, n: g.name, v };
      }
      const cur = DB.rec[R.id];
      if (best && (!cur || (R.low ? best.v < cur.v : best.v > cur.v))) {
        DB.rec[R.id] = { ...best, d: now };
        if (cur) news.push({ t: "record", key: best.k, id: R.id, v: best.v });   // el primero no es noticia: aún no había récord
      }
    }
    for (const c of cats) {
      const after = medalsOf(DB, c);
      for (let i = 0; i < 3; i++) {
        if (!after[i] || after[i] === before[c][i]) continue;
        if (before[c].indexOf(after[i]) >= 0 && before[c].indexOf(after[i]) < i) continue;   // bajó: no es noticia suya
        if (game.duel && game.duel.challengerWon && c === game.duel.cat && after[i] === game.duel.w) continue;   // ya lo cuenta la noticia del duelo
        news.push({ t: "medal", key: after[i], m: i + 1, cat: c, from: before[c][i] && !after.slice(0, i + 1).includes(before[c][i]) ? before[c][i] : null });
      }
    }
    DB.ev = [...news.map((e) => ({ d: now, ...e })), ...(DB.ev || [])].slice(0, EV_MAX);
    return news;
  }

  /** Texto de una novedad. tx(clave, vars) = traducción; catName(id); */
  function newsText(DB, e, tx, catName) {
    const who = (DB.people[e.key] || {}).n || "?";
    if (e.t === "duel") return `⚔️ ${tx("evDuel", { who, from: (DB.people[e.from] || {}).n || "?", medal: tx(["", "mGold", "mSilver", "mBronze"][e.m] || "mGold"), cat: catName(e.cat) })}`;
    if (e.t === "record") { const R = RECORDS.find((x) => x.id === e.id) || { e: "🏅" }; return `${R.e} ${tx("evRecord", { who, rec: tx("rec_" + e.id), val: recVal(R, e.v) })}`; }
    if (e.t === "trophy") { const T = TROPHIES.find((x) => x.id === e.id) || { e: "🏆" }; return `${T.e} ${tx("evTrophy", { who, tro: tx("tr_" + e.id) })}`; }
    const medal = tx(["", "mGold", "mSilver", "mBronze"][e.m]);
    if (e.from) return `${MED[e.m]} ${tx("evMedalFrom", { who, medal, cat: catName(e.cat), from: (DB.people[e.from] || {}).n || "?" })}`;
    return `${MED[e.m]} ${tx("evMedal", { who, medal, cat: catName(e.cat) })}`;
  }

  // ── El salón en pantalla (Medallas · Vitrina · Personas · Novedades) ──────
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = (r, a) => (a ? Math.round((100 * r) / a) : 0);
  function dot(p) { return `<span class="wp-fame-dot" style="background:${esc(p && p.color || "#7f7f7f")}">${esc(((p && p.n) || "?").trim().charAt(0).toUpperCase())}</span>`; }

  function renderMedals(DB, o) {
    const cats = o.cats.filter((c) => medalsOf(DB, c).length);
    if (!cats.length) return `<p class="wp-fame-empty">${esc(o.tx("fameNoMedals", { n: MIN_A }))}</p>`;
    return `<p class="wp-subtle">${esc(o.tx("fameMedalsHint", { n: MIN_A }))}</p><div class="wp-fame-grid">${cats.map((c) => {
      const cat = o.cat(c), m = medalsOf(DB, c);
      return `<div class="wp-fame-card" style="--c:${esc(cat.color)}"><h4>${cat.ico || cat.emoji} ${esc(cat.name)}</h4>${m.map((k, i) => {
        const p = DB.people[k], x = p.cats[c];
        const duel = o.canDuel && o.canDuel(k) ? `<button type="button" class="wp-duel-btn" data-duel="${esc(c)}|${esc(k)}|${i + 1}" title="${esc(o.tx("duelBtn"))}">⚔️</button>` : "";
        return `<div class="wp-fame-row"><span class="wp-fame-m">${MED[i + 1]}</span>${dot(p)}<b>${esc(p.n)}</b><span>${pct(x.r, x.a)} %</span><small>${x.a}</small>${duel}</div>`;
      }).join("")}</div>`;
    }).join("")}</div>`;
  }

  function renderCase(DB, o) {
    const people = Object.values(DB.people || {});
    return `<div class="wp-fame-grid wp-fame-case">${TROPHIES.filter((T) => !T.old || Object.values(DB.people || {}).some((p) => (p.tro || {})[T.id])).map((T) => {
      const who = people.filter((p) => (p.tro || {})[T.id]).sort((a, z) => p_t(a, T) - p_t(z, T));
      return `<div class="wp-fame-tro${who.length ? "" : " is-off"}"><span class="wp-fame-tro-e">${T.e}</span><b>${esc(o.tx("tr_" + T.id))}</b>
        <small>${esc(o.tx("trd_" + T.id))}</small><div class="wp-fame-who">${who.length ? who.map(dot).join("") : `<em>${esc(o.tx("fameNobody"))}</em>`}</div></div>`;
    }).join("")}</div>`;
  }
  const p_t = (p, T) => (p.tro || {})[T.id] || 0;

  function renderPeople(DB, o) {
    const rows = Object.values(DB.people || {}).sort((a, z) => (z.wins - a.wins) || (z.right - a.right));
    if (!rows.length) return `<p class="wp-fame-empty">${esc(o.tx("fameEmpty"))}</p>`;
    const best = (p) => {
      const c = Object.entries(p.cats || {}).filter(([, x]) => x.a >= 5).sort((a, z) => (z[1].r / z[1].a - a[1].r / a[1].a))[0];
      if (!c) return "—";
      const cat = o.cat(c[0]);
      return `${cat.emoji} ${esc(cat.name)}`;
    };
    return `<table class="wp-fame-table"><thead><tr><th></th><th>${esc(o.tx("colTitle"))}</th><th>${esc(o.tx("colGames"))}</th><th>${esc(o.tx("colWins"))}</th><th>${esc(o.tx("colPct"))}</th>
      <th>${esc(o.tx("colRun"))}</th><th>${esc(o.tx("colSteals"))}</th><th>🏆</th><th>${esc(o.tx("colBest"))}</th></tr></thead><tbody>${rows.map((p) =>
      `<tr><td>${dot(p)} <b>${esc(p.n)}</b></td><td>${esc(titleOf(p, o.tx))}</td><td>${p.games}</td><td>${p.wins}</td><td>${pct(p.right, p.answered)} %</td><td>${p.bestRun || 0}</td><td>${p.steals}</td>
       <td>${Object.keys(p.tro || {}).length}</td><td>${best(p)}</td></tr>`).join("")}</tbody></table>`;
  }

  function renderRecords(DB, o) {
    return `<div class="wp-fame-recs">${RECORDS.map((R) => {
      const r = (DB.rec || {})[R.id], p = r && DB.people[r.k];
      return `<div class="wp-fame-rec${r ? "" : " is-off"}"><span class="wp-fame-tro-e">${R.e}</span><div><b>${esc(o.tx("rec_" + R.id))}</b>
        <div>${r ? `${dot(p || { n: r.n })} ${esc(r.n)} · <strong>${esc(recVal(R, r.v))}</strong> <small>${esc(new Date(r.d).toLocaleDateString(o.lang))}</small>` : `<em>${esc(o.tx("recNone"))}</em>`}</div></div></div>`;
    }).join("")}</div>`;
  }

  /** Póster del Salón (PNG de 1080 × 1350, para guardar o mandar): campeón, oros por categoría, récords y trofeos. */
  function poster(DB, o) {
    const W = 1080, H = 1350, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), F = (w, px) => `${w} ${px}px system-ui, "Segoe UI", sans-serif`;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#1d1b2e"); bg.addColorStop(1, "#0f1014");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textAlign = "center"; g.fillStyle = "#ffd54f"; g.font = F(800, 64); g.fillText(`🏛️ ${o.tx("fameTitle")}`, W / 2, 110);
    g.fillStyle = "#bdbdbd"; g.font = F(600, 30); g.fillText(`Edu Games Wiki Party · ${new Date().toLocaleDateString(o.lang)}`, W / 2, 160);
    const people = Object.values(DB.people || {}).sort((a, z) => (z.wins - a.wins) || (z.right - a.right));
    // el contenido, centrado en vertical: se mide primero en un lienzo aparte
    const body = (g, y) => {
    g.textAlign = "center";
    if (people[0]) {   // campeón de la casa
      g.fillStyle = "#ffffff"; g.font = F(800, 46); g.fillText(`👑 ${people[0].n}`, W / 2, y);
      g.fillStyle = "#bdbdbd"; g.font = F(600, 28); g.fillText(`${titleOf(people[0], o.tx)} · ${people[0].wins} ${o.tx("colWins").toLowerCase()}`, W / 2, y + 42);
      y += 140;
    }
    // oros por categoría (dos columnas)
    const cats = o.cats.filter((c) => medalsOf(DB, c).length).slice(0, 12);
    g.textAlign = "left";
    if (cats.length) {
      g.fillStyle = "#ffd54f"; g.font = F(800, 34); g.fillText(`🥇 ${o.tx("fameMedals")}`, 70, y); y += 20;
      cats.forEach((c, i) => {
        const col = i % 2, row = Math.floor(i / 2), x = 70 + col * 480, yy = y + 30 + row * 64, cat = o.cat(c), k = medalsOf(DB, c)[0], p = DB.people[k];
        g.fillStyle = cat.color; g.fillRect(x, yy - 4, 8, 48);
        g.fillStyle = "#ffffff"; g.font = F(700, 28); g.fillText(`${cat.emoji} ${cat.name}`.slice(0, 26), x + 22, yy + 18);
        g.fillStyle = "#bdbdbd"; g.font = F(600, 24); g.fillText(`🥇 ${p.n} · ${pct(p.cats[c].r, p.cats[c].a)} %`.slice(0, 32), x + 22, yy + 44);
      });
      y += 80 + Math.ceil(cats.length / 2) * 64;
    }
    // récords
    const recs = RECORDS.filter((R) => (DB.rec || {})[R.id]);
    if (recs.length && y < H - 260) {
      g.fillStyle = "#ffd54f"; g.font = F(800, 34); g.fillText(`🏅 ${o.tx("fameRecords")}`, 70, y + 10); y += 30;
      for (const R of recs) {
        if (y > H - 200) break;
        const r = DB.rec[R.id];
        g.fillStyle = "#ffffff"; g.font = F(600, 26); g.fillText(`${R.e} ${o.tx("rec_" + R.id)}: ${r.n} · ${recVal(R, r.v)}`.slice(0, 60), 70, y + 30); y += 42;
      }
      y += 50;
    }
    // trofeos por persona
    if (people.length && y < H - 130) {
      g.fillStyle = "#ffd54f"; g.font = F(800, 34); g.fillText(`🏆 ${o.tx("fameCase")}`, 70, y + 10); y += 30;
      for (const p of people) {
        if (y > H - 90) break;
        const ems = TROPHIES.filter((T) => (p.tro || {})[T.id]).map((T) => T.e).join(" ");
        g.fillStyle = "#ffffff"; g.font = F(600, 26); g.fillText(`${p.n}: ${ems || "—"}`.slice(0, 62), 70, y + 30); y += 40;
      }
    }
      return y;
    };
    const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H;
    const end = body(tmp.getContext("2d"), 0);
    body(g, 220 + Math.max(0, (H - 300 - end) / 2));
    g.textAlign = "center"; g.fillStyle = "#757575"; g.font = F(600, 22); g.fillText("offlined.org", W / 2, H - 40);
    return cv;
  }

  function renderNews(DB, o) {
    const ev = DB.ev || [];
    if (!ev.length) return `<p class="wp-fame-empty">${esc(o.tx("fameEmpty"))}</p>`;
    return `<ul class="wp-fame-news">${ev.map((e) => `<li><small>${esc(new Date(e.d).toLocaleDateString(o.lang))}</small> ${esc(newsText(DB, e, o.tx, (c) => o.cat(c).name))}</li>`).join("")}</ul>`;
  }

  root.WPFame = { MIN_A, MED, TROPHIES, TITLES, RECORDS, titleOf, renderRecords, poster, blank, medalsOf, addGame, newsText, renderMedals, renderCase, renderPeople, renderNews };
})(typeof window !== "undefined" ? window : globalThis);
