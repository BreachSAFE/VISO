# Get started

## Assess your own subject

Open **Assess**. If a review is open, choose **+ New assessment** beside the theme button.

1. **Select a framework.** Choose a framework or baseline. The hint shows the number of active controls or outcomes and whether inventory checks are available.
2. **Define scope.** Enter a system, service or organization as the assessment subject. Add a name such as “Q4 review” to distinguish repeated reviews of the same subject.
3. **Provide evidence (optional).** Choose a CycloneDX 1.7 SBOM or CBOM in JSON format, up to 20 MiB. Check that the inventory belongs to your subject. The linked check count updates for that file. Choose **Remove** to replace it.

Select **Start assessment**. Without an inventory, every control starts unassessed. Open a control to record a decision, reviewer, rationale and supporting files. A field check alone cannot establish compliance.

**Return to assessment** discards the unfinished setup. After starting, use the subject menu to switch between reviews. Each new assessment has its own ID, even if you use the same inventory twice. The inventory’s SHA-256 digest identifies the evidence.

## Open existing work

Choose **Import OSCAL Assessment Results** below the form for one OSCAL 1.2.3 results file. **Open files** also accepts inventories for standalone checks, two compatible files for Compare, or a single catalog for Library. From an active assessment, choose **Open files…** in the subject menu.

Use **Export** before you refresh or close the tab. Choose **Review with evidence (.zip)** to keep attachments. A review draft records decisions. The viewer cannot reopen a draft to resume editing.

## Learn → Workbook

1. **Choose an inventory** Select Service comparison or Software inventory. The workbook keeps its own files and decisions.
2. **Inspect a finding** Open the result to see the evidence. Choose Compare to check the two service inventories side by side.
3. **Save your work** Export field checks as an OSCAL ZIP. Choose Review with evidence (.zip) to keep attachments.

The first service inventory is missing a cipher suite name. The second records a suite. The software inventory contains a library with no version. These fictional records use the same checks as your own files.

**Clear examples** removes practice decisions and opens the workbook drop area. **Load examples** restores the samples. A successful file import in Workbook replaces the examples and removes their practice notes. Export any practice work you want to keep first.

Choose **Back to Assess** to return to your real assessment. Compare, Evidence and Library use the active workspace while the Workbook banner is visible. Both workspaces use the same 20 MiB attachment allowance for the tab.

[File types](../reference/oscal-models.md) · [Verify an export](verify-exports.md) · [How-to guides](README.md)
