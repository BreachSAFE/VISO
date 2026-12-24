// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// Preserve source clauses separately from observations and decisions.
function controlText(rule) {
  const property = (part, name) => part.props?.find(x => x.name === name)?.value;
  const statement = [], guidance = [], steps = [], methods = [], implementation = [], objectives = [];
  const prompts = {};
  const sections = new Map([["statement", statement], ["guidance", guidance], ["assessment-objective", steps],
    ["implementation-guidance", implementation], ["objective", objectives]]);
  function walk(part, lines) {
    // These optional prompts describe review work. They never create a check or a decision.
    if (part.ns === "https://breachsafe.ai/ns/oscal" && typeof part.prose === "string" && part.prose.trim()) {
      if (part.name === "question" || part.name === "suggestion") prompts[part.name] = part.prose;
      if (part.name === "evidence-request")
        (prompts.evidence ||= []).push([property(part, "label") || "", part.title || "", part.prose]);
      if (part.name === "related-control" && part.title)
        (prompts.related ||= []).push([part.title, part.prose]);
    }
    if (part.name === "assessment-method") {
      lines = [];
      methods.push({ name: property(part, "method") || part.title || part.id || "Method", objects: lines });
    } else {
      lines = sections.get(part.name) || lines;
    }
    if (lines && typeof part.prose === "string" && part.prose.trim())
      lines.push([part.id || "", property(part, "label") || "", part.prose]);
    for (const child of part.parts || []) walk(child, lines);
  }
  for (const part of rule.parts || []) walk(part);
  const parameterIds = (rule.params || []).map(p => p.id);
  return { statement, guidance, steps, methods, parameterIds, ...prompts,
    ...(implementation.length ? { implementation } : {}),
    ...(objectives.length ? { objectives } : {}) };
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
  const records = Object.create(null), parameters = Object.create(null);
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
  const strings = a => Array.isArray(a) && a.every(s => typeof s === "string" && s.trim());
  function walk(node) {
    // Declarations can live on a catalog, group, parent control or sibling.
    // Resolve references only after every definition in this catalog is indexed.
    if (options.text) for (const {id, label, values, select} of node.params || []) {
      if (typeof id !== "string" || !id || Object.hasOwn(parameters, id))
        throw Error("Missing or duplicate parameter in catalog.");
      if ((values && !strings(values)) || (select && !strings(select.choice)) ||
          (label != null && typeof label !== "string"))
        throw Error("Invalid parameter definition for " + id);
      parameters[id] = { label, values, select };
    }
    for (const rule of node.controls || []) {
      if (
        !rule.id ||
        typeof rule.id !== "string" ||
        typeof rule.title !== "string" ||
        seen.has(rule.id)
      )
        throw Error("Missing or duplicate control in catalog.");
      seen.add(rule.id);
      if (options.text) records[rule.id] = controlText(rule);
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
    ...(options.text ? { context: { records, parameters } } : {}),
    refs: [...refs.values()],
  };
}
if (typeof module !== "undefined") module.exports = { indexCatalog };
