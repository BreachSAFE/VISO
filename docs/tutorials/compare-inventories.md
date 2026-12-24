# Compare two inventories

Follow one missing field through a pair of fictional service inventories. You will see why four checks can yield two outcomes with evidence and zero completed reviews.

## Table of contents

1. [Open the two files](#1-open-the-two-files)
2. [Look at the evidence](#2-look-at-the-evidence)
3. [Save one decision](#3-save-one-decision)
4. [Change the view](#4-change-the-view)

[Documentation](../README.md) · [Tutorials](README.md)

## 1. Open the two files

Download the HTML and both example files from the [v0.9.5 release](https://github.com/BreachSAFE/VISO/releases/tag/v0.9.5). Open the HTML in a fresh tab. Select **Compare** in the sidebar to open **Compare files**.

- **File 1** supplies the left side. Choose [example-gap.cdx.json](example-gap.cdx.json).
- **File 2** supplies the right side. Choose [example.cdx.json](example.cdx.json).

The comparison starts when both files are valid. You can fill either box first or drop both files together. If you started with a single uploaded inventory, it appears in **File 1**. You can replace it before adding **File 2**.

You should see **Incomplete inventory** and **Example service**. Find the `tls-inventory` rule. The first example has a warning. The second has a satisfied finding. The asset identity check passes in both files.

## 2. Look at the evidence

Open the framework selector and choose **NIST CSF 2.0**. VISO maps the two checks per inventory to `ID.AM-02` and `PR.DS-02`. Confirm **4 evidence checks · 3 passed · 1 gap**. Of the 106 outcomes, 104 are **Not started**, one is **In progress** and one **Needs attention**.

![The comparison shows two outcomes, three passing checks and one gap](../images/compliance-viewer-compare.png)

Open `PR.DS-02` under **Incomplete inventory**. The left cell shows **Review required** and **Evidence gap**. There is one TLS record and no recorded suite. The right cell shows one suite and **Fields present**. Both cells still need a reviewer's judgment.

## 3. Save one decision

Select **Needs evidence**. Enter `Inventory owner` as reviewer and `Request a complete inventory for the review period.` as rationale. Select **Save & Exit**.

Expect **0 of 106 manually reviewed for both**. Only the left source has a decision. Leave the second source unreviewed for the next step. Select the framework, expand **Across catalogs** and choose **Rerun inventory checks**. The review stays in place and the gap remains.

## 4. Change the view

Use the swap arrows. The decision travels with the source. Select **Export → Review draft JSON**. Find `PR.DS-02` in the download. Only the row for **Incomplete inventory** has your decision. If you attached files, use **Review with evidence (.zip)** to keep their contents. The comparison ZIP cannot resume an assessment.

[Next lesson · Read a software inventory](software-inventory.md) · [How the counts work](../explanation/oscal-overview.md#what-the-counts-mean)
