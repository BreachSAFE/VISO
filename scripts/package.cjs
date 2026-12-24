// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { zipSync } = require("fflate");
const { version } = require("../package.json");
const { createHash } = require("node:crypto");
const { join, basename } = require("node:path");
const { viewerHTML, releaseNotices } = require("../src/build.cjs");
const { bundledCatalogs } = require("../src/bundled-catalogs.js");

// The tour must also work when downloaded without the source tree.
function standaloneTour() {
  const mime = { png: "image/png", svg: "image/svg+xml", woff2: "font/woff2" };
  const source = fs.readFileSync("docs/tutorials/viso-tour.html", "utf8");
  const tour = source.replace(/\.\.\/(?:\.\.\/src\/(?:fonts|brand)|images)\/[\w-]+\.(png|svg|woff2)/g,
    (file, ext) => {
      const data = fs.readFileSync(join("docs/tutorials", file)).toString("base64");
      return "data:" + mime[ext] + ";base64," + data;
    });
  assert.doesNotMatch(tour, /(?:src="|url\()(?!data:)/, "Tour includes an external file");
  return tour;
}

// Only distribute the named synthetic examples and an empty private evidence bundle.
// Never walk a working directory for assessments, local catalogs or packs.
async function main() {
  const html = fs.readFileSync("dist/index.html", "utf8");
  if (html !== (await viewerHTML())) throw Error("Expected a clean viewer build.");
  const json = html.match(/<script type="application\/json" id="payload">([\s\S]*?)<\/script>/);
  const payload = JSON.parse(json[1]);
  assert.deepEqual(payload.bundle, {});
  assert.deepEqual(payload.examples, {});
  assert.deepEqual(payload.library, JSON.parse(JSON.stringify(bundledCatalogs())));
  assert.equal(payload.library.length, 51);
  assert.equal(payload.library.filter(c => !c.historical).length, 46);
  assert.equal(payload.library.filter(c => c.sourceUrl).length, 37);

  const viewer = "BreachSAFE-Compliance-Viewer.html";
  const assets = new Map([
    [viewer, html],
    ["VISO-financial-OSCAL.zip", Buffer.from(payload.financialZip, "base64")],
  ]);
  for (const path of [
    "docs/tutorials/example.cdx.json",
    "docs/tutorials/example.sbom.json",
    "docs/tutorials/example-gap.cdx.json",
    "docs/tutorials/example-assessment.json",
    ...releaseNotices.map(([, file]) => file),
  ]) assets.set(basename(path), fs.readFileSync(path));

  assets.set("BreachSAFE-VISO-tour.html", standaloneTour());
  for (const [, file] of releaseNotices) {
    assert(payload.licenses.includes(assets.get(basename(file)).toString()), "Missing embedded " + file);
  }

  const portable = Object.fromEntries(Array.from(assets, ([name, data]) => [name, Buffer.from(data)]));
  assets.set("BreachSAFE-VISO-" + version + ".zip", zipSync(portable, { mtime: new Date(2000, 0, 1) }));
  if (process.argv.includes("--installers"))
    require("./installers.cjs")(assets, viewer, releaseNotices.map(([, path]) => basename(path)));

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
