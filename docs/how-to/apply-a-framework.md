# Apply a framework or resolved baseline

Select the control population for a review and keep it tied to the appropriate sources.

[Documentation](../README.md) · [How-to guides](README.md)

## Apply a bundled baseline

1. Open the inventory or assessment. For a comparison, select both files together.
2. Choose the desired revision and baseline in the selector beside the sources.
3. For an inventory, open **Coverage** to see which catalogs have linked evidence. Select a catalog to inspect it.
4. Check the active control count. The bundled SP 800-53 Rev. 5 High baseline has 370 active controls. An inventory with identity and TLS evidence can link to CM-8 and SC-13. The Privacy baseline has neither link.
5. Open **All controls** to review the remaining scope. Search by ID or title.

## Use an external catalog

The [catalog source register](../reference/oscal-sources.md) lists publishers, versions and validation results.

1. Obtain an authorized OSCAL JSON catalog. For a profile, resolve the profile against its imports with your supported OSCAL tooling first.
2. Choose **Pack library → Load catalogs**. Select the resolved catalog, then check the title, revision and identifiers. The library accepts multiple catalogs up to 100 MiB each.
3. Select **Apply catalog**. If there is no open file, choose a source.
4. Review the evidence or enter an applicability decision. A new catalog may have no automatic links.

Historical indexes are reference material. If the library reports an existing UUID and version, verify the revision against your source before relying on the indexed copy. Reloading the tab clears local imports and unsaved work.

[Mapping context](../explanation/frameworks-and-scf.md) · [Export a review](verify-exports.md)
