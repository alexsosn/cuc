# CUC static browser — development spike

Refs #89, #90, #98. This is a local development export, not an approved public release.

Run from repository root after installing requirements.txt:

    PYTHONPATH=agent python web/export_preview.py --source-dir /path/to/reviewer/export --output /tmp/cuc-web

The input directory must contain the matching Reviewer TSVs, readings.json and boundaries.json. The exporter uses the public CUC SourceExport and validate_document, and refuses mismatched fingerprints rather than trying to repair annotations. No private Reviewer implementation is vendored. Start with --tablet 'KTU 1.1' for a smaller spike. Use a fresh output directory. Output includes a manifest and independently loadable tablet shards. No deployment workflow exists yet.

## ADR draft
Use a typed provider boundary and immutable snapshot-scoped data, inspired by Context-Fabric Explorer commit a7c5c5d68daca1f3ace63b13120b3388ee7b7de4. Its server API is not a Pages runtime. CUC source coordinates and ULR identifiers remain native; no flattening to a one-word/one-analysis model. Implement a static provider first; an HTTP provider is a future extension. Do not copy private Reviewer source or raw input exports to public assets. Public deployment requires #89 clearance, TF parity and browser tests.

The spike intentionally exports only tablets with annotation files and a validated rich reading snapshot. Full catalog, TF sign-level and Unicode rendering, aliases, lexicon, indexing, and annotation-free tablets remain #90 follow-up work. Source lines here are the annotation coordinate text, not an assertion of equivalence to every edition display format.
