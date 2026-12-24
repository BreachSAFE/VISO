// Adapted from Easy Dynamics OSCAL Viewer, MIT. See notices/oscal-viewer.txt.
// Only follow local filenames already in the bundle.
function extractDependencies(json, key) {
  const model = json[key];
  if (key === "profile") return model.imports || [];
  const prop = {
    "assessment-results": "import-ap",
    "assessment-plan": "import-ssp",
    "system-security-plan": "import-profile",
  }[key];
  return prop && model[prop] ? [model[prop]] : [];
}

const $ = (id) => document.getElementById(id);
const num = (n) => n.toLocaleString("en-US");
const icons = {
  archive: '<path d="M3 4h18v4H3zM5 8v12h14V8M9 12h6"/>',
  review: '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m8 13 3 3 5-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  coverage: '<path d="M4 20V10m8 10V4m8 16v-7"/>',
  clip: '<path d="m20 12-8 8a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8-8"/>',
  book: '<path d="M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/>',
  swap: '<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
  refresh:
    '<path d="M20 5v6h-6M4 19v-6h6M5 8a8 8 0 0 1 14.7 2.4M19 16A8 8 0 0 1 4.3 13.6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  shield:
    '<path d="M12 2 3.7 5v6.1q0 7.1 8.3 10.9 8.3-3.8 8.3-10.9V5z"/><path d="m8.5 12 2.4 2.3 4.7-5"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  code: '<path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-4v.25"/>',
  moon: '<path d="M20.9 14.2A9 9 0 0 1 9.8 3.1a9 9 0 1 0 11.1 11.1Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  db: '<ellipse cx="12" cy="5.5" rx="8" ry="3.5"/><path d="M4 5.5v13a8 3.5 0 0 0 16 0v-13M4 12a8 3.5 0 0 0 16 0"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  alert:
    '<path d="M10.2 4a2 2 0 0 1 3.6 0l8 14A2 2 0 0 1 20 21H4a2 2 0 0 1-1.8-3Z"/><path d="M12 9v5m0 3v.1"/>',
  missing: '<path d="M5 3h10l4 4v14H5zM14 3v5h5M9 14h6"/>',
  search: '<circle cx="10.6" cy="10.6" r="7.2"/><path d="m16 16 5 5"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 4V3H4v13h1"/>',
};
const icon = (id) =>
  `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true">${icons[id]}</svg>`;
icons.compare = '<path d="M5 4v16m14-16v16M2 8h6m8 8h6M9 4h5M10 20h5M12 9v6"/>';
icons.upload = '<path d="M12 17V3M6 9l6-6 6 6M4 16v5h16v-5"/>';
document
  .querySelectorAll("[data-i]")
  .forEach((i) => (i.innerHTML = icon(i.dataset.i)));
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[
        c
      ])
  );

const payload = JSON.parse($("payload").textContent);
const { licenses, examples, oscalVersion, bundle, library } = payload;
// Preserve the exact inventory bytes used for the assessment digest.
const starterSample = examples.starter;
if (starterSample) {
  starterSample.cbom = JSON.parse(starterSample.inventoryText);
  starterSample.inventoryBytes = fflate.strToU8(starterSample.inventoryText);
  delete starterSample.inventoryText;
}
const packs = {
  pqc: "NIST PQC readiness",
  "pci-dss": "PCI DSS 6.3.2 inventory",
  ntia: "NTIA minimum elements",
};
const query = new URLSearchParams(location.search);
let t = ["second", "local"].includes(query.get("target")) ? "second" : "first";
let k = Object.hasOwn(packs, query.get("pack")) ? query.get("pack") : "pqc";
let page = ["dashboard", "compare", "proof", "library", "learn"].includes(
  location.hash.slice(1)
)
  ? location.hash.slice(1)
  : "report";
const date = (d) =>
  new Date(d).toLocaleString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " UTC";
const readDoc = (p) => p.docs["assessment-results.json"]["assessment-results"];
const quantity = (n, s) => num(n) + " " + s + (n === 1 ? "" : "s");
const plural = (c, n) =>
  c === "error"
    ? n === 1
      ? "error"
      : "errors"
    : c === "warning"
    ? n === 1
      ? "warning"
      : "warnings"
    : pretty[c].toLowerCase();
const pretty = {
  "not-satisfied": "Not satisfied",
  error: "Errors",
  warning: "Warnings",
  info: "Informational",
  pass: "Satisfied",
  other: "Other",
};
const resultIcons = { error: "alert", warning: "alert", pass: "check", info: "info", other: "missing" };
const palette = ["error", "warning", "info", "pass", "other"];
const resultTone = category => category === "not-satisfied" ? "error" : category;
// A ring is always a partition of the total on its own button.
function splitMetric(total, first, label, rest) {
  const share = total ? 100 * first / total : 0;
  return `<strong style="--fill:${share}%;--digits:${num(total).length}">${num(total)}</strong>
    <small><span>${num(first)} ${esc(label)}</span><span>${num(total - first)} ${esc(rest)}</span></small>`;
}
// Filters toggle in place. Summary tiles navigate to the matching controls.
function metricTiles(action, tiles, selected) {
  const buttons = tiles.map(([value, label, count, tone = "", glyph, split, note]) => {
    const state = selected === undefined ? (count ? "" : "disabled") : `aria-pressed="${value === selected}"`;
    return `<button class="metric" data-${action}="${esc(value)}" data-tone="${tone}" ${state}>
      <span${note ? ` data-metric-note="${esc(note)}"` : ""}>${icon(glyph || resultIcons[tone] || "grid")}${esc(label)}</span>
      ${split ? splitMetric(count, ...split) : `<strong>${typeof count === "number" ? num(count) : esc(count)}</strong>`}${icon("arrow")}</button>`;
  });
  return `<div class="metrics" style="--n:${buttons.length}">${buttons.join("")}</div>`;
}
const human = {
  "SBOM-PQC-001": "Algorithm transition",
  "SBOM-PQC-005": "Algorithm usage policy",
  "SBOM-PQC-009": "Approved PQC algorithms",
  "SBOM-PQC-010": "Hybrid key establishment",
  "SBOM-PQC-012": "Quantum assessment required",
  "SBOM-PQC-CERT-001": "Certificate signatures",
  "SBOM-PQC-PROTO-001": "Protocol versions",
  "SBOM-PQC-PROTO-002": "Protocol algorithms",
};
const metaProps = (r) =>
  Object.fromEntries((r.props || []).map((p) => [p.name, p.value]));
const opts = (o, v) =>
  Object.keys(o)
    .map(
      (id) =>
        `<option value="${esc(id)}" ${v === id ? "selected" : ""}>${esc(
          o[id]
        )}</option>`
    )
    .join("");
function build(p) {
  // Imported OSCAL findings have an outcome even when the source omits severity.
  const external = p.rawname === "imported" && !p.native;
  const doc = readDoc(p),
    items = [],
    totals = [];
  let fcount = 0;
  for (const r of doc.results) {
    const obs = new Map((r.observations || []).map((x) => [x.uuid, x]));
    const risks = new Map((r.risks || []).map(x => [x.uuid, x]));
    for (const f of r.findings || []) {
      fcount++;
      const refs = (f["related-observations"] || [])
        .map((o) => obs.get(o["observation-uuid"]))
        .filter(Boolean);
      const o = refs[0],
        pr = o ? metaProps(o) : {},
        state = f.target?.status?.state;
      if (
        !o &&
        f.title?.endsWith("compliance roll-up") &&
        r.props?.some(
          (z) => z.name === "standard" && z.ns === "https://sbom.tools/ns/oscal"
        )
      ) {
        totals.push(f);
        continue;
      }
      // An external rule label can be shared by different OSCAL targets.
      const type = external ? f.target.type : "";
      const id = external ? f.target["target-id"] :
        pr["rule-id"] || f.target?.["target-id"] || f.title || "Finding";
      const reported = external ? [...new Set([f, f.target, ...refs]
        .flatMap(record => record?.props || [])
        .filter(prop => prop.name === "severity" && prop.value.trim())
        .map(prop => prop.value))] : [];
      const severity = external ? reported.join(", ") : pr.severity;
      const category = state === "satisfied" ? "pass" : external ? "not-satisfied" :
        ["error", "warning", "info"].includes(severity) ? severity : "other";
      items.push({
        id,
        type,
        key: JSON.stringify([type, id]),
        category,
        severity,
        levels: reported.length
          ? [...new Set(reported.map(value => value.trim().toLowerCase()))]
          : ["unspecified"],
        state,
        pr,
        refs,
        resultId: r.uuid,
        risks: (f["related-risks"] || []).map(link => risks.get(link["risk-uuid"])),
        f,
        label:
          (p.rawname !== "imported" && Object.hasOwn(human, id) && human[id]) ||
          pr.requirement ||
          f.title ||
          id,
      });
    }
  }
  const docs = [],
    seen = new Set();
  function visit(name, level) {
    if (seen.has(name) || level > 7 || !Object.hasOwn(p.docs, name)) return;
    const obj = p.docs[name],
      key = Object.keys(obj).find((x) => x !== "$schema");
    seen.add(name);
    docs.push({ name, key, title: obj[key]?.metadata?.title || name });
    for (const d of extractDependencies(obj, key)) visit(d.href, level + 1);
  }
  visit("assessment-results.json", 0);
  return {
    doc,
    items,
    byTarget: indexFindings(items),
    external,
    categories: external ? ["not-satisfied", "pass"] : palette.filter(
      c => ["error", "warning", "pass"].includes(c) || count(items, c)
    ),
    totals,
    fcount,
    details: items.length ? [] : [...totals, ...doc.results.flatMap(r => r.observations || [])],
    docs,
    obs: doc.results.reduce((n, r) => n + (r.observations || []).length, 0),
    risks: doc.results.reduce((n, r) => n + (r.risks || []).length, 0),
  };
}
function data(target = t) {
  const p = bundle[target].packs[k];
  if (!p.parsed) p.parsed = build(p);
  return p.parsed;
}
function indexFindings(items) {
  const index = new Map();
  for (const item of items) {
    if (!index.has(item.key)) index.set(item.key, []);
    index.get(item.key).push(item);
  }
  return index;
}
const targetLabel = item => item.type ? item.type + " · " + item.id : item.id;
const grouping = items => [...indexFindings(items).values()].sort(
  (a, b) => b.length - a.length || a[0].id.localeCompare(b[0].id)
);
const count = (rows, id) => rows.filter((x) => x.category === id).length;
const commonCategory = rows => rows.every(x => x.category === rows[0].category) ? rows[0]?.category : null;
const bar = (a, categories, den = a.length) =>
  `<div class="meter" aria-hidden="true">${categories
    .map(
      (c) =>
        `<i class="${resultTone(c)}" style="width:${
          (100 * count(a, c)) / (den || 1)
        }%"></i>`
    )
    .join("")}</div>`;
const dot = (c) => `<i class="spot ${resultTone(c)}"></i>`;
const labelCat = (x) =>
  x.category === "other" ? esc(x.state || "Other") :
  x.category === "error" ? "Error" :
  x.category === "warning" ? "Warning" : pretty[x.category];
const titleCat = (x) =>
  `<span class="pill ${resultTone(x.category)}">${dot(x.category)}${labelCat(x)}</span>`;
const dialog = $("drawer");
function panel(h, s) {
  $("dialogtitle").textContent = h;
  $("dcontent").innerHTML = s;
  dialog.querySelector("[data-act=close]").title = $("reviewform") ? "Close without saving" : "Close";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector("button").focus({ preventScroll: true });
}
const topNav = matchMedia("(max-width:1130px)");
function catalogForSetup() {
  return page === "library" && !reviewView.browse?.historical ? reviewView.browse : undefined;
}
function placeNew() {
  const button = $("newassessment");
  const host = topNav.matches ? document.querySelector(".tools") : $("nav");
  if (button.parentElement !== host) host.prepend(button);
  button.hidden = topNav.matches && (!$("openfiles").hidden || button.disabled || catalogForSetup());
}
topNav.onchange = placeNew;
function markPage(current) {
  document.body.dataset.view = current;
  for (const item of document.querySelectorAll(".rail [data-page]:not(.logo), #newassessment")) {
    if (item.dataset.page === current) {
      item.setAttribute("aria-current", "page");
      $("pageicon").innerHTML = icon(item.querySelector("[data-i]").dataset.i);
    } else item.removeAttribute("aria-current");
  }
  $("navmore").classList.toggle("active", Boolean($("nav").querySelector("#reviewsummary ~ a[aria-current]")));
}
$("navmore").onclick = () => {
  const links = [...$("nav").children], split = links.indexOf($("reviewsummary")) + 1;
  panel("More",links.slice(split).filter(el => el !== $("navmore") && !el.hidden)
    .map(el => el.tagName === "A" ? `<button class="choice" data-page="${el.dataset.page}"><div>${el.innerHTML}</div>${icon("chev")}</button>` :
      `<h3>${el.textContent}</h3>`).join(""));
};

function selector(id, title, value, key, open) {
  const button = $(id);
  button.className = "btn selector";
  button.title = value;
  button.value = key;
  button.setAttribute("aria-label", title + ", " + value);
  button.setAttribute("aria-haspopup", "dialog");
  button.innerHTML = icon(button.dataset.glyph) + `<span>${esc(value)}</span>` + icon("chev");
  button.onclick = () => { button.focus({ preventScroll: true }); open(); };
}

function top() {
  const hasReport = Boolean(bundle[t]) && page !== "new";
  const reference = page === "library" || page === "learn";
  if (!reference) showReassess();
  showPairInputs();
  const filters = document.querySelector(".filters");
  const showReport = hasReport && !reference && page !== "dashboard";
  const assessing = page === "report" || page === "proof" || page === "new";
  const starting = page === "new" || (!bundle[t] && page === "report");
  $("newassessment").disabled = starting;
  $("openfiles").hidden = assessing || page === "dashboard" || reference;
  placeNew();
  filters.hidden = !showReport;
  const empty = !bundle[t];
  const proof = document.querySelector('nav [data-page="proof"]');
  for (const link of [$("reviewlink"), proof, $("remediationlink"), $("reviewsummary")]) {
    link.inert = empty;
  }
  $("reviewsummary").hidden = $("remediationlink").hidden = !empty && !applied;
  $("remediationlink").querySelector("small").textContent = "";
  $("reviewlink").querySelector("span").textContent = empty || applied ? "Controls" : "Results";
  document.querySelector('[data-act="export"]').hidden = !showReport;
  if (!showReport) $("asof").textContent = "";
  proof.hidden = !empty && (applied ? !bundle[t].reviewId : !hasReport);
  const route = reviewView.section || (starting ? "new" : page);
  markPage(route);
  rememberView(route, showReport && !uploaded() && !bundle[t].reviewId);
  if (!showReport) return;
  const x = bundle[t];
  selector("target", "Select assessment", assessmentLabel(x), t, () => showSubjects(assessing));
  selector("pack", "Select framework", applied ? caption(applied) : reportOptions()[k], applied ? catalogKey(applied) : k, () => showFrameworks(true));
  for (const id of ["leftsource", "rightsource"])
    $(id).title = $(id).selectedOptions[0]?.text || "";
  const label = x.reviewId ? "Started"
    : x.example ? "Example"
    : uploaded() ? "Modified" : "Observed";
  $("asof").textContent =
    page !== "compare" ? label + " · " + date(x.at)
    : uploaded() ? "Two local files"
    : applied ? "Two saved CBOMs"
    : "Saved reports";

}
function assessmentLabel(x) {
  const label = x.assessmentName ? x.name + " · " + x.assessmentName : x.name;
  return x.occurrence > 1 ? label + " (" + x.occurrence + ")" : label;
}
function uploaded(id = t) {
  return Boolean(bundle[id]?.packs.imported);
}
function peers() {
  if (bundle[t]?.reviewId) return [];
  const ids = Object.keys(bundle).filter((id) => Boolean(bundle[id].packs[k]));
  return reversed ? ids.reverse() : ids;
}
function severityFilters(items) {
  if (!items.some(x => x.severity)) return "";
  // A finding may have several levels, but only counts once per level.
  const counts = new Map();
  for (const item of items)
    for (const level of item.levels) counts.set(level, (counts.get(level) || 0) + 1);
  const choices = [["", `All (${num(items.length)})`]];
  for (const [value, n] of counts)
    choices.push([value, value[0].toUpperCase() + value.slice(1) + " (" + num(n) + ")"]);
  // Keep the toolbar bounded even when a source uses many custom levels.
  if (counts.size > 6)
    return `<label class="row">Severity<select id="severity">${opts(Object.fromEntries(choices), "")}</select></label>`;
  return `<div class="reviewtabs" role="group" aria-label="Severity"><b>Severity</b>${choices.map(([value, label]) =>
    `<button data-severity="${esc(value)}">${palette.includes(value) ? dot(value) + " " : ""}${esc(label)}</button>`).join("")}</div>`;
}
let filter = "",
  severityFilter = "",
  term = "";
// Summary and Review share the active subject, comparison pair and table position.
let reviewView = {};
function render(view = {}) {
  reviewView = view;
  if (view.section === "proof" && !bundle[t]?.reviewId) reviewView = {};
  if (page === "compare" && peers().length < 2) {
    page = "report";
    render();
    openFiles({ comparing: true });
    return;
  }
  filter = "";
  severityFilter = "";
  term = "";
  top();
  if (page === "dashboard") return showDashboard();
  if (page === "library") return showLibrary(view.browse);
  if (page === "learn") return showLearn();
  if (page === "new" || !bundle[t]) return showAssessmentForm();
  if (applied) return framework(reviewView);
  const d = data(),
    x = bundle[t],
    upload = uploaded(),
    a = d.items;
  if (page === "compare") return compare();
  if (page === "proof") return evidence();
  const groups = d.byTarget,
    bad = a.filter((i) => i.state === "not-satisfied").length;
  const title = upload ? d.doc.metadata.title : x.name;
  const detail = d.details.length > 0;
  const heading = detail ? (d.obs ? "Observations" : "Report summary") : d.external ? "Findings by target" : "Results by rule";
  const msg = current().native
    ? [
        x.evaluation.software &&
          quantity(x.evaluation.software, "software component"),
        x.evaluation.cryptoAssets &&
          quantity(x.evaluation.cryptoAssets, "cryptographic asset"),
        x.tls
          ? quantity(x.tls, "TLS record")
          : x.tls === 0
          ? "TLS check skipped"
          : "",
        "Inventory field checks only",
      ]
        .filter(Boolean)
        .join(" · ")
    : upload
    ? `${quantity(d.obs, "observation")} · ${quantity(
        d.risks,
        "recorded risk"
      )}`
    : k === "pqc"
    ? "Readiness mode · " + x.count + " CBOM components"
    : "Software inventory checks · Applicability requires review for a TLS endpoint";
  $(
    "screen"
  ).innerHTML = `<section class="overview"><div><div class="row"><span class="kicker">${esc(
    upload ? "OSCAL Assessment Results" : packs[k]
  )}</span><span class="flag">${
    bad ? "Needs review" : a.length ? "Review results" : "No checks"
  }</span></div><h2>${esc(title)}</h2><div class="hint">${esc(
    msg
  )}</div></div><div class="summary"><div class="row spread"><strong>${quantity(
    a.length,
    upload ? "finding" : "rule result"
  )}</strong><span>${groups.size} distinct ${
    (d.external ? "target" : "rule") + (groups.size === 1 ? "" : "s")
  }</span></div>${bar(a, d.categories)}<div class="row spread"><span>${bad} not satisfied</span><span>${count(
    a,
    "pass"
  )} satisfied</span></div></div></section>
 ${detail ? "" : metricTiles("filter", [
    ["", d.external ? "All findings" : "All results", a.length],
    ...d.categories.map(c => [c, pretty[c], count(a, c), resultTone(c)]),
  ], filter)}
 <article class="panel rules"><div class="panelhead row"><div><h2>${heading}</h2><p id="ctx" class="sub"></p></div><label class="search">${icon(
   "search"
 )}<input type="search" id="search" aria-label="Search results" placeholder="${detail ? "Search report" : d.external ? "Search findings or targets" : "Search rule or component"}"></label>
  ${d.external ? severityFilters(a) : ""}</div><div id="resultlist"></div>
 <div class="row endnote">${icon("info")}<span>${
    d.totals.length
      ? `${d.fcount} OSCAL findings include ${
          d.totals.length
        } separate summary ${d.totals.length === 1 ? "finding" : "findings"}.`
      : `${quantity(d.obs, "observation")} · ${quantity(d.fcount, "finding")}`
  }</span><button class="link" data-page="proof">Inspect evidence ${icon(
    "arrow"
  )}</button></div></article>
 <button class="verification" data-page="proof">${icon("shield")}<b>${
    upload ? "OSCAL results schema checked" : "Source findings verified"
  }</b><span>${
    current().native
      ? "5 linked documents · View evidence"
      : upload
      ? "Local file · References not resolved"
      : "Viewer copy · " + d.docs.length + " linked documents"
  }</span>${icon("chev")}</button>`;
  if ($("severity")) $("severity").onchange = e => selectSeverity(e.target.value);
  $("search").oninput = () => {
    term = $("search").value.toLowerCase().trim();
    drawRows();
  };
  drawRows();
}
function selectSeverity(value) {
  severityFilter = value;
  drawRows();
}
const matched = () =>
  data().items.filter(
    (x) =>
      (!filter || x.category === filter) &&
      (!severityFilter || x.levels.includes(severityFilter)) &&
      (!term ||
        [x.label, targetLabel(x), x.pr["rule-id"], x.pr["component-id"], x.f.description, x.state]
          .join(" ")
          .toLowerCase()
          .includes(term))
  );
// OSCAL observations can stand alone. Only individual findings count as rule results.
function drawReportDetails(d) {
  const matches = d.details.filter(x => [x.title, x.description].join(" ").toLowerCase().includes(term));
  $("ctx").textContent = term ? quantity(matches.length, "record") + " matching your search" :
    quantity(d.obs, "observation") + " · " + quantity(d.fcount, "finding");
  $("resultlist").innerHTML = matches.map(x =>
    `<section class="panelhead"><b>${esc(x.title || x.collected || "Observation")}</b><p class="sub">${esc(x.description || "")}</p></section>`
  ).join("") || '<div class="empty">No matching records.</div>';
}
function drawRows() {
  const d = data();
  if (d.details.length) return drawReportDetails(d);
  const a = matched(),
    rows = grouping(a),
    max = Math.max(1, ...rows.map((g) => g.length));
  const unit = d.external ? "target" : "rule";
  $("ctx").textContent = `${quantity(a.length, d.external ? "finding" : "result")} across ${quantity(rows.length, unit)} · Select a row for evidence`;
  for (const [key, value] of [["filter", filter], ["severity", severityFilter]])
    document.querySelectorAll(`[data-${key}]`).forEach(button =>
      button.setAttribute("aria-pressed", button.dataset[key] === value));
  $("resultlist").innerHTML = rows.length
    ? `<div class="rr hdr"><span>${d.external ? "Target" : "Rule"}</span><span>Result</span><span>Relative count</span><span>Records</span></div>` +
      rows
        .map(
          (g, i) =>
            `<button class="rr" data-row="${i}"><span><b>${esc(
              g[0].label
            )}</b><small class="mono">${esc(targetLabel(g[0]))}</small></span>${
              commonCategory(g)
                ? titleCat(g[0])
                : "<span>Mixed</span>"
            }${bar(g, d.categories, max)}<strong>${g.length}</strong>${icon("chev")}</button>`
        )
        .join("")
    : `<div class="empty">No matches. <button data-act="reset">Clear filters</button></div>`;
}
function linkedRisks(item) {
  return item.risks.map((risk, i) => {
    const uuid = item.f["related-risks"][i]["risk-uuid"];
    return risk ? `<p><b>Linked risk · ${esc(risk.status)}</b><br>${esc(risk.title)}</p>`
      : `<p>Risk missing from this result · ${esc(uuid)}</p>`;
  }).join("");
}
function rule(rows, who = t) {
  const x = rows[0];
  panel(
    targetLabel(x),
    `<span class="drawerbadge">${esc(bundle[who].name)} · ${quantity(
      rows.length,
      "result"
    )}</span><h2>${esc(x.label)}</h2><p>${esc(x.pr.requirement || "")}</p>${rows
      .map(
        (z, i) =>
          `<details class="rec" ${!i ? "open" : ""}><summary>${titleCat(
            z
          )}<span>${esc(
            z.pr["component-id"] || z.f.title || z.id
          )}</span>${icon("chev")}</summary><div class="record"><p>${esc(
            z.f.description
          )}</p>${
            z.f.remarks ? `<b>Source notes</b><p>${esc(z.f.remarks)}</p>` : ""
          }${linkedRisks(z)}<small>${quantity(z.refs.length, "linked observation")} · ${esc(
            z.state
          )}${z.severity ? " · Severity " + esc(z.severity) : ""}</small><button class="link" data-source="${esc(
            z.resultId
          )}" data-finding="${esc(z.f.uuid)}" data-who="${who}">${icon(
            "code"
          )} View OSCAL record</button></div></details>`
      )
      .join("")}`
  );
}
function compare() {
  const [left, right] = peers(),
    b = data(left),
    l = data(right),
    ids = [...new Set([...b.byTarget.keys(), ...l.byTarget.keys()])];
  const by = (d, key) => d.byTarget.get(key) || [];
  const summary = (p) => {
    const { items: a, categories, external } = data(p);
    const tone = resultTone(categories.find(c => count(a, c)) || "other");
    return `<button class="panel peer" data-tone="${tone}" data-target="${p}"><div class="row spread"><h2>${esc(
      bundle[p].name
    )}</h2>${icon("arrow")}</div><p>${
      uploaded(p)
        ? quantity(data(p).obs, "observation")
        : bundle[p].count + " components"
    } · ${date(bundle[p].at)}</p><strong>${a.length}</strong> ${external ? "finding" : "rule result"}${a.length === 1 ? "" : "s"}${bar(a, categories)}<div class="row legend">${categories
      .map(
        (c) => `<span>${dot(c)}${count(a, c)} ${plural(c, count(a, c))}</span>`
      )
      .join("")}</div></button>`;
  };
  const ns = (d, id, who) => {
    const a = by(d, id);
    const category = commonCategory(a);
    return a.length
      ? `<button class="comparecell" data-compare="${esc(
          id
        )}" data-who="${who}">${dot(category || "other")}<b>${a.length}</b> ${
          category ? plural(category, a.length) : "Mixed"
        } ${icon("chev")}</button>`
      : '<span class="detail">No record</span>';
  };
  $(
    "screen"
  ).innerHTML = `<div class="row spread comparetitle"><h2>Compare assessment results</h2></div><section class="pair">${summary(
    left
  )}${summary(
    right
  )}</section><article class="panel rules"><div class="panelhead"><h2>${b.external ? "Target comparison" : "Rule comparison"}</h2><p class="sub">${b.external ? "Rows match OSCAL target type and ID. Scope unverified." : "Rows match rule IDs."} Check scope and version before comparing. Missing records remain unassessed.</p></div>
 <div class="cr hdr"><span>${b.external ? "Target" : "Rule"}</span><span>${esc(
   bundle[left].name
 )}</span><span>${esc(bundle[right].name)}</span></div>${ids
    .sort((a, z) => by(b, z).length - by(b, a).length)
    .map(id => {
      const item = by(b, id)[0] || by(l, id)[0];
      return `<div class="cr"><span><b>${esc(item.label)}</b><small class="mono">${esc(targetLabel(item))}</small></span>${ns(
        b, id, left
      )}${ns(l, id, right)}</div>`;
    })
    .join("")}</article>`;
}
function current() {
  return bundle[t].packs[k];
}
function dump(o) {
  return `<pre class="dump" tabindex="0">${esc(
    typeof o === "string" ? o : JSON.stringify(o, null, 2)
  )}</pre>`;
}
function inspectDocument(name, docs) {
  panel(name, `<button class="btn" id="savedoc">${icon("download")} Download file</button>` + dump(docs[name]));
  $("savedoc").onclick = () => save(name, JSON.stringify(docs[name], null, 2));
}
function evidence() {
  const a = data(),
    x = bundle[t],
    local = uploaded(),
    hdr = local ? "File validation" : "Evidence and validation";
  $(
    "screen"
  ).innerHTML = `<section class="panel facts"><div class="row spread"><h2>${hdr}</h2><span class="pill pass">${icon(
    "check"
  )} ${
    local ? "OSCAL results schema checked" : "Linked OSCAL files"
  }</span></div><p>${esc(a.doc.metadata.title)}</p>
 ${
   current().native
     ? `<p>Native evidence checks v${checkVersion} · The inventory is identified by its SHA-256 digest. Retain the original file separately.</p><p class="mono" style="overflow-wrap:anywhere">${x.hash}</p>`
     : local
     ? "<p>Schema validation only. No external documents were loaded.</p>"
     : `<div class="kv"><b>Saved CBOM</b><span>${x.count} components · ${
         x.annotations
       } scanner annotations ${
         x.score ? "· QuScore " + esc(x.score) + " (" + esc(x.rating) + ")" : ""
       }</span><b>Source hash</b><span class="mono">${
         x.hash
       }</span><b>Original export</b><span>The source report uses a plan URN that the viewer cannot resolve. <button class="link" data-act="original">Read original JSON</button></span><b>Viewer copy</b><span>Reconstructed plan, local control index and display labels added. Repeated reference links grouped. All ${
         a.fcount
       } finding records match the original export for this profile.</span><b>Validation</b><span>The pack passed an integrity check. The CBOM hash matches the source report. No signature was verified.</span></div>`
 }</section>
 <article class="panel rules"><div class="panelhead"><h2>Documents available</h2><p class="sub">${
   current().native
     ? quantity(a.docs.length, "generated file") + " · Export the full OSCAL bundle to keep them together."
     : local
     ? "1 local file · External references remain unopened"
     : "Select a file to inspect the exact JSON used in this view."
 }</p></div>${a.docs
    .map(
      (d, i) =>
        `<button class="fileline" data-doc="${i}"><span class="mono">${
          i + 1
        }</span><span><b>${esc(d.title)}</b><small>${esc(
          d.name
        )}</small></span>${icon("chev")}</button>`
    )
    .join("")}</article>
 <section class="panel rules"><div class="panelhead"><h2>How the numbers reconcile</h2>
 <p class="sub">${[quantity(a.fcount, "OSCAL finding"), quantity(a.items.length, "individual finding"),
    quantity(a.totals.length, "summary finding"), quantity(a.obs, "observation"), quantity(a.risks, "risk")].join(" · ")}</p>${a.totals
    .map((f) => `<p>${esc(f.description)}</p>`)
    .join("")}${
    !local
      ? `<p class="sub">Scanner annotations and QuScore describe the original scan. sbom-tools scored this file separately. Each profile measures a different set of requirements.</p>`
      : ""
  }</div></section>`;
}
function save(name, content, mime = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type: mime })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function selectSubject(v) {
  const previous = bundle[t];
  t = v;
  if (bundle[t]?.reviewId || previous?.reviewId) applied = bundle[t]?.framework;
  if (uploaded()) k = "imported";
  else if (k === "imported") k = "pqc";
}
function target(v, view, framework) {
  if (v === "open") return openFiles();
  selectSubject(v);
  if (page === "dashboard" && bundle[v]?.assessmentUuid) applied = undefined;
  if (framework) selectFramework(framework);
  if (page === "compare" || page === "dashboard") page = "report";
  render(view || (applied ? { section: reviewView.section } : {}));
}
function selectReport(value) {
  selectFramework(availableCatalogs().find((c) => catalogKey(c) === value));
  if (!applied) k = value;
  if (page === "proof") page = "report";
  render(applied ? { section: reviewView.section } : {});
}
function act(v) {
  if (v === "open") openFiles({ comparing: page === "compare" });
  if (v === "close") dialog.close();
  if (v === "reset") render();
  if (v === "reassess") {
    if (dialog.open) dialog.close();
    reassess();
  }
  if (v === "mode") {
    const dark = document.documentElement.classList.toggle("dark");
    const label = dark ? "Light mode" : "Dark mode";
    const theme = $("theme");
    theme.title = label;
    theme.setAttribute("aria-label", label);
    theme.querySelector("i").innerHTML = icon(dark ? "sun" : "moon");
  }
  if (v === "notices")
    panel(
      "About & licenses",
      `<h3>${esc(document.title)} ${esc(document.querySelector(".appversion").textContent)}</h3>
      <p>Inventory checks and Assessment Results validation run offline. Saved reports stay unchanged.</p>
      <p>CycloneDX ${cycloneDxVersion} · OSCAL ${oscalVersion} · NIST OSCAL Content 1.6.0</p>
      <p>In this browser · BreachSAFE evidence checks ${checkVersion} · OPA/Wasm</p>
      <p>Report preparation · sbom-tools 0.4.0 runs separately.</p>${dump(
        licenses
      )}`
    );
  if (v === "original")
    panel("Original sbom-tools export", dump(bundle[t].raw[current().rawname]));
  if (v === "export" && applied) return exportReview();
  if (v === "export" && bundle[t]) {
    const choices = [
      ...(uploaded()
        ? []
        : [
            [
              "linked",
              "Assessment Results JSON",
              "Viewer copy with local references",
            ],
          ]),
      ["csv", "Finding records", "CSV · Individual results only"],
      [
        "raw",
        uploaded() ? "Assessment Results JSON" : "Original source JSON",
        current().native
          ? "Results only · Download the ZIP for linked documents"
          : uploaded()
          ? "Unmodified imported file"
          : k === "pqc"
          ? "Unmodified sbom-tools export"
          : "Original NTIA and PCI DSS export",
      ],
      ["print", "Print current view", "Printer or save as PDF"],
    ];
    if (current().zip || current().native)
      choices.unshift([
        "zip",
        "Full OSCAL bundle (.zip)",
        "All five linked documents for this assessment",
      ]);
    const evidencePack = evidencePackChoice([t], uploaded() ? undefined : k);
    if (current().pdf)
      choices.unshift([
        "pdf",
        "Download PDF",
        "Full assessment summary · " + esc(bundle[t].name),
      ]);
    panel(
      "Export report",
      (page === "compare"
        ? `<label>Export source <select id="exportsource">${opts(
            Object.fromEntries(peers().map((w) => [w, bundle[w].name])),
            t
          )}</select></label><p>${esc(
            packs[k] ||
              (current().native
                ? inventoryKind(reviewTargets()) + " evidence checks"
                : "Local files")
          )}</p>`
        : `<p>${esc(bundle[t].name)} · ${esc(
            packs[k] ||
              (current().native
                ? inventoryKind(reviewTargets()) + " evidence checks"
                : "Imported file")
          )}</p>`) +
        (evidencePack?.html || "") +
        choices
          .map(
            ([id, n, d]) =>
              `<button class="choice" data-out="${id}"><div>${n}<span>${d}</span></div>${icon(
                "download"
              )}</button>`
          )
          .join("")
    );
    evidencePack?.bind();
    if ($("exportsource"))
      $("exportsource").onchange = (event) => {
        t = event.target.value;
        act("export");
        $("exportsource").focus();
      };
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button,a[data-page]");
  if (!b) return;
  const a = b.dataset;
  if (a.page) {
    e.preventDefault();
    if (dialog.open) dialog.close();
    if (a.page === "new") return startFromCatalog(catalogForSetup());
    if (a.page === "compare" && peers().length < 2) return openFiles({ comparing: true });
    if (reviewSection(a.page, bundle[t]?.reviewId)) {
      if (page !== "compare") page = "report";
      render({ ...reviewView, section: a.page, only: undefined, bucket: "", reason: "" });
    } else if (b === $("reviewlink") && reviewView.section) {
      render({ ...reviewView, section: undefined });
      $("reviewquery").focus({ preventScroll: true });
    } else {
      page = a.page;
      render();
    }
    scrollTo(0, 0);
  }
  // Give the native dialog a return target even when a pointer click leaves focus behind.
  if (a.act === "export") b.focus({ preventScroll: true });
  if (a.act) act(a.act);
  if (a.target) target(a.target);
  if (a.filter !== undefined) {
    filter = a.filter;
    drawRows();
  }
  if (a.severity !== undefined) selectSeverity(a.severity);
  if (a.row !== undefined) rule(grouping(matched())[+a.row]);
  if (a.compare) rule(data(a.who).byTarget.get(a.compare), a.who);
  if (a.source) {
    const z = data(a.who).items.find(i => i.resultId === a.source && i.f.uuid === a.finding);
    panel(targetLabel(z), dump({ result: z.resultId, finding: z.f, observations: z.refs, risks: z.risks.filter(Boolean) }));
  }
  if (a.doc !== undefined) {
    const name = data().docs[+a.doc].name;
    inspectDocument(name, current().docs);
  }
  if (a.out) {
    const prefix = t + "-" + k;
    if (a.out === "zip" && current().native)
      save(
        "BreachSAFE-" + inventoryKind([t]) + "-OSCAL.zip",
        oscalZip(current().docs),
        "application/zip"
      );
    if (a.out === "zip" && current().zip)
      save(
        "BreachSAFE-" +
          bundle[t].name.replace(/[^a-z0-9.-]+/gi, "-") +
          "-" +
          k +
          "-oscal.zip",
        Uint8Array.from(atob(current().zip), (c) => c.charCodeAt(0)),
        "application/zip"
      );
    if (a.out === "pdf" && current().pdf)
      save(
        "BreachSAFE-" +
          bundle[t].name.replace(/[^a-z0-9.-]+/gi, "-") +
          "-" +
          k +
          ".pdf",
        Uint8Array.from(atob(current().pdf), (c) => c.charCodeAt(0)),
        "application/pdf"
      );
    if (a.out === "raw")
      save(
        current().native ? "assessment-results.json" : prefix + "-source.json",
        bundle[t].raw[current().rawname]
      );
    if (a.out === "linked")
      save(
        "assessment-results.json",
        JSON.stringify(current().docs["assessment-results.json"], null, 2)
      );
    if (a.out === "print") {
      dialog.close();
      window.print();
    }
    if (a.out === "csv") {
      const cells = [
        ["rule", "state", "severity", "component", "description"],
        ...data().items.map((z) => [
          z.pr["rule-id"] || z.id,
          z.state,
          z.severity,
          z.pr["component-id"],
          z.f.description,
        ]),
      ];
      save(
        prefix + ".csv",
        cells
          .map((c) =>
            c
              .map(
                (u) =>
                  '"' +
                  String(u ?? "")
                    .replace(/^[=+@\\-]/, (m) => "'" + m)
                    .replaceAll('"', '""') +
                  '"'
              )
              .join(",")
          )
          .join("\r\n"),
        "text/csv"
      );
    }
  }
});
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)
    dialog.close();
};
