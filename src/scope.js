// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// The same catalog membership drives setup and review. Never parse control IDs.
function scopedGroups(c, rows) {
  const active = new Set(rows.map(([id]) => id));
  return (c.groups || []).map(([id, title, members]) =>
    [id, title, members.filter(member => active.has(member))]
  ).filter(([, , members]) => members.length);
}
const groupLabel = ([id, title]) => id === title ? title : id.toUpperCase();
// A selection is private to the new review. Keep the library catalog intact.
const profileScope = "Profile IDs";
const profileHrefLimit = 4096;
function chooseControls(c, update) {
  const host = $("controlscope");
  const limitMiB = 1;
  host.hidden = !c;
  if (!c) return () => undefined;
  const rows = activeRows(c);
  const groups = scopedGroups(c, rows);
  host.innerHTML = `<h3><span>2</span><label for="selectionmode">Choose controls</label><small>Controls in scope</small></h3>
    <div class="selection">
      <button type="button" id="selectionmode" data-glyph="review" aria-describedby="scopeinfo"></button>
      <input type="search" id="controlfilter" aria-label="Filter choices" hidden>
      <div id="scopeoptions" hidden></div>
      <div id="profileimport" hidden>
        ${fileBox({ prefix: "scope", label: "Choose or drop an OSCAL profile", hint: "One import · Explicit control IDs only" })}
        ${fileLimit(limitMiB)}
        ${fileStatus("profilestaged", "removeprofile")}
        <div id="profileorigin" hidden>
          <p class="sub">Source unverified · <bdi id="profilesource"></bdi><br>VISO matches IDs locally. The referenced catalog is not fetched.</p>
          <label><input id="profileconfirm" type="checkbox">Apply these IDs to ${esc(caption(c))}</label>
        </div>
        <p id="profileerror" role="alert"></p>
      </div>
      <div class="row"><strong id="scopeinfo" role="status"></strong>
        <button class="link" type="button" id="showscope">Review selection</button>
      </div>
    </div>`;
  const mode = $("selectionmode"), filter = $("controlfilter"), options = $("scopeoptions");
  const profile = $("scopefile"), error = $("profileerror");
  const status = $("profilestaged"), confirm = $("profileconfirm");
  let profileSource;
  function resetSelection() {
    ++revision;
    chosen.clear();
    profileSource = undefined;
    status.hidden = $("profileorigin").hidden = true;
    confirm.checked = confirm.required = false;
    error.textContent = "";
  }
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
  const modes = [
    ["all", `All active controls (${num(rows.length)})`],
    ...(groups.length ? [["groups", "Selected control groups"]] : []),
    ["custom", "Custom selection"], ["profile", "Import OSCAL profile · explicit IDs only"],
  ];
  function showMode(key) {
    selector("selectionmode", "Choose controls", modes.find(([id]) => id === key)[1], key,
      () => choicePanel("Choose controls", "", modes.map(([id, label]) =>
        choiceRow(id, label, "", id === key)).join(""), changeMode));
  }
  showMode("all");
  function changeMode(key) {
    showMode(key);
    resetSelection();
    filter.value = "";
    $("profileimport").hidden = mode.value !== "profile";
    options.hidden = filter.hidden = !["groups", "custom"].includes(mode.value);
    if (!options.hidden) draw();
    update();
  }
  filter.oninput = draw;
  filter.onkeydown = e => { if (e.key === "Enter") e.preventDefault(); };
  options.onchange = ({ target }) => {
    if (target.checked) chosen.add(target.value);
    else chosen.delete(target.value);
    update();
  };
  $("removeprofile").onclick = () => {
    changeMode("profile");
    $("scopedrop").focus();
  };
  bindFileDrop($("scopedrop"), profile, async (files) => {
    resetSelection();
    const ticket = revision;
    const current = () => ticket === revision && profile.isConnected && mode.value === "profile";
    update();
    const [file] = files;
    try {
      if (files.length !== 1) throw Error("Choose one OSCAL profile.");
      if (file.size > limitMiB * 1024 * 1024) throw Error(`Choose a profile up to ${limitMiB} MiB.`);
      const bytes = await file.arrayBuffer();
      const { profile: p } = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      const sha256 = await fileDigest(bytes);
      if (!current()) return;
      const imp = p?.imports?.[0], list = imp?.["include-controls"];
      if (!Array.isArray(p?.imports) || p.imports.length !== 1 || p.modify || (p.merge && JSON.stringify(p.merge) !== '{"as-is":true}') ||
          !hasText(imp?.href) || imp.href.length > profileHrefLimit || Object.keys(imp).some(k => !["href","include-controls"].includes(k)) ||
          !Array.isArray(list) || !list.length || !list.every(x => Object.keys(x).length === 1 &&
            Array.isArray(x["with-ids"]) && x["with-ids"].length))
        throw Error("Use one untailored import with explicit control IDs.");
      const ids = list.flatMap(x => x["with-ids"]), active = new Set(rows.map(r => r[0]));
      if (ids.some(id => !active.has(id))) throw Error("Unknown or inactive control in this framework.");
      ids.forEach(id => chosen.add(id));
      status.querySelector("strong").textContent = file.name;
      profileSource = { href: imp.href, sha256 };
      $("profilesource").textContent = imp.href;
      status.hidden = $("profileorigin").hidden = false;
      confirm.required = true;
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
      mode.value === "profile" ? profileScope : "Custom selection";
    return { ...c, scope, profileSource, controls: rows.filter(([id]) => ids.has(id)) };
  }
  $("showscope").onclick = () => {
    const selectedRows = activeRows(selected());
    panel("Review selection", `<p>${num(selectedRows.length)} controls · ${esc(caption(c))}</p>` +
      selectedRows.map(([id, title]) => `<p><b class="mono">${esc(id.toUpperCase())}</b> · ${esc(title)}</p>`).join(""));
  };
  return selected;
}
