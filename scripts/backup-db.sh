#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${PGHOST:?Set PGHOST}" "${PGPORT:?Set PGPORT}" "${PGUSER:?Set PGUSER}" "${PGDATABASE:?Set PGDATABASE}"
[[ $# -eq 1 && -d $1 ]] || { echo 'Usage: backup-db.sh EXISTING_PRIVATE_BACKUP_DIRECTORY' >&2; exit 2; }
[[ "$PGDATABASE" =~ ^[A-Za-z0-9_]+$ ]] || { echo 'Invalid database name for backup filename' >&2; exit 2; }
dir=$(cd -- "$1" && pwd)
# mktemp prevents accidental overwrite and keeps partial dumps separate.
tmp=$(mktemp "$dir/.${PGDATABASE}.XXXXXXXX")
trap 'rm -f -- "$tmp"' EXIT
pg_dump -Fc --no-owner --no-acl -f "$tmp"
pg_restore -l "$tmp" >/dev/null
final="$dir/${PGDATABASE}_$(date -u +%Y%m%dT%H%M%SZ)_${tmp##*.}.dump"
# Atomic publication in the same directory; no backup pruning.
mv -- "$tmp" "$final"
trap - EXIT
printf 'Backup created: %s\nArchive catalog readable. A test restore is still required.\n' "$final"
