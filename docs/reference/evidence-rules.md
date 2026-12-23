# Evidence rules and coverage

These are local tests of recorded fields. A field may be optional under the CycloneDX schema and still be useful to a reviewer. A missing field in this table describes an evidence gap under the viewer’s policy.

[Reference](README.md) · [Rule implementation](../../src/assess.js) · [Framework links](../../src/review.js)

## Inventory checks

| Rule ID | Population | Passing condition |
| --- | --- | --- |
| `asset-identity` | Cryptographic components | Every asset has a name and a distinct nonblank BOM reference within that set |
| `tls-inventory` | Recorded TLS protocol components | Every entry has a BOM reference, a protocol version and at least one named suite |
| `software-identity` | Supported software components | Every component has a name and a distinct nonblank BOM reference within that set |
| `software-version` | Supported software components | Every component has a nonblank version |

The reader visits the top-level `components` array and nested child components. It recognizes application, framework, library, container, platform, operating-system, device-driver and firmware as software. It checks `cryptographic-asset` records separately. Services, dependency edges and the metadata subject alone cannot supply the inventory checks.

## Framework links

| Selected index | Crypto identity | TLS fields | Software-only identity |
| --- | --- | --- | --- |
| CSF 2.0 | ID.AM-02 | PR.DS-02 | ID.AM-02 |
| SP 800-53 Rev. 5 full, Low, Moderate, High | CM-8 | SC-13 | CM-8 |
| SP 800-171 Rev. 3 | 03.04.10 | 03.13.11 | — |
| SP 800-172 Rev. 3 | 03.04.03E | — | — |
| Bundled SCF 2026.4 development catalog | AST-04 | CRY-04 | — |
| Local SCF cryptographic preview | — | CRY-04 | — |

A dash indicates no mapping. The Privacy baseline, AI RMF and SSDF have no mapped inventory checks. Software version coverage is available in the inventory report. A mixed document retains both kinds of checks in that report. Its framework identity mapping uses the cryptographic population. [SCF-specific evidence](../explanation/assessment-trace.md) has additional applicability rules.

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

The coverage count is the number of distinct active rows with a check result for at least one displayed source. The denominator includes every active control or outcome in the selected index. Missing records, skipped checks and unmapped controls add no coverage.

[Worked example](../tutorials/compare-inventories.md) · [Known limits](limitations.md)
