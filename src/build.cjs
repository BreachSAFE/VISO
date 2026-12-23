const fs = require("node:fs");
const path = require("node:path");
const { bundledCatalogs } = require("./bundled-catalogs.js");
const Ajv = require("ajv");
const standalone = require("ajv/dist/standalone").default;
const addFormats = require("ajv-formats");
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
const b64 = (f) => fs.readFileSync(file(f)).toString("base64");
const notices = [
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
  ["NIST OSCAL 1.2.3 · Assessment Results schema", "notices/oscal.txt"],
  ["Ajv", "../node_modules/ajv/LICENSE"],
  ["Ajv formats", "../node_modules/ajv-formats/LICENSE"],
  ["Atkinson Hyperlegible Next", "notices/Atkinson-LICENSE.txt"],
  ["JetBrains Mono", "notices/JetBrains-LICENSE.txt"],
];
// Compile during the build. File imports never require eval, a network call or a CDN.
function validator() {
  const ajv = new Ajv({ strict: false, code: { source: true } });
  addFormats(ajv);
  const schema = JSON.parse(read("oscal_assessment-results_schema.json"));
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
    [LogoDiscord20, "BreachSAFE on Discord", "https://discord.gg/breachsafe"],
    [
      Book20,
      "BreachSAFE documentation",
      "https://github.com/BreachSAFE/BreachSAFE-Compliance-Viewer/tree/main/docs",
    ],
    [
      ContainerSoftware20,
      "BreachSAFE on Docker Hub",
      "https://hub.docker.com/r/breachsafe/qureddy",
    ],
    [
      LogoPython20,
      "QuReddy on TestPyPI",
      "https://test.pypi.org/project/breachsafe-qureddy/",
    ],
    [QBlochSphere24, "QDAY", "https://isitqday.com"],
    [null, "BreachSAFE home", "https://breachsafe.io"],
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
          glyph
            ? h(glyph, { "aria-hidden": "true" })
            : h("img", {
                alt: "",
                src:
                  "data:image/svg+xml;base64," +
                  b64("brand/platform-icon.svg"),
              })
        )
      )
    )
  );
}
async function viewerHTML(bundle = {}, extra = []) {
  const { indexCatalog } = require("./catalog.js");
  const library = [
    ...extra.map((f) => indexCatalog(JSON.parse(fs.readFileSync(f, "utf8")))),
    ...bundledCatalogs(),
  ];
  const seen = new Set();
  for (const c of library) {
    const key = JSON.stringify([c.uuid, c.version]);
    if (seen.has(key)) throw Error("Duplicate catalog and version: " + c.title);
    seen.add(key);
  }
  const licenses = notices
    .map(([title, src]) => title + "\n\n" + read(src))
    .join("\n\n");
  const parts = {
    VERSION: require("../package.json").version,
    COMMUNITY: await community(),
    STYLE: read("style.css"),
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
      read("review.js") +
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
      read("assess.js") +
      "\nrender()",
    DATA: JSON.stringify({ bundle, licenses, library }).replaceAll(
      "<",
      "\\u003c"
    ),
    ICON: b64("brand/icon-breachsafe.svg"),
    LOGO: b64("brand/breachsafe-on-light.svg"),
    NIGHT: b64("brand/breachsafe-on-dark.svg"),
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
    viewerHTML().then((html) => {
      fs.mkdirSync(file("../dist"), { recursive: true });
      fs.writeFileSync(file("../dist/index.html"), html);
      console.log("Built dist/index.html");
    });
  }
}
