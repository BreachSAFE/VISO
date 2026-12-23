# How a CBOM becomes assessment evidence

A CycloneDX cryptography bill of materials (CBOM) describes what a collector recorded. A check evaluates a specific property of those records. OSCAL Assessment Results carry the observations and findings from that evaluation.

## Contents

1. [Document flow](#document-flow)
2. [Which tool makes the decision](#which-tool-makes-the-decision)
3. [What a crosswalk can support](#what-a-crosswalk-can-support)
4. [Single-file and enterprise workflows](#single-file-and-enterprise-workflows)

## Document flow

```text
Catalog  ←  Profile  ←  System Security Plan  ←  Assessment Plan
                                                       ↑
CBOM  →  evaluator  →  observations + findings  →  Assessment Results
                                                       │
                                    ┌──────────────────┴──────────────┐
                                    ▼                                 ▼
                             Offline viewer                    Evidence pack
                         review and compare                source + reports + PDF
```

An OSCAL **Profile** selects and tailors controls. The **System Security Plan** supplies the system boundary. The **Assessment Plan** identifies the subjects, tasks and controls under review. **Assessment Results** record what was observed and how each tested objective was judged. A POA&M tracks remediation work separately.

In the prepared example workflow, sbom-tools emitted a plan URN without a resolvable plan file. The local preparation experiment reconstructed a five-document viewing chain. It grouped repeated reference links and added display labels while preserving the selected findings. Keep the original export alongside this derived copy. A reconstructed plan cannot establish that an assessor approved a plan before the run. The supplied `prepare.py` consumes already prepared packs and verifies selected relationships. It does not reconstruct plans.

## Which tool makes the decision

The three prepared reports use sbom-tools for PQC readiness, PCI DSS 6.3.2 inventory and NTIA minimum elements. An inventory run can emit results for both PCI DSS and NTIA in one file. The UI separates summary findings from individual rule results. A separate experiment used Lula and embedded OPA to check whether each recorded TLS component had a reference, version and named cipher suite. This single test does not prove that the organization's inventory is complete or maintained.

The browser checks the Assessment Results schema and lets a reviewer examine evidence. It neither executes those external tools nor contacts a target. An integrity check detects inconsistent packaged bytes. A signer identity requires separate signature verification.

## What a crosswalk can support

For CSF **ID.AM-02**, records from one service can demonstrate its presence in an inventory. A reviewer still needs coverage and maintenance evidence. For **PR.DS-02**, recorded protocol information is one input to the review of protection for data in transit. Assess the full set of relevant data flows separately.

The local SCF 2026.4 development catalog maps **CRY-04** to PCI DSS **12.3.3**. An automated PCI DSS **6.3.2** result tests a different requirement. The library keeps links between requirements separate from test outcomes. It never propagates a pass across a mapping.

## Single-file and enterprise workflows

The viewer opens existing Assessment Results or [checks CycloneDX 1.7 inventory files](../how-to/assess-cbom.md). **View inventory checks** hashes the inventory bytes, checks recorded fields and creates a small local catalog, profile, SSP, plan and results. Each finding points to the objective it tested and the observation that supports it. The local profile selects the applicable evidence checks. Its scope is narrower than the CSF catalog.

If the file contains no TLS entries, the viewer skips the TLS check and records that limitation. If an entry exists but lacks a named suite, the viewer records a field gap. Neither result determines whether an organization protects all data in transit.

The proposed enterprise workflow selects authorized saved CBOM revisions, runs the same checks per source and preserves each revision, time, rule version and result. PostgreSQL belongs behind that service. Browser releases contain no database connection. Raw scanner JSON and JSONL require a separate, explicit conversion to the supported inventory model.

[Viewer reference](../reference/compliance-viewer.md) · [First review](../tutorials/compliance-viewer.md) · [NIST OSCAL models](https://pages.nist.gov/OSCAL/learn/concepts/layer/)

[Explanation](README.md) · [Documentation](../README.md)
