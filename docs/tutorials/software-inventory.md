# Read a software inventory

Check a sample software bill of materials and trace a missing version without making any claim about software safety.

[Documentation](../README.md) · [Tutorials](README.md)

## 1. Find the missing field

Open the viewer. Choose **Inventory checks only**, choose [example.sbom.json](example.sbom.json) under **Add evidence** and select **View inventory checks**. You should see two components, one satisfied identity check and one version warning.

![One identity check passed and one version check needs attention](../images/compliance-viewer-sbom.png)

Open **Software version coverage**. One of two libraries has a recorded version. In the source file, `Example cart` has a version and `Example tax` has none.

## 2. Inspect the framework view

Select **NIST CSF 2.0**. Identity supplies evidence to ID.AM-02. Search for `PR.DS-02`. The outcome stays unassessed. No TLS record was evaluated.

## 3. Find the objective

Return to **SBOM evidence checks**. Select **Export → Full OSCAL bundle**. Extract the ZIP. In `assessment-results.json` search for `software-version_obj`. The status is `not-satisfied`. Locate the same ID in `catalog.json` to read exactly what the check required.

The missing version is a gap under this local test. No determination about vulnerabilities, regulatory obligations or transport protection follows from it.

[Evidence rules](../reference/evidence-rules.md) · [Verify the export](../how-to/verify-exports.md)
