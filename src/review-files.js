// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0

const attachmentBudgetMiB = 20;
function evidenceBox(button, input) {
  return fileBox({ button, input, multiple: true, accept: "", label: "Add evidence",
    hint: `Choose or drop files · ${attachmentBudgetMiB} MiB total per tab` });
}

// Links share the original file object, including after a ZIP restore.
function attachmentBytes(except, extra = []) {
  const files = new Set(extra);
  for (const source of [...Object.values(bundle), pendingSetup])
    for (const file of source?.attachments || []) files.add(file);
  for (const [id, review] of reviews)
    if (id !== except)
      for (const file of review.attachments || []) files.add(file);
  return [...files].reduce((sum, f) => sum + f.size, 0);
}
async function readAttachments(selected, except, editing = []) {
  if (attachmentBytes(except, [...editing, ...selected]) > attachmentBudgetMiB * 1024 * 1024)
    throw Error(`Evidence exceeds ${attachmentBudgetMiB} MiB in this tab. Choose smaller files or remove an attachment.`);
  const staged = [];
  for (const file of selected) {
    if (!hasText(file.name) || file.name.length > 1024) throw Error("Choose a shorter file name.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    staged.push({ name: file.name, size: bytes.length, sha256: await fileDigest(bytes), bytes });
  }
  return staged;
}
function previewButton(index, file) {
  return `<button type="button" class="link" data-preview="${index}" aria-haspopup="dialog" aria-label="Preview ${esc(file.name)}">Preview</button>`;
}
const attachmentLabel = file => `<span>${esc(file.name)} <small>${num(file.size)} bytes</small></span>`;
function attachmentList(list, files, changed) {
  function draw() {
    list.innerHTML = files.map((file, i) =>
      `<li>${attachmentLabel(file)}${previewButton(i, file)}
       <button type="button" class="link" data-remove="${i}" aria-label="Remove ${esc(file.name)}">Remove</button></li>`
    ).join("");
  }
  list.onclick = (event) => {
    const preview = event.target.closest("[data-preview]");
    if (preview) return previewFile(files[preview.dataset.preview]);
    const button = event.target.closest("[data-remove]");
    if (!button) return;
    files.splice(Number(button.dataset.remove), 1);
    draw();
    changed();
  };
  draw();
  return draw;
}

// Keep edits local to this drawer until the reviewer submits the form.
function reviewFiles(key, previous, shared = [], suggestedFile) {
  const linked = new Set(previous?.attachments);
  if (suggestedFile) linked.add(suggestedFile);
  const files = [...linked].filter(file => !shared.includes(file));
  const add = $("addevidence"), input = $("evidencefiles"), list = $("evidencelist");
  const submits = $("reviewform").querySelectorAll('[type="submit"]'), error = $("reviewerror");
  if (shared.length) {
    add.insertAdjacentHTML("beforebegin", `<div class="shared-files" role="group" aria-label="Assessment files">
      <b>Link assessment files to this control</b>
      ${shared.map((file, i) => `<div><label><input type="checkbox" data-link-file="${i}" ${linked.has(file) ? "checked" : ""}>${attachmentLabel(file)}</label>${previewButton(i, file)}</div>`).join("")}
    </div>`);
    add.previousElementSibling.onclick = event => {
      const button = event.target.closest("[data-preview]");
      if (button) previewFile(shared[button.dataset.preview]);
    };
  }
  function busy(value) {
    add.disabled = value;
    for (const button of submits) button.disabled = value;
  }
  const draw = attachmentList(list, files, () => {
    error.textContent = "";
    add.focus();
  });
  bindFileDrop(add, input, async selected => {
    error.textContent = "";
    busy(true);
    try {
      const staged = await readAttachments(selected, key, files);
      if (!list.isConnected || !dialog.open) return;
      files.push(...staged);
      draw();
    } catch (e) {
      error.textContent = e.message;
    } finally {
      busy(false);
    }
  });
  return () => [...$("reviewform").querySelectorAll("[data-link-file]:checked")]
    .map(box => shared[box.dataset.linkFile]).concat(files);
}

// Save each setup file once, even when several controls reference its path.
function reviewDownloads(catalog, rows, assessment, inventoryBytes) {
  const files = {}, stored = new Map();
  function storeFile(file) {
    if (!stored.has(file)) {
      const { name, size, sha256, bytes } = file;
      const safe = name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-120);
      const path = `evidence/${stored.size + 1}-${safe}`;
      files[path] = bytes;
      stored.set(file, { name, path, size, sha256 });
    }
    return stored.get(file);
  }
  if (assessment?.attachments?.length)
    assessment = { ...assessment, attachments: assessment.attachments.map(storeFile) };
  const records = rows.map(({ attachments, ...row }) => {
    if (attachments?.length) row.attachments = attachments.map(storeFile);
    return row;
  });
  const { uuid, version, title } = catalog;
  const draft = JSON.stringify({ catalog: uuid, version, title, scope: catalog.scope, profileSource: catalog.profileSource,
    catalogSha256: catalog.sha256, assessment, rows: records }, null, 2);
  return {
    count: stored.size,
    json: () => save("BreachSAFE-review.json", draft),
    zip: (name = assessment ? "BreachSAFE-assessment.zip" : "BreachSAFE-review-evidence.zip") => save(name, fflate.zipSync({
      ...(inventoryBytes ? { "inventory.cdx.json": inventoryBytes } : {}),
      "BreachSAFE-review.json": fflate.strToU8(draft), ...files,
    }, { level: 0 }), "application/zip"),
  };
}
