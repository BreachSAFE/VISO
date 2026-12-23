<!-- SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
     SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# VISO OSCAL coverage and priorities

**December 23, 2026 · VISO focus build.** Start with the [51 bundled indexes](catalogs.csv),
[275 SCF references](references.csv) and [eight rejected candidate files](candidates.csv).
These are product planning recommendations. Determine applicability for the actual legal entity, service, data and date.

1. [What ships](#what-ships)
2. [What to build next](#what-to-build-next)
3. [How to ship a pack](#how-to-ship-a-pack)
4. [Reproduce the audit](#reproduce-the-audit)

## What ships

The download has 46 selectable catalogs and profiles, eight with inventory links and 38 for manual review.
Five historical indexes remain outside selection. The 14,491 selectable rows include overlapping profiles.
SCF has 1,606 controls and 81,216 reference rows. A reference identifies a possible relationship.
It does not supply the full source, prove coverage or award credit.

| Selection | Review items | Questions | Evidence requests¹ | Suggested improvements |
| --- | ---: | ---: | ---: | ---: |
| SCF 2026.4 | 1,606 | 1,606 | 968 | 0 |
| [NCUA Part 748](https://github.com/BreachSAFE/breachsafe-oscal-ncua) | 61 | 61 | 61 | 61 |
| NCUA cybersecurity subset | 42 | 42 | 42 | 42 |
| [FFIEC Information Security](https://github.com/BreachSAFE/breachsafe-oscal-ffiec) | 79 | 79 | 79 | 79 |
| DORA requirements / implementation drafts | 31 / 12 | 0 | 0 | 0 |
| EU AI Act community selection | 50 | 0 | 0 | 0 |
| NIST AI RMF | 72 | 0 | 0 | 0 |

¹ Counts show items with at least one recognized field in VISO. SCF also provides implementation and maturity guidance.
The NCUA subset shares controls with the full selection. No totals here represent distinct legal obligations.

## What to build next

[Check existing OSCAL sources](reuse.md) before authoring controls. The [88-file audit](sources.csv) includes
coverage, licenses, checksums, resolved profiles and VISO import results.

| Order | Audience | Deliverable | First acceptance test |
| --- | --- | --- | --- |
| 1 | [AI and privacy](europe.md#check-us-state-changes) | Dated California and Colorado profiles, plus role and evidence prompts for existing AI selections | A fictional lending decision yields separate California and Colorado duties. Switching the assessment date changes only applicable rules. |
| 2 | [Banks](banking.md) | GLBA by regulator, separate Regulation P and incident timelines | A bank, credit union and covered nonbank route to different source citations and notification rules. |
| 3 | [Public issuers](banking.md) | SOX §§302/404, IT general controls and SEC disclosures | Trace a change from approval through financial reporting risk, testing, exception and sign-off. Gate auditor attestation. SCF’s 17 SOX links reach only four controls. |
| 4 | [European financial institutions](europe.md#complete-dora) | Finish DORA with the ICT third-party register first | Flag a contract missing its service, responsible entity or supported function. Reconcile filing fields to 2024/2956. |
| 5 | [Hospitals](healthcare.md) | HIPAA Security, Privacy and Breach, Part 2 and program-specific profiles | Route fictional records by role, data type and consent. Test both sides of the 2027 Privacy rule transition. |
| 6 | [Enterprise hardware, software and cloud](supplier-government.md) | SSDF, supplier assurance, EU CRA, SBOM, hardware inventory and module evidence | Link one product release to components, support dates, supplier evidence and an applicable contract. |
| 7 | [Government](supplier-government.md) | Import FedRAMP CR26 JSON by class. Reuse NIST baselines and add contract, CMMC, CJIS and state profiles | Keep agency, cloud provider and contractor scopes distinct. Apply the revision specified by the contract. |
| 8 | [European operations](europe.md) | NIS2 country profiles, GDPR roles and covered service requirements | Record the jurisdiction and any sector-specific rule before creating an incident task. |

Next, evaluate the [FFIEC development and acquisition booklet](https://www.ffiec.gov/news/press-releases/2024/pr-09-29),
[NIST crypto agility](https://csrc.nist.gov/pubs/cswp/39/upd1/considerations-for-achieving-crypto-agility/final)
and [PQC transition](https://csrc.nist.gov/pubs/ir/8547/final) as separate review packs.
Check reuse terms before distributing ISO, PCI, SOC 2 or HITRUST text. Keep licensed uploads private.

## How to ship a pack

Keep one verified source per instrument and use [OSCAL profiles](https://pages.nist.gov/OSCAL/learn/concepts/layer/control/profile/)
for roles, dates and scope. Preserve the source bytes, publisher, digest, effective date, compliance deadline,
enforcement policy and supersession history. Review primary registers before release and when amendments appear.

Make each reviewable item traceable to the source with a question, improvement, evidence request, test and owner.
Record unassigned scope explicitly. Reuse an evidence file by digest while keeping each decision independent.
Validate JSON and YAML, resolve profiles, compare CSV and PDF rows, then test offline import and export.
Keep drafts and future rules outside active scoring until applicable. The decision log should explain any exclusions.

## Reproduce the audit

From a checkout with the [build prerequisites](../../../README.md), run the following.

```sh
npm run build
node scripts/audit-catalogs.cjs
```

The [audit script](../../../scripts/audit-catalogs.cjs) reads the packaged HTML, including compressed sources,
and regenerates the first two CSVs. For a candidate, download the exact URL in the third CSV, compare SHA-256,
then run `oscal-cli validate` on the file using [3.2.0](https://github.com/metaschema-framework/oscal-cli/releases/tag/v3.2.0).
The [implementation audit](implementation.md) records code sizes and checks.
