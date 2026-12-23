# Troubleshoot a review

Use the symptom in the first column to find the next check. Export any draft before refreshing the page.

[Documentation](../README.md) · [How-to guides](README.md)

| Symptom | Check | Action |
| --- | --- | --- |
| A file opens the pack library | Its root is `catalog` | Open your inventory or Assessment Results, then apply the catalog |
| A profile cannot open | Its root is `profile` | Supply a catalog produced by resolving the profile |
| The report references a missing plan | The original exporter may have supplied only a URI | Request the plan and associated documents from the producer. Preserve the original report |
| The file fails a required-property check | The error names a JSON path | Correct the producing workflow and export again |
| Compare rejects the second file | One file is an inventory and the other is a report | Choose two inventories or two reports |
| A familiar catalog has no checks | Its selected revision or baseline may lack rules | Check **Across catalogs** in the framework selector and [the mapping table](../reference/evidence-rules.md) |
| A saved PCI profile disappears after replacing a source | The new inventory has no saved PCI report | Compare the local checks or select the original prepared sources |
| Manual review remains at zero | Only one side has a decision | Review the other source independently |
| Evidence pack is disabled | No original pack accompanies this selection | Use the OSCAL ZIP for current results or open a prepared copy |
| The browser cannot compute a digest | The page lacks a supported browser context | Open the HTML directly, over HTTPS or on localhost |

[File support](../reference/oscal-models.md) · [Known limits](../reference/limitations.md)
