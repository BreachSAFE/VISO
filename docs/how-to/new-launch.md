# Get started

**Contents**

1. [Assess your own subject](#assess-your-own-subject)
2. [Track assessments in this tab](#track-assessments-in-this-tab)
3. [Open existing work](#open-existing-work)

## Assess your own subject

Choose **+ New**. On smaller screens, **+ New** sits beside the theme button.

The starter is ready to run with sample evidence. For a real review, confirm all four steps.

1. **Choose a framework.** Select a control catalog or resolved baseline.
2. **Choose controls.** Include all active controls, select groups, select individual controls or import explicit control IDs from one OSCAL profile. The viewer does not fetch external imports or apply tailoring.
3. **Identify the target.** Replace the suggested subject with the system, service or organization you are assessing. An assessment name distinguishes repeated reviews.
4. **Add evidence.** Choose a PDF, screenshot, ZIP or other supporting file for manual review. Add a CycloneDX 1.7 SBOM or CBOM in JSON for automated field checks. Your first selection replaces the sample. Use **Remove** to start with no files.

Select **Start assessment**. Without an inventory, every control starts unassessed. Open a control, check the files that support it, enter your decision, reviewer and rationale, then choose **Save review**. You can link the same file to several controls. A field check alone cannot establish compliance.

**Controls** returns to the active assessment. Choose **New** to return to your unfinished setup in this tab. After starting, use the subject menu to switch between reviews. Each new assessment has its own ID, even if you use the same inventory twice. The inventory’s SHA-256 digest identifies the evidence.

## Track assessments in this tab

Open **Dashboard**. Select a subject or its progress bar to open **Results**. Select the open count to see **Remediation**. Select **Overdue** or **Unassigned** to narrow the queue. Open a row, set the owner and due date, then select **Save review**. The open count stays the same until you resolve the issue.

Use **Export → Save assessment (.zip)** on **Controls**, **Remediation** or **Results** for each assessment you want to keep. The archive icon moves a review to **Archived in this tab** until you restore it. Reloading clears both active and archived assessments. Choose **New → Open saved assessment** to bring a saved assessment back.

## Open existing work

Use **Add evidence** for supporting files and imports. Supporting files share 20 MiB across this tab. Each JSON import can be up to 20 MiB. Use **Open saved assessment** to resume a VISO export.

| Selection | Action |
| --- | --- |
| No file | **Start assessment** with a subject and framework |
| Supporting files with a framework | **Start assessment**, then link the files to controls |
| One CycloneDX 1.7 SBOM or CBOM with a framework | **Start assessment** with linked inventory checks where available |
| One inventory with **Inventory checks only** selected | **View inventory checks** using the subject in the file |
| One OSCAL 1.2.3 results file | **Open assessment results** |
| One OSCAL catalog | **Open in Catalogs** |
| Two inventories or two results files | **Compare files** |

**Remove** clears the corresponding file and keeps your scope. Opening a report, catalog or pair leaves this setup. During a review, **Open files…** in the subject menu opens other sources. To attach a PDF, screenshot or other supporting file to a specific control, open that control and select **Add evidence**.

Choose **Export → Save assessment (.zip)** before you refresh or close the tab. Keep the ZIP private. It includes every supporting file added during setup, even if you never linked it to a control. Choose **Open saved assessment** on the setup page, select the original ZIP and choose **Resume assessment**. This restores your scope, decisions, owners and attachments in a separate assessment. The viewer reruns checks on the included inventory. If you used a local catalog, import the exact original file in Catalogs first.

[File types](../reference/oscal-models.md) · [Verify an export](verify-exports.md) · [How-to guides](README.md)
