// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The same catalog membership drives setup and review. Never parse control IDs.
function scopedGroups(c, rows) {
  const active = new Set(rows.map(([id]) => id));
  return (c.groups || []).map(([id, title, members]) =>
    [id, title, members.filter(member => active.has(member))]
  ).filter(([, , members]) => members.length);
}
const groupLabel = ([id, title]) => id === title ? title : id.toUpperCase();
// A selection is private to the new review. Keep the library catalog intact.
function chooseControls(c, update) {
  const host = $("controlscope");
  const limitMiB = 1;
  host.hidden = !c;
  if (!c) return () => undefined;
  const rows = activeRows(c);
  const groups = scopedGroups(c, rows);
  host.innerHTML = `<h3><span>2</span><label for="selectionmode">Choose ${controlNoun(c)}</label><small>Assessment scope</small></h3>
    <div class="selection">
      <select id="selectionmode">
        <option value="all">All active ${controlNoun(c)} (${num(rows.length)})</option>
        ${groups.length ? '<option value="groups">Selected control groups</option>' : ""}
        <option value="custom">Custom selection</option>
        <option value="profile">Import OSCAL profile · explicit IDs only</option>
      </select>
      <input type="search" id="controlfilter" aria-label="Filter choices" hidden>
      <div id="scopeoptions" hidden></div>
      <div id="profileimport" hidden>
        ${fileBox({ prefix: "scope", label: "Choose or drop an OSCAL profile", hint: "One import · Explicit control IDs only" })}
        ${fileLimit(limitMiB)}
        ${fileStatus("profilestaged", "removeprofile")}
        <p id="profileerror" role="alert"></p>
      </div>
      <div class="row"><strong id="scopeinfo" role="status"></strong>
        <button class="link" type="button" id="showscope">Review selection</button>
      </div>
    </div>`;
  const mode = $("selectionmode"), filter = $("controlfilter"), options = $("scopeoptions");
  const profile = $("scopefile"), error = $("profileerror");
  const status = $("profilestaged");
  let revision = 0;
  const chosen = new Set();
  function draw() {
    const group = mode.value === "groups";
    const query = filter.value.toLowerCase().trim();
    filter.placeholder = group ? "Filter control groups" : "Search controls by ID or title";
    options.innerHTML = (group ? groups : rows)
      .filter(([id, title]) => (id + " " + title).toLowerCase().includes(query))
      .map(([id, title, ids]) => `<label><input type="checkbox" value="${esc(id)}" ${chosen.has(id) ? "checked" : ""}>
        <b class="mono">${id === title ? "" : esc(id.toUpperCase())}</b><span>${esc(title)}</span>${group ? `<small>${ids.length}</small>` : ""}</label>`)
      .join("") || "No matching choices.";
  }
  mode.onchange = () => {
    chosen.clear();
    ++revision;
    status.hidden = true;
    filter.value = error.textContent = "";
    $("profileimport").hidden = mode.value !== "profile";
    options.hidden = filter.hidden = !["groups", "custom"].includes(mode.value);
    if (!options.hidden) draw();
    update();
  };
  filter.oninput = draw;
  filter.onkeydown = e => { if (e.key === "Enter") e.preventDefault(); };
  options.onchange = ({ target }) => {
    if (target.checked) chosen.add(target.value);
    else chosen.delete(target.value);
    update();
  };
  $("removeprofile").onclick = () => {
    mode.onchange();
    $("scopedrop").focus();
  };
  bindFileDrop($("scopedrop"), profile, async (files) => {
    const ticket = ++revision;
    const current = () => ticket === revision && profile.isConnected && mode.value === "profile";
    status.hidden = true;
    chosen.clear();
    error.textContent = "";
    update();
    const [file] = files;
    try {
      if (files.length !== 1) throw Error("Choose one OSCAL profile.");
      if (file.size > limitMiB * 1024 * 1024) throw Error(`Choose a profile up to ${limitMiB} MiB.`);
      const { profile: p } = JSON.parse(await file.text());
      if (!current()) return;
      const imp = p?.imports?.[0], list = imp?.["include-controls"];
      if (p?.imports?.length !== 1 || p.modify || (p.merge && JSON.stringify(p.merge) !== '{"as-is":true}') ||
          !hasText(imp?.href) || Object.keys(imp).some(k => !["href","include-controls"].includes(k)) ||
          !Array.isArray(list) || !list.length || !list.every(x => Object.keys(x).length === 1 &&
            Array.isArray(x["with-ids"]) && x["with-ids"].length))
        throw Error("Use one untailored import with explicit control IDs.");
      const ids = list.flatMap(x => x["with-ids"]), active = new Set(rows.map(r => r[0]));
      if (ids.some(id => !active.has(id))) throw Error("Unknown or inactive control in this framework.");
      ids.forEach(id => chosen.add(id));
      status.querySelector("strong").textContent = file.name;
      status.hidden = false;
    } catch (e) {
      if (!current()) return;
      error.textContent = e instanceof SyntaxError ? "Invalid JSON." : e.message;
    }
    update();
  });
  function selected() {
    if (mode.value === "all") return c;
    const group = mode.value === "groups";
    const ids = group ? new Set(groups.filter(([id]) => chosen.has(id)).flatMap(g => g[2])) : chosen;
    const scope = group ? [...chosen].join(" + ").toUpperCase() :
      mode.value === "profile" ? "Profile IDs" : "Custom selection";
    return { ...c, scope, controls: rows.filter(([id]) => ids.has(id)) };
  }
  $("showscope").onclick = () => {
    const selectedRows = activeRows(selected());
    panel("Review selection", `<p>${num(selectedRows.length)} controls · ${esc(caption(c))}</p>` +
      selectedRows.map(([id, title]) => `<p><b class="mono">${esc(id.toUpperCase())}</b> · ${esc(title)}</p>`).join(""));
  };
  return selected;
}
