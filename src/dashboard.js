// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Use the selected framework of each assessment in this workspace only.
function showDashboard() {
  const assessments = Object.entries(bundle).filter(([, x]) => x.reviewId && x.framework);
  const archived = assessments.filter(([, x]) => x.archived);
  const items = assessments.filter(([, x]) => !x.archived)
    .map(([who, subject]) => {
      const c = subject.framework;
      const label = esc(assessmentLabel(subject));
      const rows = activeRows(c).map(([id]) => controlResult(c, id, who));
      const { count, reviewed, pending, missing } = reviewTotals(rows);
      return { who, c, label, count, reviewed, open: pending.length, missing };
    });
  const maxOpen = Math.max(1, ...items.map(x => x.open));
  const body = items.map(({c, label, reviewed, count, open, missing}, i) => {
    return `<div class="dash-row">
      <button class="dash-name" data-assessment="${i}"><strong>${label}</strong>
        <small>${esc([caption(c),c.scope].filter(Boolean).join(" · "))}</small></button>
      <button class="dash-value" data-assessment="${i}" aria-label="${reviewed} of ${count} reviewed · ${label}">
        <span><b>${num(reviewed)}</b> / ${num(count)}</span>${progressTrack(reviewed,count)}</button>
      <button class="dash-value" data-assessment="${i}" data-backlog aria-label="${num(open)} open · ${num(missing)} unassigned · ${label}" ${open ? "" : "disabled"}>
        <span>${num(open)} open${missing ? ` <b>· ${num(missing)} unassigned</b>` : ""}</span>
        ${progressTrack(open-missing,maxOpen,missing)}</button>
      <button class="btn" data-archive="${i}" aria-label="Archive ${label}">Archive</button>
    </div>`;
  }).join("");
  $("screen").innerHTML = `<section id="dashboard">
    <div class="summary-head"><h2>Dashboard</h2><span class="muted">${quantity(items.length, archived.length ? "active assessment" : "assessment")} in this tab</span></div>
    ${items.length ? `<article class="panel">
      <div class="dash-row dash-key"><h3>Assessment</h3><h3>Manually reviewed</h3><h3 title="Open items relative to the largest backlog in this tab">Follow-up</h3></div>${body}
    </article>` : '<p class="panel">Choose <b>+ New</b> to start an assessment.</p>'}
    ${archived.length ? `<details class="panel dash-archived">
      <summary>${icon("folder")}Archived (${num(archived.length)})${icon("chev")}</summary>
      ${archived.map(([who, subject]) => {
        const label = esc(assessmentLabel(subject));
        return `<div class="row spread"><strong>${label}</strong>
          <button class="btn" data-restore="${esc(who)}" aria-label="Restore ${label}">Restore</button></div>`;
      }).join("")}
    </details>` : ""}
  </section>`;
  for (const button of $("dashboard").querySelectorAll("[data-assessment]")) button.onclick = () => {
    page = "report";
    const item = items[button.dataset.assessment];
    target(item.who);
    openReviewPage(button.hasAttribute("data-backlog") ? "remediation" : "summary");
  };
  for (const button of $("dashboard").querySelectorAll("[data-archive]")) button.onclick = () => {
    const { who, label } = items[button.dataset.archive];
    panel("Archive assessment?", `<p>Move <strong>${label}</strong> to Archived?
      You can restore it from Dashboard until you close or reload this tab.</p>
      <div class="row confirm"><button class="btn" data-act="close">Cancel</button>
      <button class="btn" id="confirmarchive">Archive</button></div>`);
    $("confirmarchive").onclick = () => {
      dialog.close();
      bundle[who].archived = true;
      if (who === t) {
        const next = items.find(item => item.who !== who);
        if (next) return target(next.who);
        t = "";
        applied = undefined;
      }
      render();
    };
  };
  for (const button of $("dashboard").querySelectorAll("[data-restore]")) button.onclick = () => {
    const who = button.dataset.restore;
    bundle[who].archived = false;
    if (!bundle[t]) return target(who);
    render();
  };
}
