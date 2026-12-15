#!/bin/sh
# Builds masar.apk from this folder. Needs Android build-tools + platform android.jar + a JDK.
# Layout expected: assets/ contains index.html app.css app.js data.js audio.js
set -e
BT=${BT:?path to android build-tools}
JAR=${JAR:?path to android.jar}
mkdir -p out/gen out/obj out/dex assets res/values res/mipmap-xxhdpi src/com/masar/app
cp index.html app.css app.js data.js audio.js assets/
cp icon.png res/mipmap-xxhdpi/ic_launcher.png
cp MainActivity.java src/com/masar/app/
printf '%s\n' '<?xml version="1.0" encoding="utf-8"?>' '<resources><string name="app_name">مَسَار</string></resources>' > res/values/strings.xml
printf '%s\n' '<?xml version="1.0" encoding="utf-8"?>' '<resources><style name="AppTheme" parent="android:Theme.Material.NoActionBar"><item name="android:windowBackground">#0B0C0F</item></style></resources>' > res/values/styles.xml
$BT/aapt2 compile --dir res -o out/res.zip
$BT/aapt2 link -o out/base.apk -I $JAR --manifest AndroidManifest.xml out/res.zip --java out/gen --min-sdk-version 21 --target-sdk-version 34 -A assets
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath $JAR -d out/obj src/com/masar/app/MainActivity.java out/gen/com/masar/app/R.java
$BT/d8 --lib $JAR --min-api 21 --output out/dex out/obj/com/masar/app/*.class
cd out && cp base.apk unsigned.apk && zip -q -j unsigned.apk dex/classes.dex
$BT/zipalign -f 4 unsigned.apk aligned.apk
$BT/apksigner sign --ks ../keystore.jks --ks-pass pass:changeit --out ../masar.apk aligned.apk
