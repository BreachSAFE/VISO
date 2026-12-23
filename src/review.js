const isCsf = c => c.short === "NIST CSF 2.0";
const controlNoun = (c, count) => (isCsf(c) ? "outcome" : "control") + (count === 1 ? "" : "s");
const catalogKey = (c) =>
  isCsf(c) ? "csf-2" : "catalog-" + c.uuid + "@" + c.version;
const availableCatalogs = () => library.filter((c) => !c.historical);
let applied = availableCatalogs().find(
  (c) => catalogKey(c) === query.get("pack")
);
let reviews = new Map();
// Only link evidence through the selected catalog's explicit rule map.
function rulesFor(c, id) {
  const rules = scfName(c) ? reviewPolicy.rules :
    reviewPolicy.bindings.find(p => c.source?.startsWith(p.prefix))?.rules;
  if (rules && Object.hasOwn(rules, id)) return rules[id];
}
function manualEvidence(c, id) {
  if (scfName(c) && Object.hasOwn(reviewPolicy.requests, id))
    return reviewPolicy.requests[id];
}
function evidenceCheck(id, rules, evaluation) {
  if (!evaluation || !rules) return;
  const matches = [...evaluation.checks, ...(evaluation.supplemental || [])]
    .filter(r => Object.hasOwn(rules, r.id))
    .map(r => ({ ...r, control: id, steps: rules[r.id] }));
  if (matches.length < 2) return matches[0];
  const gaps = matches.filter(r => !r.pass).length;
  return {
    matches, control: id, pass: !gaps,
    summary: matches.map(r => r.summary).join(" · "),
    title: matches.map(r => r.title).join(" · "),
    steps: matches.flatMap(r => r.steps),
    detail: matches.map(r => r.detail).join(" "),
    objective: matches.map(r => r.objective).join(" "),
  };
}
const individualChecks = check => check?.matches || (check ? [check] : []);
function sourceId(who) {
  const source = bundle[who];
  return source?.hash || source?.reviewId || (uploaded(who) ? data(who).doc.uuid : "");
}
const reviewKey = (c, id, who) =>
  JSON.stringify([c.uuid, c.version, id, bundle[who].reviewId || sourceId(who)]);
function frameworkOptions(catalog) {
  return [...groupedCatalogs(availableCatalogs())].map(([label, catalogs]) =>
    `<optgroup label="${esc(label)}">${opts(
      Object.fromEntries(catalogs.map((c) => [catalogKey(c), caption(c)])),
      catalog ? catalogKey(catalog) : ""
    )}</optgroup>`
  ).join("");
}
function reportOptions() {
  if (bundle[t].reviewId) return {};
  return uploaded()
    ? {
        imported: current().native
          ? inventoryKind(reviewTargets()) + " evidence checks"
          : "Local OSCAL report",
      }
    : packs;
}
// The catalog in the library stays intact when a review selects a subset.
function scopedCatalog(c) {
  const selection = bundle[t]?.selection;
  return selection && c && catalogKey(selection) === catalogKey(c) ? selection : c;
}
function selectFramework(c) {
  applied = scopedCatalog(c);
  bundle[t].framework = applied;
}
function applyCatalog(c, selected) {
  if (c.historical) return;
  if (!bundle[t]) {
    openFiles({ catalog: c, selected });
    return;
  }
  selectFramework(c);
  selectedCatalog = library.find(item => catalogKey(item) === catalogKey(c)) || c;
  page = "report";
  render();
  scrollTo(0, 0);
  if (selected) reviewControl(c, selected, t);
}
function activeRows(c) {
  return c.controls.filter((r) => !r[2]);
}
const fieldStatus = pass => pass ? "Fields present" : "Evidence gap";
function reviewTargets() {
  return page === "compare" ? peers() : [t];
}
function linkedControls(c, targets) {
  return activeRows(c).filter(([id]) => {
    const rules = rulesFor(c, id);
    return rules && targets.some(w => evidenceCheck(id, rules, bundle[w].evaluation));
  });
}
const decisionTone = {
  "Not satisfied": "error", "Needs evidence": "warning", Satisfied: "pass", "Out of scope": "neutral",
};
const decisions = Object.keys(decisionTone);
const outcomes = Object.fromEntries(decisions.map(value => [value, value]));
const { Satisfied: satisfiedLabel, ...otherOutcomes } = outcomes;
function framework({ query = "", group = "", offset = 0, drill, subset = "all" } = {}) {
  const c = applied,
    all = activeRows(c),
    targets = reviewTargets();
  const noun = controlNoun(c);
  const sources = targets.filter((w) => bundle[w].cbom);
  const kind = inventoryKind(sources);
  // One result per in-scope control and target, in displayed target order.
  const results = new Map(all.map(([id]) => [id, targets.map(w => controlResult(c, id, w))]));
  const mapped = new Set([...results.values()].flatMap(([r]) => Object.keys(r.rules || {})));
  const checks = [...results.values()].flatMap(records => records.flatMap(r => individualChecks(r.check)));
  const gaps = checks.filter(r => !r.pass).length;
  const highlighted = new Set(checks.map(r => r.control));
  const hasMatch = ([, , ids]) => ids.some(id => highlighted.has(id));
  const groups = scopedGroups(c, all).sort((a, b) => hasMatch(b) - hasMatch(a));
  const reviewedByAll = rows => rows.every(r => r.decision);
  function groupProgress([, title, ids], index) {
    const records = ids.map(id => index === undefined ? results.get(id) : [results.get(id)[index]]);
    const supported = records.filter(rows => rows.some(r => r.supported && r.decision !== "Out of scope")).length;
    const reviewed = records.filter(reviewedByAll).length;
    const [state, label] = reviewProgress(records.flat());
    const conflicts = records.filter(rows => rows.some(r => r.conflict)).length;
    const status = conflicts ? conflicts + " satisfied with an evidence gap" : label;
    const text = `${title} · ${status} · ${num(supported)} with evidence · ${num(reviewed)} of ${num(ids.length)} manually reviewed`;
    return { state, text, reviewed };
  }
  const reviewed = [...results.values()].filter(reviewedByAll).length;
  const name = (w) => bundle[w].name;
  const skipped =
    mapped.has("tls-inventory") &&
    sources.some((w) => bundle[w].evaluation.tls === 0);
  const error = sources.find((w) => bundle[w].evaluation.error);
  const summary = [
    ...(!highlighted.size ? [`${num(all.length)} active ${noun}`] : []),
    ...(checks.length
      ? [
          quantity(checks.length, "evidence check"),
          `${checks.length - gaps} passed`,
          quantity(gaps, "gap"),
        ]
      : []),
    ...(bundle[t].reviewId && !sources.length
      ? ["Manual review only"]
      : !mapped.size || (sources.length && !checks.length)
      ? ["No linked inventory checks", "Manual review only"]
      : !sources.length
      ? ["Open an inventory to check evidence"]
      : []),
    ...(skipped
      ? ["TLS check skipped for inventories without TLS records"]
      : []),
    ...(error ? [`${name(error)} · ${bundle[error].evaluation.error}`] : []),
  ];
  if (sources.length) {
    const times = sources.map((w) => bundle[w].evaluation.checkedAt);
    if (error) $("asof").textContent = "Check incomplete";
    else if (times.some((time) => time.slice(0, 19) !== times[0].slice(0, 19)))
      $("asof").textContent = "Both files checked";
    else
      $("asof").textContent =
        "Checked at " + new Date(times[0]).toLocaleTimeString("en-GB");
  }
  const both = targets.length === 2;
  const manual = `${num(reviewed)} of ${num(all.length)} manually reviewed${
    both ? " for both" : ""
  }`;
  // Count each mapped control once, even when both inventories have a result.
  // A gap is evidence too. Neither the meter nor the reviewer count is a score.
  const hasEvidence = highlighted.size > 0;
  const headline = hasEvidence
    ? `${num(highlighted.size)} of ${num(all.length)} ${noun} with ${
        kind === "Inventory" ? "inventory" : kind
      } evidence`
    : manual;
  const progress = hasEvidence ? highlighted.size : reviewed;
  $("screen").innerHTML = `<div id="controlsview" tabindex="-1"><section class="overview review-overview"><div><div class="kicker">${
    scfName(c) ? "SCF development copy" : c.collection ? esc(c.collection) : "Assessment"
  } · ${both ? "Compare controls" : "Control review"} · ${esc(targets.map((w) => assessmentLabel(bundle[w])).join(" / "))}</div><h2>${esc(caption(c))}${c.scope ? " · " + esc(c.scope) : ""}</h2>
    <div class="hint">${c.scope ? `<b>${esc(c.scope)} · </b>` : ""}${esc(summary.join(" · "))}</div></div>
    <div class="summary"><strong>${headline}</strong>
    <div class="meter" aria-hidden="true"><i class="coveragebar" style="width:${
      (100 * progress) / (all.length || 1)
    }%"></i></div>
    <span>${
      hasEvidence ? manual : num(all.length - reviewed) + " remaining"
    }</span></div></section>
    <div id="controlmetrics"></div>
    <article class="panel rules">
    <div class="groupbar" role="group" aria-label="Filter by control group">
      <button data-scope="all">All groups</button>
      ${groups.length ? `<button id="prevgroup" aria-label="Previous groups">‹</button>
      <div id="groupstrip">${groups.map(g => {
        const { state, text } = groupProgress(g);
        return `<button data-group="${esc(g[0])}" data-progress="${state}"
          title="${esc(text)}" aria-label="${esc(groupLabel(g) + " · " + text)}">
          <i aria-hidden="true"></i>${esc(groupLabel(g))} <small>${num(g[2].length)}</small></button>`;
      }).join("")}</div>
      <button id="nextgroup" aria-label="Next groups">›</button>` : ""}
    </div>
    <div class="row reviewtools">
      <label class="search">${icon("search")}<input id="reviewquery" aria-label="Search all ${noun}" type="search" placeholder="Search ID or title"></label>
      <span id="reviewfilter" role="status" hidden></span>
    </div>
    <div id="reviewrows"></div>
    ${pageButtons()}</article>
    ${highlighted.size ? `<div class="row endnote">${icon("info")}Field checks do not determine control satisfaction.</div>` : ""}</div>
  <section id="summaryview" hidden></section><section id="remediationview" hidden></section>`;
  reviewPages(c, targets, results, groups, groupProgress);
  const search = $("reviewquery"), list = $("reviewrows");
  const pages = paginate(list, draw, offset);
  search.value = query;
  function restore() {
    const position = list.scrollTop;
    const activeQueue = document.querySelector("[data-queue][aria-pressed=true]");
    framework({ query: search.value, group, offset: pages.offset, drill, subset });
    if (activeQueue) openReviewPage("remediation", activeQueue.dataset.queue);
    $("reviewrows").scrollTop = position;
  }
  function label(id, w) {
    const { check, review, status: outcome, followUp } = results.get(id)[targets.indexOf(w)];
    const count = review?.attachments?.length;
    const owner = followUp ? "Owner · " + esc(review?.remediationOwner || "Unassigned") : "";
    const saved = review ? `<span class="pill ${decisionTone[review.decision]}">${esc(outcome)}${count ? " · " + quantity(count, "file") : ""}</span>` : "";
    const fields = check ? `<span class="pill ${check.pass ? "pass" : "warning"}">${icon(check.pass ? "check" : "alert")}${fieldStatus(check.pass)}</span>` : "";
    const detail = [check && esc(check.summary), owner].filter(Boolean).join(" · ");
    const status = saved + fields || (manualEvidence(c, id) ? "Policy review" : esc(outcome));
    return `<span class="${check ? "checkstate" : "manualstate"}">
      ${status}
      ${detail ? `<small>${detail}</small>` : ""}</span>`;
  }
  const reset = document.querySelector('[data-scope="all"]');
  function draw() {
    const selected = groups.find(g => g[0] === group);
    const ids = selected && new Set(selected[2]);
    const rows = drill ? all.filter(([id]) => drill.match(results.get(id)[targets.indexOf(drill.who)]))
      : ids ? all.filter(([id]) => ids.has(id)) : all;
    for (const b of document.querySelectorAll("[data-group]"))
      b.setAttribute("aria-pressed", String(b.dataset.group === group));
    reset.setAttribute("aria-pressed", String(!group && !drill));
    const q = search.value.trim().toLowerCase();
    // A control can need follow-up even after a decision. Count it once per card.
    const subsets = { all: [], unreviewed: [], reviewed: [], pending: [] };
    for (const row of rows) {
      if (q && !row.join(" ").toLowerCase().includes(q)) continue;
      const records = results.get(row[0]);
      subsets.all.push(row);
      subsets[reviewedByAll(records) ? "reviewed" : "unreviewed"].push(row);
      if (records.some(r => r.followUp)) subsets.pending.push(row);
    }
    $("controlmetrics").innerHTML = metricCards("subset", [
      ["all", drill || q ? "All matches" : "All " + noun, subsets.all.length],
      ["unreviewed", "Unreviewed", subsets.unreviewed.length, "info", "book"],
      ["reviewed", "Reviewed", subsets.reviewed.length, "pass", "review"],
      ["pending", "Needs follow-up", subsets.pending.length, "warning"],
    ], subset);
    const visible = subsets[subset].sort((a,b) => Number(highlighted.has(b[0])) - Number(highlighted.has(a[0])));
    const status = $("reviewfilter");
    status.hidden = !selected && !q && !drill;
    status.textContent = [
      drill && assessmentLabel(bundle[drill.who]) + " · " + drill.label,
      selected && groupProgress(selected).text,
      (drill || q) && num(visible.length) + " matching " + noun,
    ].filter(Boolean).join(" · ");
    const cell = (r, w) =>
      `<button class="choiceCell" data-review="${c.controls.indexOf(
        r
      )}" data-for="${w}">${label(r[0], w)}${icon("chev")}</button>`;
    const title = (r) =>
      `<span><b>${esc(r[1])}</b><small class="mono">${esc(
        r[0].toUpperCase()
      )}</small></span>`;
    list.innerHTML =
      (both
        ? `<div class="cr hdr"><span>${
            isCsf(c) ? "Outcome" : "Control"
          }</span>${targets
            .map((w) => `<span>${esc(name(w))}</span>`)
            .join("")}</div>`
        : "") +
      pages.slice(visible)
        .map((r) =>
          both
            ? `<div class="cr"><button class="reviewtitle" data-review="${c.controls.indexOf(
                r
              )}" data-for="${t}">${title(r)}</button>${targets
                .map((w) => cell(r, w))
                .join("")}</div>`
            : `<button class="fileline librow" data-review="${c.controls.indexOf(
                r
              )}" data-for="${t}">${title(r)}${label(r[0], t)}${icon(
                "chev"
              )}</button>`
        )
        .join("") +
      (!visible.length
        ? '<div class="empty">No matching active controls.</div>'
        : "");
  }
  $("controlmetrics").onclick = e => {
    const button = e.target.closest("[data-subset]");
    if (!button) return;
    subset = button.dataset.subset;
    pages.reset();
    $("controlmetrics").querySelector("[aria-pressed=true]").focus({ preventScroll: true });
  };
  const strip = $("groupstrip");
  if (strip) {
    const scroll = direction => strip.scrollBy({left: direction * strip.clientWidth * 0.8});
    $("prevgroup").onclick = () => scroll(-1);
    $("nextgroup").onclick = () => scroll(1);
    for (const b of strip.children) {
      if (b.dataset.group === group) strip.scrollLeft = b.offsetLeft;
      b.onclick = () => {
        drill = undefined;
        group = b.dataset.group;
        pages.reset();
      };
    }
  }
  reset.onclick = () => {
    drill = undefined;
    subset = "all";
    group = search.value = "";
    if (strip) strip.scrollLeft = 0;
    pages.reset();
  };
  search.oninput = pages.reset;
  $("reviewrows").addEventListener("reviewchange", restore);
  draw();
}
function reviewControl(c, [id, title], who) {
  const x = bundle[who];
  const { key, review: previous, rules, check } = controlResult(c, id, who);
  const context = reviewContext(c, id, rules);
  const checks = individualChecks(check);
  const general = checks.filter(r =>
    !context?.steps.some(s => s.rules.includes(r.id)));
  const detail = manualEvidence(c, id) || (!rules ? (context?.steps.length ? "" : "No linked inventory check.")
    : !x.evaluation ? "No inventory supplied for this review."
    : x.evaluation.kind === "SBOM" ? "Software inventory only. No linked result for this control."
    : Object.keys(rules).map(key => reviewPolicy.skipped[key]).filter(Boolean).join(" ") || "No inventory result for this control.");
  const proof = `${general.map(r => `<div class="factcard">
    <b>${esc(r.title)} · ${fieldStatus(r.pass)}</b>
    <p>${esc(r.detail)}</p>${r.steps.length ? esc(r.steps.join(", ")) : ""}</div>`).join("")}
 ${!check && detail ? `<p>${esc(detail)}</p>` : ""}
 ${check ? `<details class="field-proof"><summary>${icon("chev")}How this was checked<span class="badge">OPA · Wasm</span></summary>
   <div class="linehint"><p>${date(x.evaluation.checkedAt)}</p>
   ${checks.map(r => `<p><b>${esc(r.title)}</b> · ${esc(r.id)} · v${checkVersion}</p>
   <p>${esc(r.objective)}</p><p class="mono">${r.paths.map(esc).join("<br>")}</p>`).join("")}
   ${reviewPolicy.notes[id] ? `<p><b>Reviewer guidance</b> · ${esc(reviewPolicy.notes[id])}</p>` : ""}
   <small class="mono">Policy SHA-256 ${esc(policySha256)}</small><br>
   <small class="mono">Inventory SHA-256 ${esc(sourceId(who))}</small></div></details>` : ""}`;
  const { heading, body } = sourcePanel(context, checks, title, previous, proof);
  panel(
    id.toUpperCase(),
    `<span class="drawerbadge">${esc(caption(c))}</span><h2>${heading}</h2><p>${esc(assessmentLabel(x))} · ${date(x.at)}</p>
 ${x.inventoryName && x.inventoryName !== x.name ? "<p>Inventory · " + esc(x.inventoryName) + "</p>" : ""}
 ${body}
 ${!check ? `<small class="mono">${x.hash ? "Inventory SHA-256" : x.reviewId ? "Review ID" : "Assessment UUID"} ${esc(sourceId(who))}</small>` : ""}
 <form id="reviewform"><div class="review-fields">
 <fieldset><legend>Control decision</legend>
   <label><input id="satisfied" type="checkbox" aria-describedby="reviewnotice" ${previous?.decision === satisfiedLabel ? "checked" : ""}>${satisfiedLabel}</label>
   <select id="decision" aria-label="Other control outcome">${opts(otherOutcomes, otherOutcomes[previous?.decision] || "Needs evidence")}</select>
 </fieldset><label>Reviewer<input id="reviewer" required maxlength="180" value="${esc(
      previous?.reviewer
    )}" placeholder="Name or team"></label></div>
 <span id="reviewnotice" role="status"></span>
 <div class="review-fields"><label>Remediation owner (optional)<input id="remediationowner" maxlength="180"
   value="${esc(previous?.remediationOwner)}" placeholder="Person or team responsible for follow-up"></label>
 <label>Due date (optional)<input id="duedate" type="date" max="9999-12-31" value="${esc(previous?.dueDate)}"></label></div>
 <label>Rationale<textarea id="rationale" required maxlength="5000" rows="2" placeholder="Document the evidence, scope or gaps">${esc(
      previous?.rationale
    )}</textarea></label>
 ${fileBox({ button: "addevidence", input: "evidencefiles", multiple: true, json: false,
    hint: `Choose or drop files · ${attachmentBudgetMiB} MiB total per tab` })}
 <ul id="evidencelist" aria-live="polite"></ul>
 <span id="reviewerror" role="alert"></span>
 <div class="review-actions">
   <small class="sub">Saved in this tab. Export the review ZIP to keep files.</small>
   <button type="submit" class="btn primary" id="savereview">Save review</button>
 </div></form>`
  );
  const edit = $("editsteps");
  if (edit) edit.onclick = () => {
    edit.hidden = true;
    $("dcontent").querySelector("[data-step]").focus();
  };
  const steps = [...$("dcontent").querySelectorAll("[data-step]")];
  const satisfied = $("satisfied"), outcome = $("decision");
  function syncOutcome() {
    for (const field of [outcome, ...steps])
      field.dataset.tone = decisionTone[field.value] ?? "unreviewed";
    outcome.hidden = satisfied.checked;
    $("duedate").disabled = !requiresFollowUp(satisfied.checked ? satisfiedLabel : outcome.value, check?.pass === false);
    const conflict = satisfied.checked && steps.find(s => needsFollowUp(s.value));
    const message = conflict
      ? `${conflict.dataset.step} is marked “${conflict.value}”. Resolve the step or clear Satisfied.` : "";
    satisfied.setCustomValidity(message);
    $("reviewnotice").textContent = message || (satisfied.checked && check?.pass === false
      ? "The inventory still has an evidence gap. Explain the supporting evidence in your rationale." : "");
  }
  for (const field of [outcome, satisfied, ...steps]) field.onchange = syncOutcome;
  syncOutcome();
  const attachments = reviewFiles(key, previous);
  $("reviewform").onsubmit = (e) => {
    e.preventDefault();
    if ($("savereview").disabled) return;
    const reviewer = $("reviewer").value.trim(),
      rationale = $("rationale").value.trim();
    if (!reviewer || !rationale) {
      $("reviewerror").textContent =
        "Provide a reviewer and rationale.";
      return;
    }
    const remediationOwner = $("remediationowner").value.trim();
    const dueDate = !$("duedate").disabled && $("duedate").value;
    const stepDecisions = new Map(
      steps.filter(s => s.value)
        .map(s => [s.dataset.step, s.value])
    );
    reviews.set(key, {
      stepDecisions,
      control: id,
      title,
      source: sourceId(who),
      subject: x.name,
      decision: satisfied.checked ? satisfiedLabel : outcome.value,
      reviewer,
      ...(remediationOwner && { remediationOwner }),
      ...(dueDate && { dueDate }),
      rationale,
      attachments,
      time: new Date().toISOString(),
    });
    dialog.close();
    $("reviewrows").dispatchEvent(new Event("reviewchange"));
  };
}
function exportReview() {
  const c = applied, targets = reviewTargets(), all = activeRows(c);
  const exports = [];
  const rows = targets.flatMap(w => {
    const checks = [];
    const records = all.map(([id, title]) => {
      const { check, review, status, rules } = controlResult(c, id, w);
      const context = reviewContext(c, id, rules);
      const { stepDecisions, ...row } = review || {
        control: id,
        title,
        source: sourceId(w),
        subject: bundle[w].name,
        status,
      };
      if (context) {
        row.steps = context.steps.map(({ id, rules, reviewId }) => ({
          id, rules, decision: stepDecisions?.get(reviewId),
        }));
        row.evidenceRequests = (context.evidence || []).map(([id]) => id);
      }
      const individual = individualChecks(check);
      checks.push(...individual);
      const evidence = individual.map(result => ({
        rule: result.id,
        engine: result.engine,
        policySha256: result.policySha256,
        paths: result.paths,
        supportingSteps: result.steps,
        version: checkVersion,
        checkedAt: bundle[w].evaluation.checkedAt,
        pass: result.pass,
        objective: result.objective,
        detail: result.detail,
      }));
      if (evidence.length) row.evidence = evidence.length === 1 ? evidence[0] : evidence;
      else {
        const request = manualEvidence(c, id);
        if (request) row.needed = request;
      }
      return row;
    });
    if (checks.length) exports.push({ w, checks });
    return records;
  });
  const { reviewId, assessmentName, name, inventoryName, hash } = bundle[t];
  const downloads = reviewDownloads(c, rows, reviewId
    ? { id: reviewId, subject: name, name: assessmentName, inventoryName, sha256: hash }
    : undefined);
  const evidencePack = reviewId && !hash ? null : evidencePackChoice(targets);
  panel(
    "Export framework review",
    `<p>${esc(caption(c))} · ${
      quantity(rows.filter((r) => r.decision).length, "manual review")
    }</p>${downloads.count
      ? `<button class="choice" id="reviewzip"><div>Review with evidence (.zip)
          <span>Review draft and ${quantity(downloads.count, "attached file")}</span></div>${icon("download")}</button>`
      : ""}
    ${evidencePack?.html || ""}<button id="reviewdownload" class="choice">Review draft JSON ${icon(
      "download"
    )}</button>${exports
      .map(
        ({ w, checks }, index) =>
          `<button class="choice" data-scoped="${index}"><div>OSCAL Assessment Results (.zip) · ${esc(
            bundle[w].name
          )}<span>${quantity(
            checks.length,
            "field check"
          )} · Results and four supporting documents</span></div>${icon("download")}</button>`
      )
      .join(
        ""
      )}<button class="choice" data-out="print">Print current view ${icon(
      "download"
    )}</button><p class="sub">Manual decisions stay in the review draft.${exports.length ? " OSCAL findings cover inventory fields only." : ""}</p>`
  );
  evidencePack?.bind();
  for (const b of $("dcontent").querySelectorAll("[data-scoped]"))
    b.onclick = () => {
      const { w, checks } = exports[+b.dataset.scoped];
      const { name, hash, evaluation } = bundle[w];
      const docs = makeResults(name, hash, { ...evaluation, checks }, c);
      save(
        "BreachSAFE-" + w + "-evidence.zip",
        oscalZip(docs),
        "application/zip"
      );
    };
  $("reviewdownload").onclick = downloads.json;
  if (downloads.count) $("reviewzip").onclick = downloads.zip;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-review],[data-apply]");
  if (!b) return;
  if (b.dataset.apply !== undefined)
    applyCatalog(
      selectedCatalog,
      b.dataset.apply === "" ? null : selectedCatalog.controls[+b.dataset.apply]
    );
  else
    reviewControl(applied, applied.controls[+b.dataset.review], b.dataset.for);
});
