# BreachSAFE VISO handbook

Start with [one control](how-to/new-launch.md), bring an existing review, or [try the three-framework walkthrough](tutorials/three-frameworks.md). All training examples use fictional records.

## Table of contents

1. [Find your starting point](#find-your-starting-point)
2. [Handbook sections](#handbook-sections)
3. [Product tour](#product-tour)
4. [Example files](#example-files)
5. [Contributing](#contributing)

[Download VISO](https://github.com/BreachSAFE/VISO/releases/latest) · [Docker Hub](https://hub.docker.com/r/breachsafe/viso) · [Architecture](../ARCHITECTURE.md) · [Project home](../README.md)

## Find your starting point

| I need to… | Open | Check the result |
| --- | --- | --- |
| Prepare for a financial review | [NCUA and FFIEC scopes](reference/oscal-sources.md#financial-institution-reviews) | Confirm the selected revision and the number of items in scope. |
| Start from a policy or screenshot | [Create an assessment](how-to/new-launch.md) | Open **Evidence** to see which controls use the file. |
| Explain a backlog to leadership | [Decisions and follow-up](reference/assessment-workflow.md#review-summary-and-follow-up) | Compare the reviewed count with open, overdue and unassigned work. |
| Investigate a failed field check | [Inventory checks](how-to/assess-cbom.md) | Trace the observation to a field and rule. |
| Reopen yesterday’s assessment | [Resume from ZIP](how-to/verify-exports.md#resume-a-saved-assessment) | Confirm the subject, decisions and attachments before editing. |
| Share findings with an auditor | [Choose the right export](how-to/verify-exports.md#choose-the-artifact) | Check whether the recipient needs the manual decisions, the field results or both. |

**Before you reload**, save one assessment ZIP per reviewed framework. Dashboard and its archive live only in the current tab.

## Handbook sections

| If you want to… | Read |
| --- | --- |
| Learn by doing | [Tutorials](tutorials/README.md) |
| Complete a specific task | [How-to guides](how-to/README.md) |
| Look up a file limit, decision or rule | [Reference](reference/README.md) |
| Understand how the evidence supports a decision | [Explanation](explanation/README.md) |

## Product tour

[![The same review workflow applied to NCUA, SCF and NIST, followed by the combined dashboard](images/viso-tour.webp)](tutorials/three-frameworks.md)

[Download the interactive tour](https://github.com/BreachSAFE/VISO/releases/latest/download/BreachSAFE-VISO-tour.html) · [Follow the illustrated steps](tutorials/three-frameworks.md) · [Tour source](tutorials/viso-tour.html)

## Example files

Download the original JSON. On GitHub, use **Download raw file**. A saved GitHub page includes HTML that VISO cannot read as inventory data.

| Practice file | Expected result |
| --- | --- |
| [Complete TLS inventory](tutorials/example.cdx.json) | Both general cryptographic inventory checks pass. |
| [Incomplete TLS inventory](tutorials/example-gap.cdx.json) | The TLS record lacks a named cipher suite. |
| [Software inventory](tutorials/example.sbom.json) | One of two libraries lacks a version. |
| [OSCAL report](tutorials/example-assessment.json) | One finding points to one observation. |

## Contributing

Use the [architecture guide](../ARCHITECTURE.md) to locate the source of a behavior. Choose one home for each instruction, link it from the relevant section index and use fictional examples. [Build and test](how-to/build.md) the documented steps before changing screenshots or expected results.
