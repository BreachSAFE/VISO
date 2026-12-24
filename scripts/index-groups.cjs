// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// Refresh only from pinned source bytes. Normal browser builds need no raw OSCAL tree.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { catalogSources } = require("../src/bundled-catalogs.js");
const assert = require("node:assert/strict");
const hash = (data) => createHash("sha256").update(data).digest("hex");
const scfRoot = process.env.SCF_OSCAL;
if (!scfRoot) throw Error("Set SCF_OSCAL to the directory containing the SCF 2026.4 catalog and assessment plan.");
const plan = fs.readFileSync(path.join(scfRoot, "oscal-assessment-plan-2026.4.json"));
const cat = fs.readFileSync(path.join(scfRoot, "oscal-catalog-2026.4.json"));
assert.equal(hash(plan), "64f5e02ab2ef2124f08de173662d5d8f93463b60271db611d0dabff0bd6e6202");
assert.equal(hash(cat), "a5f743ac8b4e1348b27e54db41daf00dc6f164097b3f6bc7db19e7fd05884f46");
const scf = require("../src/catalogs/scf.json")[0];
const scfBindings = require("../policies/scf.json");
const sources = new Map();
for (const name of process.argv.slice(2)) {
  const bytes = fs.readFileSync(name);
  sources.set(hash(bytes), bytes);
}
const { groups, reviewSources } = require("../src/review-index.cjs")(
  JSON.parse(cat), JSON.parse(plan)["assessment-plan"], scf, hash, catalogSources(), sources
);
const { crosswalks } = require("../policies/references.json");
const output = { rulesHash: hash(JSON.stringify({ scfBindings, crosswalks })), groups, reviewSources };
fs.writeFileSync(path.join(__dirname, "../src/catalog-groups.json"), JSON.stringify(output) + "\n");
console.log("Verified group indexes", Object.keys(groups).length, "review packs", Object.keys(reviewSources).length);
