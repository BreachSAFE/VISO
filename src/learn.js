// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
const guide = "https://pages.nist.gov/OSCAL/learn/concepts/layer/";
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

function practiceDocument(components) {
  return { bomFormat: "CycloneDX", specVersion: cycloneDxVersion, components };
}

function governanceExample(minutes) {
  const decision = minutes ? satisfiedLabel : "Needs evidence";
  return {
    question: "Did the designated executive approve the June payroll access exception?",
    evidence: minutes
      ? "Charter and signed minutes from the June meeting"
      : "Approved charter naming the CISO as the approver",
    observation: minutes
      ? "The minutes record the CISO’s approval of the payroll access exception on 12 June."
      : "The CISO can approve exceptions. The charter says nothing about the June request.",
    label: "Reviewer decision", status: decision, tone: decisionTone[decision],
    next: minutes
      ? "Record the approval date and cite both documents in the rationale."
      : "Request the signed minutes or an approval record for this exception.",
    models: {
      catalog: "The control requires the designated executive to approve access exceptions.",
      profile: "The payroll baseline selects the exception approval control.",
      "system-security-plan": "The payroll team routes exception requests to the CISO and retains the decisions.",
      "assessment-plan": "Examine the charter and compare the named approver with the June decision record.",
      "assessment-results": minutes
        ? "The reviewer can support a satisfied finding for this exception with the charter and minutes."
        : "The observation establishes who has authority. VISO uses “Needs evidence” while the reviewer waits to make a finding.",
    },
    output: "In New, drop the charter and minutes into Add evidence. Link them in Controls. Export → Save assessment (.zip) keeps the files and decision together. OSCAL findings cover inventory checks only.",
  };
}

// Exercise the same evaluator, export and reference traversal as a local inventory.
// Scope the practice export to the one objective shown in the lesson.
async function inventoryExample(topic, present) {
  const sample = practiceInventory(topic, present);
  const doc = practiceDocument(sample.components);
  const bytes = fflate.strToU8(JSON.stringify(doc));
  const { name, hash, evaluation } = await readInventory({ name: "Practice inventory" }, bytes, doc);
  const check = evaluation.checks.find(r => r.id === sample.id);
  const { docs, parsed } = assessedSource(name, hash, doc, { ...evaluation, checks: [check] }).packs.imported;
  const [item] = parsed.items;
  return {
    question: sample.question,
    evidence: sample.field + " · " + (present ? sample.value : "Absent"),
    observation: item.refs[0].description,
    label: "Field check", status: fieldStatus(check.pass), tone: item.category,
    next: check.pass ? sample.pass : sample.gap,
    models: {
      catalog: esc(item.label),
      profile: `The practice profile selects one check, “${esc(check.title)}”.`,
      "system-security-plan": "The system boundary for this example includes one " + evaluation.kind + " and VISO’s local inventory checker.",
      "assessment-plan": "Test the recorded fields in this inventory against the selected objective.",
      "assessment-results": `The finding for <code>${esc(item.f.target["target-id"])}</code> is <code>${esc(item.state)}</code>. It covers only this field check.`,
    },
    output: "VISO links the observation to the inventory by its SHA-256 digest. Keep the inventory with the OSCAL export.",
    files: parsed.docs.slice().reverse(), docs,
  };
}

const lessonModels = {
  catalog: ["Catalog", "Requirements"],
  profile: ["Profile", "Scope"],
  "system-security-plan": ["System Security Plan", "Implementation"],
  "assessment-plan": ["Assessment Plan", "Method"],
  "assessment-results": ["Assessment Results", "Findings"],
};

function showExample({ question, evidence, observation, label, status, tone, next, models, files, docs, output }) {
  $("lessonquestion").textContent = question;
  $("lessonresult").innerHTML = `<dl>
    <dt>Evidence</dt><dd>${esc(evidence)}</dd>
    <dt>Observation</dt><dd>${esc(observation)}</dd>
    <dt>${label}</dt><dd><strong class="pill ${tone}">${icon(tone === "pass" ? "check" : "alert")}${esc(status)}</strong></dd>
  </dl><h3>Next step</h3><p>${esc(next)}</p>`;
  const trace = $("lessontrace");
  const steps = files || Object.keys(lessonModels).map(key => ({ key }));
  trace.innerHTML = steps.map(({key, name}, i) => {
    const [title, purpose] = lessonModels[key];
    const inspect = name ? `<button class="link" data-practice-file="${esc(name)}">${icon("code")}View ${esc(name)}</button>` : "";
    return `<details ${key === "assessment-results" ? "open" : ""}>
      <summary><span>0${i + 1}</span>${title}<small class="badge">${purpose}</small></summary>
      <p>${models[key]}</p>${inspect}
    </details>`;
  }).join("") + `<p class="learnnote">${esc(output)}</p>`;
  for (const link of trace.querySelectorAll("[data-practice-file]")) {
    const file = link.dataset.practiceFile;
    link.onclick = () => panel(file, dump(docs[file]));
  }
}

function showLearn() {
  const topics = [
    ["governance", "Manual review", "Governance", "", "review"],
    ["software", "Software bill of materials", "SBOM", "info", "code"],
    ["tls", "Cryptographic bill of materials", "CBOM", "pass", "shield"],
  ];
  $("screen").innerHTML = `<section id="practice">
    <div class="summary-head spread">
      <div><h2>Learn OSCAL</h2><span class="sub">Open Security Controls Assessment Language</span></div>
      <a class="link" href="${guide}" target="_blank" rel="noopener noreferrer">NIST models ${icon("arrow")}</a>
    </div>
    ${metricTiles("topic", topics, topics[0][0])}
    <div class="lesson">
      <article class="panel">
        <h3 id="lessonquestion"></h3>
        <div class="reviewtabs" role="group" aria-label="Available evidence">
          <button data-example="missing"></button><button data-example="present"></button>
        </div>
        <div id="lessonresult" aria-live="polite"></div>
      </article>
      <article class="panel">
        <h3>How the OSCAL models connect</h3>
        <div id="lessontrace"></div>
        <p class="sub">A <a class="link" href="${guide}assessment/poam/" target="_blank" rel="noopener noreferrer">Plan of Action and Milestones</a> tracks risks and remediation. VISO keeps follow-ups in the review ZIP and does not export a POA&amp;M.</p>
      </article>
    </div>
    <div class="row endnote">${icon("info")}Practice data only. Your files and reviews stay unchanged.</div>
  </section>`;
  const cards = $("practice").querySelectorAll("[data-topic]");
  const choices = $("practice").querySelectorAll("[data-example]");
  let revision = 0;
  async function demonstrate(topic, present) {
    const request = ++revision;
    const manual = topic === "governance";
    const labels = manual ? ["Charter only", "Charter + minutes"] : ["Field missing", "Field recorded"];
    for (const card of cards) card.setAttribute("aria-pressed", String(card.dataset.topic === topic));
    choices.forEach((button, i) => {
      button.textContent = labels[i];
      const recorded = button.dataset.example === "present";
      button.setAttribute("aria-pressed", String(recorded === present));
      button.onclick = () => demonstrate(topic, recorded);
    });
    try {
      const example = manual ? governanceExample(present) : await inventoryExample(topic, present);
      if (request === revision && cards[0].isConnected) showExample(example);
    } catch (error) {
      if (request !== revision || !cards[0].isConnected) return;
      $("lessonquestion").textContent = "Practice check unavailable";
      $("lessonresult").textContent = error.message;
      $("lessontrace").replaceChildren();
    }
  }
  for (const card of cards) card.onclick = () => demonstrate(card.dataset.topic, false);
  demonstrate(topics[0][0], false);
}
