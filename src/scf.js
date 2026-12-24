// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// Present the policy's counts. The review layer maps these checks to SCF steps.
function scfInventoryChecks(verdict) {
  const { authors } = verdict["discovery-record"];
  const { matched: linked, total, named, typed } = verdict["subject-inventory"];
  const checks = [
    {
      id: "discovery-record",
      title: "Tool attribution",
      objective:
        "A dated CBOM names its subject and lists a tool that also authored a dated annotation linked to an unambiguous cryptographic asset reference.",
      summary: quantity(authors.length, "linked annotation"),
      detail: `${quantity(authors.length, "linked annotation")} from ${[...new Set(authors)].join(", ") || "no matching tool"}. ${verdict["discovery-record"].pass ? "Subject and timestamp recorded." : "Check subject, timestamp and tool attribution."}`,
      paths: [
        "metadata.component.name",
        "metadata.timestamp",
        "metadata.tools.components[].name",
        "annotations[].annotator.component.name",
        "annotations[].timestamp",
        "annotations[].subjects[] → components[].bom-ref",
      ],
    },
    {
      id: "subject-inventory",
      title: "Asset association",
      objective:
        "A named subject links to every recorded cryptographic asset through provides. At least one algorithm and protocol are recorded, with algorithm names and protocol types.",
      summary: `${linked} of ${total} assets linked`,
      detail: `${linked} of ${total} assets linked. ${quantity(named, "named algorithm")}, ${quantity(typed, "typed protocol")}.`,
      paths: [
        "metadata.component.bom-ref → dependencies[].ref",
        "dependencies[].provides[] → components[].bom-ref",
        "components[].name",
        "cryptoProperties.assetType",
        "cryptoProperties.protocolProperties.type",
      ],
    },
  ];
  if (verdict["certificate-dates"]) {
    const { matched: ranges, total } = verdict["certificate-dates"];
    checks.push({
      id: "certificate-dates",
      title: "Certificate inventory dates",
      objective:
        "Each recorded certificate has a start date and a later end date.",
      summary: `${ranges} of ${quantity(
        total,
        "certificate"
      )} dated`,
      detail: `${ranges} of ${total} certificate records have an ordered validity interval.`,
      paths: [
        "cryptoProperties.certificateProperties.notValidBefore",
        "cryptoProperties.certificateProperties.notValidAfter",
      ],
    });
  }
  if (verdict["cbom-protocols"]) {
    const { matched: complete, total, missing } = verdict["cbom-protocols"];
    const metadata = missing.length ? "Missing " + missing.join(" and ") : "Subject and timestamp recorded";
    checks.push({
      id: "cbom-protocols",
      title: "CBOM protocol records",
      objective:
        "A dated CBOM names its subject and identifies each recorded protocol by a unique asset reference, type and version.",
      summary: missing.length ? metadata : `${complete} of ${total} protocol records complete`,
      detail: `${complete} of ${total} protocol records have all three fields. ${metadata}.`,
      paths: [
        "metadata.component.name",
        "metadata.timestamp",
        "components[].bom-ref",
        "cryptoProperties.protocolProperties.type",
        "cryptoProperties.protocolProperties.version",
      ],
    });
  }
  return checks;
}
