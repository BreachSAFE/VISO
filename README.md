# BreachSAFE VISO

**Run a control assessment, inspect the evidence and hand off the work in one offline HTML file.**

[Download VISO 0.9.4-oss](https://github.com/BreachSAFE/VISO-OSS/releases/download/v0.9.4-oss/BreachSAFE-Compliance-Viewer.html) · [Run with Docker](#run-with-docker) · [Open the handbook](docs/README.md) · [Release notes](https://github.com/BreachSAFE/VISO-OSS/releases/tag/v0.9.4-oss)

[![Animated VISO tour through NCUA results, SCF export, NIST evidence and the combined dashboard](docs/images/viso-tour.webp)](docs/tutorials/three-frameworks.md)

[Download the interactive tour](https://github.com/BreachSAFE/VISO-OSS/releases/download/v0.9.4-oss/BreachSAFE-VISO-tour.html) · [Read the walkthrough with still images](docs/tutorials/three-frameworks.md)

**All 61 controls reviewed. Why are 59 still open?** In the fictional credit union review above, two controls satisfied the reviewer, 58 need more evidence and one failed. Open **Remediation → Overdue** to find the incident reporting gap, the person responsible and the deadline.

Try the same workflow with **46 active catalogs and baselines**. Start with a question and a document, bring a CycloneDX inventory, or inspect existing OSCAL results. VISO runs in your browser without an account, application server or database.

```text
                    B R E A C H S A F E   /   V I S O

    FRAMEWORK          REVIEW                       HANDOFF
    ----------         ------                       -------
    NCUA Part 748  --+
    SCF 2026.4     --+--> Control + evidence --+--> Decision + rationale
    NIST CSF 2.0   --+           ^             |         |
                                 |             |         +--> Owner + due date
    Files + workpapers ----------+             |
                                               +--> Saved assessment ZIP
    CycloneDX SBOM / CBOM                        (reopen decisions and files)
             |
             +--> OPA / Wasm --> Field checks ----> OSCAL results ZIP
                                                    (five linked documents)
```

A passing inventory check answers a narrow question. A file can list a cipher suite while the service still accepts a weaker one. A reviewer can request the deployed configuration, name the owner and keep the control open until the evidence supports a decision.

[Architecture](docs/reference/compliance-viewer.md) · [Evidence rules](docs/reference/evidence-rules.md) · [Trace a finding](docs/explanation/assessment-trace.md) · [Verify an export](docs/how-to/verify-exports.md) · [Limits](docs/reference/limitations.md)

## Contents

1. [Quick start](#quick-start)
2. [Compare two sources](#compare-two-sources)
3. [Review](#review)
4. [Apply a framework](#apply-a-framework)
5. [Prepare a private, portable copy](#prepare-a-private-portable-copy)
6. [Run with Docker](#run-with-docker)
7. [Development](#development)

## Quick start

Download [BreachSAFE-Compliance-Viewer.html for v0.9.4-oss](https://github.com/BreachSAFE/VISO-OSS/releases/download/v0.9.4-oss/BreachSAFE-Compliance-Viewer.html) and open it in your browser, or [run VISO with Docker](#run-with-docker). The [release assets](https://github.com/BreachSAFE/VISO-OSS/releases/tag/v0.9.4-oss) include separate practice files.

1. In **New assessment**, choose a framework and controls. Confirm the subject and assessment name. Both are required.
2. Add any inventory or supporting files you have, then choose **Start assessment**. You can also start empty and attach evidence during review.
3. In **Controls**, filter the table by group or review status. Record your decision and rationale. Use **Save & Next** to continue in the filtered order.
4. In **Remediation**, check **Overdue** and **Unassigned**. Open a control to set an owner and due date.
5. Open **Results** to see the decisions and evidence checks across the full scope. [Export the review](docs/how-to/verify-exports.md) before leaving the tab.

**Dashboard** lists the assessments you started or resumed in this tab. Choose an assessment to see its summary, or select its open count to see the remediation queue. Save each assessment you need before reloading.

[How the sections map to OSCAL](docs/reference/assessment-workflow.md) explains what the counts and group markers mean. To read existing results, drop the JSON into **Add evidence**. To check an inventory independently, select **Inventory checks only**.

Choose **OSCAL** for practice examples. To try a full assessment, download an example inventory below and add it under **New**.

| Open | What you get |
| --- | --- |
| [CycloneDX CBOM](docs/tutorials/example.cdx.json) | Cryptographic asset identity and recorded TLS fields |
| [CycloneDX SBOM](docs/tutorials/example.sbom.json) | Software names, references and version coverage |
| [OSCAL Assessment Results](docs/tutorials/example-assessment.json) | Existing findings and their linked observations |
| OSCAL catalog or resolved profile in catalog form | Read-only control details in Catalogs |

This build includes **46 selectable catalogs and baselines** plus **five historical references**. Open **Catalogs** to find **SCF 2026.4** and its 275 mapped references. NCUA Part 748, its cybersecurity selection and FFIEC Information Security support manual review. The [source register](docs/reference/oscal-sources.md) lists all collections, including AWS Security Hub and CUSP Fedora test data. Customer inventories, saved assessments and evidence packs stay outside the standard build.

## Compare two sources

Choose **Compare**. If a comparison is already open, choose **Open files**. Put [the incomplete inventory](docs/tutorials/example-gap.cdx.json) in **File 1** and [the complete example](docs/tutorials/example.cdx.json) in **File 2**. Comparison starts when both are ready. Select **NIST CSF 2.0**. Four checks cover two outcomes. One inventory lacks recorded cipher suites. The initial count of manual reviews is zero.

Select either inventory name to replace that side, or use the arrows to swap columns. **Open files** also accepts two Assessment Results files. A report and a raw inventory require different workflows. The standalone app reads files and prepared copies. It has no access to an enterprise inventory database.

## Review

The viewer opens in dark mode. Use the sun icon at the top right to switch to light mode.

Open **Evidence** to search and preview files, inspect inventory mappings and link files to controls. To document a control, choose **Add evidence**, select files and click **Save & Exit**. For a review started with **New**, choose **Export → Save assessment (.zip)** on Controls, Evidence, Remediation or Results. Keep the ZIP private. It includes the original inventory, if supplied, and all saved attachments in scope. To continue, open **New assessment → Open saved assessment** and confirm **Resume assessment**. In Compare, use **Review with evidence (.zip)** to keep decisions and files. [Verify the download](docs/how-to/verify-exports.md#keep-the-files-behind-a-decision).

**Export → Download evidence pack** retrieves the original unsigned `.epack` in a prepared copy. In a framework review, choose the source and saved report. The pack preserves the original bytes. Export the current framework evidence and manual decisions separately. The download appears only for sources with an attached pack.

Drop one or two OSCAL 1.2.3 Assessment Results JSON files, up to 20 MiB each. The browser checks the NIST JSON schema and leaves remote references unopened. Choose a target to inspect its findings, linked observations and the status of any linked risks. Return to the open reports from **Dashboard → Imported reports**. For imported reports, **Results** and **Compare** show the [OSCAL target outcome](https://pages.nist.gov/OSCAL-Reference/models/v1.2.3/assessment-results/json-reference/) as **Satisfied** or **Not satisfied**. In **Results**, combine the outcome with **Severity** and search to narrow the findings. Severity appears only when the report supplies it. Compare matches imported findings by OSCAL target type and ID. Inventory reports use rule IDs. Check the version, scope and subject before interpreting a difference. An absent record stays unassessed.

The reviewer can download the selected source file, save the individual finding rows as CSV or print to PDF. VISO checks supplied inventories with an embedded OPA policy. It does not scan the system. Schema validation checks the file structure. Reviewers judge whether the evidence supports the conclusion.

[Compliance administration](docs/explanation/compliance-administration.md) describes the local review workflow and the planned Enterprise capabilities.

## Apply a framework

[Trace a control from baseline to evidence](docs/explanation/assessment-trace.md) walks through the rule code, local assessment objectives and exported documents.

Open **Catalogs** to browse current or historical entries. Choose a catalog and open a control to read its requirements and assessment methods. Browsing leaves the active assessment unchanged.

Choose **New assessment** on a current catalog to start with that framework. To change the framework for an existing assessment, use its framework selector. In Compare, each source has its own decision, reviewer and rationale. Use **Export → Review draft JSON** to keep your work before reloading. Drafts are in-memory notes. They do not alter OSCAL results or generate a new signed assessment.

The viewer bundles 51 searchable catalog indexes. The 46 active indexes also carry [review instructions](docs/reference/assessment-workflow.md#read-a-control) for offline use. Open a control to see its source statement, parameters, objectives and suggested methods where available. SCF 2026.4 and seven NIST selections have automatic inventory links. The additional collections support manual review. Community interpretations, drafts and archived material are labeled. Find publisher links, verification guidance and rebuild commands in the [catalog register](docs/reference/oscal-sources.md).

**Import catalogs** accepts multiple local OSCAL JSON catalogs or profiles already resolved to catalogs. This is structural indexing only. The browser leaves external references closed. It does not validate the full catalog model, execute imported rules or persist imports.

Field checks run locally when you add or reopen an inventory. Saving a decision updates progress and remediation immediately. To repeat the field checks in a framework review, select the framework, expand **Across catalogs** and choose **Rerun inventory checks**. The framework selector shows checks per file and linked controls per catalog. Standalone inventory results offer **Reassess** or **Reassess all**. The draft includes each linked check, rule version, run time and source digest alongside any reviewer decision.

Selecting a saved PQC, PCI DSS or NTIA report leaves the original report and evidence pack intact. **Reassess all** there opens the CBOM coverage summary. The browser has no sbom-tools runtime. When only OSCAL results are loaded, choose **Open files** to supply an inventory.

| Catalog | Asset identity | TLS inventory |
| --- | --- | --- |
| NIST CSF 2.0 (106 active outcomes) | ID.AM-02 | PR.DS-02 |
| NIST SP 800-53 Rev. 5, full catalog and Low, Moderate and High baselines | CM-8 | SC-13 |
| NIST SP 800-171 Rev. 3 | 03.04.10 | 03.13.11 |
| NIST SP 800-172 Rev. 3 | 03.04.03E | No link |
| Bundled SCF 2026.4 development copy | AST-04 | CRY-04 |
| Local SCF 2026.4 cryptographic preview | Outside profile | CRY-04 |

Both supported SCF copies also link tool attribution, subject associations, certificate dates and protocol records to QTS-07, QTS-07.1, QTS-07.2 and TDA-21.1 respectively. Approval and enforcement require separate records.

These are BreachSAFE evidence links. A field check cannot establish whether protection is enforced or inventories are maintained. The NIST indexes use the recorded catalog revision and active baseline controls. The Privacy baseline, AI RMF and SSDF currently have no linked checks. The SCF copies are selected by UUID and version. These identifiers do not authenticate the source. A crosswalk never grants credit. Other catalogs support manual review. Review [SCF terms](https://securecontrolsframework.com/terms-and-conditions) before redistributing this local build.

## Prepare a private, portable copy

A prepared copy includes **all** evidence from both input sets. Only distribute it to people authorized to receive every file. Work outside the checkout with trusted, locally generated inputs. The helper requires Python 3, Node, the installed build dependencies and the Go `epack-core` CLI on PATH. It verifies integrity only, not signer identity.

Each source has three BreachSAFE packs, one per sbom-tools 0.4.0 profile (PQC readiness, PCI DSS 6.3.2 inventory and NTIA). Each pack has a manifest and these nine files under `artifacts/crysp/`.

- `source.cdx.json` is the saved CycloneDX 1.7 inventory.
- `sbom-tools.json` and `sbom-tools.oscal.json` preserve the original reports. The inventory run can contain both PCI DSS and NTIA.
- `assessment-results.json`, `assessment-plan.json`, `ssp.json`, `profile.json` and `catalog.json` are the linked local copy for the selected profile. The plan and rule index were reconstructed for viewing because the original export references a plan URN. Validate the linked copies with OSCAL CLI before packing.
- `report.pdf` is the prepared summary for that profile.

From this directory run the following with a fresh output name.

```sh
python3 src/prepare.py /private/path/viewer.html \
  --first a/pqc.epack a/pci.epack a/ntia.epack \
  --second b/pqc.epack b/pci.epack b/ntia.epack
```

Optionally append one or more `--catalog /path/to/catalog.json` arguments to embed local reference indexes in that private copy. If a supplied catalog repeats a bundled UUID and version, an exact SHA-256 match keeps the bundled attribution and historical status. A different digest stops the build. The helper checks the CBOM digest against the JSON report, enforces the five relative references, compares selected findings with the original OSCAL export, and embeds the supplied packs and PDFs unchanged. The separate OSCAL ZIP includes only the five linked documents, with the Assessment Results file at its root. A single imported file cannot reproduce a full evidence pack.

## Run with Docker

Use Docker Hub for the public image. Access to GitHub Packages depends on your repository permissions. Both commands bind VISO to [127.0.0.1:5180](http://127.0.0.1:5180) and check the registry for the versioned image on every launch.

**Docker Hub**

```sh
docker run --rm --pull=always --read-only --cap-drop=ALL --security-opt=no-new-privileges \
  -p 127.0.0.1:5180:8080 breachsafe/compliance-viewer:0.9.4-oss
```

**GitHub Container Registry**

```sh
docker run --rm --pull=always --read-only --cap-drop=ALL --security-opt=no-new-privileges \
  -p 127.0.0.1:5180:8080 ghcr.io/breachsafe/viso-oss:0.9.4-oss
```

To build from source, run these commands from the repository root. The build checks 51 reference indexes and verifies that the HTML contains no preloaded assessments or sample inventories.

```sh
version=$(node -p "require('./package.json').version")
image="breachsafe/compliance-viewer:$version"
docker build --label "org.opencontainers.image.version=$version" -t "$image" .
docker run --rm --read-only --cap-drop=ALL --security-opt=no-new-privileges -p 127.0.0.1:5180:8080 "$image"
```

Open [VISO](http://127.0.0.1:5180). The container serves one HTML file as an unprivileged user. Your browser reads the files you choose and creates downloads locally. No volume mount or `epack-core` installation is needed. Save drafts before closing the tab. Stop the server with Ctrl+C.

## Development

For a local walkthrough, `npm run build -- --demo` writes `dist/demo.html` with a labeled sample CBOM and editable demo reviewer and rationale values. Decisions still require a selection. The standard build and release package leave these fields blank for new decisions.

Use Node.js 24 or later, npm and the [OPA 1.23.3 compiler](https://github.com/open-policy-agent/opa/releases/tag/v1.23.3) on PATH. The build embeds the compiled Rego policy in the HTML. Docker supplies the compiler in the build stage. The browser evaluates the policy in memory.

```sh
npm ci --ignore-scripts
npm run build
npx playwright install chromium firefox webkit
npm test
npm run package
```

Open `dist/index.html` directly or use `npm start` for a loopback preview with Python 3. Tests exercise the file directly in Chromium, Firefox and WebKit. Packaging checks the empty payload and the complete reference index against the build inputs. It writes the HTML, synthetic samples, notices and SHA-256 checksums to `release/`. Only publish this clean output. Host applications can consume the latest published HTML without installing the source or including a browser runtime dependency.

The [source tree](docs/reference/compliance-viewer.md) and [walkthrough](docs/explanation/cbom-to-oscal.md) document the boundaries of the assessment.

Application files marked [PolyForm Noncommercial 1.0.0](LICENSES/PolyForm-Noncommercial-1.0.0.txt) carry those terms. The [original license](LICENSE.txt) and the [catalog terms](src/notices/catalogs.txt) cover their respective materials.

The [NIST OSCAL 1.2.3 schema](https://github.com/usnistgov/OSCAL/releases/tag/v1.2.3) is pinned locally. Its SHA-256 is `4034e2032332dbf597e59e0646ec16c2c31df992962490371e91f47b219ff42c`. Local document traversal is adapted from [Easy Dynamics OSCAL Viewer](https://github.com/EasyDynamics/oscal-viewer/tree/fa21ffadc8ba5f3f7593ea3608a0af5f6c48a3b8). The BreachSAFE helmet and wordmarks come from the common brand repository at `697df7d`. See [NOTICE](NOTICE), [src/notices](src/notices) and **About & licenses** for attribution.
