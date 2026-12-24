<!-- SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
     SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0 -->

# BreachSAFE VISO architecture

VISO runs a control review in a browser tab. The standalone download and the container serve the same HTML. The application holds source files, control decisions and attachments in memory. **Save assessment** is the persistence boundary.

## Table of contents

1. [System map](#system-map)
2. [Build and distribution](#build-and-distribution)
3. [What a field check can decide](#what-a-field-check-can-decide)
4. [Review state and identity](#review-state-and-identity)
5. [Export contracts](#export-contracts)
   1. [Does the standard image include epack?](#does-the-standard-image-include-epack)
6. [Change and verification guide](#change-and-verification-guide)

[Quick start](README.md#quick-start) · [Handbook](docs/README.md) · [Evidence rules](docs/reference/evidence-rules.md) · [Build and verify](docs/how-to/build.md)

## System map

```text
BUILD
  Catalog indexes + mappings ─┐
  Rego ──> OPA ──> Wasm ──────┤
  OSCAL schema ──> Ajv code ──┼──> build.cjs ──> index.html
  UI + fonts + icons ─────────┘                     │
                           ┌────────────────────────┴────────────┐
                      Open local file                 Static HTTP on :8080
                           └────────────────────────┬────────────┘
BROWSER TAB                                         v
  New ──> catalog + scope + subject ───────> assessment ID
  Files ─┬─> supporting bytes ─────────────> Evidence + control links
         ├─> inventory ──> OPA/Wasm ───────> field results ─┬─> OSCAL ZIP
         └─> existing OSCAL results ──> inspect or compare  │
                                                            v
  Reviewer ──> decision + rationale ────────────────> controlResult()
                  │                                      │
                  │                     Controls / Remediation / Results
                  v
  Save assessment ──> ZIP ──> verify, restore and rerun ──> New assessment
```

The browser reads user-selected files locally. The [container](Dockerfile) runs BusyBox HTTPD as UID 65532 and serves `/www/index.html`. There is no upload API, database, identity service, policy daemon or durable server session. The loopback address in the quick start limits the published port to this machine. Opening an external reference or community link leaves the viewer.

## Build and distribution

| Stage | Code | Contract |
| --- | --- | --- |
| Policy | [compile.sh](policies/compile.sh) · [inventory.rego](policies/inventory.rego) | Strict Rego check, then compile `inventory/assess` to WebAssembly. The HTML carries the policy bytes and their SHA-256. |
| Catalogs | [bundled-catalogs.js](src/bundled-catalogs.js) · [index-groups.cjs](scripts/index-groups.cjs) | Produce offline indexes. The build checks that the review index agrees with the SCF bindings and crosswalks. |
| Page | [build.cjs](src/build.cjs) · [shell.html](src/shell.html) | Pre-render Carbon icons with Vue, compile an Ajv validator for Assessment Results and embed scripts, styles, fonts, catalog data and notices. |
| Release | [package.cjs](scripts/package.cjs) | Compare the page with a clean render. Check the 46 active and five historical indexes. Require empty evidence and example payloads. Package tutorial files separately. |

[Financial sources](src/financial-catalogs.js) reads the pinned NCUA and FFIEC files in [oscal/](oscal/). The build verifies their hashes, indexes the three selections in the two pack manifests and embeds the complete financial ZIP in the HTML. **Catalogs** saves that ZIP locally. The [release packager](scripts/package.cjs) extracts the same bytes for a standalone download. Assessment results in the reference archive never enter a live assessment.

A development demo can preload sample data. The optional [private preparation flow](docs/how-to/prepare-private-copy.md) embeds evidence into a different HTML file. Neither belongs in the public image.

## What a field check can decide

1. [Intake](src/intake.js) classifies JSON by its document root. A supported CycloneDX 1.7 inventory enters [inventoryChecks](src/assess.js). A supplied OSCAL Assessment Results document goes through the embedded schema validator and opens for inspection. A catalog goes to the library.
2. [decideInventory](src/opa.js) projects selected fields such as component names, versions, references and TLS records into one in-memory policy call. [Rego](policies/inventory.rego) returns rule verdicts. A missing policy or missing boolean verdict produces an evaluation error. The viewer has no JavaScript fallback verdict.
3. [rulesFor and evidenceCheck](src/review.js) join applicable checks to controls using [SCF bindings](policies/scf.json) or [reference mappings](policies/references.json). Multiple linked checks must all pass for the aggregate to pass. A similar title or a cross-reference alone confers no credit.
4. [makeResults](src/assess.js) writes observations and findings for the field objectives. The browser validates the Assessment Results document. [Validate the five files independently](docs/how-to/verify-exports.md#validate-the-linked-documents) when a recipient needs checks on the whole bundle.

For example, the inventory can show a recorded TLS version. It cannot show which protocols a live service will accept. A reviewer can request a configuration export and leave the control open. See the [worked trace](docs/explanation/assessment-trace.md).

## Review state and identity

[Setup](src/start.js) assigns a review ID. [Scope](src/scope.js) narrows the selected catalog to active controls, groups, explicit IDs or an allowed profile selection. VISO checks IDs locally and never retrieves the profile's import URI. [Navigation](src/launch.js) keeps setup and active reviews separate.

[reviewKey](src/review.js) combines catalog UUID, catalog version, control ID and the review ID or source identity. Two independent assessments can use identical inventory bytes without sharing manual decisions. A row in an export can identify the original inventory by its digest even when the review itself has a separate ID.

[controlResult](src/review-summary.js) joins the manual record with any mapped field check. Controls, group progress, remediation and results use that shared record. Filters narrow the displayed rows. The [export path](src/review.js) keeps the selected scope.

| Situation | What VISO records |
| --- | --- |
| No decision and no check | Not started |
| Fields present without a manual decision | In progress. The reviewer still has work to do |
| Needs evidence or Not satisfied | Follow-up work. An owner and due date can be recorded |
| Satisfied despite a failed check | Both facts remain visible. The conflict requires review |
| Out of scope | A recorded exclusion, separate from a satisfied result |

[Evidence](src/evidence.js) links files to controls. [reviewFiles](src/review-files.js) shares linked file objects, a 20 MiB tab budget and one stored copy per shared object in the ZIP. Assigning an owner records text locally. It sends no ticket or notification.

## Export contracts

| Artifact | Contents | Resume from New |
| --- | --- | --- |
| Save assessment (.zip) | One framework, review JSON, original inventory if present, setup files including unlinked files, and control attachments | Yes |
| Review with evidence (.zip) | Comparison review and linked attachments when available | No |
| Review draft JSON | Review records and file metadata without attachment bytes | No |
| OSCAL Assessment Results (.zip) | Results → plan → SSP → profile → catalog for applicable inventory checks. Excludes manual decisions and attachments | No |
| Original `.epack` | Only a prepared copy can offer the original bytes for a matching source and report | No |

[readReviewZip](src/resume.js) accepts the stored ZIP format written by [reviewDownloads](src/review-files.js). It checks file paths, limits, the catalog and scope, review records and attachment digests before restoring. Local catalogs require the same original catalog file. The viewer reruns inventory checks. These checks detect inconsistent content. The archive is unsigned and cannot authenticate a reviewer.

### Does the standard image include epack?

The standard image includes zero prepared `.epack` files. The runtime contains no `epack-core` binary. A binary `.epack` added as supporting evidence is an opaque attachment. VISO can save the bytes alongside a review without interpreting the archive.

Only [prepare.py](src/prepare.py) invokes an external `epack-core` to check and extract six existing packs during private preparation. [evidencePackChoice](src/evidence-pack.js) returns no button unless original bytes match the selected source and report. The browser cannot create, sign or verify a pack.

## Change and verification guide

| Change | Follow it through |
| --- | --- |
| Add or modify a field check | Policy → projection → rule metadata and bindings → [review indexes](docs/reference/assessment-workflow.md#maintain-the-indexes) → generated findings and coverage tests |
| Change a review state | Shared result and progress functions → [dashboard](src/dashboard.js) → remediation and results → export and resume |
| Change a file contract | Intake → file budget and export → resume → [document support](docs/reference/oscal-models.md) → [browser tests](tests/compliance.spec.js) |
| Change navigation | Setup → [navigation tests](tests/review-navigation.spec.js) → Compare, catalog browsing and Back |

[Build and test](docs/how-to/build.md) · [Known limits](docs/reference/limitations.md) · [Enterprise roadmap](docs/explanation/compliance-administration.md#enterprise-roadmap)
