// Narrow evidence checks. These are not framework verdicts.
const cycloneDxVersion = "1.7";
const checkVersion = "1.0.0";
const uuid = () => crypto.randomUUID();
const hasText = (x) => typeof x === "string" && Boolean(x.trim());
function inventoryChecks(doc) {
  if (
    doc?.bomFormat !== "CycloneDX" ||
    doc.specVersion !== cycloneDxVersion ||
    !Array.isArray(doc.components)
  )
    throw Error(
      `Choose a CycloneDX ${cycloneDxVersion} inventory JSON file with a components array.`
    );
  const assets = [],
    software = [];
  const softwareTypes = new Set([
    "application",
    "framework",
    "library",
    "container",
    "platform",
    "operating-system",
    "device-driver",
    "firmware",
  ]);
  function visit(list) {
    for (const c of list) {
      if (!c || typeof c !== "object" || Array.isArray(c) || !hasText(c.type))
        throw Error("Invalid component in the inventory.");
      if (c.type === "cryptographic-asset") assets.push(c);
      if (softwareTypes.has(c.type)) software.push(c);
      if (c.components !== undefined) {
        if (!Array.isArray(c.components))
          throw Error("Invalid child components.");
        visit(c.components);
      }
    }
  }
  visit(doc.components);
  if (!assets.length && !software.length)
    throw Error(
      "No cryptographic assets or supported software components in this inventory."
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
  const verdict = decideInventory(doc, assets, software, tls);
  const complete = verdict?.["tls-inventory"]?.matched ?? 0;
  for (const a of tls) {
    const p = a.cryptoProperties.protocolProperties;
    const suites = Array.isArray(p.cipherSuites)
      ? p.cipherSuites.filter((s) => hasText(s?.name))
      : [];
    for (const s of suites) names.add(s.name.trim());
  }
  const checks = assets.length
    ? [
        {
          id: "asset-identity",
          paths: ["components[].name", "components[].bom-ref"],
          summary: quantity(assets.length, "asset"),
          title: "Cryptographic asset identity",
          objective:
            "Every cryptographic asset has a name and a distinct nonblank BOM reference.",
          detail: `${quantity(
            assets.length,
            "cryptographic asset"
          )}, ${named} named, ${quantity(
            unique.size,
            "distinct nonblank reference"
          )}.`,
          related: "ID.AM-02",
        },
      ]
    : [];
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
      detail: `${complete} of ${tls.length} TLS records complete. ${quantity(
        names.size,
        "distinct named suite"
      )}.`,
      related: "PR.DS-02",
    });
  if (software.length) {
    const namedSoftware = software.filter((item) => hasText(item.name)).length;
    const versioned = verdict?.["software-version"]?.matched;
    const refs = new Set(
      software.map((item) => item["bom-ref"]).filter(hasText)
    );
    checks.push(
      {
        id: "software-identity",
        title: "Software component identity",
        paths: ["components[].name", "components[].bom-ref"],
        objective:
          "Each recorded software component has a name and a distinct nonblank BOM reference.",
        detail: `${quantity(
          software.length,
          "software component"
        )}, ${namedSoftware} named, ${refs.size} distinct nonblank references.`,
        summary: quantity(software.length, "software component"),
        related: "ID.AM-02",
      },
      {
        id: "software-version",
        title: "Software version coverage",
        paths: ["components[].version"],
        objective: "Each recorded software component has a nonblank version.",
        detail: `${versioned} of ${software.length} software components have a recorded version.`,
        summary: `${versioned} of ${software.length} versioned`,
      }
    );
  }
  const supplemental = assets.length ? scfInventoryChecks(verdict) : [];
  if (software.length) {
    const { matched, total } = verdict["software-supplier"];
    supplemental.push({
      id: "software-supplier",
      title: "Software supplier names",
      paths: ["components[].supplier.name"],
      objective: "Each supported software record names a supplier. Review other supplier evidence separately.",
      detail: `${matched} of ${total} software components have a supplier name.`,
      summary: `${matched} of ${total} with supplier names`,
    });
  }
  for (const check of [...checks, ...supplemental]) {
    const result = verdict?.[check.id];
    if (typeof result?.pass !== "boolean")
      throw Error("OPA returned no decision for " + check.id);
    check.pass = result.pass;
    check.engine = "opa-wasm";
    check.policySha256 = policySha256;
  }
  return {
    kind: software.length ? (assets.length ? "Inventory" : "SBOM") : "CBOM",
    software: software.length,
    cryptoAssets: assets.length,
    checks,
    supplemental,
    count: assets.length + software.length,
    tls: assets.length ? tls.length : undefined,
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
    "oscal-version": oscalVersion,
  });
  const prop = (name, value) => ({
    name,
    value,
    ns: "urn:breachsafe:compliance:inventory",
  });
  const { checks, tls, kind } = assessment;
  const scope =
    "Recorded fields in one CycloneDX inventory. No organizational compliance determination." +
    (tls === 0 ? " No TLS entries recorded. The TLS check was skipped." : "");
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
      metadata: meta(kind + " evidence profile"),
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
              title: kind,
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
      metadata: meta("Offline " + kind + " assessment plan"),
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
      ...(r.engine ? [prop("engine", r.engine), prop("policy-sha256", r.policySha256)] : []),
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
          "SHA-256 of the exact input bytes. Retain the original inventory separately.",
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
      metadata: meta(name + " · " + kind + " evidence"),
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
// Scope counts to the displayed pair so a saved and a local copy cannot double count.
function inventoryKind(ids) {
  const kinds = new Set(
    ids.map((w) => bundle[w].evaluation?.kind).filter(Boolean)
  );
  return kinds.size === 1 ? [...kinds][0] : "Inventory";
}
function activeInventories(selecting = false) {
  if (selecting || page === "compare" || (applied && page !== "library"))
    return reviewTargets().filter(w => bundle[w].cbom);
  if (bundle[t]?.reviewId && bundle[t].cbom) return [t];
  if (page !== "library" && !bundle[t]?.cbom) return [];
  const all = loadedInventories();
  return all.filter(
    (id, i) => all.findIndex((w) => bundle[w].hash === bundle[id].hash) === i
  );
}
const loadedInventories = () =>
  Object.keys(bundle).filter((w) => bundle[w].cbom && !bundle[w].reviewId);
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
  const sources = activeInventories(),
    button = $("reassess");
  button.hidden = !sources.length || Boolean(applied && page !== "library");
  $("coverage").hidden = page !== "library" || !sources.length;
  if (!sources.length) return;
  for (const w of loadedInventories()) {
    if (!bundle[w].evaluation) bundle[w] = evaluateSource(bundle[w], false);
  }
  button.querySelector("span").textContent =
    sources.length > 1 ? "Reassess all" : "Reassess";
  button.title = `Run local checks on ${quantity(
    sources.length,
    "loaded file"
  )} across all active catalogs`;
}
function reassess() {
  const sources = activeInventories();
  for (const w of sources) bundle[w] = evaluateSource(bundle[w], true);
  const reviewing = applied && page !== "library";
  if (reviewing) render(reviewView);
  else if (page !== "library" && current().native) render();
  const problems = sources.filter((w) => bundle[w].evaluation.error);
  $("asof").textContent = problems.length
    ? `${problems.length} of ${sources.length} files could not be checked`
    : (reviewing || (page !== "library" && current().native)
        ? "Reassessed at "
        : "Files checked at ") + new Date().toLocaleTimeString("en-GB");
  // Keep the review in place. For saved reports or unrelated catalogs,
  // show the actual rerun without implying a new third-party assessment.
  if (
    problems.length ||
    page === "library" ||
    (applied
      ? !linkedControls(applied, reviewTargets()).length
      : !current().native)
  )
    showFrameworks();
}
function choiceRow(value, label, hint, current) {
  return `<button class="choice" data-choice="${esc(value)}"${current ? ' aria-current="true"' : ''}>
    <div><b>${esc(label)}</b>${hint ? "<span>" + esc(hint) + "</span>" : ""}</div>${icon(current ? "check" : "chev")}</button>`;
}
function choicePanel(title, placeholder, content, choose) {
  const search = placeholder ? `<label class="search">${icon("search")}<input type="search" aria-label="${placeholder}" placeholder="${placeholder}"></label>` : "";
  panel(title, `<section class="choices">${search}${content}<p role="status" hidden>No matches</p></section>`);
  const list = $("dcontent").querySelector(".choices");
  const input = list.querySelector("input");
  const buttons = [...list.querySelectorAll("[data-choice]")];
  for (const button of buttons) button.onclick = () => {
    dialog.close();
    if (!button.hasAttribute("aria-current")) choose(button.dataset.choice);
  };
  if (!input) return;
  input.focus();
  input.oninput = () => {
    const query = input.value.trim().toLowerCase();
    const evidence = list.querySelector(".inventory-checks");
    if (query && evidence) evidence.open = false;
    for (const b of buttons) b.hidden = !b.textContent.toLowerCase().includes(query);
    for (const el of list.querySelectorAll(".choice-group")) {
      el.hidden = !el.querySelector("[data-choice]:not([hidden])");
      if (el.tagName === "DETAILS") el.open = Boolean(query) || Boolean(el.querySelector("[aria-current]"));
    }
    list.querySelector('[role="status"]').hidden = buttons.some(b => !b.hidden);
  };
}
function showSubjects(assessing) {
  const subjects = Object.entries(bundle).filter(([, x]) => !x.archived);
  const rows = subjects.map(([id, x]) => choiceRow(id, assessmentLabel(x),
    [x.framework && caption(x.framework), x.evaluation?.kind].filter(Boolean).join(" · "), id === t));
  if (assessing) rows.push(choiceRow("open", "Open files…"));
  choicePanel("Select subject", subjects.length > 1 && "Search subjects", rows.join(""), target);
}
$("coverage").onclick = () => showFrameworks();
function showFrameworks(selecting = false) {
  const sources = activeInventories(selecting);
  const catalogs = availableCatalogs().map((c) => {
    const scope = scopedCatalog(c);
    return { c, scope, rows: sources.length ? linkedControls(scope, sources) : [] };
  });
  const selected = catalogs.find(({ scope }) => scope.scope);
  const linked = catalogs.filter(({ rows }) => rows.length);
  const rules = new Set(
    linked.flatMap(({ c, rows }) => rows.flatMap(([id]) => Object.keys(rulesFor(c, id) || {})))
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
            `<p><b>${esc(r.title)} · ${fieldStatus(r.pass)}</b><br>${esc(r.detail)}</p>`
        )
        .join("")}
      ${
        e.tls === 0 ? "<p>TLS check skipped. No TLS records.</p>" : ""
      }</div></details>`;
    })
    .join("");
  const reports = selecting ? Object.entries(reportOptions()) : [];
  const reportRows = reports.map(([id, name]) => choiceRow(id, name, "", !applied && k === id)).join("");
  const catalogButton = ({ c, scope, rows }) => choiceRow(catalogKey(c),
    caption(c), [scope.scope, rows.length ? rows.map(([id]) => id.toUpperCase()).join(" · ")
      : sources.length ? "No linked evidence" : ""].filter(Boolean).join(" · "),
    selecting && applied && catalogKey(c) === catalogKey(applied));
  const heading = (label, body) => `<section class="choice-group"><h3>${esc(label)}</h3>${body}</section>`;
  const other = catalogs.filter(x => !x.rows.length);
  const more = other.length ? `<details class="choice-group" ${!linked.length || other.some(({c}) => applied && catalogKey(c) === catalogKey(applied)) ? "open" : ""}>
    <summary>${icon("chev")}No linked evidence (${num(other.length)})</summary>${other.map(catalogButton).join("")}</details>` : "";
  const summary = [quantity(sources.length, inventoryKind(sources) === "Inventory" ? "file" : inventoryKind(sources)),
    quantity(checks.length, "check"), quantity(gaps, "gap")].join(" · ");
  const evidence = sources.length ? `<details class="inventory-checks"${selecting ? "" : " open"}>
    <summary>${icon("chev")}${esc(summary)} · Across catalogs</summary>
    ${selecting && applied ? `<button class="btn" data-act="reassess">${icon("refresh")}Rerun inventory checks</button>` : ""}
    ${details}</details>
    ${selected ? `<p class="coveragenote"><b>${esc(caption(selected.c))} · ${esc(selected.scope.scope)}</b> · ${selected.rows.length
      ? quantity(selected.rows.length, "control") + " with evidence in scope" : "No linked evidence in this scope."}</p>` : ""}` : "";
  const groups = sources.length ?
    (linked.length ? heading(linked.length + " of " + catalogs.length + " catalogs with evidence", linked.map(catalogButton).join("")) : "") + more :
    [...groupedCatalogs(catalogs.map(x => x.c))].map(([name, items]) =>
      heading(name, items.map(c => catalogButton(catalogs.find(x => x.c === c))).join(""))).join("");
  choicePanel(selecting ? "Select framework" : inventoryKind(sources) + " coverage", "Search frameworks or control IDs",
    evidence + (reportRows ? heading("Assessment results", reportRows) : "") + groups, value => {
      if (selecting) return selectReport(value);
      const c = availableCatalogs().find(c => catalogKey(c) === value);
      const scope = scopedCatalog(c);
      const linkedSource = sources.find(w => linkedControls(scope, [w]).length);
      if (!bundle[t]?.cbom || (linkedSource && !linkedControls(scope, [t]).length)) {
        t = linkedSource || sources[0];
        k = uploaded() ? "imported" : "pqc";
      }
      selectedCatalog = c;
      selectFramework(c);
      if (page !== "compare" || peers().length < 2) page = "report";
      render();
      scrollTo(0, 0);
    });
}
async function fileDigest(bytes) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0")
  ).join("");
}
async function readInventory(file, bytes, doc, expectedHash) {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.randomUUID)
    throw Error(
      "Open the viewer as a local file, on localhost or over HTTPS to calculate the inventory digest."
    );
  const hash = await fileDigest(bytes);
  if (expectedHash && hash !== expectedHash)
    throw Error("Inventory does not match the saved assessment.");
  doc ??= JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  const summary = inventoryChecks(doc);
  const subject = doc.metadata?.component?.name;
  const name = (hasText(subject) ? subject : file.name).trim().slice(0, 240);
  return { name, hash, cbom: doc, inventoryBytes: new Uint8Array(bytes), evaluation: summary };
}
