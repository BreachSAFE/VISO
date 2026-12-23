# OSCAL models and file support

The viewer works with JSON. The table distinguishes files the viewer can open from the documents it creates inside an export. The model names follow [NIST's OSCAL layers](https://pages.nist.gov/OSCAL/learn/concepts/layer/).

[Reference](README.md) · [Learn OSCAL](../explanation/oscal-overview.md) · [Export verification](../how-to/verify-exports.md)

## Model directory

| Layer | Model | Purpose | Viewer support |
| --- | --- | --- | --- |
| Control | Catalog | Define controls, statements and objectives | Index IDs and labels. Generate a local catalog in a ZIP |
| Control | Profile | Select and tailor controls | Generate a local profile. Import externally resolved catalog output |
| Control | Control mapping | Express relationships between controls | No standalone import. The SCF reader handles specific catalog properties |
| Control | Shared responsibility | Describe shared control responsibilities | No standalone import |
| Implementation | Component definition | Describe control support by a component | No standalone import |
| Implementation | System security plan | Describe the system and its control implementation | Generate a limited local SSP |
| Assessment | Assessment plan | Define subject, scope and activities | Generate a plan for the field checks |
| Assessment | Assessment results | Document observations, findings and risks | Validate and read OSCAL 1.2.3 JSON. Generate results from supported inventories |
| Assessment | Plan of action and milestones | Track risks, treatment and status | No POA&M authoring or import |

The [NIST control layer](https://pages.nist.gov/OSCAL/learn/concepts/layer/control/), [implementation layer](https://pages.nist.gov/OSCAL/learn/concepts/layer/implementation/) and [assessment layer](https://pages.nist.gov/OSCAL/learn/concepts/layer/assessment/) describe the standards. The viewer's schema check applies specifically to Assessment Results. A reference index is a subset of a catalog.

## File recognition

| JSON root or marker | Action | Limit |
| --- | --- | --- |
| `bomFormat` equal to `CycloneDX`, `specVersion` equal to `1.7` and supported `components` | Check inventory fields | One or two files, 20 MiB each |
| `assessment-results` | Validate and open findings | One or two files, 20 MiB each |
| `catalog` | Index controls | One file up to 20 MiB through Open files. Multiple up to 100 MiB each through Frameworks |
| `profile` | Explain the resolution requirement | No remote imports |
| `assessment-plan`, `system-security-plan`, `component-definition`, `plan-of-action-and-milestones` | Explain the document type | No standalone rendering |
| Saved assessment ZIP | Open saved assessment in Assess | One unmodified viewer assessment export up to 60 MiB |
| Other JSON, JSONL, YAML, XML, other ZIPs, PDF, `.epack` | Unsupported as direct input | No implicit conversion |

Two inventories or two results can share a comparison. Two incompatible documents are rejected before replacing the active pair.

## Exported references

| File | Location inside the document | Destination |
| --- | --- | --- |
| `assessment-results.json` | `assessment-results.import-ap.href` | `assessment-plan.json` |
| `assessment-plan.json` | `assessment-plan.import-ssp.href` | `ssp.json` |
| `ssp.json` | `system-security-plan.import-profile.href` | `profile.json` |
| `profile.json` | `profile.imports[0].href` | `catalog.json` |
| `catalog.json` | `catalog.controls[].parts[].id` | Local objective IDs |

The finding’s `target.target-id` identifies an objective. Its `related-observations[].observation-uuid` identifies a supporting observation. The observation’s properties carry the source digest, rule identifier, version and, when available, framework context.

[Formats and stack](compliance-viewer.md) · [File recognition code](../../src/intake.js)
