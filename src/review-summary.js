// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
const decisionTone = {
  "Satisfied": "pass", "Not satisfied": "error", "Needs evidence": "warning", "Out of scope": "other",
};
const decisions = Object.keys(decisionTone);
const summaryDecisions = decisions.slice()
  .sort((a, b) => palette.indexOf(decisionTone[a]) - palette.indexOf(decisionTone[b]));
const outcomes = Object.fromEntries(decisions.map(d => [d, d]));
const satisfiedLabel = outcomes.Satisfied;
const stepOutcomes = { "": "Unreviewed", ...outcomes };
const needsFollowUp = d => d === "Needs evidence" || d === "Not satisfied";
const requiresFollowUp = (decision, gap) => decision !== "Out of scope" && (gap || needsFollowUp(decision));
const fieldStatus = pass => pass ? "Fields present" : "Evidence gap";
const hasConflict = (check, decision) => check?.pass === false && decision === satisfiedLabel;
// Keep the manual decision and the field result independent for each subject.
function controlResult(c, id, who) {
  const key = reviewKey(c, id, who);
  const rules = rulesFor(c, id);
  const check = rules && evidenceCheck(id, rules, bundle[who].evaluation);
  const review = reviews.get(key);
  const decision = review?.decision;
  const gap = check?.pass === false;
  const conflict = hasConflict(check, decision);
  const reviewRequired = gap && (!decision || conflict);
  const supported = Boolean(review?.attachments?.length || check);
  const followUp = requiresFollowUp(decision, gap);
  const unassigned = followUp && !review?.remediationOwner;
  const status = decision || (check ? fieldStatus(check.pass) : "Unassessed");
  return { id, who, key, rules, check, review, decision, status, gap, conflict, followUp, unassigned, reviewRequired, supported };
}

// A group and a comparison use the same priority as a single control.
// Exclusions close a review without earning a green evidence marker.
const reviewStates = {
  idle: { label: "Not started", tone: "", icon: "grid" },
  active: { label: "In progress", tone: "warning", icon: "review" },
  attention: { label: "Needs attention", tone: "error" },
  complete: { label: "Complete", tone: "pass" },
};
const reviewOrder = [
  ["attention", rows => rows.some(r => r.reviewRequired)],
  ["attention", rows => rows.some(r => r.decision === "Not satisfied")],
  ["active", rows => rows.some(r => r.decision === "Needs evidence")],
  ["active", (rows, all) => all.some(r => r.check || r.decision) &&
    !rows.every(r => r.decision === satisfiedLabel)],
  ["idle", rows => rows.some(r => !r.decision)],
  ["complete", rows => rows.length],
  ["excluded", () => true],
];
function reviewProgress(records) {
  const applicable = records.filter(r => r.decision !== "Out of scope");
  const priority = reviewOrder.findIndex(([, matches]) => matches(applicable, records));
  const marker = reviewOrder[priority][0];
  const state = marker === "excluded" ? "complete" : marker;
  const label = marker === "excluded" ? "Out of scope" : reviewStates[state].label;
  return { priority, marker, state, label };
}

const byPriority = (a, b) => a.priority - b.priority;
const allReviewed = rows => rows.every(r => r.decision);
function groupProgress(group, results, index) {
  const [id, title, ids] = group;
  const rows = ids.map(key => index === undefined ? results.get(key) : [results.get(key)[index]]);
  const progress = reviewProgress(rows.flat());
  const reviewed = rows.filter(allReviewed).length;
  const supported = rows.filter(records => records.some(r => r.supported && r.decision !== "Out of scope")).length;
  const text = `${title} · ${progress.label} · ${num(supported)} with evidence · ${num(reviewed)} of ${num(ids.length)} manually reviewed`;
  return { id, name: groupLabel(group), title, ids: new Set(ids), text, reviewed, supported, ...progress };
}
const followUpFilter = { label: "Needs follow-up", match: r => r.followUp };
const conflictFilter = r => r.conflict;
const conflictLabel = "Evidence conflict";
const followUpReason = r => r.conflict ? conflictLabel : r.status;
const unassignedOwner = r => r.unassigned;
function reviewTotals(rows) {
  const pending = rows.filter(followUpFilter.match);
  return { count: rows.length, reviewed: rows.filter(r => r.decision).length, pending,
    missing: pending.filter(unassignedOwner).length };
}
function progressTrack(value, total, extra = 0) {
  const segment = n => `<i style="width:${100 * n / (total || 1)}%"></i>`;
  return `<span class="review-track" aria-hidden="true">${segment(value)}${extra ? segment(extra) : ""}</span>`;
}

// Table filters never reduce the assessment scope. Reuse each predicate when
// drilling into the table so a new decision or reassessment updates the subset.
function reviewSummary(c, targets, results, groups) {
  const actions = [];
  const navigateTo = view => actions.push(view) - 1;
  const sections = targets.map((who, index) => {
    const subject = bundle[who], rows = [...results.values()].map(records => records[index]);
    const checks = rows.flatMap(row => individualChecks(row.check));
    const passed = checks.filter(r => r.pass).length;
    const checkTone = passed === checks.length ? "pass" : "warning";
    const files = evidenceRegister(subject, rows).size;
    const name = assessmentLabel(subject);
    const drill = (label, match) => navigateTo({ drill: { who, label, match } });
    function metric(label, match, tone = "", count = rows.filter(match).length) {
      const action = match === followUpFilter.match || match === unassignedOwner
        ? navigateTo({ ...reviewView, section: "remediation", bucket: match === unassignedOwner ? "owner" : "", only: targets.length > 1 ? who : undefined })
        : drill(label, match);
      return `<button class="choice ${count ? tone : ""}" data-metric="${action}" ${count ? "" : "disabled"}>
        ${esc(label)}<b>${num(count)} ${count ? icon("chev") : ""}</b></button>`;
    }
    const { pending, reviewed, missing } = reviewTotals(rows);
    const conflicts = pending.filter(conflictFilter).length;
    const tiles = summaryDecisions.map(label => {
      const match = r => r.decision === label;
      const note = label === satisfiedLabel && conflicts ? num(conflicts) + " with gaps" : "";
      return [drill(label, match), label, rows.filter(match).length, decisionTone[label], null, null, note];
    });
    function groupTable(items) {
      if (!items.length) return "";
      return `<details class="panel group-list" ${matchMedia("(max-width:740px)").matches ? "" : "open"}>
        <summary>Framework progress<span class="badge">${num(items.length)}</span>${icon("chev")}</summary>
        <div class="list-row list-labels"><span>Group</span><span>Status</span><span>Reviewed</span></div>
        ${items.slice(0,5).join("")}
        ${items.length > 5 ? `<details><summary>${icon("chev")}${num(items.length-5)} more</summary>${items.slice(5).join("")}</details>` : ""}
      </details>`;
    }
    const groupList = groups.map(g => {
      const { id, title, ids, name: label, reviewed, supported, text, marker, label: status } = targets.length === 1 ? g :
        groupProgress([g.id, g.title, [...g.ids]], results, index);
      const action = navigateTo({ group: id });
      const signal = marker === "active" && !reviewed && supported ? num(supported) + " with evidence" : status;
      return `<button class="list-row" data-metric="${action}" title="${esc(text)}" aria-label="${esc(text)}">
        <span class="group-name"><b>${esc(label)}</b>${label === title ? "" : esc(title)}</span>
        <span class="pill" data-progress="${marker}"><i aria-hidden="true"></i>${esc(signal)}</span>
        <span class="tally">${num(reviewed)} / ${num(ids.size)}${progressTrack(reviewed, ids.size)}</span>
        ${icon("chev")}</button>`;
    });
    const heading = [targets.length > 1 && name,c.scope,files && quantity(files,"attached file")].filter(Boolean).join(" · ");
    const totals = `${num(reviewed)} of ${num(rows.length)} manually reviewed`;
    return `<section class="review-results">
      <div class="summary-head row spread">
        <div>${index === 0 ? '<h2 id="summarytitle" tabindex="-1">Review summary</h2>' : ""}${heading ? `<span class="muted">${esc(heading)}</span>` : ""}</div>
        <div class="summary-total">${totals}${progressTrack(reviewed,rows.length)}</div>
        ${conflicts ? metric("Satisfied with an evidence gap", conflictFilter, "error", conflicts) : ""}
      </div>
      ${metricTiles("metric", tiles)}
      <section class="panel backlog"><h3>Review status</h3>
          ${metric("Unreviewed", r => !r.decision)}
          ${metric(followUpFilter.label, followUpFilter.match, "warning", pending.length)}
          ${metric("Without a remediation owner", unassignedOwner, "warning", missing)}
      </section>
      ${checks.length ? `<details class="panel inventory-summary">
        <summary>Inventory evidence
          <span class="pill ${checkTone}">
            ${icon(resultIcons[checkTone])}${num(passed)} of ${quantity(checks.length, "field check")} passed
          </span>${icon("chev")}</summary>
        ${metric("Controls with inventory results", r => r.check)}
        ${metric("Fields present", r => r.check?.pass, "pass")}
        ${metric("Controls with evidence gaps", r => r.gap, "warning")}
        ${metric("No inventory result", r => !r.check)}
        ${rows.some(r => r.reviewRequired) ? metric("Review required", r => r.reviewRequired, "error") : ""}
      </details>` : `<p class="sub">${esc(subject.evaluation?.error || (subject.cbom ? "No linked inventory results in this scope." : "No inventory supplied."))}</p>`}
      <div class="summary-lists">${groupTable(groupList)}</div>
    </section>`;
  });
  const host = $("screen");
  host.innerHTML = `<div id="summaryview" class="summary-page">
    <div class="print-only">${esc(caption(c))} · ${esc(targets.map(w => assessmentLabel(bundle[w])).join(" / "))}</div>
    ${sections.join("")}
    <div class="row endnote">${icon("info")}<span>Export your work before closing or reloading this tab.</span></div>
  </div>`;
  $("summarytitle").focus({ preventScroll: true });
  for (const button of host.querySelectorAll("[data-metric]")) button.onclick = () => {
    render(actions[button.dataset.metric]);
    $("reviewquery")?.focus({ preventScroll: true });
    scrollTo(0, 0);
  };
}
