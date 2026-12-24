// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// History holds navigation keys only. Never serialize evidence, searches or subject names.
function reviewSection(route, review) {
  return route === "remediation" || route === "summary" || (route === "proof" && review);
}
function rememberView(route, prepared) {
  const review = bundle[t]?.reviewId;
  const state = { route, review, catalog: review && applied && catalogKey(applied),
    browse: route === "library" && reviewView.browse ? catalogKey(reviewView.browse) : undefined,
    bucket: reviewView.bucket, reason: reviewView.reason };
  const params = prepared ? "?" + new URLSearchParams({
    target: t, pack: applied ? catalogKey(applied) : k,
  }) : "";
  const path = location.protocol === "file:" ? "" : location.pathname + params;
  const previous = history.state;
  const move = previous?.route && (previous.route !== route || previous.browse !== state.browse);
  history[move ? "pushState" : "replaceState"](state, "", path + "#" + route);
}
window.addEventListener("popstate", ({state}) => {
  if (!state?.route) return;
  $("filepreview")?.close();
  if (dialog.open) dialog.close();
  const {route, review, catalog, bucket, reason} = state;
  const section = reviewSection(route, review) ? route : undefined;
  page = section ? "report" : route;
  if (review && page === "report") {
    const c = availableCatalogs().find(item => catalogKey(item) === catalog);
    if (!c || !bundle[review] || bundle[review].archived) {
      // Replace a stale entry instead of adding a loop to the back stack.
      history.replaceState(null, "");
      page = "dashboard";
      render();
      $("dashboard").querySelector(".summary-head").insertAdjacentHTML("afterend",
        '<p role="status">That assessment is unavailable. Choose an active assessment or restore an archived one.</p>');
      return;
    }
    selectSubject(review);
    selectFramework(c);
  }
  const browse = state.browse && library.find(c => catalogKey(c) === state.browse);
  render({ section, bucket, reason, browse });
});
