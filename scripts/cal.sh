#!/bin/sh
# usage: cal.sh "1300v1400" '1300v1400 {json}' ...   (runs all pairings at once, about 30 s)
export OUT="$(mktemp)"
for a in "$@"; do s="${a%% *}"; t="${a#"$s"}"; [ -z "$t" ] && t='{}'; TUNE="$t" SECS="${SECS:-25}" SHARD="$s" npx vitest run --config scripts/calibrate.config.ts >/dev/null 2>&1 & done
wait; sort "$OUT"
