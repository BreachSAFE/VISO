// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0

// An empty action keeps the framework workflow and its required fields.
function fileAction(sources, framework) {
  if (!sources.length) return;
  if (sources[0].resume) return "Resume assessment";
  if (sources.length === 2) return "Compare files";
  if (sources[0].catalog) return "Open in Catalogs";
  if (!sources[0].cbom) return "Open assessment results";
  if (!framework) return "View inventory checks";
}
// Keep the one form and its staged files in memory until submission.
let pendingSetup;
function startFromCatalog(starterCatalog) {
  page = "new";
  render({ starterCatalog });
  $("framework").focus({ preventScroll: true });
  scrollTo(0, 0);
}
function showAssessmentForm() {
  if (pendingSetup) {
    $("screen").replaceChildren(...pendingSetup.nodes);
    const select = $("framework");
    const selected = select.value;
    if (select.options.length !== availableCatalogs().length + 1) {
      select.replaceChildren(select.options[0]);
      select.insertAdjacentHTML("beforeend", frameworkOptions());
      select.value = selected;
    }
    const requested = reviewView.starterCatalog;
    if (requested && catalogKey(requested) !== selected) {
      select.value = catalogKey(requested);
      select.onchange();
    }
    return;
  }
  const reviewId = globalThis.crypto?.randomUUID?.();
  const today = new Date().toISOString();
  const stamp = today.slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
  const suggestedName = reviewId ? (examples.review ? "cv-sample-subject-" : "Subject-") + stamp + "-" + reviewId.slice(0, 6) : "";
  const defaultFramework = reviewView.starterCatalog || availableCatalogs().find(scfName);
  $("screen").innerHTML = `
    <div class="summary-head spread setup-heading">
      <h2>New assessment</h2>
      ${fileBox({ button: "resumezip", input: "savedfile", label: "Open saved assessment",
        hint: "Choose or drop a VISO ZIP", accept: ".zip,application/zip" })}
    </div>
    <form id="setup" class="panel">
      <section id="frameworkstep">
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
      <section id="targetstep">
        <h3><span id="subjectstep">2</span>Identify the target<small>Assessment subject</small></h3>
        <div class="scope-fields">
          <label>System, service or organization
            <input id="subject" maxlength="240" required pattern=".*\\S.*" placeholder="Payments service">
          </label>
          <label>Assessment name
            <input id="assessmentname" maxlength="120" required pattern=".*\\S.*" value="Review ${today.slice(0, 10)}">
          </label>
        </div>
      </section>
      <section>
        <h3><span id="filestep">3</span><b id="filestitle">Add evidence</b><small id="filekind"></small></h3>
        <div>
          ${fileStatus("staged", "removefiles")}
          <ul id="setupfiles" class="attachment-list" aria-live="polite"></ul>
          <div id="filepicker">
            ${fileBox({ label: "Choose or drop files", multiple: true, accept: "", hint: "" })}
            <p class="sub"><span id="supportlimit">Supporting files · ${attachmentBudgetMiB} MiB per tab · </span>JSON imports · ${inputLimitMiB} MiB each · Files stay on this device</p>
          </div>
          <p role="alert" id="error"></p>
          <p class="sub" id="filehint" role="status"></p>
          <button type="button" id="skipfiles" class="link" hidden>Continue without files</button>
        </div>
      </section>
      <div class="row endnote">${icon("info")}
        <span>Reviews stay in this tab. Export before closing or reloading.</span>
        <button type="submit" class="btn primary"><span></span>${icon("arrow")}</button>
      </div>
    </form>`;

  const attachments = [];
  pendingSetup = { nodes: [...$("screen").children], attachments };
  const form = $("setup"), subject = $("subject"), framework = $("framework");
  const drop = $("drop"), staged = $("staged"), error = $("error"), skip = $("skipfiles");
  const resume = $("resumezip"), remove = $("removefiles"), pickerBox = $("filepicker");
  const start = form.querySelector('[type="submit"]');
  let selected = () => undefined;
  // Only this form owns the selection until the reviewer confirms the action.
  let sources = [], suggested = true;
  subject.value = suggestedName;
  function describe() {
    const inventory = sources.length === 1 && sources[0].cbom ? sources[0] : undefined;
    const separate = sources.length > 0 && !inventory;
    const resumed = sources[0]?.resume;
    $("frameworkstep").hidden = $("targetstep").hidden = $("filestep").hidden = Boolean(resumed);
    $("filestitle").textContent = resumed ? "Saved assessment" : "Add evidence";
    const c = selected();
    const action = fileAction(sources, c);
    $("controlscope").hidden = separate || !c;
    $("subjectstep").textContent = separate || !c ? "2" : "3";
    $("filestep").textContent = separate || !c ? "3" : "4";
    framework.options[0].disabled = Boolean(attachments.length);
    $("filekind").textContent = resumed ? caption(resumed.catalog) : separate ? "Open separately" : c ? "Optional · Inventory or supporting files" : "Inventory checks only";
    drop.querySelector("span").textContent = (c ? "PDFs, screenshots, ZIPs and other files · " : "") + importHint();
    $("supportlimit").hidden = !c;
    $("file").accept = c ? "" : ".json,application/json,.zip,application/zip";
    start.formNoValidate = Boolean(action);
    start.querySelector("span").textContent = action || "Start assessment";
    framework.disabled = subject.disabled = separate;
    $("assessmentname").disabled = $("assessmentname").parentElement.hidden = separate || !c;
    $("filehint").textContent = sources[0]?.resume
      ? "Resume in a separate assessment. Inventory checks run again on this device."
      : separate
      ? "Opens separately. Remove the selection to continue setting up this assessment."
      : !c ? "Choose a framework to attach supporting files to controls."
      : attachments.length ? "Link files to controls during review. All supporting files are saved in the assessment ZIP."
      : inventory?.sample ? "Adding your own files replaces the sample. You can link multiple files to each control."
      : "Inventory checks run automatically. Link supporting files to controls during review.";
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
    hint.textContent = c.short === "NIST CSF 2.0" ? "In scope · " + num(rows.length) + " outcomes · " +
      (count ? quantity(count, "inventory check") + (inventory ? " linked" : " available")
             : inventory ? "No checks linked to this inventory" : "Manual review only") : "";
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
  function refreshFiles() {
    error.textContent = "";
    skip.hidden = true;
    start.disabled = drop.disabled;
    describe();
    drop.focus({ preventScroll: true });
  }
  const draw = attachmentList($("setupfiles"), attachments, refreshFiles);
  skip.onclick = remove.onclick = () => {
    if (suggested) subject.value = suggestedName;
    sources = [];
    staged.hidden = true;
    staged.querySelector("strong").textContent = "";
    pickerBox.hidden = false;
    refreshFiles();
  };
  function stageFiles(ready) {
    sources = ready;
    const [source] = sources;
    const inventory = sources.length === 1 && source.cbom;
    if (inventory && !source.sample && (suggested || !subject.value.trim())) {
      subject.value = source.name;
      suggested = true;
    }
    staged.querySelector("strong").textContent = sources.map(s => {
      if (s.sample) return ["Loaded", "Sample " + s.evaluation.kind, s.cbom.metadata.component.name, s.filename]
        .filter(Boolean).join(" · ");
      const kind = s.resume ? [s.resume.subject, s.resume.name].filter(Boolean).join(" · ") : s.cbom ? s.evaluation.kind + " · " + s.name
        : s.catalog ? "OSCAL catalog" : "OSCAL results";
      return s.filename + " · " + kind;
    }).join(" / ");
    staged.hidden = !sources.length;
    pickerBox.hidden = Boolean(sources.length && !inventory);
    describe();
  }
  async function pick(files, resumeOnly = false) {
    if (!form.isConnected || drop.disabled) return;
    drop.disabled = resume.disabled = start.disabled = remove.disabled = true;
    skip.hidden = true;
    error.textContent = "";
    try {
      if (resumeOnly && (files.length !== 1 || !/\.zip$/i.test(files[0].name)))
        throw Error("Choose one saved assessment ZIP.");
      const { sources: documents, attachments: supporting } = await readFiles(files, {
        setup: true, supporting: !resumeOnly && Boolean(framework.value),
      });
      if ((attachments.length || supporting.length) && documents.length && fileAction(documents, framework.value))
        throw Error("Open results, catalogs, comparisons and saved assessments separately from supporting files.");
      const added = supporting.length ? await readAttachments(supporting) : [];
      if (!form.isConnected) return;
      if (added.length && !framework.value) throw Error("Choose a framework to attach supporting files.");
      attachments.push(...added);
      draw();
      // A real attachment displaces the demo inventory, but keeps a user's inventory.
      stageFiles(documents.length ? documents : sources.filter(s => !s.sample));
      if (pickerBox.hidden) remove.focus({ preventScroll: true });
    } catch (e) {
      const retained = sources.length || attachments.length;
      error.textContent = e.message + (retained ? " Current selection unchanged." : "");
      skip.hidden = Boolean(retained || resumeOnly || (files.length === 1 && /\.zip$/i.test(files[0].name)));
    } finally {
      drop.disabled = resume.disabled = remove.disabled = false;
      start.disabled = !skip.hidden;
    }
  }
  bindFileDrop(drop, $("file"), files => pick(files));
  bindFileDrop(resume, $("savedfile"), files => pick(files, true));
  if (reviewId && inventoryPolicy && starterSample) {
    const sample = starterSample;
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
    const resumed = sources[0]?.resume;
    if (resumed) {
      if (attachmentBytes() + resumed.bytes > attachmentBudgetMiB * 1024 * 1024) {
        error.textContent = "This review exceeds the attachment allowance in this tab. Open it in a fresh tab.";
        return;
      }
      return startReview(reviewId, resumed);
    }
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
    const assessmentName = $("assessmentname").value.trim();
    startReview(reviewId, { catalog: c, subject: name, name: assessmentName, inventory, attachments });
  };
}
function startReview(reviewId, { catalog: c, subject: name, name: assessmentName, inventory, records = [], attachments }) {
  pendingSetup = undefined;
  const matches = Object.values(bundle).filter((x) => x.name === name && x.assessmentName === assessmentName);
  bundle[reviewId] = {
    ...inventory, inventoryName: inventory?.name,
    attachments: attachments?.length ? attachments : undefined,
    // Browsing another framework must not change the dashboard or lose an export.
    tracked: new Map([[catalogKey(c), c]]),
    name, reviewId, assessmentName, occurrence: matches.length + 1,
    at: new Date().toISOString(), packs: {},
  };
  t = reviewId;
  for (const row of records) {
    row.source = sourceId(t);
    reviews.set(reviewKey(c, row.control, t), row);
  }
  selectFramework(c);
  page = "report";
  render();
  scrollTo(0, 0);
  $("reviewquery").focus({ preventScroll: true });
}
