// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Both workspaces use one renderer. Swap references so the same inventory hash
// can have independent decisions and attachments without duplicating file bytes.
let inWorkbook = false;
let practicing = false;
let inactiveWorkspace = {
  bundle: {}, library: library.slice(), reviews: new Map(), selectedCatalog, view,
  t: "first", k: "pqc", savedProfile: "pqc", reversed: false,
  practicing: false, loadExamples: true,
};
function switchWorkspace() {
  const next = inactiveWorkspace;
  inactiveWorkspace = {
    bundle, library, reviews, selectedCatalog, view, t, k, savedProfile,
    reversed, applied, practicing,
  };
  ({ bundle, library, reviews, selectedCatalog, view, t, k, savedProfile,
    reversed, applied, practicing } = next);
  inWorkbook = !inWorkbook;
  if (next.loadExamples && globalThis.crypto?.randomUUID) loadPractice();
}
function navigate(destination) {
  if (destination === "workbook") {
    if (!inWorkbook) switchWorkspace();
    page = "report";
  } else {
    if (inWorkbook && (destination === "report" || destination === "learn"))
      switchWorkspace();
    page = destination;
  }
}
function loadPractice() {
  const sources = examples[$("sampletopic").value].map(({ cbom, hash }) => {
    const name = cbom.metadata.component.name.replace(/^Example /, "");
    return assessedSource("Example · " + name, hash, cbom, inventoryChecks(cbom));
  });
  setInventorySources(sources);
  practicing = true;
}
function endPractice() {
  // Only the workbook can enter practice. Uploading the same tutorial file
  // there still starts with a clean review.
  reviews.clear();
  practicing = false;
}
function showLaunch(hasReport) {
  $("launch").hidden = !inWorkbook;
  $("startguide").hidden = page !== "report" || Boolean(applied);
  $("restorepractice").hidden = hasReport || !globalThis.crypto?.randomUUID;
  $("practice").hidden = !practicing;
}
function choosePractice() {
  loadPractice();
  page = "report";
  applied = undefined;
  render();
}
$("sampletopic").onchange = choosePractice;
$("restorepractice").onclick = choosePractice;
$("clearpractice").onclick = () => {
  endPractice();
  applied = undefined;
  delete bundle.upload;
  delete bundle.previous;
  t = "first";
  k = "pqc";
  page = "report";
  render();
  $("drop").focus();
};
if (location.hash === "#workbook") navigate("workbook");

function showStart() {
  if (inWorkbook) {
    $("screen").innerHTML = `<section class="overview welcome"><div><span class="kicker">Local review</span>
      <h2>Review an inventory or assessment</h2><div class="hint">Open one file to get started or two to compare.</div>
      </div>${icon("shield")}</section><article class="panel welcome-panel">${picker()}</article>`;
    wirePicker();
    return;
  }
  $("screen").innerHTML = `
    <section class="overview welcome">
      <div><span class="kicker">Assess</span>
        <h2>New assessment</h2>
        <div class="hint">Review a file or choose a framework and record your own evidence.</div>
      </div>${icon("shield")}
    </section>
    <article class="panel assessment-start">
      <section>
        <h2>Review a file</h2>
        <p class="sub">Open an inventory or existing results. Select two files to compare.</p>
        ${picker()}
      </section>
      <form id="manualreview">
        <h2>Start with a framework</h2>
        <p class="sub">Review controls and attach evidence without uploading an inventory.</p>
        <label>Assessment subject
          <input id="subject" maxlength="180" required pattern=".*\\S.*" placeholder="System, service or organization">
        </label>
        <label>Framework
          <select id="framework" required><option value="">Choose a framework</option>${frameworkOptions()}</select>
        </label>
        <button type="submit" class="btn primary">Start assessment ${icon("arrow")}</button>
      </form>
      <div class="row endnote">${icon("info")}<span>Reviews stay in this tab. Export your work before closing or reloading.</span>
        ${bundle[t] ? '<button class="link" data-page="report">Return to assessment</button>' : ""}
      </div>
    </article>`;
  wirePicker();
  $("manualreview").onsubmit = (event) => {
    event.preventDefault();
    const name = $("subject").value.trim();
    const manual = availableCatalogs().find((c) => catalogKey(c) === $("framework").value);
    if (!name || !manual) return;
    // A manual subject has its own review identity, never an inventory or report.
    if (!globalThis.crypto?.randomUUID) {
      $("error").textContent = "Open the viewer as a local file, on localhost or over HTTPS to start a manual review.";
      return;
    }
    const reviewId = crypto.randomUUID();
    bundle[reviewId] = { name, manual, reviewId, at: new Date().toISOString(), packs: {} };
    t = reviewId;
    applyCatalog(manual);
    $("reviewquery").focus({ preventScroll: true });
  };
}
