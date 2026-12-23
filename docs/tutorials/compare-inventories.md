# Compare two inventories

Follow one missing field through a pair of fictional service inventories. You will see why four checks can yield two outcomes with evidence and zero completed reviews.

[Documentation](../README.md) · [Tutorials](README.md)

1. [Open the two files](#1-open-the-two-files)
2. [Look at the evidence](#2-look-at-the-evidence)
3. [Save one decision](#3-save-one-decision)
4. [Change the view](#4-change-the-view)

## 1. Open the two files

Download the viewer and both examples from [Releases](https://github.com/BreachSAFE/VISO-OSS/releases). Open the HTML. Choose both inventories under **Add evidence** and select **Compare files**.

- **File 1** supplies the left side. Choose [example-gap.cdx.json](example-gap.cdx.json).
- **File 2** supplies the right side. Choose [example.cdx.json](example.cdx.json).

The comparison starts when both files are valid. You can fill either box first or drop both files together. If you started with a single uploaded inventory, it appears in **File 1**. You can replace it before adding **File 2**.

You should see **Incomplete inventory** and **Example service**. Find **TLS inventory fields**. The first example has a warning. The second has a satisfied finding. The asset identity check passes in both files.

## 2. Look at the evidence

Select **NIST CSF 2.0** in the framework selector. The two checks per inventory now appear beside ID.AM-02 and PR.DS-02.

![The comparison shows two outcomes, three passing checks and one gap](../images/compliance-viewer-compare.png)

Select **Evidence gap** on PR.DS-02. The entry includes a version but has no recorded suite name. The missing field leaves a question about the inventory.

## 3. Save one decision

Select **Needs evidence**. Enter `Inventory owner` as reviewer and `Request a complete inventory for the review period.` as rationale. Select **Save & Exit**.

The count for both sources remains zero. Only one source has a decision. Select the framework, expand **Across catalogs** and choose **Rerun inventory checks**. The review stays in place and the gap remains.

## 4. Change the view

Use the swap arrows. The decision travels with the source. Select **Export → Review draft JSON**. The file contains one reviewer decision and separate evidence entries. Your original input files have not changed.

[Next lesson · Read a software inventory](software-inventory.md) · [How the counts work](../explanation/oscal-overview.md#what-the-counts-mean)
