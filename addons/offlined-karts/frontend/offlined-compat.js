/* offlined-compat.js · Licence: MIT (see LICENSE)
 *
 * Stops an addon from running on an Offlined that is older than the one it
 * needs. From Offlined 5.0.0 the app itself refuses to install or open such an
 * addon; this file covers older versions (4.0.0), where an addon installed by
 * hand from a .zip would still open and break.
 *
 * Use it as the FIRST script of panel.html, with the same version as
 * `min_offlined` in addon.json (tools/validate.py checks that they match):
 *
 *   <script src="offlined-compat.js" data-min="5.0.0"></script>
 *
 * Edit shared/compat/offlined-compat.js and copy it with
 *   python tools/sync_compat.py
 */
(function () {
  "use strict";
  var me = document.currentScript;
  var min = (me && me.getAttribute("data-min")) || "0.0.0";
  function ver(v) {
    var m = /^\s*(\d+)\.(\d+)\.(\d+)/.exec(String(v || ""));
    return m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
  }
  function older(a, b) {   // a < b
    for (var i = 0; i < 3; i++) { if (a[i] !== b[i]) return a[i] < b[i]; }
    return false;
  }
  var cur = null;
  try {
    // Synchronous on purpose: the check must finish before the addon's own
    // scripts start. /api/status exists in every Offlined 3 and 4.
    var x = new XMLHttpRequest();
    x.open("GET", "/api/status", false);
    x.send();
    if (x.status === 200) cur = JSON.parse(x.responseText).version || null;
  } catch (e) { cur = null; }
  if (!cur || !older(ver(cur), ver(min))) return;   // unknown or new enough: carry on

  var T = {
    en: ["This addon needs a newer Offlined", "It needs Offlined {min} or later, and you have {cur}. Update Offlined to use it. The addon's data is kept."],
    es: ["Este addon necesita un Offlined más nuevo", "Necesita Offlined {min} o posterior, y tienes la {cur}. Actualiza Offlined para usarlo. Los datos del addon se conservan."],
    fr: ["Cet addon nécessite un Offlined plus récent", "Il nécessite Offlined {min} ou une version ultérieure, et vous avez la {cur}. Mettez Offlined à jour pour l'utiliser. Les données de l'addon sont conservées."],
    pt: ["Este addon precisa de um Offlined mais recente", "Precisa do Offlined {min} ou posterior, e tens a {cur}. Atualiza o Offlined para o usar. Os dados do addon são conservados."],
    it: ["Questo addon richiede un Offlined più recente", "Richiede Offlined {min} o successivo, e hai la {cur}. Aggiorna Offlined per usarlo. I dati dell'addon vengono conservati."],
    de: ["Dieses Addon braucht ein neueres Offlined", "Es braucht Offlined {min} oder neuer, du hast {cur}. Aktualisiere Offlined, um es zu nutzen. Die Daten des Addons bleiben erhalten."],
    zh: ["此扩展需要更新版本的 Offlined", "需要 Offlined {min} 或更高版本，你的版本是 {cur}。请更新 Offlined 后使用。扩展的数据会保留。"],
    hi: ["इस ऐडऑन को Offlined का नया संस्करण चाहिए", "इसे Offlined {min} या उसके बाद का संस्करण चाहिए, और आपके पास {cur} है। इसे इस्तेमाल करने के लिए Offlined अपडेट करें। ऐडऑन का डेटा सुरक्षित रहता है।"],
    ar: ["تحتاج هذه الإضافة إلى إصدار أحدث من Offlined", "تحتاج إلى Offlined {min} أو أحدث، ولديك {cur}. حدّث Offlined لاستخدامها. تُحفظ بيانات الإضافة."],
    ru: ["Этому аддону нужна более новая версия Offlined", "Нужна версия Offlined {min} или новее, а у вас {cur}. Обновите Offlined, чтобы им пользоваться. Данные аддона сохраняются."]
  };
  var q = new URLSearchParams(location.search);
  var lang = T[q.get("lang")] ? q.get("lang") : "en";
  var dark = q.get("theme") === "dark";
  var t = T[lang];

  window.OFL_INCOMPATIBLE = true;
  // Nothing more of the addon loads: its scripts would only fail on this Offlined
  try { window.stop(); } catch (e) { /* ignore */ }
  var html = document.documentElement;
  html.lang = lang;
  if (lang === "ar") html.dir = "rtl";
  html.innerHTML = "<head><meta charset=\"UTF-8\"></head><body></body>";
  var b = document.body;
  b.style.cssText = "margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;"
    + "font:15px/1.5 system-ui,'Segoe UI',sans-serif;background:" + (dark ? "#1e1e1e;color:#eee" : "#f6f6f6;color:#222");
  var box = document.createElement("div");
  box.style.cssText = "max-width:440px;padding:24px;text-align:center";
  var ic = document.createElement("div"); ic.style.fontSize = "40px"; ic.textContent = "🧩";
  var h = document.createElement("h1"); h.style.cssText = "font-size:18px;margin:8px 0"; h.textContent = t[0];
  var p = document.createElement("p"); p.style.cssText = "margin:0;opacity:.85";
  p.textContent = t[1].replace("{min}", min).replace("{cur}", cur);
  box.appendChild(ic); box.appendChild(h); box.appendChild(p); b.appendChild(box);
})();
