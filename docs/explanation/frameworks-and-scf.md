# How SCF and NIST fit together

An organization may have one inventory process and several obligations that need evidence from it. The [Secure Controls Framework](https://securecontrolsframework.com/) groups common controls and related requirements. [NIST CSF](https://www.nist.gov/cyberframework) describes cybersecurity outcomes. [NIST SP 800-53](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final) provides a control catalog. The same evidence can matter to all three for different reasons.

## Table of contents

1. [A reusable fact](#a-reusable-fact)
2. [The local SCF profiles](#the-local-scf-profiles)
3. [When a mapping changes](#when-a-mapping-changes)

## A reusable fact

An inventory contains a TLS record with a version and a named cipher suite. A field check establishes that these values are present. An assessor can reuse the record while asking several distinct questions.

| Reviewer | Question left open | Useful additional evidence |
| --- | --- | --- |
| Inventory owner reviewing SCF CRY-04 | Are all managed systems represented and kept current? | Population reconciliation, ownership and collection history |
| Security lead reviewing CSF PR.DS-02 | Are relevant flows protected throughout the environment? | Data-flow scope, configuration evidence and operating records |
| Control owner reviewing SP 800-53 SC-13 | Which cryptographic mechanisms are required and enforced? | An approved standard, implementation evidence and documented exceptions |

A framework mapping says where to look. The test says which field was present. The reviewer decides whether the evidence addresses the control as implemented. The distinction prevents a single positive observation from silently approving unrelated obligations.

## The local SCF profiles

The build includes the SCF 2026.4 development index. The seven-control cryptography preview is an optional separate input. The preview can supply evidence for CRY-04, QTS-07, QTS-07.1, QTS-07.2 and TDA-21.1 when their necessary records are present. The preview excludes AST-04. The larger catalog includes it. Open **Catalogs → SCF 2026.4 → Mapped references** to explore the development mappings.

QTS-09.3 and QTS-09.5 need policy and enforcement records. A list of algorithms cannot supply an approval decision or establish that prohibited use was prevented. The [trace](assessment-trace.md) identifies the exact fields and remaining questions for each control.

## When a mapping changes

Before reusing a workpaper, compare the requirement, the population it covers and the review dates. A configuration export from one service can answer a question about that service while leaving the rest of the organization unreviewed.

A control ID may persist across revisions even when its text or scope changes. The reviewer needs the catalog identity, version and applicable baseline alongside the evidence. A mapping from a development copy needs separate verification against the authorized source. A matching UUID and version alone cannot authenticate a catalog.

[Learn OSCAL](oscal-overview.md) · [Evidence rules](../reference/evidence-rules.md) · [Load a framework](../how-to/apply-a-framework.md)

[Explanation](README.md) · [Documentation](../README.md)
