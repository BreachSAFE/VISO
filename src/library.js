let selectedCatalog =
  library.find((x) => x.refs.length) ||
  library.find((x) => x.short === "NIST SP 800-53 Rev. 5") ||
  library[0];
let view = "catalogs";
// The bundled development catalog and the optional crypto preview have different scopes.
const scfCopies = new Map([
  ["3dff4331-a5b4-4fad-b830-bbcec18ff84d@2026.4", "SCF 2026.4"],
  [
    "bc69f498-c2c8-4f79-90ba-5487e4f8e744@2026.4-dev.1",
    "SCF 2026.4 · Crypto preview",
  ],
]);
const scfName = (c) => scfCopies.get(c.uuid + "@" + c.version);
const caption = (c) => c.short || scfName(c) || c.title;
const collectionName = (c) =>
  c.collection || (c.source ? "NIST" : "Local catalogs");
function groupedCatalogs(catalogs) {
  const groups = new Map();
  for (const c of catalogs) {
    const name = collectionName(c);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(c);
  }
  return groups;
}
const hasInventoryChecks = c => activeRows(c).some(([id]) => rulesFor(c, id));
const inventoryCoverage = linked => linked ? "Inventory checks available" : "Manual review";
function catalogDetail(c) {
  if (c.historical) return "Historical reference";
  if (c.refs.length) return num(c.refs.length) + " mapped references";
  return inventoryCoverage(hasInventoryChecks(c));
}
function pageButtons() {
  return `<div class="row" id="pagebuttons" role="group" aria-label="Pagination" hidden>
    <button class="btn" id="prevpage" aria-label="Previous page">${icon("chev")}</button>
    <span id="pagerange" role="status"></span>
    <button class="btn" id="nextpage" aria-label="Next page">${icon("chev")}</button>
  </div>`;
}
function paginate(list, draw, offset = 0) {
  const size = 25;
  const prev = $("prevpage"), next = $("nextpage");
  function move(delta) {
    offset += delta;
    draw();
    list.scrollIntoView({ block: "start", behavior: "instant" });
    list.querySelector("button")?.focus({ preventScroll: true });
  }
  prev.onclick = () => move(-size);
  next.onclick = () => move(size);
  return {
    get offset() { return offset; },
    reset() { offset = 0; draw(); },
    slice(rows) {
      // Saving a decision can remove the last match on a filtered page.
      const count = rows.length;
      offset = Math.min(offset, Math.max(0, Math.ceil(count / size) - 1) * size);
      const end = Math.min(offset + size, count);
      $("pagebuttons").hidden = count <= size;
      prev.disabled = offset === 0;
      next.disabled = end === count;
      $("pagerange").textContent = count ? `${num(offset + 1)}–${num(end)} of ${num(count)}` : "";
      list.scrollTop = 0;
      return rows.slice(offset, end);
    },
  };
}
function showLibrary() {
  const active = library.filter((x) => !x.historical);
  const archived = library.filter((x) => x.historical);
  const refs = selectedCatalog.refs;
  const total = refs.reduce((sum, r) => sum + r.rows.length, 0);
  const cards = [
    ["catalogs", "Catalogs & baselines", active.length, "", "book"],
    ["archive", "Historical", archived.length, "warning", "calendar"],
    ["controls", "Active controls", activeRows(selectedCatalog).length, "pass", "shield"],
    ["mappings", "Mapped references", refs.length, "info", "swap"],
  ];
  const detail = selectedCatalog.historical || !refs.length ? catalogDetail(selectedCatalog) : "";
  $("screen").innerHTML = `<section class="overview catalog-heading">
    <div class="row"><h2>${esc(caption(selectedCatalog))}</h2>
      ${detail ? `<span>${esc(detail)}</span>` : ""}
      <button class="link" id="catalogsource">Source details</button>
    </div><div class="row libraryactions">${
    !selectedCatalog.historical && view !== "archive"
      ? '<button class="btn addpack" data-apply="">Apply catalog</button>'
      : ""
  }<button class="btn addpack" id="addpack">${icon(
    "upload"
  )} Import catalogs</button></div></section>
 ${metricTiles("lib", cards, view)}
 <article class="panel rules"><div class="panelhead row"><div><h2>${esc(
   {
     mappings: "Control crosswalk",
     catalogs: "Available catalogs",
     archive: "Superseded catalogs",
     controls: "Control index",
   }[view]
 )}</h2><p id="libcount" class="sub"></p></div><label class="search">${icon(
    "search"
  )}<input type="search" id="libquery" aria-label="Search library" placeholder="${
    view === "mappings"
      ? "Search mapped references"
      : view === "controls"
      ? "Search control ID or name"
      : "Search catalog or version"
  }"></label></div>
 <div id="libselector"></div><div id="librows"></div>${pageButtons()}<div class="row endnote">${icon(
   "info"
 )}<span>Mappings identify related requirements. Each needs its own scope and evidence review.</span></div></article>`;
  $("addpack").onclick = loadCatalogs;
  $("catalogsource").onclick = () => {
    const c = selectedCatalog;
    panel("Catalog source", `<h3>${esc(c.title)}</h3>
      <p>${esc(collectionName(c))} · ${esc(catalogDetail(c))}</p>
      <p>Version ${esc(c.version)} · OSCAL ${esc(c.oscal)}</p>
      ${c.source ? "<p>NIST OSCAL Content 1.6.0</p>" + dump(c.source) : ""}
      ${c.collection === "AWS" ? "<p>Validation reported 452 missing method properties. Manual review only.</p>" : ""}
      ${c.collection === "ComplianceAsCode" ? "<p>Test data for ComplyTime. Manual review only.</p>" : ""}
      ${c.sha256 ? "<p>SHA-256 of the indexed catalog file</p>" + dump(c.sha256) : ""}
      ${c.sourceUrl ? `<a class="link" target="_blank" rel="noopener noreferrer" href="${esc(c.sourceUrl)}">${scfName(c) ? "Secure Controls Framework" : "View original JSON on GitHub"} ↗</a>` : ""}`);
  };
  const pages = paginate($("librows"), draw);
  const collection = view === "archive" ? archived : active;
  if (view === "catalogs" || view === "archive") {
    const groups = groupedCatalogs(collection);
    $("libselector").innerHTML = `<label class="libselect">Collection<select id="libgroup">
      <option value="">All collections</option>${[...groups].map(([label, list]) =>
        `<option value="${esc(label)}">${esc(label)} (${list.length})</option>`
      ).join("")}</select></label>`;
    $("libgroup").onchange = pages.reset;
  }
  if (view === "mappings" && total) {
    const initial =
      selectedCatalog.controls.find(([id]) => id === "cry-04")?.[0] || "";
    $(
      "libselector"
    ).innerHTML = `<label class="libselect">Source control<select id="sourcecontrol"><option value="">All controls</option>${selectedCatalog.controls
      .map(
        ([id, title]) =>
          `<option value="${esc(id)}" ${initial === id ? "selected" : ""}>${esc(
            id.toUpperCase()
          )} · ${esc(title)}</option>`
      )
      .join("")}</select></label>`;
    $("sourcecontrol").onchange = pages.reset;
  }
  function draw() {
    const term = $("libquery").value.toLowerCase().trim(),
      match = (s) => s.toLowerCase().includes(term);
    const row = (name, detail, extra, attr = "") =>
      `<${
        attr ? "button" : "div"
      } class="fileline librow" ${attr}><span><b>${esc(name)}</b><small>${esc(
        detail
      )}</small></span><span>${esc(extra)}</span>${attr ? icon("chev") : ""}</${
        attr ? "button" : "div"
      }>`;
    let rows = [];
    if (view === "mappings") {
      const source = $("sourcecontrol")?.value || "";
      let entries = 0;
      for (const r of refs) {
        const all = match(r.title + " " + r.id);
        const hits = r.rows.filter(
          ([id, v]) =>
            (!source || id === source) && (all || match(id + " " + v))
        );
        if (hits.length) {
          entries += hits.length;
          const text =
            hits
              .slice(0, 3)
              .map(([id, v]) => (source ? "" : id.toUpperCase() + " → ") + v)
              .join(" · ") + (hits.length > 3 ? " …" : "");
          rows.push(() =>
            row(
              r.title,
              text,
              num(hits.length) + " mapped",
              `data-ref="${refs.indexOf(r)}"`
            )
          );
        }
      }
      $("libcount").textContent =
        num(entries) +
        " mappings across " +
        num(rows.length) +
        " documents · Unassessed";
    } else if (view === "controls") {
      const active = activeRows(selectedCatalog);
      const scope = scopedCatalog(selectedCatalog);
      const allowed = scope === selectedCatalog ? null : new Set(activeRows(scope).map(([id]) => id));
      const action = active.some(([id]) => rulesFor(selectedCatalog, id))
        ? "Assess CBOM"
        : "Open report";
      rows = active.filter(item => match(item.join(" "))).map(item => () => {
        const outside = allowed && !allowed.has(item[0]);
        const label = selectedCatalog.historical ? "Historical" : outside ? "Outside assessment scope"
          : bundle[t] ? "Review" : action;
        const attr = selectedCatalog.historical || outside ? "" : `data-apply="${selectedCatalog.controls.indexOf(item)}"`;
        return row(item[1], item[0].toUpperCase(), label, attr);
      });
      $("libcount").textContent =
        num(rows.length) + " active controls · " + caption(selectedCatalog);
    } else {
      const group = $("libgroup").value;
      rows = collection
        .filter((c) => !group || group === collectionName(c))
        .filter((c) => match([collectionName(c), caption(c), c.title, c.version].join(" ")))
        .map(
          (c) => () =>
            row(
              caption(c),
              `${collectionName(c)} · ${catalogDetail(c)}${c.collection ? "" : " · " + c.version}`,
              num(activeRows(c).length) + " active",
              `data-catalog="${library.indexOf(c)}"`
            )
        );
      $("libcount").textContent =
        num(rows.length) +
        " catalogs and resolved profiles · Select to inspect";
    }
    const shown = pages.slice(rows);
    $("librows").innerHTML = shown.length
      ? shown.map(fn => fn()).join("")
      : `<div class="empty">${
          view === "mappings" && !total
            ? "This catalog has no indexed crosswalk. Load a catalog with SCF mapping properties."
            : "No matches in this selection."
        }</div>`;
  }
  $("libquery").oninput = pages.reset;
  draw();
}
function loadCatalogs() {
  panel(
    "Import OSCAL catalogs",
    `<p>Index control IDs, titles and SCF references in this tab. Use catalog JSON or the catalog produced by resolving a profile. Unresolved imports stay closed.</p><button class="drop" id="addfiles">${icon(
      "upload"
    )}<b>Choose or drop catalogs</b><span>Up to 100 MB each · Index only</span></button><input type="file" id="catalogfiles" multiple accept=".json,application/json" hidden><p id="catalogstatus" role="status"></p><button class="btn primary" data-act="close">Done</button>`
  );
  const drop = $("addfiles"),
    input = $("catalogfiles"),
    status = $("catalogstatus");
  async function read(files) {
    drop.disabled = true;
    const notes = [];
    for (const f of files) {
      try {
        if (f.size > 100 * 1024 * 1024) throw Error("File exceeds 100 MB.");
        const c = await localCatalog(await f.arrayBuffer());
        if (!dialog.open || !drop.isConnected) return;
        if (library.some((x) => x.uuid === c.uuid && x.version === c.version))
          throw Error("Already indexed.");
        library.unshift(c);
        selectedCatalog = c;
        view = c.refs.length ? "mappings" : "controls";
        notes.push(`${f.name} · ${num(c.controls.length)} controls loaded`);
      } catch (e) {
        notes.push(
          f.name +
            " · " +
            (e instanceof SyntaxError ? "Invalid JSON" : e.message)
        );
      }
    }
    status.textContent = notes.join("\n");
    drop.disabled = false;
    if (page === "library") showLibrary();
  }
  bindFileDrop(drop, input, read);
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-lib],[data-catalog],[data-ref]");
  if (!el) return;
  const { lib, catalog, ref } = el.dataset;
  if (lib) view = lib;
  if (catalog !== undefined) {
    selectedCatalog = library[+catalog];
    view = selectedCatalog.refs.length ? "mappings" : "controls";
  }
  if (ref !== undefined) {
    const doc = selectedCatalog.refs[+ref],
      id = $("sourcecontrol")?.value;
    const term = $("libquery").value.toLowerCase().trim();
    const rows = doc.rows.filter(
      ([key, v]) =>
        (!id || key === id) &&
        (doc.title + " " + doc.id + " " + key + " " + v)
          .toLowerCase()
          .includes(term)
    );
    panel(
      doc.title,
      `<p>${esc(selectedCatalog.title)} · ${num(
        rows.length
      )} mappings</p><p>Reference only · Unassessed</p><button id="mapexport" class="btn">${icon(
        "download"
      )} Export mappings</button>` +
        dump(rows.map(([control, reference]) => ({ control, reference })))
    );
    $("mapexport").onclick = () =>
      save(
        "control-mappings.json",
        JSON.stringify(
          {
            catalog: selectedCatalog.uuid,
            version: selectedCatalog.version,
            document: doc.id,
            mappings: rows.map(([control, reference]) => ({
              control,
              reference,
            })),
          },
          null,
          2
        )
      );
    return;
  }
  showLibrary();
});
