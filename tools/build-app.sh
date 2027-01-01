#!/bin/zsh
# Builds Music Board.app from this project.  Usage: zsh tools/build-app.sh [output.app] [script] [bundle id]
set -e
P="${0:A:h:h}"; OUT="${1:-/Applications/Music Board.app}"; SRC="${2:-$P/tools/app.applescript}"; ID="${3:-local.musicboard}"
T=$(mktemp -d); A="$T/Music Board.app"
osacompile -s -o "$A" "$SRC"
R="$A/Contents/Resources"; mkdir "$R/board"; cp "$P"/{index.html,style.css,classic.css,keys.css,touch.css,pad.css,icon.png,samples.js,help.js,theory.js,touch.js,app.js,clips.js,library.js,studio.js,look.js,pad.js,mix.js,keys.js,home.js} "$R/board/"
cp "$P/tools/icon.icns" "$R/applet.icns"; rm -f "$R/Assets.car"
I="$A/Contents/Info.plist"; plutil -remove CFBundleIconName "$I" 2>/dev/null || true
for kv in "CFBundleIdentifier $ID" "CFBundleName Music\ Board" "CFBundleShortVersionString 2.0"; do k=${kv%% *}; v=${kv#* }; plutil -replace $k -string "${v//\\/}" "$I"; done
plutil -replace NSHighResolutionCapable -bool true "$I"
plutil -replace NSMicrophoneUsageDescription -string "Music Board records your voice only when you press Start recording." "$I"
codesign --force --deep -s - "$A" 2>/dev/null; codesign -v "$A"
if [ -e "$OUT" ]; then
  [ "$(plutil -extract CFBundleIdentifier raw "$OUT/Contents/Info.plist")" = "$ID" ] || { echo "$OUT is a different app, not replacing it"; exit 1; }
  rm -rf "$OUT"
fi
mv "$A" "$OUT"; rmdir "$T"; echo "Built $OUT"
