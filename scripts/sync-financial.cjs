// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// Fetch once per upstream commit before Docker runs. Verify every selection before writing any.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { dirname, join } = require("node:path");
const { packs, root, allowed, digest, verifiedCatalog } = require("../src/financial-catalogs.js");

function refresh(pack) {
  const { name } = pack;
  const repo = "BreachSAFE/breachsafe-oscal-" + name;
  const api = "repos/" + repo;
  const revision = execFileSync("gh", ["api", api + "/commits/HEAD", "--jq", ".sha"], { encoding: "utf8" }).trim();
  assert.match(revision, /^[0-9a-f]{40}$/);
  function fetchFile(file) {
    const path = file.split("/").map(encodeURIComponent).join("/");
    return execFileSync("gh", ["api", "-H", "Accept: application/vnd.github.raw+json",
      api + "/contents/" + path + "?ref=" + revision], { maxBuffer: 8 * 1024 * 1024 });
  }
  const meta = join(__dirname, "../src/catalogs", name + ".json");
  const checks = fetchFile("SHA256SUMS").toString().trim().split(/\r?\n/);
  const files = {}, contents = new Map();
  for (const line of checks) {
    const [, hash, file] = line.match(/^([a-f0-9]{64})  (.+)$/) || [];
    assert(file, "Malformed checksum from " + repo);
    if (!allowed(pack, file)) continue;
    assert(!contents.has(file), "Duplicate " + file);
    const bytes = fetchFile(file);
    assert.equal(digest(bytes), hash, "Upstream checksum mismatch for " + file);
    contents.set(file, bytes);
    files[file] = hash;
  }
  const { edition, catalogs } = JSON.parse(contents.get("pack.json"));
  assert(edition >= JSON.parse(readFileSync(meta)).edition, "Refusing older " + name + " edition");
  for (const notice of pack.notices) assert(contents.has(notice), "Missing " + notice);
  for (const ref of Object.values(catalogs)) verifiedCatalog(contents.get(ref.file), ref);
  console.log("Verified", repo, revision, contents.size, "files");
  const lock = { repo, revision, edition, files };
  return [...Array.from(contents, ([file, bytes]) => [join(root, name, file), bytes]),
    [meta, JSON.stringify(lock, null, 2) + "\n"]];
}

for (const [path, bytes] of packs.flatMap(refresh)) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
}
