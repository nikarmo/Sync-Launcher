#!/usr/bin/env bash
# Usage: build.sh <apk> <aapt2> <output dir>
# Writes the page, the APK under a fixed name for people, and version.json with a uniquely named
# APK for the launcher, so a cached older file is never taken for the new version.
set -euo pipefail
apk="$1" aapt="$2" out="$3"
here="$(cd "$(dirname "$0")" && pwd)"

info="$("$aapt" dump badging "$apk")"
code="$(sed -nE "s/^package:.* versionCode='([0-9]+)'.*/\1/p" <<<"$info")"
name="$(sed -nE "s/^package:.* versionName='([^']+)'.*/\1/p" <<<"$info")"
[ -n "$code" ] && [ -n "$name" ]
size="$(stat -c %s "$apk")"

mkdir -p "$out"
cp "$apk" "$out/Sync3Launcher.apk"
cp "$apk" "$out/Sync3Launcher-$code.apk"
printf '{"versionCode":%s,"versionName":"%s","apk":"Sync3Launcher-%s.apk"}\n' \
  "$code" "$name" "$code" > "$out/version.json"
sed -e "s/{{VERSION}}/$name/g" -e "s/{{SIZE}}/$((size / 1000000))/g" -e "s/{{DATE}}/$(date -u +%d.%m.%Y)/g" \
  "$here/index.html" > "$out/index.html"
cat "$out/version.json"
