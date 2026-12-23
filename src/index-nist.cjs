// Index the NIST release locally. No network access during a console build.
const { readFileSync, writeFileSync } = require("node:fs");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const path = require("node:path");
const { indexCatalog } = require("./catalog.js");
const release = path.resolve(process.argv[2]);
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
if (
  sha(readFileSync(release)) !==
  "649c0f8e764d7278e943d9ff4df55101e6cf46b6b61b78cffd219037286b4936"
)
  throw Error(
    "Expected the inner generated-content.zip from NIST OSCAL Content 1.6.0"
  );
const files = execFileSync("unzip", ["-Z1", release], { encoding: "utf8" })
  .split("\n")
  .filter(
    (name) => name.startsWith("nist.gov/") && name.endsWith("_catalog.json")
  )
  .sort();
const names = {
  "AI100-1": "NIST AI RMF 1.0",
  CSF: "NIST CSF 2.0",
  "SP800-171": "NIST SP 800-171 Rev. 3",
  "SP800-172": "NIST SP 800-172 Rev. 3",
  "SP800-218": "NIST SSDF · SP 800-218",
};
const catalogs = files.map((name) => {
  const bytes = execFileSync("unzip", ["-p", release, name], {
    maxBuffer: 64 * 1024 * 1024,
  });
  const doc = indexCatalog(JSON.parse(bytes));
  const family = name.split("/")[1],
    historical = name.includes("/rev4/"),
    baseline = name.match(/_(LOW|MODERATE|HIGH|PRIVACY)-baseline/)?.[1];
  const short =
    names[family] ||
    "NIST SP 800-53 Rev. " +
      (historical ? "4" : "5") +
      (baseline ? " · " + baseline : "");
  console.log(short, doc.version, doc.controls.length);
  return { ...doc, short, historical, source: name, sha256: sha(bytes) };
});
if (catalogs.length !== 14) throw Error("NIST catalog count changed");
writeFileSync(
  path.join(__dirname, "nist-index.json"),
  "[\n" + catalogs.map((c) => JSON.stringify(c)).join(",\n") + "\n]\n"
);
