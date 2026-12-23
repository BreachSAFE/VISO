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
// History holds navigation keys only. Never serialize evidence, searches or subject names.
function rememberView(route, prepared) {
  const review = !inWorkbook && bundle[t]?.reviewId || undefined;
  const state = { route, review, catalog: review && applied && catalogKey(applied),
    bucket: reviewView.bucket };
  const params = prepared ? "?" + new URLSearchParams({
    target: t, pack: applied ? catalogKey(applied) : k,
  }) : "";
  const path = location.protocol === "file:" ? "" : location.pathname + params;
  const previous = history.state;
  const move = previous?.route && previous.route !== route && !inWorkbook;
  history[move ? "pushState" : "replaceState"](state, "", path + "#" + route);
}
window.addEventListener("popstate", ({state}) => {
  if (!state?.route) return;
  if (dialog.open) dialog.close();
  const {route, review, catalog, bucket} = state;
  const section = route === "remediation" || route === "summary" ? route : undefined;
  navigate(section ? "report" : route);
  if (review && page === "report") {
    const c = availableCatalogs().find(item => catalogKey(item) === catalog);
    if (!c || !bundle[review] || bundle[review].archived) {
      // Replace a stale entry instead of adding a loop to the back stack.
      history.replaceState(null, "");
      navigate("dashboard");
      render();
      $("dashboard").querySelector(".summary-head").insertAdjacentHTML("afterend",
        '<p role="status">That assessment is unavailable. Choose an active assessment or restore an archived one.</p>');
      return;
    }
    selectSubject(review);
    selectFramework(c);
  }
  render({ section, bucket });
});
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
  if (!inWorkbook) return;
  $("startguide").hidden = page !== "report" || Boolean(applied);
  if (!hasReport) $("startguide").open = true;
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
    $("screen").innerHTML = `<article class="panel welcome-panel">
      <h2>Review an inventory or assessment</h2>
      <p class="sub">Open one file to get started or two to compare.</p>${picker()}</article>`;
    wirePicker();
    return;
  }
  showAssessmentForm();
}
