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
    if (inWorkbook && ["report", "learn", "dashboard", "new"].includes(destination))
      switchWorkspace();
    page = destination;
  }
}
function loadPractice() {
  const sources = examples[$("sampletopic").value].map(({ cbom, hash }) => {
    const name = cbom.metadata.component.name.replace(/^Example /, "");
    return { name: "Example · " + name, hash, cbom };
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
  showAssessmentForm();
}
