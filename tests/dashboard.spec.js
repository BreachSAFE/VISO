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
