# Troubleshoot a review

Keep the current tab open while you troubleshoot. Save the assessment ZIP before refreshing. A downloaded draft JSON cannot restore your files.

## Table of contents

1. [Opening files](#opening-files)
2. [Interpreting counts](#interpreting-counts)
3. [Saving and reopening](#saving-and-reopening)

[Documentation](../README.md) · [How-to guides](README.md)

## Opening files

| Symptom | Check | Action |
| --- | --- | --- |
| A file opens Catalogs | Its root is `catalog` | Open your inventory or Assessment Results, then apply the catalog |
| A profile cannot open | Its root is `profile` | For explicit IDs, use **New → Choose controls → Import OSCAL profile**. Otherwise resolve the profile externally and import the resulting catalog |
| The report references a missing plan | The original exporter may have supplied only a URI | Request the plan and associated documents from the producer. Preserve the original report |
| The file fails a required-property check | The error names a JSON path | Correct the producing workflow and export again |
| Compare rejects the second file | One file is an inventory and the other is a report | Choose two inventories or two reports |
| A saved ZIP opens as evidence | It was added through the evidence area | Use **New → Open saved assessment** and select the unmodified assessment ZIP. Ordinary ZIPs stay supporting files. |

## Interpreting counts

| Symptom | Check | Action |
| --- | --- | --- |
| A familiar catalog has no checks | Its selected revision or baseline may lack rules | Check **Across catalogs** in the framework selector and [the mapping table](../reference/evidence-rules.md) |
| A saved PCI profile disappears after replacing a source | The new inventory has no saved PCI report | Compare the local checks or select the original prepared sources |
| Manual review remains at zero | Only one side has a decision | Review the other source independently |
| A satisfied control needs attention | A field result conflicts with the decision | Open **How this was checked** and compare the source record with the reviewer’s rationale. |

## Saving and reopening

| Symptom | Check | Action |
| --- | --- | --- |
| Download evidence pack is absent | The standard distribution contains no original packs | Use **Save assessment** for review files or the OSCAL ZIP for field checks. Only a [prepared copy](prepare-private-copy.md) can offer an original pack |
| The browser cannot compute a digest | The page lacks a supported browser context | Open the HTML directly, over HTTPS or on localhost |
| A local catalog is unavailable on resume | The browser cleared the previous tab | Import the original catalog in **Catalogs**, then reopen the saved ZIP. |

[File support](../reference/oscal-models.md) · [Known limits](../reference/limitations.md)
