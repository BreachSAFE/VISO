# Get started

Start with a subject and a framework. You can record a manual decision before collecting a single file. To reopen earlier work, go straight to [Open existing work](#open-existing-work).

## Table of contents

1. [Assess your own subject](#assess-your-own-subject)
2. [Link evidence to a control](#link-evidence-to-a-control)
3. [Track assessments in this tab](#track-assessments-in-this-tab)
4. [Open existing work](#open-existing-work)
5. [Save and resume](#save-and-resume)

## Assess your own subject

Choose **+ New**. On smaller screens, **+ New** sits beside the theme button.

The standard viewer starts with an empty evidence list. The demo build loads a labeled example inventory.

1. **Choose a framework.** Select a control catalog or resolved baseline.
2. **Choose controls.** Include all active controls, select groups, select individual controls or import explicit control IDs from one OSCAL profile. The viewer does not fetch external imports or apply tailoring.
3. **Identify the target.** Replace the suggested subject with the system, service or organization you are assessing. Keep the suggested date-based assessment name or enter your own. Each review requires a name.
4. **Add evidence.** Choose a PDF, screenshot, ZIP or other supporting file for manual review. Add a CycloneDX 1.7 SBOM or CBOM in JSON for automated field checks. Skip this step to start a manual review. In the demo, choose **Remove** to clear the sample first.

Select **Start assessment**. Without an inventory, every control starts unassessed. Open a control, check the files that support it, enter your decision, reviewer and rationale, then choose **Save & Exit**. You can link the same file to several controls. A field check alone cannot establish compliance.

**Controls** returns to the active assessment. Choose **New** to return to your unfinished setup in this tab. After starting, use the subject menu to switch between reviews. Each new assessment has its own ID, even if you use the same inventory twice. The inventory’s SHA-256 digest identifies the evidence.

## Link evidence to a control

Open **Evidence** to see the files for this assessment. Search by file name, SHA-256, control or reviewer. Choose **Add evidence** to store a supporting file of any type. Open its row to preview or download it, then choose **Link to control**. Select the control, record the decision and choose **Save & Exit**. Closing the drawer cancels the edit. **Save & Next** continues through a filtered queue when another item follows.

The browser can preview common images and text, list ZIP entries and display PDFs when the built-in PDF reader is enabled. The original download keeps all bytes. Each assessment ZIP includes unlinked assessment files as well as the files linked to controls in the exported scope.

## Track assessments in this tab

Open **Dashboard**. Select a subject or its progress bar to open **Results**. Select the open count to see **Remediation**. Select **Overdue** or **Unassigned** to narrow the queue. Open a row, set the owner and due date, then select **Save & Exit**. Assigning an owner leaves the item open. Check **Unassigned** to confirm it left that queue.

The archive icon moves a review to **Archived in this tab** until you restore it. Reloading clears both active and archived assessments. Choose **New → Open saved assessment** to bring a saved assessment back.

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

## Save and resume

Choose **Export → Save assessment (.zip)** before you refresh or close the tab. Keep the ZIP private. It includes every supporting file added during setup, even if you never linked it to a control. Choose **Open saved assessment** on the setup page, select the original ZIP and choose **Resume assessment**. This restores your scope, decisions, owners and attachments in a separate assessment. The viewer reruns checks on the included inventory. If you used a local catalog, import the exact original file in Catalogs first.

[Handbook](../README.md) · [File types](../reference/oscal-models.md) · [Verify an export](verify-exports.md) · [How-to guides](README.md)
