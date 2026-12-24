// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
const choose = require("./choose");
const { test, expect } = require("@playwright/test");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

test.beforeEach(async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(resolve(__dirname, "../dist/index.html")).href);
  await page.setInputFiles("#file", require.resolve("../docs/tutorials/example-gap.cdx.json"));
  await expect(page.locator("#staged")).toContainText("example-gap.cdx.json");
  await page.fill("#subject", "Payments");
  await page.click("#setup [type=submit]");
  await page.click("#reviewsummary");
  await expect(page.locator("#summarytitle")).toBeVisible();
});

test("Cancel Compare preserves a New assessment draft and discards the first comparison file", async ({ page }) => {
  await page.click("#newassessment");
  await page.fill("#subject", "Portal");
  await page.fill("#assessmentname", "Quarterly review");
  await choose(page, "#framework", "csf-2");
  await choose(page, "#selectionmode", "groups");
  const group = page.locator('#scopeoptions input[value="GV"]');
  await group.check();
  for (const stageFile of [true, false]) {
    await page.click('#nav [data-page="compare"]');
    const first = page.locator("#cbomdrop");
    await expect(first).toContainText("Choose or drop a file");
    if (stageFile) {
      await page.setInputFiles("#cbomfile", resolve(__dirname, "../docs/tutorials/example.sbom.json"));
      await expect(first).toContainText("example.sbom.json");
      await page.keyboard.press("Escape");
    } else await page.click("#drawer [data-act=close]");
    await expect(page.locator("#drawer")).toBeHidden();
    await expect(page.locator("#subject")).toHaveValue("Portal");
    await expect(page.locator("#assessmentname")).toHaveValue("Quarterly review");
    await expect(page.locator("#framework")).toHaveAttribute("value", "csf-2");
    await expect(page.locator("#selectionmode")).toHaveAttribute("value", "groups");
    await expect(group).toBeChecked();
    await expect(page.locator("#staged")).toBeHidden();
  }
});

test("Cancel Compare from More keeps the active Summary on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const summary = page.url();
  await page.click("#navmore");
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.locator("#cbomdrop2")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#drawer")).toBeHidden();
  await expect(page).toHaveURL(summary);
  await expect(page.locator("#reviewsummary")).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#summarytitle")).toBeVisible();
  await expect(page.locator("#target")).toContainText("Payments");
});

test("returning from Frameworks retains setup, selected group and local inventory", async ({ page }) => {
  await page.click("#newassessment");
  await page.fill("#subject", "Vendor");
  await page.fill("#assessmentname", "Quarterly");
  await choose(page, "#framework", "csf-2");
  await choose(page, "#selectionmode", "groups");
  const group = page.locator('#scopeoptions input[value="GV"]');
  await group.check();
  await page.setInputFiles("#file", resolve(__dirname, "../docs/tutorials/example.sbom.json"));
  await expect(page.locator("#staged")).toContainText("example.sbom.json");
  await page.click('#nav [data-page="library"]');
  await page.click("#newassessment");
  await expect(page.locator("#subject")).toHaveValue("Vendor");
  await expect(page.locator("#assessmentname")).toHaveValue("Quarterly");
  await expect(page.locator("#framework")).toHaveAttribute("value", "csf-2");
  await expect(group).toBeChecked();
  await expect(page.locator("#staged")).toContainText("example.sbom.json");
  await page.click("#setup [type=submit]");
  await expect(page.locator("#target")).toContainText("Vendor");
  await page.click("#newassessment");
  await expect(page.locator("#assessmentname")).toHaveValue(/^Review \d{4}-\d{2}-\d{2}$/);
  await expect(page.locator("#staged")).not.toContainText("example.sbom.json");
});

test("browser history restores the subject and queue after switching assessments", async ({ page }) => {
  await page.click("#newassessment");
  await page.fill("#subject", "Vendor");
  await page.click("#setup [type=submit]");
  await page.locator("#reviewrows [data-review]").first().click();
  await page.getByRole("radio", {name:"Needs evidence",exact:true}).check();
  await page.fill("#reviewer", "Audit");
  await page.fill("#rationale", "Request evidence");
  await page.click("#savereview");
  await page.click("#remediationlink");
  await page.click("[data-bucket=owner]");
  await page.click("#reviewlink");
  await page.click("#target");
  await page.locator("#drawer [data-choice]", { hasText: "Payments" }).click();
  await expect(page.locator("#target")).toContainText("Payments");
  await page.goBack();
  await expect(page.locator("#target")).toContainText("Vendor");
  await expect(page.locator('[data-bucket=owner]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".remediation-list [data-review]:visible")).toHaveCount(1);
  await page.goForward();
  await expect(page.locator("#target")).toContainText("Payments");
  await expect(page.locator("#reviewrows")).toBeVisible();
});

test("Back from Dashboard restores the previous assessment page", async ({ page }) => {
  await page.click('#nav [data-page="dashboard"]');
  await page.goBack();
  await expect(page.locator("#summarytitle")).toBeVisible();
  await expect(page.locator("#reviewsummary")).toHaveAttribute("aria-current", "page");
  await page.goForward();
  await expect(page.locator("#dashboard")).toBeVisible();
});

test("Back to an archived assessment stops on Dashboard with an explanation", async ({ page }) => {
  await page.click("#reviewlink");
  await page.click('#nav [data-page="dashboard"]');
  await page.click("[data-archive]");
  await page.click("#confirmarchive");
  await page.goBack();
  await expect(page.locator("#dashboard")).toContainText("That assessment is unavailable");
  await expect(page.locator("#summaryview")).toHaveCount(0);
  await expect(page.locator("[data-restore]")).toHaveCount(1);
});

test("paging survives a Summary round trip and resets after search", async ({ page }) => {
  await page.click("#reviewlink");
  await page.click("#nextpage");
  const range = page.locator("#pagerange");
  await expect(range).toHaveText("26–50 of 1,606");
  const list = page.locator("#reviewrows");
  const first = await list.locator("small.mono").first().textContent();
  const height = await list.evaluate(el => el.clientHeight);
  await list.evaluate(el => { el.scrollTop = 300; });
  await page.click("#reviewsummary");
  await page.click("#reviewlink");
  await expect(range).toHaveText("26–50 of 1,606");
  await expect(list.locator("small.mono").first()).toHaveText(first);
  await expect(list).toHaveJSProperty("scrollTop", 300);
  await page.click('[data-group="cry"]');
  await expect(range).toHaveText("1–25 of 27");
  await page.click("#nextpage");
  await expect(range).toHaveText("26–27 of 27");
  await expect(list).toHaveJSProperty("clientHeight", height);
  await expect(list).toHaveJSProperty("scrollTop", 0);
  await page.click('[data-group="cry"]');
  await page.fill("#reviewquery", "GOV-01");
  await expect(page.locator("#pagebuttons")).toBeHidden();
  await page.fill("#reviewquery", "");
  await expect(range).toHaveText("1–25 of 1,606");
  await expect(page.locator("#prevpage")).toBeDisabled();
});

test("manual rationale closes a review without inventing an inventory result", async ({ page }) => {
  await page.click("#newassessment");
  await choose(page, "#selectionmode", "custom");
  await page.check('#scopeoptions input[value="gov-01"]');
  await page.click("#setup [type=submit]");
  await page.click("[data-review]");
  await page.getByRole("radio", { name: "Satisfied", exact: true }).check();
  await page.fill("#reviewer", "Risk");
  await page.fill("#rationale", "Reviewed signed policy at board meeting.");
  await page.click("#savereview");
  await expect(page.locator("[data-group=gov]")).toHaveAttribute("data-progress", "complete");
  await expect(page.locator(".checkstate")).toHaveCount(0);
  await page.click("#reviewsummary");
  await expect(page.locator(".group-list .pill")).toHaveText("Complete");
  await page.click("#remediationlink");
  await expect(page.locator(".remediation-list")).toContainText("No open items");
});

test("Catalogs separates reference material from the assessment and preserves the list", async ({ page }) => {
  await page.click('nav [data-page=library]');
  await expect(page.locator(".catalog-heading h2")).toHaveText("Catalogs");
  await expect(page.locator(".tools button:visible")).toHaveCount(1);
  await expect(page.locator("#startfromcatalog, #catalogsource, [data-lib=controls]")).toHaveCount(0);
  await page.selectOption("#libgroup", "NIST");
  await page.fill("#libquery", "800-53");
  await page.locator("[data-catalog]").filter({ has: page.getByText("NIST SP 800-53 Rev. 5", {exact:true}) }).click();
  await expect(page.locator("[data-lib=mappings]")).toHaveCount(0);
  await page.fill("#libquery", "CM-8");
  await page.locator("[data-control]").first().click();
  await expect(page.locator("#drawer")).toContainText("System Component Inventory");
  await expect(page.locator("#drawer")).toContainText("Assessment methods");
  await expect(page.locator("#drawer [data-step], #reviewform")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.goBack();
  await expect(page.locator("#libgroup")).toHaveValue("NIST");
  await expect(page.locator("#libquery")).toHaveValue("800-53");
  await page.click("#reviewlink");
  await expect(page.locator("#target")).toContainText("Payments");
  await expect(page.locator("#pack")).toContainText("SCF 2026.4");
});

test("New from Catalogs uses the inspected framework and keeps the earlier assessment separate", async ({ page }) => {
  await page.click('nav [data-page=library]');
  await page.fill("#libquery", "CSF 2.0");
  await page.click("[data-catalog]");
  await page.click("#startfromcatalog");
  await expect(page.locator("#framework")).toHaveAttribute("value", "csf-2");
  await page.fill("#subject", "Warehouse");
  await page.click("#setup [type=submit]");
  await expect(page.locator("#pack")).toContainText("NIST CSF 2.0");
  await page.click("nav [data-page=dashboard]");
  await page.locator(".dash-name", { hasText: "Payments" }).click();
  await expect(page.locator("#pack")).toContainText("SCF 2026.4");
  await expect(page.locator("#target")).toContainText("Payments");
});

test("Catalogs keeps the assessment navigation, version, About and footer links", async ({ page }) => {
  await page.click("nav [data-page=library]");
  for (const width of [1440, 1080, 390]) {
    await page.setViewportSize({width, height: 844});
    for (const id of ["reviewlink", "remediationlink", "reviewsummary"]) {
      await expect(page.locator("#" + id)).toBeVisible();
    }
    const about = page.locator("[data-act=notices]:visible");
    const version = require("../package.json").version;
    await expect(page.locator(".appversion:visible")).toHaveText(version);
    await expect(page.locator(".community svg:visible")).toHaveCount(7);
    await about.click();
    await expect(page.locator("#dcontent h3")).toHaveText("BreachSAFE VISO " + version);
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("New from Results ignores a previously inspected catalog", async ({ page }) => {
  await page.click("nav [data-page=library]");
  await page.locator("[data-catalog]", {hasText:"NIST CSF 2.0"}).click();
  await page.click("#reviewsummary");
  await expect(page.locator("#pack")).toContainText("SCF 2026.4");
  await page.click("#newassessment");
  await expect(page.locator("#framework span")).toHaveText("SCF 2026.4");
});

test("open follow-ups explain a conflict without changing the reviewer decision", async ({page}) => {
  await page.click("#reviewlink");
  await page.fill("#reviewquery", "CRY-04");
  await page.locator("[data-review]").first().click();
  await page.getByRole("radio", {name:"Satisfied", exact:true}).check();
  await page.fill("#reviewer","Internal audit");
  await page.fill("#rationale","Separate records document the suites.");
  await page.click("#savereview");
  await page.click('nav [data-page="dashboard"]');
  await page.click("[data-overview=pending]");
  const item = page.locator("#drawer [data-choice]").filter({hasText:"CRY-04"});
  await expect(item).toContainText("Evidence conflict");
  await item.click();
  await expect(page.getByRole("radio", {name:"Satisfied", exact:true})).toBeChecked();
  await page.keyboard.press("Escape");
  await page.click("[data-bucket=conflict]");
  await expect(page.locator("[data-review]")).toHaveCount(1);
  await expect(page.locator("[data-review]")).toContainText("CRY-04");
  await page.selectOption("#reason","Evidence gap");
  await expect(page.locator("[data-review]")).toHaveCount(0);
  await expect(page.locator(".remediation-list")).toContainText("No items in this view match the selected reason");
  await page.click("[data-bucket=conflict]");
  await expect(page.locator("#reason")).toHaveValue("Evidence gap");
  await expect(page.locator("[data-review]").first()).toContainText("Evidence gap");
  await page.click("#reviewsummary");
  await page.locator(".summary-head [data-metric]").click();
  await expect(page.locator("[data-review]")).toHaveCount(1);
  await expect(page.locator("[data-review]")).toContainText("CRY-04");
});

test("desktop panels reflow the workspace and restore its layout and focus", async ({page}) => {
  const main = page.locator("main");
  const drawer = page.locator("#drawer");
  await page.setViewportSize({width:1280, height:850});
  const before = await main.boundingBox();
  for (const trigger of ["#target", "#pack", '[data-act="export"]']) {
    await page.click(trigger);
    const fit = await main.boundingBox();
    expect(fit.x + fit.width).toBeCloseTo((await drawer.boundingBox()).x, 0);
    const cards = page.locator(".review-results .metric");
    expect((await cards.nth(2).boundingBox()).y).toBeGreaterThan((await cards.first().boundingBox()).y);
    await page.setViewportSize({width:390, height:844});
    await expect(drawer).toBeVisible();
    expect((await main.boundingBox()).width).toBeGreaterThan(350);
    await page.setViewportSize({width:1280, height:850});
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    expect((await main.boundingBox()).width).toEqual(before.width);
    await expect(page.locator(trigger)).toBeFocused();
  }
});

test("Evidence links on save, preserves a draft during preview and restores the original bytes", async ({page}) => {
  const contents = Buffer.from("<b>Quarterly minutes</b>");
  const file = {name:"minutes.txt", mimeType:"text/plain", buffer:contents};
  const hash = require("node:crypto").createHash("sha256").update(contents).digest("hex");
  const navigate = () => page.click("nav [data-page=proof]");
  const row = page.locator("[data-file]", {hasText:file.name});
  const download = async selector => {
    const [item] = await Promise.all([page.waitForEvent("download"),page.click(selector)]);
    return require("node:fs").readFileSync(await item.path());
  };
  await navigate();
  const add = page.getByRole("button", { name: /^Add evidence/ });
  const register = await page.locator(".proof-list").boundingBox();
  const drop = await add.boundingBox();
  expect(drop.y).toBeGreaterThanOrEqual(register.y + register.height);
  expect(drop.width).toBeCloseTo(register.width, 0);
  await expect(add).toContainText("Choose or drop files");
  await add.drop({files:file});
  await expect(row).toContainText("Unlinked");
  await page.click('[data-bucket=unlinked]');
  await expect(page.locator("[data-file]")).toHaveCount(1);
  const link = async () => {
    await row.click();
    await expect(page.locator(".file-content pre")).toHaveText(contents.toString());
    expect(await download("[data-original]")).toEqual(contents);
    await page.click("#linkproof");
    await page.fill(".choices input", "GOV-01");
    await page.click('[data-choice="gov-01"]');
    await expect(page.locator("[data-link-file]")).toBeChecked();
  };
  await link();
  await page.keyboard.press("Escape");
  await expect(row).toContainText("Unlinked");
  await link();
  await page.fill("#rationale","Request the signed minutes.");
  await page.click("#reviewform [data-preview]");
  await page.keyboard.press("Escape");
  await expect(page.locator("#rationale")).toHaveValue("Request the signed minutes.");
  await expect(page.locator("[name=decision]:checked")).toHaveCount(0);
  await page.getByRole("radio",{name:"Needs evidence",exact:true}).check();
  await page.fill("#reviewer","Internal audit");
  await page.click("#savereview");
  await expect(row).toHaveCount(0);
  await page.click("[data-bucket=linked]");
  for (const query of [hash, "gov-01", "audit", "minutes.txt"]) {
    await page.fill("#proofquery",query);
    await expect(page.locator("[data-file]")).toHaveCount(1);
    await expect(row).toContainText("GOV-01");
  }
  await page.click("[data-act=export]");
  const buffer = await download("#reviewzip");
  await page.reload();
  await page.setInputFiles("#savedfile",{name:"review.zip",mimeType:"application/zip",buffer});
  await page.getByRole("button",{name:"Resume assessment"}).click();
  await navigate();
  await row.click();
  expect(await download("[data-original]")).toEqual(contents);
  await page.click('#filepreview [data-choice="gov-01"]');
  await expect(page.locator("#reviewer")).toHaveValue("Internal audit");
});

test("Evidence uses scoped OSCAL export and keeps files separate between reviews", async ({page}) => {
  await page.click("nav [data-page=proof]");
  await page.click("#proofdocs summary");
  await expect(page.locator("#proofdocs button")).toHaveCount(5);
  await page.click('#proofdocs [data-choice="assessment-results.json"]');
  const doc = JSON.parse(await page.locator("#dcontent .dump").textContent());
  await page.keyboard.press("Escape");
  await page.click("[data-act=export]");
  const [item] = await Promise.all([page.waitForEvent("download"),page.click("[data-scoped]")]);
  const files = require("fflate").unzipSync(require("node:fs").readFileSync(await item.path()));
  expect(JSON.parse(Buffer.from(files["assessment-results.json"]))).toEqual(doc);
  await page.keyboard.press("Escape");
  const archive = { name:"records.zip", mimeType:"application/zip", buffer:Buffer.from(
    require("fflate").zipSync({"access/list.csv":Buffer.from("Approved")})
  ) };
  await page.setInputFiles("#prooffiles",archive);
  const row = page.locator("[data-file]",{hasText:"records.zip"});
  await row.click();
  await expect(page.locator(".file-content")).toContainText("access/list.csv");
  await page.keyboard.press("Escape");
  await page.click("#newassessment");
  await page.fill("#subject","Finance");
  await page.click("#setup [type=submit]");
  await page.click("nav [data-page=proof]");
  await expect(row).toHaveCount(0);
  await page.goBack();
  await page.goBack();
  await page.goBack();
  await expect(page.locator("#target")).toContainText("Payments");
  await expect(row).toBeVisible();
});

test("Manual review lists a control attachment once and previews the screenshot on mobile", async ({page}) => {
  await page.click("#newassessment");
  await page.click("#setup [type=submit]");
  await page.click("nav [data-page=proof]");
  await expect(page.locator("#proofrows")).toContainText("Add a supporting file");
  await expect(page.locator("#proofdocs")).toHaveCount(0);
  const image = {name:"screen.png", mimeType:"image/png", buffer:await page.screenshot()};
  await page.click("#reviewlink");
  await page.locator("[data-review]").first().click();
  await page.setInputFiles("#evidencefiles",image);
  await expect(page.locator("#evidencelist li")).toHaveCount(1);
  await page.getByRole("radio",{name:"Needs evidence",exact:true}).check();
  await page.fill("#reviewer","Audit");
  await page.fill("#rationale","Screenshot requires review.");
  await page.click("#savereview");
  await page.setViewportSize({width:375, height:800});
  await page.click("nav [data-page=proof]");
  await expect(page.locator("[data-file]")).toHaveCount(1);
  await page.click("[data-file]");
  await expect.poll(()=>page.locator("#filepreview img").evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.keyboard.press("Escape");
  await expect(page.locator("#filepreview")).toHaveCount(0);
});
