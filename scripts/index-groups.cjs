// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Refresh only from pinned source bytes. Normal browser builds need no raw OSCAL tree.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { indexCatalog } = require("../src/catalog.js");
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
const rows = (c) => c.controls.filter((r) => !r[2]).map(([id, title]) => [id, title]);
const groups = indexCatalog(JSON.parse(cat)).groups;
const steps = Object.fromEntries(
  JSON.parse(plan)
    ["assessment-plan"]["local-definitions"].activities.filter((x) => x.title.startsWith("Assess "))
    .map((a) => [
      a["related-controls"]["control-selections"][0]["include-controls"][0]["control-id"],
      (a.steps || []).map((s) => s.title),
    ]),
);
assert.deepEqual(
  Object.keys(steps).sort(),
  rows(scf)
    .map((r) => r[0])
    .sort(),
);
assert.deepEqual(groups.flatMap((g) => g[2]).sort(), Object.keys(steps).sort());
const scfBindings = require("../policies/scf.json");
for (const [id, rules] of Object.entries(scfBindings)) {
  assert(steps[id], id);
  for (const step of Object.values(rules).flat()) assert(steps[id].includes(step), step);
}

const sources = new Map();
for (const name of process.argv.slice(2)) {
  const bytes = fs.readFileSync(name);
  sources.set(hash(bytes), name);
}
const index = {};
for (const c of catalogSources()) {
  const source = sources.get(c.sha256);
  if (c.sha256 !== scf.sha256 && !source) throw Error("Missing verified source for " + c.short);
  const data = c.sha256 === scf.sha256 ? groups : indexCatalog(JSON.parse(fs.readFileSync(source))).groups;
  const active = new Set(rows(c).map(([id]) => id));
  const members = data.flatMap(g => g[2]);
  assert.equal(members.length, new Set(members).size, c.short);
  assert.deepEqual(new Set(members), active, c.short);
  index[c.sha256] = data;
}
const output = { rulesHash: hash(JSON.stringify(scfBindings)), groups: index };
fs.writeFileSync(path.join(__dirname, "../src/catalog-groups.json"), JSON.stringify(output) + "\n");
console.log("Verified group indexes", Object.keys(index).length);
