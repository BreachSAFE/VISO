/*
 * SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 */
const { test, expect } = require("@playwright/test");
const { randomUUID } = require("node:crypto");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const { version } = require("../package.json");
const url = pathToFileURL(resolve(__dirname, "../dist/index.html")).href;
async function choose(page, selector, option) {
  await page.click(selector);
  const row = typeof option === "string"
    ? page.locator(`#drawer [data-choice="${option}"]`)
    : page.locator("#drawer [data-choice]").filter({ hasText: option.label });
  await expect(row).toHaveCount(1);
  if (!(await row.isVisible())) await page.click("details.choice-group > summary");
  await row.click();
}
async function selected(page, selector) {
  await page.click(selector);
  const key = await page.locator("#drawer [data-choice][aria-current]").getAttribute("data-choice");
  await page.keyboard.press("Escape");
  return key;
}
async function startReview(page) {
  await page.click("#setup [type=submit]");
  if (await page.locator("#summaryview").isVisible()) await page.click("#reviewlink");
}
async function stageInventory(page, name = "example-gap.cdx.json") {
  await page.setInputFiles("#file", resolve(__dirname, "../docs/tutorials", name));
  await expect(page.locator("#staged")).toContainText(name);
}
async function openExport(page) {
  if (await page.locator("#controlsview").isVisible()) await page.click("#reviewsummary");
  await page.click("[data-act=export]");
}
async function revisit(page) {
  await page.click("#reviewsummary");
  await expect(page.locator("#summaryview")).toBeVisible();
  await page.click("#reviewlink");
  await expect(page.locator("#controlsview")).toBeVisible();
}
async function openFiles(page, files) {
  if (await page.locator("#setup").isVisible()) {
    await page.selectOption("#framework", "");
    await page.setInputFiles("#file", files);
    await expect(page.locator("#staged")).toBeVisible();
    await page.click("#setup [type=submit]");
    return;
  }
  if (await page.locator("#openfiles").isVisible()) await page.click("#openfiles");
  else await choose(page, "#target", "open");
  await expect(page.locator("#drawer")).toBeVisible();
  if (files) await page.setInputFiles("#cbomfile", files);
}
const timestamp = "2026-01-01T00:00:00Z";
function assessment(title, state) {
  const id = randomUUID();
  const ar = {
    uuid: randomUUID(),
    metadata: {
      title,
      version: "1",
      "oscal-version": "1.2.3",
      "last-modified": timestamp,
    },
    "import-ap": { href: "https://example.invalid/plan.json" },
    results: [
      {
        uuid: randomUUID(),
        title,
        description: "Offline example",
        start: timestamp,
        "reviewed-controls": { "control-selections": [{ "include-all": {} }] },
        observations: [
          {
            uuid: id,
            description: "Example observation",
            methods: ["TEST"],
            collected: timestamp,
          },
        ],
        findings: [
          {
            uuid: randomUUID(),
            title: "Recorded inventory",
            description: "Example finding",
            target: {
              type: "objective-id",
              "target-id": "inventory",
              status: { state },
            },
            "related-observations": [{ "observation-uuid": id }],
          },
        ],
      },
    ],
  };
  return {
    name: "results.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ "assessment-results": ar })),
  };
}
test("open a clean standalone file offline", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await expect(page.locator(".logo .day")).toHaveAttribute("alt", "BreachSAFE");
  await expect(page.locator(".appversion:visible")).toHaveText(version);
  for (const [width, height] of [[1440, 900], [1152, 510], [390, 844]]) {
    await page.setViewportSize({ width, height });
    const info = page.locator(".buildinfo:visible");
    const contact = info.getByRole("link", { name: "Contact: gregg@breachsafe.io", exact: true });
    await expect(contact).toHaveAttribute("href", "mailto:gregg@breachsafe.io");
    await contact.scrollIntoViewIfNeeded();
    await expect(contact).toBeInViewport({ ratio: 1 });
    const label = await info.locator(".appversion").boundingBox();
    const link = await contact.boundingBox();
    expect(link.y).toBeGreaterThanOrEqual(label.y + label.height);
    expect(link.x).toBeCloseTo(label.x, 0);
  }
  for (const footer of [".railfooter", "footer"]) {
    await expect(page.locator(footer)).not.toContainText(
      /OSCAL|CycloneDX|sbom-tools|evidence checks/
    );
  }
  await expect(page).toHaveTitle("BreachSAFE VISO");
  await expect(page.locator(".pagehead h1")).toHaveText(await page.title());
  await page.click("[data-act=notices]:visible");
  await expect(page.locator("#dcontent h3")).toHaveText(
    (await page.title()) + " " + version
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-act=export]")).toBeHidden();
  const payload = JSON.parse(await page.locator("#payload").textContent());
  expect(payload.bundle).toEqual({});
  expect(payload.library).toHaveLength(51);
  expect(payload.library.filter(c => c.source)).toHaveLength(14);
  expect(new Set(payload.library.map(c => c.uuid + "@" + c.version)).size).toBe(51);
  expect(payload.licenses).toContain("CC BY-SA 4.0");
  await page.setInputFiles("#file", {
    name: "wrong.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      '{"assessment-results":{"metadata":{"oscal-version":"1.2.3"}}}'
    ),
  });
  await expect(page.locator("#error")).toContainText("required");
  await expect(page.locator("[data-act=export]")).toBeHidden();
});
test("both NCUA scopes ship offline with no imported files", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await page.click("#removefiles");
  for (const [label, count] of [["NCUA · 12 CFR Part 748", 61], ["NCUA Part 748 · Cybersecurity selection", 42]]) {
    await page.selectOption("#framework", { label });
    await expect(page.locator("#scopeinfo")).toContainText(count + " selected · 0 with inventory checks");
  }
});

test("FFIEC keeps all 79 procedures unassessed and labels indirect section links", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await page.click("#removefiles");
  await page.selectOption("#framework", { label: "FFIEC · Information Security" });
  await expect(page.locator("#scopeinfo")).toContainText("79 selected · 0 with inventory checks");
  await page.fill("#subject", "Example financial institution");
  await startReview(page);
  await expect(page.locator('[data-subset="unreviewed"]')).toContainText("79");
  await page.fill("#reviewquery", "ffiec-is-06-12");
  await page.locator("[data-review]").first().click();
  const source = page.locator(".source-review");
  await expect(source).toContainText("Suggested handbook section · II.C.10.a");
  await expect(source).toContainText("SCF 2026.4 via section only · CFG-02");
  await expect(source).toContainText("baseline register");
  await expect(source.locator(".review-step", { hasText: "No linked check" })).toHaveCount(1);
});

test("Part 748 starts unassessed with source conditions, manual steps and a limited SCF link", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await openFiles(page, resolve(__dirname, "../docs/tutorials/ncua-part-748.json"));
  await page.click(".addpack[data-apply]");
  await page.click("#startfromcatalog");
  await expect(page.locator("#framework option:checked")).toHaveText("NCUA · 12 CFR Part 748");
  await page.click("#removefiles");
  await page.fill("#subject", "Example credit union");
  await startReview(page);
  await expect(page.locator('[data-subset="unreviewed"]')).toContainText("61");
  await page.locator("[data-review]").filter({ hasText: "72-hour limit" }).click();
  const source = page.locator(".source-review");
  await expect(source).toContainText("earlier applicable trigger");
  await expect(source).toContainText("performed in good faith");
  await expect(source).toContainText("Notification timeline");
  await expect(source).toContainText("SCF 2026.4 · partial · IRO-16.3");
  await expect(source.locator(".review-step", { hasText: "No linked check" })).toHaveCount(2);
});
test("an observation-only report stays searchable without implying any decisions", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  const input = assessment("Readiness check", "satisfied");
  const doc = JSON.parse(input.buffer);
  const result = doc["assessment-results"].results[0];
  delete result.findings;
  result.observations[0].title = "Source match <img>";
  input.buffer = Buffer.from(JSON.stringify(doc));
  await openFiles(page, input);
  await expect(page.locator("#ctx")).toContainText("1 observation");
  await expect(page.locator("#resultlist")).toContainText("Source match <img>");
  await expect(page.locator("#resultlist img, [data-filter], [data-row]")).toHaveCount(0);
  await page.fill("#search", "unrelated");
  await expect(page.locator("#resultlist")).not.toContainText("Example observation");
  await page.fill("#search", "MATCH");
  await expect(page.locator("#resultlist")).toContainText("Example observation");
  await expect(page.locator("#screen")).toContainText("0 findings");
});
test("compare local reports, inspect evidence and export without fetching imports", async ({
  page,
}) => {
  await page.goto(url);
  const calls = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) calls.push(r.url());
  });
  const input = assessment("Test <iframe>", "satisfied");
  await openFiles(page, [
    input,
    assessment("Other", "not-satisfied"),
  ]);
  await expect(page.locator(".peer")).toHaveCount(2);
  await expect(page.locator(".peer").first()).toContainText("Test <iframe>");
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.locator(".peer").first().click();
  await expect(page.locator("[data-filter=pass] strong")).toHaveText("1");
  await page.locator("[data-row]").first().click();
  await page.locator("[data-source]").click();
  await expect(page.locator(".dump")).toContainText("Example observation");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 380, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(380);
  await openExport(page);
  await expect(page.locator(".unavailablepack")).toBeDisabled();
  await expect(page.locator("[data-out=epack]")).toHaveCount(0);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("[data-out=raw]"),
  ]);
  expect(require("node:fs").readFileSync(await download.path())).toEqual(
    input.buffer
  );
  expect(calls).toEqual([]);
});
test("catalog IDs, duplicate handling and crosswalks stay separate from assessment outcomes", async ({
  page,
}) => {
  await page.goto(url + "#library");
  await expect(page.locator("[data-catalog]")).toHaveCount(25);
  await expect(page.locator("#pagerange")).toHaveText("1–25 of 46");
  await page.click("#nextpage");
  await expect(page.locator("[data-catalog]")).toHaveCount(21);
  await expect(page.locator("#pagerange")).toHaveText("26–46 of 46");
  await page.click("[data-lib=archive]");
  await expect(page.locator("[data-catalog]")).toHaveCount(5);
  await page.click("[data-lib=catalogs]");
  await page.fill("#libquery", "rev. 5");
  await expect(page.locator("[data-catalog]")).toHaveCount(5);
  await page.click("#addpack");
  const sample = {
    catalog: {
      uuid: randomUUID(),
      metadata: {
        title: "Test catalog",
        version: "1",
        "oscal-version": "1.2.3",
      },
      controls: [
        {
          id: "sample-1",
          title: "Example control",
          props: [{ name: "mapping", class: "example", value: "3.1" }],
        },
      ],
      "back-matter": {
        resources: [
          {
            title: "Test reference",
            props: [{ name: "focal-document-identifier", value: "example" }],
          },
        ],
      },
    },
  };
  const file = {
    name: "catalog.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(sample)),
  };
  await page.setInputFiles("#catalogfiles", [
    file,
    { ...file, name: "duplicate.json" },
  ]);
  await expect(page.locator("#catalogstatus")).toContainText("Already indexed");
  await page.keyboard.press("Escape");
  await expect(page.locator("#libcount")).toContainText("Unassessed");
  await expect(page.locator("[data-ref]")).toContainText("3.1");
  await expect(page.locator("[data-act=export]")).toBeHidden();
  await page.click("#newassessment");
  await expect(page.locator("#drop")).toBeVisible();
});
test("apply CSF to two files, save an isolated review and export the draft", async ({
  page,
}) => {
  await page.goto(url);
  await openFiles(page, [
    assessment("One", "satisfied"),
    assessment("Two", "not-satisfied"),
  ]);
  await expect(page.locator(".peer")).toHaveCount(2);
  await choose(page, "#pack", { label: "NIST CSF 2.0" });
  await expect(page.locator(".overview")).toContainText("106 active outcomes");
  await expect(page.locator("#coverage")).toBeHidden();
  await expect(page.locator(".overview")).toContainText("0 of 106");
  await page.fill("#reviewquery", "PR.DS-02");
  await expect(page.locator(".choiceCell[data-for=upload]")).toHaveText(
    "Unassessed"
  );
  await page.click(".choiceCell[data-for=upload]");
  await page.fill("#reviewer", "Reviewer");
  await page.fill("#rationale", "Waiting for evidence of full scope");
  await page.click("#savereview");
  await expect(page.locator(".choiceCell[data-for=upload]")).toHaveText(
    "Needs evidence Owner · Unassigned"
  );
  await page.click("#reviewsummary");
  const pair = page.locator(".review-results");
  await expect(pair).toHaveCount(2);
  await expect(pair.locator("[data-metric]", {hasText:"Unreviewed"}).locator("b")).toHaveText(["105", "106"]);
  const unassigned = pair.locator("[data-metric]", {hasText:"Without a remediation owner"});
  await expect(unassigned.locator("b")).toHaveText(["1","0"]);
  await unassigned.first().click();
  await expect(page.locator("#controlsview")).toBeVisible();
  await expect(page.locator("#reviewrows .reviewtitle")).toContainText("PR.DS-02");
  await expect(page.locator("[data-review][data-for=previous]")).toHaveText(
    "Unassessed"
  );
  await openExport(page);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#reviewdownload"),
  ]);
  const draft = JSON.parse(
    require("node:fs").readFileSync(await download.path())
  );
  expect(draft.rows).toHaveLength(212);
  expect(draft.rows.filter((r) => r.decision)).toHaveLength(1);
  expect(draft.rows.find((r) => r.decision).control).toBe("PR.DS-02");
  await page.keyboard.press("Escape");
  await page.click("nav [data-page=library]");
  await page.click("[data-lib=catalogs]");
  await page.fill("#libquery", "csf 2.0");
  await page.click("[data-catalog]");
  await page.fill("#libquery", "GV.OC-01");
  await page.click("#librows [data-apply]");
  await expect(page.locator("#dialogtitle")).toHaveText("GV.OC-01");
  await page.keyboard.press("Escape");
  await choose(page, "#pack", "imported");
  await expect(page.locator(".metric[data-filter=pass] strong")).toHaveText(
    "1"
  );
});
test("assess a local CBOM, link evidence and export a five-document OSCAL bundle", async ({
  page,
}) => {
  const { createHash } = require("node:crypto");
  const { unzipSync, strFromU8 } = require("fflate");
  const calls = [];
  await page.goto(url);
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) calls.push(r.url());
  });
  const links = page.locator("footer .community a");
  await expect(links).toHaveCount(7);
  await expect(links.nth(2)).toHaveAttribute("href", "https://breachsafe.io");
  expect(
    await links.evaluateAll((items) => items.map((a) => a.hostname))
  ).toEqual([
    "github.com",
    "www.linkedin.com",
    "breachsafe.io",
    "github.com",
    "hub.docker.com",
    "test.pypi.org",
    "isitqday.com",
  ]);
  await expect(links.locator("svg")).toHaveCount(7);
  await expect(links.locator("img")).toHaveCount(0);
  await expect(links.nth(4)).toHaveAttribute(
    "href",
    "https://hub.docker.com/r/breachsafe/compliance-viewer"
  );
  const file = {
    name: "example.cdx.json",
    mimeType: "application/json",
    buffer: require("node:fs").readFileSync(
      require.resolve("../docs/tutorials/example.cdx.json")
    ),
  };
  await openFiles(page, file);
  await expect(page.locator("[data-filter=pass] strong")).toHaveText("2");
  await page.click("nav [data-page=proof]");
  await expect(page.locator("[data-doc]")).toHaveCount(5);
  await openExport(page);
  await expect(page.locator(".unavailablepack")).toBeDisabled();
  await expect(page.locator("[data-out=epack]")).toHaveCount(0);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("[data-out=zip]"),
  ]);
  const data = unzipSync(
    require("node:fs").readFileSync(await download.path())
  );
  expect(Object.keys(data).sort()).toEqual([
    "assessment-plan.json",
    "assessment-results.json",
    "catalog.json",
    "profile.json",
    "ssp.json",
  ]);
  const ar = JSON.parse(strFromU8(data["assessment-results.json"]))[
    "assessment-results"
  ];
  expect(ar["import-ap"].href).toBe("assessment-plan.json");
  const plan = JSON.parse(strFromU8(data[ar["import-ap"].href]))[
    "assessment-plan"
  ];
  const ssp = JSON.parse(strFromU8(data[plan["import-ssp"].href]))[
    "system-security-plan"
  ];
  const profile = JSON.parse(
    strFromU8(data[ssp["import-profile"].href])
  ).profile;
  const catalog = JSON.parse(strFromU8(data[profile.imports[0].href])).catalog;
  const r = ar.results[0];
  const objectives = catalog.controls.flatMap((c) =>
    c.parts
      .filter((part) => part.name === "assessment-objective")
      .map((part) => part.id)
  );
  expect(r.findings.map((f) => f.target["target-id"])).toEqual(objectives);
  expect(r.observations[0].props.find((p) => p.name === "sha256").value).toBe(
    createHash("sha256").update(file.buffer).digest("hex")
  );
  expect(r.findings[1]["related-observations"][0]["observation-uuid"]).toBe(
    r.observations[1].uuid
  );
  await page.keyboard.press("Escape");
  await choose(page, "#pack", "csf-2");
  await expect(page.locator(".overview")).toContainText(
    "0 of 106 manually reviewed"
  );
  await expect(page.locator(".overview")).toContainText(
    "2 of 106 outcomes with CBOM evidence"
  );
  await page.fill("#reviewquery", "PR.DS-02");
  await page.click("[data-review]");
  await expect(page.locator("#drawer")).toContainText(
    "Fields present"
  );
  await expect(page.locator("#decision")).toHaveValue("Needs evidence");
  expect(calls).toEqual([]);
});
test("reject other input formats and preserve gaps and skipped checks", async ({
  page,
}) => {
  await page.goto(url);
  const open = async (doc) =>
    page.setInputFiles(await page.locator("#setup").isVisible() ? "#file" : "#cbomfile", {
      name: "sample.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(doc)),
    });
  await page.selectOption("#framework", "");
  await open({ results: [] });
  await expect(page.locator("#error")).toContainText("CycloneDX 1.7");
  const empty = { bomFormat: "CycloneDX", specVersion: "1.7", components: [] };
  await open(empty);
  await expect(page.locator("#error")).toContainText(
    "No cryptographic assets"
  );
  const asset = {
    type: "cryptographic-asset",
    name: "Inventory",
    "bom-ref": "asset",
  };
  await open({ ...empty, components: [asset] });
  await page.getByRole("button", { name: "View inventory checks" }).click();
  await expect(page.locator(".result-caption")).toContainText("TLS check skipped");
  await openFiles(page);
  await open({
    ...empty,
    components: [
      asset,
      {
        ...asset,
        cryptoProperties: {
          assetType: "protocol",
          protocolProperties: { type: "tls" },
        },
      },
    ],
  });
  await expect(page.locator("[data-filter=warning] strong")).toHaveText("2");
  await choose(page, "#pack", "csf-2");
  await expect(
    page.locator(".librow").filter({ hasText: "Evidence gap" })
  ).toHaveCount(2);
});
test("apply a framework first and automatically check a single CBOM upload", async ({
  page,
}) => {
  await page.goto(url + "#library");
  await page.fill("#libquery", "CSF 2.0");
  await page.click("[data-catalog]");
  await page.click(".framework-head [data-apply]");
  await expect(page.locator("#dialogtitle")).toContainText("NIST CSF 2.0");
  await page.setInputFiles(
    "#cbomfile",
    require.resolve("../docs/tutorials/example.cdx.json")
  );
  expect(await selected(page, "#pack")).toBe("csf-2");
  await expect(page.getByRole("button", { name: /reassess/i })).toHaveCount(0);
  await expect(page.locator("#asof")).toHaveText(/Checked at/);
  await expect(page.locator("#reviewrows .checkstate")).toHaveCount(2);
  await choose(page, "#pack", "imported");
  await expect(page.locator("[data-filter=pass] strong")).toHaveText("2");
  await page.click("nav [data-page=proof]");
  await expect(page.locator("[data-doc]")).toHaveCount(5);
});
test("the bundled SCF crosswalk is available offline without importing a catalog", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url + "#library");
  await expect(page.locator(".framework-head")).toContainText("SCF 2026.4");
  await expect(page.locator("[data-lib=controls] strong")).toHaveText("1,606");
  await expect(page.locator("[data-lib=mappings] strong")).toHaveText("275");
  await page.click("#catalogsource");
  await expect(page.locator("#dcontent a")).toHaveAttribute("href", "https://securecontrolsframework.com/");
  await page.keyboard.press("Escape");
  await page.click("[data-lib=mappings]");
  await page.selectOption("#sourcecontrol", "");
  await page.fill("#libquery", "FFIEC");
  await expect(page.locator("[data-ref]")).toContainText("217 mapped");
  await expect(page.locator("[data-ref]")).toContainText("Information Security");
});

test("SCF compares mapped evidence and preserves the review across pages", async ({
  page,
}) => {
  await page.goto(url + "#library");
  await page.click("#addpack");
  const id = "3dff4331-a5b4-4fad-b830-bbcec18ff84d";
  const fixture = (version) => ({
    name: "test-" + version + ".json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        catalog: {
          uuid: id,
          metadata: {
            version,
            title: "Local example " + version,
            "oscal-version": "1.2.3",
          },
          controls: ["gov-01", "ast-04", "cry-04"].map((id) => ({
            id,
            title: "Example " + id,
          })),
        },
      })
    ),
  });
  await page.setInputFiles("#catalogfiles", [
    fixture("other"),
  ]);
  await expect(page.locator("#catalogstatus")).toContainText("test-other.json");
  await page.keyboard.press("Escape");
  await page.click("#newassessment");
  const doc = JSON.parse(
    require("node:fs").readFileSync(
      require.resolve("../docs/tutorials/example.cdx.json")
    )
  );
  const load = async (name) => {
    doc.metadata.component.name = name;
    await openFiles(page, {
      name: name + ".json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(doc)),
    });
    await expect(page.locator("#drawer")).not.toBeVisible();
  };
  await load("First");
  await choose(page, "#pack", "catalog-" + id + "@other");
  await expect(page.locator(".overview")).toContainText("Manual review only");
  await page.click("#pack");
  await expect(page.locator("#dialogtitle")).toHaveText("Select framework");
  await expect(
    page.locator("details.choice-group [data-choice]").filter({ hasText: "Local example other" })
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await choose(page, "#pack", { label: "SCF 2026.4" });
  delete doc.components[0].cryptoProperties.protocolProperties.cipherSuites;
  await load("Second");
  expect(await selected(page, "#pack")).toBe("catalog-" + id + "@2026.4");
  await page.click("nav [data-page=compare]");
  await expect(page.locator(".overview")).toContainText(
    "10 evidence checks · 3 passed · 7 gaps"
  );
  await expect(page.locator(".overview")).toContainText(
    "0 of 1,606 manually reviewed for both"
  );
  await expect(page.locator(".choiceCell:has(.checkstate)")).toHaveCount(10);
  await page.fill("#reviewquery", "gov-01");
  await expect(page.locator(".choiceCell")).toHaveText([
    "Unassessed",
    "Unassessed",
  ]);
  await page.fill("#reviewquery", "cry-04");
  const second = page.locator(".choiceCell[data-for=upload]");
  await expect(second).toContainText("Evidence gap");
  await expect(page.locator(".choiceCell[data-for=previous]")).toContainText(
    "Fields present"
  );
  await second.click();
  await expect(page.locator("#drawer")).toContainText(
    "0 of 1 TLS records complete"
  );
  await page.fill("#reviewer", "Reviewer");
  await page.fill("#rationale", "Request complete inventory");
  await page.click("#savereview");
  await revisit(page);
  await expect(page.locator("#reviewquery")).toHaveValue("cry-04");
  await expect(second).toContainText("Needs evidence");
  await expect(second).toContainText("Evidence gap");
  await expect(page.locator("#asof")).toHaveText(/Checked at|Both files checked/);
  await openExport(page);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("#reviewdownload"),
  ]);
  const { rows } = JSON.parse(
    require("node:fs").readFileSync(await download.path())
  );
  expect(rows).toHaveLength(3212);
  expect(rows.filter((r) => r.evidence)).toHaveLength(10);
  expect(rows.filter((r) => r.decision)).toHaveLength(1);
  expect(rows.find((r) => r.decision)).toMatchObject({
    control: "cry-04",
    source: expect.stringMatching(/^[a-f0-9]{64}$/),
    subject: "Second",
    decision: "Needs evidence",
    evidence: {
      rule: "tls-inventory",
      pass: false,
      version: "1.0.0",
      checkedAt: expect.any(String),
    },
  });
  await page.keyboard.press("Escape");
  await page.click("#reviewlink");
  await page.fill("#reviewquery", "");
  await expect(page.locator(".choiceCell:has(.checkstate)")).toHaveCount(10);
});
test("inspect both inventories and cross-catalog coverage from any baseline", async ({
  page,
}) => {
  await page.goto(url);
  const inputs = require.resolve("../docs/tutorials/example.cdx.json");
  const doc = JSON.parse(require("node:fs").readFileSync(inputs));
  await openFiles(page, inputs);
  await expect(page.locator("[data-filter=pass] strong")).toHaveText("2");
  doc.metadata.component.name = "Second";
  delete doc.components[0].cryptoProperties.protocolProperties.cipherSuites;
  await openFiles(page);
  await page.setInputFiles("#cbomfile", {
    name: "second.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(doc)),
  });
  await expect(page.locator("#target")).toHaveText("Second");
  await expect(page.locator("[data-filter=warning] strong")).toHaveText("1");
  await page.click("nav [data-page=compare]");
  await choose(page, "#pack", { label: "NIST SP 800-53 Rev. 5 · HIGH" });
  await expect(page.locator(".overview")).toContainText(
    "2 of 370 controls with CBOM evidence"
  );
  await expect(page.locator(".overview")).toContainText(
    "0 of 370 manually reviewed for both"
  );
  await expect(page.locator(".cr:has(.checkstate) .reviewtitle small")).toHaveText([
    "CM-8",
    "SC-13",
  ]);
  await revisit(page);
  await expect(
    page.locator(".choiceCell:has(.checkstate)[data-for=upload]").last()
  ).toContainText("Evidence gap");
  await expect(
    page.locator(".choiceCell:has(.checkstate)[data-for=previous]").last()
  ).toContainText("Fields present");
  await page.locator(".choiceCell:has(.checkstate)[data-for=previous]").last().click();
  await expect(page.locator("#dcontent")).toContainText(
    "Verify what is actually enforced"
  );
  await page.keyboard.press("Escape");
  await choose(page, "#pack", {
    label: "NIST SP 800-53 Rev. 5 · PRIVACY",
  });
  await expect(page.locator("#reviewrows .checkstate")).toHaveCount(0);
  await page.click("#pack");
  await expect(page.locator("#dcontent")).toContainText(
    "2 CBOMs · 10 checks · 7 gaps"
  );
  await expect(page.locator("#dcontent")).toContainText(
    "8 of 46 with linked evidence"
  );
  await expect(page.locator(".sourcechecks .sourcechecks")).toHaveCount(2);
  await expect(page.locator("[data-choice^=catalog-], [data-choice=csf-2]")).toHaveCount(46);
  await expect(
    page.locator("[data-choice]").filter({ hasText: "SCF 2026.4" })
  ).toContainText("AST-04 · CRY-04 · QTS-07 · QTS-07.1 · TDA-21.1");
  await expect(
    page.locator("details.choice-group [data-choice]").filter({ hasText: "PRIVACY" })
  ).toHaveCount(1);
  await page.locator("[data-choice]").filter({ hasText: "MODERATE" }).click();
  await expect(page.locator(".cr:has(.checkstate) .reviewtitle small")).toHaveText([
    "CM-8",
    "SC-13",
  ]);
  await expect(page.locator("#reviewrows .choiceCell:has(.checkstate)")).toHaveCount(4);
  await page.click("nav [data-page=library]");
  await page.click("#coverage");
  await expect(page.locator("#dialogtitle")).toHaveText("CBOM coverage");
  await page.locator("[data-choice]").filter({ hasText: "800-171" }).click();
  await expect(page.locator("#reviewrows .checkstate")).toHaveCount(2);
  await choose(page, "#pack", { label: "NIST SP 800-172 Rev. 3" });
  await expect(page.locator("#reviewrows .checkstate")).toHaveCount(1);
});
test("trace the local SCF objectives through evidence, policy review and exported OSCAL", async ({
  page,
}) => {
  const { unzipSync, strFromU8 } = require("fflate");
  const ids = [
    "cry-04",
    "qts-07",
    "qts-07.1",
    "qts-07.2",
    "qts-09.3",
    "qts-09.5",
    "tda-21.1",
  ];
  const catalog = {
    uuid: "bc69f498-c2c8-4f79-90ba-5487e4f8e744",
    metadata: {
      version: "2026.4-dev.1",
      title: "Seven example controls",
      "oscal-version": "1.2.3",
    },
    controls: ids.map((id) => ({ id, title: "Example " + id })),
  };
  const file = (obj) => ({
    name: "example.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(obj)),
  });
  await page.goto(url + "#library");
  await page.click("#addpack");
  await page.setInputFiles("#catalogfiles", file({ catalog }));
  await expect(page.locator("#catalogstatus")).toContainText(
    "7 controls loaded"
  );
  await page.keyboard.press("Escape");
  await page.click(".framework-head [data-apply]");
  const doc = JSON.parse(
    require("node:fs").readFileSync(
      require.resolve("../docs/tutorials/example.cdx.json")
    )
  );
  const tool = { type: "application", name: "Test collector" };
  doc.metadata.timestamp = timestamp;
  doc.metadata.component["bom-ref"] = "subject";
  doc.metadata.tools = { components: [tool] };
  doc.annotations = [
    { timestamp, annotator: { component: tool }, subjects: ["example-tls"] },
    { timestamp, annotator: { component: tool }, subjects: ["absent"] },
  ];
  doc.components.push(
    {
      name: "Algorithm",
      type: "cryptographic-asset",
      "bom-ref": "a",
      cryptoProperties: { assetType: "algorithm" },
    },
    {
      name: "Certificate",
      type: "cryptographic-asset",
      "bom-ref": "c",
      cryptoProperties: {
        assetType: "certificate",
        certificateProperties: {
          notValidBefore: timestamp,
          notValidAfter: "2027-01-01T00:00:00Z",
        },
      },
    }
  );
  doc.dependencies = [{ ref: "subject", provides: ["example-tls", "a", "c"] }];
  const input = file(doc);
  await page.setInputFiles("#cbomfile", input);
  await expect(page.locator(".overview")).toContainText(
    "5 of 7 controls with CBOM evidence"
  );
  await expect(page.locator(".overview")).toContainText(
    "0 of 7 manually reviewed"
  );
  await expect(page.locator(".checkstate")).toHaveCount(5);
  await page.click("[data-scope=all]");
  await expect(page.getByText("Policy review", { exact: true })).toHaveCount(2);
  await page.locator("[data-review]").nth(1).click();
  await expect(page.locator("#dcontent")).toContainText("QTS-07_A02");
  await expect(page.locator("#dcontent")).toContainText(
    "1 linked annotation from Test collector"
  );
  await page.click("#dcontent summary");
  await expect(page.locator("#dcontent details")).toContainText(
    "annotations[].subjects[]"
  );
  await page.keyboard.press("Escape");
  await openExport(page);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("[data-scoped]"),
  ]);
  const zip = unzipSync(require("node:fs").readFileSync(await download.path()));
  expect(Object.keys(zip)).toHaveLength(5);
  const r = JSON.parse(strFromU8(zip["assessment-results.json"]))[
    "assessment-results"
  ].results[0];
  expect(r.findings).toHaveLength(5);
  const f = r.findings.find(
    (f) => f.target["target-id"] === "discovery-record_obj"
  );
  const obs = r.observations.find(
    (o) => o.uuid === f["related-observations"][0]["observation-uuid"]
  );
  const props = Object.fromEntries(obs.props.map((p) => [p.name, p.value]));
  expect(props).toMatchObject({
    "review-catalog-uuid": catalog.uuid,
    "review-control": "qts-07",
    "supporting-step": "QTS-07_A02",
    sha256: require("node:crypto")
      .createHash("sha256")
      .update(input.buffer)
      .digest("hex"),
  });
  expect(
    r.findings.every((f) => !f.target["target-id"].startsWith("qts-"))
  ).toBe(true);
  await page.keyboard.press("Escape");
  doc.annotations[0].subjects = ["absent"];
  doc.dependencies[0].provides = ["example-tls"];
  doc.components[2].cryptoProperties.certificateProperties.notValidAfter =
    timestamp;
  await openFiles(page, file(doc));
  await expect(page.locator(".overview")).toContainText(
    "5 evidence checks · 2 passed · 3 gaps"
  );
});

test("CSF coverage counts unique outcomes independently of reviews for both sources", async ({
  page,
}) => {
  await page.goto(url);
  const input = require.resolve("../docs/tutorials/example.cdx.json");
  const data = JSON.parse(require("node:fs").readFileSync(input));
  for (const name of ["One", "Two"]) {
    data.metadata.component.name = name;
    await openFiles(page, {
      name: name + ".json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await expect(page.locator("#target")).toHaveText(name);
  }
  await page.click("nav [data-page=compare]");
  await choose(page, "#pack", "csf-2");
  const headline = page.locator(".summary strong");
  const manual = page.locator(".summary span");
  await expect(headline).toHaveText("2 of 106 outcomes with CBOM evidence");
  await expect(page.locator(".overview .hint")).toHaveText(
    "4 evidence checks · 4 passed · 0 gaps"
  );
  const width = await page
    .locator(".coveragebar")
    .evaluate((bar) => parseFloat(bar.style.width));
  expect(width).toBeCloseTo(200 / 106);
  await expect(manual).toHaveText("0 of 106 manually reviewed for both");
  for (const who of ["previous", "upload"]) {
    await page
      .locator('.choiceCell[data-for="' + who + '"]')
      .first()
      .click();
    await page.fill("#reviewer", "Reviewer");
    await page.fill("#rationale", "Request inventory history");
    await page.click("#savereview");
    await expect(manual).toHaveText(
      (who === "upload" ? 1 : 0) + " of 106 manually reviewed for both"
    );
  }
  await revisit(page);
  await expect(headline).toHaveText("2 of 106 outcomes with CBOM evidence");
  await expect(manual).toHaveText("1 of 106 manually reviewed for both");
});

function cbomFile(name, version = 1) {
  const doc = JSON.parse(
    require("node:fs").readFileSync(
      require.resolve("../docs/tutorials/example.cdx.json")
    )
  );
  doc.metadata.component.name = name;
  doc.version = version;
  return {
    name: name + ".json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(doc)),
  };
}

test("Compare accepts a pair from an empty viewer and keeps both files on error", async ({
  page,
}) => {
  await page.goto(url);
  await page.click("nav [data-page=compare]");
  await expect(page.locator("#dialogtitle")).toHaveText("Compare files");
  const picker = page.locator("#cbomfile");
  await picker.setInputFiles([cbomFile("West"), cbomFile("East")]);
  const titles = page.locator(".peer h2");
  await expect(titles).toHaveText(["West", "East"]);
  await page.selectOption("#leftsource", "pair");
  await picker.setInputFiles([
    cbomFile("New"),
    {
      name: "issue.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    },
  ]);
  await expect(page.locator("#cbomerror")).toContainText("issue.json");
  await expect(titles).toHaveText(["West", "East"]);
  await picker.setInputFiles([cbomFile("Same"), cbomFile("Same")]);
  await expect(page.locator("#cbomerror")).toContainText("identical");
  await picker.setInputFiles([cbomFile("A"), cbomFile("B"), cbomFile("C")]);
  await expect(page.locator("#cbomerror")).toContainText("at most two");
  await expect(titles).toHaveText(["West", "East"]);
  await picker.setInputFiles([cbomFile("Service", 1), cbomFile("Service", 2)]);
  await expect(titles.first()).toContainText("Service · ");
  expect(new Set(await titles.allTextContents()).size).toBe(2);
});

test("Compare stages either side first and preserves the current review on an invalid pair", async ({ page }) => {
  await page.goto(url);
  await openFiles(page, [cbomFile("First"), cbomFile("Second")]);
  await expect(page.locator(".peer h2")).toHaveText(["First", "Second"]);
  const original = await page.locator(".peer h2").allTextContents();
  await openFiles(page);
  const left = page.getByRole("button", { name: /File 1/ });
  const right = page.getByRole("button", { name: /File 2/ });
  await expect(left).toBeVisible();
  await expect(right).toBeVisible();
  await page.setInputFiles("#cbomfile2", cbomFile("Right"));
  await expect(right).toContainText("Right.json");
  await page.setInputFiles("#cbomfile", assessment("Report", "satisfied"));
  await expect(page.locator("#cbomerror")).toContainText("Compare two inventories");
  await expect(right).toContainText("Right.json");
  await expect(page.locator(".peer h2")).toHaveText(original);
  await page.setInputFiles("#cbomfile", cbomFile("Right"));
  await expect(page.locator("#cbomerror")).toContainText("identical");
  await page.setInputFiles("#cbomfile", cbomFile("Left"));
  await expect(page.locator(".peer h2")).toHaveText(["Left", "Right"]);
  await expect(page.locator("#practice")).toBeHidden();
});

test("Compare accepts individual drops, replaces a pending file and discards it on cancel", async ({ page }) => {
  await page.goto(url);
  await openFiles(page, [cbomFile("First"), cbomFile("Second")]);
  await expect(page.locator(".peer h2")).toHaveText(["First", "Second"]);
  const drop = async (target, name) => {
    const file = cbomFile(name);
    await page.locator(target).evaluate((element, { json, filename }) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([json], filename, { type: "application/json" }));
      element.dispatchEvent(new DragEvent("drop", { dataTransfer, bubbles: true }));
    }, { json: file.buffer.toString(), filename: file.name });
  };
  await openFiles(page);
  await drop("#cbomdrop", "Discard");
  await expect(page.locator("#cbomdrop")).toContainText("Discard.json");
  await page.keyboard.press("Escape");
  await openFiles(page);
  await drop("#cbomdrop2", "Change");
  await expect(page.locator("#cbomdrop2")).toContainText("Change.json");
  await drop("#cbomdrop2", "East");
  await expect(page.locator("#cbomdrop2")).toContainText("East.json");
  await drop("#cbomdrop", "West");
  await expect(page.locator(".peer h2")).toHaveText(["West", "East"]);
});

test("Compare adds a second CBOM to an open inventory and retains the framework", async ({
  page,
}) => {
  await page.goto(url);
  await openFiles(page, cbomFile("One"));
  await choose(page, "#pack", "csf-2");
  await page.click("nav [data-page=compare]");
  await expect(page.locator("#cbomdrop")).toContainText("One");
  // A previous Open files dialog can deliver its queued close event after Compare opens.
  await page.locator("#drawer").evaluate(dialog => dialog.dispatchEvent(new Event("close")));
  await page.setInputFiles("#cbomfile2", cbomFile("Two"));
  await expect(page.locator(".overview .kicker")).toContainText("One / Two");
  expect(await selected(page, "#pack")).toBe("csf-2");
  await expect(page.locator(".choiceCell:has(.checkstate)")).toHaveCount(4);
  await expect(page.locator("#pairinputs")).toBeVisible();
  await expect(page.locator("#target")).toBeHidden();
  await page.selectOption("#rightsource", "pair");
  await page.setInputFiles("#cbomfile", [cbomFile("Three"), cbomFile("Four")]);
  await expect(page.locator(".overview .kicker")).toContainText("Three / Four");
});

test("Compare also accepts two OSCAL files", async ({ page }) => {
  await page.goto(url);
  await page.click("nav [data-page=compare]");
  await page.setInputFiles("#drawer #cbomfile", assessment("A", "satisfied"));
  await expect(page.locator("#cbomdrop")).toContainText("results.json");
  await page.setInputFiles("#drawer #cbomfile2", assessment("B", "not-satisfied"));
  await expect(page.locator(".peer")).toHaveCount(2);
});

test("swap, replace one side and export the chosen inventory", async ({
  page,
}) => {
  await page.goto(url);
  await page.click("nav [data-page=compare]");
  await page.setInputFiles("#cbomfile", [cbomFile("West"), cbomFile("East")]);
  const titles = page.locator(".peer h2");
  await page.getByRole("button", { name: "Swap sources" }).click();
  await expect(titles).toHaveText(["East", "West"]);
  await page.selectOption("#rightsource", "file");
  await expect(page.locator("#dialogtitle")).toHaveText(
    "Replace right inventory"
  );
  await page.setInputFiles("#cbomfile", cbomFile("North"));
  await expect(titles).toHaveText(["East", "North"]);
  await openExport(page);
  await page.selectOption("#exportsource", { label: "North" });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("[data-out=raw]"),
  ]);
  const doc = JSON.parse(
    require("node:fs").readFileSync(await download.path())
  );
  expect(doc["assessment-results"].metadata.title).toContain("North");
  await page.keyboard.press("Escape");
  await choose(page, "#pack", "csf-2");
  await page.selectOption("#leftsource", "file");
  await page.setInputFiles("#cbomfile", cbomFile("South"));
  await expect(page.locator(".overview .kicker")).toContainText(
    "South / North"
  );
  await expect(page.locator(".choiceCell:has(.checkstate)")).toHaveCount(4);
});

test("Open files routes by content and explains incompatible OSCAL models", async ({
  page,
}) => {
  await page.goto(url);
  const file = (data) => ({
    name: "unknown.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  const input = page.locator("#file");
  await input.setInputFiles(file({ profile: {} }));
  await expect(page.locator("#error")).toContainText("resolved catalog");
  await input.setInputFiles(file({ "assessment-plan": {} }));
  await expect(page.locator("#error")).toContainText(
    "Open Assessment Results"
  );
  await input.setInputFiles([
    cbomFile("Test"),
    assessment("Report", "satisfied"),
  ]);
  await expect(page.locator("#error")).toContainText(
    "two inventories or two Assessment Results"
  );
  await input.setInputFiles(
    file({
      catalog: {
        uuid: randomUUID(),
        metadata: {
          title: "Example baseline",
          version: "1",
          "oscal-version": "1.2.3",
        },
        controls: [{ id: "example-1", title: "One example" }],
      },
    })
  );
  await page.getByRole("button", { name: "Open in Frameworks" }).click();
  await expect(page.locator(".framework-head h2")).toHaveText("Example baseline");
  await page.getByRole("button", { name: "Open files" }).click();
  await page.setInputFiles(
    "#cbomfile",
    assessment("Example report", "satisfied")
  );
  await expect(page.locator(".result-caption h2")).toHaveText("Example report");
});

test("software inventories get software checks and no TLS or PQC credit", async ({
  page,
}) => {
  await page.goto(url);
  await openFiles(
    page,
    require.resolve("../docs/tutorials/example.sbom.json")
  );
  await expect(page.locator(".result-caption")).toContainText(
    "2 software components"
  );
  await expect(page.locator(".result-caption")).not.toContainText(
    /TLS|CBOM|cryptographic/
  );
  await expect(page.locator("[data-filter=warning] strong")).toHaveText("1");
  await openExport(page);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.click("[data-out=zip]"),
  ]);
  const { unzipSync, strFromU8 } = require("fflate");
  const zip = unzipSync(require("node:fs").readFileSync(await download.path()));
  expect(Object.keys(zip)).toHaveLength(5);
  const ar = JSON.parse(strFromU8(zip["assessment-results.json"]))[
    "assessment-results"
  ];
  expect(
    ar.results[0].findings.map((f) => [
      f.target["target-id"],
      f.target.status.state,
    ])
  ).toEqual([
    ["software-identity_obj", "satisfied"],
    ["software-version_obj", "not-satisfied"],
  ]);
  for (const bytes of Object.values(zip))
    expect(strFromU8(bytes)).not.toMatch(/CBOM|TLS|QTS-|PR.DS-02/);
  await page.keyboard.press("Escape");
  await choose(page, "#pack", "csf-2");
  await expect(page.locator(".summary strong")).toHaveText(
    "1 of 106 outcomes with SBOM evidence"
  );
  await expect(page.locator("#reviewrows .checkstate")).toHaveCount(1);
  await revisit(page);
  await expect(page.locator("#reviewrows")).toContainText("ID.AM-02");
  await page.fill("#reviewquery", "PR.DS-02");
  await expect(page.locator("#reviewrows")).toContainText("Unassessed");
});

test("mixed inventories retain independent software and crypto findings", async ({
  page,
}) => {
  await page.goto(url);
  const data = JSON.parse(cbomFile("Example").buffer);
  data.components.push({
    type: "application",
    name: "Nested",
    version: "2.0",
    "bom-ref": "abc",
    components: [{ type: "library", name: "Library", "bom-ref": "def" }],
  });
  await openFiles(page, {
    name: "mixed.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.locator(".result-caption")).toContainText(
    "2 software components"
  );
  await expect(page.locator(".result-caption")).toContainText(
    "1 cryptographic asset"
  );
  await expect(page.locator("[data-filter=warning] strong")).toHaveText("1");
  await expect(page.locator("[data-filter=pass] strong")).toHaveText("3");
});

test("one header theme button works on both desktop and mobile", async ({
  page,
}) => {
  await page.goto(url);
  const theme = page.locator("[data-act=mode]");
  await expect(theme).toHaveCount(1);
  await expect(page.locator(".pagehead [data-act=mode]")).toBeVisible();
  await expect(page.locator("html")).toHaveClass("dark");
  await expect(page.locator(".logo .night")).toBeVisible();
  await page.getByRole("button", { name: "Light mode" }).click();
  await expect(page.locator(".logo .day")).toBeVisible();
  await expect(theme).toHaveAttribute("title", "Dark mode");
  await page.setViewportSize({ width: 390, height: 845 });
  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveClass("dark");
  await expect(theme).toHaveAccessibleName("Light mode");
});

test("review actions stay together and follow the active page", async ({
  page, browserName,
}) => {
  await page.goto(url);
  await openFiles(page, [cbomFile("First"), cbomFile("Second")]);
  await page.click("nav [data-page=report]");
  const actions = page.locator(".checktools");
  const open = page.getByRole("button", { name: "Open files" });
  const theme = page.locator("#theme");
  const download = page.locator("[data-act=export]");
  await expect(actions).toHaveCount(1);
  await expect(actions.locator("button:visible")).toHaveText(["Export"]);
  await choose(page, "#pack", "csf-2");
  await expect(actions.locator("button:visible")).toHaveText(["Export"]);
  await page.click("#reviewsummary");
  await expect(actions.locator("button:visible")).toHaveText(["Export"]);
  for (const width of [1480, 815, 580, 411, 390, 320]) {
    await page.setViewportSize({ width, height: 920 });
    const [files, mode, subject, framework, exported] = await Promise.all(
      [page.locator("#newassessment"), theme, page.locator("#target"), page.locator("#pack"), download]
        .map(el => el.boundingBox())
    );
    for (const box of [files, mode, subject, framework, exported]) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    expect(mode.x).toBeGreaterThanOrEqual(files.x + files.width);
    expect(exported.height).toBeCloseTo(framework.height, 2);
    expect(subject.height).toBeCloseTo(framework.height, 2);
    if (width > 1130) {
      expect(exported.y).toBe(framework.y);
      expect(exported.x).toBeGreaterThanOrEqual(framework.x + framework.width);
    } else {
      expect(exported.y).toBeGreaterThanOrEqual(framework.y + framework.height);
      expect(exported.x).toBe(subject.x);
      expect(exported.width).toBeCloseTo(framework.x + framework.width - subject.x, 0);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click("nav [data-page=library]");
  await expect(download).toBeHidden();
  await expect(page.locator(".tools #coverage")).toBeVisible();
  await open.focus();
  // macOS WebKit uses Option+Tab to include buttons in keyboard navigation.
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  for (const id of ["coverage", "theme"]) {
    await page.keyboard.press(tab);
    await expect(page.locator("#" + id)).toBeFocused();
  }
  await page.click("#coverage");
  await expect(page.locator("#dialogtitle")).toContainText("coverage");
  await page.keyboard.press("Escape");
  await page.click("nav [data-page=learn]");
  await expect(actions).toBeHidden();
  await page.click("nav [data-page=report]");
  await expect(page.locator("#controlsview")).toBeVisible();
  await expect(download).toBeVisible();
  await page.click("#reviewsummary");
  await download.click();
  await expect(page.locator("#reviewdownload")).toBeVisible();
});

test("framework export explains when no evidence pack is attached", async ({
  page,
}) => {
  await page.goto(url);
  await openFiles(page, cbomFile("Standalone"));
  await choose(page, "#pack", "csf-2");
  await openExport(page);
  await expect(
    page.getByRole("button", { name: /Download evidence pack/ })
  ).toBeDisabled();
  await expect(page.locator("#dcontent")).toContainText("No original .epack");
  await expect(page.locator("[data-scoped]")).toHaveCount(1);
});

test("the offline OSCAL lesson runs the actual check without changing the review", async ({
  page,
}) => {
  await page.goto(url);
  await openFiles(page, cbomFile("Existing review"));
  await choose(page, "#pack", "csf-2");
  await page.locator("[data-review]").first().click();
  await page.fill("#reviewer", "Reviewer");
  await page.fill("#rationale", "Waiting for maintenance evidence.");
  await page.click("#savereview");
  const heading = page.locator("nav .railtitle", { hasText: "Learn" });
  await expect(heading).toHaveText("Learn");
  await expect(heading).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(heading).toBeHidden();
  await page.click("#navmore");
  await page.click("#drawer [data-page=learn]");
  await page.setViewportSize({ width: 1280, height: 850 });
  await expect(page.locator(".learnhero h2")).toHaveText("Learn OSCAL");
  await expect(page.locator("#lessoncase")).toHaveValue("software");
  await expect(page.locator("#lessonresult")).toContainText("software-version_obj");
  await expect(page.locator("#lessonresult")).toContainText("1 of 2 software");
  await expect(page.locator(".learnwide")).toContainText("Needs evidence");
  await expect(page.locator("#lessonresult strong")).toHaveText(
    "Not satisfied"
  );
  await expect(page.locator(".lesson details")).toHaveCount(5);
  await expect(page.locator("[data-act=export]")).toBeHidden();
  await page.click("[data-example=present]");
  await expect(page.locator("#lessonresult strong")).toHaveText("Satisfied");
  await expect(page.locator("#lessonresult")).toContainText("2 of 2 software");
  await page.selectOption("#lessoncase", "tls");
  await expect(page.locator("#lessonresult")).toContainText("tls-inventory_obj");
  await expect(page.locator("#lessonresult strong")).toHaveText("Not satisfied");
  await expect(page.locator("[data-example=missing]")).toHaveAttribute("aria-pressed", "true");
  await page.click("[data-example=present]");
  await expect(page.locator("#lessonresult strong")).toHaveText("Satisfied");
  await expect(page.locator("#lessonresult")).toContainText("1 of 1 TLS");
  await page.selectOption("#lessoncase", "software");
  await expect(page.locator("#lessonresult")).toContainText("1 of 2 software");
  await expect(page.locator(".learnhero a")).toHaveAttribute(
    "href",
    "https://pages.nist.gov/OSCAL/learn/concepts/layer/"
  );
  await page.click("nav [data-page=report]");
  await expect(page.locator(".overview")).toContainText(
    "1 of 106 manually reviewed"
  );
  await expect(page.locator(".overview")).toContainText("Existing review");
});

test("the launch guide and assessed examples work offline without mixing with a real review", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await page.click('nav [data-page=workbook]');
  await expect(page.locator('[data-page=workbook]')).toHaveAttribute("aria-current", "page");
  const guide = require("node:fs").readFileSync(
    require.resolve("../docs/how-to/new-launch.md"), "utf8"
  );
  const workbook = guide.split("## Learn → Workbook-old")[1];
  const steps = [...workbook.matchAll(/^\d+\. \*\*(.+?)\*\* (.+)$/gm)];
  expect(steps).toHaveLength(3);
  await expect(page.locator("#startguide li b")).toHaveText(steps.map((s) => s[1]));
  await expect(page.locator("#startguide li span")).toHaveText(steps.map((s) => s[2]));
  await expect(page.locator("#practice")).toBeVisible();
  await page.click("#clearpractice");
  await expect(page.locator("#drop")).toBeVisible();
  await page.click("#restorepractice");
  await expect(page.locator("[data-filter=warning] strong")).toHaveText("1");
  await page.click('nav [data-page=compare]');
  await expect(page.locator(".peer")).toHaveCount(2);
  await expect(page.locator('#leftsource [value=file]')).toHaveCount(0);
  await expect(page.locator("#launch")).toBeHidden();
  await page.click('nav [data-page=workbook]');
  await page.selectOption("#sampletopic", "software");
  await expect(page.locator(".result-caption")).toContainText("2 software components");
  await choose(page, "#pack", "csf-2");
  await page.locator("[data-review]").first().click();
  await page.fill("#reviewer", "Practice");
  await page.fill("#rationale", "Practice only");
  await page.click("#savereview");
  await expect(page.locator(".overview")).toContainText("1 of 106 manually reviewed");
  await openFiles(page);
  await page.setInputFiles("#cbomfile", {name:"invalid.json", mimeType:"application/json", buffer:Buffer.from("{}")});
  await expect(page.locator("#cbomerror")).not.toBeEmpty();
  await expect(page.locator("#practice")).toBeVisible();
  await page.setInputFiles("#cbomfile", require.resolve("../docs/tutorials/example.sbom.json"));
  await expect(page.locator("#practice")).toBeHidden();
  await page.click("#target");
  await expect(page.locator('#drawer [data-choice]:not([data-choice="open"])')).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("#pack")).toContainText("NIST CSF 2.0");
  await expect(page.locator(".overview")).toContainText("0 of 106 manually reviewed");
  await openExport(page);
  const [download] = await Promise.all([
    page.waitForEvent("download"), page.click("#reviewdownload"),
  ]);
  const draft = JSON.parse(require("node:fs").readFileSync(await download.path()));
  expect(draft.rows.some((row) => row.decision)).toBe(false);
});

test("control evidence stays with its source and exports as a separate review ZIP", async ({ page }) => {
  const fs = require("node:fs");
  const { createHash } = require("node:crypto");
  const { unzipSync } = require("fflate");
  const notes = ["board minutes", "signed charter"].map((text) => ({
    name: "proof.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(text),
  }));
  await page.context().setOffline(true);
  await page.goto(url);
  await openFiles(page, [cbomFile("First"), cbomFile("Second")]);
  await choose(page, "#pack", "csf-2");
  await page.click("[data-scope=all]");
  await page.fill("#reviewquery", "GV.OC-01");
  const first = page.locator(".choiceCell[data-for=upload]");
  const second = page.locator(".choiceCell[data-for=previous]");
  await first.click();
  await page.fill("#reviewer", "Audit team");
  await page.fill("#rationale", "Confirm the review period.");
  const [picker] = await Promise.all([
    page.waitForEvent("filechooser"), page.click("#addevidence"),
  ]);
  await picker.setFiles(notes);
  await expect(page.locator("#evidencelist li")).toHaveCount(2);
  await expect(page.locator("#decision")).toHaveValue("Needs evidence");
  await page.click("#savereview");
  await expect(first).toContainText("2 files");
  await second.click();
  await expect(page.locator("#evidencelist li")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await first.click();
  await page.locator("[data-remove]").first().click();
  await page.keyboard.press("Escape");
  await first.click();
  await expect(page.locator("#evidencelist li")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await openExport(page);
  async function readDownload(selector) {
    const [download] = await Promise.all([
      page.waitForEvent("download"), page.click(selector),
    ]);
    return fs.readFileSync(await download.path());
  }
  const zip = unzipSync(await readDownload("#reviewzip"));
  const draft = await readDownload("#reviewdownload");
  expect(Buffer.from(zip["BreachSAFE-review.json"])).toEqual(draft);
  const rows = JSON.parse(draft).rows.filter((row) => row.attachments);
  expect(rows).toHaveLength(1);
  expect(rows[0].control).toBe("GV.OC-01");
  expect(rows[0].attachments).toHaveLength(2);
  rows[0].attachments.forEach((item, i) => {
    expect(item.sha256).toBe(createHash("sha256").update(notes[i].buffer).digest("hex"));
    expect(item.bytes).toBeUndefined();
    expect(Buffer.from(zip[item.path])).toEqual(notes[i].buffer);
  });
  const oscal = unzipSync(await readDownload("[data-scoped='0']"));
  expect(Object.keys(oscal)).toHaveLength(5);
  expect(Object.keys(oscal).every((name) => name.endsWith(".json"))).toBe(true);
  await page.keyboard.press("Escape");
  await page.click("#reviewlink");
  await first.click();
  await page.locator("[data-remove]").first().click();
  await page.locator("[data-remove]").first().click();
  await page.click("#savereview");
  await openExport(page);
  await expect(page.locator("#reviewzip")).toHaveCount(0);
});

test("colored tiles filter the assessment and open library sections", async ({ page }) => {
  await page.goto(url + "#workbook");
  for (const filter of ["warning", "pass", "error", ""]) {
    const tile = page.locator(`[data-filter="${filter}"]`);
    await tile.press("Enter");
    await expect(tile).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-row]")).toHaveCount(Number(await tile.locator("strong").innerText()));
  }
  await page.click("nav [data-page=library]");
  for (const key of ["archive", "controls", "mappings", "catalogs"]) {
    const tile = page.locator(`[data-lib="${key}"]`);
    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".metric[aria-pressed=true]")).toHaveCount(1);
  }
});

test("inspect published and community indexes offline, with the previous ISM kept historical", async ({ page }) => {
  const requests = [];
  page.on("request", r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
  await page.goto(url + "#library");
  const rows = page.locator("[data-catalog]");
  for (const [label, count] of [
    ["Secure Controls Framework", 1], ["AWS", 1], ["ComplianceAsCode", 1],
    ["NIST", 10], ["Australia · ISM", 6], ["Australia · E4EIT", 9],
    ["Germany · BSI", 10], ["Community", 5],
  ]) {
    await page.selectOption("#libgroup", label);
    await expect(rows).toHaveCount(count);
  }
  await page.fill("#libquery", "DORA");
  await expect(rows).toHaveCount(2);
  await rows.first().click();
  await expect(page.locator(".framework-head")).toContainText("Draft");
  await page.click("#catalogsource");
  await expect(page.locator("#dcontent a")).toHaveAttribute(
    "href", /^https:\/\/raw\.githubusercontent\.com\/Archimera\/dora-oscal\//
  );
  await expect(page.locator("#dcontent pre")).toHaveText(/^[a-f0-9]{64}$/);
  await page.keyboard.press("Escape");
  await page.click("[data-lib=archive]");
  await page.fill("#libquery", "ISM");
  await expect(rows).toHaveCount(1);
  await rows.click();
  await expect(page.locator(".framework-head")).toContainText("Historical reference");
  await expect(page.locator("[data-apply]")).toHaveCount(0);
  expect(requests).toEqual([]);
});

test("additional catalogs support manual comparison without inheriting NIST credit", async ({ page }) => {
  await page.goto(url);
  await openFiles(page, [cbomFile("One"), cbomFile("Two")]);
  await page.click("#pack");
  const picker = page.locator("#drawer");
  await expect(picker.locator("[data-choice]")).toHaveCount(47);
  await expect(picker).not.toContainText("September 2026");
  await expect(picker).toContainText("SCF 2026.4");
  await page.keyboard.press("Escape");
  for (const [label, count] of [
    ["AWS Security Hub · 452 warnings", "452"], ["CUSP Fedora · Test data", "25"],
    ["Australian ISM", "1,228"], ["BSI TLS minimum standard · Draft", "17"],
    ["E4EIT · Governance and culture", "9"], ["EU AI Act · Community", "50"],
    ["DORA implementation · Draft", "12"],
  ]) {
    await choose(page, "#pack", { label });
    await expect(page.locator(".overview")).toContainText(count + " active controls");
    await expect(page.locator(".overview")).toContainText("Manual review only");
    await expect(page.locator(".overview")).toContainText("manually reviewed for both");
    await expect(page.locator("#reviewrows .checkstate")).toHaveCount(0);
  }
  await openExport(page);
  await expect(page.locator("[data-scoped]")).toHaveCount(0);
  await expect(page.locator("#reviewdownload")).toBeVisible();
  await page.keyboard.press("Escape");
  await choose(page, "#pack", "csf-2");
  await expect(page.locator(".overview")).toContainText("2 of 106 outcomes with CBOM evidence");
});

test("private builds keep one copy of a catalog and reject changes under the same revision", async ({ page }, info) => {
  const fs = require("node:fs");
  const { viewerHTML } = require("../src/build.cjs");
  const catalog = {
    uuid: randomUUID(),
    metadata: { title: "Local test", version: "1", "oscal-version": "1.2.3" },
    controls: [{ id: "org-1", title: "Assign a reviewer" }],
  };
  const source = info.outputPath("catalog.json");
  const copy = info.outputPath("second.json");
  const viewer = info.outputPath("viewer.html");
  fs.writeFileSync(source, JSON.stringify({ catalog }));
  fs.copyFileSync(source, copy);
  fs.writeFileSync(viewer, await viewerHTML({}, [source, copy]));
  await page.goto(pathToFileURL(viewer).href + "#library");
  await page.selectOption("#libgroup", "Local catalogs");
  await expect(page.locator("[data-catalog]")).toHaveCount(1);

  catalog.controls[0].title = "Changed control";
  fs.writeFileSync(copy, JSON.stringify({ catalog }));
  await expect(viewerHTML({}, [source, copy])).rejects.toThrow("Conflicting catalog");
  const archived = require("../src/catalogs/ism.json").find(c => c.historical);
  catalog.uuid = archived.uuid;
  catalog.metadata.version = archived.version;
  fs.writeFileSync(copy, JSON.stringify({ catalog }));
  await expect(viewerHTML({}, [copy])).rejects.toThrow("Conflicting catalog");
});

test("Assess can remove the sample and create separate manual reviews without an inventory", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await expect(page.locator(".setup-heading h2")).toHaveText("New assessment");
  await expect(page.locator("main")).not.toContainText("Try an example");
  await expect(page.locator("#launch")).toBeHidden();
  await expect(page.locator("#framework optgroup option")).toHaveCount(46);
  await page.click("#removefiles");
  await expect(page.locator(".filters")).toBeHidden();
  const start = page.locator("#setup button[type=submit]");
  await page.selectOption("#framework", "csf-2");
  await page.fill("#subject", "   ");
  await start.click();
  await expect(start).toBeVisible();
  await page.fill("#subject", "Payments & records");
  await start.click();
  await expect(page.locator(".overview")).toContainText("0 of 106 manually reviewed");
  await expect(page.locator("#coverage")).toBeHidden();
  const first = await selected(page, "#target");
  await page.locator("[data-review]").first().click();
  await expect(page.locator("#dcontent")).toContainText("Review ID");
  await page.fill("#reviewer", "Owner");
  await page.fill("#rationale", "Verify scope");
  await page.setInputFiles("#evidencefiles", {
    name: "scope.txt", mimeType: "text/plain", buffer: Buffer.from("Payments"),
  });
  await page.click("#savereview");
  await expect(page.locator(".overview")).toContainText("1 of 106 manually reviewed");
  await page.click("#newassessment");
  await page.fill("#subject", "Second scope");
  await page.selectOption("#framework", "csf-2");
  await start.click();
  await expect(page.locator(".overview")).toContainText("0 of 106 manually reviewed");
  await choose(page, "#target", first);
  await expect(page.locator(".overview")).toContainText("1 of 106 manually reviewed");
  await openExport(page);
  await expect(page.locator("#dcontent")).not.toContainText(/OSCAL evidence|\.epack/);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#reviewzip")]);
  const files = require("fflate").unzipSync(require("node:fs").readFileSync(await dl.path()));
  const { rows } = JSON.parse(Buffer.from(files["BreachSAFE-review.json"]));
  expect(rows).toHaveLength(106);
  expect(rows.every((r) => r.subject === "Payments & records" && r.source === first && !r.evidence)).toBe(true);
  expect(Buffer.from(files[rows[0].attachments[0].path]).toString()).toBe("Payments");
});

test("workbook cannot clear or export real evidence for identical source bytes", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await openFiles(page, require.resolve("../docs/tutorials/example-gap.cdx.json"));
  const row = page.locator("[data-review]").first();
  await choose(page, "#pack", "csf-2");
  await row.click();
  await page.fill("#reviewer", "Real reviewer");
  await page.fill("#rationale", "Only for this assessment");
  await page.setInputFiles("#evidencefiles", {
    name: "owner.txt", mimeType: "text/plain", buffer: Buffer.from("Private record"),
  });
  await page.click("#savereview");
  await page.click("nav [data-page=workbook]");
  await choose(page, "#pack", "csf-2");
  await expect(page.locator(".overview")).toContainText("0 of 106 manually reviewed");
  await row.click();
  await expect(page.locator("#reviewer")).toHaveValue("");
  await expect(page.locator("#evidencelist li")).toHaveCount(0);
  await page.fill("#reviewer", "Practice reviewer");
  await page.fill("#rationale", "Practice only");
  await page.click("#savereview");
  await openExport(page);
  await expect(page.locator("#reviewzip")).toHaveCount(0);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#reviewdownload")]);
  const draft = require("node:fs").readFileSync(await dl.path(), "utf8");
  expect(draft).toContain("Practice reviewer");
  expect(draft).not.toContain("Real reviewer");
  await page.keyboard.press("Escape");
  await page.click("#clearpractice");
  await page.click("#reviewlink");
  await expect(page.locator("#pack")).toContainText("NIST CSF 2.0");
  await expect(page.locator("#practice")).toBeHidden();
  await row.click();
  await expect(page.locator("#reviewer")).toHaveValue("Real reviewer");
  await expect(page.locator("#evidencelist li")).toContainText("owner.txt");
});

test("Frameworks can start a manual review and Compare never auto-loads a pair", async ({ page }) => {
  await page.goto(url + "#compare");
  await expect(page.locator("#cbomdrop2")).toBeVisible();
  await expect(page.locator(".peer")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.click("nav [data-page=library]");
  await page.click('[data-apply=""]');
  await page.click("#startfromcatalog");
  await expect(page.locator("#framework option:checked")).toHaveText("SCF 2026.4");
  await page.click("#removefiles");
  await page.fill("#subject", "Corporate");
  await page.click("#setup button[type=submit]");
  await expect(page.locator(".overview")).toContainText("0 of 1,606 manually reviewed");
  await expect(page.locator(".overview")).not.toContainText("evidence checks");
});

test("framework first setup checks the selected file, supports removal and never silently skips errors", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  const start = page.getByRole("button", { name: "Start assessment" });
  await expect(page.locator("#setup h3 span")).toHaveText(["1", "2", "3", "4"]);
  await expect(page.locator("#setup h3 small")).toHaveText([
    "Control catalog or resolved profile", "Assessment scope", "Assessment subject", "Optional · CycloneDX inventory",
  ]);
  await expect(page.getByRole("combobox", { name: "Choose a framework" })).toBeVisible();
  await expect(page.locator("#filepicker input[type=file]")).toHaveCount(1);
  await expect(page.locator("#setup")).not.toContainText(/Workbook|Example data|Review a file/);
  await page.click("#removefiles");
  await expect(page.locator("#subject")).toHaveValue("");
  await page.selectOption("#framework", "");
  await start.click();
  await expect(page.locator("#framework")).toBeFocused();
  await page.selectOption("#framework", "csf-2");
  await expect(page.locator("#frameworkhint")).toBeEmpty();
  await expect(page.locator("#selectionmode option:checked")).toHaveText("All active outcomes (106)");
  await expect(page.locator("#scopeinfo")).toHaveText("106 selected · 2 with inventory checks available");
  await page.setInputFiles("#file", [cbomFile("One"), assessment("Old review", "satisfied")]);
  await expect(page.locator("#error")).toContainText("Compare two inventories");
  await expect(start).toBeDisabled();
  await page.click("#skipfiles");
  await expect(start).toBeEnabled();
  await page.setInputFiles("#file", { name: "wrong.json", mimeType: "application/json", buffer: Buffer.from("{") });
  await expect(page.locator("#error")).toContainText("Invalid JSON");
  await expect(start).toBeDisabled();
  await page.setInputFiles("#file", cbomFile("Imported service"));
  await expect(page.locator("#subject")).toHaveValue("Imported service");
  await expect(page.locator("#staged")).toContainText("CBOM");
  await page.click("#removefiles");
  await expect(page.locator("#subject")).toHaveValue("");
  await page.fill("#subject", "Payments");
  await page.setInputFiles("#file", require.resolve("../docs/tutorials/example.sbom.json"));
  await expect(page.locator("#staged")).toContainText("SBOM");
  await expect(page.locator("#scopeinfo")).toHaveText("106 selected · 1 with linked inventory evidence · 105 requiring other evidence");
  await page.selectOption("#framework", { label: "SCF 2026.4" });
  await expect(page.locator("#scopeinfo")).toContainText("1 with linked inventory evidence");
  await page.click("#removefiles");
  await expect(page.locator("#subject")).toHaveValue("Payments");
  await expect(page.locator("#scopeinfo")).toContainText("7 with inventory checks available");
  await page.setInputFiles("#file", require.resolve("../docs/tutorials/example.sbom.json"));
  await expect(page.locator("#staged")).toBeVisible();
  await start.click();
  await expect(page.locator(".overview")).toContainText("1 of 1,606 controls with SBOM evidence");
  await expect(page.locator(".overview")).toContainText("2 evidence checks · 0 passed · 2 gaps");
  await expect(page.locator("#reviewrows")).toContainText("TDA-21");
  await choose(page, "#pack", "csf-2");
  await expect(page.locator(".overview")).toContainText("1 of 106 outcomes with SBOM evidence");
});

test("named assessments share an inventory fingerprint and keep independent reviews", async ({ page }) => {
  const file = cbomFile("Actual source");
  const digest = require("node:crypto").createHash("sha256").update(file.buffer).digest("hex");
  const begin = async (label) => {
    await page.selectOption("#framework", "csf-2");
    await page.fill("#subject", "Payments");
    await page.fill("#assessmentname", label);
    await page.locator("#drop").evaluate((element, text) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([text], "evidence.json", { type: "application/json" }));
      element.dispatchEvent(new DragEvent("drop", { dataTransfer, cancelable: true }));
    }, file.buffer.toString());
    await expect(page.locator("#staged")).toContainText("Actual source");
    await startReview(page);
    await expect(page.locator(".overview")).toContainText("2 of 106 outcomes with CBOM evidence");
    await expect(page.locator(".overview")).toContainText(label);
    return selected(page, "#target");
  };
  await page.goto(url);
  const first = await begin("Q1 <draft>");
  await page.locator("[data-review]").first().click();
  await expect(page.locator("#dcontent")).toContainText("Inventory · Actual source");
  await expect(page.locator("#dcontent")).toContainText(digest);
  await page.fill("#reviewer", "Owner");
  await page.fill("#rationale", "Only Q1");
  await page.click("#savereview");
  await revisit(page);
  await expect(page.locator(".overview")).toContainText("1 of 106 manually reviewed");
  await page.click("#newassessment");
  await expect(page.locator("#framework")).toBeFocused();
  await page.setInputFiles("#file", cbomFile("Discard"));
  await expect(page.locator("#staged")).toBeVisible();
  await page.click("#reviewlink");
  expect(await selected(page, "#target")).toBe(first);
  await page.click("#target");
  await expect(page.locator("#drawer [data-choice]:not([data-choice=open])")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator(".overview")).toContainText("1 of 106 manually reviewed");
  await page.click("#newassessment");
  const second = await begin("Q2");
  expect(second).not.toBe(first);
  await expect(page.locator(".overview")).toContainText("0 of 106 manually reviewed");
  await choose(page, "#pack", { label: "SCF 2026.4" });
  await choose(page, "#target", first);
  expect(await selected(page, "#pack")).toBe("csf-2");
  await openExport(page);
  await expect(page.locator("[data-scoped]")).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#reviewdownload")]);
  const draft = JSON.parse(require("node:fs").readFileSync(await download.path()));
  expect(draft.assessment).toEqual({
    id: first, name: "Q1 <draft>", subject: "Payments", inventoryName: "Actual source", sha256: digest,
  });
  expect(draft.rows.every((r) => r.source === digest)).toBe(true);
  expect(draft.rows.filter((r) => r.decision)).toHaveLength(1);
  await page.keyboard.press("Escape");
  await openFiles(page);
  await page.keyboard.press("Escape");
  expect(await selected(page, "#target")).toBe(first);
  await openFiles(page, cbomFile("Direct"));
  expect(await selected(page, "#pack")).toBe("imported");
  await choose(page, "#target", second);
  await expect(page.locator("#pack")).toHaveText("SCF 2026.4");
});

test("one picker recognizes OSCAL results, preserves setup on removal and opens on confirmation", async ({ page }) => {
  await page.goto(url);
  await expect(page.locator("#filepicker input[type=file]")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Open files|Import OSCAL/ })).toHaveCount(0);
  await page.selectOption("#framework", "csf-2");
  await page.fill("#subject", "Billing");
  await page.setInputFiles("#file", assessment("External findings", "satisfied"));
  await expect(page.locator("#setup [type=submit]")).toHaveText("Open assessment results");
  await page.click("#removefiles");
  await expect(page.locator("#subject")).toHaveValue("Billing");
  await expect(page.locator("#framework")).toHaveValue("csf-2");
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.click("#drop")]);
  await chooser.setFiles(assessment("External findings", "satisfied"));
  await page.getByRole("button", { name: "Open assessment results" }).click();
  await expect(page.locator(".result-caption h2")).toHaveText("External findings");
  await page.click("#newassessment");
  await page.fill("#subject", "Abandoned draft");
  await page.click("#reviewlink");
  await expect(page.locator(".result-caption h2")).toHaveText("External findings");
  await expect(page.locator("nav [data-page=proof]")).toBeVisible();
});

test("setup fits narrow screens and the header leaves the logo clear in both themes", async ({ page }) => {
  await page.goto(url);
  for (const width of [320, 366, 390, 815, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.click("#theme");
    const select = await page.locator("#framework").boundingBox();
    const drop = await page.locator("#drop").boundingBox();
    expect(select.width).toBeCloseTo(drop.width, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.selectOption("#framework", "csf-2");
    await page.fill("#subject", "Service " + width);
    await startReview(page);
    const logo = await page.locator(".rail .logo").boundingBox();
    const action = await page.locator("#newassessment").boundingBox();
    if (width > 1130) expect(logo.y + logo.height).toBeLessThan(action.y);
    else expect(logo.x + logo.width).toBeLessThan(action.x);
    await page.click("#newassessment");
  }
});

test("two unnamed reviews of the same subject are distinguishable in the subject menu", async ({ page }) => {
  await page.goto(url);
  for (const expected of ["Billing", "Billing (2)"]) {
    await page.selectOption("#framework", "csf-2");
    await page.fill("#subject", "Billing");
    await startReview(page);
    await expect(page.locator("#target")).toHaveText(expected);
    await page.click("#newassessment");
  }
});

test("refresh restores an editable SCF assessment with fresh sample evidence", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  const subject = page.locator("#subject");
  const start = page.getByRole("button", { name: "Start assessment" });
  async function expectSample() {
    await expect(subject).toHaveValue(/^Sample · .+/);
    await expect(page.locator("#framework option:checked")).toHaveText("SCF 2026.4");
    await expect(page.locator("#staged")).toContainText("Loaded · Sample CBOM");
    await expect(page.locator("#filehint")).toContainText("multiple files");
  }
  await expectSample();
  const first = await subject.inputValue();
  const { examples } = JSON.parse(await page.locator("#payload").textContent());
  await start.click();
  await expect(page.locator(".overview")).toContainText("1,606 controls with CBOM evidence");
  await expect(page.locator(".overview")).toContainText(first);
  if (!examples.starter)
    await expect(page.locator("[data-review]").filter({ hasText: "CRY-04" })).toContainText("Evidence gap");
  else
    await expect(page.locator("#target")).toContainText(examples.starter.cbom.metadata.component.name);
  await page.reload();
  await expect(subject).toHaveValue(first);
  await expectSample();
  await page.setInputFiles("#file", cbomFile("Actual inventory"));
  await expect(subject).toHaveValue("Actual inventory");
  await expect(page.locator("#staged")).not.toContainText("Sample CBOM");
  await page.reload();
  await expectSample();
  await start.click();
  await expect(page.locator(".overview")).toContainText("0 of 1,606 manually reviewed");
  await expect(page.locator(".overview")).not.toContainText("Actual inventory");
});

test("a complete TLS inventory shows fields present on CRY-04", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await stageInventory(page, "example.cdx.json");
  await startReview(page);
  await expect(page.locator("#reviewrows [data-review]", { hasText: "CRY-04" })).toContainText("Fields present");
});

test("SCF group selection limits the draft and survives page and catalog changes", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await page.selectOption("#framework", { label: "SCF 2026.4" });
  await page.selectOption("#selectionmode", "groups");
  await page.setInputFiles("#file", cbomFile("Scoped review"));
  await expect(page.locator("#staged")).toBeVisible();
  await startReview(page);
  await expect(page.locator("#selectionmode")).toBeFocused();
  for (const id of ["cry", "qts"])
    await page.check('#scopeoptions input[value="' + id + '"]');
  await expect(page.locator("#scopeinfo")).toContainText("58 selected · 3 with linked inventory evidence · 55 requiring other evidence");
  await page.click("#showscope");
  await expect(page.locator("#dcontent b")).toHaveCount(58);
  await page.keyboard.press("Escape");
  await startReview(page);
  await revisit(page);
  await choose(page, "#pack", "csf-2");
  await choose(page, "#pack", { label: "SCF 2026.4" });
  await expect(page.locator(".summary")).toContainText("3 of 58 controls with CBOM evidence");
  await openExport(page);
  const [draft] = await Promise.all([page.waitForEvent("download"), page.click("#reviewdownload")]);
  const { rows } = JSON.parse(require("node:fs").readFileSync(await draft.path()));
  expect(rows).toHaveLength(58);
  expect(rows.every(r => /^(cry|qts)-/.test(r.control))).toBeTruthy();
});

test("TDA-21 exports separate field results and provenance for the same control", async ({ page }) => {
  await page.goto(url);
  await page.selectOption("#framework", { label: "SCF 2026.4" });
  await page.selectOption("#selectionmode", "custom");
  await page.fill("#controlfilter", "tda-21");
  await page.check('#scopeoptions input[value="tda-21"]');
  const doc = require("../docs/tutorials/example.sbom.json");
  const input = JSON.parse(JSON.stringify(doc));
  for (const c of input.components) c.version = "1.2";
  await page.setInputFiles("#file", {name:"test.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(input))});
  await expect(page.locator("#staged")).toBeVisible();
  await startReview(page);
  await expect(page.locator(".overview")).toContainText("2 evidence checks · 1 passed · 1 gap");
  await expect(page.locator(".summary")).toContainText("1 of 1 controls with SBOM evidence");
  await page.click("[data-review]");
  const steps = page.locator("summary", {hasText:"Assessment steps"});
  await expect(steps).toContainText("1 present · 1 gap · 3 manual");
  await expect(page.locator(".review-step").first()).toBeHidden();
  await steps.press("Enter");
  await expect(page.locator(".review-step").first()).toBeVisible();
  await expect(page.locator("#dcontent")).toContainText("TDA-21_A03 · Fields present");
  await expect(page.locator("#dcontent")).toContainText("TDA-21_A04 · Evidence gap");
  await expect(page.locator(".review-step")).toHaveCount(5);
  await expect(page.locator(".review-step", {hasText:"No linked check"})).toHaveCount(3);
  await expect(page.locator(".source-question")).toContainText("component versions and supplier information?");
  await page.locator("summary", {hasText:"Evidence requests"}).click();
  await expect(page.getByText("E-TDA-12", {exact:true})).toBeVisible();
  await expect(page.getByText("E-TDA-19", {exact:true})).toBeVisible();
  const step = page.locator("[data-step]").first();
  await expect(step).toBeHidden();
  await page.click("#editsteps");
  await expect(step).toBeFocused();
  await expect(step).toHaveValue("");
  await expect(step).toHaveAttribute("data-tone","unreviewed");
  await step.selectOption("Satisfied");
  await expect(step).toHaveAttribute("data-tone","pass");
  await step.selectOption("");
  await expect(step).toHaveAttribute("data-tone","unreviewed");
  await step.selectOption("Needs evidence");
  await expect(step).toHaveAttribute("data-tone","warning");
  await page.check("#satisfied");
  await expect(page.locator("#reviewnotice")).toContainText("TDA-21_A01");
  expect(await page.locator("#reviewform").evaluate(form => form.checkValidity())).toBe(false);
  await page.uncheck("#satisfied");
  await page.fill("#reviewer","Audit team");
  await page.fill("#rationale","Request supporting documentation.");
  await page.click("#savereview");
  await page.click("[data-review]");
  await steps.click();
  await expect(step).toHaveValue("Needs evidence");
  await page.keyboard.press("Escape");
  await openExport(page);
  const [draft] = await Promise.all([page.waitForEvent("download"), page.click("#reviewdownload")]);
  const { rows } = JSON.parse(require("node:fs").readFileSync(await draft.path()));
  expect(rows[0].steps.map(s => s.rules)).toEqual([[], [], ["software-version"], ["software-supplier"], []]);
  expect(rows[0].steps.filter(s => s.decision)).toEqual([{id:"TDA-21_A01",rules:[],decision:"Needs evidence"}]);
  expect(rows[0].evidenceRequests).toEqual(["E-TDA-12", "E-TDA-19"]);
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("[data-scoped]")]);
  const fs = require("node:fs"), { unzipSync } = require("fflate");
  const docs = unzipSync(fs.readFileSync(await download.path()));
  const r = JSON.parse(Buffer.from(docs["assessment-results.json"]))["assessment-results"].results[0];
  const hash = require("node:crypto").createHash("sha256").update(fs.readFileSync(resolve(__dirname, "../policies/inventory.wasm"))).digest("hex");
  expect(r.findings.map(f => f.target.status.state)).toEqual(["satisfied", "not-satisfied"]);
  expect(r.observations.map(o => {
    const props = Object.fromEntries(o.props.map(p => [p.name, p.value]));
    expect(props).toMatchObject({engine:"opa-wasm","policy-sha256":hash,"review-control":"tda-21"});
    return props["supporting-step"];
  })).toEqual(["TDA-21_A03", "TDA-21_A04"]);
});

test("explicit profile IDs only, no remote import or silent expansion", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await page.selectOption("#framework", { label: "SCF 2026.4" });
  await page.selectOption("#selectionmode", "profile");
  const upload = async selection => {
    const profile = {imports:[{href:"https://example.invalid/catalog.json",...selection}]};
    await page.setInputFiles("#scopefile", {name:"profile.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({profile}))});
  };
  await upload({"include-controls":[{"with-ids":["cry-04"]}]});
  await expect(page.locator("#scopeinfo")).toContainText("1 selected");
  await upload({"include-all":{}});
  await expect(page.locator("#profileerror")).toContainText("explicit control IDs");
  await expect(page.locator("#showscope")).toBeDisabled();
  await upload({"include-controls":[{"with-ids":["absent"]}]});
  await expect(page.locator("#profileerror")).toContainText("Unknown or inactive");
});

test("mixed inventory retains the software identity gap on the same CSF outcome", async ({ page }) => {
  const f = cbomFile("Mixed records");
  const doc = JSON.parse(f.buffer);
  doc.components.push({type:"library",name:"Example library",version:"1.2"});
  await page.goto(url);
  await page.selectOption("#framework", "csf-2");
  await page.setInputFiles("#file",{...f,buffer:Buffer.from(JSON.stringify(doc))});
  await expect(page.locator("#staged")).toBeVisible();
  await startReview(page);
  await expect(page.locator(".overview")).toContainText("3 evidence checks · 2 passed · 1 gap");
  await expect(page.locator(".summary")).toContainText("2 of 106 outcomes");
  await page.locator("[data-review]").filter({hasText:"ID.AM-02"}).click();
  await expect(page.locator("#dcontent")).toContainText("Software component identity · Evidence gap");
  await expect(page.locator(".source-question")).toHaveCount(0);
  await page.locator("summary", {hasText:"Related controls"}).click();
  await expect(page.locator(".source-review")).toContainText("AST-04");
  await expect(page.locator(".source-review")).toContainText("Each control requires a separate assessment.");
  await expect(page.locator(".review-step")).toHaveCount(0);
});

test("profile and inventory share the drop zone without mixing their files", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await page.selectOption("#selectionmode", "profile");
  const profile = page.locator("#scopedrop"), inventory = page.locator("#drop");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 940 });
    const left = await profile.boundingBox(), right = await inventory.boundingBox();
    expect(left.x).toBeCloseTo(right.x, 0);
    expect(left.width).toBeCloseTo(right.width, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await expect(page.locator("#setup input[type=file]:visible")).toHaveCount(0);
  const selection = { profile: { imports: [{ href: "catalog.json",
    "include-controls": [{ "with-ids": ["cry-04"] }] }] } };
  const chooser = page.waitForEvent("filechooser");
  await profile.press("Enter");
  const dialog = await chooser;
  expect(dialog.isMultiple()).toBe(false);
  await dialog.setFiles({ name: "controls.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(selection)) });
  await expect(page.locator("#profilestaged")).toContainText("controls.json");
  await page.click("#removeprofile");
  await expect(profile).toBeFocused();
  const drop = (target, docs) => target.evaluate((el, docs) => {
    const dt = new DataTransfer();
    for (const doc of docs)
      dt.items.add(new File([JSON.stringify(doc)], "input.json", { type: "application/json" }));
    el.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, cancelable: true }));
  }, docs);
  await drop(profile, [selection, selection]);
  await expect(page.locator("#profileerror")).toContainText("one OSCAL profile");
  await expect(page.locator("#showscope")).toBeDisabled();
  await expect(page.locator("#staged")).toContainText("Sample CBOM");
  await drop(profile, [selection]);
  await expect(page.locator("#scopeinfo")).toContainText("1 selected");
  await drop(inventory, [JSON.parse(cbomFile("Payments inventory").buffer)]);
  await expect(page.locator("#subject")).toHaveValue("Payments inventory");
  await expect(page.locator("#profilestaged")).toContainText("input.json");
  await startReview(page);
  await expect(page.locator("[data-review]")).toHaveCount(1);
  await expect(page.locator("[data-review]")).toContainText("CRY-04");
});

test("group tabs preserve evidence, pagination and search without shrinking the exported assessment", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await stageInventory(page);
  await startReview(page);
  const rows = page.locator("[data-review]");
  const qts = page.locator('[data-group="qts"]');
  await expect(qts).toContainText("31");
  await expect(page.locator("[data-review]").filter({ hasText: "TDA-21.1" })).toContainText("Missing timestamp");
  await qts.click();
  await expect(rows).toHaveCount(25);
  await expect(page.locator("#pagerange")).toHaveText("1–25 of 31");
  await expect(rows.locator(".checkstate .warning")).toHaveCount(2);
  await page.click("#nextpage");
  await expect(rows).toHaveCount(6);
  await expect(rows.locator(".checkstate")).toHaveCount(0);
  const pending = page.locator("[data-subset=pending]");
  await expect(page.locator("[data-subset] strong")).toHaveText(["31", "31", "0", "2"]);
  await pending.click();
  await expect(pending).toBeFocused();
  await expect(rows).toHaveCount(2);
  await expect(rows.locator(".checkstate .warning")).toHaveCount(2);
  await page.fill("#reviewquery", "QTS-07.1");
  await expect(rows).toHaveCount(1);
  await revisit(page);
  await expect(qts).toHaveAttribute("aria-pressed", "true");
  await expect(pending).toHaveAttribute("aria-pressed", "true");
  await expect(rows).toHaveCount(1);
  await openExport(page);
  const [draft] = await Promise.all([page.waitForEvent("download"), page.click("#reviewdownload")]);
  expect(JSON.parse(require("node:fs").readFileSync(await draft.path())).rows).toHaveLength(1606);
  await page.keyboard.press("Escape");
  await page.click("#reviewlink");
  await page.click("[data-scope=all]");
  await expect(page.locator("#reviewquery")).toHaveValue("");
  await expect(page.locator("[data-subset=all]")).toHaveAttribute("aria-pressed", "true");
  await page.click('[data-group="gov"]');
  await expect(page.locator("#pagerange")).toHaveText("1–25 of 37");
  await expect(rows.locator(".checkstate")).toHaveCount(0);
  await page.click("#nextpage");
  await expect(rows).toHaveCount(12);
  await expect(rows.locator(".checkstate")).toHaveCount(0);
  await expect(page.locator(".reviewtools [data-scope]:visible")).toHaveCount(0);
});

test("NIST tabs come from the catalog and honor the selected baseline", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await page.selectOption("#framework", "csf-2");
  await page.selectOption("#selectionmode", "groups");
  await page.check('#scopeoptions input[value="GV"]');
  await page.check('#scopeoptions input[value="PR"]');
  await startReview(page);
  await expect(page.locator("[data-group]")).toHaveCount(2);
  await page.click('[data-group="GV"]');
  await expect(page.locator("#pagerange")).toHaveText("1–25 of 31");
  await page.click("#nextpage");
  await expect(page.locator("[data-review]")).toHaveCount(6);
  await expect(page.locator("#reviewfilter")).toContainText("GOVERN");
  await page.click("#newassessment");
  await page.selectOption("#framework", { label: "NIST SP 800-53 Rev. 5 · HIGH" });
  await startReview(page);
  await expect(page.locator("[data-group=qts]")).toHaveCount(0);
  await page.click("[data-group=sc]");
  await expect(page.locator("#reviewfilter")).toContainText("System and Communications Protection");
  await page.fill("#reviewquery", "sc-13");
  await expect(page.locator("[data-review]")).toHaveCount(1);
});

test("catalog containment defines the group even when IDs have unrelated prefixes", () => {
  const { indexCatalog } = require("../src/catalog");
  const catalog = {
    uuid: randomUUID(), metadata: { title: "Local", version: "1", "oscal-version": "1.2.3" },
    groups: [{ title: "Access", groups: [{ id: "parent", title: "Nested", controls: [
      { id: "one", title: "One", controls: [{ id: "unrelated", title: "Also included" }] },
      { id: "retired", title: "Retired", props: [{ name: "status", value: "withdrawn" }] },
    ] }] }],
  };
  expect(indexCatalog({ catalog }).groups).toEqual([["Access", "Access", ["one", "unrelated"]]]);
});

test("group progress distinguishes inventory, pending review and final decisions", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await stageInventory(page);
  await page.selectOption("#selectionmode", "custom");
  for (const id of ["gov-01","qts-07"])
    await page.check('#scopeoptions input[value="' + id + '"]');
  await startReview(page);
  const gov = page.locator("[data-group=gov]");
  await expect(gov).toHaveAttribute("data-progress", "idle");
  await expect(page.locator("[data-group=qts]")).toHaveAttribute("data-progress", "attention");
  await gov.click();
  await expect(page.locator("[data-review]")).toContainText("GOV-01");
  await page.click("[data-group=qts]");
  await expect(page.locator("[data-review]")).toContainText("QTS-07");
  await expect(page.locator("[data-progress=complete]")).toHaveCount(0);
  await page.click("[data-review]");
  const summary = name => page.locator(".source-review summary", {hasText:new RegExp("^" + name)});
  await expect(summary("Control statement")).toContainText("Review · Annual");
  await expect(summary("How this was checked")).toContainText("OPA · Wasm");
  await expect(summary("Guidance")).toContainText("Implementation · Maturity");
  await summary("Guidance").click();
  await summary("Maturity criteria").click();
  await expect(page.getByText("SCR-CMM Level 0 Not Performed", {exact:true})).toBeVisible();
  await page.keyboard.press("Escape");
  await gov.click();
  await expect(page.locator("#reviewfilter")).toContainText("Not started");
  for (const [decision, expected, attach] of [
    ["Needs evidence", "pending"], ["Not satisfied", "attention"],
    ["Satisfied", "pending"], ["Satisfied", "complete", true], ["Out of scope", "excluded"],
  ]) {
    await page.click("#reviewrows [data-review]");
    await page.locator("#satisfied").setChecked(decision === "Satisfied");
    if (decision !== "Satisfied") await page.selectOption("#decision", decision);
    if (attach) await page.setInputFiles("#evidencefiles", {
      name: "policy.txt", mimeType: "text/plain", buffer: Buffer.from("Reviewed policy"),
    });
    await page.fill("#reviewer", "Reviewer");
    await page.fill("#rationale", "Scope documented");
    await page.click("#savereview");
    await expect(gov).toHaveAttribute("data-progress", expected);
    await page.click("#remediationlink");
    const queue = page.locator("#remediationview [data-review]");
    await expect(queue.filter({hasText: "QTS-07"})).toHaveCount(1);
    await expect(queue.filter({hasText: "GOV-01"})).toHaveCount(
      decision === "Needs evidence" || decision === "Not satisfied" ? 1 : 0
    );
    await page.click("#reviewlink");
  }
  await revisit(page);
  await expect(gov).toHaveAttribute("aria-label", /Out of scope.*1 of 1 manually reviewed/);
});

test("equal counts keep present fields distinct from open inventory gaps", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await stageInventory(page);
  await page.selectOption("#framework", "csf-2");
  await startReview(page);
  const rows = page.locator("#reviewrows [data-review]");
  await expect(rows.filter({hasText:"Fields present"})).toContainText("ID.AM-02");
  await expect(rows.filter({hasText:"Evidence gap"})).toContainText("PR.DS-02");
  await page.click("#reviewsummary");
  await page.locator("[data-metric]", {hasText:"Needs follow-up"}).click();
  await expect(page.locator("[data-queue=all]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#remediationview [data-review]")).toHaveCount(1);
  await expect(page.locator("#remediationview [data-review]")).toContainText("PR.DS-02");
  await page.click("#reviewlink");
  await page.click('[data-group="ID"]');
  await expect(rows.locator(".checkstate")).toHaveCount(1);
  await expect(rows.filter({hasText:"Fields present"})).toContainText("ID.AM-02");
});

test("manual review preserves multiline source text and unlinked steps on mobile", async ({page}) => {
  await page.context().setOffline(true);
  await page.setViewportSize({width:390, height:844});
  await page.goto(url);
  await page.click("#removefiles");
  await page.fill("#subject", "Governance");
  await startReview(page);
  await page.fill("#reviewquery", "gov-01");
  await page.locator("[data-review]").first().click();
  await expect(page.locator(".source-question .source-prose")).toContainText("(3) Is reviewed at least annually");
  await expect(page.locator(".review-step", {hasText:"No linked check"})).toHaveCount(5);
  await page.locator("summary", {hasText:"Control statement"}).press("Enter");
  await expect(page.locator(".source-review details[open] > .source-prose").first()).toBeVisible();
  expect(await page.locator("#dcontent").evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
  await page.keyboard.press("Escape");
  await page.fill("#reviewquery", "tda-21");
  await page.locator("[data-review]").first().click();
  await expect(page.locator(".review-step", {hasText:"No inventory result"})).toHaveCount(2);
  await expect(page.locator(".review-step", {hasText:"No linked check"})).toHaveCount(3);
});

test.describe("offline catalog review", () => {
  async function startManual(page) {
    await page.context().setOffline(true);
    await page.goto(url);
    await page.selectOption("#framework", { label: "NIST SP 800-53 Rev. 5" });
    await page.click("#removefiles");
    await page.fill("#subject", "Inventory review");
    await startReview(page);
  }

  async function openControl(page, id) {
    await page.fill("#reviewquery", id);
    await page.locator("[data-review]").filter({ has: page.getByText(id, { exact: true }) }).click();
    await expect(page.locator("#dialogtitle")).toHaveText(id);
    const source = page.locator(".source-review");
    await expect(source).not.toContainText("{{ insert:");
    return source;
  }

  test("CM-8 distinguishes catalog instructions from performed checks in the drawer and draft", async ({ page }) => {
    await startManual(page);
    const source = await openControl(page, "CM-8");
    const params = source.locator(".review-param");
    await expect(params).toHaveCount(2);
    await expect(params.locator(".param-gap")).toHaveText(["Unassigned", "Unassigned"]);
    await expect(params.locator(".mono")).toHaveText(["cm-08_odp.01", "cm-08_odp.02"]);
    await expect(params.locator("b")).toHaveText(["information", "frequency"]);
    await expect(source.locator(".review-step")).toHaveCount(6);
    await source.locator("summary", { hasText: "Assessment methods" }).click();
    await expect(source.locator(".review-method > b")).toHaveText(["EXAMINE", "INTERVIEW", "TEST"]);
    await expect(source.locator(".review-method")).toContainText([
      "inventory reviews and update records", "component inventory management responsibilities",
      "processes for managing the system component inventory",
    ]);
    await expect(page.locator(".field-proof")).toHaveCount(0);
    await page.selectOption("#decision", "Needs evidence");
    await page.fill("#reviewer", "Team");
    await page.fill("#rationale", "Confirm the review frequency");
    await page.click("#savereview");
    await openExport(page);
    await expect(page.locator("[data-scoped]")).toHaveCount(0);
    const [draft] = await Promise.all([page.waitForEvent("download"), page.click("#reviewdownload")]);
    const { rows } = JSON.parse(require("node:fs").readFileSync(await draft.path()));
    const cm8 = rows.find(row => row.control === "cm-8");
    expect(cm8.decision).toBe("Needs evidence");
    expect(cm8.steps).toHaveLength(6);
    expect(cm8.steps.every(step => !step.rules.length)).toBe(true);
    expect(cm8.evidence).toBeUndefined();
  });

  test("a sibling control can define parameters and nested choices remain unassigned", async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await startManual(page);
    const sibling = await openControl(page, "SC-42.2");
    await expect(sibling.locator(".review-param", {hasText: "sc-42.01_odp"})).toContainText("sensors");
    await page.keyboard.press("Escape");
    const choice = await openControl(page, "AC-7");
    await choice.locator("summary", { hasText: "Parameters" }).click();
    const options = choice.locator(".review-param", {hasText:"ac-07_odp.03"});
    await expect(options).toContainText("One or more choices");
    await expect(options.locator("li")).toHaveCount(5);
    await expect(options).toContainText("notify system administrator");
    await expect(choice.locator(".param-value")).toHaveCount(0);
    expect(await choice.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
  });

  test("an imported catalog supplies an explicit value and leaves plain controls uncluttered", async ({page}) => {
    await startManual(page);
    await page.click("#newassessment");
    await openFiles(page, resolve(__dirname, "fixtures/review-catalog.json"));
    await page.click(".addpack[data-apply]");
    const supplied = await openControl(page, "XX-1");
    await expect(supplied.locator(".source-question .source-prose")).toHaveText([
      "Who verifies the log?", "Assign a backup <reviewer>.",
    ]);
    await expect(supplied.locator("reviewer")).toHaveCount(0);
    await expect(supplied).toContainText("Use a synthetic entry.");
    await expect(supplied).toContainText("Example framework · EX-01");
    await expect(supplied.locator(".param-value")).toHaveText("Every 17 days");
    await expect(supplied).toContainText("Review Every 17 days.");
    await expect(supplied.locator(".review-method")).toContainText("Origin logbook");
    await page.keyboard.press("Escape");
    const plain = await openControl(page, "XX-2");
    await expect(plain).not.toContainText("Unrelated extension?");
    await expect(plain).toContainText("Record the owner.");
    await expect(plain.locator("summary")).toHaveText(["Control statement"]);
  });
});

test("Coverage uses the selected SCF scope before and after a catalog switch", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  for (const group of ["gov", "qts"]) {
    await page.selectOption("#selectionmode", "groups");
    await page.check(`#scopeoptions input[value="${group}"]`);
    await startReview(page);
    await choose(page, "#pack", { label: "NIST CSF 2.0" });
    await page.click("#pack");
    const scf = page.locator("[data-choice]", {hasText:"SCF 2026.4"});
    await expect(scf).not.toContainText(/AST-04|CRY-04|TDA-21/);
    const unlinked = page.locator("details.choice-group").filter({has:scf});
    if (group === "gov") {
      await expect(unlinked.locator("summary")).toContainText("No linked evidence");
      await unlinked.locator("summary").click();
      await expect(scf.locator("span")).toHaveCount(0);
    } else {
      await expect(scf).toContainText("QTS-07");
    }
    await scf.click();
    await expect(page.locator(".overview h2")).toContainText(group.toUpperCase());
    await page.click("#pack");
    await expect(scf).toHaveAttribute("aria-current", "true");
    if (group === "gov") await expect(unlinked).toHaveAttribute("open", "");
    else await expect(scf).toContainText("QTS-07");
    await page.keyboard.press("Escape");
    await page.click("#newassessment");
  }
});

test("summary reconciles full scope, filtered rows, owner and exported evidence", async ({page}) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await stageInventory(page);
  await page.selectOption("#selectionmode", "custom");
  for (const id of ["cry-04","gov-01"])
    await page.check(`#scopeoptions input[value="${id}"]`);
  await startReview(page);
  await page.locator("[data-review]").filter({hasText:"CRY-04"}).click();
  await expect(page.locator("#decision")).toHaveAttribute("data-tone","warning");
  await page.selectOption("#decision","Not satisfied");
  await expect(page.locator("#decision")).toHaveAttribute("data-tone","error");
  await page.check("#satisfied");
  await expect(page.locator("#decision")).toBeHidden();
  await expect(page.locator("#reviewnotice")).toContainText("inventory still has an evidence gap");
  await page.uncheck("#satisfied");
  await expect(page.locator("#decision")).toHaveValue("Not satisfied");
  await expect(page.locator("#reviewnotice")).toBeHidden();
  await page.check("#satisfied");
  await page.fill("#reviewer","Compliance");
  await page.fill("#rationale","Follow up on the missing inventory fields");
  await page.click("#savereview");
  const group = page.locator('[data-group="cry"]');
  await expect(group).toHaveAttribute("data-progress","attention");
  await expect(group).toHaveAttribute("aria-label", /1 satisfied with an evidence gap/);
  await page.click("#reviewsummary");
  const metric = text => page.locator("#summaryview button[data-metric]", {hasText:text});
  await metric("Without a remediation owner").click();
  await expect(page.locator("[data-queue=unassigned]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-queue] strong")).toHaveText(["1", "0", "0", "0", "1"]);
  const item = page.locator("#remediationview [data-review]");
  await expect(item).toBeVisible();
  await expect(item).toContainText("CRY-04");
  await expect(item).toContainText("Unassigned");
  await page.click("#reviewlink");
  await page.click('[data-group="gov"]');
  await page.fill("#reviewquery","gov-01");
  await page.locator("#reviewsummary").press("Enter");
  const cards = page.locator("#summaryview .metrics [data-metric]");
  await expect(cards.locator("strong")).toHaveText(["0", "0", "1", "0"]);
  await expect(cards.filter({hasText:/^\s*Satisfied/})).toBeEnabled();
  await expect(page.locator("#summaryview .metrics [data-metric]:disabled")).toHaveCount(3);
  await expect(metric("Unreviewed").locator("b")).toHaveText("1");
  await expect(metric("Without a remediation owner").locator("b")).toHaveText("1");
  await metric("Satisfied with an evidence gap").click();
  const match = page.locator("#reviewrows [data-review]");
  await expect(match).toHaveCount(1);
  await expect(match).toContainText("CRY-04");
  await match.click();
  await expect(page.locator("#satisfied")).toBeChecked();
  await page.fill("#remediationowner","  Platform & Ops  ");
  await page.locator("#addevidence").evaluate(el => {
    const dataTransfer = new DataTransfer();
    for (let i=0;i<4;i++) dataTransfer.items.add(new File(["policy-"+i], i+".txt"));
    el.dispatchEvent(new DragEvent("drop", { dataTransfer, cancelable:true }));
  });
  await expect(page.locator("#evidencelist li")).toHaveCount(4);
  await page.click("#savereview");
  await revisit(page);
  await expect(group).toHaveAttribute("data-progress","attention");
  await expect(match).toContainText("Platform & Ops");
  await page.click("#remediationlink");
  await expect(item).toBeVisible();
  await expect(item).toContainText("CRY-04");
  await expect(item).toContainText("Platform & Ops");
  await expect(item).toContainText("Compliance");
  await expect(item).toContainText("Conflict");
  await expect(page.locator("[data-queue] strong")).toHaveText(["1", "0", "0", "0", "0"]);
  await page.click("[data-queue=unassigned]");
  await expect(item).toBeHidden();
  await expect(page.locator('#remediationview [role="status"]')).toContainText("No unassigned items");
  await page.click("[data-queue=all]");
  await expect(item).toBeVisible();
  await page.click("#reviewsummary");
  await expect(metric("Without a remediation owner")).toBeDisabled();
  await expect(metric("Needs follow-up").locator("b")).toHaveText("1");
  await openExport(page);
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#reviewzip")]);
  const files = require("fflate").unzipSync(require("node:fs").readFileSync(await download.path()));
  const draft = JSON.parse(Buffer.from(files["BreachSAFE-review.json"]));
  expect(draft.rows).toHaveLength(2);
  expect(draft.scope).toBe("Custom selection");
  const row = draft.rows.find(r=>r.control==="cry-04");
  expect(row).toMatchObject({reviewer:"Compliance",remediationOwner:"Platform & Ops",decision:"Satisfied",evidence:{pass:false}});
  expect(row.attachments.map(a=>Buffer.from(files[a.path]).toString())).toEqual(["policy-0","policy-1","policy-2","policy-3"]);
});

test("manual summary separates work from assignments and preserves the printed scope", async ({page}) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await page.click("#removefiles");
  const subject = "Administration ".repeat(9).trim();
  await page.fill("#subject",subject);
  await page.selectOption("#selectionmode","groups");
  await page.check('#scopeoptions input[value="gov"]');
  await startReview(page);
  await expect(page.locator("#target")).toHaveAttribute("title",subject);
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:930});
    await page.locator("#reviewsummary").press("Enter");
    await expect(page.locator("#summaryview")).toBeVisible();
    await expect(page.locator(".summary-total")).toContainText("0 of 37 manually reviewed");
    await expect(page.locator("#summaryview .metrics")).toHaveCount(0);
    await expect(page.locator("[data-metric]",{hasText:"Unreviewed"}).locator("b")).toHaveText("37");
    await expect(page.locator("[data-metric]",{hasText:"Needs follow-up"})).toBeDisabled();
    expect(await page.locator("#summaryview").evaluate(e=>e.scrollWidth<=e.clientWidth)).toBeTruthy();
    await page.click("#reviewlink");
    await expect(page.locator(".review-overview")).toContainText("Manual review only");
    await page.click("#theme");
  }
  await page.emulateMedia({media:"print"});
  await expect(page.locator(".review-overview .kicker")).toContainText(subject);
  await expect(page.locator(".review-overview h2")).toHaveText("SCF 2026.4 · GOV");
  expect(await page.locator(".review-overview h2").evaluate(el=>getComputedStyle(el).clipPath)).toBe("none");
});
