// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { join, basename } = require("node:path");
const { viewerHTML } = require("../src/build.cjs");
const { bundledCatalogs } = require("../src/bundled-catalogs.js");

// Only distribute the named synthetic examples and an empty private evidence bundle.
// Never walk a working directory for assessments, local catalogs or packs.
async function main() {
  const html = fs.readFileSync("dist/index.html", "utf8");
  if (html !== (await viewerHTML())) throw Error("Expected a clean viewer build.");
  const json = html.match(/<script type="application\/json" id="payload">([\s\S]*?)<\/script>/);
  const payload = JSON.parse(json[1]);
  assert.deepEqual(payload.bundle, {});
  function expectedSample(name) {
    const bytes = fs.readFileSync(join("docs/tutorials", name));
    return { inventoryText: bytes.toString("utf8"), hash: createHash("sha256").update(bytes).digest("hex") };
  }
  assert.deepEqual(payload.examples, {
    services: [expectedSample("example-gap.cdx.json"), expectedSample("example.cdx.json")],
    software: [expectedSample("example.sbom.json")],
  });
  assert.deepEqual(payload.library, JSON.parse(JSON.stringify(bundledCatalogs())));
  assert.equal(payload.library.length, 50);
  assert.equal(payload.library.filter(c => !c.historical).length, 45);
  assert.equal(payload.library.filter(c => c.sourceUrl).length, 36);

  const assets = new Map([["BreachSAFE-Compliance-Viewer.html", html]]);
  for (const path of [
    "docs/tutorials/example.cdx.json",
    "docs/tutorials/example.sbom.json",
    "docs/tutorials/example-gap.cdx.json",
    "docs/tutorials/example-assessment.json",
    "LICENSE.txt",
    "NOTICE",
  ]) assets.set(basename(path), fs.readFileSync(path));

  fs.mkdirSync("release", { recursive: true });
  for (const name of fs.readdirSync("release")) {
    if (!assets.has(name) && name !== "SHA256SUMS")
      throw Error("Unexpected file in release/. Use a clean output directory.");
  }
  const sums = [];
  for (const [name, content] of assets) {
    fs.writeFileSync(join("release", name), content);
    sums.push(createHash("sha256").update(content).digest("hex") + "  " + name);
  }
  fs.writeFileSync("release/SHA256SUMS", sums.join("\n") + "\n");
  console.log("Verified empty evidence bundle and " + payload.library.length + " reference indexes.");
}
main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
