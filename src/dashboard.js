// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Share the same filter UI and predicates for counts and visible rows.
function worklist(items, filters) {
  const groups = new Map(filters.map(([key,,,match]) => [key, match ? items.filter(match) : items]));
  const selected = reviewView.bucket || "";
  return {
    tiles: metricTiles("bucket", filters.map(([key, label, tone, , glyph]) =>
      [key, label, groups.get(key).length, tone, glyph]), selected),
    visible: groups.get(selected),
  };
}
function bindWorklist() {
  for (const tile of $("screen").querySelectorAll("[data-bucket]")) tile.onclick = () => {
    const value = tile.dataset.bucket;
    render({ ...reviewView, bucket: value === reviewView.bucket ? "" : value });
    $("screen").querySelector('[data-bucket][aria-pressed="true"]').focus({preventScroll:true});
  };
}

// Use the selected framework of each assessment in this workspace only.
function showDashboard() {
  const assessments = Object.entries(bundle).filter(([, x]) => x.reviewId && x.framework);
  const archived = assessments.filter(([, x]) => x.archived);
  const items = assessments.filter(([, x]) => !x.archived)
    .map(([who, subject]) => {
      const c = subject.framework;
      const rows = activeRows(c).map(([id]) => controlResult(c, id, who));
      const { count, reviewed, pending, missing } = reviewTotals(rows);
      const complete = reviewProgress(rows).marker === "complete";
      return { who, subject, count, reviewed, open: pending.length, missing, complete };
    });
  const maxOpen = Math.max(1, ...items.map(x => x.open));
  const { tiles, visible } = worklist(items, [
    ["", archived.length ? "Active assessments" : "All assessments"],
    ["open", "Needs follow-up", "error", item => item.open],
    ["owner", "Missing owners", "warning", item => item.missing],
    ["done", "Review complete", "pass", item => item.complete],
  ]);
  const body = visible.map(({subject, reviewed, count, open, missing},i) => {
    const c = subject.framework, name = esc(assessmentLabel(subject));
    return `<div class="dash-row">
      <button class="dash-name" data-assessment="${i}"><strong>${name}</strong>
        <small>${esc([caption(c),c.scope].filter(Boolean).join(" · "))}</small></button>
      <button class="dash-value" data-assessment="${i}" aria-label="${reviewed} of ${count} reviewed · ${name}">
        <span><b>${num(reviewed)}</b> / ${num(count)}</span>${progressTrack(reviewed,count)}</button>
      <button class="dash-value" data-assessment="${i}" data-backlog aria-label="${num(open)} open · ${num(missing)} unassigned · ${name}" ${open ? "" : "disabled"}>
        <span>${num(open)} open${missing ? ` <b>· ${num(missing)} unassigned</b>` : ""}</span>
        ${progressTrack(open-missing,maxOpen,missing)}</button>
      <button class="iconbtn" data-archive="${i}" title="Archive in this tab" aria-label="Archive ${name}">${icon("archive")}</button>
    </div>`;
  }).join("");
  $("screen").innerHTML = `<section id="dashboard">
    <div class="summary-head"><h2>Dashboard</h2></div>
    ${items.length ? `${tiles}<article class="panel">
      <div class="dash-row dash-key"><h3>Assessment</h3><h3>Manually reviewed</h3><h3 title="Open items relative to the largest backlog in this tab">Remediation</h3></div>${body || '<p class="empty">No matching assessments.</p>'}
    </article><div class="row endnote">${icon("info")}<span>Save each assessment from Summary → Export before closing or reloading this tab.</span></div>` : archived.length ? "" : '<p class="panel">No assessments in this tab. Choose <b>New</b> to start or open a saved assessment.</p>'}
    ${archived.length ? `<details class="panel archived" ${items.length ? "" : "open"}>
      <summary>Archived in this tab (${num(archived.length)})</summary>
      <p class="sub">Restore and export any work you need before closing or reloading this tab.</p>
      ${archived.map(([id, x]) => `<button class="choice" data-restore="${esc(id)}"><div>${esc(assessmentLabel(x))}<span>${esc(caption(x.framework))}</span></div><b>Restore</b></button>`).join("")}
    </details>` : ""}
  </section>`;
  bindWorklist();
  function archive(who, hidden) {
    bundle[who].archived = hidden;
    if (hidden && who === t) selectSubject(items.find(item => item.who !== who)?.who || "");
    if (!hidden && !bundle[t]) selectSubject(who);
    render(hidden ? reviewView : {});
  }
  for (const button of $("dashboard").querySelectorAll("[data-archive]")) button.onclick = () => {
    const { who, subject } = visible[button.dataset.archive];
    panel("Archive assessment?", `<h3>${esc(assessmentLabel(subject))}</h3>
      <p>You can restore this assessment from Archived in this tab. Closing or reloading the tab clears it, including attachments.</p>
      <div class="row"><button class="btn" data-act="close">Cancel</button>
      <button class="btn primary" id="confirmarchive">Archive in this tab</button></div>`);
    $("confirmarchive").onclick = () => { dialog.close(); archive(who, true); };
  };
  for (const button of $("dashboard").querySelectorAll("[data-restore]"))
    button.onclick = () => archive(button.dataset.restore, false);
  for (const button of $("dashboard").querySelectorAll("[data-assessment]")) button.onclick = () => {
    const { who } = visible[button.dataset.assessment];
    const backlog = button.hasAttribute("data-backlog");
    target(who, { section: backlog ? "remediation" : "summary" });
    scrollTo(0, 0);
  };
}

// View the same subject/control records as Controls. Edits use its drawer and save path.
function showRemediation(c, targets, pending) {
  const { only } = reviewView;
  const open = only ? pending.filter(r => r.who === only) : pending;
  const { tiles, visible } = worklist(open, [
    ["", "Open items"],
    ...summaryDecisions.filter(needsFollowUp).map(label => [label, label, decisionTone[label], r => r.decision === label]),
    ["owner", "Unassigned", "info", unassignedOwner, "review"],
  ]);
  const byId = new Map(c.controls.map(([id, title], index) => [id, { title, index }]));
  const empty = !open.length ? "No open items. Evidence gaps, Needs evidence and Not satisfied decisions appear here."
    : reviewView.bucket === "owner" ? "All open items have an owner." : "No matching open items.";
  const rows = visible.map(r => {
    const { title, index } = byId.get(r.id);
    const owner = r.review?.remediationOwner;
    const label = r.conflict ? "Evidence conflict" : r.status;
    return `<button class="list-row" data-review="${index}" data-for="${esc(r.who)}">
      <span><b>${esc(r.id.toUpperCase())}</b> ${esc(title)}${targets.length > 1 ? `<small>${esc(assessmentLabel(bundle[r.who]))}</small>` : ""}</span>
      <span class="pill ${r.conflict ? "warning" : decisionTone[r.decision] || "warning"}">${esc(label)}</span>
      <span class="${owner ? "" : "unassigned"}">${esc(owner || "Unassigned")}</span>
      <span>${esc(r.review?.reviewer || "—")}</span>${icon("chev")}</button>`;
  });
  $("screen").innerHTML = `<section class="review-results">
    <div class="summary-head spread"><h2 tabindex="-1" id="queueheading">Remediation</h2>
      ${only ? `<button class="link" id="cleartarget">${esc(assessmentLabel(bundle[only]))} ${icon("close")}</button>` : ""}
    </div>
    ${tiles}
    <article class="panel remediation-list">${visible.length ? `<div class="list-row list-labels">
      <span>Control</span><span>Reason</span><span>Owner</span><span>Reviewer</span></div>${rows.join("")}` :
      `<p class="empty">${empty}</p>`}
    </article>
  </section>`;
  if (only) $("cleartarget").onclick = () => render({ ...reviewView, only: undefined });
  bindWorklist();
  $("queueheading").focus({ preventScroll: true });
}
