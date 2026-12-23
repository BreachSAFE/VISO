// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Samples use the same local checks and two replaceable slots as opened files.
let practicing = false;
function loadPractice() {
  const sources = examples[$("sampletopic").value].map(({ cbom, hash }) => {
    const name = cbom.metadata.component.name.replace(/^Example /, "");
    return assessedSource("Example · " + name, hash, cbom, inventoryChecks(cbom));
  });
  setInventorySources(sources);
  practicing = true;
}
function endPractice() {
  // Even an upload of the identical tutorial file must start with a clean review.
  reviews.clear();
  practicing = false;
}
function showLaunch(hasReport) {
  const guide = page === "report" && !applied && (practicing || !hasReport || !uploaded());
  $("startguide").hidden = !guide;
  $("restorepractice").hidden = hasReport || !examples || !globalThis.crypto?.randomUUID;
  $("practice").hidden = !practicing || page === "learn";
  $("launch").hidden = !guide && $("practice").hidden;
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
if (examples && page !== "library" && globalThis.crypto?.randomUUID)
  loadPractice();
