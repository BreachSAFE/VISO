// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0

// An empty action keeps the framework workflow and its required fields.
function fileAction(sources, framework) {
  if (!sources.length) return;
  if (sources.length === 2) return "Compare files";
  if (sources[0].catalog) return "Open in Frameworks";
  if (!sources[0].cbom) return "Open assessment results";
  if (!framework) return "View inventory checks";
}
// Create a new draft without applying the chosen catalog to the current assessment.
function startFromCatalog(key) {
  navigate("new");
  render();
  const select = $("framework");
  select.value = key;
  select.dispatchEvent(new Event("change"));
  $("subject").focus({ preventScroll: true });
  scrollTo(0, 0);
}

// Keep the unsent form in this tab. Its handlers own the scope and staged files.
let pendingSetup;
function showAssessmentForm() {
  if (pendingSetup) {
    $("screen").replaceChildren(...pendingSetup);
    const select = $("framework");
    if (select.options.length !== availableCatalogs().length + 1) {
      const key = select.value;
      select.replaceChildren(select.options[0]);
      select.insertAdjacentHTML("beforeend", frameworkOptions());
      select.value = key;
    }
    return;
  }
  const reviewId = globalThis.crypto?.randomUUID?.();
  const defaultFramework = availableCatalogs().find(scfName);
  $("screen").innerHTML = `
    <div class="summary-head setup-heading"><h2>New assessment</h2></div>
    <form id="setup" class="panel">
      <section>
        <h3><span>1</span><label for="framework">Choose a framework</label>
          <small>Control catalog or resolved profile</small>
        </h3>
        <div>
          <select id="framework" required aria-describedby="frameworkhint">
            <option value="">Inventory checks only</option>${frameworkOptions(defaultFramework)}
          </select>
          <p id="frameworkhint" class="sub" role="status"></p>
        </div>
      </section>
      <section id="controlscope" hidden></section>
      <section>
        <h3><span id="subjectstep">2</span>Identify the target<small>Assessment subject</small></h3>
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
        <h3><span id="filestep">3</span>Source files<small>Optional · CycloneDX inventory</small></h3>
        <div>
          ${fileStatus("staged", "removefiles")}
          <div id="filepicker">${picker()}</div>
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
  pendingSetup = [...$("screen").children];
  const drop = $("drop"), staged = $("staged"), error = $("error"), skip = $("skipfiles");
  const start = form.querySelector('[type="submit"]');
  let selected = () => undefined;
  // Only this form owns the selection until the reviewer confirms the action.
  let sources = [], suggested = true;
  function describe() {
    const inventory = sources.length === 1 && sources[0].cbom ? sources[0] : undefined;
    const separate = sources.length > 0 && !inventory;
    const c = selected();
    const action = fileAction(sources, c);
    $("controlscope").hidden = separate || !c;
    $("subjectstep").textContent = separate || !c ? "2" : "3";
    $("filestep").textContent = separate || !c ? "3" : "4";
    start.formNoValidate = Boolean(action);
    start.querySelector("span").textContent = action || "Start assessment";
    framework.disabled = subject.disabled = $("assessmentname").disabled = separate;
    $("filehint").textContent = separate
      ? "Opens separately. Remove the selection to continue setting up this assessment."
      : action ? "Choose a framework above to use this inventory in a new assessment."
      : inventory?.sample ? "Replace or remove the sample. During review, you can attach multiple files to each control."
      : "Attach multiple files per control during review. OSCAL results and catalogs open separately.";
    const hint = $("frameworkhint");
    if (separate) {
      hint.textContent = "The selected files use their own scope.";
      return;
    }
    if (!c) {
      hint.textContent = "Add an inventory for field checks or select a framework to review controls.";
      return;
    }
    const rows = activeRows(c);
    const count = rows.filter(([id]) => {
      const rules = rulesFor(c, id);
      return rules && (!inventory || evidenceCheck(id, rules, inventory.evaluation));
    }).length;
    hint.textContent = "";
    $("scopeinfo").textContent = !rows.length ? "Select at least one control." :
      num(rows.length) + " selected" + (inventory
        ? " · " + num(count) + " with linked inventory evidence · " + num(rows.length - count) + " requiring other evidence"
        : " · " + num(count) + " with inventory checks available");
    $("showscope").disabled = !rows.length;
    $("selectionmode").setCustomValidity(rows.length ? "" : "Select at least one control.");
  }
  framework.onchange = () => {
    selected = chooseControls(availableCatalogs().find(c => catalogKey(c) === framework.value), describe);
    describe();
  };
  framework.onchange();
  subject.oninput = () => { suggested = false; };
  skip.onclick = $("removefiles").onclick = () => {
    if (suggested) subject.value = "";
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
    if (sources.length === 1 && source.cbom && (suggested || !subject.value.trim())) {
      subject.value = source.name;
      suggested = true;
    }
    staged.querySelector("strong").textContent = sources.map((s, i) => {
      const kind = s.cbom ? s.evaluation.kind + " · " + s.name
        : s.catalog ? "OSCAL catalog" : "OSCAL results";
      if (files) return files[i].name + " · " + kind;
      return ["Loaded", "Sample " + s.evaluation.kind, s.cbom.metadata.component.name, s.filename]
        .filter(Boolean).join(" · ");
    }).join(" / ");
    $("filepicker").hidden = Boolean(files);
    staged.hidden = false;
    describe();
    if (files) $("removefiles").focus({ preventScroll: true });
  }
  wirePicker({ onReady: stageFiles, submit: start, retry: skip });
  // Use the same bundled inventory and digest as Workbook. Never retain a local upload.
  if (reviewId && inventoryPolicy) {
    const sample = examples.starter || examples.services[0];
    try {
      stageFiles([{ ...sample, sample: true, name: "Sample · " + sample.cbom.metadata.component.name,
        evaluation: inventoryChecks(sample.cbom) }]);
    } catch (e) {
      error.textContent = "Sample unavailable. " + e.message;
    }
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    if (start.disabled) return;
    const name = subject.value.trim(), c = selected();
    if (start.formNoValidate) {
      pendingSetup = undefined;
      return openSources(sources);
    }
    if (!name || !c || !activeRows(c).length) return;
    const [inventory] = sources;
    if (!reviewId) {
      error.textContent = "Open the viewer as a local file, on localhost or over HTTPS to start an assessment.";
      return;
    }
    const assessmentName = $("assessmentname").value.trim() || undefined;
    const matches = Object.values(bundle).filter((x) => x.name === name && x.assessmentName === assessmentName);
    bundle[reviewId] = {
      ...inventory, inventoryName: inventory?.name,
      selection: c.scope ? c : undefined,
      name, reviewId, assessmentName, occurrence: matches.length + 1,
      at: new Date().toISOString(), packs: {},
    };
    pendingSetup = undefined;
    t = reviewId;
    applyCatalog(c);
    if (inventory) openReviewPage("summary");
    else $("reviewquery").focus({ preventScroll: true });
  };
}
