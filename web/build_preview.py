"""Assemble a local static site from a verified Reviewer snapshot."""
from __future__ import annotations
import argparse
from pathlib import Path
import shutil
import tempfile
from export_preview import export

SITE = Path(__file__).resolve().parent / "site"
ASSETS = ("index.html", "style.css", "app.mjs", "provider.mjs", "ranges.mjs")


def build(source, output, tablets):
    if output.exists():
        raise ValueError("Choose a fresh output directory")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        stage = Path(tmp) / "site"
        stage.mkdir()
        for name in ASSETS:
            shutil.copyfile(SITE / name, stage / name)
        export(source, stage / "data", tablets)
        stage.rename(output)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--source-dir", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    p.add_argument("--tablet", action="append", default=[])
    a = p.parse_args()
    build(a.source_dir.resolve(), a.output.resolve(), a.tablet)
