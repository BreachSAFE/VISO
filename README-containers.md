<!-- SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
     SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0 -->

# BreachSAFE VISO

**Built to turn weeks or months of audit prep into days.**

BreachSAFE VISO brings regulatory requirements, security controls, evidence, and remediation into one OSCAL-aligned workspace. When an auditor asks, “How do you know this control works?” open the control to see the evidence, who reviewed it, and why they reached their decision.

1. **Scope an audit in minutes.** Choose from 46 catalogs and baselines, including NIST, SCF, NCUA, and FFIEC. Select the controls that apply to your organization.
2. **Automate evidence checks.** Import a CycloneDX software or cryptography inventory. VISO checks for missing fields and links the results to mapped controls. Add policies, screenshots, and workpapers alongside them.
3. **Follow up on gaps.** Assign an owner and a due date. See which controls still need evidence and which fixes are overdue.

Run the entire review offline in your browser. Your evidence stays on your device unless you share it.

[GitHub](https://github.com/BreachSAFE/VISO) · [Release files and checksums](https://github.com/BreachSAFE/VISO/releases/tag/v0.9.5) · [Architecture](https://github.com/BreachSAFE/VISO/blob/v0.9.5/ARCHITECTURE.md)

## Table of contents

1. [Run VISO](#run-viso)
2. [Try a review without uploading a file](#try-a-review-without-uploading-a-file)
3. [What comes in and what goes out](#what-comes-in-and-what-goes-out)
4. [Save before closing or reloading the tab](#save-before-closing-or-reloading-the-tab)
5. [Release and terms](#release-and-terms)

**Tags** `latest` and `0.9.5` · **Platforms** Linux AMD64 and ARM64 · **Port** `8080`

## Run VISO

```sh
docker run --rm --pull=always --read-only --cap-drop=ALL --security-opt=no-new-privileges \
  -p 127.0.0.1:5180:8080 breachsafe/viso:latest
```

Open [VISO on this computer](http://127.0.0.1:5180/). Each new run checks for the latest published image. Keep the terminal open while you work. Press Ctrl+C to stop the container after exporting your work.

The image serves one HTML file as user `65532`. It needs no database, mounted directory or account. VISO reads the files you select locally. The standard image opens with SCF 2026.4 selected and no evidence loaded.

## Try a review without uploading a file

A fictional credit union reviewed all 61 items in its Part 748 assessment. Two were satisfied, 58 needed more evidence and one failed. **59 items still needed action.** Reproduce one of them in a fresh tab.

1. In **New assessment**, choose **NCUA · 12 CFR Part 748**. Keep all 61 controls, name the subject and assessment, and choose **Start assessment**.
2. In **Controls**, search for `NCUA-748.1.C`. For this exercise, assume a test found a gap in the incident reporting procedure.
3. Choose **Not satisfied**. Record the reviewer and rationale, assign a remediation owner and due date, then choose **Save & Exit**.
4. Open **Remediation** to find the item. **Results** now shows one reviewed control and 60 awaiting review.

The 59 open items belong to the full training exercise. A new assessment starts empty.

## What comes in and what goes out

![Review decisions and inventory checks use separate exports](https://raw.githubusercontent.com/BreachSAFE/VISO/v0.9.5/docs/images/viso-review.svg)

- **Financial OSCAL sources** in version 0.9.5. Under **Catalogs**, choose **NCUA + FFIEC (.zip)** to save 17 JSON documents and two linked review sheets. Keep the folder structure intact.
- **46 active catalogs and baselines** plus five historical references. Browse SCF, NIST, NCUA and FFIEC material in **Catalogs**.
- **Supporting files** include PDFs, screenshots and workpapers. Link each file to the controls it supports. Attachments share a 20 MiB budget per tab.
- **CycloneDX 1.7 SBOM or CBOM JSON** can supply inventory evidence for mapped controls. A recorded cipher suite shows what the inventory lists. To decide whether a service enforces it, request the deployed configuration.
- **OSCAL Assessment Results** can be opened for inspection or comparison. VISO does not scan a live system or certify compliance.

## Save before closing or reloading the tab

| Goal | Use |
| --- | --- |
| Resume a review with decisions and files | **Export → Save assessment (.zip)** |
| Continue in a fresh tab | **New → Open saved assessment → Resume assessment** |
| Share automated inventory findings, when available | **Export → OSCAL Assessment Results (.zip)** |
| Inspect manual decisions and attachment metadata | **Export → Review draft JSON** |

The standard image creates ZIPs. It includes no prepared `.epack` files or pack tools. An uploaded `.epack` is an ordinary attachment.

Keep the saved assessment ZIP private. It includes the original inventory and setup files, including files that have not been linked to a control. The OSCAL ZIP contains five linked documents for inventory field checks. Use the saved assessment ZIP for manual decisions and attachments.

## Release and terms

For a reproducible review, `breachsafe/viso:0.9.5` has image index digest `sha256:fd651debe67c9410e7d75b721462b160843dba5df5c0bc351948c688d88521dc`.

Check the license bundled with your tag. Builds carrying [PolyForm Internal Use 1.0.0](https://polyformproject.org/licenses/internal-use/1.0.0) allow use and modification for internal business operations. Redistribution requires separate permission. Upstream components and catalogs retain their own terms.

Open **About & licenses** or inspect `/usr/share/doc/compliance-viewer/` for the terms bundled with your image. The `0.9.4-oss` image carries PolyForm Noncommercial 1.0.0 for marked files.

[BreachSAFE](https://breachsafe.io) · [secure@breachsafe.io](mailto:secure@breachsafe.io)
