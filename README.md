# BreachSAFE VISO

Check a CycloneDX inventory, review OSCAL findings and compare two files in one offline browser app. Open the HTML directly on your device. The standard build opens **New assessment** with SCF 2026.4 and a sample CBOM. Replace or remove the sample before reviewing your own system. The app needs no server or database.

[Documentation](docs/README.md) · [Learn OSCAL](docs/explanation/oscal-overview.md) · [Releases](https://github.com/BreachSAFE/BreachSAFE-Compliance-Viewer/releases) · [First review](docs/tutorials/compliance-viewer.md) · [Inventory checks](docs/how-to/assess-cbom.md) · [Architecture](docs/reference/compliance-viewer.md) · [Trace a finding](docs/explanation/assessment-trace.md)

![Two sample inventories with one gap across four checks and two linked outcomes](docs/images/compliance-viewer-compare.png)

## Contents

1. [Quick start](#quick-start)
2. [Compare two sources](#compare-two-sources)
3. [Review](#review)
4. [Apply a framework](#apply-a-framework)
5. [Prepare a private, portable copy](#prepare-a-private-portable-copy)
6. [Run with Docker](#run-with-docker)
7. [Development](#development)

## Quick start

1. Choose **Start assessment** to explore the SCF sample. For your own review, use **Dashboard → OSCAL frameworks** to choose a framework. Set the scope and subject, then replace the sample or **Remove** it for a manual review.
2. In **Controls**, search by ID or title. Open a control to record your decision, reviewer and rationale.
3. Open **Remediation** to assign follow-up. Filter by **All open**, **Not satisfied**, **Needs evidence** or **Unassigned**.
4. In **Summary**, select a decision count to open matching **Controls**. [Export the review](docs/how-to/verify-exports.md) before leaving the tab.

[How the sections map to OSCAL](docs/reference/assessment-workflow.md) explains what the counts and group markers mean. Drop saved results into **Evidence** on the setup form. To check an inventory independently, select **Inventory checks only**.

For guided practice, choose **Learn → Workbook-old**. Its files and decisions stay separate from assessments. [Get started](docs/how-to/new-launch.md) explains both paths.

| Open | What you get |
| --- | --- |
| [CycloneDX CBOM](docs/tutorials/example.cdx.json) | Cryptographic asset identity and recorded TLS fields |
| [CycloneDX SBOM](docs/tutorials/example.sbom.json) | Software names, references and version coverage |
| [OSCAL Assessment Results](docs/tutorials/example-assessment.json) | Existing findings and their linked observations |
| OSCAL catalog or resolved profile in catalog form | Controls in Frameworks, ready to apply |

Both NCUA Part 748 selections ship offline. In **New assessment**, choose the full 61-item catalog or the 42-item cybersecurity selection. Each review starts unassessed. See the [source pack and audit](https://github.com/BreachSAFE/breachsafe-oscal-ncua).

For financial institutions, [FFIEC Information Security](docs/tutorials/README.md#review-ffiec-information-security) includes all 79 examination procedures from Appendix A. Reviewers select applicable procedures and check evidence manually.

This build includes **46 selectable catalogs and baselines** plus **five historical references**. Open **Frameworks** to find **SCF 2026.4** and its 275 mapped references. The [source register](docs/reference/oscal-sources.md) lists all collections, including AWS Security Hub and CUSP Fedora test data. Customer inventories, saved assessments and evidence packs stay outside the standard build.

## Compare two sources

Choose **Analysis → Compare**. Put [the incomplete inventory](docs/tutorials/example-gap.cdx.json) in **File 1** and [the complete example](docs/tutorials/example.cdx.json) in **File 2**. Comparison starts when both are ready. Select **NIST CSF 2.0**. Four checks cover two outcomes. One inventory lacks recorded cipher suites. The initial count of manual reviews is zero.

Select either inventory name to replace that side, or use the arrows to swap columns. **Open files** also accepts two Assessment Results files. A report and a raw inventory require different workflows. The standalone app reads files and prepared copies. It has no access to an enterprise inventory database.

## Review

The viewer opens in dark mode. Choose the sun icon for **Light mode**.

Open a control, drop files on **Evidence** and choose **Save review**. Choose **Summary → Export → Review with evidence (.zip)** to keep the decision and files. [Verify the download](docs/how-to/verify-exports.md#keep-the-files-behind-a-decision).

**Export → Download evidence pack** retrieves the original unsigned `.epack` in a prepared copy. In a framework review, choose the source and saved report. The pack preserves the original bytes. Export the current framework evidence and manual decisions separately. The button explains when a source has no attached pack.

Drop one or two OSCAL 1.2.3 Assessment Results JSON files, up to 20 MiB each. The browser checks the NIST JSON schema and leaves remote references unopened. Choose a rule to inspect its findings and linked observations. Compare aligns rule IDs or control target IDs. Check the version, scope and subject before interpreting a difference. An absent record stays unassessed.

The reviewer can download the selected source file, save the individual finding rows as CSV or print to PDF. Inventory checks run locally in OPA WebAssembly. The viewer never scans the target or asserts organizational compliance. Schema validity says nothing about evidence quality.

[Compliance administration](docs/explanation/compliance-administration.md) describes the local review workflow and the planned Enterprise capabilities.

## Apply a framework

[Trace a control from baseline to evidence](docs/explanation/assessment-trace.md) walks through the rule code, local assessment objectives and exported documents.

Use **Select framework** to search by name or linked control ID. To inspect a catalog first, open **Frameworks**. Check **Source details** before choosing **Apply catalog**. A row opens its scoped review. In Compare, each source has its own decision, reviewer and rationale. Use **Summary → Export → Review draft JSON** before reloading. Drafts are in-memory notes. They do not alter OSCAL results or generate a new signed assessment.

The viewer bundles 51 searchable catalog indexes. The 46 active indexes also carry [review instructions](docs/reference/assessment-workflow.md#read-a-control) for offline use. Open a control to see its source statement, parameters, objectives and suggested methods where available. SCF 2026.4 and seven NIST selections have automatic inventory links. The additional collections support manual review. Community interpretations, drafts and archived material are labeled. Find publisher links, verification guidance and rebuild commands in the [catalog register](docs/reference/oscal-sources.md).

**Load catalogs** accepts multiple local OSCAL JSON catalogs or profiles already resolved to catalogs. This is structural indexing only. The browser leaves external references closed. It does not validate the full catalog model, execute imported rules or persist imports.

The viewer checks each inventory automatically when loaded. Open the framework selector to see checks per file and linked controls per catalog. The draft includes each linked check, rule version, run time and source digest alongside reviewer decisions.

Saved PQC, PCI DSS and NTIA reports and evidence packs stay intact. To check a new inventory, use **New → Source files**.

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

The published example below predates the expanded library and review attachments. For those features, build from source on Linux AMD64 or ARM64, or select a release that includes them from [Docker Hub](https://hub.docker.com/r/breachsafe/compliance-viewer/tags).

```sh
docker run --rm --read-only --cap-drop=ALL --security-opt=no-new-privileges -p 127.0.0.1:5180:8080 breachsafe/compliance-viewer:0.9.4-dev
```

The Docker build embeds the verified [NCUA](src/catalogs/ncua.json) and [FFIEC](src/catalogs/ffiec.json) catalogs from the checkout. To update them, run `npm run sync:financial` with GitHub CLI access to both private packs. Review the changes and digests together. Each source resolves to a single revision. The build and the running viewer require no access to these repositories.

To build from source, run these commands from the repository root. The build checks the three example inventories, 51 reference indexes and an empty private evidence bundle.

```sh
version=$(node -p "require('./package.json').version")
image="breachsafe/compliance-viewer:$version"
docker build --label "org.opencontainers.image.version=$version" -t "$image" .
docker run --rm --read-only --cap-drop=ALL --security-opt=no-new-privileges -p 127.0.0.1:5180:8080 "$image"
```

Open [localhost:5180](http://localhost:5180). The container serves one HTML file as an unprivileged user. Your browser reads the files you choose and creates downloads locally. No volume mount or `epack-core` installation is needed. Save drafts before closing the tab. Stop the server with Ctrl+C.

## Development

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

The [NIST OSCAL 1.2.3 schema](https://github.com/usnistgov/OSCAL/releases/tag/v1.2.3) is pinned locally. Its SHA-256 is `4034e2032332dbf597e59e0646ec16c2c31df992962490371e91f47b219ff42c`. Local document traversal is adapted from [Easy Dynamics OSCAL Viewer](https://github.com/EasyDynamics/oscal-viewer/tree/fa21ffadc8ba5f3f7593ea3608a0af5f6c48a3b8). The BreachSAFE helmet and wordmarks come from the common brand repository at `697df7d`. See [NOTICE](NOTICE), [src/notices](src/notices) and **About & licenses** for attribution.
