<!-- SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
     SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Government buyers and enterprise technology suppliers

**December 23, 2026.** Scope each review by buyer, contract and amendments, information handled, product version, deployment model and market. A supplier selling servers, firmware, software and cloud services may need four separate evidence sets.

1. [Federal systems and cloud](#federal-systems-and-cloud)
2. [Procurement and defense](#procurement-and-defense)
3. [States and local government](#states-and-local-government)
4. [Hardware and software](#hardware-and-software)
5. [International markets](#international-markets)

## Federal systems and cloud

- **FISMA.** [44 USC § 3554](https://uscode.house.gov/us/usc/t44/s3554/) covers agency programs, including systems contractors operate on an agency's behalf. Use [RMF](https://csrc.nist.gov/pubs/sp/800/37/r2/final), [FIPS 199](https://csrc.nist.gov/pubs/fips/199/final) categorization, [FIPS 200](https://csrc.nist.gov/pubs/fips/200/final) minimums and [SP 800-53, 53A and 53B release 5.2.0](https://csrc.nist.gov/news/2025/nist-releases-revision-to-sp-800-53-controls) for control selection, tailoring and assessment.
- **FedRAMP.** [CR26 v33](https://github.com/FedRAMP/rules/releases/tag/CR26.v33), released December 3, provides [class-specific JSON](https://www.fedramp.gov/2026/sources/rules/) for 20x A–C and Rev5 B–D. [New Rev5 applications close June 11, 2027](https://www.fedramp.gov/notices/0020/). [Existing certifications](https://www.fedramp.gov/2026/providers/updating/changes/) can continue through at least December 31, 2028 under current plans. Track [20x Class D](https://www.fedramp.gov/notices/0023/) and the [agency Cloud Authorization Management Framework](https://www.fedramp.gov/notices/0024/) as pilots.
- **OSCAL.** Start with [NIST content 1.6.0](https://github.com/usnistgov/oscal-content/releases/tag/v1.6.0) for 800-53 and resolved baselines, 800-171/172 Rev. 3, SSDF, CSF 2.0 and AI RMF. Preserve FedRAMP's separate rule identifiers. The [package rules](https://www.fedramp.gov/2026/providers/updating/changes/) permit OSCAL selectively.

## Procurement and defense

- **Federal contract information.** Check [FAR 52.204-21](https://www.acquisition.gov/far/52.204-21) and agency adoption of [Part 40 deviations](https://www.acquisition.gov/far-overhaul/far-part-deviation-guide/far-overhaul-part-40), including 52.240-93 and sourcing prohibitions under 52.240-91. Track [FAR Case 2026-001](https://www.govinfo.gov/content/pkg/FR-2026-06-23/html/2026-12559.htm) as proposed. Capture [Section 508](https://www.section508.gov/buy/define-accessibility-criteria/) accessibility criteria and requested reports per product.
- **CMMC.** [Defense deviation 2026-O0025 Rev. 3](https://www.acq.osd.mil/dpap/dars/classdev/DFARS_RFO/Part-240/2026-O0025_Rev3_TAB_A_Deviation_Memo.pdf) suspends the November Phase II transition, permits Level 1 or 2 self-assessments and retains SP 800-171 Rev. 2 under DFARS 252.204-7012 for covered defense information. Check actual amendments before changing scope. Keep the [Rev. 3 publication](https://csrc.nist.gov/pubs/sp/800/171/r3/final) distinct.

## States and local government

- Check buyer adoption of [GovRAMP](https://govramp.org/faqs), formerly StateRAMP. [TX-RAMP 4.0](https://dir.texas.gov/sites/default/files/2026-02/TX-RAMP%20Program%20Manual%204.0.pdf) assigns Level 1 to low impact and Level 2 to moderate or high. Verify reciprocity under § 9.1.
- For criminal justice or federal tax information, check [FBI CJIS 6.1](https://le.fbi.gov/cjis-division/cjis-security-policy-resource-center) or [IRS Publication 1075](https://www.irs.gov/pub/irs-pdf/p1075.pdf). The [2026 IRS revision](https://www.irs.gov/pub/irs-dft/p1075--dft.pdf) remains a draft. [ADA Title II web and mobile deadlines](https://www.ada.gov/assets/pdfs/2026-ifr.pdf) moved to April 26, 2027 or 2028 by entity type and population.

## Hardware and software

- [OMB M-26-05](https://www.whitehouse.gov/wp-content/uploads/2026/01/M-26-05-Adopting-a-Risk-based-Approach-to-Software-and-Hardware-Security.pdf) rescinded M-22-18 and M-23-16. Agencies tailor hardware and software assurance. Check contract terms for attestations and SBOM requests.
- Use [SSDF 1.1](https://csrc.nist.gov/pubs/sp/800/218/final) for development evidence and track [1.2 as draft](https://csrc.nist.gov/pubs/sp/800/218/r1/ipd). [2026 joint SBOM guidance](https://content.govdelivery.com/accounts/USDHSCISA/bulletins/422a7eb) updates the 2021 NTIA baseline with fields including hash, license, tool and generation context. Pair hardware bills of materials with [SP 800-161](https://csrc.nist.gov/pubs/sp/800/161/r1/upd1/final) supplier reviews.
- Where required, verify the exact module and configuration against [CMVP](https://csrc.nist.gov/projects/cryptographic-module-validation-program). FIPS 140-2 validations moved to historical status after September 21, 2026. Check 140-3 for new systems. For national security systems, review [NIAP](https://www.nsa.gov/about/cybersecurity-collaboration-center/standards-and-certifications/) product evaluations separately.

## International markets

- **EU.** [Cyber Resilience Act](https://digital-strategy.ec.europa.eu/en/policies/cra-summary) Article 14 reporting began September 11, 2026. Most product duties apply December 11, 2027. Separately check national [NIS2](https://eur-lex.europa.eu/eli/dir/2022/2555/oj/eng) implementation for covered electronics manufacturers and service providers.
- **Connected consumer devices.** Screen product scope, exclusions, support periods and statements of compliance under [UK PSTI](https://www.gov.uk/government/publications/the-uk-product-security-and-telecommunications-infrastructure-product-security-regime) since April 29, 2024 and [Australia's smart device rules](https://www.homeaffairs.gov.au/about-us/our-portfolios/cyber-security/security-standards-for-smart-devices) since March 4, 2026.
