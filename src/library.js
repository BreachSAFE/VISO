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
function catalogSource(c) {
  panel("Catalog source", `<h3>${esc(c.title)}</h3>
      <p>${esc(collectionName(c))} · ${esc(catalogDetail(c))}</p>
      <p>Version ${esc(c.version)} · OSCAL ${esc(c.oscal)}</p>
      ${c.source ? "<p>NIST OSCAL Content 1.6.0</p>" + dump(c.source) : ""}
      ${c.notice ? "<p>" + esc(c.notice) + "</p>" : ""}
      ${c.sha256 ? "<p>SHA-256 of the indexed catalog file</p>" + dump(c.sha256) : ""}
      ${c.sourceUrl ? `<a class="link" target="_blank" rel="noopener noreferrer" href="${esc(c.sourceUrl)}">${scfName(c) ? "Secure Controls Framework" : "View original JSON on GitHub"} ↗</a>` : ""}`);
}

// Search terms stay in this tab. History only needs the catalog key.
let catalogList = {};
function showLibrary(c, view = c ? "controls" : catalogList.view || "catalogs") {
  const archived = view === "archive";
  const mappings = view === "mappings";
  const controls = c && activeRows(c);
  const current = !c && availableCatalogs();
  const tabs = c
    ? [["controls", "Controls", controls.length, "shield"], ["mappings", "Mapped references", c.refs.length, "swap"]]
    : [["catalogs", "Current", current.length, "book"], ["archive", "Historical", library.length - current.length, "calendar"]];
  const sections = tabs.filter(([key,,count]) => count || key === view);
  const labels = sections.map(([key, label, count, glyph]) => {
    const text = `${icon(glyph)}${label} <strong>${num(count)}</strong>`;
    return sections.length === 1 ? `<b class="row">${text}</b>` :
      `<button data-lib="${key}" aria-pressed="${key === view}">${text}</button>`;
  }).join("");
  const collection = c ? controls : archived ? library.filter(item => item.historical) : current;
  const choices = mappings ? collection.map(([id, title]) => [id, id.toUpperCase() + " · " + title]) :
    !c ? [...groupedCatalogs(collection)].map(([name, items]) => [name, name + " (" + num(items.length) + ")"]) : [];
  const search = mappings ? "Search mapped references" : c ? "Search control ID or name" : "Search catalog or version";
  const active = c && !c.historical && applied && bundle[t] && catalogKey(applied) === catalogKey(c);
  const scope = active ? new Set(activeRows(applied).map(([id]) => id)) : undefined;
  $("screen").innerHTML = `<section class="overview catalog-heading">
    <div class="row">${c ? `<button class="link" data-page="library">‹ Catalogs</button>` : ""}
      <h2>${c ? esc(caption(c)) : "Catalogs"}</h2>
      ${c?.historical ? '<span class="pill warning">Historical reference</span>' : ""}
      ${c ? '<button class="link" id="catalogsource">Source details</button>' : ""}
    </div>
    ${!c ? `<div class="row">
      <button class="btn" id="addpack">${icon("upload")}Import catalogs</button>
      <button class="btn" id="financial-download" title="Download the NCUA and FFIEC OSCAL documents and review sheets">${icon("download")}NCUA + FFIEC (.zip)</button>
    </div>`
      : c.historical ? "" : `<button class="btn primary" id="startfromcatalog" data-page="new">New assessment ${icon("arrow")}</button>`}
  </section>
  <article class="panel rules">
    <div class="panelhead row catalog-filters">
      ${sections.length === 1 ? labels : `<div class="reviewtabs" role="group" aria-label="${c ? "Catalog contents" : "Catalog status"}">${labels}</div>`}
      ${choices.length ? `<select class="libselect" id="${mappings ? "sourcecontrol" : "libgroup"}" aria-label="${mappings ? "Source control" : "Collection"}">
        <option value="">${mappings ? "All controls" : "All collections"}</option>${opts(Object.fromEntries(choices))}</select>` : ""}
      <label class="search">${icon("search")}<input type="search" id="libquery" aria-label="${search}" placeholder="${search}"></label>
    </div>
    <p id="libcount" role="status" class="${mappings ? "sub" : "sr-only"}"></p>
    <div id="librows"></div>${pageButtons()}
    ${mappings ? `<div class="row endnote">${icon("info")}Each mapped requirement needs its own scope and evidence review.</div>` : ""}
  </article>`;
  if (c) $("catalogsource").onclick = () => catalogSource(c);
  else {
    $("addpack").onclick = loadCatalogs;
    $("financial-download").onclick = () =>
      save("VISO-financial-OSCAL.zip", Uint8Array.fromBase64(payload.financialZip), "application/zip");
  }
  for (const button of document.querySelectorAll("[data-lib]")) {
    button.onclick = () => {
      const tab = button.dataset.lib;
      if (tab === view) return;
      if (!c) catalogList = { view: tab };
      showLibrary(c, tab);
      document.querySelector('[data-lib][aria-pressed=true]').focus({preventScroll:true});
    };
  }
  const list = $("librows"), query = $("libquery"), filter = $("libgroup") || $("sourcecontrol");
  if (!c) {
    query.value = catalogList.query || "";
    if (filter) filter.value = catalogList.filter || "";
  }
  const pages = paginate(list, draw, c ? 0 : catalogList.offset);
  if (filter) filter.onchange = pages.reset;
  query.oninput = pages.reset;
  function draw() {
    const term = query.value.toLowerCase().trim(), group = filter?.value;
    const match = s => s.toLowerCase().includes(term);
    const rows = [];
    function add(type, name, detail, extra, open) {
      const index = rows.length;
      rows.push({open, html: () => `<button class="fileline librow" data-${type} value="${index}">
        <span><b>${esc(name)}</b><small>${esc(detail)}</small></span>
        <span>${esc(extra)}</span>${icon("chev")}</button>`});
    }
    if (mappings) {
      let entries = 0;
      for (const ref of c.refs) {
        const all = match(ref.title + " " + ref.id);
        const hits = ref.rows.filter(([id, v]) => (!group || id === group) && (all || match(id + " " + v)));
        if (!hits.length) continue;
        entries += hits.length;
        const text = hits.slice(0, 3).map(([id, v]) => (group ? "" : id.toUpperCase() + " → ") + v)
          .join(" · ") + (hits.length > 3 ? " …" : "");
        add("ref", ref.title, text, num(hits.length) + " mapped", () => showMappings(c, ref, hits));
      }
      $("libcount").textContent = num(entries) + " mappings across " + num(rows.length) + " documents · Unassessed";
    } else if (c) {
      for (const [id, title] of controls) {
        if (!match(id + " " + title)) continue;
        const label = scope && !scope.has(id) ? "Outside assessment scope" : "";
        add("control", title, id.toUpperCase(), label, () => inspectControl(c, id, title, scope?.has(id)));
      }
    } else {
      for (const item of collection) {
        const name = collectionName(item);
        if ((group && group !== name) || !match([name, caption(item), item.title, item.version].join(" "))) continue;
        const detail = [name, !item.collection && "v" + item.version, item.notice || catalogDetail(item)].filter(Boolean).join(" · ");
        const count = activeRows(item).length;
        add("catalog", caption(item), detail, quantity(count, "control"), () => {
          render({ browse: item });
          $("libquery").focus({ preventScroll: true });
          scrollTo(0, 0);
        });
      }
    }
    if (!mappings) $("libcount").textContent = quantity(rows.length, c ? "control" : "catalog");
    const shown = pages.slice(rows);
    if (!c) catalogList = { view, query: query.value, filter: group, offset: pages.offset };
    list.innerHTML = shown.length ? shown.map(row => row.html()).join("") : '<div class="empty">No matches in this selection.</div>';
    list.onclick = e => {
      const button = e.target.closest(".librow");
      if (button) rows[button.value].open();
    };
  }
  draw();
}

function inspectControl(c, id, title, inScope) {
  const { heading, body } = sourcePanel(reviewContext(c, id), title);
  panel(id.toUpperCase(), `<span class="drawerbadge">${esc(caption(c))}</span><h2>${heading}</h2>
    ${body || "<p>This index contains the control ID and title only.</p>"}
    ${inScope ? `<button class="btn primary" id="reviewcurrent">Review in ${esc(assessmentLabel(bundle[t]))} ${icon("arrow")}</button>` : ""}`);
  if (inScope) $("reviewcurrent").onclick = () => {
    page = "report";
    render();
    reviewControl(applied, [id, title], t);
  };
}

function showMappings(c, ref, rows) {
  panel(ref.title, `<p>${esc(caption(c))} · ${quantity(rows.length, "mapping")}</p>
    <p>Reference only · Unassessed</p><button id="mapexport" class="btn">${icon("download")}Export mappings</button>` + dump(rows));
  $("mapexport").onclick = () => save("control-mappings.json", JSON.stringify({
    catalog: c.uuid, version: c.version, document: ref.id, mappings: rows.map(([control, reference]) => ({ control, reference })),
  }, null, 2));
}
function loadCatalogs() {
  panel(
    "Import OSCAL catalogs",
    `<p>Choose OSCAL JSON catalogs or resolved profiles. Imported catalogs stay in this tab.</p><button class="drop" id="addfiles">${icon(
      "upload"
    )}<b>Choose or drop catalogs</b><span>Up to 100 MiB each · Index only</span></button><input type="file" id="catalogfiles" multiple accept=".json,application/json" hidden><p id="catalogstatus" role="status"></p><button class="btn primary" data-act="close">Done</button>`
  );
  const drop = $("addfiles"),
    input = $("catalogfiles"),
    status = $("catalogstatus");
  async function read(files) {
    drop.disabled = true;
    const notes = [], added = [];
    for (const f of files) {
      try {
        if (f.size > 100 * 1024 * 1024) throw Error("File exceeds 100 MiB.");
        const c = await localCatalog(await f.arrayBuffer());
        if (!dialog.open || !drop.isConnected) return;
        if (library.includes(c))
          throw Error("Already indexed.");
        library.unshift(c);
        added.push(c);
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
    if (!added.length || page !== "library") return;
    if (added.length > 1) catalogList = {};
    render({ browse: added.length === 1 ? added[0] : undefined });
  }
  bindFileDrop(drop, input, read);
}
