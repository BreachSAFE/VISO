# Evidence rules and coverage

These are local tests of recorded fields. A field may be optional under the CycloneDX schema and still be useful to a reviewer. A missing field in this table describes an evidence gap under the viewer’s policy.

## Table of contents

1. [Inventory checks](#inventory-checks)
2. [Framework links](#framework-links)
3. [Example with two identity checks](#example-with-two-identity-checks)
4. [Status dictionary](#status-dictionary)

[Reference](README.md) · [Rego decisions](../../policies/inventory.rego) · [Input projection](../../src/opa.js) · [SCF bindings](../../policies/scf.json) · [Other bindings](../../policies/references.json)

## Inventory checks

The standalone inventory report uses the first four rules where applicable. A framework review can use additional checks from the same policy. Only checks with a matching population and mapping appear against a control.

| Rule ID | Population | Passing condition |
| --- | --- | --- |
| `asset-identity` | Cryptographic components | Every asset has a name and a distinct nonblank BOM reference within that set |
| `tls-inventory` | Recorded TLS protocol components | Every entry has a BOM reference, a protocol version and at least one named suite |
| `software-identity` | Supported software components | Every component has a name and a distinct nonblank BOM reference within that set |
| `software-version` | Supported software components | Every component has a nonblank version |
| `software-supplier` | Supported software components | Every component names a supplier |
| `discovery-record` | Cryptographic assets | The subject has a name and timestamp. A dated annotation from a listed tool points to an unambiguous asset reference |
| `subject-inventory` | Cryptographic assets | The named subject links to every asset by unique reference. Algorithms and protocols are both present, all algorithms have names and all protocols have types |
| `certificate-dates` | Certificates | Both dates parse and the start precedes the end |
| `cbom-protocols` | Protocols | The subject has a name and timestamp. Each protocol has a unique reference, type and version |

The reader visits the top-level `components` array and nested child components. It recognizes application, framework, library, container, platform, operating-system, device-driver and firmware as software. It checks `cryptographic-asset` records separately. Services, dependency edges and the metadata subject alone cannot supply the inventory checks.

## Framework links

| Selected index | Crypto identity | TLS fields | Software identity |
| --- | --- | --- | --- |
| CSF 2.0 | ID.AM-02 | PR.DS-02 | ID.AM-02 |
| SP 800-53 Rev. 5 full, Low, Moderate, High | CM-8 | SC-13 | CM-8 |
| SP 800-171 Rev. 3 | 03.04.10 | 03.13.11 | — |
| SP 800-172 Rev. 3 | 03.04.03E | — | — |
| Bundled SCF 2026.4 development catalog | AST-04 | CRY-04 | — |
| Local SCF cryptographic preview | — | CRY-04 | — |

A dash indicates no mapping for the column. The Privacy baseline, AI RMF and SSDF have no mapped inventory checks.

SCF also links `discovery-record` to QTS-07, `subject-inventory` to QTS-07.1, `certificate-dates` to QTS-07.2 and `cbom-protocols` to TDA-21.1. TDA-21 uses both `software-version` and `software-supplier`. That is why seven SCF controls can have checks while a CBOM without software can supply results for at most six. A result can record a gap. Review [the worked trace](../explanation/assessment-trace.md) for the supporting steps.

## Example with two identity checks

A mixed CycloneDX file contains a cryptographic asset with a unique reference and a software library with no reference. In CSF 2.0, open `ID.AM-02`. The asset identity check passes and the software identity check fails. The control shows one evidence gap. The scoped OSCAL export retains both findings. Counting checks gives two. Counting controls gives one.

## Status dictionary

| Label | Definition |
| --- | --- |
| Fields present | The mapped local check passed |
| Evidence gap | The check ran and one or more expected fields were missing or ambiguous |
| Skipped | An applicable population was absent. No finding was produced for that rule |
| Unassessed | No applicable automatic result or saved review decision |
| Needs evidence | A reviewer requested additional support |
| Satisfied or Not satisfied | A finding concerns its own target. A saved reviewer judgment concerns a specific control and source |
| Out of scope | A reviewer recorded an applicability decision |
| Reviewed for both | Both source identities have a decision for the same catalog revision and control |

The coverage count is the number of distinct active rows with a check result for at least one displayed source. The denominator includes every active control or outcome in the selected scope. Missing records, skipped checks and unmapped controls add no coverage.

[Worked example](../tutorials/compare-inventories.md) · [Known limits](limitations.md)

[Return to the handbook](../README.md)
