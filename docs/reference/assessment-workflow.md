# Assessment workflow and OSCAL terms

A framework supplies requirements. A file supplies evidence. A reviewer decides what the evidence supports. Keep these three questions separate when interpreting the viewer.

| Viewer | OSCAL concept | Meaning in this build |
| --- | --- | --- |
| Choose a framework | [Catalog](https://pages.nist.gov/OSCAL/learn/concepts/layer/control/catalog/) | A catalog defines controls. A resolved baseline can also be represented as a catalog. The viewer indexes them for lookup. |
| Choose controls | [Profile](https://pages.nist.gov/OSCAL/learn/concepts/layer/control/profile/) and reviewed controls | A profile selects and can tailor a baseline. Setup chooses the assessment scope. An imported profile must specify one untailored import and explicit IDs from this catalog. The viewer checks ID membership and leaves the source URL unopened. Confirm the source yourself. |
| Identify the target | [Assessment subject](https://pages.nist.gov/OSCAL/learn/concepts/layer/assessment/assessment-plan/) | The subject identifies what you assess. The optional name identifies this review. Naming a subject alone does not author an OSCAL System Security Plan or Assessment Plan. |
| Add evidence | Inventory source | A CycloneDX 1.7 inventory supplies fields for automated checks. Attach supporting documents to a control during review. Existing OSCAL results and catalogs open separately. |
| Control review | Evidence, observations and reviewer decisions | The review table links field checks to controls. The manual decision is a local review record. |
| Compare | Comparison of two sources | Compare shows linked results side by side. The two sources keep separate decisions. |
| Evidence | [Assessment Results](https://pages.nist.gov/OSCAL/learn/concepts/layer/assessment/assessment-results/) | Where available, inspect observations, findings and linked documents. Schema validation examines structure. It does not establish the truth of an observation. |
| Library | Catalog and baseline indexes | Check the source, version and scope before applying a framework. |
| Workbook and Learn OSCAL | Practice and reference | These are viewer features. Workbook uses independent practice state. |

## Read a control

Choose **NIST SP 800-53 Rev. 5**, remove the sample for a manual assessment and start the review. Search for **CM-8** and open **System Component Inventory**.

* **Parameters** shows two unassigned definitions. The organization must identify the inventory information and the review frequency. A [parameter label](https://pages.nist.gov/OSCAL-Reference/models/v1.2.3/catalog/json-reference/) describes what to supply. Only explicit values count as assignments. Choices remain options. **Definition missing** means the referenced ID could not be found in this catalog.
* **Assessment objectives** lists the six objectives from the [NIST catalog](https://github.com/usnistgov/oscal-content/blob/v1.6.0/nist.gov/SP800-53/rev5/json/NIST_SP-800-53_rev5_catalog.json). **Assessment methods** describes what to examine, whom to interview and what to test. These sections describe proposed work. Opening them creates no evidence or findings.
* Open **How this was checked** for the rule, field paths and digests when an inventory check ran. Record your decision, reviewer and rationale, then attach any supporting files. Export the review draft or ZIP before refreshing. The draft preserves step IDs, rule links and recorded step decisions. The ZIP also contains the files.

In SCF reviews, **Assessment steps** comes from the assessment plan. The collapsed row counts each step once. **Present** means all matching checks passed, **gap** means at least one failed, and **manual** means there was no field result. Expand the row to distinguish **No linked check** from **No inventory result**. The counts describe inventory coverage even after you record a decision. **Control statement** shows the catalog's review cadence when supplied. **Guidance** separates implementation suggestions from maturity criteria. Neither is evidence that the organization meets a requirement.

## Record a control decision

Opening a control leaves it unreviewed. **Save review** records the displayed choice. **Satisfied** hides the other choices. Clearing the checkbox restores the prior selection in the open drawer. A new drawer defaults to **Needs evidence**. An untouched step stays **Unreviewed** and has no decision in the draft.

| Choice | What it records |
| --- | --- |
| Needs evidence | The review is pending. Record what to obtain. |
| Satisfied | The reviewer concludes the requirement is met. |
| Not satisfied | The reviewer concludes the requirement is unmet or cannot be established. Explain why. |
| Out of scope | The reviewer records an exclusion and its rationale. The control stays in the draft for traceability. |

An explicit **Needs evidence** or **Not satisfied** step blocks saving the control as **Satisfied** until the reviewer resolves the discrepancy. An automated gap triggers a warning and remains visible alongside the saved decision. The viewer never promotes a step result to a control decision.

[OSCAL 1.2.3 Assessment Results](https://pages.nist.gov/OSCAL-Reference/models/v1.2.3/assessment-results/json-reference/) limits a finding's target status to `satisfied` or `not-satisfied`. [NIST SP 800-53A Rev. 5, p. 31](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-53Ar5.pdf#page=42) allows an assessor to document an adverse determination when evidence is insufficient. A pending request alone makes no such determination. The viewer exports manual decisions in the draft and limits OSCAL findings to inventory check objectives.

## Review summary and follow-up

Open **Review summary** beside the review counts. The drawer uses the full scope of the assessment, even when a group or search hides controls. Each subject in Compare has separate counts. Select a nonzero count to show matching rows. Choose **All controls** to clear that view. **Coverage** shows inventory applicability across catalogs and respects the selected subset for its own catalog.

A control needs follow-up if it has an inventory gap or a manual decision of **Needs evidence** or **Not satisfied**. **Out of scope** excludes it from follow-up. A control without a decision is unreviewed. Missing a linked check alone does not imply failure. A control can have several field checks but counts once in each matching control category. Follow-up categories overlap.

An optional **Remediation owner** identifies the person or team responsible for follow-up. A draft row stores the name in `remediationOwner` when supplied. No ticket or notification is sent. Manual decisions and the supporting files stay separate from automated field findings. See [Compliance administration](../explanation/compliance-administration.md).

## Interpret the group strip

Group membership follows the catalog, including nested controls. Groups with inventory results appear first. Click a legend marker to filter controls within the current group or summary selection. Click it again to clear that filter. **All controls** resets the table. The four progress counts include each control once, even in Compare. The evidence tabs hide empty or duplicate subsets. Search and filters leave the exported assessment scope intact.

**Needs remediation** selects explicit **Not satisfied** control decisions. **Unassigned owner** selects any follow-up without an owner on the same subject, including pending evidence requests. These filters appear when matching work exists and can overlap with progress counts.

| Marker | Meaning |
| --- | --- |
| Red ring · Not started | No linked inventory result or saved review on any selected control in this group. |
| Amber semicircle · In progress | Evidence or review work exists. A pending decision, **Needs evidence** or **Not satisfied** keeps the group here. |
| Amber exclamation · Needs attention | A reviewer chose **Satisfied** while an inventory field check for that same control and subject still reports a gap. Review the supporting evidence. |
| Green check · Review complete | Every selected control has **Satisfied** or **Out of scope** recorded for each assessment under review with no outstanding disagreement. This is a viewer progress indicator. It is not an OSCAL status or a compliance certification. |

**Fields present** means the linked field requirements were met. **Evidence gap** means at least one applicable check failed. **No inventory result** means the selected file provided no applicable check result for the control. **Unreviewed** tracks absent manual records independently. In Compare a control counts as manually reviewed only after both sides have records.

## Keep the correct artifact

The review ZIP includes the draft and manual attachments. The draft cannot reopen an editable session. Export before refresh. The OSCAL ZIP contains Assessment Results, Assessment Plan, System Security Plan, Profile and Catalog. These describe the inventory field checks and their local objectives. They do not reproduce the entire selected framework or include the reviewer's decisions. A pre-existing evidence pack is a separate artifact.

## Maintain the indexes

The regular build uses the checked-in group and review indexes. The browser decompresses one catalog on demand and caches it in the tab. Imported catalogs go through the same catalog projection in memory. The lookup includes catalog, group and control declarations across the source, including controls outside the review scope. The viewer never follows external references to resolve a parameter.

Regeneration requires Node, Python 3 (standard library only), the pinned SCF catalog and assessment plan, and the original `scf-2026.4.xlsx` workbook in the parent of `SCF_OSCAL`. To refresh it, set `SCF_OSCAL` to the SCF 2026.4 source directory and run `node scripts/index-groups.cjs` with the 47 original non-SCF catalog paths as arguments. The command matches source digests, verifies the SCF catalog, plan and workbook separately against the development copy's active control IDs, checks the SCF step mappings and verifies unique group membership. The development copy and the original SCF catalog have distinct UUIDs.

For an explicitly private local preview, run `npm run build` and then `node src/build.cjs --preview /absolute/path/to/inventory.json`. That HTML embeds the named inventory. Keep it local. `npm run package` regenerates the clean distribution with the tutorial samples.
