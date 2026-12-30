#!/usr/bin/env bash
# Waits until an environment runs the expected version, then checks the main functions.
# Usage: smoke-test.sh <url> <version> [seconds to wait]
set -euo pipefail
url=${1%/} version=$2 limit=${3:-600}
start=$SECONDS

until curl -fsS -m 20 "$url/api/health" 2>/dev/null | grep -q "\"version\":\"$version\""; do
  if (( SECONDS - start > limit )); then
    echo "::error::$url does not run version $version after $limit s"
    exit 1
  fi
  sleep 5
done
echo "$url runs version $version (after $((SECONDS - start)) s)"

check() { # name, expected status, path
  local got
  got=$(curl -s -m 30 -o /dev/null -w '%{http_code}' "$url$3")
  echo "$1: $got"
  [[ $got == "$2" ]] || { echo "::error::$1: expected $2, got $got"; exit 1; }
}
check "Start page" 200 /
check "Rooms" 200 /api/rooms
check "Bookings of a day" 200 "/api/bookings?date=2027-01-15"
check "Wrong date is refused" 400 "/api/bookings?date=tomorrow"
