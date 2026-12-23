// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const guide =
  "https://github.com/BreachSAFE/BreachSAFE-Compliance-Viewer/blob/main/docs/explanation/oscal-overview.md";
function showLearn() {
  $("screen").innerHTML = `<section class="overview learnhero">
    <div><div class="kicker">Learn · Open Security Controls Assessment Language</div>
    <h2>OSCAL overview</h2>
    <div class="hint">Follow one inventory field from a recorded fact to an assessment finding.</div></div>
    <a class="btn addpack" href="${guide}" target="_blank" rel="noopener noreferrer">Full guide on GitHub ${icon(
    "arrow"
  )}</a>
  </section>
  <div class="lesson">
    <article class="panel">
      <div class="row spread"><h2>What changes the finding?</h2><span class="muted">Practice inventory</span></div>
      <p>One TLS entry has a protocol version. Does it also name a cipher suite?</p>
      <div class="reviewtabs" role="group" aria-label="Example inventory">
        <button data-example="missing">Field missing</button>
        <button data-example="present">Field recorded</button>
      </div>
      <div id="lessonresult" aria-live="polite"></div>
      <p class="learnnote">This example runs the viewer’s field check. Your files and review decisions stay unchanged.</p>
    </article>
    <article class="panel">
      <h2>Inside the OSCAL export</h2>
      <p>Start with the results. Each file points to the next one.</p>
      ${[
        [
          "Assessment Results",
          "assessment-results.json",
          "The finding names the tested objective. Its observation records the rule, time and source digest.",
        ],
        [
          "Assessment Plan",
          "assessment-plan.json",
          "What was tested, on which subject and by which activity? This plan describes the local checks.",
        ],
        [
          "System Security Plan",
          "ssp.json",
          "What system was in scope? This export represents one inventory and its local checker.",
        ],
        [
          "Profile",
          "profile.json",
          "Which controls were selected? Here the profile selects the applicable field checks.",
        ],
        [
          "Catalog",
          "catalog.json",
          "What does each check require? The catalog defines the objective targeted by the finding.",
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
    <article class="panel learnwide"><h2>What a reviewer can conclude</h2>
    <div class="learnmap"><div><b>NIST CSF 2.0 · PR.DS-02</b><p>A recorded suite helps describe data in transit. The reviewer still needs the relevant data flows and evidence of protection.</p></div>
    <div><b>SCF · CRY-04</b><p>The Secure Controls Framework asks about the inventory of suites and protocols. One record leaves scope and maintenance open.</p></div>
    <div><b>Remediation · POA&amp;M</b><p>A plan of action and milestones tracks accepted work on a risk. A missing field first calls for a closer look at the source.</p></div></div>
    </article>
  </div>`;
  function demonstrate(present) {
    const protocolProperties = { type: "tls", version: "1.3" };
    if (present)
      protocolProperties.cipherSuites = [{ name: "TLS_AES_128_GCM_SHA256" }];
    const example = {
      bomFormat: "CycloneDX",
      specVersion: "1.7",
      components: [
        {
          type: "cryptographic-asset",
          "bom-ref": "example-tls",
          name: "TLS",
          cryptoProperties: { assetType: "protocol", protocolProperties },
        },
      ],
    };
    const rule = inventoryChecks(example).checks.find(
      (r) => r.id === "tls-inventory"
    );
    $("lessonresult").innerHTML = `<dl>
      <dt>Source field</dt><dd><code>cipherSuites</code> · ${
        present ? "1 named suite" : "Absent"
      }</dd>
      <dt>Observation</dt><dd>${esc(rule.detail)}</dd>
      <dt>Finding</dt><dd><strong class="${
        rule.pass ? "learnpass" : "learngap"
      }">${rule.pass ? "Satisfied" : "Not satisfied"}</strong> · <code>${esc(
      rule.id
    )}_obj</code></dd>
    </dl><p>${
      rule.pass
        ? "The entry now passes the field check. A reviewer still needs evidence that the configuration is enforced."
        : "The inventory omits the suite name. This finding alone cannot tell us what the service actually uses."
    }</p>`;
    for (const button of document.querySelectorAll("[data-example]"))
      button.setAttribute(
        "aria-pressed",
        String((button.dataset.example === "present") === present)
      );
  }
  for (const button of document.querySelectorAll("[data-example]"))
    button.onclick = () => demonstrate(button.dataset.example === "present");
  demonstrate(false);
}
