#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PYTHONPATH="$PWD/agent"
python -m unittest discover -s web/tests -p 'test_*.py'
node --test web/tests/*.test.mjs
for file in web/site/*.mjs; do node --check "$file"; done
