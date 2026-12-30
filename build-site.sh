#!/bin/sh
set -eu
cd "$(dirname "$0")"
py="${PYTHON:-python3}"
if ! "$py" -c 'import jinja2, markupsafe, lxml.etree' >/dev/null 2>&1; then
  "$py" -m venv .venv
  py=.venv/bin/python
  "$py" -m pip install --disable-pip-version-check -r requirements.txt
fi
"$py" build.py "$@"
for check in site layout notes restored refs link_policy result_math height_result area_scenarios; do
  case "$check" in
    site|notes) "$py" "tests/$check.py" "$@" ;;
    *) "$py" "tests/$check.py" ;;
  esac
done
if [ "${1:-}" = "--production" ]; then
  node tests/release.cjs
fi
