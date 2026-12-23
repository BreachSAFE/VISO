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
    groups = [],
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
    for (const group of node.groups || []) {
      const first = controls.length;
      walk(group);
      // Top-level groups include nested controls and enhancements in source order.
      if (node !== c) continue;
      const ids = controls.slice(first).filter(row => !row[2]).map(row => row[0]);
      const title = String(group.title || group.id || "").trim();
      if (ids.length && title) groups.push([String(group.id || title), title, ids]);
    }
  }
  walk(c);
  if (!controls.length) throw Error("No indexed controls in this document.");
  return {
    uuid: c.uuid,
    title: meta.title,
    version: meta.version,
    oscal: meta["oscal-version"],
    controls,
    groups,
    refs: [...refs.values()],
  };
}
if (typeof module !== "undefined") module.exports = { indexCatalog };
