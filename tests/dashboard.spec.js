// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const { test, expect } = require("@playwright/test");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

const dashboard = '#nav [data-page="dashboard"]';
test.beforeEach(async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(resolve(__dirname, "../dist/index.html")).href);
  await page.click("#removefiles");
  await page.selectOption("#framework", "csf-2");
  await page.fill("#subject", "Payments & records");
  await page.click("#setup [type=submit]");
});

test("cancel leaves the assessment active and restore keeps the review and owner", async ({ page }) => {
  await page.locator("#reviewrows [data-review]").first().click();
  await page.fill("#reviewer", "Audit");
  await page.fill("#remediationowner", "Ops");
  await page.fill("#rationale", "Request records");
  await page.click("#savereview");
  await page.click(dashboard);
  const archive = page.getByRole("button", { name: "Archive Payments & records" });
  await archive.click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator("[data-restore]")).toHaveCount(0);
  await expect(page.locator("[data-backlog]")).toHaveText("1 open");
  const assigned = await page.locator("[data-kickoff=open] small span:last-child")
    .evaluate(el => getComputedStyle(el, "::before").backgroundColor);
  await expect(page.locator("[data-backlog] .review-track i")).toHaveCSS("background-color", assigned);

  await archive.click();
  await page.click("#confirmarchive");
  await expect(page.locator(".dash-name")).toHaveCount(0);
  for (const id of ["reviewsummary", "reviewlink", "remediationlink"])
    await expect(page.locator("#" + id)).toBeHidden();
  await expect(page.locator("[data-restore]")).toBeHidden();
  await page.click("#dashboard summary");
  await page.getByRole("button", { name: "Restore Payments & records" }).click();
  await expect(page.locator("#remediationlink")).toBeVisible();
  await page.click("[data-backlog]");
  await page.click("#remediationview [data-review]");
  await expect(page.locator("#reviewer")).toHaveValue("Audit");
  await expect(page.locator("#remediationowner")).toHaveValue("Ops");
  await expect(page.locator("#rationale")).toHaveValue("Request records");
});

test("archiving the active subject on mobile selects the remaining framework", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click("#newassessment");
  await page.fill("#subject", "Portal");
  await page.click("#setup [type=submit]");
  await page.click(dashboard);
  const archive = page.getByRole("button", { name: "Archive Portal" });
  await archive.click();
  const modal = page.getByRole("dialog", { name: "Archive assessment?" });
  expect((await modal.boundingBox()).height).toBeLessThan(422);
  await page.mouse.click(195, 800);
  await expect(modal).toBeHidden();
  await expect(archive).toBeVisible();
  await archive.click();
  await page.click("#confirmarchive");
  await page.click("#reviewsummary");
  await expect(page.locator("#target")).toContainText("Payments & records");
  await expect(page.locator("#pack")).toContainText("NIST CSF 2.0");
  await page.click("#target");
  await expect(page.locator("#dcontent")).not.toContainText("Portal");
});

test("framework drawer starts a fresh assessment without changing the selected review", async ({ page }) => {
  await page.click(dashboard);
  const cards = page.locator("#dashboard .metric");
  await expect(cards.locator("strong")).toHaveText(["45", "1", "0"]);
  await expect(cards.locator("small span")).toHaveText([
    "8 with checks", "37 manual only", "0 with decisions", "1 awaiting review",
  ]);
  await expect(page.locator("[data-kickoff=open]")).toBeDisabled();
  await page.click("[data-kickoff=frameworks]");
  const choices = page.locator("#drawer [data-choice]");
  await expect(choices).toHaveCount(45);
  await expect(page.locator("#drawer .choice-group").first().locator("[data-choice]")).toHaveCount(8);
  await expect(page.locator("#drawer [aria-current]")).toHaveCount(0);
  await page.fill("#drawer input", "SCF 2026.4");
  await page.locator("#drawer [data-choice]:visible").click();
  await expect(page.locator("#framework option:checked")).toHaveText("SCF 2026.4");
  await expect(page.locator("#scopeinfo")).toContainText("1,606 selected");
  await page.click(dashboard);
  await expect(page.locator(".dash-name")).toContainText("NIST CSF 2.0");
  await page.click("[data-kickoff=active]");
  await expect(choices).toHaveCount(1);
  await choices.click();
  await expect(page.locator("#target")).toContainText("Payments & records");
  await expect(page.locator("#summarytitle")).toBeVisible();
});

test("empty Dashboard accepts OSCAL results and custom catalogs update the picker", async ({ page }) => {
  await page.reload();
  await page.click(dashboard);
  const cards = page.locator("#dashboard .metric");
  await expect(cards.locator("strong")).toHaveText(["45", "0", "0"]);
  await expect(cards.locator(".metric-ring")).toHaveCount(1);
  await page.setInputFiles("#file", require.resolve("../docs/tutorials/example-assessment.json"));
  await expect(page.locator("#resultlist")).toBeVisible();
  await page.click(dashboard);
  const catalog = {
    uuid: require("node:crypto").randomUUID(),
    metadata: { title: "Local checklist", version: "1", "oscal-version": "1.2.3" },
    controls: [{id: "gov-01", title: "Board oversight"}],
  };
  await page.setInputFiles("#file", {
    name: "catalog.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({catalog})),
  });
  await expect(page.locator(".framework-head")).toContainText("Local checklist");
  await page.click(dashboard);
  await expect(cards.locator("strong")).toHaveText(["46", "0", "0"]);
  await expect(cards.first().locator("small span")).toHaveText(["8 with checks", "38 manual only"]);
  await page.click("[data-kickoff=frameworks]");
  await page.locator("#drawer [data-choice]", {hasText:"Local checklist"}).click();
  await expect(page.locator("#scopeinfo")).toContainText("1 selected · 0 with linked inventory evidence");
});

test("follow-ups select the right subject and archived work drops out of totals", async ({ page }) => {
  await page.locator("#reviewrows [data-review]").first().click();
  await page.fill("#reviewer", "Audit");
  await page.fill("#rationale", "Request the record");
  await page.click("#savereview");
  await page.click(dashboard);
  const totals = page.locator("[data-kickoff] strong");
  await expect(totals).toHaveText(["45", "1", "1"]);
  await expect(page.locator("[data-kickoff=open] small span")).toHaveText(["1 unassigned", "0 assigned"]);
  const unassigned = await page.locator("[data-kickoff=open] strong").evaluate(el => getComputedStyle(el).color);
  await expect(page.locator("[data-backlog] .review-track i").last()).toHaveCSS("background-color", unassigned);
  await page.click("[data-kickoff=open]");
  await expect(page.locator("#drawer [data-choice]")).toHaveCount(1);
  await page.locator("#drawer [data-choice]", {hasText:"Payments & records"}).click();
  await expect(page.locator("#reviewer")).toHaveValue("Audit");
  await page.keyboard.press("Escape");
  await expect(page.locator("#remediationview [data-review]")).toHaveCount(1);
  await page.click(dashboard);
  await page.click("[data-archive]");
  await page.click("#confirmarchive");
  await expect(totals).toHaveText(["45", "0", "0"]);
  await page.click(".dash-archived summary");
  await page.click("[data-restore]");
  await expect(totals).toHaveText(["45", "1", "1"]);
  await expect(page.locator("#remediationlink + .railtitle")).toHaveText("Analysis");
  await expect(page.locator("#remediationlink + .railtitle + [data-page=compare]")).toBeVisible();
  await expect(page.locator(".railtitle:has(+ [data-page=library])")).toHaveText("Learn");
  await page.setViewportSize({width:390,height:844});
  await page.click("#navmore");
  await expect(page.locator("#drawer [data-page]").first()).toHaveText("Compare");
  await expect(page.locator("#drawer h3")).toHaveText(["Analysis", "Learn"]);
  await page.click("#drawer [data-page=compare]");
  await expect(page.locator("#dialogtitle")).toHaveText("Compare files");
});
