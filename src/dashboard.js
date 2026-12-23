// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Use the selected framework of each assessment in this workspace only.
function showDashboard() {
  const items = Object.entries(bundle).filter(([, x]) => x.reviewId && x.framework)
    .map(([who, subject]) => {
      const c = subject.framework;
      const rows = activeRows(c).map(([id]) => controlResult(c, id, who));
      const { count, reviewed, pending, missing } = reviewTotals(rows);
      return { who, subject, count, reviewed, open: pending.length, missing };
    });
  const maxOpen = Math.max(1, ...items.map(x => x.open));
  const body = items.map(({subject, reviewed, count, open, missing},i) => {
    const c = subject.framework;
    return `<div class="dash-row">
      <button class="dash-name" data-assessment="${i}"><strong>${esc(assessmentLabel(subject))}</strong>
        <small>${esc([caption(c),c.scope].filter(Boolean).join(" · "))}</small></button>
      <button class="dash-value" data-assessment="${i}" aria-label="${reviewed} of ${count} reviewed · ${esc(assessmentLabel(subject))}">
        <span><b>${num(reviewed)}</b> / ${num(count)}</span>${progressTrack(reviewed,count)}</button>
      <button class="dash-value" data-assessment="${i}" data-backlog aria-label="${num(open)} open · ${num(missing)} unassigned · ${esc(assessmentLabel(subject))}" ${open ? "" : "disabled"}>
        <span>${num(open)} open${missing ? ` <b>· ${num(missing)} unassigned</b>` : ""}</span>
        ${progressTrack(open-missing,maxOpen,missing)}</button>
    </div>`;
  }).join("");
  $("screen").innerHTML = `<section id="dashboard">
    <div class="summary-head"><h2>Dashboard</h2><span class="muted">${quantity(items.length, "assessment")} in this tab</span></div>
    ${items.length ? `<article class="panel">
      <div class="dash-row dash-key"><h3>Assessment</h3><h3>Manually reviewed</h3><h3 title="Open items relative to the largest backlog in this tab">Follow-up</h3></div>${body}
    </article><div class="row endnote">${icon("info")}<span>Save each assessment from Summary → Export before closing or reloading this tab.</span></div>` : '<p class="panel">No assessments in this tab. Choose <b>New</b> to start one or resume from a saved ZIP.</p>'}
  </section>`;
  for (const button of $("dashboard").querySelectorAll("[data-assessment]")) button.onclick = () => {
    const { who } = items[button.dataset.assessment];
    const backlog = button.hasAttribute("data-backlog");
    target(who, backlog ? { drill: { who, ...followUpFilter } } : { summaryPage: true });
    if (backlog) $("reviewquery").focus({ preventScroll: true });
    scrollTo(0, 0);
  };
}
