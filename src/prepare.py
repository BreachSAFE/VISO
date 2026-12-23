"""Create a private viewer from two sets of prepared BreachSAFE evidence packs.

Only process locally prepared, trusted files. Integrity alone is not provenance.
"""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile

DOCUMENTS = ("assessment-results.json", "assessment-plan.json", "ssp.json",
             "profile.json", "catalog.json")
FILES = (*DOCUMENTS, "source.cdx.json", "sbom-tools.json",
         "sbom-tools.oscal.json", "report.pdf")
PROFILES = ("pqc", "pci-dss", "ntia")


def check(ok, message):
    if not ok:
        raise ValueError(message)


def encode(data):
    return base64.b64encode(data).decode("ascii")


def extract(pack, directory):
    def core(*args):
        return subprocess.run(["epack-core", *args], cwd=directory, check=True,
                              stdout=subprocess.PIPE, timeout=60).stdout

    # Verify and package exactly the same bytes, even if the caller changes the file.
    archive = directory / "input.epack"
    archive.write_bytes(pack)
    result = json.loads(core("verify", "input.epack", "--integrity-only", "--json"))
    check(result["verified"] and result["artifact_count"] == len(FILES),
          "Expected a nine-artifact viewer pack")
    core("extract", "input.epack", *("artifacts/crysp/" + f for f in FILES))
    return {f: (directory / "artifacts/crysp" / f).read_bytes() for f in FILES}


def standard(result):
    return next(p["value"] for p in result["props"] if p["name"] == "standard")


def read_source(paths):
    source = {"packs": {}, "raw": {}}
    for path in paths:
        pack = path.read_bytes()
        with tempfile.TemporaryDirectory() as tmp:
            files = extract(pack, Path(tmp))
        docs = {name: json.loads(files[name]) for name in DOCUMENTS}
        ar = docs["assessment-results.json"]["assessment-results"]
        selected, = ar["results"]
        key = standard(selected)
        check(key in PROFILES and key not in source["packs"], "Unexpected or duplicate profile")
        refs = (ar["import-ap"], docs["assessment-plan.json"]["assessment-plan"]["import-ssp"],
                docs["ssp.json"]["system-security-plan"]["import-profile"],
                *docs["profile.json"]["profile"]["imports"])
        check(tuple(obj["href"] for obj in refs) == DOCUMENTS[1:], "Broken local references")
        original = files["sbom-tools.oscal.json"].decode("utf-8")
        rows = json.loads(original)["assessment-results"]["results"]
        match, = [row for row in rows if standard(row) == key]
        check(match["findings"] == selected["findings"], "Finding mismatch")
        digest = hashlib.sha256(files["source.cdx.json"]).hexdigest()
        summary = json.loads(files["sbom-tools.json"])
        check(digest == summary["subject"]["sha256"] == source.get("hash", digest),
              "Mixed source inventories")
        cbom = json.loads(files["source.cdx.json"])
        meta = cbom["metadata"]
        props = {p["name"]: p["value"] for p in meta.get("properties", [])}
        # Reuse the digest-checked inventory for local field checks in the private viewer.
        source["cbom"] = cbom
        source.update(name=meta["component"]["name"], hash=digest, count=len(cbom["components"]),
                      at=props.get("qureddy:scan.completed_at", meta.get("timestamp")),
                      annotations=len(cbom.get("annotations", [])),
                      score=props.get("qureddy:scan.quscore"),
                      rating=props.get("qureddy:scan.quscore_rating"))
        archive = io.BytesIO()
        with zipfile.ZipFile(archive, "w") as bundle:
            for name in DOCUMENTS:
                bundle.writestr(zipfile.ZipInfo(name), files[name], zipfile.ZIP_DEFLATED)
        source["raw"][key] = original
        source["packs"][key] = dict(docs=docs, rawname=key, epack=encode(pack),
                                    pdf=encode(files["report.pdf"]), zip=encode(archive.getvalue()))
        print(path.name, key, len(selected["findings"]), "findings matched")
    return source


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--first", type=Path, nargs=3, required=True)
    parser.add_argument("--second", type=Path, nargs=3, required=True)
    parser.add_argument("--catalog", type=Path, action="append", default=[])
    args = parser.parse_args()
    data = {"first": read_source(args.first), "second": read_source(args.second)}
    build = Path(__file__).with_name("build.cjs")
    html = subprocess.run(["node", build, "--prepared", *args.catalog], check=True,
                          input=json.dumps(data).encode(), stdout=subprocess.PIPE).stdout
    with args.output.open("xb") as output:
        args.output.chmod(0o600)
        output.write(html)


if __name__ == "__main__":
    main()
