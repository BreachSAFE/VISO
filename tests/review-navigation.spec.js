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
  await page.click("#reviewsummary");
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
  await page.click("#removefiles");
  await page.selectOption("#selectionmode", "custom");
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
