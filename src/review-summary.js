// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Keep the manual decision and the field result independent for each subject.
const needsFollowUp = decision => decision === "Needs evidence" || decision === "Not satisfied";
const noOwner = r => r.followUp && !r.review?.remediationOwner;
function controlResult(c, id, who) {
  const key = reviewKey(c, id, who);
  const review = reviews.get(key);
  const rules = rulesFor(c, id);
  const check = rules && evidenceCheck(id, rules, bundle[who].evaluation);
  const decision = review?.decision;
  const supported = check?.pass || Boolean(review?.attachments?.length);
  const gap = check?.pass === false;
  const conflict = gap && decision === satisfiedLabel;
  const followUp = decision !== "Out of scope" && (gap || needsFollowUp(decision));
  const status = decision || (check ? fieldStatus(check.pass) : "Unassessed");
  return { id, key, rules, check, review, supported, decision, status, gap, conflict, followUp };
}

// An inventory can support a review. Only the reviewer can complete it.
function reviewProgress(records) {
  const applicable = records.filter(r => r.decision !== "Out of scope");
  if (!applicable.length) return ["excluded", "Out of scope"];
  if (applicable.some(r => r.conflict || r.decision === "Not satisfied"))
    return ["attention", "Needs attention"];
  if (applicable.every(r => r.supported && r.decision === satisfiedLabel))
    return ["complete", "Reviewed with evidence"];
  if (applicable.some(r => r.supported)) return ["active", "Evidence available"];
  if (applicable.some(r => r.check || r.decision)) return ["pending", "Evidence needed"];
  return ["idle", "Not started"];
}

function reviewStep(destination) {
  const back = destination === "summary";
  const label = $(back ? "reviewsummary" : "reviewlink").textContent.trim();
  const arrow = icon("arrow");
  return `<button class="link review-step" data-page="${destination}">${back ? arrow + label : label + arrow}</button>`;
}

// Keep the current control list mounted. A normal return preserves group, search and pagination.
function reviewPages(c, targets, results, groups, groupProgress) {
  const controls = $("controlsview"), summary = $("summaryview");
  const download = document.querySelector('[data-act="export"]');
  const canReassess = !$("reassess").hidden;
  let drill;
  function show(open) {
    controls.hidden = open;
    summary.hidden = download.hidden = !open;
    markPage(open ? "summary" : inWorkbook ? "workbook" : page);
    $("reassess").hidden = open || !canReassess;
    if (open) {
      reviewSummary(c, targets, results, groups, groupProgress, filter => {
        drill = filter;
        history.back();
      });
      $("summarytitle").focus({ preventScroll: true });
      scrollTo({top: 0, behavior: "instant"});
    } else if (drill) {
      framework(drill.group ? { group: drill.group } : { drill });
      $("reviewquery").focus();
    } else controls.focus({ preventScroll: true });
  }
  controls.addEventListener("summary", () => {
    if (!summary.hidden) return;
    history.pushState({ summary: true }, "", "#summary");
    show(true);
  });
  window.onpopstate = e => {
    if (!controls.isConnected) return;
    if (dialog.open) dialog.close();
    show(Boolean(e.state?.summary));
  };
}

// Table filters never reduce the assessment scope. Reuse each predicate when
// drilling into the table so a new decision or reassessment updates the subset.
function reviewSummary(c, targets, results, groups, groupProgress, drillDown) {
  const actions = [];
  const sections = targets.map((who, index) => {
    const subject = bundle[who], rows = [...results.values()].map(records => records[index]);
    const files = rows.reduce((sum, r) => sum + (r.review?.attachments?.length || 0), 0);
    const name = assessmentLabel(subject);
    function metric(label, match, tone = "") {
      const count = rows.filter(match).length;
      const action = actions.push({ who, label, match }) - 1;
      return `<button class="choice ${count ? tone : ""}" data-metric="${action}" ${count ? "" : "disabled"}>
        ${esc(label)}<b>${num(count)} ${count ? icon("chev") : ""}</b></button>`;
    }
    const pending = rows.filter(r => r.followUp);
    const reviewed = rows.filter(r => r.decision).length;
    function progress(done, total) {
      return `<span class="review-track" aria-hidden="true"><i style="width:${100 * done / (total || 1)}%"></i></span>`;
    }
    function list(title, headings, items, kind) {
      if (!items.length) return "";
      return `<details class="panel ${kind}" ${matchMedia("(max-width:740px)").matches ? "" : "open"}>
        <summary>${title}<span class="badge">${num(items.length)}</span>${icon("chev")}</summary>
        <div class="list-row list-labels">${headings.map(h => `<span>${h}</span>`).join("")}</div>
        <div class="summary-items">${items.join("")}</div>
      </details>`;
    }
    const groupList = groups.map(g => {
      const [id,title,ids] = g, { reviewed, text } = groupProgress(g, index);
      const label = groupLabel(g);
      const action = actions.push({group:id}) - 1;
      return `<button class="list-row" data-metric="${action}" title="${esc(text)}" aria-label="${esc(text)}">
        <span class="group-name"><b>${esc(label)}</b>${label === title ? "" : esc(title)}</span>
        <span class="tally">${num(reviewed)} / ${num(ids.length)}${progress(reviewed, ids.length)}</span>
        ${icon("chev")}</button>`;
    });
    const remediation = pending.map(r => {
      const id = r.id.toUpperCase(), owner = r.review?.remediationOwner;
      const action = actions.push({who, label:id, match:x => x.key === r.key}) - 1;
      return `<button class="list-row" data-metric="${action}">
        <b>${esc(id)}</b><span class="pill ${r.conflict ? "warning" : decisionTone[r.decision] || "warning"}">${esc(r.conflict ? "Conflict" : r.status)}</span>
        <span class="${owner ? "" : "unassigned"}">${esc(owner || "Unassigned")}</span>
        <span>${esc(r.review?.reviewer || "—")}</span>${icon("chev")}</button>`;
    });
    const heading = [targets.length > 1 && name,c.scope,files && quantity(files,"attached file")].filter(Boolean).join(" · ");
    const totals = `${num(reviewed)} of ${num(rows.length)} manually reviewed`;
    return `<section class="review-results">
      <div class="summary-head row spread">
        <div>${index === 0 ? '<h2 id="summarytitle" tabindex="-1">Review summary</h2>' : ""}${heading ? `<span class="muted">${esc(heading)}</span>` : ""}</div>
        <div class="summary-total">${totals}${progress(reviewed,rows.length)}${index === 0 ? reviewStep(page) : ""}</div>
      </div>
      ${reviewed ? `<div class="panel decision-strip">
        ${[satisfiedLabel,...decisions.filter(d=>d!==satisfiedLabel)].map(d => metric(d,r=>r.decision===d,decisionTone[d])).join("")}
      </div>` : ""}
      <section class="panel backlog"><h3>Review backlog</h3>
          ${metric("Unreviewed", r => !r.decision)}
          ${metric("Needs follow-up", r => r.followUp, "warning")}
          ${metric("Without a remediation owner", noOwner, "warning")}
          ${rows.some(r=>r.conflict) ? metric("Satisfied with an evidence gap",r=>r.conflict,"error") : ""}
      </section>
      <div class="summary-grid summary-lists">
        ${list("Framework progress",["Group","Reviewed"],groupList,"group-list")}
        ${list("Remediation",["Control","Decision","Owner","Reviewer"],remediation,"remediation-list")}
      </div>
    </section>`;
  });
  const host = $("summaryview");
  host.innerHTML = `<div class="print-only">${esc(caption(c))} · ${esc(targets.map(w => assessmentLabel(bundle[w])).join(" / "))}</div>
    ${sections.join("")}
    <div class="row endnote">${icon("info")}<span>Export your draft before closing this tab.</span></div>`;
  for (const button of host.querySelectorAll("[data-metric]"))
    button.onclick = () => drillDown(actions[button.dataset.metric]);
}
