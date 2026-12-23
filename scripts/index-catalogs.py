# SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Regenerate approved offline indexes from a directory of original OSCAL files."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import subprocess
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
AUDIT = ROOT / "docs/reference/oscal-catalog-audit.csv"
OUT = ROOT / "src/catalogs"
# Publisher and original source filename form the allowlist. Preserve stable order.
SOURCES = {
    "ism": [
        ("AustralianCyberSecurityCentre", "ISM_catalog", "Australian ISM"),
        *[("AustralianCyberSecurityCentre", f"ISM_{code}-baseline-resolved-profile_catalog",
           "ISM · " + label) for code, label in [
            ("NON_CLASSIFIED", "Non-classified"),
            ("OFFICIAL_SENSITIVE", "Official Sensitive"),
            ("PROTECTED", "Protected"), ("SECRET", "Secret"), ("TOP_SECRET", "Top Secret"),
        ]],
        ("monch1962", "ISM_catalog", "Australian ISM · September 2026"),
    ],
    "bsi": [
        ("BSI-Bund", "Grundschutz++-resolved_catalog", "BSI Grundschutz++"),
        ("BSI-Bund", "BSI-Methodik-Grundschutz++-catalog", "BSI Grundschutz++ · Methodology"),
        ("BSI-Bund", "BSI-Stand-der-Technik-Kernel-catalog", "BSI Stand der Technik · Kernel"),
        ("BSI-Bund", "BSI-Anforderungen-zum-Risikomanagement-catalog", "BSI Risk management"),
        ("BSI-Bund", "DIVA-resolved_catalog", "BSI DIVA"),
        ("BSI-Bund", "Lieferkettensicherheit-resolved_catalog", "BSI Supply chain security"),
        ("BSI-Bund", "Webserver-resolved_catalog", "BSI Web server"),
        ("BSI-Bund", "WLAN-Enterprise-resolved_catalog", "BSI Enterprise WLAN"),
        ("BSI-Bund", "WLAN-Personal-und-Gastnetze-resolved_catalog", "BSI Personal and guest WLAN"),
        ("BSI-Bund", "Entwurf-Mindeststandard-TLS-catalog", "BSI TLS minimum standard · Draft"),
    ],
    "e4eit": [
        ("monch1962", "e4eit.catalog.oscal", "Enterprise IT evidence guide"),
        *[("monch1962", "e4eit-" + name.lower().replace(" ", "-") + ".resolved-catalog.oscal",
           "E4EIT · " + name) for name in [
            "Boundary services", "Business systems", "Critical processes and services",
            "Governance and culture", "Identity services", "Privileged environments",
            "User devices", "Visibility and response",
        ]],
    ],
    "community": [
        ("Archimera", "dora-requirements", "DORA requirements · Draft"),
        ("Archimera", "dora-controls", "DORA implementation · Draft"),
        ("olon-standards", "catalog", "EU AI Act · Community"),
        ("monch1962", "cirmp-rules.catalog.oscal", "CIRMP Rules · Community"),
        ("monch1962", "soci-act.catalog.oscal", "SOCI Act · Community"),
    ],
}

# Use exactly the same reader as local drag-and-drop. Never run imported content.
INDEX = """
const { indexCatalog } = require('./src/catalog.js');
const fs = require('node:fs');
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(input.map(indexCatalog)));
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Directory containing audited catalog JSON")
    args = parser.parse_args()
    approved = {}
    with AUDIT.open(encoding="utf-8") as stream:
        for row in csv.DictReader(stream):
            if row["validation"] != "passed" or row["warnings"] != "0":
                continue
            url = urlsplit(row["source_url"])
            key = row["publisher"], unquote(Path(url.path).stem)
            if key in approved or url.hostname != "raw.githubusercontent.com" or url.scheme != "https":
                raise ValueError(f"Ambiguous or unexpected audit source for {key}")
            approved[key] = row

    required = {approved[pub, name]["sha256"] for group in SOURCES.values() for pub, name, _ in group}
    files = {}
    for file in args.directory.rglob("*.json"):
        if file.is_symlink() or not file.is_file():
            continue
        data = file.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if digest in required:
            files[digest] = data
    if required - files.keys():
        raise ValueError(f"Missing or modified catalog(s) by SHA-256: {sorted(required - files.keys())}")

    output = {}
    for group, specs in SOURCES.items():
        records = [approved[pub, name] for pub, name, _ in specs]
        data = b"[" + b",".join(files[r["sha256"]] for r in records) + b"]"
        result = subprocess.run(["node", "-e", INDEX], input=data, cwd=ROOT,
                                stdout=subprocess.PIPE, check=True)
        indexes = json.loads(result.stdout)
        if len(indexes) != len(specs):
            raise ValueError(f"Missing index for {group}")
        for index, row, (publisher, _, label) in zip(indexes, records, specs):
            if (index["uuid"] != row["uuid"] or index["version"] != row["version"]
                    or len(index["controls"]) != int(row["index_rows"]) or index["refs"]):
                raise ValueError(f"Unexpected metadata or crosswalks for {label}")
            index.update(short=label, sha256=row["sha256"], sourceUrl=row["source_url"],
                         historical=group == "ism" and publisher == "monch1962")
        output[group] = "[\n" + ",\n".join(
            json.dumps(i, ensure_ascii=False, separators=(",", ":")) for i in indexes
        ) + "\n]\n"

    OUT.mkdir(exist_ok=True)
    for group, text in output.items():
        (OUT / f"{group}.json").write_text(text, encoding="utf-8")
        print(group, len(SOURCES[group]))


if __name__ == "__main__":
    main()
