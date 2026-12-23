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
  const check = evidenceCheck(c, id, who);
  const review = reviews.get(key);
  const decision = review?.decision;
  const gap = check?.pass === false;
  const conflict = hasConflict(check, decision);
  const reviewRequired = gap && (!decision || conflict);
  const supported = Boolean(review?.attachments?.length || individualChecks(check).some(r => r.pass));
  const followUp = decision !== "Out of scope" && (gap || needsFollowUp(decision));
  const unassigned = followUp && !review?.remediationOwner;
  const status = decision || (check ? fieldStatus(check.pass) : "Unassessed");
  return { key, check, review, decision, status, gap, conflict, followUp, unassigned, reviewRequired, supported };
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
function reviewSummary(c, targets, results) {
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
    return `<section class="review-results"><h3>${esc(name)}</h3>
      <p>${num(rows.length)} in scope · ${quantity(files, "attached file")}</p>
      <h4>Follow-up</h4>
      ${metric("Review required", r => r.reviewRequired, "attention")}
      ${rows.some(r => r.conflict) ? metric("Satisfied with an evidence gap", r => r.conflict, "attention") : ""}
      ${metric("Controls needing follow-up", r => r.followUp)}
      ${metric("Without a remediation owner", r => r.unassigned)}
      <h4>Manual decisions</h4>
      ${metric("Unreviewed", r => !r.decision)}
      ${decisions.map(d => metric(d, r => r.decision === d)).join("")}
      <h4>Inventory evidence</h4>
      ${checks.length ? `<p>${checks.filter(r => r.pass).length} of ${quantity(checks.length, "field check")} passed</p>
        ${metric("Controls with inventory results", r => r.check)}
        ${metric("Fields present", r => r.check?.pass)}
        ${metric("Controls with evidence gaps", r => r.gap, "attention")}
        ${metric("No inventory result", r => !r.check)}` :
        `<p>${esc(subject.evaluation?.error || (subject.cbom ? "No linked inventory results in this scope." : "No inventory supplied."))}</p>`}
    </section>`;
  });
  panel("Review summary", `${scfName(c) ? '<div class="kicker">SCF development copy</div>' : ""}<h2>${esc(caption(c))}${c.scope ? " · " + esc(c.scope) : ""}</h2><p>Version ${esc(c.version)}</p>
    ${sections.join("")}
    <p class="sub">The draft includes decisions and owners. OSCAL results cover inventory checks only.</p>
    <div class="row spread"><button class="link" data-act="close">Return to controls</button>
      <button class="btn primary" id="summaryexport">${icon("download")}Export</button></div>`);
  $("summaryexport").onclick = exportReview;
  for (const button of $("dcontent").querySelectorAll("[data-metric]")) {
    button.onclick = () => {
      dialog.close();
      framework({ drill: actions[button.dataset.metric] });
      $("reviewquery").focus();
    };
  }
}
