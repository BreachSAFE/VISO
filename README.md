# BreachSAFE VISO

**Built to turn weeks or months of audit prep into days.**

BreachSAFE VISO brings regulatory requirements, security controls, evidence, and remediation into one OSCAL-aligned workspace. When an auditor asks, “How do you know this control works?” open the control to see the evidence, who reviewed it, and why they reached their decision.

1. **Scope an audit in minutes.** Choose from 46 catalogs and baselines, including NIST, SCF, NCUA, and FFIEC. Select the controls that apply to your organization.
2. **Automate evidence checks.** Import a CycloneDX software or cryptography inventory. VISO checks for missing fields and links the results to mapped controls. Add policies, screenshots, and workpapers alongside them.
3. **Follow up on gaps.** Assign an owner and a due date. See which controls still need evidence and which fixes are overdue.

Run the entire review offline in your browser. Your evidence stays on your device unless you share it.

[**Download VISO**](https://github.com/BreachSAFE/VISO/releases/latest/download/BreachSAFE-Compliance-Viewer.html) · [Docker Hub](https://hub.docker.com/r/breachsafe/viso) · [Architecture](ARCHITECTURE.md) · [Handbook](docs/README.md) · [Release notes](https://github.com/BreachSAFE/VISO/releases/latest)

## Table of contents

1. [Quick start](#quick-start)
2. [Product tour](#product-tour)
3. [First review with NCUA Part 748](#why-are-59-items-still-open-after-61-reviews)
4. [How VISO evaluates evidence](#what-the-evidence-tells-you)
5. [Which export to use](#which-export-to-use)
6. [Documentation](#documentation)
7. [Development](#development)
8. [Licensing](#licensing)

## Quick start

**[Download the complete offline kit](https://github.com/BreachSAFE/VISO/releases/download/v0.9.5/BreachSAFE-VISO-0.9.5.zip)**. Extract the ZIP and open `BreachSAFE-Compliance-Viewer.html`. The kit includes the product tour, four practice files, license notices and [NCUA and FFIEC OSCAL source documents](https://github.com/BreachSAFE/VISO/releases/download/v0.9.5/VISO-financial-OSCAL.zip).

For just the app, open the [standalone HTML](https://github.com/BreachSAFE/VISO/releases/latest/download/BreachSAFE-Compliance-Viewer.html) in your browser, or run the latest published image on Linux AMD64 or ARM64.

```sh
docker run --rm --pull=always --read-only --cap-drop=ALL --security-opt=no-new-privileges \
  -p 127.0.0.1:5180:8080 breachsafe/viso:latest
```

To run this exact release, replace `breachsafe/viso:latest` with `breachsafe/viso:0.9.5`.

With Docker, open [VISO on this computer](http://127.0.0.1:5180/). Each new run checks Docker Hub for the latest image. A running container stays on its current image.

**Before closing or reloading the tab**, choose **Export → Save assessment (.zip)** for each framework. The browser keeps your work in memory.

## Product tour

Follow a credit union review from the first decision to the remediation queue. Then see how an SCF workpaper and a NIST inventory check contribute different kinds of evidence.

[![NCUA follow-up, an SCF evidence export, NIST checks and the VISO dashboard](docs/images/viso-tour.webp)](docs/tutorials/three-frameworks.md)

[Download the interactive tour](https://github.com/BreachSAFE/VISO/releases/latest/download/BreachSAFE-VISO-tour.html) · [Follow the illustrated walkthrough](docs/tutorials/three-frameworks.md)

## Why are 59 items still open after 61 reviews?

In the fictional credit union above, reviewers marked two items **Satisfied**, one **Not satisfied** and 58 **Needs evidence**. Every item has a decision. The failed test and the 58 evidence requests still need follow-up.

**Need the source documents?** Open **Catalogs → NCUA + FFIEC (.zip)** in the standalone file or container. It works offline. The [financial pack](docs/reference/oscal-sources.md#financial-institution-reviews) contains 17 OSCAL documents and two linked review sheets. The examples stay separate from your decisions.

Try one decision in a fresh tab. No inventory is required.

1. Under **New**, choose **NCUA · 12 CFR Part 748**. Keep all 61 controls. Enter a subject and assessment name, then select **Start assessment**.
2. In **Controls**, find `NCUA-748.1.C`. Assume a reporting test failed. Select **Not satisfied**, enter the reviewer and rationale, assign an owner and due date, then choose **Save & Exit**.
3. In **Remediation**, confirm the owner and deadline. In **Results**, expect **1 reviewed and 60 unreviewed**.
4. Save the assessment ZIP. In a fresh tab choose **New → Open saved assessment** and **Resume assessment**. Confirm the decision and owner are still there.

## What the evidence tells you

An inventory can list a cipher suite. To determine which suites a service allows, a reviewer can request its deployed configuration. **Passing a field check never marks a control satisfied.**

![A reviewer saves decisions and supporting files in a VISO assessment ZIP. Optional CycloneDX checks feed that review and export separately as OSCAL results.](docs/images/viso-review.svg)

The [architecture guide](ARCHITECTURE.md) traces file intake, the embedded Open Policy Agent policy, reviewer decisions and exports.

## Which export to use

| Your goal | Choose in Export |
| --- | --- |
| Reopen this review with its files | **Save assessment (.zip)** |
| Read decisions and file metadata | **Review draft JSON** |
| Share automated field findings when available | **OSCAL Assessment Results (.zip)** |

Keep the assessment ZIP private. It includes every file added during setup, even files you never linked to a control. The OSCAL ZIP contains five linked documents and excludes manual decisions and attachments. The standard distribution ships without original `.epack` files.

[Verify an export](docs/how-to/verify-exports.md) · [File types and limits](docs/reference/oscal-models.md)

## Documentation

| What you want to do | Where to start |
| --- | --- |
| Install a local copy with pip or npm | [Offline installers](docs/how-to/build.md#install-from-a-release-file) |
| Choose from 46 active catalogs and baselines | [Select a framework](docs/how-to/apply-a-framework.md) · [Catalog sources](docs/reference/oscal-sources.md) |
| Compare a complete inventory with an incomplete one | [Two sample inventories](docs/tutorials/compare-inventories.md) |
| Check an SBOM or CBOM | [Run the field checks](docs/how-to/assess-cbom.md) · [Rule mappings](docs/reference/evidence-rules.md) |
| Trace an OSCAL finding to its observation | [Read a sample assessment](docs/tutorials/compliance-viewer.md) |
| Explain what remains open | [Review decisions and follow-up](docs/reference/assessment-workflow.md#review-summary-and-follow-up) |

[Browse all documentation](docs/README.md) · [Troubleshooting](docs/how-to/troubleshoot.md)

## Development

[Build, test and package](docs/how-to/build.md) · [Architecture and source map](ARCHITECTURE.md) · [Known limits](docs/reference/limitations.md)

## Licensing

BreachSAFE makes VISO source available under [PolyForm Internal Use 1.0.0](LICENSE). You can run and modify VISO for your organization’s internal business operations. The license prohibits redistribution, including resale of a rebranded copy. For other uses, [contact BreachSAFE](mailto:secure@breachsafe.io).

The [Apache-licensed upstream code](LICENSES/Apache-2.0.txt), MIT components, fonts and [catalog data](src/notices/catalogs.txt) retain their own terms. See [NOTICE](NOTICE) and **About & licenses**. The **0.9.4-oss** release retains PolyForm Noncommercial 1.0.0 for marked files. Always check the license shipped with your download.
