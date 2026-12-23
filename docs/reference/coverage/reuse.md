<!-- SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
     SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# OSCAL sources to reuse

**23 December 2026.** The [88-file audit](sources.csv) separates validation, profile resolution and VISO import.
Start with NIST’s healthcare guide. Review rights, applicability and amendments before distributing any external catalog.

1. [What already exists](#what-already-exists)
2. [What needs work](#what-needs-work)
3. [How to reproduce](#how-to-reproduce)

## What already exists

| Source | Verified scope | Recommendation |
| --- | --- | --- |
| [NIST SP 800-66 Rev. 2](https://github.com/usnistgov/capordino/tree/72bb0b9d1d15caafbb3d82f6777b395d9ba8983d/catalogs/nist.gov/sp_800_66) | 104 activities, 309 descriptions, 501 sample questions | Keep the [HIPAA Security guide](https://csrc.nist.gov/pubs/sp/800/66/r2/final) separate from Privacy and Breach rules. VISO indexes all questions as guidance. Expose their IDs and nesting before adding evidence requests. |
| [OSCAL Compass GDPR](https://github.com/oscal-compass/agentic-agile-authoring/blob/bc0883cafab6067c25e05b65570c367a464c0e08/skills/compliance-mapping/examples/EU-GDPR.catalog.json) | 99 articles | Use this community example as an index. Check each article before assigning duties to a role. |
| [Tumult DORA](https://github.com/mwigge/tumult/tree/56563ef2c4cf1793f1e3d31e7b650e794ca1602d/docs/downloads/dora) | 58 controls, profiles selecting 7 and 44 | Compare article citations with the existing 31 and 12 items. Counts overlap. |
| [Bulletproof](https://github.com/BulletproofSoftwareAI/bulletproof-compliance/tree/bdf9ebc622c73219766b00059cc404b6652c5693/src/bpc/controls/catalogs/bpc) | 16 NYDFS section summaries and 14 SOX §404 IT controls | Keep the publisher’s scope labels. Review exemptions and §302 separately. |
| [Archstone](https://github.com/khanssen/oscal-nist-800-171r2) | 110 SP 800-171 Rev. 2 requirements, 320 assessment objectives, 110 warnings | Evaluate for [CMMC Level 2](https://www.ecfr.gov/current/title-32/subtitle-A/chapter-I/subchapter-G/part-170/subpart-A/section-170.4). Retain attribution and identify the community author. |
| [CIS Controls](https://bitbucket.org/cis-it-workspace/cis-controls-v8.1_oscal/src/c97fa0838bb20c435499ab2575e1410f5d304212/) | 18 controls and 153 safeguards in identical catalog structures across JSON, XML and YAML | Check [distribution terms](https://api.bitbucket.org/2.0/repositories/cis-it-workspace/cis-controls-v8.1_oscal/src/c97fa0838bb20c435499ab2575e1410f5d304212/LICENSE.md) before commercial use. |

## What needs work

- **False positives.** The [SEC profile](https://github.com/grcwarlock/oscal-catalog-library/tree/ea49c4c05c8c62098b3766fd8f26b862fb5181f4/sec-cyber-oscal) passes alone. Its source and resolved catalog fail, and all 20 statements repeat placeholder text. The same publisher’s CMMC output passes after resolution despite an invalid source.
- **Provenance.** [CKodex](https://github.com/ckodex-labs/ckodex-xoscal/tree/79bb1e1ff03dfe19c4617ad1f579473b06442364/data/frameworks) supplies working EU AI, DORA and NIS2 profiles. Reconcile [upstream terms](https://github.com/intuitem/ciso-assistant-community/blob/main/LICENSE.md) and dated references. The 212-action GenAI catalog failed 49 constraints.
- **Other formats.** [FedRAMP CR26.v33](https://www.fedramp.gov/2026/sources/rules/) provides class B, C and D rules in its own JSON. The included OSCAL master catalog covers NIST 800-53. SCF has 128 FTC GLBA mappings. Its original 2026.4 OSCAL file fails parsing at line 1281939 on a non-URI link.
- **Open searches.** No current standalone OSCAL catalog was verified for GLBA, Regulation P, [CECL](https://publishedguides.ncua.gov/examiner/content/examinersguide/AllowanceCreditLoss/ExamProcedures.htm), [California ADMT](https://cppa.ca.gov/regulations/ccpa_updates), [Colorado SB26-189](https://leg.colorado.gov/bills/SB26-189), NIST IR 8547 or CSWP 39. Keep these searches open.

## How to reproduce

Of 48 catalog files, 23 passed full [OSCAL CLI 3.2.0](https://github.com/metaschema-framework/oscal-cli/releases/tag/v3.2.0) validation.
Consolidating CIS formats left 21 catalogs. Both VISO editions loaded 19 in temporary sessions and recognized EU AI Act and SP 800-171 Rev. 3 as bundled.
No external candidate was added to defaults. None supplied a dedicated VISO question field.

Verify the CSV digest for each download. Retain the original and its notices. Validate each local dependency before resolving profiles.

```sh
shasum -a 256 catalog.xml
oscal-cli validate catalog.xml
oscal-cli convert --to=json catalog.xml catalog.json
oscal-cli validate catalog.json
oscal-cli validate profile.json
oscal-cli profile resolve --to=json profile.json resolved.json
oscal-cli validate resolved.json
```

In Frameworks, import the catalog or resolved JSON. Compare IDs and field counts with the CSV.
Blank cells mean untested or inapplicable. A zero records a measured absence. Eight profiles received schema checks only.
The 15 resolved outputs passed eight times and failed seven times. Scope and licensing still require human review.
