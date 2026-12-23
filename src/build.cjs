const fs = require("node:fs");
const { createHash } = require("node:crypto");
const path = require("node:path");
const { bundledCatalogs } = require("./bundled-catalogs.js");
const Ajv = require("ajv");
const standalone = require("ajv/dist/standalone").default;
const addFormats = require("ajv-formats");
const { version, homepage } = require("../package.json");
const { h } = require("vue");
const { renderToString } = require("vue/server-renderer");
const {
  LogoGithub20,
  LogoLinkedin20,
  LogoDiscord20,
  Book20,
  ContainerSoftware20,
  LogoPython20,
  QBlochSphere24,
} = require("@carbon/icons-vue");
const file = (f) => path.join(__dirname, f);
const read = (f) => fs.readFileSync(file(f), "utf8");
const assert = require("node:assert/strict");
const hash = (data) => createHash("sha256").update(data).digest("hex");
const groupIndex = require("./catalog-groups.json");
const scfBindings = require("../policies/scf.json");
const { crosswalks, ...references } = require("../policies/references.json");
assert.equal(hash(JSON.stringify({ scfBindings, crosswalks })), groupIndex.rulesHash, "Refresh the verified review index");
const reviewPolicy = JSON.stringify({ rules: scfBindings, ...references }).replaceAll("<", "\\u003c");
const wasm = fs.readFileSync(file("../policies/inventory.wasm"));
const b64 = (f) => fs.readFileSync(file(f)).toString("base64");
const schema = JSON.parse(read("oscal_assessment-results_schema.json"));
const oscalVersion = schema.$id.match(/\/oscal\/(\d+\.\d+\.\d+)\//)?.[1];
if (!oscalVersion) throw Error("Missing version in OSCAL schema ID");
const notices = [
  ["OPA/Wasm SDK", "../node_modules/@open-policy-agent/opa-wasm/LICENSE"],
  ["OSCAL catalog sources and licenses", "notices/catalogs.txt"],
  ["Apache License 2.0 · community catalog structures", "../LICENSE.txt"],
  ["fflate · browser ZIP export", "../node_modules/fflate/LICENSE"],
  [
    "IBM Carbon icons · BreachSAFE community links",
    "../node_modules/@carbon/icons-vue/LICENSE",
  ],
  [
    "OSCAL Viewer · Easy Dynamics · fa21ffa · adapted local reference and observation readers",
    "notices/oscal-viewer.txt",
  ],
  [`NIST OSCAL ${oscalVersion} · Assessment Results schema`, "notices/oscal.txt"],
  ["Ajv", "../node_modules/ajv/LICENSE"],
  ["Ajv formats", "../node_modules/ajv-formats/LICENSE"],
  ["Atkinson Hyperlegible Next", "notices/Atkinson-LICENSE.txt"],
  ["Space Grotesk", "notices/SpaceGrotesk-LICENSE.txt"],
  ["JetBrains Mono", "notices/JetBrains-LICENSE.txt"],
];
// Compile during the build. File imports never require eval, a network call or a CDN.
function validator() {
  const ajv = new Ajv({ strict: false, code: { source: true } });
  addFormats(ajv);
  const source = standalone(ajv, ajv.compile(schema));
  const code = source.replaceAll('require("ajv-formats/dist/formats")', "fmt");
  if (code.includes("require("))
    throw Error("Unexpected runtime dependency in the OSCAL schema validator");
  const formats = read("../node_modules/ajv-formats/dist/formats.js");
  return `const validateOSCAL=(()=>{const module={exports:{}};const fmt={};((exports)=>{${formats}\n})(fmt);${code}\nreturn module.exports})();`;
}
// Render the Carbon icons once. The portable HTML needs no Vue runtime.
function community() {
  const links = [
    [
      LogoGithub20,
      "BreachSAFE on GitHub",
      "https://github.com/BreachSAFE/BreachSAFE-Compliance-Viewer",
    ],
    [
      LogoLinkedin20,
      "BreachSAFE on LinkedIn",
      "https://www.linkedin.com/company/breachsafe/",
    ],
    [LogoDiscord20, "BreachSAFE community", homepage],
    [
      Book20,
      "BreachSAFE documentation",
      "https://github.com/BreachSAFE/BreachSAFE-Compliance-Viewer/tree/main/docs",
    ],
    [
      ContainerSoftware20,
      "BreachSAFE on Docker Hub",
      "https://hub.docker.com/r/breachsafe/compliance-viewer",
    ],
    [
      LogoPython20,
      "QuReddy on TestPyPI",
      "https://test.pypi.org/project/breachsafe-qureddy/",
    ],
    [QBlochSphere24, "QDAY", "https://isitqday.com"],
  ];
  return renderToString(
    h(
      "div",
      {
        class: "community",
        role: "navigation",
        "aria-label": "BreachSAFE links",
      },
      links.map(([glyph, title, href]) =>
        h(
          "a",
          {
            href,
            title,
            "aria-label": title,
            target: "_blank",
            rel: "noopener noreferrer",
          },
          h(glyph, { "aria-hidden": "true" })
        )
      )
    )
  );
}
// Assess and Workbook have separate numbered instructions on the same page.
async function launchGuide() {
  const guide = read("../docs/how-to/new-launch.md");
  const [, label, section] = guide.split(/^## Learn → ([\w-]+)\s*$/m);
  const workbook = section?.split(/^## /m)[0];
  if (!workbook) throw Error("Missing Workbook guide");
  const steps = [...workbook.matchAll(
    /^\d+\. \*\*(.+?)\*\* (.+)$/gm
  )];
  if (!steps.length) throw Error("Missing numbered launch steps");
  const html = await renderToString(h("ol", steps.map(([, title, body]) =>
    h("li", [h("b", title), h("span", body)])
  )));
  return { WORKBOOK: label, STEPS: html };
}
function sample(name) {
  const bytes = fs.readFileSync(path.isAbsolute(name) ? name : file("../docs/tutorials/" + name));
  return { inventoryText: bytes.toString("utf8"), hash: hash(bytes) };
}
function viewerCatalogs(extra) {
  const { indexCatalog } = require("./catalog.js");
  const bundled = bundledCatalogs();
  const key = (c) => JSON.stringify([c.uuid, c.version]);
  const hashes = new Map();
  for (const c of bundled) {
    if (hashes.has(key(c))) throw Error("Duplicate catalog and version: " + c.title);
    hashes.set(key(c), c.sha256);
  }
  const local = [];
  for (const name of extra) {
    const bytes = fs.readFileSync(name);
    const c = indexCatalog(JSON.parse(bytes.toString("utf8")), { text: true });
    const id = key(c);
    const digest = hash(bytes);
    // Older private builds also supply bundled sources. Keep the verified
    // index (including its attribution and historical status) for exact copies.
    if (hashes.get(id) === digest) continue;
    if (hashes.has(id)) throw Error("Conflicting catalog and version: " + c.title);
    hashes.set(id, digest);
    local.push({ ...c, sha256: digest });
  }
  return [...local, ...bundled];
}
async function viewerHTML(bundle = {}, extra = [], starter) {
  const examples = {
    services: [sample("example-gap.cdx.json"), sample("example.cdx.json")],
    software: [sample("example.sbom.json")],
  };
  if (starter) {
    const source = sample(path.resolve(starter));
    const doc = JSON.parse(source.inventoryText);
    if (doc.bomFormat !== "CycloneDX" || !doc.metadata?.component?.name || !Array.isArray(doc.components))
      throw Error("Use a CycloneDX inventory with a named subject.");
    examples.starter = { ...source, filename: path.basename(starter) };
  }
  const library = viewerCatalogs(extra);
  const licenses = notices
    .map(([title, src]) => title + "\n\n" + read(src))
    .join("\n\n");
  const parts = {
    VERSION: version,
    ...await launchGuide(),
    WEBSITE: await renderToString(
      h(
        "a",
        { href: homepage, target: "_blank", rel: "noopener noreferrer" },
        new URL(homepage).hostname
      )
    ),
    COMMUNITY: await community(),
    PRODUCT: "BreachSAFE vCISO",
    STYLE: [read("layout.css"), read("style.css")].join("\n"),
    VALIDATE: validator(),
    APP:
      read("../node_modules/fflate/umd/index.js") +
      "\n;" +
      read("catalog.js") +
      "\n" +
      read("viewer.js") +
      "\n" +
      read("library.js") +
      "\n" +
      read("review-files.js") + "\n" + read("resume.js") +
      "\n" +
      "const reviewPolicy = " + reviewPolicy + ";\n" +
      read("review-context.js") + "\n" + read("review-summary.js") + "\n" + read("dashboard.js") + "\n" + read("review.js") +
      "\n" +
      read("scf.js") +
      "\n" +
      read("evidence-pack.js") +
      "\n" +
      read("learn.js") +
      "\n" +
      read("intake.js") +
      "\n" +
      read("compare.js") +
      "\n" +
      read("../node_modules/@open-policy-agent/opa-wasm/dist/opa-wasm-browser.js") +
      "\n;const policyBytes = " + JSON.stringify(wasm.toString("base64")) + ";\n" +
      "const policySha256 = " + JSON.stringify(hash(wasm)) + ";\n" +
      read("opa.js") + "\n" +
      read("assess.js") +
      "\n" + read("scope.js") + "\n" + read("start.js") +
      "\n" + read("launch.js") + "\nrender()",
    DATA: JSON.stringify({ reviewSources: groupIndex.reviewSources, bundle, licenses, library, examples, oscalVersion }).replaceAll(
      "<",
      "\\u003c"
    ),
    ICON: b64("brand/icon-breachsafe.svg"),
    LOGO: b64("brand/breachsafe-on-light.svg"),
    NIGHT: b64("brand/breachsafe-on-dark.svg"),
    DISPLAY: b64("fonts/space-grotesk.woff2"),
    FONT: b64("fonts/atkinson-hyperlegible-next.woff2"),
    MONO: b64("fonts/jetbrains-mono.woff2"),
  };
  return read("shell.html").replace(/@@([A-Z]+)@@/g, (_, key) => {
    if (!Object.hasOwn(parts, key)) throw Error("Missing template part " + key);
    return parts[key];
  });
}
// The standard build always starts with an empty evidence bundle.
module.exports = { viewerHTML };
if (require.main === module) {
  if (process.argv[2] === "--prepared") {
    const bundle = JSON.parse(fs.readFileSync(0, "utf8"));
    viewerHTML(bundle, process.argv.slice(3)).then((html) =>
      process.stdout.write(html)
    );
  } else {
    // Only an explicit local preview may carry a user-supplied inventory.
    const starter = process.argv[2] === "--preview" ? process.argv[3] : undefined;
    viewerHTML({}, [], starter).then((html) => {
      fs.mkdirSync(file("../dist"), { recursive: true });
      fs.writeFileSync(file("../dist/index.html"), html);
      console.log("Built dist/index.html");
    });
  }
}
