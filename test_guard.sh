#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export GF_SOURCE="$tmp/project" GF_REPORTS="$tmp/reports" GF_SIGNATURES="$tmp/db"
export GF_UID="$(id -u)" GF_GID="$(id -g)"
mkdir "$GF_SOURCE" "$GF_REPORTS" "$GF_SIGNATURES"
echo 'GitFree harmless custom signature sample for CI only' > "$GF_SOURCE/sample"
printf '%s:%s:GitFreeTest\n' "$(md5sum < "$GF_SOURCE/sample" | cut -d' ' -f1)" "$(wc -c < "$GF_SOURCE/sample")" > "$GF_SIGNATURES/test.hdb"
dc(){ docker compose -f compose.guard.yaml "$@"; }
dc build guard
dc run -T --rm --entrypoint clamscan guard --help > "$tmp/help"
grep 'fail-if-cvd-older-than' "$tmp/help"
status=0
dc run -T --rm --entrypoint clamscan guard -d /var/lib/clamav/test.hdb --recursive /project || status=$?
test "$status" -eq 1
rm "$GF_SIGNATURES/test.hdb"
status=0
dc run -T --rm guard --log /project/sample || status=$?
test "$status" -eq 2
grep BLOQUEADO "$GF_REPORTS/report.json"
