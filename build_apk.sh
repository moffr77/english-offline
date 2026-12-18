#!/bin/sh
# يبني APK من ملفات الريبو. محتاج: aapt2 + d8 + zipalign + apksigner + javac.
# المتغيرات: BT (build-tools) · JAR (android.jar) · JDK (مجلد bin) · KEYSTORE (ملف المفتاح)
set -e
ROOT=$(cd "$(dirname "$0")" && pwd)
BT=${BT:-/tmp/dl/sdk/android-14}
JAR=${JAR:-/tmp/dl/sdk/android-35/android.jar}
JDK=${JDK:-/tmp/dl/jdk/bin}
KEYSTORE=${KEYSTORE:-$ROOT/keystore.jks}
KS_PASS=${KS_PASS:?set KS_PASS — the keystore password never lives in the repo}
KS_ALIAS=${KS_ALIAS:-masar}
VER=$(head -1 "$ROOT/VERSION")

cd "$ROOT"
# apksigner runs from out/, so the keystore path must be absolute
case "$KEYSTORE" in /*) ;; *) KEYSTORE="$ROOT/$KEYSTORE" ;; esac
rm -rf out && mkdir -p out/gen out/obj out/dex out/assets
cp app.js app.css index.html data.js out/assets/
# رقم النسخة وتوكن الكاش بيتكتبوا وقت البناء من نفس المصدر — مستحيل يختلفوا عن المانيفست
TOKEN=$(cat app.js app.css data.js index.html 2>/dev/null | sha256sum | cut -c1-12)
sed -i "s|__APP_VERSION__|$VER|g; s|__BUILD_TOKEN__|$TOKEN|g" out/assets/index.html
[ -f audio.js ] && cp audio.js out/assets/

$BT/aapt2 compile --dir android/res -o out/res.zip
$BT/aapt2 link -o out/base.apk -I "$JAR" --manifest android/AndroidManifest.xml out/res.zip \
  --java out/gen --min-sdk-version 21 --target-sdk-version 34 -A out/assets
$JDK/javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -d out/obj \
  android/src/com/masar/app/MainActivity.java out/gen/com/masar/app/R.java 2>&1 | grep -v "bootstrap class path" || true
$BT/d8 --lib "$JAR" --min-api 21 --output out/dex out/obj/com/masar/app/*.class
cd out && cp base.apk unsigned.apk && zip -q -j unsigned.apk dex/classes.dex
$BT/zipalign -f 4 unsigned.apk aligned.apk
$BT/apksigner sign --ks "$KEYSTORE" --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out "$ROOT/masar-$VER.apk" aligned.apk
$BT/apksigner verify --print-certs "$ROOT/masar-$VER.apk" | head -2
echo "built: $ROOT/masar-$VER.apk"
