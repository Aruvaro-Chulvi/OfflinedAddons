/* Edu Games Wiki Party — iconos propios de las categorías (2026-12-19). MIT.
 * Planos y rellenos: silueta blanca sobre un círculo del color de la categoría, como los
 * botones planos de Offlined. Los comparten la tele y el móvil (por eso viven en phone/).
 * WPIcon.html(id, color, px) → <span> con el SVG; si no hay icono, el emoji de respaldo. */
(function (root) {
  "use strict";
  // 24 × 24. «#fff» = la silueta; «currentColor» = huecos del color de la categoría.
  const W = 'fill="#fff"', S = 'fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"', H = 'fill="currentColor"';
  const P = {
    geo: `<circle cx="12" cy="12" r="8.5" ${S}/><path d="M3.5 12h17M12 3.5c3 2.8 3 14.2 0 17M12 3.5c-3 2.8-3 14.2 0 17" ${S}/>`,
    life: `<path d="M5 19C5 10 11 5 19.5 4.5 19.5 13 14 19 5 19z" ${W}/><path d="M6 18l8.5-8.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
    space: `<circle cx="12" cy="12" r="5.5" ${W}/><ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-20 12 12)" ${S}/>`,
    science: `<path d="M9.5 3.5h5M10.5 3.5v5.5L5 18.5A1.6 1.6 0 0 0 6.4 21h11.2a1.6 1.6 0 0 0 1.4-2.5L13.5 9V3.5" ${S}/><path d="M7.6 15h8.8l2 3.6H5.6z" ${W}/>`,
    history: `<path d="M3 9l9-5 9 5z" ${W}/><rect x="4" y="18" width="16" height="2.5" rx=".5" ${W}/><rect x="5.5" y="10" width="2.4" height="7" ${W}/><rect x="10.8" y="10" width="2.4" height="7" ${W}/><rect x="16.1" y="10" width="2.4" height="7" ${W}/>`,
    art: `<path d="M12 3.5c-5 0-8.5 3.6-8.5 8.1 0 4.6 3.6 8.9 8 8.9 1.6 0 2.2-1 1.9-2.1-.3-1.3.6-2.3 2-2.3h1.6c2.2 0 4-1.8 4-4.1 0-4.8-4-8.5-9-8.5z" ${W}/><circle cx="8" cy="11" r="1.5" ${H}/><circle cx="11" cy="7.5" r="1.5" ${H}/><circle cx="15.5" cy="8.5" r="1.5" ${H}/>`,
    peoples: `<path d="M3 5.5A2 2 0 0 1 5 3.5h9a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H8.5L5 15.5v-3A2 2 0 0 1 3 10.5z" ${W}/><path d="M17.5 8H19a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2v3l-3.5-3H11a2 2 0 0 1-2-2v-.5h5a3.5 3.5 0 0 0 3.5-3.5z" ${W}/>`,
    health: `<path d="M12 20.5S3.5 15.4 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 6.2-8.5 11.3-8.5 11.3z" ${W}/><path d="M6.5 12h3l1.3-2.5 2.2 5 1.4-2.5h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    football: `<circle cx="12" cy="12" r="9" ${W}/><path d="M12 8.3l3.4 2.5-1.3 4h-4.2l-1.3-4z" ${H}/><path d="M12 3a9 9 0 0 1 4 .9L15 5.6l-3 .9-3-.9-1-1.7A9 9 0 0 1 12 3zM20.6 9.4a9 9 0 0 1 .3 4.6l-1.8-.4-1.3-2.8.5-3zM3.1 14a9 9 0 0 1 .3-4.6l2.3 1.4.5 3-1.3 2.8zM7.4 19.8l1.9-.9 2.7 1.6 2.7-1.6 1.9.9A9 9 0 0 1 7.4 19.8z" ${H}/>`,
    sports: `<path d="M8 3h3l2 6H10zM13 3h3l-2 6h-1.6z" ${W}/><circle cx="12" cy="15" r="6" ${W}/><path d="M12 12l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" ${H}/>`,
    anime: `<path d="M3 5.5h18v2.6H3z" ${W}/><path d="M5 9.5h14v2H5z" ${W}/><rect x="6.2" y="8" width="2.4" height="13" rx=".4" ${W}/><rect x="15.4" y="8" width="2.4" height="13" rx=".4" ${W}/><path d="M2.5 5.5C6 3.6 18 3.6 21.5 5.5" ${S}/>`,
    books: `<path d="M3 5.5c3-1.3 6-1.3 9 .6v13.4c-3-1.9-6-1.9-9-.6zM21 5.5c-3-1.3-6-1.3-9 .6v13.4c3-1.9 6-1.9 9-.6z" ${W}/><path d="M12 6.1v13.4" fill="none" stroke="currentColor" stroke-width="1.3"/>`,
    film: `<rect x="3" y="9.5" width="18" height="11" rx="1.5" ${W}/><path d="M3.2 8.6L19.6 4.2l.7 2.6L4 11.2z" ${W}/><path d="M7.4 7.4l2-3.2M12.3 6.1l2-3.2M3.5 13h17" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
    tv: `<rect x="2.5" y="7" width="19" height="13" rx="2" ${W}/><path d="M8 3l4 4 4-4" ${S}/><rect x="5" y="9.5" width="11" height="8" rx="1" ${H}/><circle cx="18.6" cy="11.5" r="1" ${H}/><circle cx="18.6" cy="15" r="1" ${H}/>`,
    music: `<path d="M9 17.5V5.5l11-2v11.5" ${S}/><ellipse cx="6.6" cy="17.5" rx="3" ry="2.4" ${W}/><ellipse cx="17.6" cy="15" rx="3" ry="2.4" ${W}/>`,
    games: `<path d="M7 7.5h10a5 5 0 0 1 4.9 6l-.6 3.2a2.4 2.4 0 0 1-4.2 1l-2-2.4H8.9l-2 2.4a2.4 2.4 0 0 1-4.2-1l-.6-3.2a5 5 0 0 1 4.9-6z" ${W}/><path d="M7.5 10.5v4M5.5 12.5h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="15.5" cy="11.2" r="1.1" ${H}/><circle cx="17.7" cy="13.6" r="1.1" ${H}/>`,
    comics: `<path d="M12 2.5l2 4.4 4.4-2.3-.9 4.8 4.8.9-3.8 3 3 3.8-4.8.2.6 4.8-4.3-2.4L12 21.5l-1.6-4.7-4.3 2.4.6-4.8-4.8-.2 3-3.8-3.8-3 4.8-.9-.9-4.8 4.4 2.3z" ${W}/><path d="M9.8 10h4.4M9.8 13h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
    inventions: `<path d="M12 2.8a6.6 6.6 0 0 0-3.8 12c.7.5 1.1 1.3 1.1 2.1v.6h5.4v-.6c0-.8.4-1.6 1.1-2.1A6.6 6.6 0 0 0 12 2.8z" ${W}/><rect x="9.3" y="18.4" width="5.4" height="2.8" rx="1" ${W}/><path d="M10.5 12.5l1.5-2.5 1.5 2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`,
    paintings: `<rect x="2.5" y="4" width="19" height="16" rx="1.5" ${W}/><rect x="5" y="6.5" width="14" height="11" ${H}/><path d="M5 17.5l4.5-5.5 3 3.5 2-2.3 4.5 4.3z" ${W}/><circle cx="15.5" cy="9.5" r="1.4" ${W}/>`,
    monuments: `<path d="M12 2l1.1 5h-2.2zM10.6 8h2.8l1.2 6h-5.2zM9 15h6l2.4 6h-3.1L12 17.6 9.7 21H6.6z" ${W}/>`,
    nobel: `<path d="M7 3.5h10v4.5a5 5 0 0 1-10 0z" ${W}/><path d="M7 5H4.5v1.5A3.5 3.5 0 0 0 8 10M17 5h2.5v1.5A3.5 3.5 0 0 1 16 10" ${S}/><path d="M10.8 12.8h2.4V17h-2.4z" ${W}/><rect x="7.5" y="17" width="9" height="3.5" rx="1" ${W}/>`,
    rulers: `<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z" ${W}/><rect x="5" y="19" width="14" height="2" rx=".6" ${W}/><circle cx="12" cy="14" r="1.4" ${H}/>`,
    myth: `<path d="M12 2.5v19M7 4v4a5 5 0 0 0 10 0V4" ${S}/><path d="M12 2l1.6 2.6h-3.2zM7 3l1.4 2.4H5.6zM17 3l1.4 2.4h-2.8z" ${W}/>`,
    dinos: `<ellipse cx="10.5" cy="14.5" rx="6.3" ry="3.6" ${W}/><path d="M14.5 12.5C16.5 10 17 7 18.2 5.2" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><ellipse cx="19.3" cy="4.9" rx="2" ry="1.4" ${W}/><path d="M4.6 15c-1.4.4-2.6 0-3.4-1" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><rect x="6.2" y="16" width="2.2" height="5" rx="1" ${W}/><rect x="12.6" y="16" width="2.2" height="5" rx="1" ${W}/><circle cx="19.8" cy="4.6" r=".5" ${H}/>`,
    cuisine: `<path d="M3 12h18a9 9 0 0 1-18 0z" ${W}/><rect x="9" y="19.5" width="6" height="1.6" rx=".6" ${W}/><path d="M8 9c-1-1.5 1-2.5 0-4.5M12 9c-1-1.5 1-2.5 0-4.5M16 9c-1-1.5 1-2.5 0-4.5" ${S}/>`,
    flags: `<path d="M5 21V3.5" ${S}/><path d="M6 4h12.5l-2.6 4.2 2.6 4.3H6z" ${W}/>`,
    langs: `<path d="M3.5 4.5h9.5v7H8.5l-3 2.6v-2.6h-2z" ${W}/><path d="M11 10h9.5v7.5h-2v2.6l-3-2.6H11z" ${W}/><path d="M6.4 9.4l1.9-4 1.9 4M7 8.2h2.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.6 12.4h4.6M15.9 12.4c0 1.8-1 3.3-2.4 3.9M15.3 13.7c.6 1.2 1.6 2.1 3 2.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`,
    family: `<path d="M3 11.5L12 4l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" ${W}/><path d="M12 18.5s-3.8-2.3-3.8-5a2 2 0 0 1 3.8-1 2 2 0 0 1 3.8 1c0 2.7-3.8 5-3.8 5z" ${H}/>`,
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /** El icono de una categoría: círculo del color con la silueta; si no hay, el emoji. */
  function html(id, color, px, emoji) {
    const p = P[id];
    const c = esc(color || "#7f7f7f");
    if (!p) return `<span class="wp-ico wp-ico--emoji" style="--c:${c}">${esc(emoji || "•")}</span>`;
    return `<span class="wp-ico" style="--c:${c}${px ? `;--s:${px}px` : ""}"><svg viewBox="0 0 24 24" aria-hidden="true" style="color:${c}">${p}</svg></span>`;
  }
  root.WPIcon = { html, has: (id) => !!P[id] };
})(typeof window !== "undefined" ? window : globalThis);
