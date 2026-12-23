// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Refresh outside Docker. Resolve HEAD once so a concurrent push cannot mix revisions.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { indexCatalog } = require("../src/catalog.js");

const repo = "BreachSAFE/breachsafe-oscal-ncua";
const root = join(__dirname, "..");
const revision = execFileSync("gh", ["api", "repos/" + repo + "/commits/HEAD", "--jq", ".sha"], { encoding: "utf8" }).trim();
assert.match(revision, /^[0-9a-f]{40}$/);
function fetchFile(file) {
  const path = file.split("/").map(encodeURIComponent).join("/");
  return execFileSync("gh", ["api", "-H", "Accept: application/vnd.github.raw+json",
    "repos/" + repo + "/contents/" + path + "?ref=" + revision], { maxBuffer: 8 * 1024 * 1024 });
}

const meta = join(root, "src/catalogs/ncua.json");
const pack = JSON.parse(fetchFile("pack.json"));
const previous = JSON.parse(readFileSync(meta));
assert(pack.edition >= previous.edition, "Refusing an older eCFR edition");
const files = ["full", "cyber"].map((key, i) => {
  const { file, sha256, controls } = pack.catalogs[key];
  assert.match(file, /^NCUA Part 748 - English \(en-US\)\/JSON\/oscal-[\w.-]+\.json$/);
  const bytes = fetchFile(file);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), sha256);
  const catalog = indexCatalog(JSON.parse(bytes), { text: true });
  assert.equal(catalog.oscal, require("../src/oscal_assessment-results_schema.json").$id.split("/").at(-2));
  assert.equal(catalog.controls.length, controls);
  for (const record of Object.values(catalog.context.records))
    assert(record.question && record.suggestion && record.steps.length && record.evidence?.length);
  const target = join(root, "docs/tutorials", i ? "ncua-cyber.json" : "ncua-part-748.json");
  return { target, bytes };
});
for (const { target, bytes } of files) writeFileSync(target, bytes);
writeFileSync(meta, JSON.stringify({ repo, revision, ...pack }, null, 2) + "\n");
console.log("Verified NCUA catalogs at", revision);
