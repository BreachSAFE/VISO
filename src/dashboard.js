// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Use the selected framework of each assessment in this workspace only.
function showDashboard() {
  const assessments = Object.entries(bundle).filter(([, x]) => x.reviewId && x.framework);
  const archived = assessments.filter(([, x]) => x.archived);
  const items = assessments.filter(([, x]) => !x.archived)
    .map(([who, subject]) => {
      const c = subject.framework;
      const label = assessmentLabel(subject);
      const rows = activeRows(c).map(([id]) => controlResult(c, id, who));
      const { count, reviewed, pending, missing } = reviewTotals(rows);
      return { who, c, label, count, reviewed, pending, open: pending.length, missing, late: pending.filter(overdue).length };
    });
  const catalogs = availableCatalogs().map(c => {
    const rows = activeRows(c);
    return { c, count: rows.length, linked: hasInventoryChecks(c, rows) };
  }).filter(x => x.count);
  const supported = catalogs.filter(x => x.linked).length;
  const started = items.filter(x => x.reviewed).length;
  const pending = items.flatMap(x => x.pending).sort((a, b) => noOwner(b) - noOwner(a));
  const unassigned = pending.filter(noOwner).length;
  const cards = [
    ["frameworks", "OSCAL frameworks", catalogs.length, "", "shield",
      [supported, "with checks", "manual only"]],
    ["active", "Active assessments", items.length, "pass", "review",
      [started, "with decisions", "awaiting review"]],
    ["open", "Open follow-ups", pending.length, "warning", "repair",
      [unassigned, "unassigned", "assigned"]],
  ];
  const maxOpen = Math.max(1, ...items.map(x => x.open));
  const body = items.map(({c, label, reviewed, count, open, missing, late}, i) => {
    return `<div class="dash-row">
      <button class="dash-name" data-assessment="${i}"><strong>${esc(label)}</strong>
        <small>${esc([caption(c),c.scope].filter(Boolean).join(" · "))}</small></button>
      <button class="dash-value" data-assessment="${i}" aria-label="${reviewed} of ${count} reviewed · ${esc(label)}">
        <span><b>${num(reviewed)}</b> / ${num(count)}</span>${progressTrack(reviewed,count)}</button>
      <button class="dash-value" data-assessment="${i}" data-backlog aria-label="${num(open)} open · ${num(missing)} unassigned${late ? " · " + num(late) + " overdue" : ""} · ${esc(label)}" ${open ? "" : "disabled"}>
        <span>${num(open)} open${missing ? ` <b>· ${num(missing)} unassigned</b>` : ""}${late ? ` <strong class="late">· ${num(late)} overdue</strong>` : ""}</span>
        ${progressTrack(open-missing,maxOpen,missing)}</button>
      <button class="btn" data-archive="${i}" aria-label="Archive ${esc(label)}">Archive</button>
    </div>`;
  }).join("");
  $("screen").innerHTML = `<section id="dashboard">
    <div class="summary-head spread"><h2>Dashboard</h2>${items.length ? '<span class="muted">Open an assessment to export it before closing or reloading.</span>' : ""}</div>
    ${metricCards("kickoff", cards)}
    ${items.length ? `<article class="panel">
      <div class="dash-row dash-key"><h3>Assessment</h3><h3>Manually reviewed</h3><h3 title="Open items relative to the largest backlog in this tab">Follow-up</h3></div>${body}
    </article>` : `<article class="panel welcome-panel">${picker()}</article>`}
    ${archived.length ? `<details class="panel dash-archived">
      <summary>${icon("folder")}Archived (${num(archived.length)})${icon("chev")}</summary>
      ${archived.map(([who, subject]) => {
        const label = esc(assessmentLabel(subject));
        return `<div class="row spread"><strong>${label}</strong>
          <button class="btn" data-restore="${esc(who)}" aria-label="Restore ${label}">Restore</button></div>`;
      }).join("")}
    </details>` : ""}
  </section>`;
  if (!items.length) wirePicker();
  function openAssessment(who, backlog) {
    page = "report";
    target(who);
    openReviewPage(backlog ? "remediation" : "summary");
  }
  for (const button of $("dashboard").querySelectorAll("[data-assessment]"))
    button.onclick = () => openAssessment(items[button.dataset.assessment].who, button.hasAttribute("data-backlog"));
  for (const button of $("dashboard").querySelectorAll("[data-kickoff]")) button.onclick = () => {
    const action = button.dataset.kickoff;
    if (action === "frameworks") {
      const choices = [true, false].map(linked => {
        const rows = catalogs.filter(x => x.linked === linked).map(({c, count}) =>
          choiceRow(catalogKey(c), caption(c), collectionName(c) + " · " + num(count) + " " + controlNoun(c, count)));
        return rows.length ? choiceGroup(linked ? "With inventory checks" : "Manual review", rows.join("")) : "";
      });
      return choicePanel("Start an assessment", "Search frameworks", choices.join(""), startFromCatalog);
    }
    if (action === "open") {
      const rows = pending.map((r, i) => choiceRow(i, r.id.toUpperCase() + " · " + assessmentLabel(bundle[r.who]),
        [caption(bundle[r.who].framework), followUpReason(r), r.review?.remediationOwner || "Unassigned",
          overdue(r) && "Overdue", r.review?.dueDate].filter(Boolean).join(" · ")));
      return choicePanel("Open follow-ups", "Search controls, assessments or owners", rows.join(""), i => {
        const { who, id } = pending[i];
        openAssessment(who, true);
        reviewControl(applied, applied.controls.find(row => row[0] === id), who);
      });
    }
    const rows = items.map(({label, c, who, reviewed, count}) =>
      choiceRow(who, label, `${caption(c)} · ${num(reviewed)} of ${num(count)} reviewed`));
    choicePanel("Active assessments", "Search assessments", rows.join(""), who => openAssessment(who, false));
  };
  for (const button of $("dashboard").querySelectorAll("[data-archive]")) button.onclick = () => {
    const { who, label } = items[button.dataset.archive];
    panel("Archive assessment?", `<p>Move <strong>${esc(label)}</strong> to Archived?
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
