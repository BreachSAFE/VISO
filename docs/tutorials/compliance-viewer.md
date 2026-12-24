# Review your first OSCAL assessment

Use the fictional service report to trace one finding to its observation, then record a separate decision about a NIST CSF outcome. The exercise runs in a browser and requires no server, credentials or network access after download.

## Table of contents

1. [Open the example](#open-the-example)
2. [Trace the finding](#trace-the-finding)
3. [Review a CSF outcome](#review-a-csf-outcome)
4. [Export your work](#export-your-work)

## Open the example

Download the HTML and `example-assessment.json` from the [latest release](https://github.com/BreachSAFE/VISO/releases/latest). The [same sample](example-assessment.json) lives beside this tutorial.

Open the HTML in your browser. Under **Add evidence**, choose the JSON file and select **Open assessment results**. You should see **1 finding**, **1 observation** and **1 satisfied**. The report checks whether a service identifier appears in the sample inventory.

![One satisfied finding in the fictional service report](../images/compliance-viewer-light.png)

## Trace the finding

Select **Recorded inventory**, then **View OSCAL record**. Compare the finding’s related observation UUID with the observation’s UUID. Both identify the same record. The **Evidence** page shows the document the browser actually loaded. This sample points to a deliberately unavailable assessment plan. The viewer never fetches it.

## Review a CSF outcome

1. Open the report selector beside the file name. Under **Framework review**, choose **NIST CSF 2.0**.
2. Search for `PR.DS-02` and select its row. It concerns protecting data in transit. The example establishes only that a service identifier was recorded.
3. Choose **Needs evidence**. Enter a reviewer and write “Request evidence of controls for the service’s data flows.” Select **Save & Exit**.

![Manual review of PR.DS-02 in dark mode](../images/compliance-viewer-dark.png)

The imported report still shows one satisfied finding about an identifier. Your decision on `PR.DS-02` is **Needs evidence** because the same observation says nothing about protection in transit.

## Export your work

Choose **Export → Review draft JSON** before closing or refreshing. Open the download and locate `PR.DS-02`. It includes your decision, source identifier, rationale and timestamp. Return to the original report through the same selector. The source still has one satisfied finding.

For input formats, tool versions and download contents, see the [viewer reference](../reference/compliance-viewer.md).

[Tutorials](README.md) · [Documentation](../README.md)
