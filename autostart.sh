#!/bin/bash
# Runs the Mac helper at login. `./autostart.sh off` removes it.
set -euo pipefail
cd "$(dirname "$0")"
LABEL=local.phone-dashboard; PLIST=~/Library/LaunchAgents/$LABEL.plist
launchctl bootout "gui/$UID/$LABEL" 2>/dev/null && sleep 1 || true
if [ "${1:-}" = off ]; then rm -f "$PLIST"; echo "Auto-start removed"; exit; fi
cat > "$PLIST" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>$LABEL</string>
<key>ProgramArguments</key><array><string>/usr/bin/python3</string><string>$PWD/mac/usage_server.py</string></array>
<key>RunAtLoad</key><true/>
<key>KeepAlive</key><true/>
<key>StandardErrorPath</key><string>$PWD/helper.log</string>
</dict></plist>
P
plutil -lint "$PLIST"
launchctl bootstrap "gui/$UID" "$PLIST"
echo "Auto-start on"
