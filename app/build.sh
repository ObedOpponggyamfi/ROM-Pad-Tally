#!/bin/bash
# Needs from Ubuntu apt: default-jdk aapt dalvik-exchange zipalign apksigner libandroid-23-java
set -e; cd "$(dirname "$0")"; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar; K=keep-private; V=$(grep -oP 'versionName="\K[^"]+' android/AndroidManifest.xml)
[ -f www/names.js ] || { cp names.sample.js www/names.js; echo 'No www/names.js, so using the made-up sample lists.'; }
rm -rf build; mkdir -p build/classes build/assets; cp -r www build/assets/www
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath $JAR -d build/classes android/src/com/rompad/tally/*.java
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/classes
aapt package -f -M android/AndroidManifest.xml -S android/res -A build/assets -I $JAR -0 arsc -F build/u.apk
(cd build && aapt add u.apk classes.dex >/dev/null); zipalign -f -p 4 build/u.apk build/a.apk
[ -f $K/release.jks ] || { echo "keep-private/release.jks is missing. Updates must be signed with the original key."; exit 1; }
apksigner sign --ks $K/release.jks --ks-pass file:$K/keystore-password.txt --min-sdk-version 24 --out "ROM-Pad-Tally-$V.apk" build/a.apk
apksigner verify --min-sdk-version 24 --max-sdk-version 34 -v "ROM-Pad-Tally-$V.apk" | head -4; rm -f *.idsig
