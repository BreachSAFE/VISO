# Apply a framework or resolved baseline

Use **Catalogs** to inspect reference material. Use the framework selector in **Controls** to change the framework for the current subject.

1. [Start with SCF](#start-with-scf)
2. [Apply a bundled baseline](#apply-a-bundled-baseline)
3. [Attach supporting evidence](#attach-supporting-evidence)
4. [Find a collection](#find-a-collection)
5. [Use an external catalog](#use-an-external-catalog)

[Documentation](../README.md) · [How-to guides](README.md)

## Start with SCF

1. Open **Catalogs → Current** and search for **SCF 2026.4**. Select it and check **Source details**.
2. Open a control to inspect its statement and available guidance. You can browse without an inventory. To return to the filtered list, choose **‹ Catalogs**.
3. From SCF, choose **New assessment**. Confirm the scope and subject, replace or remove the sample inventory, then choose **Start assessment**. Your previous assessment stays on Dashboard.

To inspect a crosswalk, choose **Mapped references** and search for **FFIEC**. The default includes all controls. Select a source control to narrow the export. A mapping identifies a related requirement. It carries no assessment decision.

## Apply a bundled baseline

1. Open the inventory or assessment. For a comparison, select both files together.
2. Choose the desired revision and baseline in the selector beside the sources.
3. For an inventory, open the framework selector to see which catalogs have linked evidence. Select a catalog to inspect it.
4. Check the active control count. The bundled SP 800-53 Rev. 5 High baseline has 370 active controls. An inventory with identity and TLS evidence can link to CM-8 and SC-13. The Privacy baseline has neither link.
5. Open **All controls** to review the remaining scope. Search by ID or title.

## Attach supporting evidence

Open a control and choose the source you are reviewing. Record the decision, reviewer and rationale. Choose **Add evidence** and select the supporting files. Check the file list and choose **Save review**. To keep the files after closing the tab, [export the review with evidence](verify-exports.md#keep-the-files-behind-a-decision).

## Find a collection

1. Choose **Catalogs → Current**. Change **All collections** to **Germany · BSI**.
2. Search for **TLS** and select **BSI TLS minimum standard · Draft**. The index has 17 active controls. Open **Source details** for the original title, release, checksum and source link.
3. Choose **New assessment** and confirm the scope and subject. Choose **Start assessment** to review this draft manually. Select a control to record a decision. **Historical** entries are read-only.

## Use an external catalog

The [catalog source register](../reference/oscal-sources.md) lists publishers, versions and validation results.

1. Obtain an authorized OSCAL JSON catalog. For a profile, resolve the profile against its imports with your supported OSCAL tooling first.
2. Choose **Catalogs → Import catalogs**. Select the resolved catalog, then check the title, revision and identifiers. The library accepts multiple catalogs up to 100 MiB each.
3. From the catalog, select **New assessment**. Confirm the controls, subject and optional evidence before selecting **Start assessment**.
4. Review the evidence or enter an applicability decision. A new catalog may have no automatic links.

Historical indexes are reference material. If the library reports an existing UUID and version, verify the revision against your source before relying on the indexed copy. Reloading the tab clears local imports and unsaved work.

[Mapping context](../explanation/frameworks-and-scf.md) · [Export a review](verify-exports.md)
