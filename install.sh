#!/bin/bash
# Installs the built APK on the one connected phone and opens it.
set -euo pipefail
cd "$(dirname "$0")"
ADB=.toolchain/sdk/platform-tools/adb
"$ADB" install --no-incremental -r build/dashboard.apk
"$ADB" shell pm grant local.dashboard android.permission.ACCESS_COARSE_LOCATION
"$ADB" shell pm grant local.dashboard android.permission.CAMERA
"$ADB" shell appops set local.dashboard SYSTEM_ALERT_WINDOW allow
"$ADB" shell am start -n local.dashboard/.MainActivity
