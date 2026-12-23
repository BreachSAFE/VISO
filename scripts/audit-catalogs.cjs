// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Report the shipped HTML, including compressed review sources and direct offline catalogs.
const { readFileSync, writeFileSync } = require("node:fs");
const { gunzipSync } = require("node:zlib");
const { join } = require("node:path");
const root = join(__dirname, "..");
const html = readFileSync(join(root, "dist/index.html"), "utf8");
const payload = JSON.parse(html.match(/<script type="application\/json" id="payload">([\s\S]*?)<\/script>/)[1]);

function save(name, data) {
  const encode = v => '"' + String(v).replaceAll('"', '""') + '"';
  const csv = data.map(row => row.map(encode).join(",")).join("\n");
  writeFileSync(join(root, "docs/reference/coverage", name + ".csv"), csv + "\n");
}

function indexRow(c) {
  const base = [c.collection || "NIST", c.short || c.title, c.version, c.oscal];
  if (c.historical) return [...base, "Historical", c.controls.length, 0, "", "", "", "", "", c.sha256];
  const packed = payload.reviewSources[c.sha256];
  const { records } = c.context || JSON.parse(gunzipSync(Buffer.from(packed, "base64")));
  const active = c.controls.filter(row => !row[2]).map(([id]) => records[id]);
  const fields = ["statement", "question", "suggestion", "evidence", "steps"];
  const counts = fields.map(k => active.filter(record => record?.[k]?.length).length);
  return [...base, "Selectable", c.controls.length, active.length, ...counts, c.sha256];
}

const scf = payload.library.find(c => c.collection === "Secure Controls Framework");
save("catalogs", [["collection", "catalog", "version", "oscal", "status", "indexed", "selectable_items",
  "with_statement", "with_question", "with_suggestion", "with_evidence_request", "with_steps", "sha256"],
  ...payload.library.map(indexRow)]);
save("references", [["scf_reference", "title", "mapping_rows", "distinct_scf_ids", "distinct_source_labels"],
  ...scf.refs.map(ref => [ref.id, ref.title, ref.rows.length, new Set(ref.rows.map(r => r[0])).size,
    new Set(ref.rows.map(r => r[1])).size])]);
