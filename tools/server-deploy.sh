#!/usr/bin/env bash
# Egna servern sedan 24 dec 2026 (samma container som mätningen). Raderna under exec är den gamla Cloudflare-vägen och körs inte.
exec node D:/GamesProjects/spelservrar/tools/deploy.mjs "$(cd "$(dirname "$0")/../server" && pwd -W)"
# Driftsätter Dino Zoo Tycoons server (server/) på Cloudflare: Worker + Durable Object (Hub = pushkoderna) + cron
# + egen domän dinotycoon.8bitcat.io. Kör i Git Bash. (Samma upplägg som Santa Surfers skript.)
#   bash tools/server-deploy.sh            # ny kod
#   bash tools/server-deploy.sh --secrets  # första gången: APNS_KEY (Apples .p8) och TEST_NYCKEL (för server/test.mjs)
# Nycklarna läses bara här och skrivs aldrig ut.
set -euo pipefail
cd "$(dirname "$0")/../server"
export CLOUDFLARE_API_TOKEN="$(tr -d '\r\n ' < /c/Users/palss/.secrets/cloudflare-workers.txt)"
# wrangler: eget node_modules om det finns, annars Cafe Tycoons (samma wrangler 4). npm install här hängde 15 dec.
if [ -x node_modules/.bin/wrangler ]; then WR="npx wrangler"; else WR="node /d/GamesProjects/cafe-tycoon/server/node_modules/wrangler/bin/wrangler.js"; fi
export CLOUDFLARE_ACCOUNT_ID="$($WR whoami 2>/dev/null | grep -oE '[0-9a-f]{32}' | head -1)"
$WR deploy 2>&1 | grep -vE "^\s*$" | tail -8
if [ "${1:-}" = "--secrets" ]; then
  tr -d '\r' < /c/Users/palss/Downloads/AuthKey_LSUKCX663J.p8 | $WR secret put APNS_KEY > /dev/null && echo "APNS_KEY satt"
  TESTFIL=/c/Users/palss/.secrets/dinotycoon-test.txt
  [ -s "$TESTFIL" ] || node -e "process.stdout.write(require('crypto').randomBytes(24).toString('hex'))" > "$TESTFIL"
  tr -d '\r\n ' < "$TESTFIL" | $WR secret put TEST_NYCKEL > /dev/null && echo "TEST_NYCKEL satt"
fi
echo "---"; curl -s https://dinotycoon.8bitcat.io/ || true; echo
