#!/bin/sh
# Database backup loop, run by the "backup" service in docker-compose.prod.yml (postgres:16-alpine, busybox sh).
# Connection comes from PGHOST, PGUSER, PGDATABASE and PGPASSWORD. Dumps go to /backups as wallet-<UTC time>.dump
# (pg_dump custom format; restore with pg_restore). Written to a temp name and renamed, so a half-written dump never
# looks complete. A failed dump is logged and retried at the next interval; it never stops the loop.
# BACKUP_ONCE=1 makes one run and exits (used to test the script).
#
# These dumps live on the same host as the database: they protect against mistakes, not against losing the server.
# Copy them off the machine for that.

INTERVAL="${BACKUP_INTERVAL_SECONDS:-86400}"
KEEP="${BACKUP_KEEP:-7}"
DIR="${BACKUP_DIR:-/backups}"

case "$INTERVAL" in ''|*[!0-9]*) echo "BACKUP_INTERVAL_SECONDS must be a whole number" >&2; exit 1 ;; esac
case "$KEEP" in ''|*[!0-9]*) echo "BACKUP_KEEP must be a whole number" >&2; exit 1 ;; esac
if [ "$INTERVAL" -lt 1 ] || [ "$KEEP" -lt 1 ]; then
  echo "BACKUP_INTERVAL_SECONDS and BACKUP_KEEP must be at least 1" >&2
  exit 1
fi

backup_once() {
  ts=$(date -u +%Y%m%dT%H%M%SZ)
  tmp="$DIR/.wallet-$ts.dump.tmp"
  final="$DIR/wallet-$ts.dump"
  if pg_dump -Fc -f "$tmp"; then
    mv "$tmp" "$final"
    echo "backup ok: $final ($(wc -c < "$final") bytes)"
  else
    rm -f "$tmp"
    echo "backup FAILED at $ts" >&2
    return 1
  fi
  # keep the newest $KEEP dumps (names sort by time, newest first after reverse sort)
  ls -1 "$DIR"/wallet-*.dump 2>/dev/null | sort -r | tail -n +"$((KEEP + 1))" | while read -r old; do
    rm -f "$old" && echo "removed old backup: $old"
  done
  return 0
}

rm -f "$DIR"/.wallet-*.dump.tmp   # leftovers from a run that was killed mid-dump

if [ "${BACKUP_ONCE:-0}" = "1" ]; then
  backup_once
  exit $?
fi

# sleep in the background and wait on it, so `docker stop` (SIGTERM) ends the loop at once
trap 'exit 0' TERM INT
while true; do
  backup_once || true
  sleep "$INTERVAL" &
  wait $!
done
