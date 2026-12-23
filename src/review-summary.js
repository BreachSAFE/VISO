// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Keep the manual decision and the field result independent for each subject.
const needsFollowUp = decision => decision === "Needs evidence" || decision === "Not satisfied";
const requiresFollowUp = (decision, gap) => decision !== "Out of scope" && (gap || needsFollowUp(decision));
// A due date remains current through the end of that local calendar day.
const overdue = r => r.followUp && r.review?.dueDate &&
  Date.parse(r.review.dueDate + "T00:00") < new Date().setHours(0, 0, 0, 0);
const noOwner = r => r.followUp && !r.review?.remediationOwner;
const followUpReason = r => r.conflict ? "Conflict" : r.status;
function controlResult(c, id, who) {
  const key = reviewKey(c, id, who);
  const review = reviews.get(key);
  const rules = rulesFor(c, id);
  const check = rules && evidenceCheck(id, rules, bundle[who].evaluation);
  const decision = review?.decision;
  const supported = individualChecks(check).some(r => r.pass) || Boolean(review?.attachments?.length);
  const gap = check?.pass === false;
  const conflict = gap && decision === satisfiedLabel;
  const followUp = requiresFollowUp(decision, gap);
  const status = decision || (check ? fieldStatus(check.pass) : "Unassessed");
  return { id, who, key, rules, check, review, supported, decision, status, gap, conflict, followUp };
}

// An inventory can support a review. Only the reviewer can complete it.
function reviewProgress(records) {
  const applicable = records.filter(r => r.decision !== "Out of scope");
  if (!applicable.length) return ["excluded", "Out of scope"];
  if (applicable.some(r => r.conflict || (!r.decision && r.gap) || r.decision === "Not satisfied"))
    return ["attention", "Needs attention"];
  if (applicable.every(r => r.supported && r.decision === satisfiedLabel))
    return ["complete", "Reviewed with evidence"];
  if (applicable.some(r => r.decision === "Needs evidence")) return ["pending", "Evidence needed"];
  if (applicable.some(r => r.supported)) return ["active", "Evidence available"];
  if (applicable.some(r => r.check || r.decision)) return ["pending", "Evidence needed"];
  return ["idle", "Not started"];
}

function reviewTotals(rows) {
  const pending = rows.filter(r => r.followUp);
  return { count: rows.length, reviewed: rows.filter(r => r.decision).length,
    pending, missing: pending.filter(noOwner).length };
}
function progressTrack(done, total, extra = 0) {
  const segment = n => `<i style="width:${100 * n / (total || 1)}%"></i>`;
  return `<span class="review-track" aria-hidden="true">${segment(done)}${extra ? segment(extra) : ""}</span>`;
}

// History identifies the local review. Never put evidence or subject names in the URL.
let restoringView = false;
function viewState(view, queueFilter) {
  const review = !inWorkbook && bundle[t]?.reviewId;
  return { view, queueFilter, review, catalog: review && applied && catalogKey(applied) };
}

window.addEventListener("popstate", ({ state }) => {
  if (!state?.view) return;
  if (dialog.open) dialog.close();
  const { view, review, catalog, queueFilter } = state;
  const section = ["report", "summary", "remediation"].includes(view);
  const leavingWorkbook = inWorkbook && view !== "workbook";
  if (leavingWorkbook) switchWorkspace();
  const savedFramework = section && review && availableCatalogs().find(c => catalogKey(c) === catalog);
  if (section && review && (!bundle[review] || bundle[review].archived || !savedFramework)) {
    navigate("dashboard");
    render();
    $("dashboard").querySelector(".summary-head").insertAdjacentHTML("afterend",
      '<p role="status">That assessment is unavailable. Choose an active assessment or restore an archived one.</p>');
    return;
  }
  restoringView = true;
  try {
    if (savedFramework && (leavingWorkbook || t !== review || !applied || catalogKey(applied) !== catalog)) {
      t = review;
      selectFramework(savedFramework);
      page = "report";
      render();
    } else if (!section || !$("controlsview")) {
      navigate(section ? "report" : view);
      render();
    }
    if (section) openReviewPage(view, queueFilter);
  } finally {
    restoringView = false;
  }
});

// Keep the controls mounted while switching review pages so filters and scroll survive.
function openReviewPage(view, queueFilter) {
  $("controlsview")?.dispatchEvent(new CustomEvent("view", { detail: { view, queueFilter } }));
}
function reviewPages(c, targets, results, groups, groupProgress) {
  const controls = $("controlsview"), summary = $("summaryview"), queue = $("remediationview");
  const { pending } = reviewTotals([...results.values()].flat());
  $("navtotal").textContent = pending.length ? num(pending.length) : "";
  function show({ view = "report", queueFilter }) {
    controls.hidden = view !== "report";
    summary.hidden = view !== "summary";
    queue.hidden = view !== "remediation";
    markPage(view === "report" ? (inWorkbook ? "workbook" : page) : view);
    if (!summary.hidden) {
      reviewSummary(c, targets, results, groups, groupProgress, filter => {
        if (filter.queue && targets.length === 1) return openReviewPage("remediation", filter.queue);
        framework(filter.group ? { group: filter.group } : { drill: filter });
        openReviewPage("report");
        $("reviewquery").focus({ preventScroll: true });
      });
    }
    if (!queue.hidden) remediation(c, targets, pending, queueFilter);
    else queue.replaceChildren();
    const focus = controls.hidden ? (summary.hidden ? queue : summary).querySelector("h2") : controls;
    focus.focus({ preventScroll: true });
    scrollTo({top:0, behavior:"instant"});
  }
  controls.addEventListener("view", e => {
    const { view } = e.detail;
    const route = view === "report" ? (inWorkbook ? "workbook" : page) : view;
    if (!restoringView && location.hash !== "#" + route)
      history.pushState(viewState(route, e.detail.queueFilter), "", "#" + route);
    show(e.detail);
  });
}

function remediation(c, targets, pending, selected = "all") {
  const host = $("remediationview");
  const filters = [
    ["all", "All open", "", () => true],
    ["overdue", "Overdue", "error", overdue, "calendar"],
    ...decisions.filter(needsFollowUp).map(d => [d, d, decisionTone[d], r => r.decision === d]),
    ["unassigned", "Unassigned", "warning", noOwner, "review"],
  ];
  const ids = new Map(c.controls.map(([id], i) => [id, i]));
  host.innerHTML = `<section class="review-results">
    <h2 tabindex="-1">Remediation</h2>
    ${metricCards("queue", filters.map(([key, label, tone, match, glyph]) =>
      [key, label, pending.filter(match).length, tone, glyph]), selected)}
    <div class="panel remediation-list">
      <div class="list-row list-labels"><span>Control</span><span>Reason</span><span>Owner</span><span>Due date</span><span>Reviewer</span></div>
      ${pending.map(r => {
        const i = ids.get(r.id), owner = r.review?.remediationOwner;
        const subject = targets.length > 1 ? esc(assessmentLabel(bundle[r.who])) + " · " : "";
        return `<button class="list-row" data-review="${i}" data-for="${esc(r.who)}">
          <span>${subject}<b>${esc(r.id.toUpperCase())}</b> ${esc(c.controls[i][1])}</span>
          <span class="pill ${r.conflict ? "warning" : decisionTone[r.decision] || "warning"}">${esc(followUpReason(r))}</span>
          <span class="${owner ? "" : "unassigned"}">${esc(owner || "Unassigned")}</span>
          <span>${overdue(r) ? '<strong class="late">Overdue</strong> ' : ""}${esc(r.review?.dueDate || "—")}</span>
          <span>${esc(r.review?.reviewer || "—")}</span>${icon("chev")}</button>`;
      }).join("")}
    </div>
    <p class="panel muted" role="status"></p>
  </section>`;
  const cards = host.querySelectorAll("[data-queue]");
  const rows = host.querySelectorAll("[data-review]");
  const empty = host.querySelector('[role="status"]');
  function filter(key) {
    const [, label, , match] = filters.find(([id]) => id === key);
    for (const b of cards) b.setAttribute("aria-pressed", b.dataset.queue === key);
    rows.forEach((row, i) => row.hidden = !match(pending[i]));
    empty.hidden = Boolean(host.querySelector("[data-review]:not([hidden])"));
    host.querySelector(".remediation-list").hidden = !empty.hidden;
    empty.textContent = key === "all" ? "No open items in this scope."
      : key === "overdue" ? "No overdue items in this scope."
      : key === "unassigned" ? "No unassigned items in this scope." : `No items marked “${label}”.`;
  }
  for (const b of cards) b.onclick = () => {
    filter(b.dataset.queue);
    history.replaceState(viewState("remediation", b.dataset.queue), "");
  };
  filter(selected);
}

// Table filters never reduce the assessment scope. Reuse each predicate when
// drilling into the table so a new decision updates the subset.
function reviewSummary(c, targets, results, groups, groupProgress, drillDown) {
  const actions = [];
  const sections = targets.map((who, index) => {
    const subject = bundle[who], rows = [...results.values()].map(records => records[index]);
    const files = rows.reduce((sum, r) => sum + (r.review?.attachments?.length || 0), 0);
    const name = assessmentLabel(subject);
    const { reviewed, pending, missing } = reviewTotals(rows);
    const actionFor = (label, match, queue) => actions.push({ who, label, match, queue }) - 1;
    function metric(label, count, match, tone, queue) {
      return `<button class="choice ${tone}" data-metric="${actionFor(label, match, queue)}" ${count ? "" : "disabled"}>
        ${esc(label)}<b>${num(count)} ${count ? icon("chev") : ""}</b></button>`;
    }
    const conflicts = pending.filter(r => r.conflict).length;
    const cards = decisions.map(label => {
      const match = r => r.decision === label;
      return [actionFor(label, match), label, rows.filter(match).length, decisionTone[label], label === "Out of scope" ? "missing" : undefined];
    });
    const groupList = groups.map(g => {
      const [id,title,ids] = g, { reviewed, text } = groupProgress(g, index);
      const label = groupLabel(g);
      const action = actions.push({group:id}) - 1;
      return `<button class="list-row" data-metric="${action}" title="${esc(text)}" aria-label="${esc(text)}">
        <span class="group-name"><b>${esc(label)}</b>${label === title ? "" : esc(title)}</span>
        <span class="tally">${num(reviewed)} / ${num(ids.length)}${progressTrack(reviewed, ids.length)}</span>
        ${icon("chev")}</button>`;
    });
    const heading = [targets.length > 1 && name,c.scope,files && quantity(files,"attached file")].filter(Boolean).join(" · ");
    const totals = `${num(reviewed)} of ${num(rows.length)} manually reviewed`;
    return `<section class="review-results">
      <div class="summary-head row spread">
        <div>${index === 0 ? '<h2 id="summarytitle" tabindex="-1">Review summary</h2>' : ""}${heading ? `<span class="muted">${esc(heading)}</span>` : ""}</div>
        <div class="summary-total">${totals}${progressTrack(reviewed,rows.length)}</div>
      </div>
      ${reviewed ? metricCards("metric", cards) : ""}
      <section class="panel backlog"><h3>Review backlog</h3>
        ${metric("Unreviewed", rows.length - reviewed, r => !r.decision, "info")}
        ${metric("Needs follow-up", pending.length, r => r.followUp, "warning", "all")}
        ${metric("Without a remediation owner", missing, noOwner, "warning", "unassigned")}
        ${conflicts ? metric("Satisfied with an evidence gap", conflicts, r => r.conflict, "error") : ""}
      </section>
      ${groupList.length ? `<details class="panel group-list" ${matchMedia("(max-width:740px)").matches ? "" : "open"}>
        <summary>Framework progress<span class="badge">${num(groupList.length)}</span>${icon("chev")}</summary>
        <div class="list-row list-labels"><span>Group</span><span>Reviewed</span></div>
        <div class="summary-items">${groupList.join("")}</div>
      </details>` : ""}
    </section>`;
  });
  const host = $("summaryview");
  host.innerHTML = `<div class="print-only">${esc(caption(c))} · ${esc(targets.map(w => assessmentLabel(bundle[w])).join(" / "))}</div>
    ${sections.join("")}
    <div class="row endnote">${icon("info")}<span>Export your draft before closing this tab.</span></div>`;
  for (const button of host.querySelectorAll("[data-metric]"))
    button.onclick = () => drillDown(actions[button.dataset.metric]);
}
