/*
 * SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 */
function showOldLesson() {
  $("screen").innerHTML = `<section class="overview learnhero">
    <div><div class="kicker">Open Security Controls Assessment Language</div>
    <h2>Learn OSCAL</h2>
    <div class="hint">OSCAL gives teams a common format for security requirements, system descriptions and assessment results.</div></div>
    <a class="btn addpack" href="${guide}" target="_blank" rel="noopener noreferrer">OSCAL models at NIST ${icon(
    "arrow"
  )}</a>
  </section>
  <div class="lesson">
    <article class="panel">
      <div class="row spread">
        <h2>Try a field check</h2>
        <select id="lessoncase" aria-label="Practice example">
          <option value="software">Software versions (SBOM)</option>
          <option value="tls">TLS cipher suites (CBOM)</option>
        </select>
      </div>
      <p id="lessonquestion"></p>
      <div class="reviewtabs" role="group" aria-label="Example inventory">
        <button data-example="missing">Field missing</button>
        <button data-example="present">Field recorded</button>
      </div>
      <div id="lessonresult" aria-live="polite"></div>
      <p class="learnnote">These examples use practice data. Your files and reviews stay unchanged.</p>
    </article>
    <article class="panel">
      <h2>Trace the OSCAL export</h2>
      <p>Follow the references from a finding back to the requirement.</p>
      ${[
        [
          lessonModels["assessment-results"][0],
          "assessment-results.json",
          "An observation records what the assessor saw. A finding says whether that evidence satisfies the objective.",
        ],
        [
          lessonModels["assessment-plan"][0],
          "assessment-plan.json",
          "The assessor defines what to examine, how to test it and which systems to include.",
        ],
        [
          lessonModels["system-security-plan"][0],
          "ssp.json",
          "The system owner describes the system boundary and how controls work. This viewer covers only the selected inventory and checker.",
        ],
        [
          lessonModels["profile"][0],
          "profile.json",
          "A profile selects and tailors controls for a particular scope.",
        ],
        [
          lessonModels["catalog"][0],
          "catalog.json",
          "A catalog defines the controls and their objectives. The finding points to the objective that was tested.",
        ],
      ]
        .map(
          ([title, file, body], i) =>
            `<details ${!i ? "open" : ""}><summary><span>0${
              i + 1
            }</span>${title}</summary><code>${file}</code><p>${body}</p></details>`
        )
        .join("")}
    </article>
    <article class="panel learnwide">
      <h2>Who is accountable for cybersecurity?</h2>
      <div class="learnmap">
        <div><b>Control</b><p>A governance review asks which executive owns cybersecurity decisions. A software inventory cannot answer that question.</p></div>
        <div><b>Evidence</b><p>Request the approved charter naming the executive. Check meeting minutes from the review period for decisions they made.</p></div>
        <div><b>Reviewer decision</b><p>If minutes are missing, choose <b>Needs evidence</b>. Attach the charter, save the review and choose <b>Export → Save assessment (.zip)</b>.</p></div>
      </div>
    </article>
  </div>`;
  const example = $("lessoncase");
  function demonstrate(present) {
    const { question, components, id, field, value, pass, gap } =
      practiceInventory(example.value, present);
    const inventory = practiceDocument(components);
    const rule = inventoryChecks(inventory).checks.find((r) => r.id === id);
    $("lessonquestion").textContent = question;
    $("lessonresult").innerHTML = `<dl>
      <dt>Source field</dt><dd><code>${field}</code> · ${present ? value : "Absent"}</dd>
      <dt>Observation</dt><dd>${esc(rule.detail)}</dd>
      <dt>Finding</dt><dd><strong class="pill ${
        rule.pass ? "pass" : "error"
      }">${rule.pass ? "Satisfied" : "Not satisfied"}</strong> · <code>${esc(
      rule.id
    )}_obj</code></dd>
    </dl><p>${rule.pass ? pass : gap}</p>`;
    for (const button of document.querySelectorAll("[data-example]"))
      button.setAttribute(
        "aria-pressed",
        String((button.dataset.example === "present") === present)
      );
  }
  example.onchange = () => demonstrate(false);
  for (const button of document.querySelectorAll("[data-example]"))
    button.onclick = () => demonstrate(button.dataset.example === "present");
  demonstrate(false);
}
