// Narrow evidence checks. These are not framework verdicts.
const checkVersion = "1.0.0";
const uuid = () => crypto.randomUUID();
const hasText = (x) => typeof x === "string" && Boolean(x.trim());
function inventoryChecks(doc) {
  if (
    doc?.bomFormat !== "CycloneDX" ||
    doc.specVersion !== "1.7" ||
    !Array.isArray(doc.components)
  )
    throw Error(
      "Choose a CycloneDX 1.7 CBOM JSON file with a components array."
    );
  const assets = [];
  function visit(list) {
    for (const c of list) {
      if (!c || typeof c !== "object" || Array.isArray(c) || !hasText(c.type))
        throw Error("Invalid component in the inventory.");
      if (c.type === "cryptographic-asset") assets.push(c);
      if (c.components !== undefined) {
        if (!Array.isArray(c.components))
          throw Error("Invalid child components.");
        visit(c.components);
      }
    }
  }
  visit(doc.components);
  if (!assets.length)
    throw Error(
      "No cryptographic assets in this inventory. No assessment was generated."
    );
  const refs = assets.map((a) => a["bom-ref"]).filter(hasText);
  const unique = new Set(refs);
  const named = assets.filter((a) => hasText(a.name)).length;
  const tls = assets.filter(
    (a) =>
      a.cryptoProperties?.assetType === "protocol" &&
      a.cryptoProperties.protocolProperties?.type?.toLowerCase?.() === "tls"
  );
  const names = new Set();
  let complete = 0;
  for (const a of tls) {
    const p = a.cryptoProperties.protocolProperties;
    const suites = Array.isArray(p.cipherSuites)
      ? p.cipherSuites.filter((s) => hasText(s?.name))
      : [];
    for (const s of suites) names.add(s.name.trim());
    if (hasText(a["bom-ref"]) && hasText(p.version) && suites.length)
      complete++;
  }
  const checks = [
    {
      id: "asset-identity",
      paths: ["components[].name", "components[].bom-ref"],
      summary: quantity(assets.length, "asset"),
      title: "Cryptographic asset identity",
      objective:
        "Every cryptographic asset has a name and a distinct nonblank BOM reference.",
      pass: unique.size === assets.length && named === assets.length,
      detail: `${quantity(
        assets.length,
        "cryptographic asset"
      )}, ${named} named, ${quantity(
        unique.size,
        "distinct nonblank reference"
      )}.`,
      related: "ID.AM-02",
    },
  ];
  if (tls.length)
    checks.push({
      id: "tls-inventory",
      paths: [
        "components[].bom-ref",
        "cryptoProperties.protocolProperties.version",
        "cryptoProperties.protocolProperties.cipherSuites[].name",
      ],
      summary:
        quantity(tls.length, "TLS record") +
        " · " +
        quantity(names.size, "suite"),
      title: "TLS inventory fields",
      objective:
        "Each recorded TLS entry has a reference, protocol version and at least one named cipher suite.",
      pass: complete === tls.length,
      detail: `${complete} of ${tls.length} TLS records complete. ${quantity(
        names.size,
        "distinct named suite"
      )}.`,
      related: "PR.DS-02",
    });
  return {
    checks,
    supplemental: scfInventoryChecks(doc, assets),
    count: assets.length,
    tls: tls.length,
    suites: names.size,
    checkedAt: new Date().toISOString(),
  };
}
// Keep OSCAL imports relative so the extracted documents can be resolved offline.
function oscalZip(docs) {
  const files = Object.fromEntries(
    Object.entries(docs).map(([name, doc]) => [
      name,
      fflate.strToU8(JSON.stringify(doc, null, 2)),
    ])
  );
  return fflate.zipSync(files, { level: 6 });
}
function makeResults(name, hash, assessment, context) {
  const time = assessment.checkedAt;
  const meta = (title) => ({
    title,
    "last-modified": time,
    version: checkVersion,
    "oscal-version": "1.2.3",
  });
  const prop = (name, value) => ({
    name,
    value,
    ns: "urn:breachsafe:compliance:inventory",
  });
  const { checks, tls } = assessment;
  const scope =
    "Evidence fields in one saved CBOM. No organizational compliance determination." +
    (!tls ? " No TLS entries recorded. The TLS check was skipped." : "");
  const catalog = {
    catalog: {
      uuid: uuid(),
      metadata: meta("BreachSAFE inventory evidence checks"),
      controls: checks.map((r) => ({
        id: r.id,
        title: r.title,
        parts: [
          { id: r.id + "_stmt", name: "statement", prose: r.objective },
          {
            id: r.id + "_obj",
            name: "assessment-objective",
            prose: r.objective,
          },
        ],
      })),
    },
  };
  const profile = {
    profile: {
      uuid: uuid(),
      metadata: meta("CBOM evidence profile"),
      imports: [{ href: "catalog.json", "include-all": {} }],
      merge: { "as-is": true },
    },
  };

  const component = uuid();
  const ssp = {
    "system-security-plan": {
      uuid: uuid(),
      metadata: meta("Offline inventory review"),
      "import-profile": { href: "profile.json" },
      "system-characteristics": {
        "system-ids": [{ id: "urn:sha256:" + hash }],
        "system-name": name,
        description: scope,
        "system-information": {
          "information-types": [
            {
              uuid: uuid(),
              title: "CBOM",
              description: "One CycloneDX document.",
            },
          ],
        },
        status: { state: "operational" },
        "authorization-boundary": { description: scope },
      },
      "system-implementation": {
        users: [{ uuid: uuid(), title: "Local reviewer" }],
        components: [
          {
            uuid: component,
            type: "software",
            title: "BreachSAFE inventory evidence checker",
            description: scope,
            status: { state: "operational" },
          },
        ],
      },
      "control-implementation": {
        description: scope,
        "implemented-requirements": checks.map((r) => ({
          uuid: uuid(),
          "control-id": r.id,
          "by-components": [
            {
              "component-uuid": component,
              uuid: uuid(),
              description: r.objective,
            },
          ],
        })),
      },
    },
  };

  const controls = {
    "control-selections": [
      { "include-controls": checks.map((r) => ({ "control-id": r.id })) },
    ],
  };
  const subject = { type: "component", "subject-uuid": component };
  const subjects = [{ type: "component", "include-subjects": [subject] }];
  const activity = {
    uuid: uuid(),
    title: "Evaluate inventory field coverage",
    description: scope,
    props: [{ name: "method", value: "TEST" }],
    "related-controls": controls,
  };
  const plan = {
    "assessment-plan": {
      uuid: uuid(),
      metadata: meta("Offline CBOM assessment plan"),
      "import-ssp": { href: "ssp.json" },
      "reviewed-controls": controls,
      "assessment-subjects": subjects,
      "local-definitions": { activities: [activity] },
      tasks: [
        {
          uuid: uuid(),
          type: "action",
          title: activity.title,
          description: scope,
          "associated-activities": [
            { "activity-uuid": activity.uuid, subjects },
          ],
        },
      ],
    },
  };

  const observations = checks.map((r) => ({
    uuid: uuid(),
    title: r.title,
    description: r.detail,
    methods: ["TEST"],
    collected: time,
    subjects: [subject],
    props: [
      prop("rule-id", r.id),
      prop("rule-version", checkVersion),
      prop("sha256", hash),
      prop("severity", r.pass ? "pass" : "warning"),
      prop("requirement", r.objective),
      ...(r.related && (!context || context.short === "NIST CSF 2.0")
        ? [prop("related-csf-outcome", r.related)]
        : []),
      ...(context
        ? [
            prop("review-catalog-uuid", context.uuid),
            prop("review-catalog-version", context.version),
            prop("review-control", r.control),
            ...r.steps.map((step) => prop("supporting-step", step)),
          ]
        : []),
    ],
    "relevant-evidence": [
      {
        href: "urn:sha256:" + hash,
        description:
          "SHA-256 of the exact input bytes. Retain the original CBOM separately.",
      },
    ],
  }));
  const findings = checks.map((r, i) => ({
    uuid: uuid(),
    title: r.title,
    description: r.detail,
    target: {
      type: "objective-id",
      "target-id": r.id + "_obj",
      status: { state: r.pass ? "satisfied" : "not-satisfied" },
    },
    "related-observations": [{ "observation-uuid": observations[i].uuid }],
    remarks: scope,
  }));
  const ar = {
    "assessment-results": {
      uuid: uuid(),
      metadata: meta(name + " · CBOM evidence"),
      "import-ap": { href: "assessment-plan.json" },
      results: [
        {
          uuid: uuid(),
          title: "Inventory evidence checks",
          description: scope,
          start: time,
          end: time,
          "reviewed-controls": controls,
          observations,
          findings,
        },
      ],
    },
  };

  if (!validateOSCAL(ar))
    throw Error(
      "Generated results failed schema validation. " +
        validateOSCAL.errors[0].message
    );
  return {
    "assessment-results.json": ar,
    "assessment-plan.json": plan,
    "ssp.json": ssp,
    "profile.json": profile,
    "catalog.json": catalog,
  };
}
function assessedSource(name, hash, cbom, evaluation) {
  const docs = makeResults(name, hash, evaluation);
  const p = { docs, rawname: "imported", native: true };
  p.parsed = build(p);
  return {
    name,
    hash,
    cbom,
    evaluation,
    at: evaluation.checkedAt,
    count: evaluation.count,
    tls: evaluation.tls,
    raw: { imported: JSON.stringify(docs["assessment-results.json"], null, 2) },
    packs: { imported: p },
  };
}
// A CBOM is the input. Catalogs are different views of the same evidence.
const loadedInventories = () =>
  Object.keys(bundle).filter((w) => bundle[w].cbom);
function evaluateSource(x, refresh) {
  try {
    const evaluation = inventoryChecks(x.cbom);
    if (refresh && x.packs.imported?.native) {
      return assessedSource(x.name, x.hash, x.cbom, evaluation);
    }
    return { ...x, evaluation };
  } catch (e) {
    return { ...x, evaluation: { checks: [], error: e.message } };
  }
}
function showReassess() {
  const sources = loadedInventories(),
    button = $("reassess");
  button.hidden = $("coverage").hidden = !sources.length;
  $("assesslabel").textContent = sources.length ? "Load CBOM" : "Assess CBOM";
  if (!sources.length) return;
  for (const w of sources) {
    if (!bundle[w].evaluation) bundle[w] = evaluateSource(bundle[w], false);
  }
  button.querySelector("span").textContent =
    sources.length > 1 ? "Reassess all" : "Reassess";
  button.title = `Run local checks on ${quantity(
    sources.length,
    "loaded CBOM"
  )} across all active catalogs`;
}
$("reassess").onclick = () => {
  const sources = loadedInventories();
  for (const w of sources) bundle[w] = evaluateSource(bundle[w], true);
  const reviewing = $("reviewrows");
  if (reviewing) reviewing.dispatchEvent(new Event("reviewchange"));
  else if (page !== "library" && current().native) render();
  const problems = sources.filter((w) => bundle[w].evaluation.error);
  $("asof").textContent = problems.length
    ? `${problems.length} of ${sources.length} CBOMs could not be checked`
    : (reviewing || (page !== "library" && current().native)
        ? "Reassessed at "
        : "CBOMs checked at ") + new Date().toLocaleTimeString("en-GB");
  // Keep the review in place. For saved reports or unrelated catalogs,
  // show the actual rerun without implying a new third-party assessment.
  if (
    problems.length ||
    page === "library" ||
    (applied
      ? !linkedControls(applied, reviewTargets()).length
      : !current().native)
  )
    showCoverage();
};
$("coverage").onclick = showCoverage;
function showCoverage() {
  const sources = loadedInventories();
  const catalogs = availableCatalogs().map((c) => ({
    c,
    rows: linkedControls(c, sources),
  }));
  const linked = catalogs.filter(({ rows }) => rows.length);
  const rules = new Set(
    linked.flatMap(({ c, rows }) => rows.map(([id]) => ruleFor(c, id)))
  );
  const runChecks = (e) => [
    ...e.checks,
    ...(e.supplemental || []).filter((r) => rules.has(r.id)),
  ];
  const checks = sources.flatMap((w) => runChecks(bundle[w].evaluation));
  const gaps = checks.filter((r) => !r.pass).length;
  const details = sources
    .map((w) => {
      const { name, evaluation: e } = bundle[w];
      const results = runChecks(e);
      const result =
        e.error ||
        `${quantity(results.length, "check")} · ${quantity(
          results.filter((r) => !r.pass).length,
          "gap"
        )}`;
      return `<details class="sourcechecks"><summary>${icon("chev")}${esc(
        name
      )} · ${esc(result)}</summary><div class="linehint">
      ${
        e.checkedAt
          ? `<small>Checked ${date(e.checkedAt)} · v${checkVersion}</small>`
          : ""
      }
      ${results
        .map(
          (r) =>
            `<p><b>${esc(r.title)} · ${
              r.pass ? "Fields present" : "Evidence gap"
            }</b><br>${esc(r.detail)}</p>`
        )
        .join("")}
      ${
        e.tls === 0 ? "<p>TLS check skipped. No TLS records.</p>" : ""
      }</div></details>`;
    })
    .join("");
  panel(
    "CBOM coverage",
    `<h3>${quantity(sources.length, "CBOM")} · ${quantity(
      checks.length,
      "check"
    )} · ${quantity(gaps, "gap")}</h3>
    ${details}
    <p class="coveragenote">Local inventory checks only. Saved reports and manual decisions stay unchanged.</p>
    <h3>${linked.length} of ${catalogs.length} catalogs with evidence</h3>` +
      [...linked, ...catalogs.filter(({ rows }) => !rows.length)]
        .map(
          ({ c, rows }) =>
            `<button class="choice" data-coverage="${library.indexOf(
              c
            )}"><div>${esc(caption(c))}<span>${
              rows.length
                ? esc(rows.map(([id]) => id.toUpperCase()).join(" · "))
                : "No linked evidence"
            }</span></div>${icon("chev")}</button>`
        )
        .join("")
  );
  for (const b of $("dcontent").querySelectorAll("[data-coverage]"))
    b.onclick = () => {
      dialog.close();
      const c = library[+b.dataset.coverage];
      const linkedSource = sources.find((w) => linkedControls(c, [w]).length);
      if (!bundle[t].cbom || (linkedSource && !linkedControls(c, [t]).length)) {
        t = linkedSource || sources[0];
        k = uploaded() ? "imported" : "pqc";
      }
      selectedCatalog = applied = c;
      if (page !== "compare" || peers().length < 2) page = "report";
      render();
      scrollTo(0, 0);
    };
}
async function readInventory(file) {
  if (file.size > 20 * 1024 * 1024) throw Error("Choose a CBOM up to 20 MiB.");
  const bytes = await file.arrayBuffer();
  const doc = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  );
  const summary = inventoryChecks(doc);
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.randomUUID)
    throw Error(
      "Open the viewer as a local file, on localhost or over HTTPS to calculate the CBOM digest."
    );
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0")
  ).join("");
  const subject = doc.metadata?.component?.name;
  const name = (hasText(subject) ? subject : file.name).trim().slice(0, 240);
  return assessedSource(name, hash, doc, summary);
}
function assessPicker(catalog, selected, comparing = page === "compare", side) {
  const replacing = side !== undefined;
  const addSecond =
    comparing && uploaded() && current().native && peers().length === 1;
  const prompt = replacing
    ? "Choose or drop a CBOM"
    : addSecond
    ? "Add a second CBOM or choose two"
    : comparing
    ? "Choose or drop two CBOMs"
    : "Choose or drop one or two CBOMs";
  const hint = replacing
    ? "Keep " +
      esc(bundle[peers()[1 - side]].name) +
      " on the " +
      (side ? "left" : "right") +
      "." +
      (!uploaded() && !applied
        ? " Both files will use CBOM evidence checks. Saved reports stay unchanged."
        : "")
    : addSecond
    ? "Compare with " + esc(bundle[t].name) + "."
    : comparing
    ? "Compare inventory evidence side by side."
    : "Choose one inventory to assess or two to compare.";
  panel(
    replacing
      ? side
        ? "Replace right CBOM"
        : "Replace left CBOM"
      : comparing
      ? "Compare CBOMs"
      : catalog
      ? "Assess CBOM · " + caption(catalog)
      : "Assess CBOM",
    `<p>${hint}</p><button class="drop" id="cbomdrop">${icon(
      "upload"
    )}<b>${prompt}</b><span>CycloneDX 1.7 JSON · up to 20 MiB each</span></button><input type="file" id="cbomfile" ${
      replacing ? "" : "multiple"
    } accept=".json,application/json" hidden><p role="alert" id="cbomerror"></p><p>Inventory checks run locally. Files stay on your device.</p>${
      comparing && !replacing
        ? '<button class="link" data-act="compare-oscal">Compare OSCAL results</button>'
        : ""
    }`
  );
  const drop = $("cbomdrop"),
    input = $("cbomfile"),
    err = $("cbomerror");
  async function assess(files) {
    if (drop.disabled || !files.length) return;
    drop.disabled = true;
    try {
      if (files.length > 2) throw Error("Select at most two CBOMs.");
      if (replacing && files.length !== 1) throw Error("Choose one CBOM.");
      if (comparing && !replacing && !addSecond && files.length !== 2)
        throw Error("Select two CBOMs to compare.");
      // Drop events lose their FileList after the first await. Stage the complete
      // selection before replacing either side of the current comparison.
      const staged = [];
      for (const file of Array.from(files)) {
        try {
          staged.push(await readInventory(file));
        } catch (e) {
          throw Error(
            file.name +
              " · " +
              (e instanceof SyntaxError ? "Invalid JSON." : e.message)
          );
        }
      }
      if (!drop.isConnected || !dialog.open) return;
      const pair = comparing || staged.length === 2;
      if (
        !replacing &&
        staged.length === 1 &&
        uploaded() &&
        current().native &&
        (pair || staged[0].hash !== bundle[t].hash)
      )
        staged.push(bundle[t]);
      if (replacing) replaceComparedSource(side, staged[0]);
      else setInventorySources(staged);
      if (page === "library") applied = undefined;
      page = pair ? "compare" : "report";
      dialog.close();
      if (catalog && !pair) return applyCatalog(catalog, selected);
      if (catalog) selectedCatalog = applied = catalog;
      render();
      scrollTo(0, 0);
    } catch (e) {
      err.textContent =
        e instanceof SyntaxError
          ? "Invalid JSON. Choose a single CycloneDX document."
          : e.message;
    } finally {
      drop.disabled = false;
      input.value = "";
    }
  }
  drop.onclick = () => input.click();
  input.onchange = (e) => assess(e.target.files);
  drop.ondragover = (e) => e.preventDefault();
  drop.ondrop = (e) => {
    e.preventDefault();
    assess(e.dataTransfer.files);
  };
}
