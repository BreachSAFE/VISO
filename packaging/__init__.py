# SPDX-FileCopyrightText: 2026 BreachSAFE <https://breachsafe.io>
# SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0

import argparse
from importlib.metadata import version
from pathlib import Path
import shutil
import webbrowser


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Open the offline BreachSAFE VISO viewer in your browser."
    )
    parser.add_argument(
        "--version", action="version", version="%(prog)s " + version("breachsafe-viso")
    )
    parser.add_argument(
        "--output", type=Path, metavar="FILE",
        help="Save the standalone HTML to a new file instead.",
    )
    args = parser.parse_args()
    viewer = Path(__file__).resolve().with_name("BreachSAFE-Compliance-Viewer.html")
    if not viewer.is_file():
        parser.error("The bundled viewer is missing. Reinstall BreachSAFE VISO.")
    if args.output is None:
        if not webbrowser.open_new_tab(viewer.as_uri()):
            parser.error("Could not open a browser. Use --output FILE to save the viewer.")
        return
    try:
        with viewer.open("rb") as source, args.output.open("xb") as target:
            shutil.copyfileobj(source, target)
    except FileExistsError:
        parser.error(f"Refusing to overwrite {args.output}")
    except OSError as error:
        parser.error(str(error))
