# Trace a control from baseline to evidence

BreachSAFE VISO evaluates recorded fields in a CycloneDX file. A passing check answers its own question. A reviewer decides whether the evidence covers the control for the system and period under review.

## Table of contents

1. [Select the baseline](#1-select-the-baseline)
2. [Check the source once](#2-check-the-source-once)
3. [Inspect the local SCF crypto preview](#3-inspect-the-local-scf-crypto-preview)
4. [Reconcile the numbers](#4-reconcile-the-numbers)
5. [Follow the export](#5-follow-the-export)

```text
Catalog or resolved profile                  Saved CycloneDX CBOM
            |                                          |
   Active control IDs                      SHA-256 of the source bytes
            |                                          |
   Explicit rule mapping                  Local checks on recorded fields
            |                                          |
            +--------------- match by rule ID ---------+
                                 |
                       Result per source
                         /            \
               Field observation     Reviewer and rationale
                       |                      |
               OSCAL finding           Review draft JSON
```

The [shared file reader](../../src/intake.js) checks each document root and validates pairs before opening them. New stages the files until you confirm the action. [Compare](../../src/compare.js) keeps saved reports available separately from the replaceable local files. An imported report keeps the original findings. A software-only inventory checks recorded identities and versions. The following example uses a CBOM.

## 1. Select the baseline

[The index builder](../../src/index-nist.cjs) checks the pinned NIST release archive. [The catalog reader](../../src/catalog.js) walks groups and nested controls. It flags categories and withdrawn rows. The browser accepts resolved catalogs and leaves remote imports closed.

[The review code](../../src/review.js) calls `activeRows` on the **selected** index. The bundled 800-53 Rev. 5 High index has 370 active controls. CM-8 and SC-13 have local evidence mappings. The Privacy baseline has neither control. The parent catalog never adds rows to a baseline.

[The NIST mappings](../../policies/references.json) associate `cm-8` with `asset-identity` and `software-identity`, and `sc-13` with `tls-inventory`. [rulesFor](../../src/review.js) looks up these bindings for a supported source. A mixed inventory can supply two separate tests for CM-8.

These links are BreachSAFE judgments about relevance. The publisher supplies the control text. Crosswalks, keywords and catalog titles confer no automatic credit. An imported copy must match the supported local SCF identifier and version for those links. Identifiers alone cannot authenticate a catalog.

## 2. Check the source once

[The browser evaluator](../../src/assess.js) reads the file locally and hashes the original bytes. For private prepared copies, [the preparation helper](../../src/prepare.py) verifies pack integrity and checks the CBOM digest against each source report. Open the framework selector, expand **Across catalogs** and choose **Rerun inventory checks** to repeat the field checks for the displayed inventory or comparison pair. A file without CBOM data cannot supply these checks.

- **asset-identity** counts cryptographic assets, names and distinct nonblank asset references.
- **tls-inventory** checks that each recorded TLS entry includes a reference, version and at least one named suite. With no TLS entries, it skips the check.
- [The SCF checks](../../src/scf.js) test additional fields. They appear under their mapped controls in the bundled SCF 2026.4 index and the optional cryptography preview.

The [browser loads OPA/Wasm](../../src/opa.js) once and evaluates the embedded policy in memory. Lula and sbom-tools are external to this workflow. The viewer does not contact the target or a database.

## 3. Inspect the local SCF crypto preview

For a reproducible example in the standard viewer, start with **SCF 2026.4** and search for `QTS-07`. The seven-control preview described below is a separate local development profile. The table lists supporting steps in the local assessment plan. Each step identifies a place to use evidence. None establishes completion of the entire step.

| Control | Supporting step | What the viewer tests | Still needed |
| --- | --- | --- | --- |
| CRY-04 | A03 | Recorded TLS fields and suite names | Coverage, maintenance and review history |
| QTS-07 | A02 | Tool attribution on a dated inventory | Discovery procedure and manual work |
| QTS-07.1 | A02, A05, A06 | Named algorithms, typed protocols and explicit subject links | Key lengths, libraries, validation records and completeness |
| QTS-07.2 | A03 | Start and end dates in certificate records, when present | Lifetime policy, key inventory and exposure review |
| QTS-09.3 | Manual | No automatic determination | Approved policy and validation requirements |
| QTS-09.5 | Manual | No automatic determination | Prohibitions and evidence of enforcement |
| TDA-21.1 | A05 | Dated CBOM and protocol identities, types and versions | Hardware, firmware, software and lifecycle evidence |

For **QTS-07**, a tool must appear by name under `metadata.tools.components`. A dated annotation must name that tool and reference at least one unique crypto asset. Each qualifying annotation counts once. An absent or ambiguous reference cannot establish attribution. The rule also requires a named subject and a timestamp.

The [policy](../../policies/inventory.rego) reports that test as `discovery-record`. The [SCF bindings](../../policies/scf.json) associate it with `QTS-07_A02`.

This checks what the file claims. It cannot authenticate the tool or establish that discovery covered every asset. Choose **How this was checked** on a result to inspect the paths, rule version, evaluation time and source digest.

## 4. Reconcile the numbers

In **Results**, **Controls with inventory results** counts controls with a field result for that subject. A gap counts as a result. Two inventories with five applicable checks each produce ten results across five controls. A skipped check contributes no result. **Manually reviewed for both** increments only after both source records have reviewer decisions. A review key combines catalog UUID, version, control ID and a fourth identifier. [New assessment](../../src/start.js) assigns a fresh review UUID at submission so repeated reviews of the same bytes keep separate decisions and attachments. For files opened directly, the source digest separates files even when reports share an OSCAL UUID. Export the draft before leaving the tab.

## 5. Follow the export

```text
assessment-results.json -> assessment-plan.json -> ssp.json
                                                -> profile.json -> catalog.json

finding.target.target-id       -> local objective ID in catalog.json
finding.related-observations   -> observation UUID in the result
observation.props              -> rule, review control, step IDs, source SHA-256
```

In a framework review, **Export → OSCAL Assessment Results** creates five linked documents per selected inventory with applicable checks. The generated plan describes the local field tests. It does not recreate the source framework's assessment plan. For QTS-07 the target is `discovery-record_obj`. The observation records `qts-07` and `QTS-07_A02` as context. The draft holds the manual decision and file metadata. **Save assessment (.zip)** preserves the file bytes too.

For general inventory checks, choose **CBOM evidence checks** and then **Export → Full OSCAL bundle (.zip)**. A prepared **.epack** remains the original artifact from the saved report. Reassessment never rewrites it. The browser validates the Assessment Results schema. Use [the CLI verification steps](../how-to/assess-cbom.md#export-and-verify) to check the other documents. Schema validation verifies structure. It cannot establish compliance or provenance.

[Explanation](README.md) · [Documentation](../README.md)
