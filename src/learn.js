// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const guide = "https://pages.nist.gov/OSCAL/learn/concepts/layer/";
function showLearn() {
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
          "Assessment Results",
          "assessment-results.json",
          "An observation records what the assessor saw. A finding says whether that evidence satisfies the objective.",
        ],
        [
          "Assessment Plan",
          "assessment-plan.json",
          "The assessor defines what to examine, how to test it and which systems to include.",
        ],
        [
          "System Security Plan",
          "ssp.json",
          "The system owner describes the system boundary and how controls work. This viewer covers only the selected inventory and checker.",
        ],
        [
          "Profile",
          "profile.json",
          "A profile selects and tailors controls for a particular scope.",
        ],
        [
          "Catalog",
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
        <div><b>Reviewer decision</b><p>If the minutes are missing, choose <b>Needs evidence</b> and record what to request. Save the review and export the draft JSON before closing the tab.</p></div>
      </div>
    </article>
  </div>`;
  const example = $("lessoncase");
  function demonstrate(present) {
    const { question, components, id, field, value, pass, gap } =
      practiceInventory(example.value, present);
    const inventory = { bomFormat: "CycloneDX", specVersion: "1.7", components };
    const rule = inventoryChecks(inventory).checks.find((r) => r.id === id);
    $("lessonquestion").textContent = question;
    $("lessonresult").innerHTML = `<dl>
      <dt>Source field</dt><dd><code>${field}</code> · ${present ? value : "Absent"}</dd>
      <dt>Observation</dt><dd>${esc(rule.detail)}</dd>
      <dt>Finding</dt><dd><strong class="${
        rule.pass ? "learnpass" : "learngap"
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

// Practice data stays separate from the user's inventory and review.
function practiceInventory(topic, present) {
  if (topic === "software") {
    const tax = { type: "library", "bom-ref": "lib-tax", name: "Tax" };
    if (present) tax.version = "2.1";
    return {
      id: "software-version",
      question: "A checkout service uses two libraries. Does its software inventory record a version for each one?",
      components: [
        { type: "library", "bom-ref": "lib-cart", name: "Cart", version: "1.0" },
        tax,
      ],
      field: "Tax · version",
      value: tax.version,
      pass: "Both versions are recorded. Check the deployed build to confirm they match.",
      gap: "The Tax library has no recorded version. Check the build manifest before deciding whether it needs an update.",
    };
  }
  const protocolProperties = { type: "tls", version: "1.3" };
  const value = "TLS_AES_128_GCM_SHA256";
  if (present) protocolProperties.cipherSuites = [{ name: value }];
  return {
    id: "tls-inventory",
    question: "A service records TLS 1.3. Does its cryptographic inventory also name a cipher suite?",
    components: [
      {
        type: "cryptographic-asset",
        "bom-ref": "example-tls",
        name: "TLS",
        cryptoProperties: { assetType: "protocol", protocolProperties },
      },
    ],
    field: "TLS · cipherSuites",
    value,
    pass: "The suite is recorded. Check which connections enforce the required settings.",
    gap: "The inventory omits the suite name. Check the service configuration to see which suites it allows.",
  };
}
