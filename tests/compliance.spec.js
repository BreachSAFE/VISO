/*
 * SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
 * SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
 */
const choose = require("./choose");
const { test, expect } = require("@playwright/test");
const { randomUUID } = require("node:crypto");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const { version, contactEmail } = require("../package.json");
const url = pathToFileURL(resolve(__dirname, "../dist/index.html")).href;
const decisionChoice = (page, name) => page.getByRole("radio", { name, exact: true });
async function rerunInventory(page) {
  if (await page.locator("#reassess").isVisible()) return page.click("#reassess");
  await page.click("#pack");
  await page.click(".inventory-checks > summary");
  await page.click("#drawer [data-act=reassess]");
}
async function stageInventory(page, name = "example-gap.cdx.json") {
  await page.setInputFiles("#file", resolve(__dirname, "../docs/tutorials", name));
  await expect(page.locator("#staged")).toContainText(name);
}
async function expectControlPages(page, total) {
  const rows = page.locator("#reviewrows [data-review]");
  const range = page.locator("#pagerange");
  await expect(range).toHaveText(`1–25 of ${total}`);
  const ids = await rows.evaluateAll(buttons => buttons.map(b => b.dataset.review));
  await page.click("#nextpage");
  await expect(range).toHaveText(`26–${total} of ${total}`);
  ids.push(...await rows.evaluateAll(buttons => buttons.map(b => b.dataset.review)));
  expect(ids).toHaveLength(total);
  expect(new Set(ids).size).toBe(total);
  await page.click("#prevpage");
}
async function openExport(page) {
  await page.click("[data-act=export]");
}
async function openFiles(page, files) {
  if (await page.locator("#setup").isVisible()) {
    await choose(page, "#framework", "");
    await page.setInputFiles("#file", files);
    await expect(page.locator("#staged")).toBeVisible();
    await page.click("#setup [type=submit]");
    return;
  }
  if (!(await page.locator("#openfiles").isVisible()))
    await choose(page, "#target", "open");
  else await page.getByRole("button", { name: "Open files", exact: true }).click();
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
    const contact = info.getByRole("link", { name: contactEmail, exact: true });
    await expect(contact).toHaveText(contactEmail);
    await expect(contact).toHaveAttribute("href", "mailto:" + contactEmail);
    await contact.scrollIntoViewIfNeeded();
    await expect(contact).toBeInViewport();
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
  await page.click("[data-act=notices]:visible");
  await expect(page.locator("#dcontent h3")).toHaveText(
    "BreachSAFE VISO " + version
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-act=export]")).toBeHidden();
  const payload = JSON.parse(await page.locator("#payload").textContent());
  expect(payload.bundle).toEqual({});
  expect(payload.examples).toEqual({});
  expect(payload.library).toHaveLength(51);
  expect(payload.library.filter(c => c.source)).toHaveLength(14);
  expect(new Set(payload.library.map(c => c.uuid + "@" + c.version)).size).toBe(51);
  expect(payload.licenses).toContain("PolyForm Internal Use License 1.0.0");
  expect(payload.licenses).toContain("Copyright (c) 2026 Easy Dynamics");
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
test("OSCAL outcome drives filtering independently of observation severity", async ({page}) => {
  await page.goto(url);
  const input = assessment("Access review", "not-satisfied");
  const doc = JSON.parse(input.buffer);
  const result = doc["assessment-results"].results[0];
  result.findings[0].props = [{ name: "severity", value: "moderate" }];
  result.observations[0].props = [{ name: "severity", value: "warning" }];
  input.buffer = Buffer.from(JSON.stringify(doc));
  await openFiles(page, input);
  await expect(page.locator("[data-filter] strong")).toHaveText(["1", "1", "0"]);
  await page.click("[data-severity=moderate]");
  await expect(page.locator("[data-row]")).toHaveCount(1);
  await page.click("[data-severity=warning]");
  await page.click("[data-filter=pass]");
  await expect(page.locator("[data-row]")).toHaveCount(0);
  await page.click("[data-filter=not-satisfied]");
  await expect(page.locator("[data-row] .pill")).toHaveText("Not satisfied");
  await page.click("[data-row]");
  await expect(page.locator("#drawer .pill")).toHaveText("Not satisfied");
  await expect(page.locator("#drawer")).toContainText("Severity moderate, warning");
});

test("imported severity intersects search and outcome before grouping and drill-down", async ({ page }) => {
  await page.goto(url);
  const input = assessment("Service review", "not-satisfied");
  const doc = JSON.parse(input.buffer);
  const { findings, observations } = doc["assessment-results"].results[0];
  const prop = value => ({ name: "severity", value });
  const add = (description, state) => {
    const f = structuredClone(findings[0]);
    f.uuid = randomUUID();
    f.description = description;
    f.target.status.state = state;
    findings.push(f);
    return f;
  };
  const warning = add("Version incomplete", "not-satisfied");
  const pass = add("Reviewed exception", "satisfied");
  add("Advisory", "satisfied").props = [prop("info")];
  add("No rating", "not-satisfied");
  findings[0].target.props = [prop("error")];
  const extra = { ...observations[0], uuid: randomUUID(), props: [prop("Warning")] };
  observations.push(extra);
  for (const f of [warning, pass]) f["related-observations"].push({ "observation-uuid": extra.uuid });
  warning.props = [prop("WARNING")];
  input.buffer = Buffer.from(JSON.stringify(doc));
  await openFiles(page, input);
  const row = page.locator("[data-row]");
  await expect(page.locator("[data-severity=warning]")).toHaveText("Warning (2)");
  await page.click("[data-severity=warning]");
  await expect(row).toContainText("Mixed");
  await expect(row.locator("strong")).toHaveText("2");
  await page.fill("#search", "exception");
  await expect(row.locator(".pill")).toHaveText("Satisfied");
  await page.click("[data-filter=not-satisfied]");
  await expect(row).toHaveCount(0);
  await page.fill("#search", "");
  await row.click();
  await expect(page.locator("#drawer .rec")).toHaveCount(1);
  await expect(page.locator("#drawer")).toContainText("Version incomplete");
  await page.keyboard.press("Escape");
  await page.click("[data-severity=unspecified]");
  await expect(row.locator("strong")).toHaveText("1");
  await page.click("[data-severity=error]");
  await expect(row.locator("strong")).toHaveText("1");
  await page.click("[data-severity=info]");
  await page.click("[data-act=reset]");
  await expect(page.locator('[data-severity=""]')).toHaveAttribute("aria-pressed", "true");
  await expect(row.locator("strong")).toHaveText("5");
});

test("many source severity labels stay selectable on a narrow screen", async ({ page }) => {
  await page.goto(url);
  const input = assessment("Ratings", "satisfied");
  const doc = JSON.parse(input.buffer);
  const { findings } = doc["assessment-results"].results[0];
  for (const value of ["low", "high", "medium", "warning", "info", "error", "custom <img>"])
    findings.push({ ...findings[0], uuid: randomUUID(), props: [{ name: "severity", value }] });
  input.buffer = Buffer.from(JSON.stringify(doc));
  await openFiles(page, input);
  await page.setViewportSize({ width: 360, height: 760 });
  await page.selectOption("#severity", "custom <img>");
  await expect(page.locator("[data-row] strong")).toHaveText("1");
  await expect(page.locator(".rules img")).toHaveCount(0);
  expect(await page.locator(".rules .panelhead").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("imported risk status and original record stay scoped to the finding's result", async ({page}) => {
  await page.goto(url);
  const input = assessment("Access review", "not-satisfied");
  const doc = JSON.parse(input.buffer);
  const result = doc["assessment-results"].results[0];
  const risk = { uuid: randomUUID(), title: "Excess permissions", status: "investigating",
    description: "Access review", statement: "Permissions exceed approved scope." };
  result.risks = [risk];
  result.findings[0]["related-risks"] = [{ "risk-uuid":risk.uuid }, { "risk-uuid":randomUUID() }];
  input.buffer = Buffer.from(JSON.stringify(doc));
  await openFiles(page, input);
  await page.locator("[data-row]").click();
  const drawer = page.locator("#drawer");
  await expect(drawer).toContainText("Linked risk · investigating");
  await expect(drawer).toContainText(risk.title);
  await expect(drawer).toContainText("Risk missing from this result");
  await drawer.locator("[data-source]").click();
  await expect(drawer).toContainText(result.uuid);
  await expect(drawer).toContainText(risk.statement);
  await page.keyboard.press("Escape");
  await page.click("nav [data-page=proof]");
  await expect(page.locator("#screen")).toContainText("1 local file");
  await expect(page.locator("#screen")).toContainText("1 individual finding · 0 summary findings · 1 observation · 1 risk");
  await page.click("nav [data-page=dashboard]");
  await expect(page.locator("[data-overview=assessments] strong")).toHaveText("0");
  await expect(page.locator("#dashboard [data-target]")).toContainText("1 finding · 1 risk");
  await page.click("#newassessment");
  await page.click("#setup [type=submit]");
  await page.click("nav [data-page=dashboard]");
  await expect(page.locator("[data-overview=assessments] strong")).toHaveText("1");
  await page.click("#dashboard [data-target]");
  await expect(page.locator("[data-row]")).toContainText("objective-id · inventory");
});

test("OSCAL target type separates like-named targets in Results, Compare and detail", async ({ page }) => {
  await page.goto(url);
  const reports = ["objective-id", "statement-id"].map((type, i) => {
    const input = assessment(type, i ? "satisfied" : "not-satisfied");
    const doc = JSON.parse(input.buffer);
    const result = doc["assessment-results"].results[0];
    result.observations[0].props = [{ name: "rule-id", value: "shared" }];
    result.findings[0].target.type = type;
    input.buffer = Buffer.from(JSON.stringify(doc));
    return input;
  });
  await openFiles(page, reports);
  const rows = page.locator(".cr:not(.hdr)");
  await expect(rows).toHaveCount(2);
  await expect(rows.locator(".detail")).toHaveText(["No record", "No record"]);
  const statement = rows.filter({ hasText: "statement-id · inventory" });
  await statement.locator("[data-compare]").click();
  await expect(page.locator("#dialogtitle")).toHaveText("statement-id · inventory");
  await expect(page.locator("#drawer .rec")).toHaveCount(1);
  await page.goto(url);
  const doc = JSON.parse(reports[0].buffer);
  const other = JSON.parse(reports[1].buffer)["assessment-results"].results[0].findings[0];
  const findings = doc["assessment-results"].results[0].findings;
  findings.push({ ...other, "related-observations": findings[0]["related-observations"] });
  await openFiles(page, { ...reports[0], buffer: Buffer.from(JSON.stringify(doc)) });
  await expect(page.locator("[data-row]")).toHaveCount(2);
  await page.locator("[data-row]").filter({ hasText: "objective-id" }).click();
  await expect(page.locator("#drawer .rec")).toHaveCount(1);
});

test("a mixed target has neutral comparison styling regardless of finding order", async ({page}) => {
  await page.goto(url);
  const pair = ["satisfied", "not-satisfied"].map((state, i) => {
    const input = assessment("Report " + i, state);
    const doc = JSON.parse(input.buffer);
    const findings = doc["assessment-results"].results[0].findings;
    const second = structuredClone(findings[0]);
    second.uuid = randomUUID();
    second.target.status.state = i ? "satisfied" : "not-satisfied";
    findings.push(second);
    input.buffer = Buffer.from(JSON.stringify(doc));
    return input;
  });
  await openFiles(page, pair);
  await expect(page.locator("[data-compare]")).toHaveText(["2 Mixed","2 Mixed"]);
  await expect(page.locator("[data-compare] .spot.other")).toHaveCount(2);
  await page.locator(".peer").first().click();
  await expect(page.locator("[data-filter] strong")).toHaveText(["2","1","1"]);
  await expect(page.locator("[data-severity], #severity")).toHaveCount(0);
  await expect(page.locator("[data-row]")).toContainText("Mixed");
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
  input.buffer = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), input.buffer]);
  await openFiles(page, [
    input,
    assessment("Other", "not-satisfied"),
  ]);
  await expect(page.locator(".peer")).toHaveCount(2);
  await expect(page.locator(".peer").first()).toContainText("Test <iframe>");
  await expect(page.locator(".peer").last()).toContainText("1 not satisfied");
  await expect(page.locator("[data-compare]")).toHaveText(["1 satisfied", "1 not satisfied"]);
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
  await expect(page.locator("#drawer")).not.toContainText("Download evidence pack");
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
  await expect(page.locator("#pagerange")).toHaveText("1–25 of 46");
  await page.click("#nextpage");
  await expect(page.locator("[data-catalog]")).toHaveCount(21);
  await page.click("[data-lib=archive]");
  await expect(page.locator("[data-catalog]")).toHaveCount(5);
  await page.click("[data-lib=catalogs]");
  await page.fill("#libquery", "rev. 5");
  await expect(page.locator("[data-catalog]")).toHaveCount(5);
  await expect(page.locator(".catalog-heading")).toHaveCSS("background-image","none");
  await expect(page.locator(".catalog-heading")).not.toContainText("mapped references");
  await page.getByRole("button", {name:"Import catalogs"}).click();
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
  await page.click("[data-lib=mappings]");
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
  await expect(page.locator("#reassess")).toBeHidden();
  await expect(page.locator(".overview")).toContainText("0 of 106");
  await page.fill("#reviewquery", "PR.DS-02");
  await expect(page.locator(".choiceCell[data-for=upload]")).toHaveText(
    "Unassessed"
  );
  await page.click(".choiceCell[data-for=upload]");
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer", "Reviewer");
  await page.fill("#rationale", "Waiting for evidence of full scope");
  await page.click("#savereview");
  await expect(page.locator(".choiceCell[data-for=upload]")).toHaveText(
    "Needs evidence Owner unassigned"
  );
  await page.click("#reviewsummary");
  const pair = page.locator(".review-results");
  await expect(pair).toHaveCount(2);
  await expect(pair.locator("[data-metric]", {hasText:"Unreviewed"}).locator("b")).toHaveText(["105", "106"]);
  await expect(pair.locator("[data-metric]", {hasText:"Without a remediation owner"}).locator("b")).toHaveText(["1","0"]);
  await page.click("#reviewlink");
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
  await page.click("#librows [data-control]");
  await page.click("#reviewcurrent");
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
  const project = "https://github.com/BreachSAFE/VISO";
  await expect(links.nth(0)).toHaveAttribute("href", project);
  await expect(links.nth(3)).toHaveAttribute("href", project + "/tree/main/docs");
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
    "https://hub.docker.com/r/breachsafe/viso"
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
  await expect(page.locator("#drawer")).not.toContainText("Download evidence pack");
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
  await expect(page.locator("#reviewform input:checked")).toHaveCount(0);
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
  await choose(page, "#framework", "");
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
  await expect(page.locator(".overview")).toContainText("TLS check skipped");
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
  await expect(page.locator("[data-severity], #severity")).toHaveCount(0);
  await choose(page, "#pack", "csf-2");
  await expect(
    page.locator(".librow").filter({ hasText: "Evidence gap" })
  ).toHaveCount(2);
});
test("apply a framework first, then reassess the loaded CBOM without another upload", async ({
  page,
}) => {
  await page.goto(url + "#library");
  await page.fill("#libquery", "CSF 2.0");
  await page.click("[data-catalog]");
  await page.click("#startfromcatalog");
  await expect(page.locator("#framework")).toHaveAttribute("value", "csf-2");
  await expect(page.locator("#drawer")).toBeHidden();
  await stageInventory(page, "example.cdx.json");
  await page.click("#setup [type=submit]");
  await expect(page.locator("#pack")).toHaveJSProperty("value", "csf-2");
  await expect(page.locator("#reassess")).toHaveText("Reassess");
  await rerunInventory(page);
  await expect(page.locator("#asof")).toContainText("Reassessed");
  await expect(page.locator("#reviewrows .checkstate")).toHaveCount(2);
  await openFiles(page, require.resolve("../docs/tutorials/example.cdx.json"));
  await expect(page.locator("#reassess")).toBeVisible();
  await rerunInventory(page);
  await expect(page.locator("#asof")).toContainText("Reassessed");
  await expect(page.locator("[data-filter=pass] strong")).toHaveText("2");
  await page.click("nav [data-page=proof]");
  await expect(page.locator("[data-doc]")).toHaveCount(5);
  await expect(page.locator("#reassess")).toBeVisible();
});
test("the bundled SCF crosswalk is available offline without importing a catalog", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url + "#library");
  await page.locator("[data-catalog]", {hasText: "SCF 2026.4"}).click();
  await expect(page.locator("[data-lib=controls]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-lib=controls] strong")).toHaveText("1,606");
  await expect(page.locator("[data-lib=mappings] strong")).toHaveText("275");
  await page.click("#catalogsource");
  await expect(page.locator("#dcontent a")).toHaveAttribute("href", "https://securecontrolsframework.com/");
  await page.keyboard.press("Escape");
  await page.click("[data-lib=mappings]");
  await expect(page.locator("#sourcecontrol")).toHaveValue("");
  await page.fill("#libquery", "FFIEC");
  await expect(page.locator("[data-ref]")).toContainText("217 mapped");
  await expect(page.locator("[data-ref]")).toContainText("Information Security");
  await page.locator("[data-ref]").click();
  const rows = JSON.parse(await page.locator("#dcontent pre").textContent());
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("#mapexport")]);
  const exported = JSON.parse(require("node:fs").readFileSync(await file.path()));
  expect(exported.mappings).toEqual(rows.map(([control, reference]) => ({control, reference})));
  expect(exported.mappings).toHaveLength(217);
});

test("SCF compares only mapped evidence and preserves the review when rerun", async ({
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
  await rerunInventory(page);
  await expect(page.locator("#dialogtitle")).toHaveText("CBOM coverage");
  await expect(
    page.locator("[data-choice]").filter({ hasText: "Local example other" })
  ).toContainText("No linked evidence");
  await page.keyboard.press("Escape");
  await choose(page, "#pack", { label: "SCF 2026.4" });
  delete doc.components[0].cryptoProperties.protocolProperties.cipherSuites;
  await load("Second");
  await expect(page.locator("#pack")).toHaveJSProperty("value", "catalog-" + id + "@2026.4");
  await page.click("nav [data-page=compare]");
  await expect(page.locator("#reassess")).toHaveText("Reassess all");
  await expect(page.locator(".overview")).toContainText(
    "10 evidence checks · 3 passed · 7 gaps"
  );
  await expect(page.locator(".overview")).toContainText(
    "0 of 1,606 manually reviewed for both"
  );
  await expect(page.locator(".choiceCell .checkstate")).toHaveCount(10);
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
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer", "Reviewer");
  await page.fill("#rationale", "Request complete inventory");
  await page.click("#savereview");
  await rerunInventory(page);
  await expect(page.locator("#reviewquery")).toHaveValue("cry-04");
  await expect(second).toContainText("Needs evidence");
  await expect(second).toContainText("Evidence gap");
  await expect(page.locator("#asof")).toContainText("Reassessed");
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
  await expect(page.locator("#reviewquery")).toHaveValue("cry-04");
  await page.click("[data-scope=all]");
  await expect(page.locator(".choiceCell .checkstate")).toHaveCount(10);
});
test("rerun both inventories from any baseline and inspect cross-catalog coverage", async ({
  page,
}) => {
  await page.goto(url);
  const inputs = require.resolve("../docs/tutorials/example.cdx.json");
  const doc = JSON.parse(require("node:fs").readFileSync(inputs));
  await openFiles(page, inputs);
  await expect(page.locator("#reassess")).toBeVisible();
  doc.metadata.component.name = "Second";
  delete doc.components[0].cryptoProperties.protocolProperties.cipherSuites;
  await openFiles(page);
  await page.setInputFiles("#cbomfile", {
    name: "second.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(doc)),
  });
  await expect(page.locator("#reassess")).toHaveText("Reassess all");
  await page.click("nav [data-page=compare]");
  await choose(page, "#pack", { label: "NIST SP 800-53 Rev. 5 · HIGH" });
  await expect(page.locator(".overview")).toContainText(
    "2 of 370 controls with CBOM evidence"
  );
  await expect(page.locator(".overview")).toContainText(
    "0 of 370 manually reviewed for both"
  );
  await expect(page.locator(".cr:has(.checkstate) .reviewtitle small")).toHaveText([
    "SC-13",
    "CM-8",
  ]);
  await rerunInventory(page);
  await expect(
    page.locator(".cr").filter({hasText:"SC-13"}).locator(".choiceCell[data-for=upload]").first()
  ).toContainText("Evidence gap");
  await expect(
    page.locator(".cr").filter({hasText:"SC-13"}).locator(".choiceCell[data-for=previous]").first()
  ).toContainText("Fields present");
  await page.locator(".cr").filter({hasText:"SC-13"}).locator(".choiceCell[data-for=previous]").first().click();
  await expect(page.locator("#dcontent")).toContainText(
    "Verify what is actually enforced"
  );
  await page.keyboard.press("Escape");
  await choose(page, "#pack", {
    label: "NIST SP 800-53 Rev. 5 · PRIVACY",
  });
  await expect(page.locator("#reviewrows .checkstate")).toHaveCount(0);
  await rerunInventory(page);
  await expect(page.locator("#dcontent")).toContainText(
    "2 CBOMs · 10 checks · 7 gaps"
  );
  await expect(page.locator("#dcontent")).toContainText(
    "8 of 46 catalogs with evidence"
  );
  await expect(page.locator(".sourcechecks")).toHaveCount(2);
  await expect(page.locator("[data-choice]")).toHaveCount(46);
  await expect(
    page.locator("[data-choice]").filter({ hasText: "SCF 2026.4" })
  ).toContainText("AST-04 · CRY-04 · QTS-07 · QTS-07.1 · TDA-21.1");
  await expect(
    page.locator("[data-choice]").filter({ hasText: "PRIVACY" })
  ).toContainText("No linked evidence");
  await page.locator("[data-choice]").filter({ hasText: "MODERATE" }).click();
  await expect(page.locator(".cr:has(.checkstate) .reviewtitle small")).toHaveText([
    "SC-13",
    "CM-8",
  ]);
  await expect(page.locator(".cr:has(.checkstate) .choiceCell")).toHaveCount(4);
  await page.click("nav [data-page=report]");
  await page.click("#pack");
  await expect(page.locator(".inventory-checks")).toContainText("Across catalogs");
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
  await page.click("#startfromcatalog");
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
  await page.setInputFiles("#file", input);
  await page.click("#setup [type=submit]");
  await expect(page.locator(".overview")).toContainText(
    "5 of 7 controls with CBOM evidence"
  );
  await expect(page.locator(".overview")).toContainText(
    "0 of 7 manually reviewed"
  );
  await expect(page.locator(".checkstate")).toHaveCount(5);
  await page.click("[data-scope=all]");
  await expect(page.getByText("Policy review", { exact: true })).toHaveCount(2);
  await page.locator("[data-review]").filter({has:page.getByText("QTS-07",{exact:true})}).click();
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
  await choose(page, "#pack", {label:"SCF 2026.4 · Crypto preview"});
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
    await expect(page.locator("#reassess")).toBeVisible();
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
    await decisionChoice(page, "Needs evidence").check();
    await page.fill("#reviewer", "Reviewer");
    await page.fill("#rationale", "Request inventory history");
    await page.click("#savereview");
    await expect(manual).toHaveText(
      (who === "upload" ? 1 : 0) + " of 106 manually reviewed for both"
    );
  }
  await rerunInventory(page);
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
  await expect(page.locator("#pack")).toHaveJSProperty("value", "csf-2");
  await expect(page.locator(".cr:has(.checkstate) .choiceCell")).toHaveCount(4);
  await expect(page.locator("#assesslabel")).toBeHidden();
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
  await expect(page.locator(".cr:has(.checkstate) .choiceCell")).toHaveCount(4);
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
  await page.getByRole("button", { name: "Open in Catalogs" }).click();
  await expect(page.locator(".overview h2")).toHaveText("Example baseline");
  await page.click("#newassessment");
  await openFiles(page, assessment("Example report", "satisfied"));
  await expect(page.locator(".overview h2")).toHaveText("Example report");
});

test("software inventories get software checks and no TLS or PQC credit", async ({
  page,
}) => {
  await page.goto(url);
  await openFiles(
    page,
    require.resolve("../docs/tutorials/example.sbom.json")
  );
  await expect(page.locator(".overview")).toContainText(
    "2 software components"
  );
  await expect(page.locator(".overview")).not.toContainText(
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
  await rerunInventory(page);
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
  await expect(page.locator(".overview")).toContainText(
    "2 software components"
  );
  await expect(page.locator(".overview")).toContainText(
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
  await expect(actions.locator("button:visible")).toHaveText(["Reassess all", "Export"]);
  for (const width of [1480, 815, 580, 411, 390, 320]) {
    await page.setViewportSize({ width, height: 920 });
    await expect(page.locator(width > 1130 ? "#nav #newassessment" : ".tools #newassessment")).toBeVisible();
    const controls = [page.locator("#newassessment"), theme, page.locator("#target")];
    controls.push(...await actions.locator("button:visible").all());
    const [files, mode, selector, ...buttons] = await Promise.all(
      controls.map((el) => el.boundingBox())
    );
    expect(mode.x).toBeGreaterThan(files.x + files.width);
    if (width <= 1130) expect(mode.y).toBe(files.y);
    expect(mode.x + mode.width).toBeLessThanOrEqual(width);
    if (width > 960) expect(buttons[0].y).toBe(selector.y);
    const [reassess, exported] = buttons;
    if (width <= 1130) {
      expect(exported.width).toBeGreaterThanOrEqual(files.width);
      expect(exported.height).toBeGreaterThanOrEqual(files.height);
    }
    expect(reassess.y).toBe(exported.y);
    for (const button of buttons) {
      expect(button.height).toBeCloseTo(selector.height, 2);
      expect(button.x + button.width).toBeLessThanOrEqual(width);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click("nav [data-page=library]");
  await expect(download).toBeHidden();
  await expect(open).toBeHidden();
  await expect(actions).toBeHidden();
  await theme.focus();
  // macOS WebKit uses Option+Tab to include buttons in keyboard navigation.
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await page.keyboard.press(tab);
  await expect(page.locator("#addpack")).toBeFocused();
  await page.keyboard.press(tab);
  await expect(page.locator("#financial-download")).toBeFocused();
  await page.click("nav [data-page=learn]");
  await expect(actions).toBeHidden();
  await page.click("nav [data-page=report]");
  await expect(page.locator(".filters #reassess")).toBeVisible();
  await download.click();
  await expect(page.locator("#dialogtitle")).toHaveText("Export report");
});

test("framework export offers only available downloads", async ({
  page,
}) => {
  await page.goto(url);
  await openFiles(page, cbomFile("Standalone"));
  await choose(page, "#pack", "csf-2");
  await openExport(page);
  await expect(
    page.getByRole("button", { name: /Download evidence pack/ })
  ).toHaveCount(0);
  await expect(page.locator("#dcontent")).toContainText("Inventory checks only · Excludes decisions and attachments");
  await expect(page.locator("[data-scoped]")).toHaveCount(1);
});

test("OSCAL starts with manual evidence and links real field checks without changing the review", async ({
  page,
}) => {
  await page.goto(url);
  await openFiles(page, cbomFile("Existing review"));
  await choose(page, "#pack", "csf-2");
  await page.locator("[data-review]").first().click();
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer", "Reviewer");
  await page.fill("#rationale", "Waiting for maintenance evidence.");
  await page.setInputFiles("#evidencefiles", {
    name: "owner.txt", mimeType: "text/plain", buffer: Buffer.from("Private record"),
  });
  await page.click("#savereview");
  const heading = page.locator("nav .railtitle").filter({hasText:"Reference"});
  await expect(heading).toHaveText("Reference");
  await expect(heading).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(heading).toBeHidden();
  await page.click("#navmore");
  await page.click("#drawer [data-page=learn]");
  await page.setViewportSize({ width: 1280, height: 850 });
  await expect(page.locator("#openfiles")).toBeHidden();
  await expect(page.locator("[data-act=export]")).toBeHidden();
  const lesson = page.locator("#lessonresult");
  const trace = page.locator("#lessontrace");
  await expect(page.locator("[data-topic=governance]")).toHaveAttribute("aria-pressed", "true");
  await expect(lesson.locator(".pill")).toHaveText("Needs evidence");
  await expect(trace.locator("details")).toHaveCount(5);
  await expect(trace.locator("details").first()).toContainText("Catalog");
  await expect(trace.locator("details[open]")).toContainText("Assessment Results");
  await expect(trace.locator("button")).toHaveCount(0);
  await page.click("[data-example=present]");
  await expect(lesson.locator(".pill")).toHaveText("Satisfied");
  await expect(lesson).toContainText("minutes");
  await expect(trace).toContainText("Save assessment (.zip)");
  for (const [topic, id, count] of [
    ["software", "software-version", "2 of 2 software"],
    ["tls", "tls-inventory", "1 of 1 TLS"],
  ]) {
    await page.click(`[data-topic="${topic}"]`);
    await expect(page.locator("[data-example=missing]")).toHaveAttribute("aria-pressed", "true");
    await expect(lesson.locator(".pill")).toHaveText("Evidence gap");
    await expect(trace).toContainText(id + "_obj");
    await expect(trace).toContainText("not-satisfied");
    await page.click("[data-example=present]");
    await expect(lesson).toContainText(count);
    await expect(lesson.locator(".pill")).toHaveText("Fields present");
    await expect(trace).not.toContainText("not-satisfied");
    await expect(trace.locator("button")).toHaveCount(5);
    await trace.locator("details[open] button").click();
    const results = JSON.parse(await page.locator("#drawer .dump").innerText())["assessment-results"].results[0];
    expect(results.findings).toHaveLength(1);
    expect(results.findings[0].target).toMatchObject({"target-id": id + "_obj", status: {state: "satisfied"}});
    expect(results.observations[0].description).toContain(count);
    await page.keyboard.press("Escape");
  }
  const layer = "https://pages.nist.gov/OSCAL/learn/concepts/layer/";
  await expect(page.getByRole("link", { name: "NIST models" })).toHaveAttribute("href", layer);
  await expect(page.getByRole("link", { name: "Plan of Action and Milestones" })).toHaveAttribute("href", layer + "assessment/poam/");
  await expect(page.locator("nav a").filter({ hasText: /oscal/i })).toHaveText(["OSCAL"]);
  await page.click("nav [data-page=report]");
  await expect(page.locator(".overview")).toContainText(
    "1 of 106 manually reviewed"
  );
  await expect(page.locator(".overview")).toContainText("Existing review");
  await page.locator("[data-review]").first().click();
  await expect(page.locator("#reviewer")).toHaveValue("Reviewer");
  await expect(page.locator("#evidencelist li")).toContainText("owner.txt");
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
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer", "Audit team");
  await page.fill("#rationale", "Confirm the review period.");
  const [picker] = await Promise.all([
    page.waitForEvent("filechooser"), page.click("#addevidence"),
  ]);
  await picker.setFiles(notes);
  await expect(page.locator("#evidencelist li")).toHaveCount(2);
  await expect(decisionChoice(page,"Needs evidence")).toBeChecked();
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
  await expect(page.locator("[data-scoped='0'] [role=status]")).toHaveText("Assessment Results schema checked.");
  expect(Object.keys(oscal)).toHaveLength(5);
  expect(Object.keys(oscal).every((name) => name.endsWith(".json"))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator("#reviewquery")).toHaveValue("GV.OC-01");
  await first.click();
  await page.locator("[data-remove]").first().click();
  await page.locator("[data-remove]").first().click();
  await page.click("#savereview");
  await openExport(page);
  await expect(page.locator("#reviewzip")).toHaveCount(0);
});

test("assessment tiles and catalog filters are keyboard accessible", async ({ page }) => {
  await page.goto(url);
  await openFiles(page, require.resolve("../docs/tutorials/example-gap.cdx.json"));
  for (const filter of ["warning", "pass", "error", ""]) {
    const tile = page.locator(`[data-filter="${filter}"]`);
    await tile.press("Enter");
    await expect(tile).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-row]")).toHaveCount(Number(await tile.locator("strong").innerText()));
  }
  await page.click("nav [data-page=library]");
  for (const key of ["archive", "catalogs", "mappings", "controls"]) {
    if (key === "mappings") await page.locator("[data-catalog]", {hasText:"SCF 2026.4"}).press("Enter");
    const tile = page.locator(`[data-lib="${key}"]`);
    await expect(tile.locator("svg")).toBeVisible();
    await tile.press("Enter");
    await expect(tile).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-lib][aria-pressed=true]")).toHaveCount(1);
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
  await expect(page.locator(".overview")).toContainText("Draft");
  await page.click("#catalogsource");
  await expect(page.locator("#dcontent a")).toHaveAttribute(
    "href", /^https:\/\/raw\.githubusercontent\.com\/Archimera\/dora-oscal\//
  );
  await expect(page.locator("#dcontent pre")).toHaveText(/^[a-f0-9]{64}$/);
  await page.keyboard.press("Escape");
  await page.click(".catalog-heading [data-page=library]");
  await page.click("[data-lib=archive]");
  await page.fill("#libquery", "ISM");
  await expect(rows).toHaveCount(1);
  await rows.click();
  await expect(page.locator(".overview")).toContainText("Historical reference");
  await expect(page.locator("#startfromcatalog")).toHaveCount(0);
  expect(requests).toEqual([]);
});

test("additional catalogs support manual comparison without inheriting NIST credit", async ({ page }) => {
  await page.goto(url);
  await openFiles(page, [cbomFile("One"), cbomFile("Two")]);
  await page.click("#pack");
  await expect(page.locator("[data-choice]")).toHaveCount(47);
  const picker = page.locator(".choices");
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
  await page.click("#reviewsummary");
  await openExport(page);
  await expect(page.locator("[data-scoped]")).toHaveCount(0);
  await expect(page.locator("#reviewdownload")).toBeVisible();
  await page.keyboard.press("Escape");
  await choose(page, "#pack", "csf-2");
  await expect(page.locator("#reviewsummary")).toHaveAttribute("aria-current", "page");
  await page.click("#reviewlink");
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

test("Assess starts separate manual reviews without an inventory", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await expect(page.locator(".setup-heading h2")).toHaveText("New assessment");
  await expect(page.locator("main")).not.toContainText("Try an example");
  const rail = page.locator("#nav a[inert]");
  await expect(rail).toHaveText(["Controls", "Evidence", "Remediation", "Results"]);
  await page.click("#framework");
  await expect(page.locator("#drawer [data-choice]:not([data-choice=''])")).toHaveCount(46);
  await page.keyboard.press("Escape");
  await expect(page.locator("#framework")).toBeFocused();
  await expect(page.locator(".filters")).toBeHidden();
  const start = page.locator("#setup button[type=submit]");
  await choose(page, "#framework", "csf-2");
  await page.fill("#subject", "   ");
  await start.click();
  await expect(start).toBeVisible();
  await page.fill("#subject", "Payments & records");
  await start.click();
  await expect(page.locator(".overview")).toContainText("0 of 106 manually reviewed");
  await expect(page.locator("#reassess")).toBeHidden();
  const first = await page.getAttribute("#target", "value");
  await page.locator("[data-review]").first().click();
  await expect(page.locator("#dcontent")).toContainText("Review ID");
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer", "Owner");
  await page.fill("#rationale", "Verify scope");
  await page.setInputFiles("#evidencefiles", {
    name: "scope.txt", mimeType: "text/plain", buffer: Buffer.from("Payments"),
  });
  await page.click("#savereview");
  await expect(page.locator(".overview")).toContainText("1 of 106 manually reviewed");
  await page.click("#newassessment");
  await page.fill("#subject", "Second scope");
  await choose(page, "#framework", "csf-2");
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

test("Catalogs can start a manual review and Compare never auto-loads a pair", async ({ page }) => {
  await page.goto(url + "#compare");
  await expect(page.locator("#cbomdrop2")).toBeVisible();
  await expect(page.locator(".peer")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("nav .railtitle:visible")).toHaveText(["Assessment", "Analysis", "Reference"]);
  await expect(page.locator("nav .railtitle + [data-page=compare]")).toBeVisible();
  await expect(page.locator("nav .railtitle + [data-page=library]")).toHaveText("Catalogs");
  await page.click("nav [data-page=library]");
  await page.locator("[data-catalog]", {hasText:"SCF 2026.4"}).click();
  await page.click("#startfromcatalog");
  await expect(page.locator("#framework span")).toHaveText("SCF 2026.4");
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
    "Control catalog or resolved profile", "Controls in scope", "Assessment subject", "Optional · Inventory or supporting files",
  ]);
  await expect(page.getByRole("button", { name: /^Choose a framework,/ })).toBeVisible();
  await expect(page.locator("#filepicker input[type=file]")).toHaveCount(1);
  await expect(page.locator("#setup")).not.toContainText(/Example data|Review a file/);
  const suggestion = await page.inputValue("#subject");
  await choose(page, "#framework", "");
  await start.click();
  await expect(page.locator("#framework")).toBeFocused();
  await choose(page, "#framework", "csf-2");
  await expect(page.locator("#frameworkhint")).toHaveText("In scope · 106 outcomes · 2 inventory checks available");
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
  await expect(page.locator("#subject")).toHaveValue(suggestion);
  await page.fill("#subject", "Payments");
  await page.setInputFiles("#file", require.resolve("../docs/tutorials/example.sbom.json"));
  await expect(page.locator("#staged")).toContainText("SBOM");
  await expect(page.locator("#frameworkhint")).toHaveText("In scope · 106 outcomes · 1 inventory check linked");
  await choose(page, "#framework", { label: "SCF 2026.4" });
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
    await choose(page, "#framework", "csf-2");
    await page.fill("#subject", "Payments");
    await page.fill("#assessmentname", label);
    await page.locator("#drop").evaluate((element, text) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([text], "evidence.json", { type: "application/json" }));
      element.dispatchEvent(new DragEvent("drop", { dataTransfer, cancelable: true }));
    }, file.buffer.toString());
    await expect(page.locator("#staged")).toContainText("Actual source");
    await page.click("#setup [type=submit]");
    await expect(page.locator(".overview")).toContainText("2 of 106 outcomes with CBOM evidence");
    await expect(page.locator(".overview")).toContainText(label);
    return page.getAttribute("#target", "value");
  };
  await page.goto(url);
  const first = await begin("Q1 <draft>");
  await page.locator("[data-review]").first().click();
  await expect(page.locator("#dcontent")).toContainText("Inventory · Actual source");
  await expect(page.locator("#dcontent")).toContainText(digest);
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer", "Owner");
  await page.fill("#rationale", "Only Q1");
  await page.click("#savereview");
  await rerunInventory(page);
  await expect(page.locator(".overview")).toContainText("1 of 106 manually reviewed");
  await page.click("#newassessment");
  await expect(page.locator("#framework")).toBeFocused();
  await page.setInputFiles("#file", cbomFile("Discard"));
  await expect(page.locator("#staged")).toBeVisible();
  await page.click("#reviewlink");
  await expect(page.locator("#target")).toHaveJSProperty("value", first);
  await page.click("#target");
  await expect(page.locator("[data-choice]")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(page.locator(".overview")).toContainText("1 of 106 manually reviewed");
  await page.click("#newassessment");
  const second = await begin("Q2");
  expect(second).not.toBe(first);
  await expect(page.locator(".overview")).toContainText("0 of 106 manually reviewed");
  await choose(page, "#pack", { label: "SCF 2026.4" });
  await choose(page, "#target", first);
  await expect(page.locator("#pack")).toHaveJSProperty("value", "csf-2");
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
  await expect(page.locator("#target")).toHaveJSProperty("value", first);
  await openFiles(page, cbomFile("Direct"));
  await expect(page.locator("#pack")).toHaveJSProperty("value", "imported");
  await choose(page, "#target", second);
  await expect(page.locator("#pack span")).toHaveText("SCF 2026.4");
});

test("one picker recognizes OSCAL results, preserves setup on removal and opens on confirmation", async ({ page }) => {
  await page.goto(url);
  await expect(page.locator("#filepicker input[type=file]")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Open files|Import OSCAL/ })).toHaveCount(0);
  await choose(page, "#framework", "csf-2");
  await page.fill("#subject", "Billing");
  await page.setInputFiles("#file", assessment("External findings", "satisfied"));
  await expect(page.locator("#setup [type=submit]")).toHaveText("Open assessment results");
  await page.click("#removefiles");
  await expect(page.locator("#subject")).toHaveValue("Billing");
  await expect(page.locator("#framework")).toHaveAttribute("value", "csf-2");
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.click("#drop")]);
  await chooser.setFiles(assessment("External findings", "satisfied"));
  await page.getByRole("button", { name: "Open assessment results" }).click();
  await expect(page.locator(".overview h2")).toHaveText("External findings");
  await page.click("#newassessment");
  await page.fill("#subject", "Abandoned draft");
  await page.click("#reviewlink");
  await expect(page.locator(".overview h2")).toHaveText("External findings");
  await expect(page.locator("nav [data-page=proof]")).toBeVisible();
});

test("setup fits narrow screens and the header leaves the logo clear in both themes", async ({ page }) => {
  await page.goto(url);
  for (const width of [320, 366, 390, 815, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.click("#theme");
    const select = await page.locator("#framework").boundingBox();
    const nav = page.locator("#nav");
    expect(await nav.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(page.locator("#setup .selector[aria-haspopup=dialog]")).toHaveCount(2);
    const drop = await page.locator("#drop").boundingBox();
    expect(select.width).toBeCloseTo(drop.width, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await choose(page, "#framework", "csf-2");
    await page.fill("#subject", "Service " + width);
    await page.click("#setup [type=submit]");
    await expect(page.locator(width > 1130 ? "#nav #newassessment" : ".tools #newassessment")).toBeVisible();
    await expect(page.locator("#nav a[inert]")).toHaveCount(0);
    const logo = await page.locator(".rail .logo").boundingBox();
    const action = await page.locator("#newassessment").boundingBox();
    if (width > 1130) {
      expect(logo.y + logo.height).toBeLessThan(action.y);
      const dashboard = await page.locator("nav [data-page=dashboard]").boundingBox();
      expect(action.y + action.height).toBeLessThan(dashboard.y);
    } else expect(logo.x + logo.width).toBeLessThan(action.x);
    await page.click("#newassessment");
  }
});

test("a review requires a name and repeated defaults are distinguishable", async ({ page }) => {
  await page.goto(url);
  const field = page.locator("#assessmentname");
  const suggested = await field.inputValue();
  expect(suggested).toMatch(/^Review \d{4}-\d{2}-\d{2}$/);
  await field.fill("   ");
  await page.click("#setup [type=submit]");
  await expect(field).toBeFocused();
  await field.fill(suggested);
  for (const expected of ["Billing · " + suggested, "Billing · " + suggested + " (2)"]) {
    await choose(page, "#framework", "csf-2");
    await page.fill("#subject", "Billing");
    await page.click("#setup [type=submit]");
    await expect(page.locator("#target span")).toHaveText(expected);
    await page.click("#newassessment");
  }
});

test("demo refresh restores an editable SCF assessment with fresh sample evidence", async ({ page }, info) => {
  const demo = info.outputPath("demo.html");
  require("node:fs").writeFileSync(demo, await require("../src/build.cjs").viewerHTML({}, [], undefined, true));
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(demo).href);
  const subject = page.locator("#subject");
  const start = page.getByRole("button", { name: "Start assessment" });
  async function expectSample() {
    await expect(subject).toHaveValue(/^cv-sample-subject-\d{8}-\d{6}-[0-9a-f]{6}$/);
    await expect(page.locator("#framework span")).toHaveText("SCF 2026.4");
    await expect(page.locator("#staged")).toContainText("Loaded · Sample CBOM");
    await expect(page.locator("#filehint")).toContainText("multiple files");
  }
  await expectSample();
  const first = await subject.inputValue();
  await start.click();
  await expect(page.locator(".overview")).toContainText("1,606 controls with CBOM evidence");
  await expect(page.locator(".overview")).toContainText(first);
  await expect(page.locator("[data-review]").filter({ hasText: "CRY-04" })).toContainText("TLS record");
  await page.reload();
  await expect(subject).not.toHaveValue(first);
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

for (const [file, result] of [["example-gap.cdx.json", "Evidence gap"], ["example.cdx.json", "Fields present"]]) {
  test("CRY-04 reflects the selected inventory · " + result, async ({ page }) => {
    await page.goto(url);
    await stageInventory(page, file);
    await page.click("#setup [type=submit]");
    await expect(page.locator("#reviewrows [data-review]", { hasText: "CRY-04" })).toContainText(result);
  });
}

test("SCF group selection limits the draft and survives reassessment and a catalog switch", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await choose(page, "#framework", { label: "SCF 2026.4" });
  await choose(page, "#selectionmode", "groups");
  await page.setInputFiles("#file", cbomFile("Scoped review"));
  await expect(page.locator("#staged")).toBeVisible();
  await page.click("#setup [type=submit]");
  await expect(page.locator("#selectionmode")).toBeFocused();
  for (const id of ["cry", "qts"])
    await page.check('#scopeoptions input[value="' + id + '"]');
  await expect(page.locator("#scopeinfo")).toContainText("58 selected · 3 with linked inventory evidence · 55 requiring other evidence");
  await page.click("#showscope");
  await expect(page.locator("#dcontent b")).toHaveCount(58);
  await page.keyboard.press("Escape");
  await page.click("#setup [type=submit]");
  await rerunInventory(page);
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
  await choose(page, "#framework", { label: "SCF 2026.4" });
  await choose(page, "#selectionmode", "custom");
  await page.fill("#controlfilter", "tda-21");
  await page.check('#scopeoptions input[value="tda-21"]');
  const doc = require("../docs/tutorials/example.sbom.json");
  const input = JSON.parse(JSON.stringify(doc));
  for (const c of input.components) c.version = "1.2";
  await page.setInputFiles("#file", {name:"test.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(input))});
  await expect(page.locator("#staged")).toBeVisible();
  await page.click("#setup [type=submit]");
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
  await expect(step).toHaveValue("");
  await step.selectOption("Needs evidence");
  await expect(step).toHaveAttribute("data-tone","warning");
  await decisionChoice(page, "Satisfied").check();
  await expect(page.locator("#reviewnotice")).toContainText("TDA-21_A01");
  expect(await page.locator("#reviewform").evaluate(form => form.checkValidity())).toBe(false);
  await decisionChoice(page, "Needs evidence").check();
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
  await choose(page, "#framework", { label: "SCF 2026.4" });
  await choose(page, "#selectionmode", "profile");
  const upload = async selection => {
    const profile = {imports:[{href:"https://example.invalid/catalog.json",...selection}]};
    await page.setInputFiles("#scopefile", {name:"profile.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({profile}))});
  };
  await upload({"include-controls":[{"with-ids":["cry-04"]}]});
  await expect(page.locator("#scopeinfo")).toContainText("1 selected");
  await page.check("#profileconfirm");
  const href = "urn:unrelated:catalog";
  await upload({href,"include-controls":[{"with-ids":["cry-04"]}]});
  await expect(page.locator("#profilesource")).toHaveText(href);
  await expect(page.locator("#profileconfirm")).not.toBeChecked();
  await upload({"include-all":{}});
  await expect(page.locator("#profileerror")).toContainText("explicit control IDs");
  await expect(page.locator("#showscope")).toBeDisabled();
  await upload({"include-controls":[{"with-ids":["absent"]}]});
  await expect(page.locator("#profileerror")).toContainText("Unknown or inactive");
});

test("explicit profile source and digest survive save and resume offline", async ({page}) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await choose(page, "#selectionmode", "profile");
  const href = "https://example.invalid/unrelated-catalog.json";
  const buffer = Buffer.from(JSON.stringify({ profile: { imports: [
    {href, "include-controls":[{"with-ids":["gov-01"]}]}
  ] } }));
  const sha256 = require("node:crypto").createHash("sha256").update(buffer).digest("hex");
  await page.setInputFiles("#scopefile", {name:"scope.json",mimeType:"application/json",buffer});
  await page.check("#profileconfirm");
  await page.click("#setup [type=submit]");
  async function save() {
    await openExport(page);
    await expect(page.locator("#drawer")).toContainText(href);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#reviewzip")]);
    const bytes = require("node:fs").readFileSync(await dl.path());
    const draft = JSON.parse(Buffer.from(require("fflate").unzipSync(bytes)["BreachSAFE-review.json"]));
    expect(draft.profileSource).toEqual({ href, sha256 });
    expect(draft.rows.map(r => r.control)).toEqual(["gov-01"]);
    return { name: dl.suggestedFilename(), mimeType:"application/zip", buffer:bytes };
  }
  const saved = await save();
  await page.goto("about:blank");
  await page.goto(url);
  await page.setInputFiles("#savedfile", saved);
  await page.getByRole("button", { name: "Resume assessment" }).click();
  await save();
});

test("mixed inventory retains the software identity gap on the same CSF outcome", async ({ page }) => {
  const f = cbomFile("Mixed records");
  const doc = JSON.parse(f.buffer);
  doc.components.push({type:"library",name:"Example library",version:"1.2"});
  await page.goto(url);
  await choose(page, "#framework", "csf-2");
  await page.setInputFiles("#file",{...f,buffer:Buffer.from(JSON.stringify(doc))});
  await expect(page.locator("#staged")).toBeVisible();
  await page.click("#setup [type=submit]");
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
  await choose(page, "#selectionmode", "profile");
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
  await expect(page.locator("#staged")).toBeHidden();
  await drop(profile, [selection]);
  await expect(page.locator("#scopeinfo")).toContainText("1 selected");
  await drop(inventory, [JSON.parse(cbomFile("Payments inventory").buffer)]);
  await expect(page.locator("#subject")).toHaveValue("Payments inventory");
  await expect(page.locator("#profilestaged")).toContainText("input.json");
  await expect(page.locator("#profilesource")).toHaveText("catalog.json");
  await page.click("#setup [type=submit]");
  await expect(page.locator("#profileconfirm")).toBeFocused();
  await page.check("#profileconfirm");
  await page.click("#setup [type=submit]");
  await expect(page.locator("[data-review]")).toHaveCount(1);
  await expect(page.locator("[data-review]")).toContainText("CRY-04");
});

test("review priority orders controls and groups, then updates after a decision", async ({ page }) => {
  await page.goto(url);
  await stageInventory(page);
  await page.click("#setup [type=submit]");
  const groups = page.locator("[data-group]");
  const rows = page.locator("[data-review]");
  const counts = page.locator(".reviewlegend strong");
  await expect(counts).toHaveText(["1,601", "1", "4", "0"]);
  await expect(groups.first()).toHaveAttribute("data-group", "cry");
  await expect(rows.first()).toContainText("CRY-04");
  await groups.first().click();
  await page.click("[data-scope=idle]");
  await expectControlPages(page, 26);
  await page.click("[data-scope=attention]");
  await expect(rows).toHaveCount(1);
  await rows.click();
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer", "Reviewer");
  await page.fill("#rationale", "Request a dated inventory");
  await page.click("#savereview");
  await expect(counts).toHaveText(["26", "1", "0", "0"]);
  await expect(groups.first()).toHaveAttribute("data-group", "qts");
  await expect(rows).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  const legend = page.locator(".reviewlegend");
  expect(await legend.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await legend.getByRole("button", { name: "In progress (1)" }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("CRY-04");
});

test("group tabs intersect with review status without shrinking the exported assessment", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await stageInventory(page);
  await page.click("#setup [type=submit]");
  const rows = page.locator("[data-review]");
  const qts = page.locator('[data-group="qts"]');
  await expect(qts).toContainText("31");
  await expect(page.locator("[data-review]").filter({ hasText: "TDA-21.1" })).toContainText("Missing timestamp");
  await qts.click();
  await expectControlPages(page, 31);
  // Both QTS checks have gaps. The other 29 have no result or decision.
  await expect(page.locator("[data-scope=checks]")).toBeHidden();
  await expect(page.locator("[data-scope=unreviewed]")).toBeHidden();
  await expect(page.locator(".reviewlegend strong")).toHaveText(["29","0","2","0"]);
  await page.click("[data-scope=attention]");
  await expect(rows).toHaveCount(2);
  await page.fill("#reviewquery", "QTS-07.1");
  await expect(rows).toHaveCount(1);
  await rerunInventory(page);
  await expect(qts).toHaveAttribute("aria-pressed", "true");
  await expect(rows).toHaveCount(1);
  await openExport(page);
  const [draft] = await Promise.all([page.waitForEvent("download"), page.click("#reviewdownload")]);
  expect(JSON.parse(require("node:fs").readFileSync(await draft.path())).rows).toHaveLength(1606);
  await page.keyboard.press("Escape");
  await expect(page.locator("#reviewquery")).toHaveValue("QTS-07.1");
  await page.click("[data-scope=all]");
  await expect(page.locator("#reviewquery")).toHaveValue("");
  await page.click('[data-group="gov"]');
  await expectControlPages(page, 37);
  await expect(page.locator("[data-scope=checks]")).toBeHidden();
  await expect(page.locator(".reviewlegend .metric")).toHaveCount(4);
  await expect(page.locator(".reviewbar")).toHaveCount(1);
  await expect(page.locator(".reviewbar").first().locator("#reviewquery")).toBeVisible();
  await expect(page.locator(".reviewbar").last().locator("#groupstrip")).toBeVisible();
  await expect(page.locator(".reviewtools, .reviewbar .reviewtabs")).toHaveCount(0);
  expect(await page.locator("#reviewfilter").evaluate(el=>getComputedStyle(el).position)).toBe("absolute");
});

test("NIST tabs come from the catalog and honor the selected baseline", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await choose(page, "#framework", "csf-2");
  await choose(page, "#selectionmode", "groups");
  await page.check('#scopeoptions input[value="GV"]');
  await page.check('#scopeoptions input[value="PR"]');
  await page.click("#setup [type=submit]");
  await expect(page.locator("[data-group]")).toHaveCount(2);
  await page.click('[data-group="GV"]');
  await expectControlPages(page, 31);
  await expect(page.locator("#reviewfilter")).toContainText("GOVERN");
  await page.click("#newassessment");
  await choose(page, "#framework", { label: "NIST SP 800-53 Rev. 5 · HIGH" });
  await page.click("#setup [type=submit]");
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

test("Save and next follows the filtered order through status changes and stops at the last match", async ({page}) => {
  await page.goto(url);
  await choose(page, "#selectionmode", "custom");
  for (const id of ["ast-01","gov-01","gov-02"])
    await page.check(`#scopeoptions input[value="${id}"]`);
  await page.click("#setup [type=submit]");
  await page.click("[data-scope=idle]");
  await page.fill("#reviewquery", "GOV-");
  const rows = page.locator("[data-review]");
  await expect(rows).toHaveCount(2);
  await rows.first().click();
  await page.click("#savenext");
  await expect(page.locator("#dialogtitle")).toHaveText("GOV-01");
  await decisionChoice(page,"Needs evidence").check();
  await page.fill("#reviewer","Operations");
  await page.fill("#rationale","Awaiting evidence");
  await page.click("#savenext");
  await expect(page.locator("#dialogtitle")).toHaveText("GOV-02");
  await expect(page.locator("#rationale")).toBeEmpty();
  await expect(page.locator("#savenext")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("GOV-02");
  await page.click("#remediationlink");
  await expect(rows).toContainText("GOV-01");
});

test("group progress distinguishes inventory, pending review and final decisions", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await stageInventory(page);
  await choose(page, "#selectionmode", "custom");
  for (const id of ["gov-01","qts-07"])
    await page.check('#scopeoptions input[value="' + id + '"]');
  await page.click("#setup [type=submit]");
  const gov = page.locator("[data-group=gov]");
  await expect(gov).toHaveAttribute("data-progress", "idle");
  await expect(page.locator("[data-group=qts]")).toHaveAttribute("data-progress", "attention");
  await page.click("[data-scope=idle]");
  await expect(page.locator("[data-review]")).toContainText("GOV-01");
  await page.click("[data-scope=attention]");
  await expect(page.locator("[data-review]")).toContainText("QTS-07");
  await expect(page.locator("[data-scope=complete]")).toBeDisabled();
  await page.click("[data-review]");
  const summary = name => page.locator(".source-review summary", {hasText:new RegExp("^" + name)});
  await expect(summary("Control statement")).toContainText("Review · Annual");
  await expect(summary("How this was checked")).toContainText("OPA · Wasm");
  await expect(summary("Guidance")).toContainText("Implementation · Maturity");
  await summary("Guidance").click();
  await summary("Maturity criteria").click();
  await expect(page.getByText("SCR-CMM Level 0 Not Performed", {exact:true})).toBeVisible();
  await page.keyboard.press("Escape");
  await page.click("[data-scope=attention]");
  await gov.click();
  await expect(page.locator("#reviewfilter")).toContainText("Not started");
  for (const [decision, expected] of [
    ["Needs evidence", "active"], ["Not satisfied", "attention"],
    ["Satisfied", "complete"], ["Out of scope", "excluded"],
  ]) {
    await page.click("[data-review]");
    await decisionChoice(page, decision).check();
    if (decision === "Satisfied") await page.setInputFiles("#evidencefiles", {
      name:"policy.txt", mimeType:"text/plain", buffer:Buffer.from("Approved policy"),
    });
    await page.fill("#reviewer", "Reviewer");
    await page.fill("#rationale", "Scope documented");
    await page.click("#savereview");
    await expect(gov).toHaveAttribute("data-progress", expected);
    await page.click("#reviewsummary");
    const tiles = page.locator(".review-results .metric");
    await expect(tiles.locator("strong")).toHaveText(["Not satisfied", "Needs evidence", "Satisfied", "Out of scope"].map(d => d === decision ? "1" : "0"));
    await expect(page.locator(".group-list button").filter({hasText:"GOV"}).locator(".pill")).toHaveAttribute("data-progress", expected);
    await tiles.filter({has:page.getByText(decision, {exact:true})}).click();
    await expect(page.locator("[data-review]")).toContainText("GOV-01");
    await page.click("#clearmetric");
    await gov.click();
    const filter = expected === "excluded" ? "complete" : expected;
    const selected = page.locator(`[data-scope=${filter}]`);
    await expect(selected.locator("strong")).toHaveText("1");
    await expect(selected).toHaveAccessibleName(expected === "excluded" ? /including 1 out of scope/ : /\(1\)$/);
  }
  await rerunInventory(page);
  await expect(gov).toHaveAttribute("aria-label", /Out of scope.*1 of 1 manually reviewed/);
});

test("evidence filters live in Review summary and drill into distinct controls", async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await stageInventory(page);
  await choose(page, "#framework", "csf-2");
  await page.click("#setup [type=submit]");
  for (const [filter, id] of [["Controls with evidence gaps","PR.DS-02"],["Fields present","ID.AM-02"]]) {
    await page.click("#reviewsummary");
    await page.click(".inventory-summary > summary");
    const metric = page.locator("[data-metric]", {hasText:filter});
    await expect(metric.locator("b")).toHaveText("1");
    await metric.click();
    await expect(page.locator("[data-review]")).toContainText(id);
    await expect(page.locator("#clearmetric")).toContainText(filter);
    await page.click("#clearmetric");
    await expect(page.locator("#pagerange")).toHaveText("1–25 of 106");
  }
});

test("manual review preserves multiline source text and unlinked steps on mobile", async ({page}) => {
  await page.context().setOffline(true);
  await page.setViewportSize({width:390, height:844});
  await page.goto(url);
  await page.fill("#subject", "Governance");
  await page.click("#setup [type=submit]");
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
    await choose(page, "#framework", { label: "NIST SP 800-53 Rev. 5" });
    await page.fill("#subject", "Inventory review");
    await page.click("#setup [type=submit]");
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
    await decisionChoice(page, "Needs evidence").check();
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
    await page.click("#startfromcatalog");
    await page.click("#setup [type=submit]");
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
    await stageInventory(page);
    await choose(page, "#selectionmode", "groups");
    await page.check(`#scopeoptions input[value="${group}"]`);
    await page.click("#setup [type=submit]");
    await choose(page, "#pack", { label: "NIST CSF 2.0" });
    await page.click("#pack");
    const scf = page.locator("[data-choice]", {hasText:"SCF 2026.4"});
    await expect(scf).not.toContainText(/AST-04|CRY-04|TDA-21/);
    if (group === "gov") {
      await expect(page.locator(".coveragenote").last()).toContainText("No linked evidence in this scope");
      await expect(scf).toContainText("No linked evidence");
      await page.locator("#drawer summary").filter({hasText:"No linked evidence"}).click();
    } else {
      await expect(scf).toContainText("QTS-07");
    }
    await scf.click();
    await expect(page.locator(".overview h2")).toContainText(group.toUpperCase());
    await rerunInventory(page);
    if (group === "gov") {
      await expect(scf).toContainText("No linked evidence");
      await page.keyboard.press("Escape");
    }
    await page.click("#newassessment");
  }
});

test("summary reconciles full scope, filtered rows, owner and exported evidence", async ({page}) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await stageInventory(page);
  await choose(page, "#selectionmode", "custom");
  for (const id of ["cry-04","gov-01"])
    await page.check(`#scopeoptions input[value="${id}"]`);
  await page.click("#setup [type=submit]");
  await page.locator("[data-review]").filter({hasText:"CRY-04"}).click();
  await expect(page.getByRole("radio")).toHaveCount(4);
  await expect(page.locator("#reviewform input:checked")).toHaveCount(0);
  await decisionChoice(page,"Not satisfied").check();
  await decisionChoice(page,"Satisfied").check();
  await expect(decisionChoice(page,"Not satisfied")).not.toBeChecked();
  await expect(page.locator("#reviewnotice")).toContainText("Inventory evidence gap");
  await decisionChoice(page,"Needs evidence").check();
  await expect(page.locator("#reviewnotice")).toContainText("Pending review");
  await decisionChoice(page,"Satisfied").check();
  await page.fill("#reviewer","Compliance");
  await page.fill("#rationale","Follow up on the missing inventory fields");
  await page.click("#savereview");
  const group = page.locator('[data-group="cry"]');
  await expect(group).toHaveAttribute("data-progress","attention");
  await expect(page.locator("[data-review]").filter({hasText:"CRY-04"})).toContainText("Evidence conflict");
  await expect(group).toHaveAttribute("aria-label", /Needs attention/);
  await page.click("[data-scope=attention]");
  await expect(page.locator("[data-review]")).toContainText("CRY-04");
  await page.click("[data-scope=attention]");
  await page.click('[data-group="gov"]');
  await page.fill("#reviewquery","gov-01");
  await page.locator("#reviewsummary").press("Enter");
  const metric = text => page.locator("button[data-metric]",{hasText:text});
  await expect(metric("Unreviewed").locator("b")).toHaveText("1");
  await expect(metric("Without a remediation owner").locator("b")).toHaveText("1");
  await expect(page.locator("[data-metric] [data-metric-note]")).toHaveAttribute("data-metric-note","1 with gaps");
  await metric("Satisfied with an evidence gap").click();
  await expect(page.locator("[data-review]")).toHaveCount(1);
  await expect(page.locator("[data-review]")).toContainText("CRY-04");
  await page.click("[data-review]");
  await expect(decisionChoice(page,"Satisfied")).toBeChecked();
  await page.fill("#remediationowner","  Platform & Ops  ");
  await page.locator("#addevidence").evaluate(el => {
    const dataTransfer = new DataTransfer();
    for (let i=0;i<4;i++) dataTransfer.items.add(new File(["policy-"+i], i+".txt"));
    el.dispatchEvent(new DragEvent("drop", { dataTransfer, cancelable:true }));
  });
  await expect(page.locator("#evidencelist li")).toHaveCount(4);
  await page.click("#savereview");
  await rerunInventory(page);
  await expect(group).toHaveAttribute("data-progress","attention");
  await expect(page.locator("[data-review]")).toContainText("Platform & Ops");
  await expect(page.locator("[data-scope=unassigned]")).toBeHidden();
  await expect(page.locator("[data-scope=remediation]")).toBeHidden();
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
  const subject = "Administration ".repeat(9).trim();
  await page.fill("#subject",subject);
  const reviewName = await page.inputValue("#assessmentname");
  await choose(page, "#selectionmode", "groups");
  await page.check('#scopeoptions input[value="gov"]');
  await page.click("#setup [type=submit]");
  await expect(page.locator("#target")).toHaveAttribute("title",subject + " · " + reviewName);
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:930});
    await page.locator("#reviewsummary").press("Enter");
    await expect(page.locator(".review-results")).toContainText("No inventory supplied.");
    await expect(page.locator("[data-metric]",{hasText:"Unreviewed"}).locator("b")).toHaveText("37");
    await expect(page.locator("[data-metric]",{hasText:"Needs follow-up"})).toBeDisabled();
    expect(await page.locator(".summary-page").evaluate(e=>e.scrollWidth<=e.clientWidth)).toBeTruthy();
    await page.click("#reviewlink");
    await page.click("#theme");
  }
  await page.emulateMedia({media:"print"});
  await expect(page.locator(".review-overview .kicker")).toContainText(subject);
  await expect(page.locator(".review-overview h2")).toHaveText("SCF 2026.4 · GOV");
  expect(await page.locator(".review-overview h2").evaluate(el=>getComputedStyle(el).clipPath)).toBe("none");
});

test("selector drawer searches mapped IDs and returns to the same filtered controls", async ({page}) => {
  await page.goto(url);
  await stageInventory(page);
  await page.click("#setup [type=submit]");
  await page.click("#pack");
  const search = page.getByRole("searchbox", {name:"Search frameworks or control IDs"});
  await expect(search).toBeFocused();
  await expect(page.locator("[data-choice][aria-current]")).toContainText("SCF 2026.4");
  await page.click(".inventory-checks > summary");
  await search.fill("SC-13");
  await expect(page.locator(".inventory-checks")).not.toHaveAttribute("open", "");
  await expect(page.locator("[data-choice]:visible")).toHaveCount(4);
  await page.getByText("NIST SP 800-53 Rev. 5", {exact:true}).click();
  await expect(page.locator(".overview")).toContainText("1,014");
  await page.fill("#reviewquery","sc-13");
  await expect(page.getByRole("button", {name:"Export", exact:true})).toBeVisible();
  await page.click("#reviewsummary");
  await expect(page.getByRole("heading",{name:"Review summary"})).toBeVisible();
  await expect(page.locator("[data-act=export]")).toBeVisible();
  await page.click("#reviewlink");
  await expect(page.locator("#reviewquery")).toHaveValue("sc-13");
});

test("save and resume a scoped review offline, reject damaged files without replacing the open assessment", async ({page}) => {
  const {zipSync,unzipSync}=require("fflate");
  const file = cbomFile("Service");
  await page.context().setOffline(true);
  await page.goto(url);
  await page.setInputFiles("#file",file);
  await expect(page.locator("#staged")).toContainText("Service");
  await choose(page, "#selectionmode", "custom");
  await page.check('#scopeoptions input[value="cry-04"]');
  await page.fill("#subject","Payroll");
  await page.fill("#assessmentname","Annual");
  await page.click("#setup [type=submit]");
  await page.click("[data-review]");
  await page.locator("summary",{hasText:"Assessment steps"}).click();
  await page.locator("[data-step]").first().selectOption("Needs evidence");
  await decisionChoice(page,"Needs evidence").check();
  await page.fill("#reviewer","Reviewer");
  await page.fill("#remediationowner","Owner");
  await page.fill("#duedate","2028-02-29");
  await page.fill("#rationale","Request the policy");
  await page.setInputFiles("#evidencefiles",{name:"memo.txt",mimeType:"text/plain",buffer:Buffer.from("signed memo")});
  await expect(page.locator("#evidencelist li")).toHaveCount(1);
  await page.click("#savereview");
  const download = async () => {
    await openExport(page);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#reviewzip")]);
    expect(dl.suggestedFilename()).toBe("BreachSAFE-assessment.zip");
    await page.keyboard.press("Escape");
    return require("node:fs").readFileSync(await dl.path());
  };
  await expect(page.locator("#nav #reviewlink, #remediationlink, #reviewsummary")).toHaveText(["Controls", /Remediation/, "Results"]);
  await page.fill("#reviewquery","no matches");
  const fromControls = unzipSync(await download());
  await expect(page.locator("#reviewquery")).toHaveValue("no matches");
  await page.click("#remediationlink");
  await page.click("[data-bucket=owner]");
  const fromRemediation = unzipSync(await download());
  await expect(page.locator("[data-bucket=owner]")).toHaveAttribute("aria-pressed","true");
  await page.click("#reviewsummary");
  const buffer = await download();
  const files = unzipSync(buffer), draft=JSON.parse(Buffer.from(files["BreachSAFE-review.json"]));
  expect(fromControls).toEqual(files);
  expect(fromRemediation).toEqual(files);
  expect(Buffer.from(files["inventory.cdx.json"])).toEqual(file.buffer);
  const upload = data => page.setInputFiles("#file",{name:"review.zip",mimeType:"application/zip",buffer:Buffer.from(data)});
  await page.click("#newassessment");
  expect(draft.rows[0].dueDate).toBe("2028-02-29");
  draft.rows[0].dueDate = "2027-02-29";
  await upload(zipSync({...files,"BreachSAFE-review.json":Buffer.from(JSON.stringify(draft))},{level:0}));
  await expect(page.locator("#error")).toContainText("Invalid assessment ZIP");
  for (const key of [draft.rows[0].attachments[0].path, "inventory.cdx.json"]) {
    await upload(zipSync({...files,[key]:Buffer.from("invalid")},{level:0}));
    await expect(page.locator("#error")).toContainText(/does not match/);
  }
  await page.click("#reviewlink");
  await expect(page.locator("[data-review]")).toContainText("Owner");
  await page.reload();
  const [picker] = await Promise.all([page.waitForEvent("filechooser"),page.click("#resumezip")]);
  expect(picker.isMultiple()).toBe(false);
  await picker.setFiles({name:"review.zip",mimeType:"application/zip",buffer});
  await expect(page.locator("#staged")).toContainText("Payroll · Annual");
  await expect(page.locator("#targetstep")).toBeHidden();
  await expect(page.locator("#filekind")).toContainText("SCF");
  await page.getByRole("button",{name:"Resume assessment",exact:true}).click();
  await page.click("nav [data-page=library]");
  await page.locator("[data-catalog]", {hasText:"SCF 2026.4"}).click();
  await page.fill("#libquery", "GOV-01");
  const outside = page.locator(".librow").filter({has:page.getByText("GOV-01",{exact:true})});
  await expect(outside).toContainText("Outside assessment scope");
  await outside.click();
  await expect(page.locator("#reviewcurrent, #reviewform")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.fill("#libquery", "CRY-04");
  await page.locator(".librow[data-control]").click();
  await page.click("#reviewcurrent");
  await expect(page.locator("#dialogtitle")).toContainText("CRY-04");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-review]")).toHaveCount(1);
  await expect(page.locator(".overview")).toContainText("1 of 1 manually reviewed");
  await expect(page.locator("#target")).toContainText("Payroll · Annual");
  await page.click("[data-review]");
  await expect(page.locator("#reviewer")).toHaveValue("Reviewer");
  await expect(page.locator("#remediationowner")).toHaveValue("Owner");
  await expect(page.locator("#duedate")).toHaveValue("2028-02-29");
  await expect(page.locator("#rationale")).toHaveValue("Request the policy");
  await expect(page.locator("#evidencelist li")).toContainText("memo.txt");
  await expect(page.locator("[data-step]").first()).toHaveValue("Needs evidence");
  await decisionChoice(page,"Not satisfied").check();
  await page.click("#savereview");
  await expect(page.locator("[data-review]")).toContainText("Not satisfied");
});

test("manual assessment resumes without inventory or attachments", async ({page}) => {
  await page.goto(url);
  await expect(page.locator("#staged")).toBeHidden();
  await page.fill("#subject","Governance");
  await page.click("#setup [type=submit]");
  await page.click("nav [data-page=remediation]");
  await expect(page.locator('[data-bucket=""] strong')).toHaveText("0");
  await openExport(page);
  const [dl] = await Promise.all([page.waitForEvent("download"),page.click("#reviewzip")]);
  await page.reload();
  await page.setInputFiles("#file", {name:"review.zip",mimeType:"application/zip",buffer:require("node:fs").readFileSync(await dl.path())});
  await expect(page.locator("#staged")).toContainText("Governance");
  await page.click("#setup [type=submit]");
  await expect(page.locator(".review-overview")).toContainText("Manual review only");
  await expect(page.locator("#reassess")).toBeHidden();
});

test("dashboard keeps the scoped assessment, follow-up list and owner counts in sync", async ({page}) => {
  await page.goto(url);
  const dashboard = page.locator("nav [data-page=dashboard]");
  await dashboard.click();
  await expect(page.locator("#dashboard")).toContainText("No assessments in this tab");
  const cards = page.locator("[data-overview] strong");
  await expect(cards).toHaveText(["46","0","0"]);
  await page.click("[data-overview=frameworks]");
  await page.fill("#drawer input[type=search]","SCF 2026.4");
  await page.locator("#drawer [data-choice]:visible").first().click();
  await page.fill("#subject", "Payroll");
  const reviewName = await page.inputValue("#assessmentname");
  await choose(page, "#selectionmode", "custom");
  await page.check('#scopeoptions input[value="gov-01"]');
  await page.click("#setup [type=submit]");
  await page.click("[data-review]");
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer", "Security");
  await page.fill("#rationale", "Request approval record");
  await page.fill("#duedate","2000-01-01");
  await page.click("#savereview");
  await choose(page, "#pack", "csf-2");
  await dashboard.click();
  await expect(cards).toHaveText(["46","1","1"]);
  await expect(page.locator(".dash-name")).toHaveCount(1);
  await expect(page.locator(".dash-name")).toContainText("SCF 2026.4");
  await page.click("#newassessment");
  await page.fill("#subject", "Benefits");
  await page.click("#setup [type=submit]");
  await dashboard.click();
  const payroll = page.locator(".dash-row").filter({hasText:"Payroll"});
  await expect(page.locator(".dash-name")).toHaveCount(2);
  await expect(payroll).toContainText("1 / 1");
  await expect(page.locator(".dash-row").filter({hasText:"Benefits"})).toContainText("0 / 1,606");
  await expect(payroll.locator("[data-backlog]")).toContainText("1 unassigned");
  await expect(payroll.locator("[data-backlog]")).toContainText("1 overdue");
  await expect(cards).toHaveText(["46","2","1"]);
  await page.click("[data-overview=pending]");
  await page.locator("#drawer [data-choice]").filter({hasText:"Payroll"}).click();
  await expect(page.locator("#dialogtitle")).toHaveText("GOV-01");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-bucket] strong")).toHaveText(["1", "1", "1", "0"]);
  await page.selectOption("#reason", "Needs evidence");
  await expect(page.locator("[data-review]")).toContainText("GOV-01");
  await page.click("[data-bucket=overdue]");
  await expect(page.locator("#reason")).toHaveValue("Needs evidence");
  await page.selectOption("#reason", "Not satisfied");
  await expect(page.locator("[data-bucket=overdue]")).toHaveAttribute("aria-pressed","true");
  await expect(page.locator("[data-review]")).toHaveCount(0);
  await page.selectOption("#reason", "Needs evidence");
  await expect(page.locator("[data-review]")).toContainText("Overdue");
  await page.click("[data-review]");
  await page.fill("#duedate",await page.evaluate(() => {
    const now = new Date();
    return new Date(+now - now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  }));
  await page.fill("#remediationowner","IT Operations");
  await page.click("#savereview");
  await expect(page.locator(".remediation-list")).toContainText("No overdue items");
  await dashboard.click();
  await expect(payroll.locator("[data-backlog]")).toHaveText("1 open");
  await page.click("[data-overview=assessments]");
  await page.locator("#drawer [data-choice]").filter({hasText:"Payroll"}).click();
  await expect(page.locator("#reviewsummary")).toHaveAttribute("aria-current","page");
  await expect(page.locator(".metric[data-tone=pass]")).toBeDisabled();
  await page.click("#remediationlink");
  await expect(page.locator(".remediation-list")).toContainText("IT Operations");
  await page.click("[data-bucket=owner]");
  await expect(page.locator(".remediation-list")).toContainText("All open items have an owner");
  await page.click(`[data-bucket=""]`);
  await page.click(".remediation-list button");
  await expect(page.locator("#remediationowner")).toHaveValue("IT Operations");
  await decisionChoice(page, "Satisfied").check();
  await page.click("#savereview");
  await expect(page.locator(".remediation-list")).toContainText("No open items");
  await expect(page.locator("#remediationlink .openitems")).toBeEmpty();
  await dashboard.click();
  await expect(page.locator("[data-overview=pending]")).toBeDisabled();
  await page.click("#reviewlink");
  await expect(page.locator("[data-review]")).toHaveCount(1);
  await expect(page.locator("#target")).toHaveAttribute("title","Payroll · " + reviewName);
  await page.setViewportSize({width:390,height:844});
  await page.click("#navmore");
  await expect(page.locator("#drawer h3 + [data-page=compare]")).toBeVisible();
  await expect(page.locator("#drawer h3 + [data-page=library]")).toHaveText("Catalogs");
  await page.click("#drawer [data-page=learn]");
  await expect(page.locator("#screen .summary-head h2")).toHaveText("Learn OSCAL");
  await dashboard.click();
  await expect(page.locator(".dash-name")).toHaveCount(2);
});

test("saved assessment requires the exact local catalog, including its control text", async ({page}) => {
  const catalog = {
    uuid: randomUUID(),
    metadata: {title:"Local review", version:"1", "oscal-version":"1.2.3"},
    controls: [{id:"org-1",title:"Approval",parts:[{name:"statement",prose:"Annual review"}]}],
  };
  const source = () => ({name:"local.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({catalog}))});
  await page.goto(url + "#library");
  await page.click("#addpack");
  await page.setInputFiles("#catalogfiles", source());
  await expect(page.locator("#catalogstatus")).toContainText("controls loaded");
  await page.keyboard.press("Escape");
  await page.click("#newassessment");
  await choose(page, "#framework", "catalog-" + catalog.uuid + "@1");
  await page.click("#setup [type=submit]");
  await openExport(page);
  const [download] = await Promise.all([page.waitForEvent("download"),page.click("#reviewzip")]);
  const buffer = require("node:fs").readFileSync(await download.path());
  const draft = JSON.parse(require("fflate").strFromU8(require("fflate").unzipSync(buffer)["BreachSAFE-review.json"]));
  expect(draft.catalogSha256).toBe(require("node:crypto").createHash("sha256").update(source().buffer).digest("hex"));
  catalog.controls[0].parts[0].prose = "Monthly review";
  await page.goto(url + "#report");
  await page.reload();
  await page.setInputFiles("#file", source());
  await page.getByRole("button", {name:"Open in Catalogs"}).click();
  await page.click("#newassessment");
  await page.locator("#resumezip").drop({files:{name:"saved.zip",mimeType:"application/zip",buffer}});
  await expect(page.locator("#error")).toContainText("original framework");
});

test("Dashboard archives only after confirmation and restores the same review in this tab", async ({page}) => {
  await page.goto(url);
  const dashboard = page.locator("nav [data-page=dashboard]");
  const reviewName = await page.inputValue("#assessmentname");
  for (const name of ["First", "Second"]) {
    if (name === "Second") await page.click("#newassessment");
    await page.fill("#subject", name);
    await page.click("#setup [type=submit]");
  }
  await page.locator("[data-review]").first().click();
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer","Audit");
  await page.fill("#rationale","Waiting for the owner");
  await page.click("#savereview");
  await dashboard.click();
  const button = name => page.getByRole("button", {name:"Archive " + name + " · " + reviewName, exact:true});
  await button("Second").click();
  await expect(page.locator("#dcontent")).toContainText("Second");
  await page.getByRole("button", {name:"Cancel"}).click();
  await expect(page.locator(".dash-name")).toHaveCount(2);
  await page.setViewportSize({width:390,height:844});
  await button("Second").click();
  await page.click("#confirmarchive");
  await expect(page.locator(".dash-name strong")).toHaveText("First · " + reviewName);
  await page.click("#reviewlink");
  await page.click("#target");
  await expect(page.locator("[data-choice]").filter({hasText:"Second"})).toHaveCount(0);
  await page.keyboard.press("Escape");
  await dashboard.click();
  await button("First").click();
  await page.click("#confirmarchive");
  await expect(page.locator("#reviewlink")).toHaveAttribute("inert", "");
  await page.locator("[data-restore]").filter({hasText:"Second"}).click();
  await expect(page.locator(".dash-name strong")).toHaveText("Second · " + reviewName);
  await page.click(".dash-name");
  await expect(page.locator(".summary-total")).toContainText("1 of 1,606");
});

test("reports sharing a UUID keep decisions and attachments with their own bytes", async ({ page }) => {
  const { createHash } = require("node:crypto");
  const { unzipSync, strFromU8 } = require("fflate");
  const original = assessment("Payments", "satisfied");
  const doc = JSON.parse(original.buffer);
  const uuid = doc["assessment-results"].uuid;
  doc["assessment-results"].results[0].findings[0].target.status.state = "not-satisfied";
  const revised = { ...original, buffer: Buffer.from(JSON.stringify(doc)) };
  const digest = file => createHash("sha256").update(file.buffer).digest("hex");
  async function compare(left, right) {
    await openFiles(page, [left, right]);
    await expect(page.locator("#drawer")).toBeHidden();
    await choose(page, "#pack", "csf-2");
    await page.fill("#reviewquery", "GV.OC-01");
  }
  await page.goto(url);
  await page.setInputFiles("#file", [original, original]);
  await expect(page.locator("#error")).toContainText("identical");
  await compare(original, revised);
  await page.click(".choiceCell[data-for=upload]");
  await decisionChoice(page, "Needs evidence").check();
  await page.fill("#reviewer", "Reviewer");
  await page.fill("#rationale", "Request approved minutes");
  await page.setInputFiles("#evidencefiles", { name: "memo.txt", mimeType: "text/plain", buffer: Buffer.from("Minutes") });
  await expect(page.locator("#evidencelist li")).toHaveCount(1);
  await page.click("#savereview");
  await expect(page.locator(".choiceCell[data-for=previous]")).toHaveText("Unassessed");

  await compare(revised, original);
  await expect(page.locator(".choiceCell[data-for=upload]")).toHaveText("Unassessed");
  await page.click(".choiceCell[data-for=previous]");
  await expect(page.locator("#reviewer")).toHaveValue("Reviewer");
  await expect(page.locator("#dcontent")).toContainText("Assessment UUID " + uuid);
  await expect(page.locator("#dcontent")).toContainText("Report SHA-256 " + digest(original));
  await expect(page.locator("#evidencelist")).toContainText("memo.txt");
  await page.keyboard.press("Escape");
  await openExport(page);
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#reviewzip")]);
  const files = unzipSync(require("node:fs").readFileSync(await download.path()));
  const { rows } = JSON.parse(strFromU8(files["BreachSAFE-review.json"]));
  const reviewed = rows.filter(row => row.decision || row.attachments);
  expect(reviewed).toHaveLength(1);
  expect(reviewed[0]).toMatchObject({ source: digest(original), assessmentUuid: uuid, reviewer: "Reviewer" });
  expect(strFromU8(files[reviewed[0].attachments[0].path])).toBe("Minutes");
  expect(new Set(rows.map(r => r.source))).toEqual(new Set([digest(original), digest(revised)]));
});

test("Catalog browsing and the framework picker retain the subject when only its peer has evidence", async ({ page }) => {
  await page.goto(url);
  await openFiles(page, ["example.sbom.json", "example.cdx.json"].map(name => resolve(__dirname, "../docs/tutorials", name)));
  await page.click("#reviewlink");
  const framework = { label: "NIST SP 800-172 Rev. 3" };
  await choose(page, "#pack", framework);
  for (const browse of [false, true]) {
    if (browse) {
      await page.click("nav [data-page=library]");
      await page.locator("[data-catalog]", {hasText:"SCF 2026.4"}).click();
      await page.click("#reviewlink");
    }
    await expect(page.locator("#target")).toContainText("Example checkout");
    await expect(page.locator("#pack")).toContainText(framework.label);
    await expect(page.locator("#reviewrows .checkstate")).toHaveCount(0);
  }
  await choose(page, "#target", "previous");
  await expect(page.locator("#target")).toContainText("Example service");
  await expect(page.locator("#reviewrows .checkstate")).toHaveCount(1);
});

test("download the complete financial OSCAL sources offline", async ({ page }) => {
  const { readFileSync } = require("node:fs");
  const { unzipSync } = require("fflate");
  await page.context().setOffline(true);
  await page.goto(url + "#library");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "NCUA + FFIEC (.zip)" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("VISO-financial-OSCAL.zip");
  const files = unzipSync(readFileSync(await download.path()));
  const names = Object.keys(files);
  expect(names.filter(name => name.includes("/JSON/oscal-"))).toHaveLength(17);
  expect(names.filter(name => name.endsWith("-review.csv"))).toHaveLength(2);
  for (const name of ["ncua", "ffiec"]) {
    const lock = require("../src/catalogs/" + name + ".json");
    for (const [path, expected] of Object.entries(lock.files)) {
      const bytes = files[name + "/" + path];
      expect(require("node:crypto").createHash("sha256").update(bytes).digest("hex")).toBe(expected);
    }
  }
});

test("financial catalogs are available offline without automatic evidence credit", async ({page}) => {
  await page.context().setOffline(true);
  await page.goto(url);
  await expect(page.locator("#framework span")).toHaveText("SCF 2026.4");
  for (const [label, count] of [
    ["NCUA · 12 CFR Part 748", 61],
    ["NCUA Part 748 · Cybersecurity selection", 42],
    ["FFIEC · Information Security", 79],
  ]) {
    await choose(page, "#framework", { label });
    await expect(page.locator("#scopeinfo")).toHaveText(count + " selected · 0 with inventory checks available");
    await page.click("#setup [type=submit]");
    await expect(page.locator("#pack")).toContainText(label);
    await page.click("[data-review]");
    await expect(page.locator("#drawer .source-question").filter({hasText:"Control question"})).toBeVisible();
    await expect(page.locator("#drawer [data-step]").first()).toBeAttached();
    await page.keyboard.press("Escape");
    await page.click("#newassessment");
  }
});

test("save separate frameworks of one assessment and reopen each scope offline", async ({ page }) => {
  const { unzipSync } = require("fflate");
  const { createHash } = require("node:crypto");
  const file = cbomFile("Payroll");
  const cases = [
    ["SCF 2026.4", "gov-01", "Needs evidence", "Policy", 1],
    ["NIST CSF 2.0", "GV.OC-01", "Not satisfied", "Operations", 106],
  ];
  await page.context().setOffline(true);
  await page.goto(url);
  await page.setInputFiles("#file", file);
  await expect(page.locator("#staged")).toContainText("Payroll");
  await choose(page, "#selectionmode", "custom");
  await page.check('#scopeoptions input[value="gov-01"]');
  await page.click("#setup [type=submit]");
  for (const [label, id, decision, owner] of cases) {
    if (id !== "gov-01") await choose(page, "#pack", { label });
    await page.fill("#reviewquery", id);
    await page.click("[data-review]");
    await decisionChoice(page, decision).check();
    await page.fill("#reviewer", "Security");
    await page.fill("#remediationowner", owner);
    await page.fill("#rationale", id);
    await page.setInputFiles("#evidencefiles", { name: "memo.txt", mimeType: "text/plain", buffer: Buffer.from(id) });
    await expect(page.locator("#evidencelist li")).toHaveCount(1);
    await page.click("#savereview");
  }
  await page.click("nav [data-page=dashboard]");
  await expect(page.locator("[data-overview] strong")).toHaveText(["46", "1", "2"]);
  await expect(page.locator(".dash-name")).toHaveCount(2);
  await page.locator(".dash-name").filter({hasText:"NIST CSF"}).click();
  await page.click("#reviewlink");
  await page.fill("#reviewquery", "GV.OC-01");
  await openExport(page);
  await expect(page.locator("#drawer")).toContainText("One framework per ZIP");
  const fresh = await page.context().newPage();
  for (const [label, id, decision, owner, count] of cases) {
    const button = page.locator("[data-reviewzip]", { hasText: label });
    const [dl] = await Promise.all([page.waitForEvent("download"), button.click()]);
    const name = dl.suggestedFilename(), buffer = require("node:fs").readFileSync(await dl.path());
    expect(name).toContain(label.replaceAll(" ", "-"));
    const files = unzipSync(buffer);
    const { rows } = JSON.parse(Buffer.from(files["BreachSAFE-review.json"]));
    expect(rows).toHaveLength(count);
    expect(rows.filter(r => r.decision)).toMatchObject([{ control: id, decision, remediationOwner: owner,
      attachments: [{sha256: createHash("sha256").update(id).digest("hex")}] }]);
    await fresh.goto(url);
    await fresh.setInputFiles("#file", {name, mimeType: "application/zip", buffer});
    await fresh.getByRole("button", { name: "Resume assessment" }).click();
    await expect(fresh.locator("#pack")).toContainText(label);
    await fresh.fill("#reviewquery", id);
    await fresh.click("[data-review]");
    await expect(decisionChoice(fresh, decision)).toBeChecked();
    await expect(fresh.locator("#remediationowner")).toHaveValue(owner);
    await expect(fresh.locator("#evidencelist")).toContainText("memo.txt");
  }
  await expect(page.locator("#pack")).toContainText("NIST CSF 2.0");
  await expect(page.locator("#reviewquery")).toHaveValue("GV.OC-01");
  await page.keyboard.press("Escape");
  await page.click("#newassessment");
  await page.setInputFiles("#file", file);
  await expect(page.locator("#staged")).toContainText("Payroll");
  await page.click("#setup [type=submit]");
  await openExport(page);
  await expect(page.locator("[data-reviewzip]")).toHaveCount(1);
});

test("owner and deadline edits preserve the determination across ZIP resume", async ({ page }) => {
  const { unzipSync, strFromU8 } = require("fflate");
  async function snapshot() {
    await openExport(page);
    const [file] = await Promise.all([page.waitForEvent("download"), page.click("#reviewzip")]);
    await page.keyboard.press("Escape");
    const buffer = require("node:fs").readFileSync(await file.path());
    const { rows } = JSON.parse(strFromU8(unzipSync(buffer)["BreachSAFE-review.json"]));
    return { row: rows[0], buffer };
  }
  const original = { reviewer: "Alex", decision: "Needs evidence", time: "2026-07-01T09:00:00.000Z" };
  await page.clock.setFixedTime(new Date(original.time));
  await page.goto(url);
  await choose(page, "#selectionmode", "custom");
  await page.check('#scopeoptions input[value="gov-01"]');
  await page.click("#setup [type=submit]");
  await page.click("[data-review]");
  await decisionChoice(page, original.decision).check();
  await page.fill("#reviewer", original.reviewer);
  await page.fill("#rationale", "Request the signed policy");
  await page.fill("#remediationowner", "Legal");
  await page.fill("#duedate", "2026-08-01");
  await page.click("#savereview");
  await page.clock.setFixedTime(new Date("2026-07-02"));
  await page.click("#remediationlink");
  await page.click("[data-review]");
  await page.fill("#remediationowner", "Operations");
  await page.click("#savereview");
  const { row, buffer } = await snapshot();
  expect(row).toMatchObject({ ...original, remediationOwner: "Operations", dueDate: "2026-08-01" });

  await page.reload();
  await page.setInputFiles("#savedfile", { name: "saved.zip", mimeType: "application/zip", buffer });
  await page.getByRole("button", { name: "Resume assessment" }).click();
  await page.click("[data-review]");
  await page.fill("#duedate", "2026-08-15");
  await page.click("#savereview");
  expect((await snapshot()).row).toMatchObject({ ...original, remediationOwner: "Operations", dueDate: "2026-08-15" });

  const revised = { reviewer: "Jordan", decision: "Satisfied", time: "2026-07-03T12:00:00.000Z" };
  await page.clock.setFixedTime(new Date(revised.time));
  await page.click("[data-review]");
  await decisionChoice(page, revised.decision).check();
  await page.fill("#reviewer", revised.reviewer);
  await page.fill("#rationale", "Verified the signed policy");
  await page.click("#savereview");
  expect((await snapshot()).row).toMatchObject(revised);
});

test("setup accepts supporting files, links evidence twice and saves one verified copy", async ({ page, browserName }) => {
  const { zipSync, unzipSync, strFromU8 } = require("fflate");
  const { createHash } = require("node:crypto");
  await page.goto(url);
  await choose(page, "#selectionmode", "custom");
  for (const id of ["gov-01", "cry-04"]) await page.check(`#scopeoptions input[value="${id}"]`);
  // Playwright provides PDF printing in Chromium. Use real screenshots on the other engines.
  const proof = browserName === "chromium"
    ? { name: "report.pdf", mimeType: "application/pdf", buffer: await page.pdf() }
    : { name: "screen.png", mimeType: "image/png", buffer: await page.locator("#setup").screenshot() };
  const archive = { name: "records.zip", mimeType: "application/zip",
    buffer: Buffer.from(zipSync({ "minutes.txt": Buffer.from("Policy approved.") })) };
  const [picker] = await Promise.all([page.waitForEvent("filechooser"),page.click("#drop")]);
  await picker.setFiles([proof, archive]);
  await expect(page.locator("#setupfiles li")).toHaveCount(2);
  await expect(page.locator("#staged")).toBeHidden();
  await page.click("#setup [type=submit]");
  await expect(page.locator(".overview")).toContainText("Manual review only");
  const control = id => page.locator("[data-review]").filter({hasText:id});
  const link = page.getByRole("checkbox",{name:proof.name});
  for (const id of ["GOV-01","CRY-04"]) {
    await control(id).click();
    await expect(link).not.toBeChecked();
    await link.check();
    await expect(page.locator("[name=decision]:checked")).toHaveCount(0);
    await decisionChoice(page,"Needs evidence").check();
    await page.fill("#reviewer", "Assessor");
    await page.fill("#rationale", "Request a dated record.");
    await page.click("#savereview");
    await expect(control(id)).toContainText("1 file");
  }
  await page.click("#reviewsummary");
  await expect(page.locator(".summary-head")).toContainText("2 attached files");
  await openExport(page);
  await expect(page.locator("#dcontent")).toContainText("includes all setup files");
  await expect(page.locator("[data-scoped]")).toHaveCount(0);
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#reviewzip")]);
  const buffer = require("node:fs").readFileSync(await download.path());
  const files = unzipSync(buffer);
  const draft = JSON.parse(strFromU8(files["BreachSAFE-review.json"]));
  const [record, zip] = draft.assessment.attachments;
  expect(Object.keys(files)).toHaveLength(3);
  expect(Buffer.from(files[record.path])).toEqual(proof.buffer);
  expect(record.sha256).toEqual(createHash("sha256").update(proof.buffer).digest("hex"));
  expect(Buffer.from(files[zip.path])).toEqual(archive.buffer);
  expect(draft.rows.map(row => row.attachments)).toEqual([[record],[record]]);
  await page.reload();
  const restore = bytes => page.setInputFiles("#savedfile",{name:"review.zip",mimeType:"application/zip",buffer:Buffer.from(bytes)});
  draft.rows[0].attachments[0].name = "other.png";
  await restore(zipSync({...files, "BreachSAFE-review.json":Buffer.from(JSON.stringify(draft))},{level:0}));
  await expect(page.locator("#error")).toContainText("Invalid assessment ZIP");
  await restore(zipSync({...files,[zip.path]:Buffer.from("changed")},{level:0}));
  await expect(page.locator("#error")).toContainText("does not match");
  await expect(page.locator("#setup [type=submit]")).toBeEnabled();
  await restore(buffer);
  await page.getByRole("button",{name:"Resume assessment"}).click();
  await control("GOV-01").click();
  await expect(link).toBeChecked();
  await expect(page.getByRole("checkbox",{name:archive.name})).not.toBeChecked();
  await link.uncheck();
  await page.click("#savereview");
  await expect(control("GOV-01")).not.toContainText("1 file");
  await control("CRY-04").click();
  await expect(link).toBeChecked();
});

test("ordinary ZIPs are supporting evidence, failed resume preserves setup and inventory gaps count", async ({ page }) => {
  const { zipSync } = require("fflate");
  await page.goto(url);
  const zip = {name:"records.zip",mimeType:"application/zip",buffer:Buffer.from(zipSync({"notes.txt":Buffer.from("minutes")}))};
  await choose(page, "#framework", "");
  await expect(page.locator("#drop")).not.toContainText("screenshots");
  await choose(page, "#framework", { label: "SCF 2026.4" });
  await expect(page.locator("#drop")).toContainText("screenshots");
  await page.setInputFiles("#savedfile",zip);
  await expect(page.locator("#error")).toContainText("choose a framework and use Add evidence");
  await expect(page.locator("#staged")).toBeHidden();
  await expect(page.locator("#setup [type=submit]")).toBeEnabled();
  await page.locator("#drop").drop({ files: [cbomFile("Test"), zip] });
  await expect(page.locator("#setupfiles")).toContainText("records.zip");
  await expect(page.locator("#staged")).toContainText("Test");
  await page.setInputFiles("#file",{name:"note.txt",mimeType:"text/plain",buffer:Buffer.from("test")});
  await expect(page.locator("#setupfiles li")).toHaveCount(2);
  await page.getByRole("button",{name:"Remove note.txt"}).click();
  await expect(page.locator("#setupfiles li")).toHaveCount(1);
  await page.setInputFiles("#file",require.resolve("../docs/tutorials/example-gap.cdx.json"));
  await expect(page.locator("#staged")).toContainText("example-gap");
  await page.click("#setup [type=submit]");
  await expect(page.locator('[data-group="cry"]')).toHaveAttribute("title",/Needs attention · 1 with evidence/);
  await page.locator("[data-review]").filter({hasText:"CRY-04"}).click();
  await expect(page.getByRole("checkbox",{name:/records.zip/})).not.toBeChecked();
});

test("the tab budget covers setup and control evidence without losing a valid selection", async ({page}) => {
  await page.goto(url);
  const drop = (selector, bytes) => page.locator(selector).evaluate((target, size) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([new Uint8Array(size)], "scan.png", {type:"image/png"}));
    target.dispatchEvent(new DragEvent("drop", {dataTransfer, cancelable:true}));
  },bytes);
  await drop("#drop", 4096);
  await expect(page.locator("#setupfiles li")).toHaveCount(1);
  await drop("#drop", 20 * 1024 * 1024);
  await expect(page.locator("#error")).toContainText("20 MiB");
  await expect(page.locator("#setupfiles li")).toHaveCount(1);
  await page.click("nav [data-page=library]");
  await page.click("#newassessment");
  await expect(page.locator("#setupfiles li")).toContainText("scan.png");
  await page.click("#setup [type=submit]");
  await page.locator("[data-review]").first().click();
  await drop("#addevidence", 20 * 1024 * 1024);
  await expect(page.locator("#reviewerror")).toContainText("20 MiB");
  await expect(page.locator("#evidencelist li")).toHaveCount(0);
  await expect(page.getByRole("checkbox",{name:/scan.png/})).not.toBeChecked();
});
