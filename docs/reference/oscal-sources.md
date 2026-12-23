# OSCAL catalog sources

**Which frameworks can I load, and which have inventory checks?** Start with a catalog or a resolved baseline for the review scope. Check the [evidence rules](evidence-rules.md) separately to see what the viewer can test.

[Reference](README.md) · [Apply a framework](../how-to/apply-a-framework.md) · [File support](oscal-models.md) · [Source audit CSV](oscal-catalog-audit.csv)

## Included in the download

The `0.9.2-dev` release includes **14 indexes** from [NIST OSCAL Content 1.6.0](https://github.com/usnistgov/oscal-content/releases/tag/v1.6.0). The [indexer](../../src/index-nist.cjs) reads the JSON catalogs under `nist.gov/`. It skips examples, alternate encodings and unresolved profiles.

| Inventory evidence links | Selectable indexes | Count |
| --- | --- | ---: |
| Available for specific controls | CSF 2.0, SP 800-171 Rev. 3, SP 800-172 Rev. 3, SP 800-53 Rev. 5 full, Low, Moderate and High | 7 |
| Manual review | AI RMF 1.0, SSDF SP 800-218, SP 800-53 Rev. 5 Privacy | 3 |
| Historical reference | SP 800-53 Rev. 4 full, Low, Moderate and High | 4 |

Low, Moderate and High can share controls. Adding their row counts would count some controls multiple times. For CSF 2.0, two outcomes with linked inventory evidence can coexist with zero manually reviewed outcomes.

## External sources checked on 22 December 2026

The [file register](oscal-catalog-audit.csv) covers **98 JSON files** from nine additional repositories. Of these, 64 failed the CLI check and 34 passed, including one duplicate and one with warnings. The 33 distinct passing versions all loaded through **Pack library → Load catalogs** in Chromium, Firefox and WebKit. The download includes none of these external files.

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

The private development preview adds the 16 Australian and German entries plus two local SCF indexes to the 10 current NIST entries. That gives **28 selectable entries** and four historical ones. The 16 additions start in manual review. For example, a CBOM containing TLS records supplies no automatic decision against the BSI draft.

## Financial services

The local SCF 2026.4 development catalog has **275 mapped references**. To inspect a crosswalk, select the full SCF catalog in the development copy, open **Mapped references**, set **Source control** to **All controls** and search by name.

| Search | Local crosswalk result | Interpretation |
| --- | --- | --- |
| FFIEC | 217 mapping rows from 184 SCF controls | The September 2016 Information Security booklet of the IT Examination Handbook. This scope excludes the rest of the handbook. |
| PCI DSS | 1,209 mapping rows from 369 SCF controls in the main 4.0.1 reference | The self-assessment questionnaires appear separately. The viewer’s saved 6.3.2 inventory report has a narrower scope. |
| NCUA | No named reference in this copy | See [NCUA's ACET resources](https://ncua.gov/regulation-supervision/regulatory-compliance-resources/cybersecurity-resources/acet-and-other-assessment-tools). We found no issuer-published OSCAL catalog for NCUA or FFIEC in the sources checked. |

A mapping indicates where to investigate. A claim about compliance requires applicable requirements, supporting evidence and a decision for that scope.

## Reading the audit

The CSV records the exact source URL at the reviewed revision, SHA-256, OSCAL metadata, count of indexed rows, validator result and warning count. For the current revision, follow the publisher link in the table and repeat the checks. The register records a sample of available content and carries no endorsement or redistribution grant.

1. Compare the original bytes with the recorded digest using `shasum -a 256 catalog.json`.
2. Run `oscal-cli validate --no-color catalog.json`. This review used [OSCAL CLI 3.2.0](https://github.com/metaschema-framework/oscal-cli/releases/tag/v3.2.0). A failure describes that file under this validator. Review its exact errors, particularly for older model versions.
3. Inspect the [catalog index](../../src/catalog.js). The row count includes categories and withdrawn controls where present. The review screen filters both. Duplicate detection uses the catalog UUID and version.
4. Confirm publisher, release status, scope and terms of use. Resolve imports for a raw profile before loading it. Keep a local copy of the original.
5. Check [framework links](evidence-rules.md#framework-links) before interpreting a result. Loading a catalog indexes titles and identifiers. The viewer only runs the explicitly implemented checks.
