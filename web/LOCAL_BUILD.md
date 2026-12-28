# Local browser assembly and tests

From the repository root, install requirements.txt, then run:

    bash web/run_checks.sh

Node 20+ and Python 3.11+ recommended. The tests use synthetic fixtures and do not require a licensed dictionary or Reviewer checkout to be copied into the browser.

For the real data build, generate the matching rich source export using your existing local Reviewer installation against this preview branch's TF 0.5.0. Keep that export outside the site. The precise source fingerprint must match every annotation document; a raw TF export is not interchangeable.

    PYTHONPATH=agent python web/build_preview.py --source-dir /path/to/rich/export --output /tmp/cuc-local --tablet 'KTU 1.1'
    python -m http.server 8000 --directory /tmp/cuc-local

Open http://localhost:8000/. The output directory must be new. Remove --tablet to build all annotated tablets. This spike does not export unannotated TF tablets yet. No source inputs or internal comments are copied. This is local development only, not a cleared public artifact.

For a real browser check, select KTU 1.1 II:1 and verify both alternative analyses, copy the URL, reload, navigate back, check a mobile viewport and compare text with the Reviewer coordinate export. The browser verifies the shard checksum using Web Crypto (localhost or HTTPS required).

The rich snapshot generator currently lives in the separate Reviewer project. Do not copy its private implementation into this public fork without clearance. #90 remains blocked on a reproducible shared/public generator or a suitable validated input. The static assembly and unit checks can proceed independently.
