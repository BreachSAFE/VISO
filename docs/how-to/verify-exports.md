# Export and verify assessment evidence

To continue your work, choose **Save assessment (.zip)**. To share automated findings, choose **OSCAL Assessment Results (.zip)**. Only the first ZIP can reopen a review.

## Table of contents

1. [Choose the artifact](#choose-the-artifact)
2. [Keep the files behind a decision](#keep-the-files-behind-a-decision)
3. [Resume a saved assessment](#resume-a-saved-assessment)
4. [Share evidence with someone who has no pack tools](#share-evidence-with-someone-who-has-no-pack-tools)
5. [Validate the linked documents](#validate-the-linked-documents)
6. [Verify an original evidence pack](#verify-an-original-evidence-pack)

[Documentation](../README.md) · [How-to guides](README.md)

## Choose the artifact

For a review started with **New assessment**, check the draft’s `assessment.id`, `assessment.subject` and `assessment.name`. Both the subject and assessment name are required. When you supplied an inventory, `assessment.sha256` and each row’s `source` identify its original bytes. Keep the original inventory with the export. Without an inventory, each row refers to the review ID.

| You need | Export action | What to keep alongside it |
| --- | --- | --- |
| Continue an assessment started with **New** | Save assessment (.zip) | Original framework revision, including any locally imported catalog |
| Comparison decisions and their supporting files | Review with evidence (.zip) | The exact source and framework revision |
| Manual judgments and rationale | Review draft JSON | The exact source and framework revision |
| Tested objectives for one framework | OSCAL Assessment Results (.zip) for the selected source | The original inventory |
| All general inventory checks | Full OSCAL bundle (.zip) in the inventory report | The original inventory |
| An original report from a [private prepared copy](prepare-private-copy.md) | Download evidence pack, if present | The recorded source, profile and any independent signer verification |
| A readable view | Print current view, then save as PDF | The machine-readable export |

In Compare, confirm which file you are exporting. Framework review offers one OSCAL ZIP per source with applicable tests. Draft JSON covers the selected review. An imported report alone cannot recreate the original assessment plan or evidence pack.

## Keep the files behind a decision

1. Open a control. Check the relevant setup files or choose **Add evidence** to attach files directly to this control. Enter your decision, reviewer and rationale and select **Save & Exit**. Attachments share a 20 MiB limit across the tab. Reloading clears the session.
2. For an assessment started with **New**, choose **Export → Save assessment (.zip)** on **Controls**, **Evidence**, **Remediation** or **Results**. Each framework ZIP includes the full scope for that framework and every setup file, including unlinked files. For a comparison or a directly opened report with attachments, use **Export → Review with evidence (.zip)**. Check both subjects before sharing.
3. Extract the ZIP. Open `BreachSAFE-review.json` and find the source and control. `assessment.attachments` lists setup files. Each row’s `attachments` lists files linked to that control. Links to the same setup file share one path under `evidence/`. Each entry records the original name, path, byte count and SHA-256 digest. Compare the digest with the extracted file's SHA-256.

Open **Evidence** to check which files are linked before you export. An unlinked setup file still travels in the saved assessment. See the [SCF training example](../tutorials/three-frameworks.md#2-scf).

**Review draft JSON** saves the decisions and file metadata only. The OSCAL ZIP covers field checks. If you started with a prepared copy, its original `.epack` stays unchanged.

## Resume a saved assessment

1. Keep the original ZIP intact. It contains the draft, any attachments and the original inventory if supplied. Anyone who receives it can read those files.
2. If you used an imported catalog, load the same version in Catalogs first. Open **New assessment → Open saved assessment** and choose the saved assessment.
3. Confirm the subject and select **Resume assessment**. The viewer creates a separate review, validates the stored scope and file digests and reruns inventory checks locally. Review the results before exporting again.

Use the unmodified **Save assessment** ZIP, up to 60 MiB. The tab still has a shared 20 MiB attachment limit. Close or reload only after saving other work. An OSCAL ZIP, comparison ZIP or standalone draft cannot resume a session. This archive is unsigned. File checks cannot establish who made a decision.

## Share evidence with someone who has no pack tools

Send the OSCAL ZIP for the chosen source. The recipient can extract it with a regular ZIP utility and open `assessment-results.json` in the viewer. Keep all five files together for independent validation. Include the original `.epack` separately if the recipient needs to verify the historical artifacts later.

For a manual review, share the saved assessment ZIP with authorized recipients. An ordinary ZIP or binary `.epack` can travel as a supporting file. VISO stores those bytes without evaluating the contents. Only an unmodified **Save assessment** ZIP can resume a review.

## Validate the linked documents

When you export framework results, VISO checks the Assessment Results schema before creating the ZIP. The confirmation applies only to `assessment-results.json`. To check all five documents, extract the generated OSCAL ZIP into a new directory. Keep the five filenames unchanged. With [OSCAL CLI](https://github.com/metaschema-framework/oscal-cli) on your path, run the following there.

```sh
for file in catalog.json profile.json ssp.json assessment-plan.json assessment-results.json
do
    oscal-cli validate --no-color "$file" || exit 1
done
```

Expect five valid documents. For a finding, locate its target ID in the catalog objectives, then match its observation UUID inside the same result. Check the [reference chain](../reference/oscal-models.md#exported-references). Preserve the original bytes. On macOS, run `shasum -a 256 source.cdx.json` and compare the value to the observation’s `sha256` property. A mismatch calls for the exact original input, including whitespace.

## Verify an original evidence pack

The standard HTML and Docker image contain no prepared packs or `epack-core`. In a [private prepared viewer](prepare-private-copy.md), select **Export → Download evidence pack**. In framework review, choose the saved profile and source. In the report view the button downloads that profile directly. The control is disabled if the selected source has no attached original.

```sh
epack-core verify original.epack --integrity-only --json
```

A pack can pass integrity checks even if the OSCAL inside fails validation. Validate its five linked documents together before distribution.

Substitute the actual filename. The prepared viewer format expects `verified` to be true and `artifact_count` to equal nine. This checks artifact integrity. Signer identity requires separate verification. Keep the new draft and any newly generated ZIP separate from that historical pack.

[What a finding proves](../explanation/oscal-overview.md) · [Troubleshooting](troubleshoot.md)
