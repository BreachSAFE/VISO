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
const icons = {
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

const { bundle, licenses, library } = JSON.parse($("payload").textContent);
const packs = {
  pqc: "NIST PQC readiness",
  "pci-dss": "PCI DSS 6.3.2 inventory",
  ntia: "NTIA minimum elements",
};
const query = new URLSearchParams(location.search);
let t = ["second", "local"].includes(query.get("target")) ? "second" : "first";
let k = Object.hasOwn(packs, query.get("pack")) ? query.get("pack") : "pqc";
let page = ["compare", "proof", "library"].includes(location.hash.slice(1))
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
const quantity = (n, s) => n + " " + s + (n === 1 ? "" : "s");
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
  error: "Errors",
  warning: "Warnings",
  info: "Informational",
  pass: "Satisfied",
  other: "Other",
};
const palette = ["error", "warning", "info", "pass", "other"];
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
  const doc = readDoc(p),
    items = [],
    totals = [];
  let fcount = 0;
  for (const r of doc.results) {
    const obs = new Map((r.observations || []).map((x) => [x.uuid, x]));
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
      const id =
        pr["rule-id"] || f.target?.["target-id"] || f.title || "Finding";
      const category =
        state === "satisfied"
          ? "pass"
          : ["error", "warning", "info"].includes(pr.severity)
          ? pr.severity
          : "other";
      items.push({
        id,
        category,
        state,
        pr,
        refs,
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
    totals,
    fcount,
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
const grouping = (items) => {
  let map = new Map();
  for (const s of items) {
    if (!map.has(s.id)) map.set(s.id, []);
    map.get(s.id).push(s);
  }
  return [...map.values()].sort(
    (a, b) => b.length - a.length || a[0].id.localeCompare(b[0].id)
  );
};
const count = (rows, id) => rows.filter((x) => x.category === id).length;
const bar = (a, den = a.length) =>
  `<div class="meter" aria-hidden="true">${palette
    .map(
      (c) =>
        `<i class="${c}" style="width:${
          (100 * count(a, c)) / (den || 1)
        }%"></i>`
    )
    .join("")}</div>`;
const dot = (c) => `<i class="spot ${c}"></i>`;
const tag = (c) =>
  `<span class="pill ${c}">${dot(c)}${pretty[c] || "Other"}</span>`;
const labelCat = (x) =>
  x.category === "other"
    ? esc(x.state || "Other")
    : x.category === "pass"
    ? "Satisfied"
    : x.category === "info"
    ? "Info"
    : x.category === "warning"
    ? "Warning"
    : "Error";
const titleCat = (x) =>
  `<span class="pill ${x.category}">${dot(x.category)}${labelCat(x)}</span>`;
const dialog = $("drawer");
function panel(h, s) {
  $("dialogtitle").textContent = h;
  $("dcontent").innerHTML = s;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector("button").focus({ preventScroll: true });
}
function top() {
  const hasReport = Boolean(bundle[t]);
  showReassess();
  showPairInputs();
  document.querySelector(".filters").hidden = !hasReport;
  document.querySelector(".selects").hidden = page === "library";
  document.querySelector('[data-act="export"]').hidden = !hasReport;
  document.querySelector('nav [data-page="proof"]').hidden =
    !hasReport || Boolean(applied);
  document.querySelectorAll("nav [data-page]").forEach((a) => {
    if (a.dataset.page === page) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (page === "library") {
    document.querySelector(".filters").hidden = $("reassess").hidden;
    $("asof").textContent = "";
    document.querySelector('[data-act="export"]').hidden = true;
    if (location.protocol !== "file:")
      history.replaceState(null, "", "#library");
    return;
  }
  if (!hasReport) {
    if (location.protocol !== "file:")
      history.replaceState(null, "", "#report");
    $(
      "screen"
    ).innerHTML = `<section class="overview welcome"><div><span class="kicker">Local review</span><h2>Assess a CBOM or open a report</h2><div class="hint">Choose Assess CBOM for a CycloneDX inventory. Drop completed OSCAL reports below.</div></div>${icon(
      "shield"
    )}</section><article class="panel welcome-panel">${picker()}</article>`;
    wirePicker();
    return;
  }
  const x = bundle[t];
  $("target").innerHTML = opts(
    Object.fromEntries(Object.keys(bundle).map((z) => [z, bundle[z].name])),
    t
  );
  $("pack").innerHTML = packOptions();
  $("asof").textContent =
    page === "compare"
      ? uploaded()
        ? "Two local files"
        : applied
        ? "Two saved CBOMs"
        : "Same profile · Two saved CBOMs"
      : (uploaded() ? "Modified " : x.example ? "Example · " : "Observed ") +
        date(x.at);

  if (location.protocol !== "file:")
    history.replaceState(
      null,
      "",
      uploaded()
        ? location.pathname + "#" + page
        : "?target=" +
            t +
            "&pack=" +
            encodeURIComponent(applied ? catalogKey(applied) : k) +
            "#" +
            page
    );
}
function uploaded(id = t) {
  return Boolean(bundle[id]?.packs.imported);
}
function peers() {
  const ids = Object.keys(bundle).filter((id) => Boolean(bundle[id].packs[k]));
  return reversed ? ids.reverse() : ids;
}
let filter = "",
  term = "";
function render() {
  if (page === "compare" && peers().length < 2) {
    page = "report";
    render();
    if (uploaded() && !current().native) pick(true);
    else assessPicker(undefined, undefined, true);
    return;
  }
  filter = "";
  term = "";
  top();
  if (page === "library") return showLibrary();
  if (!bundle[t]) return;
  if (applied) return framework();
  const d = data(),
    x = bundle[t],
    upload = uploaded(),
    a = d.items;
  if (page === "compare") return compare();
  if (page === "proof") return evidence();
  let groups = grouping(a),
    bad = a.filter((i) => i.state === "not-satisfied").length;
  const title = upload ? d.doc.metadata.title : x.name;
  const checks = palette.filter(
    (c) => count(a, c) > 0 || ["error", "warning", "pass"].includes(c)
  );
  const msg = current().native
    ? quantity(x.count, "cryptographic asset") +
      " · " +
      (x.tls
        ? x.tls + (x.tls === 1 ? " TLS entry" : " TLS entries")
        : "No TLS entries · TLS check skipped") +
      " · Evidence checks only"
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
    upload ? "Assessment results" : packs[k]
  )}</span><span class="flag">${
    bad ? "Needs review" : a.length ? "Review results" : "No checks"
  }</span></div><h2>${esc(title)}</h2><div class="hint">${esc(
    msg
  )}</div></div><div class="summary"><div class="row spread"><strong>${quantity(
    a.length,
    upload ? "finding" : "rule result"
  )}</strong><span>${groups.length} distinct ${
    groups.length === 1 ? "rule" : "rules"
  }</span></div>${bar(
    a
  )}<div class="row spread"><span>${bad} not satisfied</span><span>${count(
    a,
    "pass"
  )} satisfied</span></div></div></section>
 <div class="metrics" style="--n:${checks.length + 1}">${[
    ["", "All results"],
    ...checks.map((c) => [c, pretty[c]]),
  ]
    .map(
      ([c, n]) =>
        `<button class="metric" data-filter="${c}" aria-pressed="${!c}"><span>${
          c ? dot(c) : icon("grid")
        }${n}</span><strong>${c ? count(a, c) : a.length}</strong>${icon(
          "chev"
        )}</button>`
    )
    .join("")}</div>
 <article class="panel rules"><div class="panelhead row"><div><h2>Results by rule</h2><p id="ctx" class="sub"></p></div><label class="search">${icon(
   "search"
 )}<input type="search" id="search" aria-label="Search results" placeholder="Search rule or component"></label></div><div id="resultlist"></div>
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
  $("search").oninput = () => {
    term = $("search").value.toLowerCase().trim();
    drawRows();
  };
  drawRows();
}
const matched = () =>
  data().items.filter(
    (x) =>
      (!filter || x.category === filter) &&
      (!term ||
        [x.label, x.id, x.pr["component-id"], x.f.description, x.state]
          .join(" ")
          .toLowerCase()
          .includes(term))
  );
function drawRows() {
  const a = matched(),
    rows = grouping(a),
    max = Math.max(1, ...rows.map((g) => g.length));
  $("ctx").textContent = `${quantity(a.length, "result")} across ${
    rows.length
  } ${rows.length === 1 ? "rule" : "rules"} · Select a row for evidence`;
  document
    .querySelectorAll("[data-filter]")
    .forEach((i) =>
      i.setAttribute("aria-pressed", i.dataset.filter === filter)
    );
  $("resultlist").innerHTML = rows.length
    ? `<div class="rr hdr"><span>Rule</span><span>Result</span><span>Relative count</span><span>Records</span></div>` +
      rows
        .map(
          (g, i) =>
            `<button class="rr" data-row="${i}"><span><b>${esc(
              g[0].label
            )}</b><small class="mono">${esc(g[0].id)}</small></span>${
              new Set(g.map((x) => x.category)).size === 1
                ? titleCat(g[0])
                : "<span>Mixed</span>"
            }${bar(g, max)}<strong>${g.length}</strong>${icon("chev")}</button>`
        )
        .join("")
    : `<div class="empty">No matches. <button data-act="reset">Clear filters</button></div>`;
}
function rule(rows, who = t) {
  const x = rows[0];
  panel(
    x.id,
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
          }<small>${quantity(z.refs.length, "linked observation")} · ${esc(
            z.state
          )}</small><button class="link" data-source="${esc(
            z.f.uuid
          )}" data-who="${who}">${icon(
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
    ids = [...new Set([...b.items, ...l.items].map((x) => x.id))];
  const by = (d, id) => d.items.filter((z) => z.id === id);
  const summary = (p) => {
    let a = data(p).items;
    return `<button class="panel peer" data-target="${p}"><div class="row spread"><h2>${esc(
      bundle[p].name
    )}</h2>${icon("arrow")}</div><p>${
      uploaded(p)
        ? data(p).obs + " observations"
        : bundle[p].count + " components"
    } · ${date(bundle[p].at)}</p><strong>${a.length}</strong> rule results${bar(
      a
    )}<div class="row legend">${palette
      .filter((c) => count(a, c) || ["pass", "error", "warning"].includes(c))
      .map(
        (c) => `<span>${dot(c)}${count(a, c)} ${plural(c, count(a, c))}</span>`
      )
      .join("")}</div></button>`;
  };
  const ns = (d, id, who) => {
    const a = by(d, id);
    return a.length
      ? `<button class="comparecell" data-compare="${esc(
          id
        )}" data-who="${who}">${dot(a[0].category)}<b>${a.length}</b> ${
          new Set(a.map((x) => x.category)).size === 1
            ? plural(a[0].category, a.length)
            : "Mixed"
        } ${icon("chev")}</button>`
      : '<span class="detail">No record</span>';
  };
  $(
    "screen"
  ).innerHTML = `<div class="row spread comparetitle"><h2>Compare assessments</h2><span class="muted">${esc(
    packs[k] || (current().native ? "CBOM evidence checks" : "Local files")
  )}</span></div><section class="pair">${summary(left)}${summary(
    right
  )}</section><article class="panel rules"><div class="panelhead"><h2>Rule comparison</h2><p class="sub">Rows match rule IDs or control targets. Check scope and version before comparing. Missing records remain unassessed.</p></div>
 <div class="cr hdr"><span>Rule</span><span>${esc(
   bundle[left].name
 )}</span><span>${esc(bundle[right].name)}</span></div>${ids
    .sort((a, z) => by(b, z).length - by(b, a).length)
    .map(
      (id) =>
        `<div class="cr"><span><b>${esc(
          (by(b, id)[0] || by(l, id)[0]).label
        )}</b><small class="mono">${esc(id)}</small></span>${ns(
          b,
          id,
          left
        )}${ns(l, id, right)}</div>`
    )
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
     ? `<p>Native evidence checks v${checkVersion} · The CBOM is identified by its SHA-256 digest. Retain the original file separately.</p><p class="mono" style="overflow-wrap:anywhere">${x.hash}</p>`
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
 <article class="panel rules"><div class="panelhead"><h2>Document chain</h2><p class="sub">${
   current().native
     ? "Use Full OSCAL bundle to keep all five files together."
     : local
     ? "Local assessment document"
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
 <p class="sub">${a.fcount} OSCAL findings · ${
    a.items.length
  } individual findings · ${a.totals.length} summary findings · ${
    a.obs
  } observations · ${a.risks} risks</p>${a.totals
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
function picker(comparing = false) {
  const prefix = comparing ? "pair-" : "";
  const prompt =
    comparing && (!uploaded() || current().native)
      ? "Choose two Assessment Results files"
      : "Drop one or two Assessment Results files";
  return `<button id="${prefix}drop" class="drop">${icon(
    "upload"
  )}<b>${prompt}</b><span>Choose OSCAL 1.2.3 JSON · up to 20 MiB each</span></button><input type="file" id="${prefix}file" multiple accept=".json,application/json" hidden><p id="${prefix}error" role="alert"></p><p class="sub">Schema checks run in this tab. Files stay local. External references stay closed.</p>`;
}
function wirePicker(comparing = false) {
  const prefix = comparing ? "pair-" : "";
  const drop = $(prefix + "drop"),
    input = $(prefix + "file"),
    err = $(prefix + "error");
  async function read(files) {
    if (!files.length || drop.disabled) return;
    drop.disabled = true;
    try {
      if (files.length > 2) throw Error("Select at most two files.");
      const pair = comparing || files.length === 2;
      const filesToOpen = [];
      for (const f of Array.from(files)) {
        if (f.size > 20 * 1024 * 1024)
          throw Error("Choose a file under 20 MiB.");
        const raw = await f.text(),
          doc = JSON.parse(raw.replace(/^\uFEFF/, ""));
        if (
          doc?.["assessment-results"]?.metadata?.["oscal-version"] !== "1.2.3"
        )
          throw Error("Expected OSCAL 1.2.3 Assessment Results.");
        if (!validateOSCAL(doc)) {
          let e = validateOSCAL.errors[0];
          throw Error((e.instancePath || "Document") + " " + e.message);
        }
        const p = {
          docs: { "assessment-results.json": doc },
          rawname: "imported",
        };
        p.parsed = build(p);
        filesToOpen.push({
          name: p.parsed.doc.metadata.title + " · " + f.name,
          at: p.parsed.doc.metadata["last-modified"],
          raw: { imported: raw },
          packs: { imported: p },
        });
      }
      if (!drop.isConnected || (drop.closest("dialog") && !dialog.open)) return;
      if (filesToOpen.length === 1 && uploaded() && !current().native)
        filesToOpen.push(bundle[t]);
      if (comparing && filesToOpen.length !== 2)
        throw Error("Choose two OSCAL Assessment Results files to compare.");
      reversed = false;
      bundle.upload = filesToOpen[0];
      if (filesToOpen[1]) bundle.previous = filesToOpen[1];
      else delete bundle.previous;
      applied = undefined;
      t = "upload";
      k = "imported";
      page = pair ? "compare" : "report";
      dialog.close();
      const next = queuedSelection;
      queuedSelection = undefined;
      if (next) applyCatalog(next.c, next.selected);
      else render();
    } catch (e) {
      err.textContent =
        e instanceof SyntaxError ? "Invalid JSON document." : e.message;
    } finally {
      drop.disabled = false;
      input.value = "";
    }
  }
  drop.onclick = () => input.click();
  drop.ondragover = (e) => e.preventDefault();
  drop.ondrop = (e) => {
    e.preventDefault();
    read(e.dataTransfer.files);
  };
  input.onchange = (e) => read(e.target.files);
}
function pick(comparing = false) {
  queuedSelection = undefined;
  if (!comparing && !bundle[t] && page === "report") {
    $("file").click();
    return;
  }
  panel(
    comparing ? "Compare OSCAL results" : "Open OSCAL results",
    picker(comparing)
  );
  wirePicker(comparing);
}
function target(v) {
  t = v;
  if (uploaded()) k = "imported";
  else if (k === "imported") k = "pqc";
  if (page === "compare") page = "report";
  render();
}
$("target").onchange = (e) => target(e.target.value);
$("pack").onchange = (e) => {
  applied = availableCatalogs().find((c) => catalogKey(c) === e.target.value);
  if (!applied) k = e.target.value;
  if (page === "proof") page = "report";
  render();
};
function act(v) {
  if (v === "assess") assessPicker();
  if (v === "open") pick();
  if (v === "compare-oscal") pick(true);
  if (v === "close") dialog.close();
  if (v === "reset") render();
  if (v === "mode") {
    $("mode").textContent = document.documentElement.classList.toggle("dark")
      ? "Light mode"
      : "Dark mode";
  }
  if (v === "notices")
    panel(
      "About & licenses",
      `<h3>BreachSAFE Compliance Viewer ${esc($("appversion").textContent)}</h3>
      <p>Inventory checks and Assessment Results validation run offline. Saved reports stay unchanged.</p>
      <p>CycloneDX 1.7 · OSCAL 1.2.3 · NIST OSCAL Content 1.6.0</p>
      <p>BreachSAFE evidence checks ${checkVersion} · Prepared reports from sbom-tools 0.4.0</p>${dump(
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
    if (current().epack)
      choices.unshift([
        "epack",
        "Download evidence pack",
        "Unsigned .epack · PDF, CBOM, original reports and five linked OSCAL files",
      ]);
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
              (current().native ? "CBOM evidence checks" : "Local files")
          )}</p>`
        : `<p>${esc(bundle[t].name)} · ${esc(
            packs[k] ||
              (current().native ? "CBOM evidence checks" : "Imported file")
          )}</p>`) +
        choices
          .map(
            ([id, n, d]) =>
              `<button class="choice ${
                id === "epack" ? "downloadpack" : ""
              }" data-out="${id}"><div>${n}<span>${d}</span></div>${icon(
                "download"
              )}</button>`
          )
          .join("")
    );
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
    page = a.page;
    render();
    scrollTo(0, 0);
  }
  if (a.act) act(a.act);
  if (a.target) target(a.target);
  if (a.filter !== undefined) {
    filter = a.filter;
    drawRows();
  }
  if (a.row !== undefined) rule(grouping(matched())[+a.row]);
  if (a.compare)
    rule(
      data(a.who).items.filter((i) => i.id === a.compare),
      a.who
    );
  if (a.source) {
    const z = data(a.who).items.find((i) => i.f.uuid === a.source);
    panel(z.id, dump({ finding: z.f, observations: z.refs }));
  }
  if (a.doc !== undefined) {
    const name = data().docs[+a.doc].name;
    panel(
      name,
      `<button class="btn" data-download="${esc(name)}">${icon(
        "download"
      )} Download file</button>` + dump(current().docs[name])
    );
  }
  if (a.download)
    save(a.download, JSON.stringify(current().docs[a.download], null, 2));
  if (a.out) {
    const prefix = t + "-" + k;
    if (a.out === "zip" && current().native)
      save(
        "BreachSAFE-CBOM-OSCAL.zip",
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
    if (a.out === "epack" && current().epack)
      save(
        "BreachSAFE-" +
          bundle[t].name.replace(/[^a-z0-9.-]+/gi, "-") +
          "-" +
          k +
          ".epack",
        Uint8Array.from(atob(current().epack), (c) => c.charCodeAt(0)),
        "application/octet-stream"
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
          z.id,
          z.state,
          z.pr.severity,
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
dialog.addEventListener("close", () => {
  if (!dialog.open) queuedSelection = undefined;
});
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)
    dialog.close();
};
