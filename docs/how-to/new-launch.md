# Get started

1. [Assess your own subject](#assess-your-own-subject)
2. [Open existing work](#open-existing-work)
3. [Learn → Frameworks](#learn--frameworks)
4. [Learn → Workbook-old](#learn--workbook-old)

## Assess your own subject

Choose **New** or open **Dashboard → OSCAL frameworks** to search available catalogs and start a new assessment. The picker separates frameworks with inventory checks from those requiring manual review. It leaves existing assessments unchanged.

Choose **Active assessments** to open a summary or **Open follow-ups** to open an individual control for remediation. Unassigned items appear first. Archived assessments are excluded. When the dashboard is empty, drop an inventory, catalog or OSCAL Assessment Results file on **Evidence**.

1. **Choose a framework.** Select a control catalog or resolved baseline.
2. **Choose controls.** Include all active controls, select groups, select individual controls or import explicit control IDs from one OSCAL profile. The viewer does not fetch external imports or apply tailoring.
3. **Identify the target.** Replace the suggested subject with the system, service or organization you are assessing. An assessment name distinguishes repeated reviews.
4. **Source files.** Replace the sample with a CycloneDX 1.7 SBOM or CBOM in JSON, up to 20 MiB. Remove it for a manual review.

You can browse **Frameworks** and return to **New** in the same tab. The unfinished form keeps its subject, scope and staged files.

Choose **Start assessment**. Inventory checks run automatically and open **Summary**. Manual reviews open **Controls**. Each assessment has its own ID, even when the inventory digest matches.

- **Controls** lets you filter by review status, group or search without changing scope. **Needs follow-up** can include reviewed and unreviewed controls. Open a control, record a decision, reviewer and rationale, then **Save review**.
- **Remediation** lists gaps and follow-ups. Open a row to set the owner and due date. **Overdue** lists open items past their due date in your local time zone.
- **Summary** shows progress. Select a decision count to open matching **Controls**.

Use **Export** from any of these three views to save the full assessment scope, including due dates in the review draft.

**Archive** asks for confirmation and hides an assessment from the active list and subject picker. Expand **Archived** on Dashboard to **Restore** it. Archived work stays in the same tab. Export before reloading or closing.

## Open existing work

Under **Source files**, drop up to two JSON files on **Evidence** (20 MiB each). Confirm the suggested action.

| Selection | Action |
| --- | --- |
| No file | **Start assessment** with a subject and framework |
| One CycloneDX 1.7 SBOM or CBOM with a framework | **Start assessment** with linked inventory checks where available |
| One inventory with **Inventory checks only** selected | **View inventory checks** using the subject in the file |
| One OSCAL 1.2.3 results file | **Open assessment results** |
| One OSCAL catalog | **Open in Frameworks** |
| Two inventories or two results files | **Compare files** |

**Remove** clears the selection and keeps your typed scope. Opening a report, catalog or pair leaves this setup. During a review, **Open files…** in the subject menu opens other sources. To attach a PDF, screenshot or other supporting file to a specific control, open that control and select **Evidence**.

Use **Export** before you refresh or close the tab. Choose **Review with evidence (.zip)** to keep attachments. A review draft records decisions. The viewer cannot reopen a draft to resume editing.

## Learn → Frameworks

**Load catalogs** indexes OSCAL JSON files in this tab. **Apply catalog** uses the selected framework with the current subject. If no subject is open, choose a file or start a new assessment.

## Learn → Workbook-old

1. **Choose an inventory** Select Service comparison or Software inventory. The workbook keeps its own files and decisions.
2. **Inspect a finding** Open the result to see the evidence. Choose Compare to check the two service inventories side by side.
3. **Save your work** Export field checks as an OSCAL ZIP. Choose Review with evidence (.zip) to keep attachments.

The first service inventory is missing a cipher suite name. The second records a suite. The software inventory contains a library with no version. These fictional records use the same checks as your own files.

**Clear examples** removes practice decisions and opens the workbook drop area. **Load examples** restores the samples. A successful file import in Workbook replaces the examples and removes their practice notes. Export any practice work you want to keep first.

Choose **Dashboard** to return to your assessments. Compare, Evidence and Frameworks use the practice workspace while the Workbook-old heading is visible. Both workspaces use the same 20 MiB attachment allowance for the tab.

[File types](../reference/oscal-models.md) · [Verify an export](verify-exports.md) · [How-to guides](README.md)
