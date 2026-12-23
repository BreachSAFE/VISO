# Tutorials

Learn by following a complete example with a known result. [All documentation](../README.md)

## Contents

1. [Review your first OSCAL assessment](compliance-viewer.md)
2. [Compare two inventories](compare-inventories.md)
3. [Read a software inventory](software-inventory.md)
4. [Review NCUA Part 748](#review-ncua-part-748)
5. [Review FFIEC Information Security](#review-ffiec-information-security)

## Review NCUA Part 748

Use the [Part 748 catalog](ncua-part-748.json) with a fictional credit union.
In **New assessment**, select **NCUA · 12 CFR Part 748** or the
[42-item cyber selection](ncua-cyber.json). Remove the sample inventory,
enter a subject and start the assessment.

The full catalog starts with 61 unreviewed items. Open **§ 748.1(c)** and compare the two timing
triggers in **Control statement**. Try the two manual steps with invented
timestamps. Never enter member details or confidential filing information.

This independent translation uses the [December 21, 2026 eCFR edition](https://www.ecfr.gov/api/versioner/v1/full/2026-12-21/title-12.xml?part=748).
It groups 25 regulatory items and 36 appendix guidance items. The proposed
[SCF 2026.4](https://securecontrolsframework.com/scf-releases/scf-2026-4) links
identify shared functions or supporting activities. Each decision needs its own evidence.

## Review FFIEC Information Security

Choose **FFIEC · Information Security** in **New assessment**, remove the sample
and enter a fictional institution. Start the assessment. All 79 procedures begin
unreviewed. Search for `ffiec-is-06-12` to review a configuration change using
a fictional approval record. Look for section II.C.10.a and the four candidate
SCF controls. Each needs separate evidence. The [catalog](ffiec-information-security.json)
and [source audit](https://github.com/BreachSAFE/breachsafe-oscal-ffiec) preserve
the booklet’s procedure order.
