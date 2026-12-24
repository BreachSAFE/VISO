// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Build time only. The browser never needs to retrieve a catalog or an import.
const groups = [
  ["AWS", require("./catalogs/aws.json"), "Validation reported 452 missing method properties. Manual review only."],
  ["ComplianceAsCode", require("./catalogs/fedora.json"), "Test data for ComplyTime. Manual review only."],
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
  for (const [collection, entries, notice] of groups) {
    for (const c of entries) {
      // Only the NIST indexer assigns the evidence reader's "source" path.
      if (c.source || !/^https:\/\/raw\.githubusercontent\.com\//.test(c.sourceUrl)
          || !/^[a-f0-9]{64}$/.test(c.sha256) || !c.controls.length) {
        throw Error("Invalid reference index in " + collection);
      }
      library.push({ ...c, collection, notice });
    }
  }
  return library;
}

function financialCatalogs() {
  const { readFileSync } = require("node:fs");
  const { join } = require("node:path");
  const { packs, verifiedCatalog } = require("./financial-catalogs.js");
  return packs.flatMap(({ name, collection, files }) => {
    const { repo, revision, catalogs } = require("./catalogs/" + name + ".json");
    return Object.entries(files).map(([key, file]) => {
      const ref = catalogs[key];
      const bytes = readFileSync(join(__dirname, "../docs/tutorials", file));
      const path = ref.file.split("/").map(encodeURIComponent).join("/");
      return { ...verifiedCatalog(bytes, ref), collection,
        notice: "BreachSAFE interpretation · Check applicability against the agency source.",
        sourceUrl: "https://github.com/" + repo + "/blob/" + revision + "/" + path };
    });
  });
}

function bundledCatalogs() {
  const { groups } = require("./catalog-groups.json");
  return catalogSources().map(c => {
    if (!groups[c.sha256]) throw Error("Refresh group metadata for " + c.short);
    return { ...c, groups: groups[c.sha256] };
  }).concat(financialCatalogs());
}

module.exports = { bundledCatalogs, catalogSources };
