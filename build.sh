#!/bin/bash
# Builds build/dashboard.apk. Usage address: this Mac's .local name, or set MAC_HOST to an IP.
set -euo pipefail
cd "$(dirname "$0")"
export JAVA_HOME=$(echo "$PWD"/.toolchain/jdk/*/Contents/Home) PATH_BT="$PWD/.toolchain/sdk/build-tools/35.0.0"
JAR=.toolchain/sdk/platforms/android-35/android.jar
rm -rf build; mkdir -p build/classes build/assets
[ -s .token ] || (umask 077; openssl rand -hex 16 > .token)
cp app/assets/* build/assets/
mkdir build/assets/pose
P=.toolchain/pose
cp $P/pose.task $P/pkg/vision_bundle.mjs $P/pkg/LICENSE $P/pkg/wasm/vision_wasm_internal.{js,wasm} build/assets/pose/
echo "const USAGE_URL = 'http://${MAC_HOST:-$(scutil --get LocalHostName).local}:8787/$(cat .token)';" > build/assets/config.js
"$JAVA_HOME/bin/javac" --release 11 -cp $JAR -d build/classes app/src/local/dashboard/*.java
"$PATH_BT/d8" --release --min-api 30 --lib $JAR --output build $(find build/classes -name '*.class')
"$PATH_BT/aapt2" link ${DEBUG:+--debug-mode} -o build/raw.apk --manifest app/AndroidManifest.xml -I $JAR -A build/assets
(cd build && zip -q raw.apk classes.dex)
"$PATH_BT/zipalign" -f 4 build/raw.apk build/dashboard.apk
[ -f .debug.keystore ] || "$JAVA_HOME/bin/keytool" -genkeypair -keystore .debug.keystore -storepass android -keypass android \
  -alias debug -keyalg RSA -keysize 2048 -validity 10000 -dname CN=dashboard 2>/dev/null
"$PATH_BT/apksigner" sign --ks .debug.keystore --ks-pass pass:android build/dashboard.apk
"$PATH_BT/apksigner" verify build/dashboard.apk
echo "Built build/dashboard.apk"
