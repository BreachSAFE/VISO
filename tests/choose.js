/*
 * SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
 * SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
 */
module.exports = async function choose(page, selector, option) {
  await page.click(selector);
  const row = typeof option === "string" ? page.locator(`[data-choice="${option}"]`)
    : page.locator("[data-choice]").filter({ has: page.getByText(option.label, { exact: true }) });
  const folded = row.locator("xpath=ancestor::details[not(@open)]");
  if (await folded.count()) await folded.locator("summary").first().click();
  await row.click();
};
