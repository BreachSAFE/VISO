// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0

function showAssessmentForm() {
  $("screen").innerHTML = `
    <section class="overview setup-heading">
      <div><div class="kicker">Assess</div><h2>New assessment</h2></div>
      ${bundle[t] ? '<button class="btn" data-page="report">Return to assessment</button>' : icon("shield")}
    </section>
    <form id="setup" class="panel">
      <section>
        <h3><span>1</span><label for="framework">Select a framework</label></h3>
        <div>
          <select id="framework" required aria-describedby="frameworkhint">
            <option value="">Choose a framework or baseline</option>${frameworkOptions()}
          </select>
          <p id="frameworkhint" class="sub" role="status"></p>
        </div>
      </section>
      <section>
        <h3><span>2</span>Define scope</h3>
        <div class="scope-fields">
          <label>Assessment subject
            <input id="subject" maxlength="240" required pattern=".*\\S.*" placeholder="System, service or organization">
          </label>
          <label>Assessment name (optional)
            <input id="assessmentname" maxlength="120" placeholder="Quarterly review">
          </label>
        </div>
      </section>
      <section>
        <h3><span>3</span>Provide evidence <small>Optional</small></h3>
        <div>
          <button type="button" id="inventorydrop" class="drop">${icon("upload")}
            <b>Choose or drop a CycloneDX SBOM or CBOM</b>
            <span>Version 1.7 · JSON · Up to 20 MiB</span>
          </button>
          <input id="inventoryfile" type="file" accept=".json,application/json" hidden>
          <div class="row" id="staged" hidden>
            ${icon("check")}<strong role="status"></strong>
            <button type="button" id="removeinventory" class="link">Remove</button>
          </div>
          <p class="sub">You can also attach evidence to individual controls during review.</p>
          <p role="alert" id="inventoryerror"></p>
          <button type="button" id="skipinventory" class="link" hidden>Continue without inventory</button>
        </div>
      </section>
      <div class="row endnote">${icon("info")}
        <span>Reviews stay in this tab. Export before closing or reloading.</span>
        <button type="submit" class="btn primary">Start assessment ${icon("arrow")}</button>
      </div>
    </form>
    <div class="row other-actions">
      <button id="resultsdrop" class="link">${icon("upload")} Import OSCAL Assessment Results</button>
      <input type="file" id="resultsfile" accept=".json,application/json" hidden>
      <button class="link" data-act="open">Open files</button>
    </div>
    <p role="alert" id="resultserror"></p>`;
  wirePicker({ prefix: "results", resultsOnly: true });

  const form = $("setup"), subject = $("subject"), picker = $("framework");
  const drop = $("inventorydrop"), staged = $("staged"), error = $("inventoryerror");
  const start = form.querySelector('[type="submit"]');
  const selected = () => availableCatalogs().find((c) => catalogKey(c) === picker.value);
  // The draft belongs to this form. Returning to a review discards even a pending read.
  let inventory;
  let suggested = false;
  function describe() {
    const c = selected();
    const hint = $("frameworkhint");
    if (!c) {
      hint.textContent = "Choose the controls you want to review.";
      return;
    }
    const rows = activeRows(c);
    const count = rows.filter(([id]) => inventory
      ? checkForEvaluation(c, id, inventory.evaluation)
      : ruleFor(c, id)).length;
    const coverage = count
      ? quantity(count, "inventory check") + (inventory ? " linked" : " available")
      : inventory ? "No checks linked to this inventory" : "Manual review only";
    hint.textContent = num(rows.length) + (c.short === "NIST CSF 2.0" ? " outcomes" : " active controls") + " · " + coverage;
  }
  picker.onchange = describe;
  describe();
  subject.oninput = () => { suggested = false; };
  const skip = $("skipinventory");
  skip.onclick = $("removeinventory").onclick = () => {
    if (suggested) subject.value = "";
    suggested = false;
    start.disabled = false;
    skip.hidden = true;
    inventory = undefined;
    error.textContent = staged.querySelector("strong").textContent = "";
    staged.hidden = true;
    drop.hidden = false;
    describe();
    drop.focus();
  };
  bindFileDrop(drop, $("inventoryfile"), async (files) => {
    drop.disabled = true;
    start.disabled = true;
    skip.hidden = true;
    error.textContent = "";
    try {
      if (files.length !== 1) throw Error("Choose one inventory. Use Compare for two files.");
      const source = await readInput(files[0], "inventory");
      if (!form.isConnected) return;
      start.disabled = false;
      inventory = source;
      if (!subject.value.trim()) {
        subject.value = source.name;
        suggested = true;
      }
      staged.querySelector("strong").textContent =
        files[0].name + " · " + source.evaluation.kind + " · " + source.name;
      drop.hidden = true;
      staged.hidden = false;
      describe();
      $("removeinventory").focus({ preventScroll: true });
    } catch (e) {
      skip.hidden = false;
      error.textContent = e instanceof SyntaxError ? "Invalid JSON. Choose a CycloneDX inventory." : e.message;
    } finally {
      drop.disabled = false;
    }
  });
  form.onsubmit = (event) => {
    event.preventDefault();
    const name = subject.value.trim(), c = selected();
    if (!name || !c || start.disabled) return;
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
