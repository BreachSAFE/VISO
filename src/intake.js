// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Classify by document roots, then validate before touching either active source.
async function readInput(file) {
  if (file.size > 20 * 1024 * 1024)
    throw Error(
      "Open files accepts up to 20 MiB each. Use Pack library for larger catalogs."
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
      "Choose a CycloneDX 1.7 inventory, OSCAL Assessment Results or an OSCAL catalog."
    );
  if (kinds[0] === "catalog") return { catalog: indexCatalog(doc) };
  if (kinds[0] === "profile")
    throw Error(
      "This OSCAL profile selects controls. Open its resolved catalog in Pack library."
    );
  if (kinds[0] === "bomFormat") return readInventory(file, bytes, doc);
  if (kinds[0] !== "assessment-results")
    throw Error(
      "This is an OSCAL " +
        kinds[0].replaceAll("-", " ") +
        ". Open Assessment Results to review findings."
    );
  if (doc["assessment-results"]?.metadata?.["oscal-version"] !== "1.2.3")
    throw Error("Expected OSCAL 1.2.3 Assessment Results.");
  if (!validateOSCAL(doc)) {
    const e = validateOSCAL.errors[0];
    throw Error((e.instancePath || "Document") + " " + e.message);
  }
  const p = { docs: { "assessment-results.json": doc }, rawname: "imported" };
  p.parsed = build(p);
  return {
    name: p.parsed.doc.metadata.title + " · " + file.name,
    at: p.parsed.doc.metadata["last-modified"],
    raw: { imported: raw },
    packs: { imported: p },
  };
}

function picker({ prefix = "", comparing, side, addSecond } = {}) {
  const prompt =
    side !== undefined
      ? "Choose or drop an inventory"
      : addSecond
      ? "Add a second file or choose two"
      : comparing
      ? "Choose or drop two files"
      : "Choose or drop files";
  const formats =
    side !== undefined
      ? "CycloneDX JSON"
      : comparing
      ? "Two inventories or two OSCAL Assessment Results"
      : "CycloneDX inventory · OSCAL Assessment Results · OSCAL catalog";
  return `<button class="drop" id="${prefix}drop">${icon(
    "upload"
  )}<b>${prompt}</b>
    <span>${formats}</span></button>
    <input type="file" id="${prefix}file" ${
    side === undefined ? "multiple" : ""
  } accept=".json,application/json" hidden>
    <p role="alert" id="${prefix}error"></p><p class="sub">JSON · Up to 20 MiB per file · Files stay on this device</p>`;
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
      : addSecond
      ? "Compare with " + esc(bundle[t].name) + "."
      : comparing
      ? "Choose two files of the same kind."
      : "Open one file to review it or two to compare.";
  panel(title, "<p>" + hint + "</p>" + picker(options));
  wirePicker(options);
}

function wirePicker({
  prefix = "",
  comparing,
  addSecond,
  side,
  catalog,
  selected,
} = {}) {
  const drop = $(prefix + "drop"),
    input = $(prefix + "file"),
    err = $(prefix + "error");
  async function read(list) {
    const files = Array.from(list);
    if (!files.length || drop.disabled) return;
    drop.disabled = true;
    err.textContent = "";
    try {
      if (files.length > 2) throw Error("Select at most two files.");
      if (side !== undefined && files.length !== 1)
        throw Error("Select one inventory.");
      if (comparing && side === undefined && !addSecond && files.length !== 2)
        throw Error("Choose two files to compare.");
      const staged = [];
      for (const file of files) {
        try {
          staged.push(await readInput(file));
        } catch (e) {
          throw Error(
            file.name +
              " · " +
              (e instanceof SyntaxError ? "Invalid JSON." : e.message)
          );
        }
      }
      if (!drop.isConnected || (prefix && !dialog.open)) return;
      if (staged.some((s) => s.catalog)) {
        if (staged.length !== 1 || comparing || catalog)
          throw Error(
            "Open a catalog separately in Pack library, then apply it to your files."
          );
        const c = staged[0].catalog;
        selectedCatalog =
          library.find((x) => x.uuid === c.uuid && x.version === c.version) ||
          c;
        if (selectedCatalog === c) library.unshift(c);
        view = selectedCatalog.refs.length ? "mappings" : "controls";
        page = "library";
        dialog.close();
        render();
        return;
      }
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
          (pair || !inventory || staged[0].hash !== bundle[t].hash)
        )
          staged.push(bundle[t]);
        if (
          pair &&
          (staged.length !== 2 || inventory !== Boolean(staged[1].cbom))
        )
          throw Error(
            "Compare two inventories or two Assessment Results files."
          );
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
      if (page === "library" || !inventory) applied = undefined;
      page = pair ? "compare" : "report";
      dialog.close();
      if (catalog && !pair) return applyCatalog(catalog, selected);
      if (catalog) selectedCatalog = applied = catalog;
      render();
      scrollTo(0, 0);
    } catch (e) {
      err.textContent = e.message;
    } finally {
      drop.disabled = false;
      input.value = "";
    }
  }
  drop.onclick = () => input.click();
  input.onchange = () => read(input.files);
  drop.ondragover = (e) => e.preventDefault();
  drop.ondrop = (e) => {
    e.preventDefault();
    read(e.dataTransfer.files);
  };
}
