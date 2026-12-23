// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Only explicit pack selections enter the offline viewer. Neither scope grants evidence credit.
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { indexCatalog } = require("./catalog.js");

const packs = [
  { name: "ncua", collection: "NCUA · Credit unions", folder: "NCUA Part 748",
    files: { full: "ncua-part-748.json", cyber: "ncua-cyber.json" } },
  { name: "ffiec", collection: "FFIEC · Financial institutions", folder: "FFIEC Information Security",
    files: { full: "ffiec-information-security.json" } },
];

function verifiedCatalog(bytes, ref) {
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  assert.equal(sha256, ref.sha256, "Unexpected digest for " + ref.file);
  const catalog = indexCatalog(JSON.parse(bytes), { text: true });
  assert.equal(catalog.oscal, require("./oscal_assessment-results_schema.json").$id.split("/").at(-2));
  assert.equal(catalog.controls.length, ref.controls);
  for (const record of Object.values(catalog.context.records))
    assert(record.question && record.suggestion && record.steps.length && record.evidence?.length);
  return { ...catalog, sha256 };
}

module.exports = { packs, verifiedCatalog };
