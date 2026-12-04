#!/usr/bin/env bash
# Read-only health check for a Moss verification run.
# Usage: doctor.sh [ios <udid> | android <serial>]
set -uo pipefail

repo_root="$(cd "$(dirname "$0")/../../../.." && pwd)"
bundle_id="com.arsoftware.moss.dev"
port="${RCT_METRO_PORT:-8081}"
expected_version="$(node -p "require('$repo_root/apps/mobile/package.json').version")"
status=0

ok() { printf 'ok    %s\n' "$1"; }
warn() { printf 'warn  %s\n' "$1"; }
fail() { printf 'FAIL  %s\n' "$1"; status=1; }

printf 'host  %s, checkout %s, app version %s\n' "$(uname -s)" "$repo_root" "$expected_version"

# Heavy work already running on this machine.
if command -v xcrun >/dev/null; then
  booted="$(xcrun simctl list devices booted | grep -E '\(Booted\)' | sed -E 's/^ +//')"
  [ -n "$booted" ] && warn "booted iOS simulators: $(echo "$booted" | paste -sd ';' -)" || ok "no iOS simulator booted"
fi
if command -v adb >/dev/null; then
  emulators="$(adb devices | awk '/^emulator-/ {print $1}' | paste -sd ' ' -)"
  [ -n "$emulators" ] && warn "running Android emulators: $emulators" || ok "no Android emulator running"
fi
builds="$({ pgrep -x xcodebuild; pgrep -f org.gradle.wrapper.GradleWrapperMain; } | paste -sd ' ' -)"
[ -n "$builds" ] && warn "native builds in progress (xcodebuild or Gradle pids: $builds)" || ok "no native build running"

# Metro on this checkout's port.
listener="$(lsof -nP -iTCP:"$port" -sTCP:LISTEN -t 2>/dev/null | head -1)"
if [ -z "$listener" ]; then
  warn "nothing listens on port $port; start Metro before opening the app"
else
  root_header="$(curl -s -D - -o /dev/null "http://127.0.0.1:$port/status" | tr -d '\r' | awk -F': ' 'tolower($1)=="x-react-native-project-root" {print $2}')"
  body="$(curl -s "http://127.0.0.1:$port/status")"
  if [ "$body" != "packager-status:running" ]; then
    fail "port $port (pid $listener) is not a Metro server"
  elif [ -z "$root_header" ]; then
    warn "Metro on port $port (pid $listener) does not report its project root; drive it only if its pid matches the metro.pid this run recorded"
  elif [[ "$repo_root/apps/mobile" != "$root_header"* ]]; then
    fail "Metro on port $port (pid $listener) serves $root_header, not this checkout; pick another RCT_METRO_PORT"
  else
    ok "Metro on port $port (pid $listener) serves $root_header"
  fi
fi

# The installed dev build on one device.
platform="${1:-}"
device="${2:-}"
case "$platform" in
  ios)
    container="$(xcrun simctl get_app_container "$device" "$bundle_id" app 2>/dev/null)"
    if [ -z "$container" ]; then
      fail "$bundle_id is not installed on simulator $device (or it is not booted)"
    else
      version="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$container/Info.plist")"
      [ "$version" = "$expected_version" ] && ok "installed build is $version" || fail "installed build is $version, checkout is $expected_version; run expo prebuild --clean for this platform, then build again"
      data="$(xcrun simctl get_app_container "$device" "$bundle_id" data)"
      [ -f "$data/Documents/SQLite/moss.db" ] && ok "database exists" || warn "no database yet (first launch has not happened)"
    fi
    ;;
  android)
    version="$(adb -s "$device" shell dumpsys package "$bundle_id" 2>/dev/null | awk -F= '/versionName/ {print $2; exit}')"
    if [ -z "$version" ]; then
      fail "$bundle_id is not installed on $device (or the emulator is not running)"
    else
      [ "$version" = "$expected_version" ] && ok "installed build is $version" || fail "installed build is $version, checkout is $expected_version; run expo prebuild --clean for this platform, then build again"
      adb -s "$device" shell run-as "$bundle_id" ls files/SQLite/moss.db >/dev/null 2>&1 && ok "database exists" || warn "no database yet (first launch has not happened)"
    fi
    ;;
  "") ;;
  *) fail "unknown platform '$platform'; use ios <udid> or android <serial>" ;;
esac

exit "$status"
