# OSCAL catalog sources

**Which frameworks can I load, and which have inventory checks?** Start with a catalog or a resolved baseline for the review scope. Check the [evidence rules](evidence-rules.md) separately to see what the viewer can test.

## Table of contents

1. [Included in the download](#included-in-the-download)
   1. [NIST coverage](#nist-coverage)
2. [Financial institution reviews](#financial-institution-reviews)
3. [External sources checked on 22 December 2026](#external-sources-checked-on-22-december-2026)
4. [Rebuild the indexes](#rebuild-the-indexes)
5. [SCF 2026.4 source](#scf-20264-source)
6. [SCF cross-references for financial services](#scf-cross-references-for-financial-services)
7. [Reading the audit](#reading-the-audit)

[Reference](README.md) · [Apply a framework](../how-to/apply-a-framework.md) · [File support](oscal-models.md) · [Source audit CSV](oscal-catalog-audit.csv)

## Included in the download

This build includes **46 selectable entries** and **five historical references**. In **Catalogs**, filter by **Collection** and select a row. **Source details** shows the revision and the SHA-256 of the original bundled catalog. Source links open only on request.

| Collection | Selectable | Historical | What it covers |
| --- | ---: | ---: | --- |
| Secure Controls Framework | 1 | 0 | SCF 2026.4 development copy with 1,606 controls and 275 mapped references |
| NCUA | 2 | 0 | Part 748 (61 controls) and the narrower cybersecurity selection (42 controls) |
| FFIEC | 1 | 0 | Information Security (79 controls) |
| AWS | 1 | 0 | Security Hub, 452 controls. The source has 452 validation warnings about missing method properties |
| ComplianceAsCode | 1 | 0 | CUSP Fedora, 25 controls. Test data only |
| NIST | 10 | 4 | Six catalog families and four current SP 800-53 baselines |
| Australia · ISM | 6 | 1 | December 2026 manual and five illustrative classifications. September 2026 is archived |
| Germany · BSI | 10 | 0 | German-language controls including Grundschutz++, web server, supply chain and draft TLS material |
| Australia · E4EIT | 9 | 0 | [Enterprise IT evidence guide](https://www.cyber.gov.au/e4eit/oscal/v2026.10.15) and eight resolved domains |
| Community | 5 | 0 | DORA requirements and implementation drafts, EU AI Act, CIRMP Rules and SOCI Act interpretations |

SCF and seven NIST selections support automatic inventory links. The other 38 selectable indexes support manual review. The [audit](oscal-catalog-audit.csv) records public sources. Separate manifests identify the three financial selections. Some copies came through a community mirror. See [credits and licenses](../../src/notices/catalogs.txt) for attribution. Always check the authoritative text before relying on a draft or interpretation.

### NIST coverage

The [NIST indexer](../../src/index-nist.cjs) reads 14 indexes from [NIST OSCAL Content 1.6.0](https://github.com/usnistgov/oscal-content/releases/tag/v1.6.0). It skips examples, alternate encodings and unresolved profiles.

| Inventory evidence links | Selectable indexes | Count |
| --- | --- | ---: |
| Available for specific controls | CSF 2.0, SP 800-171 Rev. 3, SP 800-172 Rev. 3, SP 800-53 Rev. 5 full, Low, Moderate and High | 7 |
| Manual review | AI RMF 1.0, SSDF SP 800-218, SP 800-53 Rev. 5 Privacy | 3 |
| Historical reference | SP 800-53 Rev. 4 full, Low, Moderate and High | 4 |

Low, Moderate and High can share controls. Adding their row counts would count some controls multiple times. For CSF 2.0, two outcomes with linked inventory evidence can coexist with zero manually reviewed outcomes.

## Financial institution reviews

BreachSAFE authored these review aids using the [Part 748 text](https://www.ecfr.gov/current/title-12/chapter-VII/subchapter-A/part-748) and [FFIEC Information Security booklet](https://ithandbook.ffiec.gov/media/swzjlcxk/ffiec_itbooklet_informationsecurity.pdf). The catalog counts describe the review aids. Review applicability with the original text. A cross-reference in SCF does not transfer a decision to another framework.

| Scope | Bundled OSCAL JSON | Source manifest |
| --- | --- | --- |
| NCUA Part 748 | [Full](../../oscal/ncua/NCUA%20Part%20748%20-%20English%20%28en-US%29/JSON/oscal-catalog-2026.12.21.json) or [cybersecurity selection](../../oscal/ncua/NCUA%20Part%20748%20-%20English%20%28en-US%29/JSON/oscal-cyber-resolved-catalog-2026.12.21.json) | [Revision, paths and digests](../../src/catalogs/ncua.json) |
| FFIEC Information Security | [September 2016 booklet](../../oscal/ffiec/FFIEC%20Information%20Security%20-%20English%20%28en-US%29/JSON/oscal-catalog-2016.09.json) | [Revision, path and digest](../../src/catalogs/ffiec.json) |

The full NCUA view includes 25 regulatory items and 36 items from appendix guidance. Its 42-item cybersecurity selection is a subset. The two views overlap. FFIEC covers 79 Appendix A examination procedures from the September 2016 Information Security booklet. These are prompts for manual review.

Choose **Catalogs → NCUA + FFIEC (.zip)** to save the same pinned sources from the standalone browser file or the container. Unzip the archive as a unit to preserve relative references. In the extracted directory, run `shasum -a 256 -c SHA256SUMS` to verify the files. The `sources.json` file records both upstream commits. The two source repositories require access.

| Folder | OSCAL JSON documents | Linked workpaper |
| --- | --- | --- |
| `ncua/` | Nine documents including full and cyber profiles, the catalog, both resolved catalogs, mapping, system security plan, assessment plan and assessment results | `NCUA-review.csv` |
| `ffiec/` | Eight documents including the procedures catalog, 57-section reference, profile, resolved catalog, mapping, system security plan, assessment plan and assessment results | `FFIEC-IS-review.csv` |

The three review selections come from the pack manifests. The other documents supply references, mappings and examples. Example results reflect the source material and do not populate live reviews. Absolute links to the agencies and SCF still require a network connection. Confirm [FFIEC redistribution rights](../../LICENSES/LicenseRef-FFIEC-Source.txt) before sharing the archive outside your organization.

The standard HTML and Docker builds read the pinned copies offline. Both verify the digests, OSCAL version, control counts and prompts. Maintainers with source access can run `npm run sync:financial` to refresh the files and manifests together. Validate each updated file with `oscal-cli validate --no-color FILE` before packaging.

## External sources checked on 22 December 2026

The [file register](oscal-catalog-audit.csv) covers **98 JSON files** from nine additional repositories. Of these, 64 failed the CLI check and 34 passed, including one duplicate and one with warnings. The 33 distinct passing versions all loaded through **Catalogs → Import catalogs** in Chromium, Firefox and WebKit. This build carries all 33 distinct passing indexes, including the flagged AWS catalog and Fedora test data. NIST and SCF are separate inputs. Original external JSON files stay outside the build.

| Source | Files checked | Distinct passes | What a reviewer should know |
| --- | ---: | ---: | --- |
| [Australian Cyber Security Centre](https://github.com/AustralianCyberSecurityCentre/ism-oscal) | 6 | 6 | The 2026.12.18 Information Security Manual has 1,228 indexed controls. Five resolved baselines cover different classifications. Confirm the applicable scope with [ASD](https://www.cyber.gov.au/ism/oscal). |
| [German BSI](https://github.com/BSI-Bund/Stand-der-Technik-Bibliothek) | 10 | 10 | Includes Grundschutz++, supply chain, web server and WLAN content. The TLS minimum standard is a **draft**. Source catalogs and resolved baselines overlap. |
| [AWS Labs](https://github.com/awslabs/oscal-content-for-aws-services/tree/main/catalogs) | 1 | 1 | AWS Security Hub has 452 indexed controls. The CLI reported 452 warnings about missing method properties. Keep this separate during review. The repository also contains component definitions, a different OSCAL model. |
| [OSCAL Foundation](https://github.com/OSCAL-Foundation/fedramp-resources) | 4 | 0 | The Rev. 5 Low, Moderate, High and LI-SaaS resolved files triggered duplicate property errors. Check current [FedRAMP guidance](https://www.fedramp.gov/2026/reference/rev5-control-guidance/) before relying on any baseline. |
| [ComplianceAsCode](https://github.com/ComplianceAsCode/oscal-content) | 26 | 1 | Test data. Only the CUSP Fedora catalog passed. The PCI DSS 4 sample failed, including a missing statement constraint. |
| [Community catalog library](https://github.com/grcwarlock/oscal-catalog-library) | 14 | 0 | The reviewed PCI DSS, HIPAA, SOC 2, ISO and other conversions failed this check. |
| [Community control layer registry](https://github.com/monch1962/oscal-control-layer-registry) | 34 | 12 | Includes enterprise IT evidence guides and unofficial Australian material. Two paths contained an identical September ISM catalog. Prefer the newer issuer copy. |
| [Archimera DORA](https://github.com/Archimera/dora-oscal) | 2 | 2 | Separate draft requirements and implementation catalogs. |
| [Olon EU AI Act](https://github.com/olon-standards/eu-ai-act-oscal) | 1 | 1 | Community interpretation. Confirm scope against the legislative text. |

## Rebuild the indexes

Ordinary builds use the checked-in indexes and need no catalog downloads. To regenerate the same version, obtain the original JSON files from the URLs in the audit. Keep the original bytes in a dedicated directory. Filenames and subdirectories may vary.

- Run `python3 scripts/index-catalogs.py /path/to/catalogs --scf /path/to/validated/scf/catalog.json` from the project root. The [index generator](../../scripts/index-catalogs.py) uses a publisher and filename allowlist, checks the input digests and passes approved bytes to the same reader as the browser. Unknown inputs stay out. A missing or changed source stops regeneration.
- Regenerate the NIST data separately with `node src/index-nist.cjs /path/to/generated-content.zip` using the inner archive from the linked NIST release.
- Run `npm test` and `npm run package`. Inspect changes to the indexes, source credits, draft labels and counts before shipping a new revision.

To adopt a newer publisher revision, first repeat the validation checks below, review the license and update the audit record. Each snapshot stays traceable to its original files.

## SCF 2026.4 source

The bundled [Secure Controls Framework](https://securecontrolsframework.com/) index uses the validated BreachSAFE development copy. The copy changes the metadata and moves two non-URL notes from links to resource remarks. All 1,606 indexed controls and 81,216 mapping rows match the original. The [publisher terms](https://securecontrolsframework.com/terms-and-conditions) and [credits](../../src/notices/catalogs.txt) apply to the SCF content.

| File | SHA-256 |
| --- | --- |
| Publisher’s oscal-catalog-2026.4.json | `a5f743ac8b4e1348b27e54db41daf00dc6f164097b3f6bc7db19e7fd05884f46` |
| Development catalog used by the indexer | `4b5d413784578057c00e610131a54ad011d8977ce82d60a29f40ffb69007e7b1` |

## SCF cross-references for financial services

Open **Catalogs → SCF 2026.4 → Mapped references**. Set **Source control** to **All controls** and search the 275 references by name.

| Search | Local crosswalk result | Interpretation |
| --- | --- | --- |
| FFIEC | 217 mapping rows from 184 SCF controls | The September 2016 Information Security booklet of the IT Examination Handbook. This scope excludes the rest of the handbook. |
| PCI DSS | 1,209 mapping rows from 369 SCF controls in the main 4.0.1 reference | The self-assessment questionnaires appear separately. A 6.3.2 inventory report in a private prepared copy has a narrower scope. |
| NCUA | No named SCF reference in this copy. Use the [standalone selections](#financial-institution-reviews) for Part 748. | See [NCUA's ACET resources](https://ncua.gov/regulation-supervision/regulatory-compliance-resources/cybersecurity-resources/acet-and-other-assessment-tools). We found no issuer-published OSCAL catalog for NCUA or FFIEC in the sources checked. |

A mapping indicates where to investigate. A claim about compliance requires applicable requirements, supporting evidence and a decision for that scope.

## Reading the audit

The CSV records the exact source URL at the reviewed revision, SHA-256, OSCAL metadata, count of indexed rows, validator result and warning count. For the current revision, follow the publisher link in the table and repeat the checks. The register records a sample of available content and carries no endorsement or redistribution grant.

1. Compare the original bytes with the recorded digest using `shasum -a 256 catalog.json`.
2. Run `oscal-cli validate --no-color catalog.json`. This review used [OSCAL CLI 3.2.0](https://github.com/metaschema-framework/oscal-cli/releases/tag/v3.2.0). A failure describes that file under this validator. Review its exact errors, particularly for older model versions.
3. Inspect the [catalog index](../../src/catalog.js). The row count includes categories and withdrawn controls where present. The review screen filters both. Duplicate detection uses the catalog UUID and version.
4. Confirm publisher, release status, scope and terms of use. Resolve imports for a raw profile before loading it. Keep a local copy of the original.
5. Check [framework links](evidence-rules.md#framework-links) before interpreting a result. Loading a catalog indexes titles and identifiers. The viewer only runs the explicitly implemented checks.

[Return to the handbook](../README.md)
