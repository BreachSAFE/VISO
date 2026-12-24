# Assessment workflow and OSCAL terms

Look up the meaning of each VISO indicator, the data behind it and the review action it enables.

## Table of contents

1. [From setup to results](#from-setup-to-results)
2. [Interpret imported findings](#interpret-imported-findings)
3. [Read a control](#read-a-control)
4. [Record a control decision](#record-a-control-decision)
5. [Review summary and follow-up](#review-summary-and-follow-up)
6. [Filter the control list](#filter-the-control-list)
7. [Keep the correct artifact](#keep-the-correct-artifact)
8. [Maintain the indexes](#maintain-the-indexes)

## From setup to results

Start or resume a framework review to use **Controls**, **Evidence**, **Remediation** and **Results**. **New** keeps existing work in the same tab. Return to **Dashboard** to switch assessments. To continue after a reload, save each assessment first and use **New → Open saved assessment** to reopen its ZIP.

Read the first four rows in setup order. The other rows show where the subject, evidence and decisions appear after you start.

| Viewer | OSCAL concept | Meaning in this build |
| --- | --- | --- |
| Choose a framework | [Catalog](https://pages.nist.gov/OSCAL/learn/concepts/layer/control/catalog/) | A catalog defines controls. A resolved baseline can also be represented as a catalog. The viewer indexes them for lookup. |
| Choose controls | [Profile](https://pages.nist.gov/OSCAL/learn/concepts/layer/control/profile/) and reviewed controls | A profile selects and can tailor a baseline. Setup chooses the assessment scope. An imported profile must specify one untailored import and explicit IDs from this catalog. VISO checks membership locally. Compare the unverified source reference with the chosen catalog and confirm the ID selection before starting. The review ZIP records the reference and the SHA-256 of the original profile bytes. This records the input without resolving the profile or authenticating its source. |
| Identify the target | [Assessment subject](https://pages.nist.gov/OSCAL/learn/concepts/layer/assessment/assessment-plan/) | The subject identifies what you assess. The required assessment name identifies the review. Naming a subject alone does not author an OSCAL System Security Plan or Assessment Plan. |
| Add evidence | Inventory and supporting files | A CycloneDX 1.7 inventory supplies fields for automated checks. Reviewers can link setup files to controls or attach files directly during review. A PDF, screenshot or ordinary ZIP supplies no automatic verdict. Existing OSCAL results and catalogs open separately. |
| Controls | Evidence, observations and reviewer decisions | The review table links field checks to controls. The manual decision is a local review record. |
| Analysis → Compare | Comparison of two sources | Compare shows linked results side by side. The two sources keep separate decisions. |
| Assessment → Evidence | Supporting files and mapped checks | The register counts each file once in the selected assessment. Linked means a control references the file or a mapped inventory check ran. The reviewer determines satisfaction. |
| Evidence for standalone reports | [Assessment Results](https://pages.nist.gov/OSCAL/learn/concepts/layer/assessment/assessment-results/) | Where available, inspect observations, findings and linked documents. Schema validation examines structure. It does not establish the truth of an observation. |
| Reference → Catalogs | Catalog and baseline indexes | Check the source, version and scope before applying a framework. |
| OSCAL | Practice and reference | These are viewer features. Practice uses independent state. |

## Interpret imported findings

An OSCAL report records the assessor’s [target status](https://pages.nist.gov/OSCAL-Reference/models/v1.2.3/assessment-results/json-reference/). **Results** and **Compare** use that status for the outcome. A source can also supply severity on the finding, target or linked observations. The finding drawer and CSV list those values separately.

In **Results**, choose an outcome, then select a **Severity** and enter a search term. Open a rule to inspect only the matching findings. Select **All** in the severity row to keep the outcome and search while clearing severity.

Severity counts cover the full report. A finding with several levels counts once under each level. If only some findings have a severity, **Unspecified** selects those without one. If the whole report omits severity, the row stays hidden.

| What you see | What to check next |
| --- | --- |
| Satisfied | Confirm the evidence covers this objective, subject and period. |
| Not satisfied | Inspect the linked observations. The outcome alone does not indicate severity. |
| Mixed | Open the target. Its findings have different outcomes. |
| No record | Verify both reports cover the same scope before interpreting a change. |

For example, the [NIST IFA sample](https://github.com/usnistgov/oscal-content/blob/v1.6.0/examples/ar/json/ifa_assessment-results.json) has one **Not satisfied** finding for `ac-6.1_obj`. Its observation omits severity. A locally evaluated inventory has a different purpose. Its errors and warnings describe field checks.

## Read a control

Choose **NIST SP 800-53 Rev. 5**, leave **Add evidence** empty and start the review. Search for **CM-8** and open **System Component Inventory**.

* **Parameters** shows two unassigned definitions. The organization must identify the inventory information and the review frequency. A [parameter label](https://pages.nist.gov/OSCAL-Reference/models/v1.2.3/catalog/json-reference/) describes what to supply. Only explicit values count as assignments. Choices remain options. **Definition missing** means the referenced ID could not be found in this catalog.
* **Assessment objectives** lists the six objectives from the [NIST catalog](https://github.com/usnistgov/oscal-content/blob/v1.6.0/nist.gov/SP800-53/rev5/json/NIST_SP-800-53_rev5_catalog.json). **Assessment methods** describes what to examine, whom to interview and what to test. These sections describe proposed work. Opening them creates no evidence or findings.
* Open **How this was checked** for the rule, field paths and digests when an inventory check ran. Record your decision, reviewer and rationale, then attach any supporting files. Export the review draft or ZIP before refreshing. The draft preserves step IDs, rule links and recorded step decisions. The ZIP also contains the files.

In SCF reviews, the assessment plan supplies the **Assessment steps**. The collapsed row counts each step once. **Present** means all matching checks passed, **gap** means at least one failed, and **manual** means there was no field result. Expand the row to distinguish **No linked check** from **No inventory result**. The counts describe inventory coverage even after you record a decision. **Control statement** shows the catalog's review cadence when supplied. **Guidance** separates implementation suggestions from maturity criteria. Neither is evidence that the organization meets a requirement.

## Record a control decision

A new control has no preselected decision. Choose one of the four options, enter the reviewer and rationale, and select **Save & Exit**. Reopening the control shows the saved choice. An untouched assessment step stays **Unreviewed** and has no decision in the draft.

| Choice | What it records |
| --- | --- |
| Needs evidence | The review is pending. Record what to obtain. |
| Satisfied | The reviewer concludes the requirement is met. |
| Not satisfied | The reviewer concludes the requirement is unmet or cannot be established. Explain why. |
| Out of scope | The reviewer records an exclusion and its rationale. The control stays in the draft for traceability. |

An explicit **Needs evidence** or **Not satisfied** step blocks saving the control as **Satisfied** until the reviewer resolves the discrepancy. An automated gap triggers a warning and remains visible alongside the saved decision. The viewer never promotes a step result to a control decision.

[OSCAL 1.2.3 Assessment Results](https://pages.nist.gov/OSCAL-Reference/models/v1.2.3/assessment-results/json-reference/) limits a finding's target status to `satisfied` or `not-satisfied`. [NIST SP 800-53A Rev. 5, p. 31](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-53Ar5.pdf#page=42) allows an assessor to document an adverse determination when evidence is insufficient. A pending request alone makes no such determination. The viewer exports manual decisions in the draft and limits OSCAL findings to inventory check objectives.

## Review summary and follow-up

| Question | Where to look | What the count means |
| --- | --- | --- |
| Have we reviewed it? | **Results** | A saved manual decision counts, even if the reviewer still needs evidence. |
| Does someone need to act? | **Remediation** | A field gap or an open decision can require follow-up. Exclusions stay out of the queue. |
| Did a check run? | **Results → Inventory evidence** | Passing and failing checks both count as results. |
| Did we attach support? | **Evidence** | Open a file to confirm its links. A decision can exist without an attachment. |

**Dashboard** counts each active assessment once. It shows one row for the starting framework and one for each additional framework where you save a decision. Browsing another framework leaves those rows and their follow-ups intact. Opening a follow-up returns to the framework where it was recorded. Archiving affects all frameworks in the assessment. Save each framework in its own ZIP. Direct file comparisons and practice examples stay outside this list. **Imported reports** reopens loaded Assessment Results in read-only mode. A linked risk displays the title and status supplied by the same result. No remediation task is created automatically. Manual progress counts saved decisions, including pending and excluded controls. It measures review activity. The follow-up bar compares the number of open items with the largest open count in this tab. Amber identifies open items without an owner.

Use the archive icon at the end of a Dashboard row and confirm **Archive in this tab**. The assessment leaves the active list and the subject selector. Open **Archived in this tab** and select **Restore** to bring the same review back. Archiving keeps attachments in memory and does not approve, export or persist the review. Closing or reloading clears archived assessments too.

Open **Results** under **Assessment**. This page shows the full scope of the assessment, even when a group or search hides controls. Each subject in Compare has separate counts. The four decision counts add up to the manually reviewed total. Select a decision to see the matching controls. The follow-up and missing-owner counts open **Remediation**. In **Controls**, choose **All controls** to clear filters. Expand **Inventory evidence** to filter by field results. The framework selector searches titles and mapped control IDs. Expand the inventory row to see checks across catalogs. Choose **Rerun inventory checks** there to repeat the checks for the displayed inventories. Saving a control decision updates all counts without running the field checks again.

A control needs follow-up if it has an inventory gap or a manual decision of **Needs evidence** or **Not satisfied**. **Out of scope** excludes it from follow-up. A control without a decision is unreviewed. Missing a linked check alone does not imply failure. A control can have several field checks but counts once in each matching control category. Follow-up categories overlap. On **Remediation**, select a queue and then a reason to narrow that queue. For example, choose **Overdue** and **Needs evidence** to find overdue evidence requests. **All reasons** clears the reason and keeps the queue.

Dashboard cards open searchable lists. **Available frameworks** starts a new assessment with the chosen framework and leaves existing reviews intact. **Active assessments** opens a review summary. **Open follow-ups** counts individual open items across active assessments and opens the selected control. Two assessments with three and two open items show five follow-ups.

**Save & Next** saves the decision and opens the next control in the filtered order you started with. In Compare, it stays on the same side. The last match offers **Save & Exit**. **Complete** includes out-of-scope reviews and shows their count separately. Use **Results → Satisfied** for controls the reviewer marked satisfied.

**Remediation** counts open items, one per subject and control. An item can appear under both **Overdue** and **Unassigned**. The date is due through the end of that day in the reviewer’s local time zone. Items without a due date never count as overdue. An inventory gap without a decision appears under **Open items**. Open a row to review evidence or change the owner. Assigning the item leaves it open. The source inventory still needs to support a satisfied decision for a field gap to clear.

An optional **Remediation owner** identifies the person or team responsible for follow-up. A draft row stores the owner in `remediationOwner` and the optional due date in `dueDate` as `YYYY-MM-DD`. The assessment ZIP restores both. Saving a decision that closes the item clears its due date. No ticket or notification is sent. Manual decisions and the supporting files stay separate from automated field findings. See [Compliance administration](../explanation/compliance-administration.md).

## Filter the control list

1. On **Controls**, select **Not started**, **In progress**, **Needs attention** or **Complete**. The counts reflect the current group and search.
2. Choose a catalog group or search by control ID or title in the second row. Hover over its name for the full title and manual review count. Group membership includes nested controls.
3. Select a different status to switch directly, or select the current status again to clear it. **All controls** resets the group, search, status and summary filter. These filters leave the exported scope intact.

Status counts reflect the current group, search and summary filter. Each control counts once, including in Compare. For example, a group with 26 untouched controls and one passing inventory check shows **Not started (26)** and **In progress (1)** until a reviewer records a decision.

| Marker | Meaning |
| --- | --- |
| Red ring · Not started | No inventory result or saved decision. |
| Amber semicircle · In progress | A passing check awaits review, a reviewer needs evidence, or part of a group or comparison still needs a decision. |
| Green circle · Complete | Every applicable control and subject has a **Satisfied** decision without a conflicting field gap. A reviewer can save this decision with a rationale and no file. |
| Gray dash · Out of scope | All subjects or controls here were excluded. These count under **Complete** and keep a separate marker. |
| Red exclamation · Needs attention | A field gap awaits a decision, a gap conflicts with **Satisfied**, or the reviewer recorded **Not satisfied**. |

Controls and groups use the same priority. Unresolved gaps come first, then **Not satisfied**, **Needs evidence**, other work in progress, untouched controls, completed reviews and exclusions. Ties follow catalog order. Group markers reflect the full group in the assessment scope. Review progress is a viewer indicator and carries no OSCAL determination.

In **Results**, expand **Inventory evidence** to distinguish passing fields, gaps and controls without a result. A control with **No inventory result** may already have a manual decision. **Unreviewed** means no manual decision has been recorded, even if field checks ran. In Compare a control counts as manually reviewed only after both sides have records.

## Keep the correct artifact

For an assessment started with **New**, choose **Export → Save assessment (.zip)** on Controls, Evidence, Remediation or Results. Each framework ZIP holds the selected control records, all setup files, attachments saved to those controls and the original inventory if supplied. Treat it as sensitive. [Resume a saved review](../how-to/verify-exports.md#resume-a-saved-assessment) in a fresh tab. A draft JSON alone cannot restore attachments. Compare exports are records of work only.

The OSCAL ZIP contains Assessment Results, Assessment Plan, System Security Plan, Profile and Catalog. These describe the inventory field checks and their local objectives. They do not reproduce the entire selected framework or include the reviewer's decisions. A pre-existing evidence pack is a separate artifact.

## Maintain the indexes

The regular build uses the checked-in group and review indexes. The browser decompresses one catalog on demand and caches it in the tab. Imported catalogs go through the same catalog projection in memory. The lookup includes catalog, group and control declarations across the source, including controls outside the review scope. The viewer never follows external references to resolve a parameter.

Regeneration requires Node, Python 3 (standard library only), the pinned SCF catalog and assessment plan, and the original `scf-2026.4.xlsx` workbook in the parent of `SCF_OSCAL`. To refresh it, set `SCF_OSCAL` to the SCF 2026.4 source directory and run `node scripts/index-groups.cjs` with the 47 original non-SCF catalog paths as arguments. The command matches source digests, verifies the SCF catalog, plan and workbook separately against the development copy's active control IDs, checks the SCF step mappings and verifies unique group membership. The development copy and the original SCF catalog have distinct UUIDs.

For an explicitly private local preview, run `npm run build` and then `node src/build.cjs --preview /absolute/path/to/inventory.json`. That HTML embeds the named inventory. Keep it local. `npm run package` builds the standard HTML and packages tutorial samples as separate files.

[Return to the handbook](../README.md)
