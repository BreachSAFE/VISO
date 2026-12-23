// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0

// An empty action keeps the framework workflow and its required fields.
function fileAction(sources, framework) {
  if (!sources.length) return;
  if (sources.length === 2) return "Compare files";
  if (sources[0].catalog) return "Open in Library";
  if (!sources[0].cbom) return "Open assessment results";
  if (!framework) return "View inventory checks";
}
function showAssessmentForm() {
  $("screen").innerHTML = `
    <section class="overview setup-heading">
      <div><div class="kicker">Assess</div><h2>New assessment</h2></div>
      ${bundle[t] ? '<button class="btn" data-page="report">Return to assessment</button>' : icon("shield")}
    </section>
    <form id="setup" class="panel">
      <section>
        <h3><span>1</span><label for="framework">Choose a framework</label>
          <small>OSCAL catalog or resolved profile</small>
        </h3>
        <div>
          <select id="framework" required aria-describedby="frameworkhint">
            <option value="">Choose a framework or baseline</option>${frameworkOptions()}
          </select>
          <p id="frameworkhint" class="sub" role="status"></p>
        </div>
      </section>
      <section>
        <h3><span>2</span>Identify the target<small>Assessment subject</small></h3>
        <div class="scope-fields">
          <label>System, service or organization
            <input id="subject" maxlength="240" required pattern=".*\\S.*" placeholder="Payments service">
          </label>
          <label>Assessment name (optional)
            <input id="assessmentname" maxlength="120" placeholder="Quarterly review">
          </label>
        </div>
      </section>
      <section>
        <h3><span>3</span>Add evidence<small>Optional · Inventory file</small></h3>
        <div>
          <div id="filepicker">${picker()}</div>
          <div class="row" id="staged" hidden>
            ${icon("check")}<strong role="status"></strong>
            <button type="button" id="removefiles" class="link">Remove</button>
          </div>
          <p class="sub" id="filehint" role="status"></p>
          <button type="button" id="skipfiles" class="link" hidden>Continue without files</button>
        </div>
      </section>
      <div class="row endnote">${icon("info")}
        <span>Reviews stay in this tab. Export before closing or reloading.</span>
        <button type="submit" class="btn primary"><span></span>${icon("arrow")}</button>
      </div>
    </form>`;

  const form = $("setup"), subject = $("subject"), framework = $("framework");
  const drop = $("drop"), staged = $("staged"), error = $("error"), skip = $("skipfiles");
  const start = form.querySelector('[type="submit"]');
  const selected = () => availableCatalogs().find((c) => catalogKey(c) === framework.value);
  // Only this form owns the selection until the reviewer confirms the action.
  let sources = [], suggested = false;
  function describe() {
    const inventory = sources.length === 1 && sources[0].cbom ? sources[0] : undefined;
    const separate = sources.length > 0 && !inventory;
    const c = selected();
    const action = fileAction(sources, c);
    start.formNoValidate = Boolean(action);
    start.querySelector("span").textContent = action || "Start assessment";
    framework.disabled = subject.disabled = $("assessmentname").disabled = separate;
    $("filehint").textContent = separate
      ? "Opens separately. Remove the selection to continue setting up this assessment."
      : action ? "Choose a framework above to use this inventory in a new assessment."
      : "Add an inventory now or attach files to individual controls during review. OSCAL results and catalogs open separately.";
    const hint = $("frameworkhint");
    if (separate) {
      hint.textContent = "The selected files use their own scope.";
      return;
    }
    if (!c) {
      hint.textContent = "All active controls in the selected framework or baseline are in scope.";
      return;
    }
    const rows = activeRows(c);
    const count = rows.filter(([id]) => inventory
      ? checkForEvaluation(c, id, inventory.evaluation)
      : ruleFor(c, id)).length;
    const coverage = count
      ? quantity(count, "inventory check") + (inventory ? " linked" : " available")
      : inventory ? "No checks linked to this inventory" : "Manual review only";
    hint.textContent = "In scope · " + num(rows.length) + (c.short === "NIST CSF 2.0" ? " outcomes" : " active controls") + " · " + coverage;
  }
  framework.onchange = describe;
  describe();
  subject.oninput = () => { suggested = false; };
  skip.onclick = $("removefiles").onclick = () => {
    if (suggested) subject.value = "";
    suggested = false;
    sources = [];
    start.disabled = false;
    staged.hidden = skip.hidden = true;
    error.textContent = staged.querySelector("strong").textContent = "";
    $("filepicker").hidden = false;
    describe();
    drop.focus();
  };
  function stageFiles(ready, files) {
    sources = ready;
    const [source] = sources;
    if (sources.length === 1 && source.cbom && !subject.value.trim()) {
      subject.value = source.name;
      suggested = true;
    }
    staged.querySelector("strong").textContent = sources.map((s, i) => {
      const kind = s.cbom ? s.evaluation.kind + " · " + s.name
        : s.catalog ? "OSCAL catalog" : "OSCAL results";
      return files[i].name + " · " + kind;
    }).join(" / ");
    $("filepicker").hidden = true;
    staged.hidden = false;
    describe();
    $("removefiles").focus({ preventScroll: true });
  }
  wirePicker({ onReady: stageFiles, submit: start, retry: skip });
  form.onsubmit = (event) => {
    event.preventDefault();
    if (start.disabled) return;
    const name = subject.value.trim(), c = selected();
    if (start.formNoValidate) return openSources(sources);
    if (!name || !c) return;
    const [inventory] = sources;
    if (!globalThis.crypto?.randomUUID) {
      error.textContent = "Open the viewer as a local file, on localhost or over HTTPS to start an assessment.";
      return;
    }
    const reviewId = crypto.randomUUID();
    const assessmentName = $("assessmentname").value.trim() || undefined;
    const matches = Object.values(bundle).filter((x) => x.name === name && x.assessmentName === assessmentName);
    bundle[reviewId] = {
      ...inventory, inventoryName: inventory?.name,
      name, reviewId, assessmentName, occurrence: matches.length + 1,
      at: new Date().toISOString(), packs: {},
    };
    t = reviewId;
    applyCatalog(c);
    $("reviewquery").focus({ preventScroll: true });
  };
}
