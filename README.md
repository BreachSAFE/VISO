# BreachSAFE VISO

**Built to turn weeks or months of audit prep into days.**

> “Who reviewed this control, and what evidence did they use?”

Open the control in BreachSAFE VISO. Show the examiner the requirement, the original workpaper, and the reviewer’s decision. If there’s a gap, show who owns the fix and when it’s due.

Choose from **46 catalogs and baselines**. Scope the assessment, run automated inventory checks, and track remediation in one [OSCAL-aligned workspace](docs/explanation/oscal-overview.md). VISO runs offline in a single HTML file. Your evidence stays on your device unless you share it.

[**Download VISO 0.9.5**](https://github.com/BreachSAFE/VISO/releases/download/v0.9.5/BreachSAFE-VISO-0.9.5.zip) · [Get the standalone HTML](https://github.com/BreachSAFE/VISO/releases/latest/download/BreachSAFE-Compliance-Viewer.html) · [Docker Hub](https://hub.docker.com/r/breachsafe/viso) · [Handbook](docs/README.md)

## Table of contents

1. [Product tour](#product-tour)
2. [Quick start](#quick-start)
3. [Try a credit union audit](#try-a-credit-union-audit)
4. [What VISO automates](#what-viso-automates)
5. [Which export to use](#which-export-to-use)
6. [Documentation and development](#documentation-and-development)
7. [Licensing](#licensing)

## Product tour

**61 controls reviewed. 59 still open.** In this fictional credit union audit, reviewers found evidence to satisfy two controls. One failed a test. The other 58 need more evidence. Open **Remediation** to see who owes what and which deadlines have passed.

[![VISO tour showing NCUA follow-up, SCF workpapers, NIST inventory checks, and a dashboard of assessments](docs/images/viso-tour.webp)](docs/tutorials/three-frameworks.md)

| Review | What to look for in the tour |
| --- | --- |
| [NCUA Part 748](docs/tutorials/three-frameworks.md#1-ncua) | Follow a failed incident reporting test from the control to an overdue action. |
| [Secure Controls Framework](docs/tutorials/three-frameworks.md#2-scf) | Trace 1,606 workpapers to 1,606 controls and see what a second reviewer can reopen. |
| [NIST CSF 2.0](docs/tutorials/three-frameworks.md#3-nist) | See why two passing inventory checks still leave both outcomes awaiting review. |

[Download the interactive tour](https://github.com/BreachSAFE/VISO/releases/latest/download/BreachSAFE-VISO-tour.html) · [Follow the illustrated walkthrough](docs/tutorials/three-frameworks.md)

## Quick start

**In a browser**, extract the [offline kit](https://github.com/BreachSAFE/VISO/releases/download/v0.9.5/BreachSAFE-VISO-0.9.5.zip) and open `BreachSAFE-Compliance-Viewer.html`. The kit includes the tour, four practice files, and the NCUA and FFIEC source pack. You can start a manual review without uploading a file.

**With Docker**, start your Docker engine, run the command below, then open [VISO on this computer](http://127.0.0.1:5180/).

```sh
docker run --rm --pull=always --read-only --cap-drop=ALL --security-opt=no-new-privileges \
  -p 127.0.0.1:5180:8080 breachsafe/viso:latest
```

Docker checks for the latest image at launch. The image supports Linux AMD64 and ARM64. To pin this release, use `breachsafe/viso:0.9.5`. [Offline Python and npm installers](docs/how-to/build.md#install-from-a-release-file) are also available.

**Before closing or reloading the tab**, choose **Export → Save assessment (.zip)** for each assessment you want to keep. VISO stores work in memory.

## Try a credit union audit

Start a fresh assessment and reproduce one finding from the tour. In a tabletop exercise, a service provider reports an incident. The response team discovers its escalation procedure never says who handles provider notices.

1. **Scope the review.** Choose **New → NCUA · 12 CFR Part 748**. Keep all 61 controls, enter a subject and assessment name, then choose **Start assessment**.
2. **Record the finding.** In **Controls**, search for `NCUA-748.1.C`. Open **Assessment steps** and **Evidence requests**. Select **Not satisfied** and enter your name as reviewer.
3. **Explain the decision.** In **Rationale**, enter “The tabletop exercise found no assigned recipient for service provider incident notices.” Attach the exercise notes if available.
4. **Assign the fix.** Set **Remediation owner** to `Incident Response Lead`, choose a due date, and select **Save & Exit**.
5. **Check the result.** Find the owner and deadline in **Remediation**. In **Results**, expect **1 reviewed and 60 unreviewed**.
6. **Test the handoff.** Choose **Export → Save assessment (.zip)**. Open VISO in a fresh tab, choose **New → Open saved assessment**, select the ZIP, and choose **Resume assessment**. Confirm the decision, owner, and due date survived the transfer.

**Need the source material?** Choose **Catalogs → NCUA + FFIEC (.zip)** or [download the financial pack](https://github.com/BreachSAFE/VISO/releases/download/v0.9.5/VISO-financial-OSCAL.zip). It includes 17 OSCAL documents and two linked review sheets. The 42-item NCUA cybersecurity selection is a subset of the 61 Part 748 items. FFIEC Information Security covers 79 examination procedures. [See the sources and scope](docs/reference/oscal-sources.md#financial-institution-reviews).

## What VISO automates

Import a CycloneDX 1.7 software bill of materials (SBOM) or cryptographic bill of materials (CBOM) in JSON. Open Policy Agent runs locally through WebAssembly. VISO flags missing inventory data and links applicable checks to controls in SCF and seven NIST selections. All 46 catalogs and baselines support manual review.

An inventory can name a cipher suite. To see which suites the service actually accepts, request its deployed configuration or a test report. **A passing field check never marks a control satisfied.** The reviewer records that decision.

![Reviewer decisions and files go into a resumable VISO assessment. Automated inventory checks can also be exported as OSCAL results.](docs/images/viso-review.svg)

[Inspect the evidence rules](docs/reference/evidence-rules.md) · [Explore the architecture](ARCHITECTURE.md)

## Which export to use

| I want to… | Choose in Export | What I get |
| --- | --- | --- |
| Resume the assessment or hand it to a colleague | **Save assessment (.zip)** | Decisions, rationale, owners, due dates, the original inventory if supplied, and supporting files |
| Read the decisions without copying attachments | **Review draft JSON** | Review data and file metadata |
| Exchange automated findings with another tool | **OSCAL Assessment Results (.zip)** | Five linked OSCAL documents when inventory checks apply. Manual decisions and attachments stay out of this export. |

**Check the assessment ZIP before sharing it.** It includes every file added during setup, even files you never linked to a control. The standard VISO release ships without original `.epack` files.

[Verify an export](docs/how-to/verify-exports.md) · [Check supported files and limits](docs/reference/oscal-models.md)

## Documentation and development

| Task | Guide |
| --- | --- |
| Choose a framework and narrow the scope | [Apply a framework](docs/how-to/apply-a-framework.md) · [Catalog sources](docs/reference/oscal-sources.md) |
| Check a software or cryptography inventory | [Run field checks](docs/how-to/assess-cbom.md) · [Compare two samples](docs/tutorials/compare-inventories.md) |
| Trace an OSCAL finding to its observation | [Read a sample assessment](docs/tutorials/compliance-viewer.md) |
| Explain which items remain open | [Review decisions and follow-up](docs/reference/assessment-workflow.md#review-summary-and-follow-up) |
| Build VISO or verify a release | [Build, test, and package](docs/how-to/build.md) · [Release files and checksums](https://github.com/BreachSAFE/VISO/releases/latest) |

[Full handbook](docs/README.md) · [Known limits](docs/reference/limitations.md) · [Troubleshooting](docs/how-to/troubleshoot.md)

## Licensing

VISO is source-available under [PolyForm Internal Use 1.0.0](LICENSE). You may run and modify VISO for your organization’s internal business operations. Redistribution, including resale of a rebranded copy, requires separate permission. [Contact BreachSAFE](mailto:secure@breachsafe.io) about other uses.

[Apache-licensed code](LICENSES/Apache-2.0.txt), MIT components, fonts, and [catalog data](src/notices/catalogs.txt) retain their own terms. See [NOTICE](NOTICE) and **About & licenses**. For **0.9.4-oss**, the marked files retain PolyForm Noncommercial 1.0.0. Check the license shipped with your download.
