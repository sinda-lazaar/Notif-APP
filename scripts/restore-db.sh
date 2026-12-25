#!/usr/bin/env bash
# T34: restore an export: into the DEVELOPMENT project to prove exports work, or
# into a NEW project if the real-use one is lost.
#
#   DEV_DB_URL='postgresql://...development project...' \
#     ./scripts/restore-db.sh /path/to/alert-app-real-YYYY-MM-DD.dump
#
# Never point DEV_DB_URL at a project that members use: its data is replaced.
#
# The project must already have every migration applied. A project without any
# login account also gets the accounts of the export; otherwise the accounts of
# its members must already exist. Only the rows are restored: the tables, access rules and
# privileges always come from the migrations. (Restoring the structure without
# its privileges let any member make themselves responsible.)
set -euo pipefail

: "${DEV_DB_URL:?Set DEV_DB_URL to the development project connection string}"
DUMP="${1:?Give the export file as the first argument}"

read -r -p "This replaces the public data of the project in DEV_DB_URL. Type 'dev' to go on: " answer
[ "$answer" = "dev" ] || { echo "Stopped."; exit 1; }

# Parents before children, so foreign keys are checked while loading.
tables="members invitation_codes alerts confirmations device_tokens"

in_dump="$(pg_restore --list "$DUMP" | tr -d '\r' | awk '/ TABLE DATA public /{print $7}' | sort | xargs)"
if [ "$in_dump" != "$(printf '%s\n' $tables | sort | xargs)" ]; then
  echo "The export has these tables: $in_dump" >&2
  echo "Update the 'tables' list in this script first. Nothing was changed." >&2
  exit 1
fi

accounts="$(psql --dbname="$DEV_DB_URL" -X -At -c 'select count(*) from auth.users' | tr -d '\r')"

# One transaction: if a row is refused, the old data stays.
{
  echo "begin; truncate $(printf 'public.%s\n' $tables | paste -sd, -);"
  if [ "$accounts" = 0 ]; then
    for t in users identities; do pg_restore --data-only --schema=auth --table="$t" --file=- "$DUMP"; done
  fi
  for t in $tables; do pg_restore --data-only --schema=public --table="$t" --file=- "$DUMP"; done
  echo "commit;"
} | psql --dbname="$DEV_DB_URL" -X -q -v ON_ERROR_STOP=1

psql --dbname="$DEV_DB_URL" -Atc "select 'members: ' || count(*) from public.members
  union all select 'alerts: ' || count(*) from public.alerts"
