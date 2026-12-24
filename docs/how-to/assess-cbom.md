# Check CycloneDX inventories

Choose the output you need before opening the file. For a control review, select a framework under **New**, then add your inventory. For the inventory’s own field report, choose **Inventory checks only**.

## Table of contents

1. [Choose an inventory](#choose-an-inventory)
2. [Interpret the checks](#interpret-the-checks)
3. [Review and reassess](#review-and-reassess)
4. [Export and verify](#export-and-verify)

[How-to guides](README.md) · [File formats](../reference/oscal-models.md) · [Open an existing report](../tutorials/compliance-viewer.md)

## Choose an inventory

Open [VISO](../../README.md#quick-start) in a fresh tab. Under **New**, choose **Inventory checks only** in the framework selector. Add one CycloneDX 1.7 JSON file under **Add evidence** and select **View inventory checks**.

| File | Look for |
| --- | --- |
| [Complete CBOM](../tutorials/example.cdx.json) | Asset identity and TLS checks both pass. |
| [Incomplete CBOM](../tutorials/example-gap.cdx.json) | The TLS entry has a version but lacks a named cipher suite. |
| [Software SBOM](../tutorials/example.sbom.json) | Both libraries have identities. Only one has a version. |

VISO checks selected fields in nested components. A warning describes missing inventory data. Use a separate CycloneDX validator if you need full schema validation.

![One software identity check and one version gap](../images/compliance-viewer-sbom.png)

In a mixed inventory, software and cryptographic identity checks can both map to the same outcome. Open **How this was checked** to inspect each result. The [rule reference](../reference/evidence-rules.md#framework-links) lists the mappings, including software version and supplier checks for SCF TDA-21.

## Interpret the checks

The [cryptographic example](../tutorials/example.cdx.json) yields two satisfied local checks. Select either row to see the observation, rule version and input digest. These results describe the recorded fields.

![The sample CBOM shows two satisfied evidence checks and a link to five OSCAL documents](../images/compliance-viewer-cbom.png)

| Check | Satisfied when | Related CSF outcome |
| --- | --- | --- |
| Asset identity | Every cryptographic asset has a nonblank name and a distinct, nonblank BOM reference | ID.AM-02 |
| TLS inventory | Every recorded TLS component has a reference, protocol version and at least one named suite | PR.DS-02 |

Compare the two CBOMs. A TLS record with a missing suite produces a gap. With no TLS records, VISO skips that check. A software-only inventory still receives software checks.

## Review and reassess

1. From the complete CBOM report, open the framework selector and choose **NIST CSF 2.0**. The file supplies two checks. Expect **0 of 106 manually reviewed** before the first decision.
2. Search for `PR.DS-02`. Expand **How this was checked** to inspect the input fields and source digest. Record the reviewer, decision and rationale, then select **Save & Exit**.
3. In the framework selector, expand **Across catalogs** and choose **Rerun inventory checks**. The review stays in place. From a standalone inventory report, use **Reassess** instead. An imported OSCAL report alone has no inventory to rerun.
4. To inspect two files together, [compare the sample inventories](../tutorials/compare-inventories.md). Under **NIST SP 800-53 Rev. 5 · HIGH**, four checks map to two controls, `CM-8` and `SC-13`. Each source has its own decisions.

![The copy missing cipher suites shows one evidence gap. The original file has both fields present. Neither file has a reviewer decision.](../images/compliance-viewer-compare.png)

Select **SCF 2026.4** and open **QTS-07 → How this was checked** for the tool and annotation fields. Inspect **QTS-09.3** and **QTS-09.5** for policy evidence requests. The bundled catalog also maps asset identity to **AST-04**.

**Review draft JSON** records decisions and file metadata. For supporting file bytes, [choose the corresponding ZIP](verify-exports.md#choose-the-artifact).

## Export and verify

For the selected framework, **Export → OSCAL Assessment Results** downloads a ZIP for one inventory. Select the source by name in Compare. Each finding targets a local field objective and references an observation with the source digest and review context. See [the baseline and code walkthrough](../explanation/assessment-trace.md).

Switch the selector back to **CBOM evidence checks**. Choose **Export → Full OSCAL bundle (.zip)** and extract all five files into the same directory. Keep the original CBOM separately. The ZIP holds the results, assessment plan, SSP, profile and catalog. The results alone retain relative links to those files.

[Validate the five linked documents](verify-exports.md#validate-the-linked-documents) from the extracted directory.

Compare the SHA-256 of the original CBOM with the `sha256` property on the observation. The digest identifies the exact file bytes, including whitespace. The ZIP contains no signer attestation. A verified, prepared `.epack` is a separate artifact available in [private prepared copies](prepare-private-copy.md).

[How-to guides](README.md) · [Documentation](../README.md)
