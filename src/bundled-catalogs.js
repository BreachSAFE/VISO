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

function bundledCatalogs() {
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

module.exports = { bundledCatalogs };
