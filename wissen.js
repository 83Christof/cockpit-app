"use strict";
/* Haut-Cockpit: Wissen-Tab mit Rezepten, Lebensmittel-Datenbank und Studien-Tipps */

function viewRezepte() {
  const tabs = [["rezepte", "Rezepte"], ["datenbank", "Datenbank"], ["tipps", "Studien"], ["licht", "Lichttherapie"]];
  const t = ui.rezTab;
  return `<div class="topbar"><h1>Wissen</h1></div>
  <div class="seg small">${tabs.map(([id, l]) => `<button class="${t === id ? "on" : ""}" data-act="rt" data-t="${id}">${l}</button>`).join("")}</div>
  ${t === "rezepte" ? viewRezeptList() : t === "datenbank" ? viewDatenbank() : t === "licht" ? viewLicht() : viewTipps()}`;
}

/* ---------- Lichttherapie: Kabinenzeiten (nur auf dem Handy gespeichert) und Sitzungen ---------- */
function uvWeek() {
  const h = parseHours(uvCfg().hours), today = new Date().getDay();
  if (!h.any) return `<p class="muted">Noch keine Kabinenzeiten eingetragen.</p>`;
  return `<div class="tablewrap"><table class="tbl"><tbody>${[1, 2, 3, 4, 5, 6, 0].map(d => `<tr class="${d === today ? "today" : ""}"><td>${WD_LONG[d]}${d === today ? " (heute)" : ""}</td><td>${h.days[d].length ? h.days[d].map(([a, b]) => hm(a) + "–" + hm(b)).join(", ") : `<span class="muted">geschlossen</span>`}</td></tr>`).join("")}</tbody></table></div>`;
}
function uvBad() {
  const b = parseHours(uvCfg().hours).bad;
  return b.length ? `<p class="warn">Nicht verstanden: ${b.map(x => "„" + esc(x) + "“").join(", ")}. Schreib zum Beispiel „Mo-Fr 8-12, 14-18“.</p>` : "";
}
function viewLicht() {
  const c = uvCfg(), ks = uvKeys().reverse(), tel = c.phone.replace(/[^\d+]/g, "");
  const react = ks.filter(k => S.days[k].uv.react != null);
  return `<section class="card"><h2>Kabinenzeiten</h2>
    <div id="uvst">${uvStatusLine(uvStatus())}</div>
    <div id="uvweek">${uvWeek()}</div>
    ${c.note ? `<p class="small">${esc(c.note)}</p>` : ""}
    ${tel ? `<a class="btn ghost wide" href="tel:${esc(tel)}">Praxis anrufen (${esc(c.phone)})</a>` : ""}
    <p class="muted small">Feiertage, Praxisurlaub und Gerätewartung kennt die App nicht. Im Zweifel vorher anrufen.</p></section>
  <section class="card"><h2>Praxis und Zeiten eintragen</h2>
    <p class="muted small">Diese Angaben bleiben nur auf diesem Handy.</p>
    <label class="label" for="uvPlace">Praxis</label><input id="uvPlace" value="${esc(c.place)}" data-bind="uvPlace" placeholder="Name der Praxis" autocomplete="off">
    <label class="label" for="uvPhone">Telefon</label><input id="uvPhone" inputmode="tel" value="${esc(c.phone)}" data-bind="uvPhone" placeholder="Telefonnummer der Praxis" autocomplete="off">
    <label class="label" for="uvHours">Zeiten der Kabine</label><textarea id="uvHours" rows="4" data-bind="uvHours" placeholder="Mo-Fr 8-12, 14-18&#10;Sa 9-11">${esc(c.hours)}</textarea>
    <p class="muted small">Pro Zeile ein Tag oder Bereich, mehrere Zeiten mit Komma. Beispiele: „Mo-Fr 8-12, 14-18“, „Mi 7:30-11“, „Sa 9-11“.</p>
    <div id="uvbad">${uvBad()}</div>
    <label class="label" for="uvNote">Hinweise (optional)</label><textarea id="uvNote" rows="2" data-bind="uvNote" placeholder="z. B. ohne Termin, Überweisung pro Quartal, Schutzbrille mitbringen">${esc(c.note)}</textarea></section>
  <section class="card"><h2>Deine Sitzungen</h2>
    ${ks.length ? `<p class="small">${ks.length} ${ks.length === 1 ? "Sitzung" : "Sitzungen"} seit ${esc(fmtDate(ks[ks.length - 1]))}${react.length ? ", Hautreaktion: " + UV_REACT.map(([v, l]) => react.filter(k => S.days[k].uv.react === v).length + "× " + l).join(", ") : ""}.</p>
    <div class="tablewrap"><table class="tbl"><thead><tr><th>Nr.</th><th>Tag</th><th>Dosis</th><th>Reaktion</th></tr></thead><tbody>${ks.slice(0, 30).map((k, i) => { const u = S.days[k].uv; return `<tr><td>${ks.length - i}</td><td>${esc(fmtDate(k))} ${esc(u.time || "")}</td><td>${esc(u.dose || "–")}</td><td>${u.react != null ? esc(UV_REACT[u.react][1]) : "–"}</td></tr>`; }).join("")}</tbody></table></div>`
    : `<p class="muted">Noch keine Sitzung eingetragen. Im Cockpit auf „In der Kabine gewesen“ tippen.</p>`}</section>`;
}

function dbList() {
  const q = normTxt(ui.dbq || ""), f = ui.dbf;
  const rows = FOODS.filter(x => (f === "alle" || x.r === f) && !(S.profile.hideFruit && x.tags.includes("fruit")) && (!q || x.nsyn.some(s => s.includes(q))));
  const order = { r: 0, y: 1, g: 2 };
  rows.sort((a, b) => order[a.r] - order[b.r] || a.name.localeCompare(b.name, "de"));
  if (!rows.length) return `<p class="muted">Nichts gefunden. Im Tagebuch kannst du alles eintippen, unbekannte Einträge schickst du mir per Knopf.</p>`;
  const head = { r: "Meiden", y: "In Maßen", g: "Passt" };
  let html = "", cur = "";
  rows.forEach(x => {
    if (x.r !== cur) { cur = x.r; html += `<h3 class="dbh">${dot(cur)} ${head[cur]}</h3>`; }
    html += `<div class="item"><span class="lamp r-${x.r}"></span><div class="im"><strong>${esc(x.name)}</strong><span class="why">${esc(x.why)}</span><span class="muted small">${x.kcal} kcal und ${fmtNum(x.p)} g Protein pro 100 ${unitOfFood(x)}</span></div></div>`;
  });
  return html;
}

function viewDatenbank() {
  const fl = [["alle", "Alle"], ["r", "Meiden"], ["y", "In Maßen"], ["g", "Passt"]];
  return `<section class="card"><label class="label" for="dbq">Lebensmittel suchen</label>
    <input id="dbq" type="search" placeholder="z. B. Käse, Bier, Lachs" value="${esc(ui.dbq)}" data-bind="dbq" autocomplete="off">
    <div class="chips">${fl.map(([id, l]) => `<button class="chip btnchip ${ui.dbf === id ? "on" : ""}" data-act="dbf" data-f="${id}">${l}</button>`).join("")}</div>
    <p class="muted small">Die Ampel warnt vor Lebensmitteln, die Schuppenflechte begünstigen können. Kalorien und Protein stehen nur zur Orientierung dabei.</p></section>
  <section class="card" id="dblist">${dbList()}</section>`;
}

function viewTipps() {
  const lnk = (u, l) => `<li><a href="${u}" target="_blank" rel="noopener noreferrer">${esc(l)}</a></li>`;
  return `<section class="card"><h2>Was die Studien sagen</h2>
    <p class="muted small">Stufen: ${Object.entries(EVIDENCE).map(([k, v]) => `<b>${k}</b> ${esc(v)}`).join(" · ")}. Fast alles sind Hinweise aus Beobachtung, keine Beweise.</p></section>
  ${TIPS.map(t => `<details class="card tip"><summary><span class="lamp r-${t.r}"></span><div class="rs"><strong>${esc(t.t)}</strong><span class="muted small">Stufe ${t.ev}: ${esc(EVIDENCE[t.ev])}</span></div></summary><p>${esc(t.s)}</p><p class="note">${esc(t.d)}</p></details>`).join("")}
  <section class="card"><h2>Deine Medikamente und das Essen</h2>${MED_TIPS.map(m => `<p><strong>${esc(m.t)}</strong><br>${esc(m.d)}</p>`).join("")}</section>
  <section class="card"><h2>Quellen</h2><ul class="small">
    ${lnk("https://www.cochrane.org/CD011972/SKIN_lifestyle-changes-treating-psoriasis", "Cochrane 2019: Lifestyle changes for treating psoriasis")}
    ${lnk("https://jamanetwork.com/journals/jamadermatology/fullarticle/1690928", "Jensen 2013, JAMA Dermatol: Effect of weight loss on severity of psoriasis (RCT)")}
    ${lnk("https://pmc.ncbi.nlm.nih.gov/articles/PMC9234314/", "Chung 2022: Dietary intervention and supplements in psoriasis")}
    ${lnk("https://pmc.ncbi.nlm.nih.gov/articles/PMC8747310", "Garbicz 2022, Nutrients: Nutritional therapy in persons suffering from psoriasis")}
    ${lnk("https://pmc.ncbi.nlm.nih.gov/articles/PMC12920720", "Zanesco 2026, APPLE-Umfrage: Makronährstoffe und Schweregrad")}
    ${lnk("https://www.dovepress.com/sugary-drinks-and-high-fat-foods-are-associated-with-poor-treatment-re-peer-reviewed-fulltext-article-PTT", "Song 2026: Zuckergetränke, fettreiche Speisen, Rauchen, Alkohol und Therapieansprechen")}
    ${lnk("https://pmc.ncbi.nlm.nih.gov/articles/PMC6896351", "Yang und Chi 2019: Fischöl bei Psoriasis, Meta-Analyse")}
    ${lnk("https://pmc.ncbi.nlm.nih.gov/articles/PMC9007593", "van Acht 2022: Lifestyle changes and psoriasis severity")}
    ${lnk("https://zendy.io/title/10.1111/bjd.12670", "Armstrong 2014, Br J Dermatol: Psoriasis and smoking, Meta-Analyse")}
    ${lnk("https://www.medicines.org.uk/emc/product/101237/smpc", "Allegra (Bilastin) 20 mg, Fachinformation")}
    ${lnk("https://www.medicines.org.uk/emc/files/pil.7480.pdf", "Skilarence, Patienteninformation")}
  </ul></section>`;
}
