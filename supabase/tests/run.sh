#!/usr/bin/env bash
# Runs the SQL tests against a THROWAWAY local Postgres cluster created in a temp dir and removed afterwards.
# Never touches a remote database. Requires initdb/pg_ctl/psql (e.g. Homebrew postgresql).
set -euo pipefail
PGBIN="${PGBIN:-/opt/homebrew/bin}"
HERE="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d)"
PORT="${PGTEST_PORT:-54329}"
cleanup() { "$PGBIN/pg_ctl" -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT
"$PGBIN/initdb" -D "$TMP/data" -A trust -U postgres >/dev/null
"$PGBIN/pg_ctl" -D "$TMP/data" -o "-p $PORT -k $TMP -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null
export PGOPTIONS="-c client_min_messages=warning"
P=("$PGBIN/psql" -h "$TMP" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -X)
"${P[@]}" -c "create database t" 
P+=(-d t)
"${P[@]}" -f "$HERE/00_setup.sql"
"${P[@]}" -f "$HERE/../migrations/001_schema.sql"
# idempotency: running the migration twice must work
"${P[@]}" -f "$HERE/../migrations/001_schema.sql"
"${P[@]}" -t -A -f "$HERE/schema_test.sql"
