"""Local-only validated annotation-coordinate export; not a publication tool."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import tempfile

from annotations.source import SourceExport
from annotations.validation import strict_json, validate_document

VERSION = "0.5.0"
ROOT = Path(__file__).resolve().parents[1]
# Keep this contract narrow: no raw comments, dictionary content or arbitrary fields.
PART_FIELDS = ("analysis", "pos", "gloss")
ALT_FIELDS = ("id", "language", "writingSystem", "reading", *PART_FIELDS)


def select(row, keys):
    return {key: row[key] for key in keys if key in row}


def public_links(rows):
    return [select(row, ("id", "sense", "unresolved")) for row in rows]


def public_part(row):
    result = select(row, PART_FIELDS)
    if "lexemes" in row:
        result["lexemes"] = public_links(row["lexemes"])
    return result


def project_annotation(row):
    # Comments are deliberately omitted in this initial allowlist, including nested
    # comments and citations. Public comment support needs separate review (#89).
    alternatives = []
    for alt in row["alternatives"]:
        item = select(alt, ALT_FIELDS)
        item.update(public_part(alt))
        if "parts" in alt:
            item["parts"] = [public_part(part) for part in alt["parts"]]
        alternatives.append(item)
    return {
        "id": row["id"],
        "target": select(row["target"], ("start", "end", "exact")),
        "alternatives": alternatives,
        "attribution": select(row.get("attribution", {}), ("reviewer",)),
    }


def write_json(path, value):
    data = (json.dumps(value, ensure_ascii=False, sort_keys=True,
                       separators=(",", ":"), allow_nan=False) + "\n").encode("utf-8")
    path.write_bytes(data)
    return hashlib.sha256(data).hexdigest()


def export(source_dir, output, selected=()):
    if output.exists():
        raise ValueError("Output must not exist; use a fresh directory")
    for name in ("readings.json", "boundaries.json"):
        if not (source_dir / name).is_file():
            raise ValueError(f"Matching rich Reviewer export required: {name}")
    source = SourceExport(source_dir, VERSION)
    paths = sorted((ROOT / "annotations").glob("*.json"))
    if selected:
        wanted = {name.replace("/", "_") for name in selected}
        paths = [path for path in paths if path.stem in wanted]
        if {path.stem for path in paths} != wanted:
            raise ValueError("Selected tablet has no annotation file")
    if not paths:
        raise ValueError("No annotation files")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        stage = Path(temp) / "data"
        stage.mkdir()
        (stage / "tablets").mkdir()
        catalog = []
        for path in paths:
            doc = strict_json(path.read_text(encoding="utf-8"))
            tablet = source.tablet(path.stem)
            errors = validate_document(doc, tablet)
            if errors:
                raise ValueError(f"{path.name}: {len(errors)} validation errors")
            lines = [
                {"label": label, "occurrence": occurrence,
                 "text": tablet.text[start:start + size]}
                for (label, occurrence), (start, size) in tablet.lines.items()
            ]
            ident = hashlib.sha256(doc["tablet"].encode("utf-8")).hexdigest()
            shard = f"tablets/{ident}.json"
            digest = write_json(stage / shard, {
                "tablet": doc["tablet"], "corpus": doc["corpus"],
                "lines": lines,
                "annotations": [project_annotation(row) for row in doc["annotations"]],
            })
            catalog.append({"tablet": doc["tablet"], "path": shard, "sha256": digest,
                            "annotationCount": len(doc["annotations"])})
        write_json(stage / "manifest.json", {
            "schemaVersion": 1, "tfVersion": VERSION,
            "publication": "local-development-only",
            "coverage": "validated annotation files only",
            "tablets": catalog,
        })
        stage.rename(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--tablet", action="append", default=[])
    args = parser.parse_args()
    export(args.source_dir.resolve(), args.output.resolve(), args.tablet)


if __name__ == "__main__":
    main()
