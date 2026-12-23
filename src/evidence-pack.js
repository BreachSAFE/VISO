// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Resolve stored artifact bytes only. A crosswalk or reassessment never creates a pack.
function evidencePackChoice(targets, profile) {
  const rows = [];
  for (const id of targets) {
    const source = bundle[id];
    // A local inventory can stand in for its prepared copy in a mixed comparison.
    const saved =
      source.hash &&
      Object.values(bundle).find(
        (entry) =>
          entry.hash === source.hash &&
          Object.values(entry.packs).some((p) => p.epack)
      );
    if (!saved) continue;
    for (const [key, title] of Object.entries(packs)) {
      if (profile && key !== profile) continue;
      const body = saved.packs[key]?.epack;
      if (body) rows.push({ name: saved.name, title, key, body });
    }
  }
  if (!rows.length)
    return {
      html: `<button class="choice unavailablepack" disabled>
    <div>Download evidence pack<span>No original .epack is attached to this selection.</span></div>${icon(
      "download"
    )}</button>`,
      bind() {},
    };

  const many = rows.length > 1;
  const hint = many
    ? "Original .epack · Choose a source and saved report"
    : "Original .epack · " + esc(rows[0].name) + " · " + esc(rows[0].title);
  const html = `<button class="choice downloadpack" data-out="epack"
    ${many ? 'aria-expanded="false" aria-controls="originalpacks"' : ""}>
    <div>Download evidence pack<span>${hint}</span></div>${icon(
    many ? "chev" : "download"
  )}</button>
    ${
      many
        ? '<div id="originalpacks" hidden><p class="sub">These unsigned packs contain the original reports. Export this framework review separately.</p>' +
          rows
            .map(
              ({ name, title }, i) =>
                `<button class="choice" data-original="${i}"><div>${esc(
                  title
                )}<span>${esc(name)}</span></div>${icon("download")}</button>`
            )
            .join("") +
          "</div>"
        : ""
    }`;

  function download({ name, key, body }) {
    save(
      "BreachSAFE-" +
        name.replace(/[^a-z0-9.-]+/gi, "-") +
        "-" +
        key +
        ".epack",
      Uint8Array.from(atob(body), (c) => c.charCodeAt(0)),
      "application/octet-stream"
    );
  }
  return {
    html,
    bind() {
      const button = $("dcontent").querySelector("[data-out=epack]");
      button.onclick = () => {
        if (!many) return download(rows[0]);
        const list = $("originalpacks");
        list.hidden = !list.hidden;
        button.setAttribute("aria-expanded", String(!list.hidden));
      };
      for (const item of $("dcontent").querySelectorAll("[data-original]"))
        item.onclick = () => download(rows[Number(item.dataset.original)]);
    },
  };
}
