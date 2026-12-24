// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// Only explicit pack selections enter the offline viewer. Neither scope grants evidence credit.
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { indexCatalog } = require("./catalog.js");

const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { zipSync } = require("fflate");

const packs = [
  { name: "ncua", collection: "NCUA · Credit unions", folder: "NCUA Part 748",
    notices: ["LICENSE.txt", "sources/catalog-notices.txt"] },
  { name: "ffiec", collection: "FFIEC · Financial institutions", folder: "FFIEC Information Security",
    notices: ["sources/NOTICE.md"] },
];
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const root = join(__dirname, "..", "oscal");

function allowed(pack, file) {
  const prefix = pack.folder + " - English (en-US)/";
  return file === "pack.json" || pack.notices.includes(file) ||
    (file.startsWith(prefix) && /^(JSON\/oscal-[\w.-]+\.json|CSV\/[\w-]+-review\.csv)$/.test(file.slice(prefix.length)));
}

function verifiedCatalog(bytes, ref) {
  const sha256 = digest(bytes);
  assert.equal(sha256, ref.sha256, "Unexpected digest for " + ref.file);
  const catalog = indexCatalog(JSON.parse(bytes), { text: true });
  assert.equal(catalog.oscal, require("./oscal_assessment-results_schema.json").$id.split("/").at(-2));
  assert.equal(catalog.controls.length, ref.controls);
  for (const record of Object.values(catalog.context.records))
    assert(record.question && record.suggestion && record.steps.length && record.evidence?.length);
  return { ...catalog, sha256 };
}

// Load only pinned sources. Example results stay in the archive, never in a live review.
let cached;
function financialSources() {
  if (cached) return cached;
  const files = {}, catalogs = [], sources = [];
  for (const pack of packs) {
    const { name, collection } = pack;
    const lock = require("./catalogs/" + name + ".json");
    for (const [path, hash] of Object.entries(lock.files)) {
      assert(allowed(pack, path), "Unexpected financial source " + path);
      const bytes = readFileSync(join(root, name, path));
      assert.equal(digest(bytes), hash, "Changed financial source " + path);
      files[name + "/" + path] = bytes;
    }
    const { repo, revision, edition } = lock;
    sources.push({ repo, revision, edition });
    const manifest = JSON.parse(files[name + "/pack.json"]);
    assert.equal(manifest.edition, edition);
    for (const ref of Object.values(manifest.catalogs)) {
      const path = ref.file.split("/").map(encodeURIComponent).join("/");
      catalogs.push({ ...verifiedCatalog(files[name + "/" + ref.file], ref), collection,
        notice: "BreachSAFE interpretation · Check applicability against the agency source.",
        sourceUrl: "https://github.com/" + repo + "/blob/" + revision + "/" + path });
    }
  }
  for (const file of ["CC-BY-ND-4.0.txt", "LicenseRef-FFIEC-Source.txt"])
    files["LICENSES/" + file] = readFileSync(join(root, "../LICENSES", file));
  files["sources.json"] = Buffer.from(JSON.stringify(sources, null, 2) + "\n");
  files.SHA256SUMS = Buffer.from(Object.keys(files).sort().map(f => digest(files[f]) + "  " + f + "\n").join(""));
  const zip = Buffer.from(zipSync(files, { mtime: new Date(2000, 0, 1) }));
  return cached = { catalogs, zip };
}

module.exports = { packs, root, allowed, digest, verifiedCatalog, financialSources };
