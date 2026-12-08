/* Aprende Geografía — mapa propio del juego (MapLibre, sin nombres, estilo atlas).
   Implementa la interfaz MAP que usa el motor común (learn/common/ui.js). */
"use strict";

const MAP = {
  map: null, markers: [], onPick: null, globe: false, ready: false, focus: [], marks: [], C: null,

  colors(theme) {
    return theme === "dark" ? {
      ocean: "#0e2233", land: "#2a2f36", border: "#56606c", river: "#2f6f9a", lake: "#12314a",
      shade: ["#2a2f36", "#2f4a3a", "#2f6b45", "#3f9a5a"], focus: "#f59e0b", ok: "#22c55e", err: "#ef4444", guess: "#60a5fa",
    } : {
      ocean: "#cfe4f2", land: "#f4efe4", border: "#b7ab96", river: "#7fb3d8", lake: "#b9d8ee",
      shade: ["#f4efe4", "#d9ecd3", "#a9d69e", "#6dbb6a"], focus: "#f59e0b", ok: "#16a34a", err: "#dc2626", guess: "#2563eb",
    };
  },
  src(name) { try { return this.map && this.map.getSource(name) || null; } catch { return null; } },
  _land(C) { return ["match", ["coalesce", ["feature-state", "shade"], 0], 1, C.shade[1], 2, C.shade[2], 3, C.shade[3], C.shade[0]]; },

  init(theme) {
    const C = this.C = this.colors(theme);
    GEO.countryGeo.features.forEach(f => { f.properties.iso = f.id; });
    const empty = { type: "FeatureCollection", features: [] };
    const style = {
      version: 8, projection: { type: "mercator" },
      sources: {
        countries: { type: "geojson", data: GEO.countryGeo, promoteId: "iso" },
        rivers: { type: "geojson", data: GEO.base.rivers }, lakes: { type: "geojson", data: GEO.base.lakes },
        focus: { type: "geojson", data: empty }, marks: { type: "geojson", data: empty },
      },
      layers: [
        { id: "ocean", type: "background", paint: { "background-color": C.ocean } },
        { id: "land", type: "fill", source: "countries", paint: { "fill-color": this._land(C) } },
        { id: "lakes", type: "fill", source: "lakes", paint: { "fill-color": C.lake } },
        { id: "rivers", type: "line", source: "rivers", paint: { "line-color": C.river, "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.4, 5, 1.2] } },
        { id: "borders", type: "line", source: "countries", paint: { "line-color": C.border, "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.4, 5, 1.1] } },
        { id: "focus-fill", type: "fill", source: "focus", filter: ["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]],
          paint: { "fill-color": ["coalesce", ["get", "color"], C.focus], "fill-opacity": 0.45 } },
        { id: "focus-line", type: "line", source: "focus",
          paint: { "line-color": ["coalesce", ["get", "color"], C.focus], "line-width": ["case", ["in", ["geometry-type"], ["literal", ["LineString", "MultiLineString"]]], 4, 2] } },
        { id: "focus-pt", type: "circle", source: "focus", filter: ["==", ["geometry-type"], "Point"],
          paint: { "circle-radius": 9, "circle-color": ["coalesce", ["get", "color"], C.focus], "circle-stroke-color": "#fff", "circle-stroke-width": 2 } },
        { id: "marks-line", type: "line", source: "marks", filter: ["==", ["geometry-type"], "LineString"],
          paint: { "line-color": ["coalesce", ["get", "color"], C.guess], "line-width": 2, "line-dasharray": [2, 2] } },
      ],
    };
    this.map = new maplibregl.Map({ container: "map", style, center: [10, 25], zoom: 1.4, minZoom: 0.6, maxZoom: 9,
                                    attributionControl: false, dragRotate: false, pitchWithRotate: false });
    this.map.touchZoomRotate.disableRotation();
    this.map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    this.map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: "Natural Earth" }), "bottom-left");
    this.map.on("click", e => { if (this.onPick) this.onPick(e.lngLat.lat, e.lngLat.lng); });
    this.map.on("styledata", () => {
      if (this.ready || !this.src("focus")) return;
      this.ready = true;
      this.src("focus").setData({ type: "FeatureCollection", features: this.focus });
      this.src("marks").setData({ type: "FeatureCollection", features: this.marks });
    });
    return new Promise(res => this.map.on("load", () => { this.ready = true; res(); }));
  },
  setTheme(theme) {
    if (!this.src("countries")) return;
    const C = this.C = this.colors(theme), m = this.map;
    m.setPaintProperty("ocean", "background-color", C.ocean);
    m.setPaintProperty("land", "fill-color", this._land(C));
    m.setPaintProperty("lakes", "fill-color", C.lake);
    m.setPaintProperty("rivers", "line-color", C.river);
    m.setPaintProperty("borders", "line-color", C.border);
  },
  toggleGlobe() {
    this.globe = !this.globe;
    try { this.map.setProjection({ type: this.globe ? "globe" : "mercator" }); } catch (e) { console.warn(e); }
    return this.globe;
  },
  // Colorea los países según el dominio (0-3)
  paintShades(show = true) {
    if (!this.src("countries")) return;
    for (const f of GEO.countryGeo.features) this.map.setFeatureState({ source: "countries", id: f.id }, { shade: show ? countryShade(f.id) : 0 });
  },
  clear() {
    this.focus = []; this.marks = [];
    this.markers.forEach(m => m.remove()); this.markers = [];
    this.src("focus")?.setData({ type: "FeatureCollection", features: [] });
    this.src("marks")?.setData({ type: "FeatureCollection", features: [] });
  },
  feature(item, color) {
    const g = GEO.geo[item.gid];
    return { type: "Feature", properties: { color }, geometry: g || { type: "Point", coordinates: [item.ll[1], item.ll[0]] } };
  },
  focusItem(item, color, add = false) {
    const f = this.feature(item, color);
    this.focus = add ? [...this.focus, f] : [f];
    this.src("focus")?.setData({ type: "FeatureCollection", features: this.focus });
  },
  focusMany(list) {
    this.focus = list.map(x => this.feature(x.item, x.color));
    this.src("focus")?.setData({ type: "FeatureCollection", features: this.focus });
  },
  fitItem(item, opts = {}) {
    if (!this.map) return;
    const g = GEO.geo[item.gid];
    let b;
    if (item.k === "country" && item.bb) b = item.bb;
    else if (g && g.type !== "Point") b = geomBounds(g);
    if (b && (b[2] - b[0]) < 300) this.map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: opts.padding || 90, maxZoom: opts.maxZoom || 5.5, duration: 700 });
    else if (b) this.map.flyTo({ center: [item.ll[1], item.ll[0]], zoom: 1.8, duration: 700 });  // cruza la línea de cambio de fecha
    else this.map.flyTo({ center: [item.ll[1], item.ll[0]], zoom: opts.zoom || 4, duration: 700 });
  },
  fitPoints(points, pad = 90) {
    if (!this.map) return;
    let W = 180, S = 90, E = -180, N = -90;
    points.forEach(([lat, lon]) => { W = Math.min(W, lon); E = Math.max(E, lon); S = Math.min(S, lat); N = Math.max(N, lat); });
    if (E - W < 0.5 && N - S < 0.5) { this.map.flyTo({ center: [(W + E) / 2, (S + N) / 2], zoom: 5, duration: 700 }); return; }
    this.map.fitBounds([[W, S], [E, N]], { padding: pad, maxZoom: 5.5, duration: 700 });
  },
  home() { this.map?.flyTo({ center: [10, 25], zoom: 1.4, duration: 800 }); },
  region(cont) {
    const R = { europe: [[-25, 34], [45, 71]], asia: [[25, -10], [150, 60]], africa: [[-20, -36], [52, 38]],
                namerica: [[-170, 5], [-50, 75]], samerica: [[-85, -56], [-33, 13]], oceania: [[110, -48], [180, 5]] };
    if (!R[cont]) return this.home();
    this.map?.fitBounds(R[cont], { padding: 40, duration: 800 });
  },
  flyTo(lat, lon, zoom) { this.map?.flyTo({ center: [lon, lat], zoom, duration: 800 }); },
  addMarker(lat, lon, html, cls = "") {
    const el = document.createElement("div");
    el.className = "gm-marker " + cls; el.innerHTML = html;
    this.markers.push(new maplibregl.Marker({ element: el }).setLngLat([lon, lat]).addTo(this.map));
  },
  addLine(a, b, color) {
    this.marks.push({ type: "Feature", properties: { color }, geometry: { type: "LineString", coordinates: [[a[1], a[0]], [b[1], b[0]]] } });
    this.src("marks")?.setData({ type: "FeatureCollection", features: this.marks });
  },
  // Punto de una geometría más cercano a (lat, lon), para la línea de error
  nearestPoint(lat, lon, item) {
    const g = GEO.geo[item.gid];
    if (!g || g.type === "Point") return item.ll;
    let best = null, bd = Infinity;
    const walk = a => {
      if (typeof a[0] === "number") { const d = haversine(lat, lon, a[1], a[0]); if (d < bd) { bd = d; best = [a[1], a[0]]; } }
      else a.forEach(walk);
    };
    walk(g.coordinates);
    return best || item.ll;
  },
};

// Silueta SVG de un país (proyección equirectangular corregida por latitud)
function silhouetteSVG(item, size = 180) {
  const g = GEO.geo[item.gid];
  if (!g) return "";
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const area = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(s / 2); };
  const withA = polys.map(p => ({ p, a: area(p[0]) })).sort((x, y) => y.a - x.a);
  const keep = withA.filter(x => x.a >= withA[0].a * 0.08).map(x => x.p);
  let [W, S, E, N] = [180, 90, -180, -90];
  keep.forEach(p => p[0].forEach(([x, y]) => { W = Math.min(W, x); E = Math.max(E, x); S = Math.min(S, y); N = Math.max(N, y); }));
  const kx = Math.cos(((S + N) / 2) * Math.PI / 180);
  const w = (E - W) * kx, h = N - S, sc = (size - 16) / Math.max(w, h);
  const ox = (size - w * sc) / 2, oy = (size - h * sc) / 2;
  const d = keep.map(p => p.map(r => "M" + r.map(([x, y]) => ((x - W) * kx * sc + ox).toFixed(1) + "," + ((N - y) * sc + oy).toFixed(1)).join("L") + "Z").join("")).join("");
  return `<svg class="silhouette" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><path d="${d}" fill-rule="evenodd"/></svg>`;
}
