# Learn OSCAL

A checkout inventory can list installed libraries. It cannot identify the executive who approved a payroll access exception. Reviewers need a way to connect each question with the right evidence. OSCAL provides a common format for the requirements, assessment plan, observations and findings.

## Table of contents

1. [What each standard contributes](#what-each-standard-contributes)
2. [How the models fit together](#how-the-models-fit-together)
3. [Where the finding comes from](#where-the-finding-comes-from)
   1. [Software versions](#software-versions)
   2. [Cryptographic inventory](#cryptographic-inventory)
   3. [Executive accountability](#executive-accountability)
4. [How a control mapping works](#how-a-control-mapping-works)
5. [What the counts mean](#what-the-counts-mean)
6. [What belongs in an audit record](#what-belongs-in-an-audit-record)

[Documentation](../README.md) · [Software inventory](../tutorials/software-inventory.md) · [Compare cryptographic inventories](../tutorials/compare-inventories.md) · [OSCAL model reference](../reference/oscal-models.md)

![The governance example asks who approved a payroll access exception and what evidence supports the decision](../images/oscal-overview.png)

## What each standard contributes

[NIST OSCAL](https://pages.nist.gov/OSCAL/learn/concepts/layer/) stands for **Open Security Controls Assessment Language**. It gives software and people a common way to describe requirements, implementations and assessments. An organization chooses the requirements and decides what evidence suffices.

| Question | Source | Example |
| --- | --- | --- |
| What outcome matters? | [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework) | CSF 2.0 PR.DS-02 concerns protection of data in transit |
| What control applies? | [NIST SP 800-53](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final) | SC-13 addresses cryptographic protection |
| How can we organize related requirements? | [Secure Controls Framework](https://securecontrolsframework.com/) | SCF CRY-04 concerns an inventory of suites and protocols |
| What did the collector record? | [CycloneDX CBOM](https://cyclonedx.org/capabilities/cbom/) or [SBOM](https://cyclonedx.org/capabilities/sbom/) | Cryptographic assets or software components |
| What did the test establish? | [OSCAL Assessment Results](https://pages.nist.gov/OSCAL/learn/concepts/layer/assessment/assessment-results/) | An objective, its finding and supporting observations |

**SCF and CSF are different frameworks.** An SCF control may relate to several CSF outcomes. The relationship carries context. Each outcome still has its own scope, evidence needs and accountable reviewer.

## How the models fit together

NIST organizes the models into [control](https://pages.nist.gov/OSCAL/learn/concepts/layer/control/), [implementation](https://pages.nist.gov/OSCAL/learn/concepts/layer/implementation/) and [assessment](https://pages.nist.gov/OSCAL/learn/concepts/layer/assessment/) layers. Arrows below show the direction of document references in the viewer's five-file export.

```mermaid
flowchart RL
  subgraph Assessment
    AR["Assessment Results"] -->|import-ap| AP["Assessment Plan"]
  end
  subgraph Implementation
    SSP["System Security Plan"]
  end
  subgraph Control
    PROFILE["Profile"] -->|imports| CAT["Catalog"]
  end
  AP -->|import-ssp| SSP
  SSP -->|import-profile| PROFILE
```

A **catalog** defines controls. A **profile** selects or tailors a baseline. Resolving a profile produces a catalog for the selected scope. This matters when a parent catalog has hundreds of controls that a particular baseline excludes.

A **component definition** can supply reusable implementation information to a system owner. The **system security plan** describes the actual system boundary and implementation. In a viewer-generated bundle the boundary is deliberately narrow, covering the supplied inventory and the local checker. An enterprise SSP needs the organization’s real system description and implementation statements.

An **assessment plan** describes the intended work. **Assessment Results** record the findings and observations. A **plan of action and milestones**, commonly called a POA&M, tracks how the organization addresses identified issues. It is a separate record. The viewer has no authority to assign owners, accept risk or promise dates.

## Where the finding comes from

In **OSCAL**, switch between **Field missing** and **Field recorded** in either practice inventory. Both examples use the same local checks as an imported file. They leave your current assessment and review draft untouched.

### Software versions

The [checkout SBOM](../tutorials/example.sbom.json) lists two libraries. Only one has a version. The observation records that count and the finding for `software-version_obj` is **Not satisfied**. Recording the second version satisfies the objective. To verify that those versions are actually deployed, compare the SBOM with the release manifest.

### Cryptographic inventory

The [example with a gap](../tutorials/example-gap.cdx.json) has a TLS protocol record with a reference and version. It lacks `cipherSuites`. The [local evaluator](../../src/assess.js) checks whether each recorded TLS entry has all the required fields.

| Link | Value in this example |
| --- | --- |
| Observation | Zero of one TLS records contain all expected fields |
| Rule | `tls-inventory` |
| Finding target | `tls-inventory_obj` |
| Finding status | `not-satisfied` |
| Supporting record | The observation UUID referenced by the finding |
| Input identity | SHA-256 of the exact inventory file |
| Reviewer question | Is the field absent in the source, omitted during collection or outside the intended scope? |

The [complete example](../tutorials/example.cdx.json) has a named suite. Its objective is satisfied. Both examples leave the same broader question open. The file alone cannot establish that every relevant connection enforces the required protections.

### Executive accountability

An inventory cannot establish who makes security decisions. Ask for a charter naming the executive, then check the minutes for evidence of decisions during the review period. If the minutes are missing, record **Needs evidence**, identify the reviewer and explain what to request.

**Save & Exit** keeps this decision in the current tab. If you have the charter, attach it with **Add evidence** before saving. For a review started with **New**, choose **Export → Save assessment (.zip)** to keep the files with the decision. **Review draft JSON** alone saves only the decision and file metadata. The OSCAL ZIP covers applicable automated checks. Manual decisions stay in the review record.

## How a control mapping works

The same narrow field check can support three conversations.

| Context | What the reviewer still needs |
| --- | --- |
| CSF PR.DS-02 | The relevant data flows, how protection is enforced and how integrity and availability are verified |
| SP 800-53 SC-13 | The required cryptographic uses, authorized mechanisms and evidence of actual implementation |
| SCF CRY-04 | A reconciliation to the full population of systems, ownership and evidence of maintenance |

The [viewer mappings](../../src/review.js) connect a rule to an active control in a particular index. They are BreachSAFE judgments about relevance. They do not establish equivalence between frameworks. A local result target remains the field objective even when the exported observation identifies a framework control. [Read the SCF example](frameworks-and-scf.md).

## What the counts mean

Two inventories can each supply two observations. Across the two files the viewer displays **four checks**, **two distinct CSF outcomes with evidence** and initially **zero outcomes manually reviewed for both**. The denominator of 106 is the active outcome set in the bundled CSF index. Categories and withdrawn entries are excluded.

A failed check still adds evidence. A skipped check supplies none. A reviewer decision can request more evidence. These three counts answer different questions, so none is an organizational compliance percentage.

## What belongs in an audit record

The source bytes establish which input was examined. The rule version and run time identify the procedure and when it ran. An observation describes the facts. A finding judges the specific objective. A review decision records a person's judgment and rationale for the applicable control. An assigned remediation action belongs to a separate process.

A reviewer can reconcile the [five-document export](../how-to/verify-exports.md) with the original inventory and the draft. A prepared `.epack` carries an earlier saved report and its artifacts. A fresh review can change without changing that historical record. File integrity, signer identity, schema validity and evidence sufficiency are four separate questions.

[Next tutorial · Compare two inventories](../tutorials/compare-inventories.md) · [All explanations](README.md)
