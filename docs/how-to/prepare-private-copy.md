<!-- SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
     SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0 -->

# Prepare a private copy from existing evidence packs

## Table of contents

1. [Check the audience and tools](#check-the-audience-and-tools)
2. [Check both source sets](#check-both-source-sets)
3. [Generate the private HTML](#generate-the-private-html)
4. [Verify the original bytes](#verify-the-original-bytes)

[Handbook](../README.md) · [Architecture](../../ARCHITECTURE.md#export-contracts) · [Verify an original pack](verify-exports.md#verify-an-original-evidence-pack)

Use this optional developer workflow only if you already have six compatible `.epack` files. To save or share a standard assessment, [choose a ZIP export](verify-exports.md) instead.

## Check the audience and tools

[The helper](../../src/prepare.py) creates a separate HTML file from existing packs. The application cannot author, sign or decode a standalone pack. **Download evidence pack** appears only for matching original bytes in a prepared copy.

A prepared copy includes **all** evidence from both input sets. Only distribute it to people authorized to receive every file. Work outside the checkout with trusted, locally generated inputs. The helper requires Python 3, Node, the installed build dependencies and the Go `epack-core` CLI on PATH. It checks integrity only. Verify signer identity separately.

## Check both source sets

Each source has three BreachSAFE packs, one per sbom-tools 0.4.0 profile (PQC readiness, PCI DSS 6.3.2 inventory and NTIA). Each pack has a manifest and these nine files under `artifacts/crysp/`.

- `source.cdx.json` is the saved CycloneDX 1.7 inventory.
- `sbom-tools.json` and `sbom-tools.oscal.json` preserve the original reports. The inventory run can contain both PCI DSS and NTIA.
- `assessment-results.json`, `assessment-plan.json`, `ssp.json`, `profile.json` and `catalog.json` are the linked local copy for the selected profile. The plan and rule index were reconstructed for viewing because the original export references a plan URN. Validate the linked copies with OSCAL CLI before packing.
- `report.pdf` is the prepared summary for that profile.

## Generate the private HTML

First [build VISO](build.md#build-the-standalone-html) to compile the policy. Run this from the repository root with a fresh output name. Replace the input paths with absolute paths to trusted packs outside the checkout.

```sh
python3 src/prepare.py /private/path/viewer.html \
  --first /private/a/pqc.epack /private/a/pci.epack /private/a/ntia.epack \
  --second /private/b/pqc.epack /private/b/pci.epack /private/b/ntia.epack
```

Optionally append one or more `--catalog /path/to/catalog.json` arguments to embed local reference indexes in that private copy. If a supplied catalog repeats a bundled UUID and version, an exact SHA-256 match keeps the bundled attribution and historical status. A different digest stops the build. The helper checks the CBOM digest against the JSON report, checks the four references connecting five documents, compares selected findings with the original OSCAL export, and embeds the supplied packs and PDFs unchanged. The separate OSCAL ZIP includes only the five linked documents, with the Assessment Results file at its root.

## Verify the original bytes

Open the prepared HTML and choose a source and saved report. Use **Export → Download evidence pack**. Compare the SHA-256 of the download with the matching input pack. Repeat for each source. A single imported results file cannot reproduce a full evidence pack.
