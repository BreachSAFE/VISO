# BreachSAFE VISO reference

The viewer runs as one portable HTML file. It uses the browser File API and Web Crypto to read and identify inventories, then creates linked OSCAL documents locally. Compare shows two inventories or two reports. The release contains no saved assessments. The standard viewer opens **New assessment** with a removable sample inventory. Prepared copies open their saved reports. **Learn → workbook-old** keeps practice decisions separate from real assessments. The workbook guide comes from [Get started](../how-to/new-launch.md) at build time.

## Contents

1. [Inputs and outputs](#inputs-and-outputs)
2. [Technology stack](#technology-stack)
3. [Source tree](#source-tree)
4. [Verification boundaries](#verification-boundaries)

## Inputs and outputs

| Action | Input | Result |
| --- | --- | --- |
| Start assessment | Active framework and subject, optional name and CycloneDX 1.7 inventory | Independent review ID. Evidence checks run where the framework and inventory support them. Manual decisions and attachments stay in the review draft and evidence ZIP |
| workbook-old | Included practice data or a local test file | Separate sources, catalog selection, review decisions and attachments in the current tab |
| Choose or drop files | One or two CycloneDX 1.7 JSON inventories up to 20 MiB each | Field checks, local OSCAL bundle and evidence mappings |
| Choose or drop files | One or two OSCAL 1.2.3 Assessment Results JSON files, up to 20 MiB each | Schema check, finding detail, source JSON, CSV, print or save as PDF |
| Compare | Two reports | Rule ID or control target alignment, with missing results visible |
| Frameworks | 43 selectable indexes, five historical references and local catalog JSON up to 100 MiB per file | Searchable IDs, labels and any supported SCF references |
| Apply catalog | A selected source and an active catalog | Manual decisions by source and control. Export JSON for the draft or a review ZIP for the draft and attachments |
| Prepared evidence export | A private HTML copy assembled with existing packs | Original .epack, prepared PDF, linked OSCAL ZIP, individual JSON and CSV |

**Import catalogs** accepts a resolved profile expressed as an OSCAL catalog. A profile containing unresolved imports alone does not supply control definitions. The library indexes data structurally. It does not validate the full catalog model. Historical catalogs are for reference. CSF has 106 active outcomes after removing categories and withdrawn entries from the 219 indexed nodes.

## Technology stack

| Boundary | Technology | Responsibility |
| --- | --- | --- |
| Build assets | Vue 3 server rendering and Carbon icons | Render community icons at build time. The browser needs no Vue runtime |
| Packaging | fflate | Compress the five linked OSCAL documents |
| Browser | HTML, CSS, JavaScript, native File and Blob APIs | Local import, search, comparison, review, downloads and print |
| Build | Node.js, Ajv 8.20.0, ajv-formats 3.0.1 | Compile the [NIST OSCAL 1.2.3 schema](https://github.com/usnistgov/OSCAL/releases/tag/v1.2.3) into the page |
| Reference data | [SCF, NIST, AWS, ComplianceAsCode, Australian, German and community collections](oscal-sources.md) | Versioned catalog and resolved baseline indexes |
| Optional preparation | Python 3, Node.js, Go epack-core 0.14.3 | Verify trusted prepared packs and embed their original bytes |
| External evaluation used in the examples | CycloneDX 1.7 CBOM, sbom-tools 0.4.0, OSCAL CLI 3.2.0 | Evaluate a saved file and check linked OSCAL documents |
| Separate policy experiment | Lula 0.16.0, embedded OPA, Rego | Evaluate a narrow inventory evidence rule |
| Tests | Playwright | Chromium, Firefox and WebKit viewer tests |

No database, scanner, policy server or Go executable runs inside the HTML. The standard build includes the SCF 2026.4 reference index. Customer evidence stays outside the build.

The build embeds the [BreachSAFE website](https://breachsafe.io/) typefaces for offline use. Space Grotesk is for headings, Atkinson Hyperlegible Next for body text and JetBrains Mono for identifiers. The [display font](https://breachsafe.io/fonts/space-237858b39a32779d-s.p.2cyn07wtgehh0.woff2) and its [license](../../src/notices/SpaceGrotesk-LICENSE.txt) ship with the viewer.

## Source tree

```text
breachsafe-compliance-viewer/
├── src/
│   ├── build.cjs                          compiler and packaging
│   ├── shell.html, viewer.js               navigation, shared tiles and report reader
│   ├── layout.css, style.css              shared theme, indicators and page styles
│   ├── dashboard.js                       assessment list, archive and remediation
│   ├── review-summary.js                  control state, progress and summary
│   ├── launch.js, start.js                 workbook state and assessment setup
│   ├── review-files.js, resume.js          attachments, ZIP export and reopening
│   ├── intake.js, compare.js               file detection and source selection
│   ├── catalog.js, library.js, review.js   controls and draft decisions
│   ├── assess.js, scf.js                   evidence checks and OSCAL output
│   ├── index-nist.cjs, nist-index.json     NIST extraction and index
│   ├── bundled-catalogs.js, catalogs/      approved offline collections
│   ├── oscal_assessment-results_schema.json
│   ├── evidence-pack.js                    original pack selection and downloads
│   ├── prepare.py                          private evidence preparation
│   ├── brand/, fonts/                      embedded assets
│   └── notices/                            upstream acknowledgments
├── scripts/index-catalogs.py               audited catalog regeneration
├── scripts/package.cjs                     clean release verification
├── docs/                                   guides and synthetic examples
└── tests/compliance.spec.js                browser regression tests
```

## Verification boundaries

The browser checks JSON structure and leaves external references closed. A standard imported report cannot recreate the original CBOM, evidence pack or missing plan. A draft records the reviewer’s decision independently of the source findings.

A prepared .epack contains a manifest and nine artifacts. Five are the linked results, plan, SSP, profile and catalog. Four are the source CBOM, two original tool reports and the PDF. The OSCAL ZIP contains just the five linked documents. The private HTML holds both source sets in full, including files hidden by filters. Anyone who receives the HTML can access them.

[Build and preparation instructions](../../README.md) · [Assessment design](../explanation/cbom-to-oscal.md)

[Reference](README.md) · [Documentation](../README.md)
