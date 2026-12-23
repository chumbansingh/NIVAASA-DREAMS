#!/usr/bin/env bash
# Explicit PG* environment; password via prompt or .pgpass. Never pass a password argument.
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
: "${PGHOST:?Set PGHOST}" "${PGPORT:?Set PGPORT}" "${PGUSER:?Set PGUSER}" "${PGDATABASE:?Set PGDATABASE}"
[[ $# -eq 1 && $1 == "$PGDATABASE" ]] || { echo 'Usage: init-fresh-db.sh EXACT_DATABASE_NAME (must match PGDATABASE)' >&2; exit 2; }
[[ "$PGDATABASE" =~ ^[A-Za-z0-9_]+$ ]] || { echo "Use a simple database name" >&2; exit 2; }
# Only intended for an empty dedicated Nivaasa database; no DROP or automatic resume.
count=$(psql -X -v ON_ERROR_STOP=1 -At -c "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','S','f')")
[[ "$count" == 0 ]] || { echo 'Refusing: public schema is not empty. Inspect and apply only missing migrations manually.' >&2; exit 3; }
files=(schema.sql migrations/001_engineer_accounts.sql migrations/002_engineer_assignments.sql migrations/003_activity_notifications.sql migrations/004_credential_security.sql migrations/005_personal_profiles.sql)
for f in "${files[@]}"; do [[ -f "$root/database/$f" ]] || { echo "Missing $f" >&2; exit 4; }; done
for f in "${files[@]}"; do
  printf 'Applying %s to %s\n' "$f" "$PGDATABASE"
  psql -X -v ON_ERROR_STOP=1 -f "$root/database/$f"
done
printf 'Initialized %s (schema + migrations 001–005).\n' "$PGDATABASE"
