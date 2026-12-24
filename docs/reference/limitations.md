# Known limits

Save a separate assessment ZIP for every framework you need to keep. Closing the tab clears the working review, including items archived on Dashboard.

## Table of contents

1. [Files and persistence](#files-and-persistence)
2. [Checks and conclusions](#checks-and-conclusions)
3. [Identity and connectivity](#identity-and-connectivity)

[Reference](README.md) · [Troubleshooting](../how-to/troubleshoot.md)

## Files and persistence

| Area | Boundary |
| --- | --- |
| Persistence | Files, drafts and imported catalogs are held in the tab. Reloading clears the session. Resume a saved assessment ZIP through **New → Open saved assessment**. Standalone draft import and collaborative editing are unavailable |
| Attachments | 20 MiB across the tab. Save the assessment ZIP or export a comparison with evidence to retain file contents. Draft JSON includes metadata only |
| Distribution | A private prepared HTML copy exposes all embedded reports and artifacts to anyone who receives it, including items hidden by filters |

## Checks and conclusions

| Area | Boundary |
| --- | --- |
| Inventory input | Selected fields on supported CycloneDX 1.7 JSON components. No full schema validation, dependency analysis, scanner ingestion or vulnerability lookup |
| OSCAL | Assessment Results JSON uses the embedded 1.2.3 schema. Catalog indexing is structural. External imports are never fetched |
| Scope | Local checks test recorded fields. The exported SSP and plan describe the local check. Organizational controls require additional review |
| Mapping | Only explicit links on compatible active controls produce evidence. Historical indexes are reference only |
| Comparison | Two inventories or two reports at a time. Reports align by identifier. Identical identifiers can have different scope or versions |

## Identity and connectivity

| Area | Boundary |
| --- | --- |
| Identity | Review keys use a review ID or source identity together with catalog UUID, revision and control ID. Identifiers alone do not prove provenance |
| Evidence | The standard viewer saves reviews as ZIPs and exports OSCAL when field checks exist. It cannot create, sign or verify `.epack` files |
| Connectivity | No database connection, live collection, automatic updates or remote rule engine. Opening a documentation or community link navigates to an external site |

[Document support](oscal-models.md) · [Technical reference](compliance-viewer.md)

[Return to the handbook](../README.md)
