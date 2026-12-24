# Read a software inventory

A checkout service uses two libraries. Find the one missing a version, then verify that the exported finding identifies the same objective.

## Table of contents

1. [Find the missing field](#1-find-the-missing-field)
2. [Inspect the framework view](#2-inspect-the-framework-view)
3. [Find the objective](#3-find-the-objective)

[Documentation](../README.md) · [Tutorials](README.md)

## 1. Find the missing field

Open the viewer. Choose **Inventory checks only**, choose [example.sbom.json](example.sbom.json) under **Add evidence** and select **View inventory checks**. You should see two components, one satisfied identity check and one version warning.

![One identity check passed and one version check needs attention](../images/compliance-viewer-sbom.png)

Open the `software-version` row. One of two libraries has a recorded version. Compare the two source records.

| Library | BOM reference | Version |
| --- | --- | --- |
| Example cart | `lib-cart` | `1.0` |
| Example tax | `lib-tax` | Missing |

## 2. Inspect the framework view

Select **NIST CSF 2.0**. Identity supplies evidence to ID.AM-02. Search for `PR.DS-02`. The outcome stays unassessed. No TLS record was evaluated.

## 3. Find the objective

Return to **SBOM evidence checks**. Select **Export → Full OSCAL bundle**. Extract the ZIP. In `assessment-results.json` search for `software-version_obj`. The status is `not-satisfied`. Locate the same ID in `catalog.json` to read exactly what the check required.

Request the build manifest for `Example tax`. The inventory alone cannot tell you which version was deployed.

[Evidence rules](../reference/evidence-rules.md) · [Verify the export](../how-to/verify-exports.md)
