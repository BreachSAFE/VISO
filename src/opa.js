// SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
// One trusted policy, compiled and embedded at build time.
const inventoryPolicy = await opa.loadPolicy(
  Uint8Array.from(atob(policyBytes), c => c.charCodeAt(0)),
  { initial: 8, maximum: 4096 }
).catch(() => null);

function decideInventory(doc, assets, software, tls) {
  if (!inventoryPolicy)
    throw Error("OPA policy unavailable. Inventory checks require WebAssembly.");
  const list = (a) => Array.isArray(a) ? a : [];
  const dateValue = v => hasText(v) && /^\d{4}-\d\d-\d\dT/.test(v) ? Date.parse(v) : null;
  const meta = doc.metadata, subject = meta?.component, ref = subject?.["bom-ref"];
  const ofType = type => assets.filter(c => c.cryptoProperties?.assetType === type);
  const input = {
    crypto: assets.map(c => [c.name, c["bom-ref"]]),
    software: software.map(c => [c.name, c["bom-ref"], c.version, c.supplier?.name]),
    tls: tls.map(c => {
      const p = c.cryptoProperties.protocolProperties;
      return [c["bom-ref"], p.version, list(p.cipherSuites).map(s => s?.name)];
    }),
    subject: subject?.name,
    collected: dateValue(meta?.timestamp),
    tools: list(meta?.tools?.components).map(c => c?.name),
    notes: list(doc.annotations).map(n =>
      [n?.annotator?.component?.name, dateValue(n?.timestamp), list(n?.subjects)]),
    provides: list(doc.dependencies).flatMap(e => hasText(ref) && e?.ref === ref ? list(e.provides) : []),
    algorithms: ofType("algorithm").map(c => c.name),
    protocols: ofType("protocol").map(c => {
      const p = c.cryptoProperties.protocolProperties;
      return [c["bom-ref"], p?.type, p?.version];
    }),
    certificates: ofType("certificate").map(c => {
      const p = c.cryptoProperties.certificateProperties;
      return [dateValue(p?.notValidBefore), dateValue(p?.notValidAfter)];
    }),
  };
  return inventoryPolicy.evaluate(input)[0]?.result;
}
