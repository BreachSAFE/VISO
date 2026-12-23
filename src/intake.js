// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Classify by document roots, then validate before touching either active source.
const inputLimitMiB = 20;
// Bind saved reviews to the original catalog bytes, independent of import path.
async function localCatalog(bytes, doc = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes))) {
  const c = indexCatalog(doc, { text: true });
  c.sha256 = await fileDigest(bytes);
  const existing = library.find(x => x.uuid === c.uuid && x.version === c.version);
  if (existing && existing.sha256 !== c.sha256) throw Error("Conflicting catalog and version: " + c.title);
  return existing || c;
}
async function readInput(file) {
  if (file.size > inputLimitMiB * 1024 * 1024)
    throw Error(
      `Choose files up to ${inputLimitMiB} MiB each. Use Frameworks for larger catalogs.`
    );
  const bytes = await file.arrayBuffer();
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const doc = JSON.parse(raw);
  const kinds = [
    "bomFormat",
    "assessment-results",
    "catalog",
    "profile",
    "assessment-plan",
    "system-security-plan",
    "plan-of-action-and-milestones",
    "component-definition",
  ].filter((key) => doc && Object.hasOwn(doc, key));
  if (kinds.length !== 1)
    throw Error(
      `Choose a CycloneDX ${cycloneDxVersion} inventory, OSCAL Assessment Results or an OSCAL catalog.`
    );
  if (typeof doc.catalog === "string" && Array.isArray(doc.rows))
    throw Error("This is a review draft. Choose Open saved assessment and select the original ZIP.");
  if (kinds[0] === "catalog") return { catalog: await localCatalog(bytes, doc) };
  if (kinds[0] === "profile")
    throw Error(
      "This OSCAL profile selects controls. Open its resolved catalog in Frameworks."
    );
  if (kinds[0] === "bomFormat") return readInventory(file, bytes, doc);
  if (kinds[0] !== "assessment-results")
    throw Error(
      "This is an OSCAL " +
        kinds[0].replaceAll("-", " ") +
        ". Open Assessment Results to review findings."
    );
  if (doc["assessment-results"]?.metadata?.["oscal-version"] !== oscalVersion)
    throw Error(`Expected OSCAL ${oscalVersion} Assessment Results.`);
  if (!validateOSCAL(doc)) {
    const e = validateOSCAL.errors[0];
    throw Error((e.instancePath || "Document") + " " + e.message);
  }
  // Reports with the same OSCAL UUID can contain different evidence.
  const p = { docs: { "assessment-results.json": doc }, rawname: "imported" };
  p.parsed = build(p);
  return {
    name: p.parsed.doc.metadata.title + " · " + file.name,
    at: p.parsed.doc.metadata["last-modified"],
    hash: await fileDigest(bytes),
    assessmentUuid: p.parsed.doc.uuid,
    raw: { imported: raw },
    packs: { imported: p },
  };
}

function fileBox({ prefix = "", label, hint, multiple = false, suffix = "",
  button = prefix + "drop" + suffix, input = prefix + "file" + suffix, json = true }) {
  return `<button type="button" class="drop" id="${button}">${icon("upload")}
    <b>${label}</b><span>${hint}</span></button>
    <input type="file" id="${input}" ${multiple ? "multiple" : ""}
      ${json ? 'accept=".json,application/json"' : ""} hidden>`;
}
function fileLimit(limitMiB) {
  return `<p class="sub">JSON · Up to ${limitMiB} MiB per file · Files stay on this device</p>`;
}
function fileStatus(id, removeId) {
  return `<div class="row staged-file" id="${id}" hidden>
    ${icon("check")}<strong role="status"></strong>
    <button type="button" id="${removeId}" class="link">Remove</button>
  </div>`;
}
function picker({ prefix = "", comparing, side } = {}) {
  const split = comparing && side === undefined;
  const box = (suffix, label, hint) => fileBox({ prefix, suffix, label, hint, multiple: side === undefined });
  const fields = split
    ? `<div class="comparefiles">${box("", "File 1", "Choose or drop a file")}
        ${box("2", "File 2", "Choose or drop a file")}</div>`
    : side !== undefined
    ? box("", "Choose or drop an inventory", "CycloneDX JSON")
    : box("", "Choose or drop files", `CycloneDX ${cycloneDxVersion} SBOM or CBOM · OSCAL Assessment Results or catalog`);
  return `${fields}<p role="alert" id="${prefix}error"></p>
    ${fileLimit(inputLimitMiB)}`;
}

function openFiles({ catalog, selected, comparing = false, side } = {}) {
  const addSecond = comparing && !practicing && uploaded() && peers().length === 1;
  const options = {
    prefix: "cbom",
    comparing,
    addSecond,
    side,
    catalog,
    selected,
  };
  const title =
    side !== undefined
      ? side
        ? "Replace right inventory"
        : "Replace left inventory"
      : catalog
      ? "Open files · " + caption(catalog)
      : comparing
      ? "Compare files"
      : "Open files";
  const hint =
    side !== undefined
      ? "Keep " +
        esc(bundle[peers()[1 - side]].name) +
        " on the " +
        (side ? "left" : "right") +
        "." +
        (!uploaded() && !applied
          ? " Both files will use inventory checks. Saved reports stay unchanged."
          : "")
      : comparing
      ? "Choose two CycloneDX inventories or two OSCAL Assessment Results. Comparison starts when both files are ready."
      : "Open one file to review it or two to compare.";
  const canStart = catalog && !inWorkbook && !bundle[t];
  panel(title, "<p>" + hint + "</p>" + picker(options) +
    (canStart ? '<button class="btn" id="startfromcatalog">New assessment</button>' : ""));
  if (canStart) $("startfromcatalog").onclick = () => {
    dialog.close();
    page = "report";
    render();
    $("framework").value = catalogKey(catalog);
    $("framework").dispatchEvent(new Event("change"));
    $("subject").focus();
  };
  wirePicker(options);
}

function bindFileDrop(drop, input, read) {
  function accept(list) {
    const files = Array.from(list);
    input.value = "";
    if (files.length && !drop.disabled) read(files);
  }
  drop.onclick = () => input.click();
  input.onchange = () => accept(input.files);
  drop.ondragover = e => {
    e.preventDefault();
    if (!drop.disabled) drop.classList.add("hover");
  };
  drop.ondragleave = () => drop.classList.remove("hover");
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.classList.remove("hover");
    accept(e.dataTransfer.files);
  };
}
// Both entry points validate the same inputs before changing the active review.
async function readFiles(files) {
  if (files.length > 2) throw Error("Select at most two files.");
  const sources = [];
  for (const file of files) {
    try {
      sources.push(await readInput(file));
    } catch (e) {
      throw Error(file.name + " · " + (e instanceof SyntaxError ? "Invalid JSON." : e.message), { cause: e });
    }
  }
  if (sources.length === 2) validatePair(sources);
  return sources;
}
function validatePair([left, right]) {
  if (left.catalog || right.catalog)
    throw Error("Open a catalog separately in Frameworks, then apply it to your files.");
  if (Boolean(left.cbom) !== Boolean(right.cbom))
    throw Error("Compare two inventories or two Assessment Results files.");
  if (left.hash === right.hash)
    throw Error("These files are identical. Choose two different files.");
}

function openSources(staged, { comparing, side, catalog, selected } = {}) {
  if (staged[0].catalog) {
    const c = staged[0].catalog;
    selectedCatalog = c;
    if (!library.includes(c)) library.unshift(c);
    view = selectedCatalog.refs.length ? "mappings" : "controls";
    page = "library";
    dialog.close();
    render();
    return;
  }
  const leavingReview = Boolean(bundle[t]?.reviewId);
  const inventory = Boolean(staged[0].cbom);
  const pair = comparing || staged.length === 2;
  if (side !== undefined) {
    if (!inventory)
      throw Error("Select a CycloneDX inventory for this side.");
    replaceComparedSource(side, staged[0]);
  } else {
    if (
      !practicing &&
      staged.length === 1 &&
      uploaded() &&
      Boolean(bundle[t].cbom) === inventory &&
      staged[0].hash !== bundle[t].hash
    )
      staged = [staged[0], bundle[t]];
    if (inventory) setInventorySources(staged);
    else {
      reversed = false;
      bundle.upload = staged[0];
      if (staged[1]) bundle.previous = staged[1];
      else delete bundle.previous;
      t = "upload";
      k = "imported";
    }
  }
  if (practicing) endPractice();
  if (leavingReview || page === "library" || page === "new" || !inventory) applied = undefined;
  page = pair ? "compare" : "report";
  dialog.close();
  if (catalog && !pair) return applyCatalog(catalog, selected);
  if (catalog) {
    selectedCatalog = catalog;
    selectFramework(catalog);
  }
  render();
  scrollTo(0, 0);
}

function wirePicker({
  prefix = "",
  onReady, submit, retry,
  comparing,
  addSecond,
  side,
  catalog,
  selected,
} = {}) {
  const split = comparing && side === undefined;
  const drops = split ? [$(prefix + "drop"), $(prefix + "drop2")] : [$(prefix + "drop")];
  const err = $(prefix + "error");
  const inDrawer = dialog.contains(drops[0]);
  // Only commit the pair once both sides validate. The user can fill either side first.
  const pending = [];
  function stage(index, source, filename) {
    pending[index] = source;
    const button = drops[index];
    button.classList.add("ready");
    button.innerHTML = `${icon("check")}<b>File ${index + 1}</b>
      <span>${esc(filename)}</span><small>Choose another file</small>`;
  }
  if (addSecond) stage(0, bundle[t], bundle[t].name);
  if (split) {
    dialog.addEventListener("close", function discardPair() {
      // A queued close from an earlier picker can arrive after this one opens.
      if (dialog.open && drops[0].isConnected) return;
      pending.length = 0;
      dialog.removeEventListener("close", discardPair);
    });
  }
  async function read(files, index, resumeOnly = false) {
    const drop = drops[index];
    if (!drop.isConnected || (inDrawer && !dialog.open)) return;
    drop.disabled = true;
    if (submit) submit.disabled = true;
    if (retry) retry.hidden = true;
    err.textContent = "";
    try {
      if (side !== undefined && files.length !== 1)
        throw Error("Select one inventory.");
      const saved = onReady && files.length === 1 && /\.zip$/i.test(files[0].name);
      if (resumeOnly && !saved) throw Error("Choose one saved assessment ZIP.");
      let staged = saved
        ? [{ resume: await readReviewZip(files[0]) }] : await readFiles(files);
      if (!drop.isConnected || (inDrawer && !dialog.open)) return;
      if (staged[0].catalog && (comparing || catalog))
        throw Error("Open a catalog separately in Frameworks, then apply it to your files.");
      if (split && staged.length === 1) {
        const other = pending[1 - index];
        if (!other) {
          stage(index, staged[0], files[0].name);
          drops[1 - index].focus();
          return;
        }
        staged = index === 0 ? [staged[0], other] : [other, staged[0]];
        validatePair(staged);
      }
      if (onReady) onReady(staged, files);
      else openSources(staged, { comparing, side, catalog, selected });
    } catch (e) {
      err.textContent = e.message;
      if (retry) retry.hidden = false;
    } finally {
      drop.disabled = false;
      if (submit) submit.disabled = Boolean(err.textContent);
    }
  }
  let queue = Promise.resolve();
  if (onReady) bindFileDrop($("resumezip"), $("savedfile"), files => {
    queue = queue.then(() => read(files, 0, true));
  });
  drops.forEach((drop, index) => {
    const input = $(prefix + "file" + (index ? "2" : ""));
    bindFileDrop(drop, input, (files) => {
      queue = queue.then(() => read(files, index));
    });
  });
}
