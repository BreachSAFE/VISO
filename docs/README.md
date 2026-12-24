# BreachSAFE VISO documentation

[Assessment workflow and OSCAL terms](reference/assessment-workflow.md) · **[Learn OSCAL](explanation/oscal-overview.md)** · [Download the viewer](https://github.com/BreachSAFE/VISO-OSS/releases) · [Project home](../README.md)

Start with a control and follow it through review, evidence, remediation and export. The examples use fictional records. Download VISO and the practice files to work offline.

[![Four scenes from the NCUA, SCF and NIST reviews](images/viso-tour.webp)](tutorials/three-frameworks.md)

[Download the interactive tour](https://github.com/BreachSAFE/VISO-OSS/releases/download/v0.9.4-oss/BreachSAFE-VISO-tour.html) · [Follow the illustrated steps](tutorials/three-frameworks.md) · [Tour source](tutorials/viso-tour.html)

## Find your starting point

| If you are… | Start here | Then |
| --- | --- | --- |
| Reviewing several frameworks | [NCUA, SCF and NIST walkthrough](tutorials/three-frameworks.md) | [Verify the exports](how-to/verify-exports.md) |
| Briefing a security leader | [What the counts mean](explanation/oscal-overview.md#what-the-counts-mean) | [How SCF and NIST fit together](explanation/frameworks-and-scf.md) |
| Reviewing an assessment | [Trace a finding](tutorials/compliance-viewer.md) | [Verify the export](how-to/verify-exports.md) |
| Comparing inventories | [Two CBOMs](tutorials/compare-inventories.md) | [One SBOM](tutorials/software-inventory.md) |
| Integrating the viewer | [Architecture and stack](reference/compliance-viewer.md) | [File contracts](reference/oscal-models.md) |

## Contents

This handbook follows [Diátaxis](https://diataxis.fr/). Choose by the question you need answered.

| | Learning | Working |
| --- | --- | --- |
| Practical | [Tutorials](tutorials/README.md) | [How-to guides](how-to/README.md) |
| Conceptual | [Explanation](explanation/README.md) | [Reference](reference/README.md) |

### [Tutorials](tutorials/README.md)

Learn by following a complete example with a known result.

1. [Review your first OSCAL assessment](tutorials/compliance-viewer.md)
2. [Compare two inventories](tutorials/compare-inventories.md)
3. [Read a software inventory](tutorials/software-inventory.md)
4. [Review NCUA, SCF and NIST evidence](tutorials/three-frameworks.md)

### [How-to guides](how-to/README.md)

Complete a specific review or export task.

1. [Get started](how-to/new-launch.md)
2. [Check CycloneDX inventories](how-to/assess-cbom.md)
3. [Apply a framework or resolved baseline](how-to/apply-a-framework.md)
4. [Export and verify assessment evidence](how-to/verify-exports.md)
5. [Troubleshoot a review](how-to/troubleshoot.md)

### [Reference](reference/README.md)

Look up accepted files, check definitions, output fields and limits.

1. [OSCAL models and file support](reference/oscal-models.md)
2. [Evidence rules and coverage](reference/evidence-rules.md)
3. [BreachSAFE VISO reference](reference/compliance-viewer.md)
4. [Known limits](reference/limitations.md)
5. [OSCAL catalog sources and validation results](reference/oscal-sources.md)

### [Explanation](explanation/README.md)

Understand how controls, evidence and decisions relate.

1. [Learn OSCAL](explanation/oscal-overview.md)
2. [How SCF and NIST fit together](explanation/frameworks-and-scf.md)
3. [How a CBOM becomes assessment evidence](explanation/cbom-to-oscal.md)
4. [Trace a control from baseline to evidence](explanation/assessment-trace.md)

## Example files

[Complete TLS inventory](tutorials/example.cdx.json) · [Missing field](tutorials/example-gap.cdx.json) · [Software inventory](tutorials/example.sbom.json) · [OSCAL report](tutorials/example-assessment.json)

## Contributing

Each page answers one kind of question. Start with the reader’s outcome, use only synthetic examples and record the exact expected result. Update both indexes, verify the local links and run the browser tests after any workflow change. [Build and test](../README.md#development).
