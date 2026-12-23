// Evidence predicates authored for the local SCF plan, never control decisions.
// Absence is a limitation of this document, not a finding about the organization.
function scfInventoryChecks(doc, assets) {
  const list = (a) => (Array.isArray(a) ? a : []);
  const dated = (v) =>
    hasText(v) && /^\d{4}-\d\d-\d\dT/.test(v) && Number.isFinite(Date.parse(v));
  const meta = doc.metadata,
    subject = meta?.component;
  const refs = new Set(),
    duplicates = new Set();
  for (const a of assets) {
    const ref = a["bom-ref"];
    if (!hasText(ref)) continue;
    if (refs.has(ref)) duplicates.add(ref);
    refs.add(ref);
  }
  const identified = (ref) => refs.has(ref) && !duplicates.has(ref);
  const tools = new Set(
    list(meta?.tools?.components)
      .map((c) => c?.name)
      .filter(hasText)
  );
  const observed = new Set();
  let annotations = 0;
  for (const note of list(doc.annotations)) {
    const name = note?.annotator?.component?.name;
    if (
      !tools.has(name) ||
      !dated(note?.timestamp) ||
      !list(note.subjects).some(identified)
    )
      continue;
    observed.add(name);
    annotations++;
  }
  const algorithms = assets.filter(
    (a) => a.cryptoProperties?.assetType === "algorithm"
  );
  const protocols = assets.filter(
    (a) => a.cryptoProperties?.assetType === "protocol"
  );
  const certificates = assets.filter(
    (a) => a.cryptoProperties?.assetType === "certificate"
  );
  const sizedKeys = assets.filter((a) => {
    const material = a.cryptoProperties?.relatedCryptoMaterialProperties;
    return (
      a.cryptoProperties?.assetType === "related-crypto-material" &&
      ["public-key", "private-key", "secret-key"].includes(material?.type) &&
      Number.isInteger(material.size) &&
      material.size > 0
    );
  }).length;
  const provided = new Set();
  for (const edge of list(doc.dependencies)) {
    if (!hasText(subject?.["bom-ref"]) || edge?.ref !== subject["bom-ref"])
      continue;
    for (const ref of list(edge.provides))
      if (identified(ref)) provided.add(ref);
  }
  const linked = assets.filter((a) => provided.has(a["bom-ref"])).length;
  const named = algorithms.filter((a) => hasText(a.name)).length;
  const typed = protocols.filter((a) =>
    hasText(a.cryptoProperties.protocolProperties?.type)
  ).length;
  const timestamped = dated(meta?.timestamp) && hasText(subject?.name);
  const checks = [
    {
      id: "discovery-record",
      title: "Tool attribution",
      objective:
        "A dated CBOM names its subject and lists a tool that also authored a dated annotation linked to an unambiguous cryptographic asset reference.",
      pass: timestamped && annotations > 0,
      summary: quantity(annotations, "linked annotation"),
      detail: `${quantity(annotations, "linked annotation")} from ${
        [...observed].join(", ") || "no matching tool"
      }. ${
        timestamped
          ? "Subject and timestamp recorded."
          : "Subject or timestamp missing."
      }`,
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
      pass:
        hasText(subject?.name) &&
        linked === assets.length &&
        algorithms.length > 0 &&
        named === algorithms.length &&
        protocols.length > 0 &&
        typed === protocols.length,
      summary: `${linked} of ${assets.length} assets linked`,
      detail: `${linked} of ${assets.length} assets linked. ${quantity(
        named,
        "named algorithm"
      )}, ${quantity(typed, "typed protocol")}, ${quantity(
        sizedKeys,
        "explicit key size"
      )}.`,
      paths: [
        "metadata.component.bom-ref → dependencies[].ref",
        "dependencies[].provides[] → components[].bom-ref",
        "components[].name",
        "cryptoProperties.assetType",
        "cryptoProperties.protocolProperties.type",
        "cryptoProperties.relatedCryptoMaterialProperties.size",
      ],
    },
  ];
  if (certificates.length) {
    const ranges = certificates.filter((a) => {
      const p = a.cryptoProperties.certificateProperties;
      return (
        dated(p?.notValidBefore) &&
        dated(p?.notValidAfter) &&
        Date.parse(p.notValidBefore) < Date.parse(p.notValidAfter)
      );
    }).length;
    checks.push({
      id: "certificate-dates",
      title: "Certificate inventory dates",
      objective:
        "Each recorded certificate has a start date and a later end date.",
      pass: ranges === certificates.length,
      summary: `${ranges} of ${quantity(
        certificates.length,
        "certificate"
      )} dated`,
      detail: `${ranges} of ${certificates.length} certificate records have an ordered validity interval.`,
      paths: [
        "cryptoProperties.certificateProperties.notValidBefore",
        "cryptoProperties.certificateProperties.notValidAfter",
      ],
    });
  }
  if (protocols.length) {
    const complete = protocols.filter(
      (a) =>
        identified(a["bom-ref"]) &&
        hasText(a.cryptoProperties.protocolProperties?.type) &&
        hasText(a.cryptoProperties.protocolProperties?.version)
    ).length;
    checks.push({
      id: "cbom-protocols",
      title: "CBOM protocol records",
      objective:
        "A dated CBOM names its subject and identifies each recorded protocol by a unique asset reference, type and version.",
      pass: timestamped && complete === protocols.length,
      summary: `${complete} of ${quantity(protocols.length, "protocol")}`,
      detail: `${complete} of ${
        protocols.length
      } protocols have all three fields. ${
        timestamped
          ? "Subject and timestamp recorded."
          : "Subject or timestamp missing."
      }`,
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
