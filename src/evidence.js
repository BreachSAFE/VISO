/*
 * SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 */

// Inspect the directory only. Both preview and resume leave ordinary ZIPs intact.
function visitZip(bytes, visit) {
  fflate.unzipSync(bytes, { filter({ name, originalSize }) {
    visit(name, originalSize);
    return false;
  } });
}

function fileSize(n) {
  return n < 1024 ? num(n) + " B" : n < 1048576
    ? num(Math.ceil(n / 1024)) + " KiB" : (n / 1048576).toFixed(1) + " MiB";
}

// A temporary dialog preserves the control form, including its unsaved fields.
function previewFile(file, actions = "") {
  const { bytes, name, sha256 } = file;
  const view = document.createElement("dialog");
  view.id = "filepreview";
  view.setAttribute("aria-labelledby", "previewtitle");
  view.innerHTML = `<div class="dhead row"><h2 id="previewtitle">${esc(name)}</h2>
    <button class="iconbtn" aria-label="Close preview">${icon("close")}</button></div>
    <div class="preview-body">
      <div class="row spread"><span class="sub">${num(bytes.length)} bytes</span>
        <button class="btn" data-original>${icon("download")}Download</button></div>
      <div class="file-content"></div>${actions}
      <details><summary>File details</summary><p class="mono">SHA-256<br>${esc(sha256)}</p></details>
    </div>`;
  const body = view.querySelector(".file-content");
  const head = bytes.subarray(0, 12);
  const is = (...values) => values.every((v, i) => head[i] === v);
  const mime = is(37,80,68,70,45) ? "application/pdf" : is(137,80,78,71,13,10,26,10) ? "image/png"
    : is(255,216,255) ? "image/jpeg" : is(71,73,70,56) ? "image/gif"
    : is(82,73,70,70) && String.fromCharCode(...head.slice(8)) === "WEBP" ? "image/webp" : "";
  const fallback = "Preview unavailable. Download the original file to inspect it.";
  let url;
  if (mime === "application/pdf" && !navigator.pdfViewerEnabled) {
    body.textContent = fallback;
  } else if (mime) {
    const pdf = mime === "application/pdf";
    url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    const media = document.createElement(pdf ? "iframe" : "img");
    media.onerror = () => { body.textContent = fallback; };
    if (pdf) media.title = name;
    else media.alt = name;
    media.src = url;
    body.append(media);
  } else {
    const pre = document.createElement("pre");
    try {
      if (is(80,75,3,4) || is(80,75,5,6)) {
        const names = [];
        let count = 0;
        visitZip(bytes, (path, size) => {
          if (++count <= 100) names.push(path.slice(0, 512) + "  ·  " + fileSize(size));
        });
        pre.textContent = quantity(count, "archive item") + (count > 100 ? " · First 100 shown" : "") + "\n\n" + names.join("\n");
      } else {
        const sample = bytes.subarray(0, 65536);
        const truncated = sample.length < bytes.length;
        const text = new TextDecoder("utf-8", { fatal: true }).decode(sample, { stream: truncated });
        pre.textContent = text.includes("\0") ? fallback : !bytes.length ? "Empty file" :
          text + (truncated ? "\n\nFirst 64 KiB shown. Download for the complete file." : "");
      }
      body.append(pre);
    } catch { body.textContent = fallback; }
  }
  view.querySelector(".iconbtn").onclick = () => view.close();
  view.querySelector("[data-original]").onclick = () => save(name, bytes, "application/octet-stream");
  view.onclose = () => {
    if (url) URL.revokeObjectURL(url);
    view.remove();
  };
  document.body.append(view);
  view.showModal();
  return view;
}

// Keys are the file objects already shared by reviewFiles and readReviewZip.
// Equal names or bytes in different submissions do not establish a link.
function evidenceRegister(subject, rows) {
  const register = new Map((subject.attachments || []).map(file => [file, []]));
  for (const row of rows) for (const file of row.review?.attachments || []) {
    if (!register.has(file)) register.set(file, []);
    register.get(file).push(row);
  }
  return register;
}

// Preview and export share generated OSCAL UUIDs until the inventory is reassessed.
const scopedResults = new WeakMap();
function scopedDocuments(c, subject, checks) {
  const { evaluation, hash, name } = subject;
  if (!scopedResults.has(subject)) scopedResults.set(subject, new WeakMap());
  const cache = scopedResults.get(subject);
  if (!cache.has(c)) cache.set(c, makeResults(name, hash, { ...evaluation, checks }, c));
  return cache.get(c);
}

function showEvidence(c, controls, rows) {
  const who = t, subject = bundle[who];
  const byId = new Map(controls.map(row => [row[0], row]));
  const entries = [...evidenceRegister(subject, rows)].map(([file, links]) => ({ file, links }));
  const mapped = rows.filter(row => row.check);
  const checks = mapped.flatMap(row => individualChecks(row.check));
  if (subject.inventoryBytes) {
    const file = { bytes: subject.inventoryBytes, name: subject.filename || "inventory.cdx.json", sha256: subject.hash };
    entries.unshift({ file, links: mapped, inventory: true });
  }
  const { tiles, visible } = worklist(entries, [
    ["", "All evidence", "", null, "clip"],
    ["linked", "Linked", "pass", item => item.links.length],
    ["unlinked", "Unlinked", "warning", item => !item.links.length, "missing"],
  ]);
  const passed = checks.filter(check => check.pass).length;
  $("screen").innerHTML = `<section id="register" class="summary-page">
    <div class="row spread summary-head"><h2>Evidence</h2>
      ${fileBox({ button:"addproof", input:"prooffiles", label:"Add evidence", hint:"", multiple:true, accept:"" })}
    </div>
    <div id="prooferror" role="alert"></div>${tiles}
    <div class="panel proof-list">
      <div class="panelhead spread"><div><h3>Evidence register</h3>
        <p class="sub">${fileSize(attachmentBytes())} of ${attachmentBudgetMiB} MiB used for attachments in this tab</p></div>
        <label class="search">${icon("search")}<input type="search" id="proofquery" aria-label="Search evidence" placeholder="File, hash, control or reviewer"></label>
      </div>
      <div class="proof-row proof-key"><span>File</span><span>Controls in scope</span><span>Size</span></div>
      <div id="proofrows"></div>${pageButtons()}
    </div>
    ${checks.length ? `<details class="panel inventory-summary"><summary>Inventory field checks
      <span class="pill ${passed === checks.length ? "pass" : "warning"}">${passed} of ${checks.length} passed</span>${icon("chev")}</summary>
      ${mapped.map(row => choiceRow(row.id, row.id.toUpperCase() + " · " + fieldStatus(row.check.pass), row.check.detail)).join("")}
    </details>
    <details class="panel inventory-summary" id="proofdocs"><summary>Linked OSCAL documents ${icon("chev")}</summary>
      <p class="sub">Generated for these inventory checks. Manual decisions and attachments stay in the assessment ZIP.</p>
      <div></div></details>` : ""}
    <div class="row endnote">${icon("info")}<span>Use Export to keep files before closing or reloading this tab.</span></div>
  </section>`;
  bindWorklist();
  const root = $("register"), list = $("proofrows"), query = $("proofquery");
  const pages = paginate(list, draw, reviewView.fileOffset);
  query.value = reviewView.fileQuery || "";
  query.oninput = () => { reviewView.fileQuery = query.value; pages.reset(); };
  function draw() {
    const q = query.value.trim().toLowerCase();
    const hits = visible.filter(({file, links}) => !q || [file.name, file.sha256].some(s => s.toLowerCase().includes(q)) ||
      links.some(r => [r.id, byId.get(r.id)[1], r.review?.reviewer].some(s => s?.toLowerCase().includes(q))));
    const shown = pages.slice(hits);
    reviewView.fileOffset = pages.offset;
    const empty = entries.length ? "No evidence matches this selection." : "Add a supporting file, then link it to a control.";
    list.innerHTML = shown.map(({file, links, inventory}, i) => {
      const ids = links.slice(0, 2).map(r => r.id.toUpperCase()).join(", ");
      const label = links.length > 2 ? ids + " +" + num(links.length - 2) : ids;
      return `<button class="proof-row" data-file="${i}" aria-haspopup="dialog">
        <span>${icon(inventory ? "db" : "clip")}<span><b>${esc(file.name)}</b>
          <small>${inventory ? esc(subject.evaluation.kind) + " · Inventory checks" : subject.attachments?.includes(file) ? "Assessment file" : "Control attachment"}</small></span></span>
        <span class="pill ${links.length ? "pass" : "warning"}">${esc(label || "Unlinked")}</span>
        <span class="mono">${fileSize(file.bytes.length)}</span>${icon("chev")}</button>`;
    }).join("") || `<p class="empty">${empty}</p>`;
    list.onclick = e => {
      const button = e.target.closest("[data-file]");
      if (button) inspect(shown[button.dataset.file]);
    };
  }
  draw();
  const add = $("addproof");
  bindFileDrop(add, $("prooffiles"), async files => {
    const error = $("prooferror");
    add.disabled = true;
    error.textContent = "";
    try {
      const added = await readAttachments(files);
      if (!root.isConnected) return;
      (subject.attachments ??= []).push(...added);
      render({ ...reviewView, bucket:"", fileOffset:0, fileQuery:"" });
      $("addproof").focus({preventScroll:true});
    } catch (e) { error.textContent = e.message; }
    finally { add.disabled = false; }
  });

  const open = (id, file) => reviewControl(c, byId.get(id), who, undefined, file);
  for (const b of root.querySelectorAll("[data-choice]")) b.onclick = () => open(b.dataset.choice);
  if (checks.length) $("proofdocs").ontoggle = event => {
    const container = event.target.querySelector("div");
    if (!event.target.open || container.childElementCount) return;
    try {
      const docs = scopedDocuments(c, subject, checks);
      container.innerHTML = Object.keys(docs).map(name => choiceRow(name, name)).join("");
      for (const b of container.children) b.onclick = () => inspectDocument(b.dataset.choice, docs);
    } catch (e) { container.textContent = e.message; }
  };

  function inspect({file, links, inventory}) {
    const linked = new Set(links.map(r => r.id));
    const canRemove = !inventory && !links.length && ![...reviews.values()].some(r => r.attachments?.includes(file));
    const view = previewFile(file, `<div class="row spread"><h3>Linked controls · ${links.length}</h3>
      ${!inventory && links.length < controls.length ? '<button class="btn primary" id="linkproof">Link to control</button>' : ""}</div>
      ${links.map(r => choiceRow(r.id, r.id.toUpperCase() + " · " + byId.get(r.id)[1],
        [r.review?.reviewer, r.status].filter(Boolean).join(" · "))).join("")}
      ${inventory ? '<p class="sub">Inventory links reflect the checks mapped to this framework.</p>' : ""}
      ${canRemove ? '<button class="link" id="removeproof">Remove from assessment</button>' : ""}`);
    for (const b of view.querySelectorAll("[data-choice]")) b.onclick = () => {
      view.close();
      open(b.dataset.choice);
    };
    const link = view.querySelector("#linkproof"), remove = view.querySelector("#removeproof");
    if (link) link.onclick = () => {
      view.close();
      choicePanel("Link to control", "Search controls", controls.filter(([id]) => !linked.has(id))
        .map(([id, title]) => choiceRow(id, id.toUpperCase(), title)).join(""), id => open(id, file));
    };
    if (remove) remove.onclick = () => {
      if (!confirm("Remove " + file.name + " from this assessment across all frameworks?")) return;
      subject.attachments = subject.attachments.filter(item => item !== file);
      view.close();
      framework(reviewView);
    };
  }
}
