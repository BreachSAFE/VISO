# Review NCUA, SCF and NIST evidence

[Documentation](../README.md) · [Tutorials](README.md) · [Download VISO v0.9.4-oss](https://github.com/BreachSAFE/VISO-OSS/releases/download/v0.9.4-oss/BreachSAFE-Compliance-Viewer.html)

A reviewer has recorded a decision for every NCUA control. The team still has 59 open items. This walkthrough shows how to find those items, trace a decision to its workpaper and separate manual reviews from automated inventory checks.

[Download the interactive tour](https://github.com/BreachSAFE/VISO-OSS/releases/download/v0.9.4-oss/BreachSAFE-VISO-tour.html) and open it in a browser. Select any framework to pause on its example. Choose **Play** to restart.

1. [NCUA · Assign a follow-up](#1-ncua)
2. [SCF · Check what each ZIP contains](#2-scf)
3. [NIST · Review an inventory finding](#3-nist)
4. [Reconcile the dashboard](#4-dashboard)

Open the HTML in your browser and keep this tab open. Download [example.cdx.json](example.cdx.json) for the NIST exercise. Use **Raw** or **Download raw file** on GitHub to save the JSON. You can follow the NCUA and SCF exercises with individual controls. The screenshots use larger fictional training records created locally. The release excludes those completed assessments and workpapers.

## 1. NCUA

Choose **New → NCUA · 12 CFR Part 748** and keep all 61 controls. Enter a fictional subject and an assessment name. Leave **Add evidence** empty and choose **Start assessment**.

In **Controls**, search for `NCUA-748.1.C`. Open the control and inspect **Assessment steps** and **Evidence requests**. For this rehearsal, assume a documented test found that the escalation procedure omitted provider notices. Choose **Not satisfied**, record the reviewer and explain the test result in **Rationale**. Set **Remediation owner** to `Incident Response Lead`, choose a due date and select **Save & Exit**.

![The fictional credit union’s incident reporting control shows a Not satisfied decision, a reviewer and two manual assessment steps](../images/ncua-control.png)

Open **Remediation** and filter the reason to **Not satisfied**. Verify the owner and deadline. The screenshot shows the exercise on 2 February 2027. Its 13 January deadline has passed. Your **Overdue** count depends on the date you chose.

![The reason filter shows one overdue incident reporting action out of 59 open items](../images/ncua-remediation.png)

Open **Results**. If you saved one decision, expect one reviewed control and 60 unreviewed. The full rehearsal below has decisions for all 61. Two are **Satisfied**, 58 are marked **Needs evidence** and one is **Not satisfied**. The last two groups account for all 59 open items. Every item has an owner.

![NCUA results show 61 reviewed controls, 59 requiring follow-up and zero unassigned](../images/ncua-results.png)

Choose **Export → Save assessment (.zip)**. This manual review has no inventory, so there are no automated field findings to export.

## 2. SCF

Choose **New → SCF 2026.4**. Keep all **1,606** active controls or choose **Custom selection** and select only `GOV-01`. Use **Review selection** to confirm the scope. Name the subject and assessment. To practice with a single workpaper, add a short text file describing a fictional policy review. Start the assessment, open `GOV-01`, select the file and record a decision, reviewer and rationale. Choose **Save & Exit**.

Open **Evidence** and search for `GOV-01`. Verify the filename and linked control. A file added at setup stays unlinked until you associate it with a control. In the full training exercise the register contains **1,607** items, comprising 1,606 workpapers and one cryptographic bill of materials (CBOM). The 20 MiB attachment allowance applies across the tab. The inventory has a separate 20 MiB JSON limit.

![SCF evidence register showing one inventory and a workpaper for each control, with all 1,607 items linked](../images/scf-evidence.png)

Open **Results** and compare the decision totals with **Inventory evidence**. The full exercise used **1,606 simulated Satisfied decisions**, **6,539 assessment steps** and **1,606 fictional workpapers**. Its CBOM supported six automated field checks. The simulation demonstrates how VISO handles a full review. It makes no assertion about an organization’s compliance.

![The simulated SCF review shows 1,606 manual decisions and six passing inventory checks on separate rows](../images/scf-results.png)

Open **Export** and choose the artifact that answers your question.

| Question | Download | Contents in the full exercise |
| --- | --- | --- |
| How can another reviewer continue the work? | **Save assessment (.zip)** | 1,608 entries covering the review JSON, the original inventory and 1,606 workpapers |
| Which fields did VISO check? | **OSCAL Assessment Results (.zip)** | Five linked documents with six observations and six findings in Assessment Results |
| Which decisions did the reviewers record? | **Review draft JSON** | Decisions, rationale and attachment metadata without file contents |

![The export panel separates the resumable assessment from the six field checks in the OSCAL download](../images/scf-export.png)

The OSCAL option requires applicable inventory checks. If you used only a text file, you will see the assessment and draft options. In the full exercise all five documents passed separate validation. The OSCAL files were byte-for-byte identical before and after the simulated decisions. See [Verify the linked documents](../how-to/verify-exports.md#validate-the-linked-documents) to repeat that check on your own export.

## 3. NIST

Choose **New → NIST CSF 2.0**. Keep all **106** outcomes. Add [example.cdx.json](example.cdx.json), confirm the subject **Example service** and enter `NIST CSF · Practice review` as the assessment name. Before starting, look for **2 with linked inventory evidence** and **104 requiring other evidence**.

![NIST CSF setup with the example CBOM and 106 outcomes in scope](../images/nist-new.png)

Choose **Start assessment**. Two checks passed. Both `ID.AM-02` and `PR.DS-02` show **Fields present** and **Review pending**. The inventory records one asset and one TLS record. It cannot tell you whether the service protects every relevant data flow.

![Two outcomes have passing field checks while the manual review count remains zero](../images/nist-controls.png)

Open `PR.DS-02`. Choose **Needs evidence**, enter your reviewer name and assign **Service owner**. Enter “Request the approved transfer policy and evidence that the service enforces it.” Choose **Save & Exit**, then open **Results**.

![Results show one request for evidence, 105 unreviewed outcomes and two passing checks](../images/nist-results.png)

You should see **1 of 106 manually reviewed**, **105 unreviewed** and **1** assigned follow-up. To see how a missing inventory field changes the result, [compare two inventories](compare-inventories.md).

## 4. Dashboard

Open **Dashboard**. Select an assessment name to inspect its results or the count in **Remediation** to review its open items. In the full training session the NCUA review contributes 59 open items, SCF contributes zero and NIST contributes one. Of the 60 assigned items, one is overdue.

![Dashboard reconciles the three training assessments and their 60 open follow-ups](../images/multi-dashboard.png)

Save each assessment before closing or reloading the tab. To resume one, choose **New → Open saved assessment**, select the original VISO ZIP and confirm **Resume assessment**. Keep the archive private because it includes supporting files, including unlinked setup files.

[Verify your downloads](../how-to/verify-exports.md) · [Review limits](../reference/limitations.md)
