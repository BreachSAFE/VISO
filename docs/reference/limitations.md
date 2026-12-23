# Known limits

The standalone viewer reads local files and works in a browser tab. The boundaries below apply to the standard build.

[Reference](README.md) · [Troubleshooting](../how-to/troubleshoot.md)

| Area | Boundary |
| --- | --- |
| Persistence | Files, drafts and imported catalogs are held in the tab. Reloading clears the session. Resume a saved assessment ZIP in Assess. Standalone draft import and collaborative editing are unavailable |
| Inventory input | Selected fields on supported CycloneDX 1.7 JSON components. No full schema validation, dependency analysis, scanner ingestion or vulnerability lookup |
| OSCAL | Assessment Results JSON uses the embedded 1.2.3 schema. Catalog indexing is structural. External imports are never fetched |
| Scope | Local checks test recorded fields. The exported SSP and plan describe the local check. Organizational controls require additional review |
| Identity | Review decisions use source SHA-256 or assessment UUID together with catalog UUID, revision and control ID. Identifiers alone do not prove provenance |
| Mapping | Only explicit links on compatible active controls produce evidence. Historical indexes are reference only |
| Comparison | Two inventories or two reports at a time. Reports align by identifier. Identical identifiers can have different scope or versions |
| Attachments | 20 MiB across the tab. Save the assessment ZIP or export a comparison with evidence to retain file contents. Draft JSON includes metadata only |
| Evidence | A prepared download contains the original saved bytes. Native assessment creates an OSCAL ZIP. There is no in-browser pack signer or pack builder |
| Connectivity | No database connection, live collection, automatic updates or remote rule engine. Opening a documentation or community link navigates to an external site |
| Distribution | A private prepared HTML copy exposes all embedded reports and artifacts to anyone who receives it, including items hidden by filters |

[Document support](oscal-models.md) · [Technical reference](compliance-viewer.md)
