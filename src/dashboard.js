// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Use the selected framework of each assessment in this workspace only.
function showDashboard() {
  const items = Object.entries(bundle).filter(([, x]) => x.reviewId && x.framework)
    .map(([who, subject]) => {
      const c = subject.framework;
      const rows = activeRows(c).map(([id]) => controlResult(c, id, who));
      const open = rows.filter(r => r.followUp);
      return { who, subject, count:rows.length, reviewed:rows.filter(r => r.decision).length,
        open:open.length, missing:open.filter(noOwner).length };
    });
  const maxOpen = Math.max(1, ...items.map(x => x.open));
  function bar(value, max, extra = 0) {
    return `<span class="review-track" aria-hidden="true"><i style="width:${100*value/(max||1)}%"></i><i style="width:${100*extra/(max||1)}%"></i></span>`;
  }
  const body = items.map(({subject, reviewed, count, open, missing},i) => {
    const c = subject.framework;
    return `<div class="dash-row">
      <button class="dash-name" data-assessment="${i}"><strong>${esc(assessmentLabel(subject))}</strong>
        <small>${esc([caption(c),c.scope].filter(Boolean).join(" · "))}</small></button>
      <button class="dash-value" data-assessment="${i}" aria-label="${reviewed} of ${count} reviewed · ${esc(assessmentLabel(subject))}">
        <span><b>${num(reviewed)}</b> / ${num(count)}</span>${bar(reviewed,count)}</button>
      <button class="dash-value" data-assessment="${i}" data-backlog ${open ? "" : "disabled"}>
        <span>${num(open)} open${missing ? ` <b>· ${num(missing)} unassigned</b>` : ""}</span>
        ${bar(open-missing,maxOpen,missing)}</button>
    </div>`;
  }).join("");
  $("screen").innerHTML = `<section id="dashboard">
    <div class="summary-head"><h2>Dashboard</h2><span class="muted">${quantity(items.length,"assessment")} in this tab</span></div>
    ${items.length ? `<article class="panel">
      <div class="dash-row dash-key"><h3>Assessment</h3><h3>Manually reviewed</h3><h3>Follow-up</h3></div>${body}
    </article>` : '<p class="panel">Choose <b>+ New</b> to start an assessment.</p>'}
  </section>`;
  for (const button of $("dashboard").querySelectorAll("[data-assessment]")) button.onclick = () => {
    page = "report";
    const item = items[button.dataset.assessment];
    target(item.who);
    if (button.hasAttribute("data-backlog")) {
      framework({drill:{who:item.who,label:"Needs follow-up",match:r=>r.followUp}});
      $("reviewquery").focus();
    } else $("reviewsummary").click();
  };
}
