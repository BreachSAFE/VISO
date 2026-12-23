// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const { test, expect } = require("@playwright/test");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

test.beforeEach(async ({ page }) => {
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(resolve(__dirname, "../dist/index.html")).href);
  await page.fill("#subject", "Payments");
  await page.click("#setup [type=submit]");
  await expect(page.locator("#summarytitle")).toBeVisible();
});

test("Summary and Controls keep the same page and scroll position", async ({ page }) => {
  const range = page.locator("#pagerange");
  const list = page.locator("#reviewrows");
  const next = page.getByRole("button", { name: "Next page" });
  await page.click("#summaryview .review-step");
  await expect(range).toHaveText("1–25 of 1,606");
  await expect(page.locator("#prevpage")).toBeDisabled();
  const height = await list.evaluate(el => el.clientHeight);
  await next.click();
  await list.evaluate(el => { el.scrollTop = 300; });
  await page.click("#controlsview .review-step");
  await page.click("#summaryview .review-step");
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
  await page.click('#launch [data-page="report"]');
  await expect(page.locator("#target")).toContainText("Payments");
});
