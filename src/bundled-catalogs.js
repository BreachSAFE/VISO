// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Build time only. The browser never needs to retrieve a catalog or an import.
const groups = [
  ["AWS", require("./catalogs/aws.json")],
  ["ComplianceAsCode", require("./catalogs/fedora.json")],
  ["Australia · ISM", require("./catalogs/ism.json")],
  ["Germany · BSI", require("./catalogs/bsi.json")],
  ["Australia · E4EIT", require("./catalogs/e4eit.json")],
  ["Community", require("./catalogs/community.json")],
];

function catalogSources() {
  const [scf] = require("./catalogs/scf.json");
  if (scf.source || scf.sourceUrl !== "https://securecontrolsframework.com/"
      || !/^[a-f0-9]{64}$/.test(scf.sha256) || scf.controls.length !== 1606
      || scf.refs.length !== 275) {
    throw Error("Invalid SCF 2026.4 reference index");
  }
  const library = [
    { ...scf, collection: "Secure Controls Framework" },
    ...require("./nist-index.json"),
  ];
  for (const [collection, entries] of groups) {
    for (const c of entries) {
      // Only the NIST indexer assigns the evidence reader's "source" path.
      if (c.source || !/^https:\/\/raw\.githubusercontent\.com\//.test(c.sourceUrl)
          || !/^[a-f0-9]{64}$/.test(c.sha256) || !c.controls.length) {
        throw Error("Invalid reference index in " + collection);
      }
      library.push({ ...c, collection });
    }
  }
  return library;
}

// Build the two manual NCUA selections from the exact offline files in the pack.
function ncuaCatalogs() {
  const { readFileSync } = require("node:fs");
  const { createHash } = require("node:crypto");
  const { join } = require("node:path");
  const { indexCatalog } = require("./catalog.js");
  const { repo, revision, catalogs } = require("./catalogs/ncua.json");
  return [[catalogs.full, "ncua-part-748.json"], [catalogs.cyber, "ncua-cyber.json"]].map(([ref, file]) => {
    const bytes = readFileSync(join(__dirname, "../docs/tutorials", file));
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== ref.sha256) throw Error("Unexpected NCUA catalog digest for " + file);
    const catalog = indexCatalog(JSON.parse(bytes), { text: true });
    if (catalog.controls.length !== ref.controls) throw Error("Unexpected NCUA scope for " + file);
    const path = ref.file.split("/").map(encodeURIComponent).join("/");
    return { ...catalog, sha256, collection: "NCUA · Credit unions",
      sourceUrl: "https://github.com/" + repo + "/blob/" + revision + "/" + path };
  });
}

function bundledCatalogs() {
  const { groups } = require("./catalog-groups.json");
  return catalogSources().map(c => {
    if (!groups[c.sha256]) throw Error("Refresh group metadata for " + c.short);
    return { ...c, groups: groups[c.sha256] };
  }).concat(ncuaCatalogs());
}

module.exports = { bundledCatalogs, catalogSources };
