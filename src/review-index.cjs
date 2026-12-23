// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Build once. Neither the original catalogs nor the field-check policy are edited.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { gzipSync } = require("node:zlib");
const { execFileSync } = require("node:child_process");
const { controlText, indexCatalog } = require("./catalog.js");
const pack = value => gzipSync(JSON.stringify(value)).toString("base64");
const property = (x, name) => x.props?.find(p => p.name === name)?.value;

module.exports = function reviewIndex(catalog, plan, scf, hash, catalogs, sources) {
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
  const source = Object.create(null);
  for (const r of catalog.groups.flatMap(g => g.controls)) {
    const a = activities.get(r.id);
    const { statement, guidance } = controlText(r);
    assert.equal(guidance.length, 1);
    assert(guidance[0][2].trim().endsWith("?"));
    assert.equal(statement[0][2], a.description);
    const steps = a.steps.map(s => [s.title, "", s.description]);
    const evidence = (a.links || []).map(link => {
      const key = resources.get(link.href);
      assert(expected.delete(r.id + "/" + key), link.href);
      return [key, requests[key][0], requests[key][1]];
    });
    source[r.id] = { statement, question: guidance[0][2], steps, evidence };
  }
  assert.equal(expected.size, 0);
  assert.deepEqual(catalog.groups.flatMap(g => g.controls.map(r => [r.id, r.title])), scf.controls);
  assert.equal(activities.size, scf.controls.length);
  const rules = require("../policies/scf.json");
  for (const [id, checks] of Object.entries(rules)) {
    assert(source[id]);
    for (const step of Object.values(checks).flat()) assert(source[id].steps.some(s => s[0] === step), step);
  }
  const packs = {};
  // Crosswalk targets use exact source IDs or published labels. No rule inheritance.
  const mappings = require("../policies/references.json").crosswalks;
  for (const item of catalogs.filter(c => c.sha256 !== scf.sha256 && !c.historical)) {
    const active = new Set(item.controls.filter(r => !r[2]).map(r => r[0]));
    const records = Object.create(null), labels = new Map();
    const bytes = fs.readFileSync(sources.get(item.sha256));
    assert.equal(hash(bytes), item.sha256);
    indexCatalog(JSON.parse(bytes), { visit(r) {
      if (!active.has(r.id)) return;
      records[r.id] = controlText(r);
      for (const key of [r.id, ...(r.props || []).filter(p => p.name === "label").map(p => p.value)])
        labels.set(key, labels.has(key) && labels.get(key) !== r.id ? null : r.id);
    }});
    assert.equal(Object.keys(records).length, active.size);
    const ref = scf.refs.find(r => r.id === mappings[item.source]);
    for (const [from, to] of ref?.rows || []) {
      const target = labels.get(to);
      if (!target) continue;
      (source[from].related ||= []).push([item.short, to]);
      (records[target].related ||= []).push([scf.short, from.toUpperCase()]);
    }
    packs[item.sha256] = pack(records);
  }
  packs[scf.sha256] = pack(source);
  return packs;
};
