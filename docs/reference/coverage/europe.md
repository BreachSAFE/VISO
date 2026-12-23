<!-- SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
     SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Europe and AI coverage

Reviewed December 23, 2026. [Catalog inventory](catalogs.csv) · [Reference counts](references.csv) · [Candidate validation](candidates.csv)

1. [Complete DORA](#complete-dora)
2. [Prioritize European product and privacy work](#prioritize-european-product-and-privacy-work)
3. [Use the AI content we have](#use-the-ai-content-we-have)
4. [Check US state changes](#check-us-state-changes)

## Complete DORA

The [current Archimera revision](https://github.com/Archimera/dora-oscal/tree/1ae1c4ec8bc92d0ddad8516623217ff67cbe87f8)
matches both viewer indexes. Its 31 requirement records cover Articles 5 and 6. The 12 implementation
records address Article 5. Both the focus and enterprise checkouts have these inputs. They are drafts.
SCF provides 447 DORA links and 740 links to **draft** JC 2023 86. Retain those source labels.
Review every proposed relationship against the applicable final act.

| Build order | Scope and primary sources | Minimum review artifact |
| --- | --- | --- |
| 1 | [DORA](https://eur-lex.europa.eu/eli/reg/2022/2554/oj/eng) Arts. 2–4 and 28–30, [2024/2956](https://eur-lex.europa.eu/eli/reg_impl/2024/2956/oj/eng) | Entity, service, function, provider, contract, subcontracting and exit register. Check for missing links using fictional vendors. |
| 2 | Arts. 17–23, [classification](https://eur-lex.europa.eu/eli/reg_del/2024/1772/oj/eng), [timelines](https://eur-lex.europa.eu/eli/reg_del/2025/301/oj/eng), [forms](https://eur-lex.europa.eu/eli/reg_impl/2025/302/oj/eng) | A synthetic event timeline with distinct classification, notification, receipt and follow-up records. |
| 3 | Arts. 5–16 and [final 2024/1774](https://eur-lex.europa.eu/eli/reg_del/2024/1774/2024-06-25/eng) | Preserve useful source IDs. Separate full and simplified risk management profiles. Test approval, change, inventory and recovery evidence. |
| 4 | Arts. 24–27 and 31–45 | Separate resilience exercise records, designated provider oversight, authority responsibilities and voluntary information sharing. |

Reconcile every article and applicable secondary instrument before claiming full coverage. Mark definitions,
permissions, exclusions and authority duties separately. Keep the regulator's filing format distinct from OSCAL.
Replace each superseded draft when its reviewed successor ships.

## Prioritize European product and privacy work

- **[Cyber Resilience Act](https://digital-strategy.ec.europa.eu/en/policies/cra-summary).** Model manufacturer and distributor roles, product versions, support periods, SBOMs and reporting records. Separate September 11, 2026 reporting from December 11, 2027 general application.
- **[NIS2](https://eur-lex.europa.eu/eli/dir/2022/2555/en).** Check sector, size, jurisdiction and national implementation. Apply [2024/2690](https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=CELEX%3A32024R2690) only to specified services. Evaluate the [sector-specific rules](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=uriserv%3AOJ.C_.2023.328.01.0002.01.ENG) before duplicating financial reporting tasks.
- **[GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).** Separate controller and processor profiles. Begin with processing records, contractual duties, risk assessments, data subject requests and breach decisions. Keep each country’s supplements explicit.
- **Import candidates.** Eight [OpenKRITIS beta catalogs](https://www.openkritis.de/oscal/) failed full validation with OSCAL CLI 3.2.0. The detailed [audit](candidates.csv) records original hashes, duplicate links, missing statements and other constraint failures. Recheck new upstream releases before bundling. A rejected serialization says nothing about the validity of the law.

## Use the AI content we have

- The [NIST AI RMF](https://github.com/usnistgov/oscal-content/releases/tag/v1.6.0) has 91 indexed entries and 72 selectable outcomes. Only 71 contain statement prose. The upstream `MANAGE_4.2` overview contains its outcome and the suggested-action statement is empty. Preserve that distinction.
- The [EU AI Act community catalog](https://github.com/olon-standards/eu-ai-act-oscal/tree/70b6bbeb2343d7b4ede1474823adc268ea7e4909) has 50 entries. Compare actor, risk category, annex and application date against the [amended text](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32026R1744). Add provider, deployer and general-purpose model profiles. Include a use register, notices, oversight, reviews, incidents and version history.
- [NIST AI 600-1](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence) has 408 SCF references. Use it for generative AI evidence. Treat ISO/IEC 42001 as a licensed-source integration pending rights review. Neither is a standalone bundled selection.

## Check US state changes

| Jurisdiction | Verified change | What to create |
| --- | --- | --- |
| California | [CCPA §1798.105](https://cppa.ca.gov/regulations/pdf/20270101_ccpa_statute.pdf#page=4) expands deletion on January 1, 2027 under [SB 923](https://privacy.ca.gov/2026/09/california-expands-privacy-protections-by-strengthening-deletion-rights/). [Regulation §7200](https://cppa.ca.gov/regulations/pdf/ccpa_regs_coic.pdf#page=92) requires compliance for covered significant decision uses of automated decisionmaking technology (ADMT) by January 1, 2027 or upon later use. | Test deletion of data collected about a person from other sources. Separately check pre-use notice, access, applicable opt-outs and exceptions. Schedule privacy risk assessments and cybersecurity audits by threshold. |
| Colorado | [SB26-189](https://leg.colorado.gov/bills/SB26-189) replaces SB24-205. [Statutory duties](https://coag.gov/ai/) begin January 1, 2027. [Adopted 4 CCR 904-6](https://www.sos.state.co.us/CCR/eDocketDetails.do?trackingNum=2026-00360) takes effect January 14. The [December 11 AG letter](https://coag.gov/app/uploads/2026/12/2026.12.11-ADMT-Chatbot-Cover-Letter_.pdf#page=3) states the office will defer ADMT enforcement for three months after that effective date. | Separate developer, deployer and chatbot operator duties. Capture decision impact, disclosure, correction and meaningful human review. Store enforcement policy apart from statutory dates. |

Add separate screening for [California frontier-model developers](https://oag.ca.gov/sb53),
[California’s September legislation](https://www.gov.ca.gov/2026/09/30/californias-nation-leading-ai-framework-just-got-stronger-governor-newsom-signs-more-first-in-the-nation-worker-protections-and-more/),
[Texas HB 149](https://capitol.texas.gov/billlookup/History.aspx?Bill=HB149&LegSess=89R)
and [NYC employment tools](https://www.nyc.gov/site/dca/businesses/faq-automated-employment-decision-tools.page).
Confirm chapter text, enforcement status and exclusions before creating assessment criteria.
