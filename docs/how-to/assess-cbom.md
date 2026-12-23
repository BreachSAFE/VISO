# Check CycloneDX inventories

For a specific framework, [start an assessment](new-launch.md) and provide the inventory under **Add evidence**. For standalone checks, leave the framework blank, select the file under **Add evidence** and choose **View inventory checks** to create OSCAL 1.2.3 Assessment Results on your device. For a completed report, follow [Review your first assessment](../tutorials/compliance-viewer.md).

## Contents

1. [Choose an inventory](#choose-an-inventory)
2. [Interpret the checks](#interpret-the-checks)
3. [Review and reassess](#review-and-reassess)
4. [Export and verify](#export-and-verify)

## Choose an inventory

Open the [development build](../../README.md#quick-start) as a local HTML file, over HTTPS or on localhost. Use **Choose or drop files** to select [example.cdx.json](../tutorials/example.cdx.json) or one CycloneDX 1.7 JSON file up to 20 MiB. Select **View inventory checks**.

The viewer reads the components array and its children. It checks the fields it uses. For full CycloneDX schema validation, run the CycloneDX CLI separately. Raw scanner JSON and JSONL need conversion to CycloneDX first.

For a software inventory, open [example.sbom.json](../tutorials/example.sbom.json). The two libraries have distinct references and names. One lacks a version. The resulting warning identifies a missing field under the viewer’s evidence policy. It makes no statement about the library’s security or schema validity.

![One software identity check and one version gap](../images/compliance-viewer-sbom.png)

The software checks cover applications, frameworks, libraries, containers, platforms, operating systems, drivers and firmware. A software-only inventory can supply identity evidence for CSF ID.AM-02 and SP 800-53 CM-8. The version check stays in the inventory report. A mixed file gets both sets of checks. Framework review uses the crypto identity check for a mixed file. Software components never supply TLS or post-quantum evidence.

## Interpret the checks

The [cryptographic example](../tutorials/example.cdx.json) yields two satisfied local checks. Select either row to see the observation, rule version and input digest. These results describe the recorded fields.

![The sample CBOM shows two satisfied evidence checks and a link to five OSCAL documents](../images/compliance-viewer-cbom.png)

| Check | Satisfied when | Related CSF outcome |
| --- | --- | --- |
| Asset identity | Every cryptographic asset has a nonblank name and a distinct, nonblank BOM reference | ID.AM-02 |
| TLS inventory | Every recorded TLS component has a reference, protocol version and at least one named suite | PR.DS-02 |

To see a gap, remove the `cipherSuites` property from a copy of the example and assess it again. The TLS check now reports a warning. A file with other cryptographic assets and no TLS records skips the TLS check entirely. A file with no cryptographic assets produces no assessment.

## Review and reassess

Select **NIST CSF 2.0** under **Framework review**. **CBOM evidence** opens automatically. The example supports two outcomes and starts with **0 of 106 manually reviewed**. Open a result to see the rule, recorded counts and source digest. Use **All outcomes** or search to find the remaining outcomes.

Choose **Reassess** to run the checks again on the same file. Choose **Compare** to add a second inventory, or open two files together. Select a source name and **Choose file** to replace that side. Use the arrows to swap columns. When a saved profile has no report for an imported file, the comparison uses local inventory checks on both sides. On the results page, **Reassess all** checks both displayed inventories. For a framework comparison, open the framework selector, expand **Across catalogs** and choose **Rerun inventory checks**. Both paths preserve reviewer decisions. It runs locally without contacting either service. A saved OSCAL report alone has no CBOM to recheck.

Open the framework selector and select **NIST SP 800-53 Rev. 5 · HIGH**. The viewer links asset identity to **CM-8** and TLS inventory to **SC-13**. The two files produce four checks across two controls. The manual review count starts at zero. Select a catalog without links to see where manual evidence is needed.

![The copy missing cipher suites shows one evidence gap. The original file has both fields present. Neither file has a reviewer decision.](../images/compliance-viewer-compare.png)

Select **SCF 2026.4** and open **QTS-07 → How this was checked** for the tool and annotation fields. Inspect **QTS-09.3** and **QTS-09.5** for policy evidence requests. The bundled catalog also maps asset identity to **AST-04**.

Record a reviewer, decision and rationale for each control you review. **Export → Review draft JSON** saves the evidence checks and manual decisions separately in one file. Export before leaving the tab.

## Export and verify

For the selected framework, **Export → OSCAL Assessment Results** downloads a ZIP for one inventory. Select the source by name in Compare. Each finding targets a local field objective and references an observation with the source digest and review context. See [the baseline and code walkthrough](../explanation/assessment-trace.md).

Switch the selector back to **CBOM evidence checks**. Choose **Export → Full OSCAL bundle (.zip)** and extract all five files into the same directory. Keep the original CBOM separately. The ZIP holds the results, assessment plan, SSP, profile and catalog. The results alone retain relative links to those files.

With OSCAL CLI installed, run the following from the extracted directory.

```sh
for file in catalog.json profile.json ssp.json assessment-plan.json assessment-results.json
do
    oscal-cli validate --no-color "$file" || exit 1
done
```

Compare the SHA-256 of the original CBOM with the `sha256` property on the observation. The digest identifies the exact file bytes, including whitespace. The ZIP contains no signer attestation. A verified, prepared `.epack` is a separate artifact available in [private prepared copies](../../README.md#prepare-a-private-portable-copy).

[How-to guides](README.md) · [Documentation](../README.md)
