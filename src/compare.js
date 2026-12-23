// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
let reversed = false;
let savedProfile = k;

// Only the two local slots are replaceable. Original prepared packs remain
// available under their original IDs and never inherit new local findings.
function setInventorySources(staged) {
  if (staged[1] && staged[0].hash === staged[1].hash)
    throw Error("These files are identical. Choose two different CBOMs.");
  const sameName = staged[1] && staged[0].name === staged[1].name;
  const local = staged.map((source) => {
    if (source.packs.imported?.native && !sameName) return source;
    const { name, hash, cbom } = source;
    return assessedSource(
      sameName ? name + " · " + hash.slice(0, 8) : name,
      hash,
      cbom,
      inventoryChecks(cbom)
    );
  });
  if (k !== "imported") savedProfile = k;
  bundle.upload = local[0];
  if (local[1]) bundle.previous = local[1];
  else delete bundle.previous;
  t = "upload";
  k = "imported";
  reversed = false;
}

function replaceComparedSource(side, source) {
  const pair = peers().map((id) => bundle[id]);
  pair[side] = source;
  if (pair[0].hash === pair[1].hash)
    throw Error("These files are identical. Choose two different CBOMs.");
  const originals = pair.map((entry) =>
    ["first", "second"].find((id) => bundle[id]?.hash === entry.hash)
  );
  if (originals.every(Boolean)) {
    t = originals[0];
    reversed = t === "second";
    if (k === "imported") k = savedProfile;
  } else setInventorySources(pair);
}

function showPairInputs() {
  const ids = peers();
  const active =
    page === "compare" &&
    ids.length === 2 &&
    ids.every((id) => bundle[id].cbom);
  $("singleinput").hidden = active;
  $("pairinputs").hidden = !active;
  $("assesslabel").closest("button").hidden = active;
  if (!active) return;
  const sources = new Map();
  for (const id of [...ids, ...loadedInventories()]) {
    const item = bundle[id];
    if (!sources.has(item.hash)) sources.set(item.hash, item);
  }
  ["leftsource", "rightsource"].forEach((id, side) => {
    const select = $(id);
    const here = bundle[ids[side]];
    const other = bundle[ids[1 - side]];
    const names = Object.fromEntries(
      [...sources]
        .filter(([hash]) => hash !== other.hash)
        .map(([hash, source]) => [hash, source.name])
    );
    select.innerHTML =
      opts(names, here.hash) +
      '<optgroup label="From this device"><option value="file">Choose file…</option><option value="pair">New comparison…</option></optgroup>';
    select.title = here.name;
    select.onchange = () => {
      const choice = select.value;
      select.value = here.hash;
      if (choice === "file")
        return assessPicker(undefined, undefined, true, side);
      if (choice === "pair") return assessPicker(undefined, undefined, true);
      if (!sources.has(choice)) return;
      replaceComparedSource(side, sources.get(choice));
      render();
    };
  });
}
$("swapsources").onclick = () => {
  reversed = !reversed;
  render();
};
