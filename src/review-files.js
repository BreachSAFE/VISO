// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0

const attachmentBudgetMiB = 20;
function attachmentBytes(except) {
  let total = 0;
  for (const store of [reviews, inactiveWorkspace.reviews])
    for (const [id, review] of store)
      if (store !== reviews || id !== except)
        for (const file of review.attachments || []) total += file.size;
  return total;
}
// Keep edits local to this drawer until the reviewer submits the form.
function reviewFiles(key, previous) {
  const files = [...(previous?.attachments || [])];
  const add = $("addevidence"), input = $("evidencefiles"), list = $("evidencelist");
  const submits = $("reviewform").querySelectorAll('[type="submit"]'), error = $("reviewerror");
  function busy(value) {
    add.disabled = value;
    for (const button of submits) button.disabled = value;
  }
  const total = (items) => items.reduce((sum, f) => sum + f.size, 0);
  const otherBytes = attachmentBytes(key);

  function draw() {
    list.innerHTML = files.map(({ name, size }, i) =>
      `<li><span>${esc(name)} <small>${num(size)} bytes</small></span>
       <button type="button" class="link" data-remove="${i}" aria-label="Remove ${esc(name)}">Remove</button></li>`
    ).join("");
  }
  draw();
  list.onclick = (event) => {
    const button = event.target.closest("[data-remove]");
    if (!button) return;
    files.splice(Number(button.dataset.remove), 1);
    error.textContent = "";
    draw();
    add.focus();
  };
  bindFileDrop(add, input, async selected => {
    error.textContent = "";
    if (otherBytes + total(files) + total(selected) > attachmentBudgetMiB * 1024 * 1024) {
      error.textContent = `Evidence exceeds ${attachmentBudgetMiB} MiB in this tab. Choose smaller files or remove an attachment.`;
      return;
    }
    busy(true);
    try {
      const staged = [];
      for (const file of selected) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const sha256 = await fileDigest(bytes);
        if (!list.isConnected || !dialog.open) return;
        staged.push({ name: file.name, size: bytes.length, sha256, bytes });
      }
      files.push(...staged);
      draw();
    } catch {
      error.textContent = "Could not read the selected evidence. Try again from a local file, localhost or HTTPS.";
    } finally {
      busy(false);
    }
  });
  return files;
}

// Only selected review rows reach this function. Keep raw bytes out of the JSON.
function reviewDownloads(catalog, rows, assessment, inventoryBytes) {
  const files = {};
  let count = 0;
  const records = rows.map(({ attachments, ...row }) => {
    if (attachments?.length) {
      row.attachments = attachments.map(({ name, size, sha256, bytes }) => {
        const safe = name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-120);
        const path = `evidence/${++count}-${safe}`;
        files[path] = bytes;
        return { name, path, size, sha256 };
      });
    }
    return row;
  });
  const { uuid, version, title } = catalog;
  const draft = JSON.stringify({ catalog: uuid, version, title, scope: catalog.scope,
    catalogSha256: catalog.sha256, assessment, rows: records }, null, 2);
  return {
    count,
    json: () => save("BreachSAFE-review.json", draft),
    zip: (name = assessment ? "BreachSAFE-assessment.zip" : "BreachSAFE-review-evidence.zip") => save(name, fflate.zipSync({
      ...(inventoryBytes ? { "inventory.cdx.json": inventoryBytes } : {}),
      "BreachSAFE-review.json": fflate.strToU8(draft), ...files,
    }, { level: 0 }), "application/zip"),
  };
}
