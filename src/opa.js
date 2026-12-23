// Load one trusted, build-time policy. No runtime policy downloads or server calls.
const inventoryPolicy = await opa.loadPolicy(
  Uint8Array.from(atob(policyBytes), c => c.charCodeAt(0))
).catch(() => null);
function decideInventory(assets, software, tls) {
  if (!inventoryPolicy)
    throw Error("OPA policy unavailable. Inventory checks require WebAssembly.");
  const input = {
    crypto: assets.map(c => [c.name, c["bom-ref"]]),
    software: software.map(c => [c.name, c["bom-ref"], c.version]),
    tls: tls.map(c => {
      const p = c.cryptoProperties.protocolProperties;
      return [c["bom-ref"], p.version, Array.isArray(p.cipherSuites) ? p.cipherSuites.map(s => s?.name) : []];
    }),
  };
  return inventoryPolicy.evaluate(input)[0]?.result;
}
