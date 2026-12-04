#!/usr/bin/env bash
# Copies the dev app's SQLite database off a device and prints what it holds.
# Usage: db-snapshot.sh <ios|android> <udid|serial> <out-dir>
# Writes <out-dir>/moss.db (with its WAL files) and <out-dir>/summary.txt. <out-dir> must be new,
# so a WAL file from an earlier snapshot never sits beside a newer database.
set -euo pipefail

platform="$1"
device="$2"
out="$3"
bundle_id="com.arsoftware.moss.dev"
[ -e "$out" ] && { echo "$out already exists; pass a new directory" >&2; exit 2; }
mkdir -p "$out"

case "$platform" in
  ios)
    data="$(xcrun simctl get_app_container "$device" "$bundle_id" data)"
    for suffix in "" -wal -shm; do
      [ -f "$data/Documents/SQLite/moss.db$suffix" ] && cp "$data/Documents/SQLite/moss.db$suffix" "$out/"
    done
    ;;
  android)
    for suffix in "" -wal -shm; do
      if adb -s "$device" shell run-as "$bundle_id" ls "files/SQLite/moss.db$suffix" >/dev/null 2>&1; then
        adb -s "$device" exec-out run-as "$bundle_id" cat "files/SQLite/moss.db$suffix" >"$out/moss.db$suffix"
      fi
    done
    ;;
  *)
    echo "usage: db-snapshot.sh <ios|android> <udid|serial> <out-dir>" >&2
    exit 2
    ;;
esac

[ -f "$out/moss.db" ] || { echo "no moss.db on $device: the app has not launched since its data was cleared" >&2; exit 1; }

sqlite3 -readonly "$out/moss.db" <<'SQL' | tee "$out/summary.txt"
.headers on
.mode line
SELECT value AS preferences FROM preferences;
SELECT id, status, planned_duration_ms, accumulated_active_ms FROM active_session;
.mode column
SELECT count(*) AS completed_sessions FROM completed_sessions;
SELECT id, local_date, duration_ms, completion_sound, feeling, acknowledged_at_ms
FROM completed_sessions ORDER BY completed_at_ms DESC LIMIT 5;
SQL
