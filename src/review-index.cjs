// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// Build once. Neither the original catalogs nor the field-check policy are edited.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { gzipSync } = require("node:zlib");
const { execFileSync } = require("node:child_process");
const { indexCatalog } = require("./catalog.js");
const pack = value => gzipSync(JSON.stringify(value)).toString("base64");
const property = (x, name) => x.props?.find(p => p.name === name)?.value;

module.exports = function reviewIndex(scfDoc, plan, scf, hash, catalogs, sources) {
  const workbook = fs.readFileSync(path.join(process.env.SCF_OSCAL, "../scf-2026.4.xlsx"));
  assert.equal(hash(workbook), "5a353a4cfc2d97993b6828a1fcb25bd40cdcb282357b5b30c75b2b7ef9f9469c");
  const requests = JSON.parse(execFileSync(process.env.PYTHON || "python3",
    [path.join(__dirname, "../scripts/scf-requests.py")], {input: workbook}));
  const resources = new Map(plan["back-matter"].resources.map(r => ["#" + r.uuid, property(r, "erl-id")]));
  const expected = new Set(Object.entries(requests).flatMap(([key, [, , ids]]) =>
    ids.map(id => id.toLowerCase() + "/" + key)));
  const activities = new Map();
  for (const a of plan["local-definitions"].activities.filter(a => a.title.startsWith("Assess "))) {
    const id = a["related-controls"]["control-selections"][0]["include-controls"][0]["control-id"];
    assert(!activities.has(id), id);
    activities.set(id, a);
  }
  const groups = {}, reviewSources = {};
  function project(item, doc, visit) {
    const active = new Set(item.controls.filter(r => !r[2]).map(r => r[0]));
    const indexed = indexCatalog(doc, { text: !item.historical, visit });
    const members = indexed.groups.flatMap(g => g[2]);
    assert.equal(members.length, new Set(members).size, item.short);
    assert.deepEqual(new Set(members), active, item.short);
    groups[item.sha256] = indexed.groups;
    if (!indexed.context) return;
    const { records } = indexed.context;
    for (const id of Object.keys(records)) if (!active.has(id)) delete records[id];
    assert.equal(Object.keys(records).length, active.size, item.short);
    return indexed.context;
  }
  const source = project(scf, scfDoc);
  const controls = scfDoc.catalog.groups.flatMap(g => g.controls);
  for (const r of controls) {
    const a = activities.get(r.id);
    const record = source.records[r.id];
    const { statement, guidance } = record;
    assert.equal(guidance.length, 1);
    assert(guidance[0][2].trim().endsWith("?"));
    assert.equal(statement[0][2], a.description);
    const steps = a.steps.map(s => [s.title, "", s.description]);
    const evidence = (a.links || []).map(link => {
      const key = resources.get(link.href);
      assert(expected.delete(r.id + "/" + key), link.href);
      return [key, requests[key][0], requests[key][1]];
    });
    // SCF's CMM objectives describe maturity. The assessment plan supplies the steps.
    Object.assign(record, { question: guidance[0][2], guidance: [], steps, evidence,
      cadence: property(r, "conformity-cadence"), maturity: record.objectives });
    delete record.objectives;
  }
  assert.equal(expected.size, 0);
  assert.deepEqual(controls.map(r => [r.id, r.title]), scf.controls);
  assert.equal(activities.size, scf.controls.length);
  const rules = require("../policies/scf.json");
  for (const [id, checks] of Object.entries(rules)) {
    assert(source.records[id]);
    for (const step of Object.values(checks).flat()) assert(source.records[id].steps.some(s => s[0] === step), step);
  }
  // Crosswalks are navigation only. Ambiguous labels never establish a link.
  const { crosswalks } = require("../policies/references.json");
  for (const item of catalogs.filter(c => c.sha256 !== scf.sha256)) {
    const bytes = sources.get(item.sha256);
    if (!bytes) throw Error("Missing verified source for " + item.short);
    const labels = new Map();
    const ref = scf.refs.find(r => r.id === crosswalks[item.source]);
    const context = project(item, JSON.parse(bytes), ref && (r => {
      for (const key of [r.id, ...(r.props || []).filter(p => p.name === "label").map(p => p.value)])
        labels.set(key, labels.has(key) && labels.get(key) !== r.id ? null : r.id);
    }));
    if (!context) continue;
    for (const [from, to] of ref?.rows || []) {
      const target = labels.get(to);
      if (!target || !context.records[target]) continue;
      (source.records[from].related ||= []).push([item.short, to]);
      (context.records[target].related ||= []).push([scf.short, from.toUpperCase()]);
    }
    reviewSources[item.sha256] = pack(context);
  }
  reviewSources[scf.sha256] = pack(source);
  return { groups, reviewSources };
};
