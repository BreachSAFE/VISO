// Derive a reference index only. An OSCAL catalog cannot supply a finding.
function indexCatalog(doc) {
  const c = doc.catalog,
    meta = c?.metadata;
  if (
    !c ||
    typeof c.uuid !== "string" ||
    !["title", "version", "oscal-version"].every(
      (key) => typeof meta?.[key] === "string"
    )
  )
    throw Error(
      "Select a catalog or an already resolved profile in OSCAL JSON."
    );
  const refs = new Map(),
    controls = [],
    seen = new Set();
  for (const resource of c["back-matter"]?.resources || []) {
    const id = resource.props?.find(
      (p) => p.name === "focal-document-identifier"
    )?.value;
    if (id && typeof id === "string")
      refs.set(id, { id, title: String(resource.title || id), rows: [] });
  }
  function walk(node) {
    for (const rule of node.controls || []) {
      if (
        !rule.id ||
        typeof rule.id !== "string" ||
        typeof rule.title !== "string" ||
        seen.has(rule.id)
      )
        throw Error("Missing or duplicate control in catalog.");
      seen.add(rule.id);
      const retired = rule.props?.some(
        (p) => p.name === "status" && p.value === "withdrawn"
      );
      const statement = rule.parts?.find((p) => p.name === "statement")?.prose;
      const text =
        rule.title === rule.id && typeof statement === "string"
          ? statement
          : rule.title;
      controls.push(
        retired || rule.class === "category"
          ? [rule.id, text, retired ? "withdrawn" : "category"]
          : [rule.id, text]
      );
      for (const p of rule.props || []) {
        if (
          p.name === "mapping" &&
          refs.has(p.class) &&
          typeof p.value === "string"
        )
          refs.get(p.class).rows.push([rule.id, p.value]);
      }
      walk(rule);
    }
    for (const group of node.groups || []) walk(group);
  }
  walk(c);
  if (!controls.length) throw Error("No indexed controls in this document.");
  return {
    uuid: c.uuid,
    title: meta.title,
    version: meta.version,
    oscal: meta["oscal-version"],
    controls,
    refs: [...refs.values()],
  };
}
if (typeof module !== "undefined") module.exports = { indexCatalog };
