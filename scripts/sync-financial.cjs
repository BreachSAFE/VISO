// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Fetch once per upstream commit before Docker runs. Verify every selection before writing any.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { packs, verifiedCatalog } = require("../src/financial-catalogs.js");

const root = join(__dirname, "..");

function refresh({ name, folder, files }) {
  const repo = "BreachSAFE/breachsafe-oscal-" + name;
  const api = "repos/" + repo;
  const revision = execFileSync("gh", ["api", api + "/commits/HEAD", "--jq", ".sha"], { encoding: "utf8" }).trim();
  assert.match(revision, /^[0-9a-f]{40}$/);
  function fetchFile(file) {
    const path = file.split("/").map(encodeURIComponent).join("/");
    return execFileSync("gh", ["api", "-H", "Accept: application/vnd.github.raw+json",
      api + "/contents/" + path + "?ref=" + revision], { maxBuffer: 8 * 1024 * 1024 });
  }
  const meta = join(root, "src/catalogs", name + ".json");
  const pack = JSON.parse(fetchFile("pack.json"));
  assert(pack.edition >= JSON.parse(readFileSync(meta)).edition, "Refusing older " + name + " edition");
  const outputs = Object.entries(files).map(([key, file]) => {
    const ref = pack.catalogs[key];
    const [directory, format, basename, ...rest] = ref.file.split("/");
    assert.equal(directory, folder + " - English (en-US)");
    assert.equal(format, "JSON");
    assert(!rest.length && /^oscal-[\w.-]+\.json$/.test(basename));
    const bytes = fetchFile(ref.file);
    verifiedCatalog(bytes, ref);
    return [join(root, "docs/tutorials", file), bytes];
  });
  console.log("Verified", repo, revision);
  return [...outputs, [meta, JSON.stringify({ ...pack, repo, revision }, null, 2) + "\n"]];
}

for (const [path, bytes] of packs.flatMap(refresh)) writeFileSync(path, bytes);
