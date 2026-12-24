const catalogKey = (c) =>
  c.short === "NIST CSF 2.0" ? "csf-2" : "catalog-" + c.uuid + "@" + c.version;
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
  return bundle[who].hash || bundle[who].reviewId;
}
const reviewKey = (c, id, who) =>
  JSON.stringify([c.uuid, c.version, id, bundle[who].reviewId || sourceId(who)]);
function chooseFramework(choose, current, allowInventory = false) {
  const catalogs = availableCatalogs();
  const rows = catalogs.map(c => choiceRow(catalogKey(c), caption(c),
    num(activeRows(c).length) + " controls · " + inventoryCoverage(hasInventoryChecks(c)), catalogKey(c) === current));
  if (allowInventory) rows.unshift(choiceRow("", "Inventory checks only", "", current === ""));
  choicePanel("Choose a framework", "Search frameworks", rows.join(""),
    key => choose(catalogs.find(c => catalogKey(c) === key)));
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
  return c && (bundle[t]?.tracked?.get(catalogKey(c)) || c);
}
function selectFramework(c) {
  applied = scopedCatalog(c);
  bundle[t].framework = applied;
}
function activeRows(c) {
  return c.controls.filter((r) => !r[2]);
}
function reviewTargets() {
  return page === "compare" ? peers() : [t];
}
function linkedControls(c, targets) {
  return activeRows(c).filter(([id]) => {
    const rules = rulesFor(c, id);
    return rules && targets.some(w => evidenceCheck(id, rules, bundle[w].evaluation));
  });
}
function framework({ query = "", group = "", scope = "", offset = 0, scrollTop = 0, drill, section } = {}) {
  const c = applied,
    all = activeRows(c),
    targets = reviewTargets();
  const csf = c.short === "NIST CSF 2.0";
  const noun = csf ? "outcomes" : "controls";
  const sources = targets.filter((w) => bundle[w].cbom);
  const kind = inventoryKind(sources);
  // One result per in-scope control and target, in displayed target order.
  const results = new Map(all.map(([id]) => [id, targets.map(w => controlResult(c, id, w))]));
  const queue = [...results.values()].flat().filter(followUpFilter.match);
  $("remediationlink").querySelector("small").textContent = queue.length ? num(queue.length) : "";
  if (section === "proof") return showEvidence(c, all, [...results.values()].flat());
  if (section === "remediation") return showRemediation(c, targets, queue);
  const groups = scopedGroups(c, all).map(g => groupProgress(g, results)).sort(byPriority);
  if (section === "summary") return reviewSummary(c, targets, results, groups);
  const ordered = all.map(row => ({ row, ...reviewProgress(results.get(row[0])) })).sort(byPriority);
  const reviewed = [...results.values()].filter(allReviewed).length;
  const mapped = new Set([...results.values()].flatMap(([r]) => Object.keys(r.rules || {})));
  const checks = [...results.values()].flatMap(records => records.flatMap(r => individualChecks(r.check)));
  const gaps = checks.filter(r => !r.pass).length;
  const highlighted = new Set(checks.map(r => r.control));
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
    ...(bundle[t].attachments?.length ? [quantity(bundle[t].attachments.length, "assessment file") + " available to link"] : []),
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
  $("screen").innerHTML = `<section class="overview review-overview"><div><div class="kicker">${
    scfName(c) ? "SCF development copy" : c.collection ? esc(c.collection) : "Assessment"
  } · ${both ? "Compare controls" : "Control review"} · ${esc(targets.map((w) => assessmentLabel(bundle[w])).join(" / "))}</div><h2>${esc(caption(c))}${c.scope ? " · " + esc(c.scope) : ""}</h2>
    <div class="hint">${c.scope ? `<b>${esc(c.scope)} · </b>` : ""}${esc(summary.join(" · "))}</div></div>
    <div class="summary"><strong>${headline}</strong>
    <div class="meter" aria-hidden="true"><i class="coveragebar" style="width:${
      (100 * progress) / (all.length || 1)
    }%"></i></div>
    <span>${
      hasEvidence ? manual : num(all.length - reviewed) + " remaining"
    }</span></div>
    </section>
    <div class="reviewlegend" role="group" aria-label="Filter by review status">
      ${metricTiles("scope", Object.entries(reviewStates).map(([key, step]) =>
        [key, step.label, 0, step.tone, step.icon]), scope)}
    </div>
    <article class="panel rules">
    <div class="reviewbar groupbar" role="group" aria-label="Filter by control group">
      <button data-scope="all">All ${noun} <small>(${num(all.length)})</small></button>
      ${drill ? `<button id="clearmetric" title="${esc(assessmentLabel(bundle[drill.who]))}" aria-label="Clear ${esc(drill.label)} filter"><span>${esc(drill.label)}</span>${icon("close")}</button>` : ""}
      ${groups.length ? `<button id="prevgroup" aria-label="Previous groups">‹</button>
      <div id="groupstrip">${groups.map(g => `<button data-group="${esc(g.id)}" data-progress="${g.marker}"
          title="${esc(g.text)}" aria-label="${esc(g.name + " · " + g.text)}">
          <i aria-hidden="true"></i>${esc(g.name)} <small>${num(g.ids.size)}</small></button>`).join("")}</div>
      <button id="nextgroup" aria-label="Next groups">›</button>` : ""}
      <label class="search">${icon("search")}<input id="reviewquery" aria-label="Search all ${noun}" type="search" placeholder="Search ID or title"></label>
    </div>
    <div id="reviewfilter" class="sr-only" role="status"></div>
    <div id="reviewrows"></div>${pageButtons()}
    <div class="row endnote">${icon("info")}<span>${
    highlighted.size ? "Field checks do not determine control satisfaction. " : ""
  }Use Export before closing this tab.</span></div></article>`;
  const list = $("reviewrows");
  const pages = paginate(list, draw, offset);
  const search = $("reviewquery");
  search.value = query;
  const allButton = document.querySelector('[data-scope="all"]');
  const statusButtons = document.querySelectorAll(".reviewlegend button");
  function label(id, w) {
    const record = results.get(id)[targets.indexOf(w)];
    const { check, review, decision, followUp, reviewRequired } = record;
    const count = review?.attachments?.length;
    const progress = reviewProgress([record]);
    const owner = followUp && "Owner " + (review?.remediationOwner || "unassigned");
    const detail = [record.conflict && "Decision · " + decision, check?.summary, count && quantity(count, "file"), owner]
      .filter(Boolean).map(esc).join(" · ");
    const fields = check && !record.conflict ? `<span class="pill ${check.pass ? "pass" : "warning"}">${fieldStatus(check.pass)}</span>` : "";
    const result = record.conflict ? `<span class="pill error">${conflictLabel}</span>` :
      decision ? `<span class="pill ${decisionTone[decision]}">${esc(decision)}</span>` :
      reviewRequired ? "Review required" : check ? "Review pending" :
      manualEvidence(c, id) ? "Policy review" : "Unassessed";
    return `<span class="${check ? "checkstate" : "manualstate"}" data-progress="${progress.marker}" title="${progress.label}">
      <i aria-hidden="true"></i>${result} ${fields}
      ${detail ? `<small>${detail}</small>` : ""}</span>`;
  }
  function draw() {
    const selected = groups.find(g => g.id === group);
    for (const b of document.querySelectorAll("[data-group]"))
      b.setAttribute("aria-pressed", String(b.dataset.group === group));
    const q = search.value.trim().toLowerCase();
    allButton.setAttribute("aria-pressed", String(!group && !drill && !q && !scope));
    const counts = {};
    const visible = [];
    let excluded = 0;
    for (const { row, state, marker } of ordered) {
      const id = row[0];
      if (selected && !selected.ids.has(id)) continue;
      if (drill && !drill.match(results.get(id)[targets.indexOf(drill.who)])) continue;
      if (q && !row.join(" ").toLowerCase().includes(q)) continue;
      if (marker === "excluded") excluded++;
      counts[state] = (counts[state] || 0) + 1;
      if (!scope || scope === state) visible.push(row);
    }
    for (const b of statusButtons) {
      const key = b.dataset.scope, count = counts[key] || 0;
      b.setAttribute("aria-pressed", String(key === scope));
      b.disabled = !count && key !== scope;
      b.querySelector("strong").textContent = num(count);
      const note = key === "complete" && excluded ? num(excluded) + " out of scope" : "";
      if (key === "complete") b.querySelector("span").dataset.metricNote = note;
      b.setAttribute("aria-label", reviewStates[key].label + " (" + num(count) + ")" + (note ? ", including " + note : ""));
    }
    $("reviewfilter").textContent = [
      drill && assessmentLabel(bundle[drill.who]) + " · " + drill.label,
      selected?.text, reviewStates[scope]?.label, num(visible.length) + " matching " + noun,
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
            csf ? "Outcome" : "Control"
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
    bindReviewRows(list, visible);
    reviewView = { query: search.value, group, scope, offset: pages.offset, drill,
      get scrollTop() { return list.scrollTop; } };
  }
  const strip = $("groupstrip");
  if (strip) {
    const scroll = direction => strip.scrollBy({left: direction * strip.clientWidth * 0.8});
    $("prevgroup").onclick = () => scroll(-1);
    $("nextgroup").onclick = () => scroll(1);
    for (const b of strip.children) {
      if (b.dataset.group === group) strip.scrollLeft = b.offsetLeft;
      b.onclick = () => {
        group = group === b.dataset.group ? "" : b.dataset.group;
        pages.reset();
      };
    }
  }
  for (const b of statusButtons) b.onclick = () => {
    scope = scope === b.dataset.scope ? "" : b.dataset.scope;
    pages.reset();
  };
  function clearMetric() {
    drill = undefined;
    $("clearmetric")?.remove();
  }
  if (drill) $("clearmetric").onclick = () => {
    clearMetric();
    pages.reset();
    allButton.focus();
  };
  allButton.onclick = () => {
    clearMetric();
    scope = group = search.value = "";
    if (strip) strip.scrollLeft = 0;
    pages.reset();
  };
  search.oninput = pages.reset;
  draw();
  list.scrollTop = scrollTop;
}
// Preserve the filtered order and comparison side even when a save re-sorts the table.
function bindReviewRows(container, order) {
  container.onclick = event => {
    const b = event.target.closest("[data-review]");
    if (b) reviewControl(applied, applied.controls[+b.dataset.review], b.dataset.for, order);
  };
}
// Follow-up ownership and dates do not change the time of a determination.
function sameDetermination(previous, next) {
  return previous?.decision === next.decision &&
    previous.reviewer === next.reviewer && previous.rationale === next.rationale &&
    previous.stepDecisions.size === next.stepDecisions.size &&
    [...next.stepDecisions].every(([id, value]) => previous.stepDecisions.get(id) === value) &&
    previous.attachments.length === next.attachments.length &&
    next.attachments.every((file, i) => file === previous.attachments[i]);
}
function reviewControl(c, row, who, order, suggestedFile) {
  const [id, title] = row;
  const next = order?.[order.indexOf(row) + 1];
  const x = bundle[who];
  const { key, check, rules, review: previous } = controlResult(c, id, who);
  const context = reviewContext(c, id, rules);
  const checks = individualChecks(check);
  const general = checks.filter(r =>
    !context?.steps.some(s => s.rules.includes(r.id)));
  const detail = manualEvidence(c, id) || (!rules ? "No linked inventory check."
    : !x.evaluation ? "No inventory supplied for this review."
    : x.evaluation.kind === "SBOM" ? "Software inventory only. No linked result for this control."
    : Object.keys(rules).map(key => reviewPolicy.skipped[key]).filter(Boolean).join(" ") || "No inventory result for this control.");
  const proof = check ? `<details class="field-proof"><summary>${icon("chev")}How this was checked
   <span class="badge">${checks.every(r => r.engine === "opa-wasm") ? "OPA · Wasm" : quantity(checks.length, "check")}</span></summary>
   <div class="linehint"><p>${date(x.evaluation.checkedAt)}</p>
   ${checks.map(r => `<p><b>${esc(r.title)}</b> · ${esc(r.id)} · v${checkVersion}</p>
   <p>${esc(r.objective)}</p><p class="mono">${r.paths.map(esc).join("<br>")}</p>`).join("")}
   ${reviewPolicy.notes[id] ? `<p><b>Reviewer guidance</b> · ${esc(reviewPolicy.notes[id])}</p>` : ""}
   <small class="mono">Policy SHA-256 ${esc(policySha256)}</small><br>
   <small class="mono">Inventory SHA-256 ${esc(sourceId(who))}</small></div></details>` : "";
  const sourceLabel = x.assessmentUuid ? "Report SHA-256" : x.hash ? "Inventory SHA-256" : "Review ID";
  const { heading, body } = sourcePanel(context, title, checks, previous, proof);
  panel(
    id.toUpperCase(),
    `<span class="drawerbadge">${esc(caption(c))}</span><h2>${heading}</h2><p>${esc(assessmentLabel(x))} · ${date(x.at)}</p>
 ${x.inventoryName && x.inventoryName !== x.name ? "<p>Inventory · " + esc(x.inventoryName) + "</p>" : ""}
 ${body}
 ${general.map(r => `<div class="factcard">
    <b>${esc(r.title)} · ${fieldStatus(r.pass)}</b>
    <p>${esc(r.detail)}</p>${r.steps.length ? esc(r.steps.join(", ")) : ""}</div>`).join("")}
 ${!check && detail && !context?.evidence?.length ? `<p>${esc(detail)}</p>` : ""}
 ${x.assessmentUuid ? `<small class="mono">Assessment UUID ${esc(x.assessmentUuid)}</small><br>` : ""}
 ${!check ? `<small class="mono">${sourceLabel} ${esc(sourceId(who))}</small>` : ""}
 <form id="reviewform">
 <fieldset aria-describedby="reviewnotice"><legend>Control decision</legend>
   ${decisions.map(d => `<label data-tone="${decisionTone[d]}"><input name="decision" type="radio" required
      value="${esc(d)}" ${previous?.decision === d ? "checked" : ""}>${esc(d)}</label>`).join("")}
 </fieldset>
 <span id="reviewnotice" role="status"></span>
 <div class="review-fields">
 <label><span>Reviewer</span><input id="reviewer" required maxlength="180"
    value="${esc(previous?.reviewer)}" placeholder="Name or team"></label>
 <label>Remediation owner (optional)<input id="remediationowner" maxlength="180"
   value="${esc(previous?.remediationOwner)}" placeholder="Person or team"></label>
 <label>Due date (optional)<input id="duedate" type="date" max="9999-12-31" value="${esc(previous?.dueDate)}"></label>
 </div>
 <label><span>Rationale</span><textarea id="rationale" required maxlength="5000" rows="2" placeholder="Document the evidence, scope or gaps">${esc(previous?.rationale)}</textarea></label>
 ${evidenceBox("addevidence", "evidencefiles")}
 <ul id="evidencelist" class="attachment-list" aria-live="polite"></ul>
 <span id="reviewerror" role="alert"></span>
 <div class="row spread"><small class="sub">Export a ZIP to keep your review.</small>
 <div class="row"><button type="submit" class="btn${next ? "" : " primary"}" id="savereview">Save &amp; Exit</button>
 ${next ? `<button type="submit" class="btn primary" id="savenext" title="Next · ${esc(next[0].toUpperCase())}">Save &amp; Next ${icon("arrow")}</button>` : ""}</div></div></form>`
  );
  const radios = $("reviewform").elements.namedItem("decision");
  const steps = [...$("dcontent").querySelectorAll("[data-step]")];
  function syncDecision() {
    for (const step of steps) step.dataset.tone = decisionTone[step.value] || "";
    $("duedate").disabled = !requiresFollowUp(radios.value, check?.pass === false);
    const pending = radios.value === satisfiedLabel && steps.find(s => needsFollowUp(s.value));
    const message = pending ? `${pending.dataset.step} is marked “${pending.value}”. Resolve it or change the control decision.` : "";
    for (const radio of radios) radio.setCustomValidity(radio.checked ? message : "");
    const notice = $("reviewnotice");
    notice.classList.toggle("required", Boolean(message || (!radios.value && check?.pass === false)));
    notice.textContent = message || (hasConflict(check, radios.value)
      ? "Inventory evidence gap. Explain the supporting evidence in your rationale."
      : radios.value === "Needs evidence" ? "Pending review. Record what evidence you still need."
      : radios.value === "Not satisfied" ? "Record the unmet requirement or why evidence was insufficient."
      : !radios.value && check?.pass === false ? "Review required. The inventory check found an evidence gap." : "");
  }
  for (const field of [...radios, ...steps]) field.onchange = syncDecision;
  syncDecision();
  if (!previous && examples.review) {
    for (const id of ["reviewer", "rationale"]) {
      const input = $(id);
      input.value = examples.review[id];
      input.style.color = "var(--sub)";
      input.addEventListener("input", () => input.style.removeProperty("color"), { once: true });
    }
  }
  const selectedFiles = reviewFiles(key, previous, x.attachments, suggestedFile);
  $("reviewform").onsubmit = (e) => {
    e.preventDefault();
    if ($("savereview").disabled || applied !== c) return;
    const reviewer = $("reviewer").value.trim(),
      rationale = $("rationale").value.trim();
    if (!reviewer || !rationale) {
      $("reviewerror").textContent =
        "Provide a reviewer and rationale.";
      return;
    }
    const remediationOwner = $("remediationowner").value.trim();
    const dueDate = !$("duedate").disabled && $("duedate").value;
    const record = {
      stepDecisions: new Map(steps.filter(s => s.value).map(s => [s.dataset.step, s.value])),
      control: id,
      title,
      source: sourceId(who),
      subject: x.name,
      decision: radios.value,
      reviewer,
      ...(remediationOwner && { remediationOwner }),
      ...(dueDate && { dueDate }),
      rationale,
      attachments: selectedFiles(),
    };
    record.time = sameDetermination(previous, record) ? previous.time : new Date().toISOString();
    // A second framework joins the assessment on its first saved decision.
    x.tracked?.set(catalogKey(c), c);
    reviews.set(key, record);
    const advance = next && e.submitter?.id === "savenext";
    if (!advance) dialog.close();
    framework(reviewView);
    if (advance) reviewControl(c, next, who, order);
  };
}
function buildReviewFiles(c, targets) {
  const all = activeRows(c);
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
      if (bundle[w].assessmentUuid) row.assessmentUuid = bundle[w].assessmentUuid;
      if (context) {
        row.steps = context.steps.map(({ id, rules, reviewId }) => ({ id, rules, decision: stepDecisions?.get(reviewId) }));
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
  const { reviewId, assessmentName, name, inventoryName, hash, attachments } = bundle[t];
  const downloads = reviewDownloads(c, rows, reviewId
    ? { id: reviewId, subject: name, name: assessmentName, inventoryName, sha256: hash, attachments }
    : undefined, reviewId && bundle[t].inventoryBytes);
  return { rows, exports, downloads };
}
function exportReview() {
  const c = applied, targets = reviewTargets();
  const { reviewId, hash } = bundle[t];
  const { rows, exports, downloads } = buildReviewFiles(c, targets);
  const others = reviewId ? [...bundle[t].tracked.values()].filter(scope => catalogKey(scope) !== catalogKey(c)) : [];
  const scopes = [c, ...others];
  const evidencePack = reviewId && !hash ? null : evidencePackChoice(targets);
  const zipLabel = reviewId ? "Save assessment (.zip)" : "Review with evidence (.zip)";
  const zipContents = ["Manual decisions", reviewId && hash && "original inventory",
    downloads.count && quantity(downloads.count, "attached file")].filter(Boolean).join(" · ");
  panel(
    "Export framework review",
    `<p>${esc(caption(c))} · ${
      quantity(rows.filter((r) => r.decision).length, "manual review")
    }</p>${others.length ? '<p role="status">One framework per ZIP. Save each framework below before closing this tab. Open each separately from New.</p>' : ""}
    ${bundle[t].attachments?.length ? "<p>Each assessment ZIP includes all setup files, even those you haven’t linked to controls.</p>" : ""}
    ${c.profileSource ? `<details><summary>Profile source · Unverified</summary>
      <p>${esc(c.profileSource.href)}</p><small>Profile SHA-256</small><p class="mono">${esc(c.profileSource.sha256)}</p></details>` : ""}
    ${reviewId || downloads.count ? scopes.map((scope, i) => {
      const label = others.length ? zipLabel + " · " + esc(caption(scope)) : zipLabel;
      const detail = others.length ? esc(scope.scope || "All active controls") + " · Review draft and evidence"
        : zipContents + (reviewId ? " · Resume from New" : "");
      return `<button class="choice" data-reviewzip="${i}" ${i ? "" : 'id="reviewzip"'}>
        <div>${label}<span>${detail}</span></div>${icon("download")}</button>`;
    }).join("") : ""}
    ${others.length ? `<h3>${esc(caption(c))} only</h3>` : ""}
    ${evidencePack?.html || ""}${exports
      .map(
        ({ w, checks }, index) =>
          `<button class="choice" data-scoped="${index}"><div>OSCAL Assessment Results (.zip) · ${esc(
            bundle[w].name
          )}<span>${quantity(
            checks.length,
            "field check"
          )} · 5 OSCAL documents · Inventory checks only · Excludes decisions and attachments</span><span role="status"></span></div>${icon("download")}</button>`
      )
      .join(
        ""
      )}<button id="reviewdownload" class="choice"><div>Review draft JSON<span>Manual decisions without attachment files</span></div>${icon("download")}</button>
    <button class="choice" data-out="print">Print current view ${icon("download")}</button>`
  );
  evidencePack?.bind();
  for (const b of $("dcontent").querySelectorAll("[data-scoped]"))
    b.onclick = () => {
      const { w, checks } = exports[+b.dataset.scoped];
      const status = b.querySelector('[role="status"]');
      try {
        const docs = scopedDocuments(c, bundle[w], checks);
        save("BreachSAFE-" + w + "-evidence.zip", oscalZip(docs), "application/zip");
        status.textContent = "Assessment Results schema checked.";
      } catch (error) {
        status.textContent = "Export failed. " + error.message;
      }
    };
  $("reviewdownload").onclick = downloads.json;
  for (const button of $("dcontent").querySelectorAll("[data-reviewzip]")) button.onclick = () => {
    const scope = scopes[button.dataset.reviewzip];
    const file = scope === c ? downloads : buildReviewFiles(scope, targets).downloads;
    const label = caption(scope).replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80);
    file.zip(others.length ? `BreachSAFE-assessment-${label}-${scope.sha256.slice(0, 8)}.zip` : undefined);
  };
}
