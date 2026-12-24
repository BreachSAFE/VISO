// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0

// Accept only the stored (level 0) ZIP written by reviewDownloads. No disk extraction.
async function readReviewZip(file) {
  const invalid = () => { throw Error("Invalid assessment ZIP. Select an unmodified Save assessment export."); };
  const limit = (2 * inputLimitMiB + attachmentBudgetMiB) * 1024 * 1024;
  if (!crypto.randomUUID || !crypto.subtle) throw Error("Open the viewer locally or over HTTPS to resume.");
  if (file.size > limit) throw Error("Assessment ZIP exceeds the local import limit.");
  const paths = new Set();
  let remaining = limit, files;
  const buffer = new Uint8Array(await file.arrayBuffer());
  try {
    // The setup drop zone also accepts ordinary ZIPs. Inspect names without extracting them.
    let saved = false;
    visitZip(buffer, name => { if (name === "BreachSAFE-review.json") saved = true; });
    if (!saved) return;
    files = fflate.unzipSync(buffer, {
      filter({ name, size, originalSize, compression }) {
        remaining -= size;
        if (compression || size !== originalSize || remaining < 0 || paths.has(name) ||
            !/^(BreachSAFE-review\.json|inventory\.cdx\.json|evidence\/\d+-[\w.-]{1,120})$/.test(name)) invalid();
        paths.add(name);
        return true;
      },
    });
  } catch { invalid(); }
  function take(path) {
    if (!paths.delete(path)) invalid();
    return files[path];
  }
  let draft;
  try { draft = JSON.parse(fflate.strFromU8(take("BreachSAFE-review.json"))); }
  catch { invalid(); }
  const a = draft?.assessment;
  const text = (value, max) => hasText(value) && value.length <= max;
  if (!a || !text(a.subject, 240) || !text(a.id, 80) || (a.name !== undefined && !text(a.name, 120)) ||
      !Array.isArray(draft.rows) || !draft.rows.length || (draft.scope !== undefined && !text(draft.scope, 4096))) invalid();
  let profileSource;
  if (draft.profileSource !== undefined) {
    const { href, sha256 } = draft.profileSource || {};
    if (draft.scope !== profileScope || !text(href, profileHrefLimit) ||
        typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256)) invalid();
    profileSource = { href, sha256 };
  }
  const base = availableCatalogs().find(c => c.uuid === draft.catalog && c.version === draft.version &&
    c.sha256 && c.sha256 === draft.catalogSha256);
  if (!base) throw Error("Load the original framework and version in Catalogs before resuming.");
  const titles = new Map(activeRows(base));
  const selected = new Set();
  let inventory, bytes = 0;
  if (a.sha256) {
    const raw = take("inventory.cdx.json");
    if (raw.length > inputLimitMiB * 1024 * 1024 || !text(a.inventoryName, 512)) invalid();
    inventory = await readInventory({ name: a.inventoryName }, raw, undefined, a.sha256);
    inventory.name = a.inventoryName;
  }
  const shared = new Map();
  async function restoreFiles(entries = []) {
    if (!Array.isArray(entries)) invalid();
    const seen = new Set(), restored = [];
    for (const entry of entries) {
      const { name, size, sha256, path } = entry || {};
      if (!text(name, 1024) || typeof path !== "string" || !path.startsWith("evidence/") || seen.has(path)) invalid();
      seen.add(path);
      let file = shared.get(path);
      if (file) {
        if (file.name !== name || file.size !== size || file.sha256 !== sha256) invalid();
      } else {
        const data = take(path);
        bytes += data.length;
        if (bytes > attachmentBudgetMiB * 1024 * 1024 || data.length !== size || await fileDigest(data) !== sha256)
          throw Error("Attachment size or digest does not match the saved review.");
        file = { name, size, sha256, bytes: data };
        shared.set(path, file);
      }
      restored.push(file);
    }
    return restored;
  }
  const attachments = await restoreFiles(a.attachments);
  // Re-evaluate the inventory locally. Only explicit, validated human input is restored.
  const records = [];
  for (const row of draft.rows) {
    const { control, decision, reviewer, rationale, remediationOwner, dueDate, time } = row;
    if (selected.has(control) || !titles.has(control) || titles.get(control) !== row.title ||
        row.source !== (a.sha256 || a.id) || row.subject !== a.subject) invalid();
    selected.add(control);
    if (dueDate !== undefined && (!decision || typeof dueDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || !Number.isFinite(Date.parse(dueDate)) ||
        new Date(dueDate).toISOString().slice(0, 10) !== dueDate)) invalid();
    if (decision === undefined) {
      if (row.attachments || row.steps?.some(step => step.decision)) invalid();
      continue;
    }
    if (!decisions.includes(decision) || !text(reviewer, 180) || !text(rationale, 5000) ||
        (remediationOwner !== undefined && !text(remediationOwner, 180)) ||
        !text(time, 50) || !Number.isFinite(Date.parse(time))) invalid();
    const expected = reviewContext(base, control)?.steps || [];
    const stepDecisions = new Map();
    if ((row.steps?.length || 0) !== expected.length) invalid();
    expected.forEach(({ id, reviewId }, index) => {
      const step = row.steps[index];
      if (step.id !== id) invalid();
      if (step.decision === undefined) return;
      if (!decisions.includes(step.decision) || (decision === satisfiedLabel && needsFollowUp(step.decision))) invalid();
      stepDecisions.set(reviewId, step.decision);
    });
    const attachments = await restoreFiles(row.attachments);
    records.push({ control, title: row.title, subject: a.subject, decision, reviewer, rationale,
      remediationOwner, dueDate, time, stepDecisions, attachments });
  }
  if (paths.size || (!draft.scope && selected.size !== titles.size)) invalid();
  const catalog = draft.scope ? { ...base, scope: draft.scope, profileSource,
    controls: activeRows(base).filter(([id]) => selected.has(id)) } : base;
  return { catalog, subject: a.subject, name: a.name, inventory, records, attachments, bytes };
}
