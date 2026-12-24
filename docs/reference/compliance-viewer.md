# BreachSAFE VISO reference

The standard download opens **New assessment** with an empty evidence list. Choose your task below. A [demo build](../how-to/build.md) can preload a sample inventory. A [private prepared copy](../how-to/prepare-private-copy.md) opens its own saved reports.

## Table of contents

1. [What can I do with each file?](#what-can-i-do-with-each-file)
2. [Catalogs and baselines](#catalogs-and-baselines)
3. [Implementation references](#implementation-references)

[Architecture and source map](../../ARCHITECTURE.md) · [Build and test](../how-to/build.md) · [File contracts and limits](oscal-models.md)

## What can I do with each file?

| Task | Input | Result |
| --- | --- | --- |
| Start a review | Framework, scope, subject and assessment name | Independent review ID. Attachments and an inventory are optional. |
| Attach evidence | PDFs, screenshots, ordinary ZIPs and other supporting files | Files can be linked to multiple controls. A reviewer supplies the decision. |
| Evaluate inventory fields | CycloneDX 1.7 JSON | Applicable local checks and a [five-document OSCAL ZIP](oscal-models.md#exported-references) |
| Read a report | OSCAL 1.2.3 Assessment Results JSON | Schema check, findings, observations, source JSON, CSV and print |
| Compare | Two inventories or two results | Side-by-side findings. Missing results remain visible. |
| Browse controls | Bundled indexes or imported catalog JSON | Searchable IDs, labels, control details and available mappings |
| Reopen a review | Unmodified **Save assessment** ZIP and the same catalog | Restored scope, decisions, owners and attachments. Inventory checks run again. |

See [export contracts](../../ARCHITECTURE.md#export-contracts) for the distinction between assessment ZIPs, comparison ZIPs, OSCAL ZIPs and original packs in private copies.

## Catalogs and baselines

**Import catalogs** accepts a resolved profile expressed as an OSCAL catalog. A profile containing unresolved imports alone does not supply control definitions. The library indexes data structurally. It does not validate the full catalog model. Historical catalogs are for reference. CSF has 106 active outcomes after removing categories and withdrawn entries from the 219 indexed nodes.

## Implementation references

The [NIST OSCAL 1.2.3 Assessment Results schema](https://github.com/usnistgov/OSCAL/releases/tag/v1.2.3) is [pinned locally](../../src/oscal_assessment-results_schema.json) with SHA-256 `4034e2032332dbf597e59e0646ec16c2c31df992962490371e91f47b219ff42c`. Local document traversal is adapted from [Easy Dynamics OSCAL Viewer](https://github.com/EasyDynamics/oscal-viewer/tree/fa21ffadc8ba5f3f7593ea3608a0af5f6c48a3b8). The BreachSAFE helmet and wordmarks come from the common brand repository at `697df7d`. See [NOTICE](../../NOTICE), [third-party notices](../../src/notices) and **About & licenses** for attribution.

The build embeds the [BreachSAFE website](https://breachsafe.io/) typefaces for offline use. Space Grotesk is for headings, Atkinson Hyperlegible Next for body text and JetBrains Mono for identifiers. The [display font](https://breachsafe.io/fonts/space-237858b39a32779d-s.p.2cyn07wtgehh0.woff2) and its [license](../../src/notices/SpaceGrotesk-LICENSE.txt) ship with the viewer.

[Reference](README.md) · [Documentation](../README.md)
