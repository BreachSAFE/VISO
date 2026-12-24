# SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
# SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
"""Read the evidence request sheet from the digest-verified workbook."""
import io
import json
import sys
import xml.etree.ElementTree as xml
from zipfile import ZipFile

with ZipFile(io.BytesIO(sys.stdin.buffer.read())) as workbook:
    texts = ["".join(el.itertext()) for el in xml.fromstring(workbook.read("xl/sharedStrings.xml"))]
    sheet = xml.fromstring(workbook.read("xl/worksheets/sheet7.xml"))
    requests = {}
    for row in sheet.findall(".//{*}row"):
        cells = {c.get("r").rstrip("0123456789"): texts[int(c.findtext("{*}v"))]
                 for c in row.findall("{*}c") if c.get("t") == "s"}
        key = cells.get("B", "")
        if key.startswith("E-"):
            if key in requests:
                raise ValueError(f"Duplicate evidence request {key}")
            requests[key] = [cells["D"], cells["E"], cells["F"].splitlines()]
    json.dump(requests, sys.stdout)
