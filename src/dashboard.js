// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Share the same filter UI and predicates for counts and visible rows.
function worklist(items, filters) {
  const groups = new Map(filters.map(([key,,,match]) => [key, match ? items.filter(match) : items]));
  const selected = reviewView.bucket || "";
  return {
    tiles: metricTiles("bucket", filters.map(([key, label, tone, , glyph]) =>
      [key, label, groups.get(key).length, tone, glyph]), selected),
    visible: groups.get(selected) ?? items,
  };
}
function bindWorklist() {
  for (const tile of $("screen").querySelectorAll("[data-bucket]")) tile.onclick = () => {
    const value = tile.dataset.bucket;
    render({ ...reviewView, bucket: value === reviewView.bucket ? "" : value });
    $("screen").querySelector('[data-bucket][aria-pressed="true"]').focus({preventScroll:true});
  };
}

// Due through the end of the local calendar day. Only applied to open items.
const overdue = r => r.review?.dueDate && Date.parse(r.review.dueDate + "T00:00") < new Date().setHours(0, 0, 0, 0);

// Count assessments once. Each tracked framework owns its decisions and backlog.
function showDashboard() {
  const entries = Object.entries(bundle);
  const assessments = entries.filter(([, x]) => x.tracked);
  const reports = entries.filter(([, x]) => x.assessmentUuid);
  const archived = assessments.filter(([, x]) => x.archived);
  const active = assessments.filter(([, x]) => !x.archived);
  const items = active.flatMap(([who, subject]) =>
    [...subject.tracked.values()].map(c => {
      const rows = activeRows(c).map(([id]) => controlResult(c, id, who));
      return { who, subject, c, ...reviewTotals(rows) };
    }));
  const reviewedCount = new Set(items.filter(x => x.reviewed).map(x => x.who)).size;
  const maxOpen = Math.max(1, ...items.map(x => x.pending.length));
  const frameworks = availableCatalogs().map(c => ({ c, linked: hasInventoryChecks(c) }));
  const pending = items.flatMap(({ c, pending }) => pending.map(r => ({ ...r, c }))).sort((a,b) =>
    Number(Boolean(overdue(b))) - Number(Boolean(overdue(a))) || Number(b.unassigned) - Number(a.unassigned));
  const late = pending.filter(overdue).length, conflicts = pending.filter(conflictFilter).length;
  const tiles = metricTiles("overview", [
    ["frameworks", "Available frameworks", frameworks.length, "", "book",
      [frameworks.filter(x => x.linked).length, "with checks", "manual only"]],
    ["assessments", "Active assessments", active.length, "pass", "review",
      [reviewedCount, "with decisions", "awaiting review"]],
    ["pending", "Open follow-ups", pending.length, "warning", "alert",
      [pending.filter(unassignedOwner).length, "unassigned", "assigned"]],
  ]);
  const body = items.map(({subject, c, reviewed, count, pending, missing}, i) => {
    const open = pending.length, late = pending.filter(overdue).length;
    const name = esc(assessmentLabel(subject));
    return `<div class="dash-row">
      <button class="dash-name" data-assessment="${i}"><strong>${name}</strong>
        <small>${esc([caption(c),c.scope].filter(Boolean).join(" · "))}</small></button>
      <button class="dash-value" data-assessment="${i}" aria-label="${reviewed} of ${count} reviewed · ${name}">
        <span><b>${num(reviewed)}</b> / ${num(count)}</span>${progressTrack(reviewed,count)}</button>
      <button class="dash-value" data-assessment="${i}" data-backlog aria-label="${num(open)} open · ${num(missing)} unassigned · ${num(late)} overdue · ${name}" ${open ? "" : "disabled"}>
        <span>${num(open)} open${missing ? ` <b>· ${num(missing)} unassigned</b>` : ""}${late ? ` <b class="late">· ${num(late)} overdue</b>` : ""}</span>
        ${progressTrack(open-missing,maxOpen,missing)}</button>
      <button class="iconbtn" data-archive="${i}" title="Archive in this tab" aria-label="Archive ${name}">${icon("archive")}</button>
    </div>`;
  }).join("");
  $("screen").innerHTML = `<section id="dashboard">
    <div class="summary-head"><h2>Dashboard</h2>
      ${late ? `<span class="pill error">${num(late)} overdue</span>` : ""}
      ${conflicts ? `<span class="pill warning">${quantity(conflicts,"evidence conflict")}</span>` : ""}
    </div>
    ${tiles}
    ${items.length ? `<article class="panel">
      <div class="dash-row dash-key"><h3>Assessment${items.length > active.length ? " · by framework" : ""}</h3><h3>Manually reviewed</h3><h3 title="Open items relative to the largest backlog in this tab">Remediation</h3></div>${body}
    </article><div class="row endnote">${icon("info")}<span>Open each assessment and choose Export before closing or reloading this tab.</span></div>` : archived.length || reports.length ? "" : '<p class="panel">No assessments in this tab. Choose <b>New</b> to start or open a saved assessment.</p>'}
    ${reports.length ? `<article class="panel rules">
      <div class="panelhead"><h3>Imported reports</h3><p class="sub">Read-only · Open a report to inspect its findings and risks.</p></div>
      ${reports.map(([who, source]) => {
        const report = source.packs.imported.parsed;
        return `<button class="choice" data-target="${esc(who)}"><div>${esc(source.name)}
          <span>${quantity(report.fcount, "finding")} · ${quantity(report.risks, "risk")} · ${esc(source.hash.slice(0, 12))}</span></div>${icon("chev")}</button>`;
      }).join("")}</article>` : ""}
    ${archived.length ? `<details class="panel archived" ${items.length ? "" : "open"}>
      <summary>Archived in this tab (${num(archived.length)})</summary>
      <p class="sub">Restore and export any work you need before closing or reloading this tab.</p>
      ${archived.map(([id, x]) => `<button class="choice" data-restore="${esc(id)}"><div>${esc(assessmentLabel(x))}<span>${esc([...x.tracked.values()].map(caption).join(" · "))}</span></div><b>Restore</b></button>`).join("")}
    </details>` : ""}
  </section>`;
  function bindPicker(key, title, placeholder, records, describe, choose) {
    $("dashboard").querySelector(`[data-overview="${key}"]`).onclick = () =>
      choicePanel(title, placeholder, records.map((r,i) => choiceRow(i, ...describe(r))).join(""), i => choose(records[i]));
  }
  bindPicker("frameworks", "Choose a framework", "Search frameworks", frameworks,
    ({c, linked}) => [caption(c), num(activeRows(c).length) + " controls · " + inventoryCoverage(linked)],
    ({c}) => startFromCatalog(c));
  bindPicker("assessments", "Resume assessment", "Search assessments", items,
    x => [assessmentLabel(x.subject), `${caption(x.c)} · ${num(x.reviewed)} of ${num(x.count)} reviewed`],
    x => target(x.who, { section: "summary" }, x.c));
  bindPicker("pending", "Open follow-ups", "Search control, assessment or owner", pending,
    r => [r.id.toUpperCase() + " · " + assessmentLabel(bundle[r.who]), [caption(r.c), followUpReason(r), r.review?.remediationOwner || "Unassigned", overdue(r) && "Overdue", r.review?.dueDate].filter(Boolean).join(" · ")],
    r => {
      target(r.who, { section: "remediation" }, r.c);
      reviewControl(applied, activeRows(applied).find(([id]) => id === r.id), r.who);
    });
  function archive(who, hidden) {
    bundle[who].archived = hidden;
    if (hidden && who === t) selectSubject(items.find(item => item.who !== who)?.who || "");
    if (!hidden && !bundle[t]) selectSubject(who);
    render();
  }
  for (const button of $("dashboard").querySelectorAll("[data-archive]")) button.onclick = () => {
    const { who, subject } = items[button.dataset.archive];
    panel("Archive assessment?", `<h3>${esc(assessmentLabel(subject))}</h3>
      <p>${subject.tracked.size > 1 ? `This archives all ${subject.tracked.size} frameworks. ` : ""}You can restore this assessment from Archived in this tab. Closing or reloading the tab clears it, including attachments.</p>
      <div class="row"><button class="btn" data-act="close">Cancel</button>
      <button class="btn primary" id="confirmarchive">Archive in this tab</button></div>`);
    $("confirmarchive").onclick = () => { dialog.close(); archive(who, true); };
  };
  for (const button of $("dashboard").querySelectorAll("[data-restore]"))
    button.onclick = () => archive(button.dataset.restore, false);
  for (const button of $("dashboard").querySelectorAll("[data-assessment]")) button.onclick = () => {
    const { who, c } = items[button.dataset.assessment];
    const backlog = button.hasAttribute("data-backlog");
    target(who, { section: backlog ? "remediation" : "summary" }, c);
    scrollTo(0, 0);
  };
}

// View the same subject/control records as Controls. Edits use its drawer and save path.
function showRemediation(c, targets, pending) {
  const { only, reason = "" } = reviewView;
  const open = only ? pending.filter(r => r.who === only) : pending;
  const reasons = [...summaryDecisions.filter(needsFollowUp), fieldStatus(false), conflictLabel];
  const { tiles, visible: queue } = worklist(open, [
    ["", "Open items"],
    ["overdue", "Overdue", "error", overdue, "calendar"],
    ["owner", "Unassigned", "warning", unassignedOwner, "review"],
    ["conflict", "Evidence conflicts", "info", conflictFilter, "alert"],
  ]);
  // The cards choose a queue. Narrow that queue by reason without losing it.
  const matches = label => queue.filter(r => followUpReason(r) === label);
  const visible = reason ? matches(reason) : queue;
  const choices = Object.fromEntries(reasons.map(label => [label, `${label} (${num(matches(label).length)})`]));
  const byId = new Map(c.controls.map(([id, title], index) => [id, { title, index }]));
  const empty = !open.length ? "No open items. Evidence gaps, Needs evidence and Not satisfied decisions appear here."
    : queue.length && reason ? "No items in this view match the selected reason."
    : reviewView.bucket === "overdue" ? "No overdue items."
    : reviewView.bucket === "owner" ? "All open items have an owner." : "No matching open items.";
  const rows = visible.map(r => {
    const { title, index } = byId.get(r.id);
    const owner = r.review?.remediationOwner;
    const label = followUpReason(r);
    return `<button class="list-row" data-review="${index}" data-for="${esc(r.who)}">
      <span><b>${esc(r.id.toUpperCase())}</b> ${esc(title)}${targets.length > 1 ? `<small>${esc(assessmentLabel(bundle[r.who]))}</small>` : ""}</span>
      <span class="pill ${r.conflict ? "warning" : decisionTone[r.decision] || "warning"}">${esc(label)}</span>
      <span class="${owner ? "" : "unassigned"}">${esc(owner || "Unassigned")}</span>
      <span>${overdue(r) ? '<b class="late">Overdue</b>' : ""}${esc(r.review?.dueDate || "—")}</span>
      <span>${esc(r.review?.reviewer || "—")}</span>${icon("chev")}</button>`;
  });
  $("screen").innerHTML = `<section class="review-results">
    <div class="summary-head spread"><h2 tabindex="-1" id="queueheading">Remediation</h2>
      ${only ? `<button class="link" id="cleartarget">${esc(assessmentLabel(bundle[only]))} ${icon("close")}</button>` : ""}
      <select id="reason" class="libselect" aria-label="Filter by reason">${opts({"":"All reasons", ...choices}, reason)}</select>
    </div>
    ${tiles}
    <article class="panel remediation-list">${visible.length ? `<div class="list-row list-labels">
      <span>Control</span><span>Reason</span><span>Owner</span><span>Due date</span><span>Reviewer</span></div>${rows.join("")}` :
      `<p class="empty">${empty}</p>`}
    </article>
  </section>`;
  if (only) $("cleartarget").onclick = () => render({ ...reviewView, only: undefined });
  $("reason").onchange = e => {
    render({ ...reviewView, reason: e.target.value });
    $("reason").focus({preventScroll:true});
  };
  bindWorklist();
  // Keep the queue on the same subject when two assessments are compared.
  const order = targets.length === 1 || only ? visible.map(r => c.controls[byId.get(r.id).index]) : undefined;
  bindReviewRows(document.querySelector(".remediation-list"), order);
  $("queueheading").focus({ preventScroll: true });
}
