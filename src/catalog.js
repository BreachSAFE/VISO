// Keep nested clauses and source labels. Catalog text cannot supply a finding.
function controlText(rule) {
  function collect(name) {
    const lines = [];
    function walk(p) {
      if (typeof p.prose === "string" && p.prose.trim()) {
        const label = p.props?.find(x => x.name === "label")?.value;
        lines.push([p.id || "", label || "", p.prose]);
      }
      for (const child of p.parts || []) walk(child);
    }
    (rule.parts || []).filter(p => p.name === name).forEach(walk);
    return lines;
  }
  return { statement: collect("statement"), guidance: collect("guidance"),
    steps: collect("assessment-objective") };
}
function indexCatalog(doc, options = {}) {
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
  const context = Object.create(null);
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
      if (options.text) context[rule.id] = controlText(rule);
      if (options.visit) options.visit(rule);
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
    ...(options.text ? { context } : {}),
    refs: [...refs.values()],
  };
}
if (typeof module !== "undefined") module.exports = { indexCatalog, controlText };
