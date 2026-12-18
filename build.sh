#!/bin/bash
# Build مَسَار from a clean clone, with no arguments.
#
#   build_data.py        content.json -> data.js
#   gen_audio.py         the narration -> audio.js   (skipped when SKIP_AUDIO=1)
#   prepare_android.py   res.json + manifest -> android/
#   build_apk.sh         aapt2 + javac + d8 -> the APK
#
# The version is the first line of VERSION; the second line is the versionCode.
# No password is typed anywhere: signing is optional, and the keystore comes from
# SIGNING_B64 (CI secret) or KEYSTORE + KS_PASS + KEY_ALIAS.
set -euo pipefail
cd "$(dirname "$0")"

V=$(head -1 VERSION | tr -d ' \n\r\t')
echo "[1/5] data (version $V)"
python3 build_data.py

echo "[2/5] narration"
# audio.js is a checked-in asset: the narration is content, and a clean clone has
# to produce the shipped APK without downloading a TTS model to /tmp. gen_audio.py
# regenerates it only when the file is missing.
if [ -f audio.js ]; then
  echo "using the audio in the repo ($(wc -c < audio.js) bytes)"
else
  python3 gen_audio.py
fi

echo "[3/5] android tree"
python3 prepare_android.py

echo "[4/5] APK"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
BT=$(ls -d "$SDK"/build-tools/*/ 2>/dev/null | sort -V | tail -1); BT=${BT%/}
JAR=$(ls "$SDK"/platforms/android-*/android.jar 2>/dev/null | sort -V | tail -1)
if [ -z "${BT:-}" ] || [ -z "${JAR:-}" ]; then
  echo "no Android SDK found: set ANDROID_HOME" >&2
  exit 1
fi
mkdir -p build dist
if [ -n "${SIGNING_B64:-}" ]; then
  # the secret may be the JSON bundle itself or a base64 of it; accept both
  case "$SIGNING_B64" in
    \{*) printf '%s' "$SIGNING_B64" > build/signing.bin ;;
    *)   printf '%s' "$SIGNING_B64" | base64 -d > build/signing.bin ;;
  esac
  if python3 tools/read-signing.py build/signing.bin; then
    export KEYSTORE=build/ks.jks KS_PASS="$(cat build/kspass)" KS_ALIAS="$(cat build/alias)"
    KEY_PASS_FILE=build/keypass
  elif [ -n "${KS_PASS:-}" ] && [ -n "${KEY_ALIAS:-}" ]; then
    mv build/signing.bin build/ks.jks
    export KEYSTORE=build/ks.jks KS_ALIAS=${KEY_ALIAS}
  else
    echo "SIGNING_B64 holds a keystore but no password came with it: building unsigned" >&2
    KEYSTORE=""
  fi
fi

if [ -n "${KEYSTORE:-}" ]; then
  BT="$BT" JAR="$JAR" JDK="$(dirname "$(command -v javac)")" KEYSTORE="$KEYSTORE" \
    KS_PASS="${KS_PASS:?}" KS_ALIAS="${KS_ALIAS:-masar}" sh build_apk.sh
  cp "masar-$V.apk" "dist/masar-$V.apk" 2>/dev/null || cp masar.apk "dist/masar-$V.apk"
else
  # unsigned: the same tree, the same APK, without a signature
  rm -rf out && mkdir -p out/gen out/obj out/dex out/assets
  cp app.js app.css index.html data.js out/assets/
  [ -f audio.js ] && cp audio.js out/assets/
  TOKEN=$(cat app.js app.css data.js index.html 2>/dev/null | sha256sum | cut -c1-12)
  sed -i "s|__APP_VERSION__|$V|g; s|__BUILD_TOKEN__|$TOKEN|g" out/assets/index.html
  "$BT/aapt2" compile --dir android/res -o out/res.zip
  "$BT/aapt2" link -o out/base.apk -I "$JAR" --manifest android/AndroidManifest.xml out/res.zip \
    --java out/gen --min-sdk-version 21 --target-sdk-version 34 -A out/assets
  javac -nowarn -encoding UTF-8 -source 8 -target 8 -classpath "$JAR" -d out/obj \
    android/src/com/masar/app/MainActivity.java out/gen/com/masar/app/R.java
  "$BT/d8" --lib "$JAR" --min-api 21 --output out/dex out/obj/com/masar/app/*.class
  ( cd out && cp base.apk unsigned.apk && zip -q -j unsigned.apk dex/classes.dex && "$BT/zipalign" -f 4 unsigned.apk aligned.apk )
  cp out/aligned.apk "dist/masar-$V.apk"
  echo "no keystore in the environment: the same APK, unsigned"
fi

echo "[5/5] done"
ls -l "dist/masar-$V.apk"
sha256sum "dist/masar-$V.apk" | tee dist/SHA256SUMS
