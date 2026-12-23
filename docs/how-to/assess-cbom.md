# Check CycloneDX inventories

To review a framework, [start an assessment](new-launch.md) with your inventory. For standalone OSCAL 1.2.3 Assessment Results, choose **New** and select **Inventory checks only**. For a completed report, follow [Review your first assessment](../tutorials/compliance-viewer.md).

## Contents

1. [Choose an inventory](#choose-an-inventory)
2. [Interpret the checks](#interpret-the-checks)
3. [Review and compare](#review-and-compare)
4. [Export and verify](#export-and-verify)

## Choose an inventory

Open the [development build](../../README.md#quick-start) as a local HTML file, over HTTPS or on localhost. Drop [example.cdx.json](../tutorials/example.cdx.json) or your own CycloneDX 1.7 JSON file (up to 20 MiB) on **Evidence** under **Source files**. Select **View inventory checks**.

The viewer reads the components array and its children. It checks the fields it uses. For full CycloneDX schema validation, run the CycloneDX CLI separately. Raw scanner JSON and JSONL need conversion to CycloneDX first.

For a software inventory, open [example.sbom.json](../tutorials/example.sbom.json). The two libraries have distinct references and names. One lacks a version. The resulting warning identifies a missing field under the viewer’s evidence policy. It makes no statement about the library’s security or schema validity.

![One software identity check and one version gap](../images/compliance-viewer-sbom.png)

The software checks cover applications, frameworks, libraries, containers, platforms, operating systems, drivers and firmware. A software-only inventory can supply identity evidence for CSF ID.AM-02 and SP 800-53 CM-8. SCF TDA-21 links version and supplier checks. Mixed files can supply both identity checks. Software components never supply TLS or post-quantum evidence.

## Interpret the checks

The [cryptographic example](../tutorials/example.cdx.json) yields two satisfied local checks. Select either row to see the observation, rule version and input digest. These results describe the recorded fields.

![The sample CBOM shows two satisfied evidence checks and a link to five OSCAL documents](../images/compliance-viewer-cbom.png)

| Check | Satisfied when | Related CSF outcome |
| --- | --- | --- |
| Asset identity | Every cryptographic asset has a nonblank name and a distinct, nonblank BOM reference | ID.AM-02 |
| TLS inventory | Every recorded TLS component has a reference, protocol version and at least one named suite | PR.DS-02 |

To see a gap, remove the `cipherSuites` property from a copy of the example and assess it again. The TLS check now reports a warning. A file with other cryptographic assets and no TLS records skips the TLS check entirely. A file needs cryptographic assets or supported software components.

## Review and compare

Open the framework selector and choose **NIST CSF 2.0**. The example supports two outcomes and starts with **0 of 106 manually reviewed**. In **Controls**, search for PR.DS-02. Open the row and expand **How this was checked** for the rule, counts and source digest.

Choose **Compare** to add a second inventory. Select a source name and **Choose file…** to replace that side. Use the arrows to swap columns. Each inventory is checked automatically when loaded. Switching frameworks reuses the results. Saved OSCAL reports alone contain no inventory to check.

In the framework selector, choose **NIST SP 800-53 Rev. 5 · HIGH**. The viewer links asset identity to **CM-8** and TLS inventory to **SC-13**. The two files produce four checks across two controls. The manual review count starts at zero. Select a catalog without links to see where manual evidence is needed.

![The copy missing cipher suites shows one evidence gap. The original file has both fields present. Neither file has a reviewer decision.](../images/compliance-viewer-compare.png)

Select **SCF 2026.4** and open **QTS-07 → How this was checked** for the tool and annotation fields. Inspect **QTS-09.3** and **QTS-09.5** for policy evidence requests. The bundled catalog also maps asset identity to **AST-04**.

Record a reviewer, decision and rationale. In **Remediation**, choose **Unassigned** and open a follow-up to set **Remediation owner**. Select **Save review**. **Summary → Export → Review draft JSON** keeps checks and manual decisions separate in one file.

## Export and verify

For the selected framework, **Summary → Export → OSCAL Assessment Results** downloads a ZIP for one inventory. Select the source by name in Compare. Each finding targets a local field objective and references an observation with the source digest and review context. See [the baseline and code walkthrough](../explanation/assessment-trace.md).

For a standalone CBOM, switch the selector back to **CBOM evidence checks**. Choose **Export → Full OSCAL bundle (.zip)** and extract all five files into the same directory. Keep the original CBOM separately. The ZIP holds the results, assessment plan, SSP, profile and catalog. The results alone retain relative links to those files.

With OSCAL CLI installed, run the following from the extracted directory.

```sh
for file in catalog.json profile.json ssp.json assessment-plan.json assessment-results.json
do
    oscal-cli validate --no-color "$file" || exit 1
done
```

Compare the SHA-256 of the original CBOM with the `sha256` property on the observation. The digest identifies the exact file bytes, including whitespace. The ZIP contains no signer attestation. A verified, prepared `.epack` is a separate artifact available in [private prepared copies](../../README.md#prepare-a-private-portable-copy).

[How-to guides](README.md) · [Documentation](../README.md)
