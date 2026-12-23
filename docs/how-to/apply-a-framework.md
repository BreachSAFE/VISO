# Apply a framework or resolved baseline

Select the control population for a review and keep it tied to the appropriate sources.

[Documentation](../README.md) · [How-to guides](README.md)

## Start with SCF

Choose **Frameworks → SCF 2026.4 → Apply catalog**. With an active source, the viewer opens the control review. With no active source, choose **New assessment** to preselect SCF. Enter the subject, optionally provide an inventory and select **Start assessment**. To practice with the built-in inventories, open **Learn → workbook-old** before selecting the framework.

To browse the crosswalks without an inventory, choose **Mapped references**. Set **Source control** to **All controls** and search for **FFIEC**.

## Apply a bundled baseline

1. Open the inventory or assessment. For a comparison, select both files together.
2. Choose the desired revision and baseline in the selector beside the sources.
3. For an inventory, open the framework selector to see which catalogs have linked evidence. Select a catalog to inspect it.
4. Check the active control count. The bundled SP 800-53 Rev. 5 High baseline has 370 active controls. An inventory with identity and TLS evidence can link to CM-8 and SC-13. The Privacy baseline has neither link.
5. Open **All controls** to review the remaining scope. Search by ID or title.

## Attach supporting evidence

Open a control and choose the source you are reviewing. Record the decision, reviewer and rationale. Choose **Add evidence** and select the supporting files. Check the file list and choose **Save review**. To keep the files after closing the tab, [export the review with evidence](verify-exports.md#keep-the-files-behind-a-decision).

## Find a collection

1. Choose **Frameworks → Catalogs & baselines**. Set **Collection** to **Germany · BSI**.
2. Search for **TLS** and select **BSI TLS minimum standard · Draft**. The index has 17 active controls. Open **Source details** for the original title, release, checksum and source link.
3. Choose **Apply catalog** and open an inventory if needed. This draft starts in manual review. Select a control to record a decision. **Historical** entries are read-only.

## Use an external catalog

The [catalog source register](../reference/oscal-sources.md) lists publishers, versions and validation results.

1. Obtain an authorized OSCAL JSON catalog. For a profile, resolve the profile against its imports with your supported OSCAL tooling first.
2. Choose **Frameworks → Import catalogs**. Select the resolved catalog, then check the title, revision and identifiers. The library accepts multiple catalogs up to 100 MiB each.
3. Select **Apply catalog**. If there is no open file, choose a source.
4. Review the evidence or enter an applicability decision. A new catalog may have no automatic links.

Historical indexes are reference material. If the library reports an existing UUID and version, verify the revision against your source before relying on the indexed copy. Reloading the tab clears local imports and unsaved work.

[Mapping context](../explanation/frameworks-and-scf.md) · [Export a review](verify-exports.md)
