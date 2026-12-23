// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Use one review model for display and draft export. Links are never decisions.
function reviewContext(c, id) {
  const packs = payload.reviewSources;
  if (Object.hasOwn(packs, c.sha256) && typeof packs[c.sha256] === "string") {
    const bytes = Uint8Array.from(atob(packs[c.sha256]), ch => ch.charCodeAt(0));
    packs[c.sha256] = JSON.parse(fflate.strFromU8(fflate.gunzipSync(bytes)));
  }
  const index = c.context || packs[c.sha256];
  if (!index || !Object.hasOwn(index, id)) return;
  const record = index[id], bindings = Object.entries(rulesFor(c, id) || {});
  const steps = record.steps.map(([key, label, text]) => ({
    id: key, label, text,
    rules: bindings.filter(([, ids]) => ids.includes(key)).map(([rule]) => rule),
  }));
  return { ...record, steps };
}

function sourcePanel(record, check, title) {
  if (!record) return "";
  const { statement, question, guidance = [], steps, evidence = [], related = [] } = record;
  const section = (name, body, count = "", open = false) => body ?
    `<details ${open ? "open" : ""}><summary>${icon("chev")}${name}<span class="badge">${count}</span></summary>${body}</details>` : "";
  const prose = lines => lines.map(([, label, text]) =>
    `<div class="source-prose">${label ? "<b>" + esc(label) + "</b> " : ""}${esc(text)}</div>`).join("");
  const linked = steps.filter(s => s.rules.length).length;
  const checks = individualChecks(check);
  const stepRows = steps.map(s => {
    const matches = checks.filter(r => s.rules.includes(r.id));
    const state = !s.rules.length ? "No linked check" : !matches.length ? "No inventory result" :
      matches.every(r => r.pass) ? "Fields present" : "Evidence gap";
    const tone = !matches.length ? "" : matches.every(r => r.pass) ? "pass" : "warning";
    return `<li class="review-step"><div class="step-label ${tone}">${esc(s.label || s.id)} · ${state}</div>
      <div class="source-prose">${esc(s.text)}</div>${matches.map(r => `<small>${esc(r.detail)}</small>`).join("")}</li>`;
  }).join("");
  const requests = evidence.map(([key, name, description]) =>
    `<li><b class="mono">${esc(key)}</b> ${esc(name)}<small>${esc(description)}</small></li>`).join("");
  const references = related.map(([name, key]) =>
    `<li>${esc(name)} · <b class="mono">${esc(key)}</b></li>`).join("");
  const inTitle = statement.length === 1 && statement[0][2] === title;
  return `<section class="source-review">
    ${question ? `<div class="source-question"><b class="kicker">Control question</b><div class="source-prose">${esc(question)}</div></div>` : ""}
    ${inTitle ? "" : section("Control statement", prose(statement), "", !question && statement.length <= 5)}
    ${section("Assessment steps", stepRows && `<ol>${stepRows}</ol>`, linked + " of " + steps.length + " linked", steps.length <= 7)}
    ${section("Evidence requests", requests && `<ul>${requests}</ul>`, evidence.length)}
    ${section("Guidance", prose(guidance), guidance.length)}
    ${section("Related controls", references && `<ul>${references}</ul><small>Each control requires a separate assessment.</small>`, related.length)}
  </section>`;
}
