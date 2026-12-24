// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// Use one review model for display and draft export. Links are never decisions.
function reviewContext(c, id, rules = rulesFor(c, id)) {
  const packs = payload.reviewSources;
  if (Object.hasOwn(packs, c.sha256) && typeof packs[c.sha256] === "string") {
    const bytes = Uint8Array.from(atob(packs[c.sha256]), ch => ch.charCodeAt(0));
    packs[c.sha256] = JSON.parse(fflate.strFromU8(fflate.gunzipSync(bytes)));
  }
  const index = c.context || packs[c.sha256];
  if (!index || !Object.hasOwn(index.records, id)) return;
  const record = index.records[id], bindings = Object.entries(rules || {});
  const steps = record.steps.map(([key, label, text], index) => ({
    id: key, reviewId: key || "#" + index, label, text,
    rules: bindings.filter(([, ids]) => ids.includes(key)).map(([rule]) => rule),
  }));
  return { ...record, steps, parameters: index.parameters };
}

// Render source references locally. Follow nested choices once per ID, even in a cycle.
function sourcePanel(record, title, checks, previous, proof = "") {
  if (!record) return { heading: esc(title), body: proof };
  const { statement, question, suggestion, guidance, steps, methods, parameters, evidence = [], related = [],
    cadence, implementation = [], maturity = [], objectives = [] } = record;
  const ids = new Set(record.parameterIds);
  const parameter = id => Object.hasOwn(parameters, id) ? parameters[id] : undefined;
  const inserts = /\{\{\s*insert:\s*param,\s*([^\s,{}]+)\s*\}\}/g;
  function text(value) {
    return esc(String(value).replace(inserts, (_, id) => {
      ids.add(id);
      const p = parameter(id);
      if (!p) return "[" + id + " · Definition missing]";
      const label = p.label || id;
      if (!p.values?.length) return "[" + label + " · Unassigned]";
      // Nested values are expanded one reference at a time in the parameter list.
      const value = p.values.join(" · ");
      return value.includes("{{") ? "[" + label + "]" : value;
    }));
  }
  const section = (name, body, count = "", open = false) => body ?
    `<details ${open ? "open" : ""}><summary>${icon("chev")}${name}<span class="badge">${count}</span></summary>${body}</details>` : "";
  const prose = lines => lines.map(([, label, line]) =>
    `<div class="source-prose">${label ? "<b>" + esc(label) + "</b> " : ""}${text(line)}</div>`).join("");
  const heading = text(title);
  const inTitle = statement.length === 1 && statement[0][2] === title;
  const requirement = inTitle ? "" : section("Control statement", prose(statement), cadence ? "Review · " + esc(cadence) : "",
    !question && (!checks || statement.length <= 5 && statement.reduce((n, line) => n + line[2].length, 0) < 600));
  const prompt = (label, value) => value ?
    `<div class="source-question"><b class="kicker">${label}</b><div class="source-prose">${text(value)}</div></div>` : "";
  let present = 0, gaps = 0;
  const stepRows = steps.map((s, i) => {
    const name = esc(s.label || s.id || "Step " + (i + 1));
    if (!checks) return `<li class="review-step"><b>${name}</b><div class="source-prose">${text(s.text)}</div></li>`;
    const matches = checks.filter(r => s.rules.includes(r.id));
    const pass = matches.length && matches.every(r => r.pass);
    const tone = pass ? "pass" : matches.length ? "warning" : "";
    if (pass) present++;
    else if (matches.length) gaps++;
    const state = matches.length ? fieldStatus(pass) : s.rules.length ? "No inventory result" : "No linked check";
    return `<li class="review-step"><div class="step-heading">
      <span class="step-label ${tone}">${name} · ${state}</span>
      <select data-step="${esc(s.reviewId)}" form="reviewform" aria-label="Review ${name}">
      ${opts(stepOutcomes, previous?.stepDecisions?.get(s.reviewId))}</select></div>
      <div class="source-prose">${text(s.text)}</div>${matches.map(r => `<small>${esc(r.detail)}</small>`).join("")}</li>`;
  }).join("");
  const manual = steps.length - present - gaps;
  const coverage = [
    present && `<span class="pass">${num(present)} present</span>`,
    gaps && `<span class="warning">${quantity(gaps, "gap")}</span>`,
    manual && num(manual) + " manual",
  ].filter(Boolean).join(" · ");
  const methodNames = methods.map(m => m.name).join(" · ");
  const methodRows = methods.map(m =>
    `<li class="review-method"><b>${text(m.name)}</b>${prose(m.objects)}</li>`).join("");
  const requests = evidence.map(([key, name, description]) =>
    `<li><b class="mono">${esc(key)}</b> ${text(name)}<small>${text(description)}</small></li>`).join("");
  const references = related.map(([name, key]) =>
    `<li>${esc(name)} · <b class="mono">${esc(key)}</b></li>`).join("");
  const parts = [
    ["Implementation", "Implementation guidance", implementation],
    ["Maturity", "Maturity criteria", maturity],
    ["Objectives", "Objectives", objectives],
  ].filter(([, , lines]) => lines.length);
  const notes = prose(guidance) + parts.map(([, name, lines]) => section(name, prose(lines), lines.length)).join("");
  const parameterRows = [];
  for (const id of ids) {
    const p = parameter(id);
    const assigned = p?.values?.length;
    const value = assigned ? p.values.map(text).join(" · ") : p ? "Unassigned" : "Definition missing";
    const choice = p?.select;
    const choices = choice ? `<small>${choice["how-many"] === "one-or-more" ? "One or more choices" : "One choice"}</small>
      <ul>${choice.choice.map(v => `<li>${text(v)}</li>`).join("")}</ul>` : "";
    parameterRows.push(`<li class="review-param"><div class="row">
      <div><b>${esc(p?.label || id)}</b>${p?.label ? `<small class="mono">${esc(id)}</small>` : ""}</div>
      <span class="${assigned ? "param-value" : "param-gap"}">${value}</span></div>${choices}</li>`);
  }
  const body = `<section class="source-review">
    ${prompt("Control question", question)}${prompt("Suggested improvement", suggestion)}
    ${requirement}
    ${section("Parameters", ids.size && `<ul>${parameterRows.join("")}</ul>`, ids.size, ids.size <= 3)}
    ${proof}
    ${section(question ? "Assessment steps" : "Assessment objectives", stepRows && `<ol>${stepRows}</ol>`, checks ? coverage : steps.length)}
    ${section("Assessment methods", methodRows && `${checks ? "<small>Suggested by the catalog. Record the work performed under Evidence.</small>" : ""}<ul>${methodRows}</ul>`, methodNames.length <= 30 ? esc(methodNames) : methods.length)}
    ${section("Evidence requests", requests && `<ul>${requests}</ul>`, evidence.length)}
    ${section("Guidance", notes, parts.map(([label]) => label).join(" · ") || guidance.length)}
    ${section("Related controls", references && `<ul>${references}</ul><small>Each control requires a separate assessment.</small>`, related.length)}
  </section>`;
  return { heading, body };
}
