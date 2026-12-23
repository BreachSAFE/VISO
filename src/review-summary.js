// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const decisionTone = {
  "Satisfied": "pass", "Not satisfied": "error", "Needs evidence": "warning", "Out of scope": "other",
};
const decisions = Object.keys(decisionTone);
const outcomes = Object.fromEntries(decisions.map(d => [d, d]));
const satisfiedLabel = outcomes.Satisfied;
const stepOutcomes = { "": "Unreviewed", ...outcomes };
const needsFollowUp = d => d === "Needs evidence" || d === "Not satisfied";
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
  const supported = Boolean(review?.attachments?.length || individualChecks(check).some(r => r.pass));
  const followUp = decision !== "Out of scope" && (gap || needsFollowUp(decision));
  const unassigned = followUp && !review?.remediationOwner;
  const status = decision || (check ? fieldStatus(check.pass) : "Unassessed");
  return { key, rules, check, review, decision, status, gap, conflict, followUp, unassigned, reviewRequired, supported };
}

// A group and a comparison use the same priority as a single control.
// Exclusions close a review without earning a green evidence marker.
const progressLabels = {
  idle: "Not started", active: "In progress", complete: "Complete", attention: "Needs attention",
};
const reviewOrder = [
  ["attention", rows => rows.some(r => r.reviewRequired)],
  ["attention", rows => rows.some(r => r.decision === "Not satisfied")],
  ["active", rows => rows.some(r => r.decision === "Needs evidence")],
  ["active", rows => rows.some(r => r.check || r.decision) &&
    !rows.every(r => r.decision === satisfiedLabel && r.supported)],
  ["idle", rows => rows.some(r => !r.decision)],
  ["complete", rows => rows.length],
  ["excluded", () => true],
];
function reviewProgress(records) {
  const applicable = records.filter(r => r.decision !== "Out of scope");
  const priority = reviewOrder.findIndex(([, matches]) => matches(applicable));
  const marker = reviewOrder[priority][0];
  const state = marker === "excluded" ? "complete" : marker;
  const label = marker === "excluded" ? "Out of scope" : progressLabels[state];
  return { priority, marker, state, label };
}

// Table filters never reduce the assessment scope. Reuse each predicate when
// drilling into the table so a new decision or reassessment updates the subset.
function reviewSummary(c, targets, results, groups, reviewedCount, controls) {
  const actions = [];
  const sections = targets.map((who, index) => {
    const subject = bundle[who], rows = [...results.values()].map(records => records[index]);
    const checks = rows.flatMap(row => individualChecks(row.check));
    const files = rows.reduce((sum, r) => sum + (r.review?.attachments?.length || 0), 0);
    const name = assessmentLabel(subject);
    function metric(label, match, tone = "") {
      const count = rows.filter(match).length;
      const action = actions.push({ who, label, match }) - 1;
      return `<button class="choice ${count ? tone : ""}" data-metric="${action}" ${count ? "" : "disabled"}>
        ${esc(label)}<b>${num(count)} ${count ? icon("chev") : ""}</b></button>`;
    }
    const reviewed = rows.filter(r => r.decision).length;
    return `<section class="panel review-results">
      <div class="summary-title"><h3>${esc(name)}</h3>
        <span>${num(reviewed)} of ${num(rows.length)} manually reviewed · ${quantity(files, "attached file")}</span></div>
      <div class="summary-grid"><div><h4>Follow-up</h4>
      ${metric("Review required", r => r.reviewRequired, "attention")}
      ${rows.some(r => r.conflict) ? metric("Satisfied with an evidence gap", r => r.conflict, "attention") : ""}
      ${metric("Controls needing follow-up", r => r.followUp)}
      ${metric("Without a remediation owner", r => r.unassigned)}
      </div><div><h4>Manual decisions</h4>
      ${metric("Unreviewed", r => !r.decision)}
      ${decisions.map(d => metric(d, r => r.decision === d)).join("")}
      </div><div><h4>Inventory evidence</h4>
      ${checks.length ? `<p>${checks.filter(r => r.pass).length} of ${quantity(checks.length, "field check")} passed</p>
        ${metric("Controls with inventory results", r => r.check)}
        ${metric("Fields present", r => r.check?.pass)}
        ${metric("Controls with evidence gaps", r => r.gap, "attention")}
        ${metric("No inventory result", r => !r.check)}` :
        `<p>${esc(subject.evaluation?.error || (subject.cbom ? "No linked inventory results in this scope." : "No inventory supplied."))}</p>`}
      </div></div>
    </section>`;
  });
  const back = $("reviewsummary");
  back.classList.add("summary-back");
  back.innerHTML = `${icon("chev")} Controls`;
  back.onclick = () => controls();
  $("reassess").hidden = true;
  document.querySelector('[data-act="export"]').hidden = false;
  const screen = $("screen");
  screen.innerHTML = `<div class="summary-page">
    <section class="overview"><div>
      <div class="kicker">${scfName(c) ? "SCF development copy · " : ""}${esc(caption(c))}${c.scope ? " · " + esc(c.scope) : ""}</div>
      <h2 tabindex="-1">Review summary</h2>
      <div class="hint">${num(results.size)} in scope · Inventory checks and manual decisions are counted separately.</div>
    </div><div class="summary">
      <strong>${num(reviewedCount)} of ${num(results.size)} manually reviewed${targets.length > 1 ? " for both" : ""}</strong>
      <div class="meter" aria-hidden="true"><i class="coveragebar" style="width:${100 * reviewedCount / (results.size || 1)}%"></i></div>
      ${num(results.size - reviewedCount)} remaining
    </div></section>
    ${sections.join("")}
    ${groups.length ? `<section class="panel summary-groups"><h3>Framework progress</h3>
      ${groups.map((g, i) => `<button class="choice" data-summary-group="${i}" data-progress="${g.marker}" title="${esc(g.text)}">
        <b><i aria-hidden="true"></i>${esc(g.name)}</b><div>${esc(g.title)}</div>
        <div>${esc(g.label)}</div><div>${num(g.supported)} with evidence</div>
        <div>${num(g.reviewed)} / ${num(g.ids.size)} reviewed</div>${icon("chev")}</button>`).join("")}
      </section>` : ""}
    </div>`;
  screen.querySelector("h2").focus({ preventScroll: true });
  scrollTo(0, 0);
  for (const button of screen.querySelectorAll("[data-metric]"))
    button.onclick = () => controls({ drill: actions[button.dataset.metric] });
  for (const button of screen.querySelectorAll("[data-summary-group]"))
    button.onclick = () => controls({ group: groups[button.dataset.summaryGroup].id });
}
