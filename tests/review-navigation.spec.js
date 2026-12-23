// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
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
  await expect(page.locator("#summarytitle")).toBeVisible();
});

test("Cancel Compare preserves a New assessment draft and discards the first comparison file", async ({ page }) => {
  await page.click("#newassessment");
  await page.fill("#subject", "Portal");
  await page.fill("#assessmentname", "Quarterly review");
  await page.selectOption("#framework", "csf-2");
  await page.selectOption("#selectionmode", "groups");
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
    await expect(page.locator("#framework")).toHaveValue("csf-2");
    await expect(page.locator("#selectionmode")).toHaveValue("groups");
    await expect(group).toBeChecked();
    await expect(page.locator("#staged")).toContainText("Sample CBOM");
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

test("Summary and Controls keep the same page and scroll position", async ({ page }) => {
  const range = page.locator("#pagerange");
  const list = page.locator("#reviewrows");
  const next = page.getByRole("button", { name: "Next page" });
  await page.click("#reviewlink");
  await expect(range).toHaveText("1–25 of 1,606");
  await expect(page.locator("#prevpage")).toBeDisabled();
  const height = await list.evaluate(el => el.clientHeight);
  await next.click();
  await list.evaluate(el => { el.scrollTop = 300; });
  await page.click("#reviewsummary");
  await page.click("#reviewlink");
  await expect(range).toHaveText("26–50 of 1,606");
  expect(await list.evaluate(el => el.scrollTop)).toBe(300);

  await page.click('[data-group="cry"]');
  await expect(range).toHaveText("1–25 of 27");
  await next.click();
  await expect(range).toHaveText("26–27 of 27");
  await expect(next).toBeDisabled();
  await expect(list.locator("[data-review]")).toHaveCount(2);
  expect(await list.evaluate(el => el.clientHeight)).toBe(height);
  await page.fill("#reviewquery", "no-match");
  await expect(page.locator("#pagebuttons")).toBeHidden();
  await page.fill("#reviewquery", "");
  await expect(range).toHaveText("1–25 of 27");
});

test("Frameworks shares paging and the workbook stays separate on mobile", async ({ page }) => {
  await page.click('#nav [data-page="library"]');
  await expect(page.locator(".framework-head")).not.toContainText(/active controls|mapped references/i);
  await page.click('[data-lib="controls"]');
  await page.click("#nextpage");
  await expect(page.locator("#pagerange")).toHaveText("26–50 of 1,606");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click("#navmore");
  await page.getByRole("button", { name: "Workbook-old" }).click();
  await expect(page.locator("#launch h2")).toHaveText("Workbook-old");
  await expect(page.locator("#startguide")).not.toHaveAttribute("open");
  await page.selectOption("#sampletopic", "software");
  await page.click("#clearpractice");
  await expect(page.locator("#drop")).toBeVisible();
  await expect(page.locator(".overview")).toHaveCount(0);
  await page.click("#restorepractice");
  await expect(page.locator(".metric").first()).toBeVisible();
  await page.click('#reviewlink');
  await expect(page.locator("#target")).toContainText("Payments");
});

test("cards follow the group, search, assignment and resolution of a manual review", async ({ page }) => {
  await page.click("#newassessment");
  await page.click("#removefiles");
  await page.fill("#subject", "Portal");
  await page.click("#setup [type=submit]");
  const totals = page.locator("[data-subset] strong");
  const queue = page.locator("[data-queue] strong");
  const items = page.locator("#remediationview [data-review]:visible");
  await expect(totals).toHaveText(["1,606", "1,606", "0", "0"]);
  await page.click("#remediationlink");
  await expect(queue).toHaveText(["0", "0", "0", "0", "0"]);
  await expect(items).toHaveCount(0);
  await page.click("#reviewlink");
  await page.click("[data-group=gov]");
  await expect(totals).toHaveText(["37", "37", "0", "0"]);
  await page.fill("#reviewquery", "gov-01");
  const row = page.locator("#reviewrows [data-review]", { has: page.getByText("GOV-01", { exact: true }) });
  await row.click();
  await page.selectOption("#decision", "Needs evidence");
  await page.fill("#reviewer", "Audit");
  await page.fill("#rationale", "Request signed policy");
  await page.click("#savereview");
  await page.fill("#reviewquery", "");
  await expect(totals).toHaveText(["37", "36", "1", "1"]);
  await page.click("[data-subset=pending]");
  await expect(row).toBeVisible();
  await expect(page.locator("#navtotal")).toHaveText("1");
  await expect(page.locator("#controlsview")).toBeVisible();
  await expect(page.locator("#reviewrows [data-review]")).toHaveCount(1);
  await page.click("#reviewsummary");
  await page.locator("#summaryview .metric", { hasText: "Needs evidence" }).click();
  await expect(row).toBeVisible();
  await page.click("#remediationlink");
  await expect(queue).toHaveText(["1", "0", "0", "1", "1"]);
  await page.click('[data-queue="Not satisfied"]');
  await expect(items).toHaveCount(0);
  await page.click("[data-queue=unassigned]");
  await expect(items).toContainText("GOV-01");
  await items.click();
  await page.fill("#remediationowner", "Policy team");
  await page.click("#savereview");
  await expect(queue).toHaveText(["1", "0", "0", "1", "0"]);
  await expect(page.locator("[data-queue=unassigned]")).toHaveAttribute("aria-pressed", "true");
  await expect(items).toHaveCount(0);
  await page.click('[data-queue="Needs evidence"]');
  await expect(items).toContainText("Policy team");
  await page.click("#target");
  await page.locator("#drawer [data-choice]", { hasText: "Payments" }).click();
  await expect(page.locator("#remediationview")).toBeVisible();
  await expect(page.locator("#remediationview")).not.toContainText("Policy team");
  await page.click("#pack");
  await page.fill("#drawer .choices input", "NIST CSF");
  await page.click('[data-choice="csf-2"]');
  await expect(page.locator("#remediationview")).toBeVisible();
  await expect(items).toContainText("PR.DS-02");
  await page.click('#nav [data-page="dashboard"]');
  const followUp = page.locator(".dash-row", {hasText:"Portal"}).locator("[data-backlog]");
  await followUp.click();
  await items.click();
  await page.check("#satisfied");
  await page.fill("#rationale", "Policy approved");
  await page.click("#savereview");
  await expect(queue).toHaveText(["0", "0", "0", "0", "0"]);
  await page.click('#nav [data-page="dashboard"]');
  await expect(followUp).toBeDisabled();
  await expect(followUp).toHaveText("0 open");
});

test("TDA-21 retains version evidence while the missing supplier is open", async ({ page }) => {
  await page.click("#newassessment");
  const doc = structuredClone(require("../docs/tutorials/example.sbom.json"));
  for (const component of doc.components) {
    component.version = "1.2";
    delete component.supplier;
  }
  await page.setInputFiles("#file", {name:"bom.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(doc))});
  await expect(page.locator("#staged")).toBeVisible();
  await page.click("#setup [type=submit]");
  await expect(page.locator(".summary-total")).toContainText("0 of 1,606");
  await page.click("#reviewlink");
  const tda = page.locator("[data-group=tda]");
  await expect(tda).toHaveAttribute("data-progress", "attention");
  await expect(tda).toHaveAttribute("title", /1 with evidence/);
  await tda.click();
  await expect(page.locator("[data-subset] strong")).toHaveText(["75", "75", "0", "1"]);
  await page.click("[data-subset=pending]");
  await expect(page.locator("#reviewrows [data-review]")).toContainText("TDA-21");
  await page.click("#remediationlink");
  await expect(page.locator("#remediationview [data-review]")).toContainText("Evidence gap");
});

test("returning from Frameworks retains setup, selected group and local inventory", async ({ page }) => {
  await page.click("#newassessment");
  await page.fill("#subject", "Vendor");
  await page.fill("#assessmentname", "Quarterly");
  await page.selectOption("#framework", "csf-2");
  await page.selectOption("#selectionmode", "groups");
  const group = page.locator('#scopeoptions input[value="GV"]');
  await group.check();
  await page.setInputFiles("#file", resolve(__dirname, "../docs/tutorials/example.sbom.json"));
  await expect(page.locator("#staged")).toContainText("example.sbom.json");
  await page.click('#nav [data-page="library"]');
  await page.click("#newassessment");
  await expect(page.locator("#subject")).toHaveValue("Vendor");
  await expect(page.locator("#assessmentname")).toHaveValue("Quarterly");
  await expect(page.locator("#framework")).toHaveValue("csf-2");
  await expect(group).toBeChecked();
  await expect(page.locator("#staged")).toContainText("example.sbom.json");
  await page.click("#setup [type=submit]");
  await expect(page.locator("#target")).toContainText("Vendor");
  await page.click("#newassessment");
  await expect(page.locator("#assessmentname")).toHaveValue("");
  await expect(page.locator("#staged")).not.toContainText("example.sbom.json");
});

test("browser history restores the subject and queue after switching assessments", async ({ page }) => {
  await page.click("#newassessment");
  await page.click("#removefiles");
  await page.fill("#subject", "Vendor");
  await page.click("#setup [type=submit]");
  await page.locator("#reviewrows [data-review]").first().click();
  await page.fill("#reviewer", "Audit");
  await page.fill("#rationale", "Request evidence");
  await page.click("#savereview");
  await page.click("#remediationlink");
  await page.click("[data-queue=unassigned]");
  await page.click("#reviewlink");
  await page.click("#target");
  await page.locator("#drawer [data-choice]", { hasText: "Payments" }).click();
  await expect(page.locator("#target")).toContainText("Payments");
  await page.goBack();
  await expect(page.locator("#target")).toContainText("Vendor");
  await expect(page.locator('[data-queue=unassigned]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#remediationview [data-review]:visible")).toHaveCount(1);
  await page.goForward();
  await expect(page.locator("#target")).toContainText("Payments");
  await expect(page.locator("#controlsview")).toBeVisible();
});

test("Back from Dashboard restores the previous assessment page", async ({ page }) => {
  await page.click("#reviewlink");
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

test("overdue work stays visible in Remediation and Export until resolved", async ({ page }) => {
  await page.click("#newassessment");
  await page.click("#removefiles");
  await page.fill("#subject", "Vendor");
  await page.click("#setup [type=submit]");
  const download = page.locator("[data-act=export]");
  await expect(download).toBeVisible();
  await page.locator("#reviewrows [data-review]").first().click();
  await page.fill("#reviewer", "Audit");
  await page.fill("#rationale", "Request inventory");
  await page.fill("#duedate", "2020-01-01");
  await page.click("#savereview");
  await page.click("#remediationlink");
  await page.click("[data-queue=overdue]");
  const rows = page.locator("#remediationview [data-review]:visible");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("2020-01-01");
  await download.click();
  const [draft] = await Promise.all([page.waitForEvent("download"), page.click("#reviewdownload")]);
  const data = JSON.parse(require("node:fs").readFileSync(await draft.path(), "utf8"));
  expect(data.rows.filter(r => r.dueDate).map(r => r.dueDate)).toEqual(["2020-01-01"]);
  await page.keyboard.press("Escape");
  await page.click('#nav [data-page="dashboard"]');
  const card = page.locator(".dash-row", {hasText:"Vendor"}).locator("[data-backlog]");
  await expect(card).toContainText("1 overdue");
  await card.click();
  await rows.click();
  const today = await page.evaluate(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  });
  await page.fill("#duedate", today);
  await page.click("#savereview");
  await expect(page.locator("[data-queue=overdue] strong")).toHaveText("0");
  await rows.click();
  await page.check("#satisfied");
  await expect(page.locator("#duedate")).toBeDisabled();
  await page.click("#savereview");
  await expect(page.locator("[data-queue=overdue] strong")).toHaveText("0");
});
