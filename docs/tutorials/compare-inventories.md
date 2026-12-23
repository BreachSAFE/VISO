# Compare two inventories

Follow one missing field through a pair of fictional service inventories. You will see why four checks can yield two outcomes with evidence and zero completed reviews.

[Documentation](../README.md) · [Tutorials](README.md)

## 1. Open the two files

Open the viewer from [Releases](https://github.com/BreachSAFE/BreachSAFE-Compliance-Viewer/releases). Choose **Compare** for local files or **Learn → Workbook-old → Compare** for the built-in examples.

- **File 1** supplies the left side. Choose [example-gap.cdx.json](example-gap.cdx.json).
- **File 2** supplies the right side. Choose [example.cdx.json](example.cdx.json).

Drop both files together or fill either box first. Checks run automatically as files load. Comparison starts when both files are valid.

You should see **Incomplete inventory** and **Example service**. Find **TLS inventory fields**. The first example has a warning. The second has a satisfied finding. The asset identity check passes in both files.

## 2. Look at the evidence

Select **NIST CSF 2.0** in the framework selector. The two checks per inventory now appear beside ID.AM-02 and PR.DS-02.

![The comparison shows two outcomes, three passing checks and one gap](../images/compliance-viewer-compare.png)

Select **Evidence gap** on PR.DS-02. The entry includes a version but has no recorded suite name. The missing field leaves a question about the inventory.

## 3. Save one decision

Select **Needs evidence**. Enter `Inventory owner` as reviewer and `Request a complete inventory for the review period.` as rationale. Select **Save review**.

The count reviewed for both stays at zero. Only the first source has a decision. In **Summary**, choose its **Needs evidence** count to see the matching control.

## 4. Change the view

Use the swap arrows. The decision travels with the source. Select **Summary → Export → Review draft JSON**. The file contains one reviewer decision and separate evidence entries. Your original input files have not changed.

[Next lesson · Read a software inventory](software-inventory.md) · [How the counts work](../explanation/oscal-overview.md#what-the-counts-mean)
