# Get started

## Assess your own subject

Choose **+ New**. On smaller screens, **+ New** sits beside the theme button.

The starter is ready to run with sample evidence. For a real review, confirm all four steps.

1. **Choose a framework.** Select a control catalog or resolved baseline.
2. **Choose controls.** Include all active controls, select groups, select individual controls or import explicit control IDs from one OSCAL profile. The viewer does not fetch external imports or apply tailoring.
3. **Identify the target.** Replace the suggested subject with the system, service or organization you are assessing. An assessment name distinguishes repeated reviews.
4. **Add evidence.** Replace the sample with a CycloneDX 1.7 SBOM or CBOM in JSON, up to 20 MiB. Remove it for a manual review.

Select **Start assessment**. Without an inventory, every control starts unassessed. Open a control to record a decision, reviewer, rationale and supporting files. A field check alone cannot establish compliance.

If you already have an assessment, **Controls** returns to it and discards unfinished setup. After starting, use the subject menu to switch between reviews. Each new assessment has its own ID, even if you use the same inventory twice. The inventory’s SHA-256 digest identifies the evidence.

## Track assessments in this tab

Open **Dashboard**. Select a subject or its progress bar to open **Summary**. Select the open count to see **Remediation**. Select **Overdue** or **Unassigned** to narrow the queue. Open a row, set the owner and due date, then select **Save review**. The open count stays the same until you resolve the issue.

Use **Export → Save assessment (.zip)** on **Controls**, **Remediation** or **Summary** for each assessment you want to keep. The archive icon moves a review to **Archived in this tab** until you restore it. Reloading clears both active and archived assessments. Choose **New → Open saved assessment** to bring a saved assessment back.

## Open existing work

Go directly to **Choose or drop files** under **Add evidence** for existing work. Choose up to two JSON files of 20 MiB each. Confirm the action after the viewer identifies the contents.

| Selection | Action |
| --- | --- |
| No file | **Start assessment** with a subject and framework |
| One CycloneDX 1.7 SBOM or CBOM with a framework | **Start assessment** with linked inventory checks where available |
| One inventory with **Inventory checks only** selected | **View inventory checks** using the subject in the file |
| One OSCAL 1.2.3 results file | **Open assessment results** |
| One OSCAL catalog | **Open in Frameworks** |
| Two inventories or two results files | **Compare files** |

**Remove** clears the selection and keeps your typed scope. Opening a report, catalog or pair leaves this setup. During a review, **Open files…** in the subject menu opens other sources. To attach a PDF, screenshot or other supporting file to a specific control, open that control and select **Add evidence**.

Choose **Export → Save assessment (.zip)** before you refresh or close the tab. Keep the ZIP private. Choose **Open saved assessment** on the setup page, select the original ZIP and choose **Resume assessment**. This restores your scope, decisions, owners and attachments in a separate assessment. The viewer reruns checks on the included inventory. If you used a local catalog, import the exact original file in Frameworks first.

## Learn → workbook-old

1. **Choose an inventory** Select Service comparison or Software inventory. The workbook keeps its own files and decisions.
2. **Inspect a finding** Open the result to see the evidence. Choose Compare to check the two service inventories side by side.
3. **Save your work** Export field checks as an OSCAL ZIP. Choose Review with evidence (.zip) to keep attachments.

The first service inventory is missing a cipher suite name. The second records a suite. The software inventory contains a library with no version. These fictional records use the same checks as your own files.

**Clear examples** removes practice decisions and opens the workbook drop area. **Load examples** restores the samples. A successful file import in **workbook-old** replaces the examples and removes their practice notes. Export any practice work you want to keep first.

Choose **Back to assessment** to return to your real assessment. Compare, Evidence and Frameworks use the active workspace while the practice label is visible. Both workspaces use the same 20 MiB attachment allowance for the tab.

[File types](../reference/oscal-models.md) · [Verify an export](verify-exports.md) · [How-to guides](README.md)
