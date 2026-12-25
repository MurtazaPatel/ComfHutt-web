#!/bin/bash
# Starts the local preview: every page from one link, http://crux.localhost:4601/preview-map
# Usage: scripts/preview/start.sh            (from apps/crux; Ctrl+C stops both programs)
#   PREVIEW_DATA=<folder>   stored grades to use when the chat server is down
#   PREVIEW_WORDS=<folder>  the Gujarati sentences of those grades, until the chat server gives them itself
#   AGENT_URL=<address>     the chat server, http://127.0.0.1:4597 unless set
#   AGENT=stub              answer from the stand-in instead, to test errors
#   ACCOUNT_URL=<address>   keep chats, about-me and saved lists on a real server: the same one as AGENT_URL, started by
#                           the backend's scripts/buyer-agent/joined.ts. Unset, they are invented and held in memory.
# Sign-in here is an invented account. No key, no real account, never in a production build.
set -e
cd "$(dirname "$0")/../.."
export PORT="${PORT:-4601}" GATEWAY_PORT="${GATEWAY_PORT:-4602}"
export PREVIEW_DATA="${PREVIEW_DATA:-$HOME/Desktop/cgm21-work/buyer-agent/data}"
export PREVIEW_WORDS="${PREVIEW_WORDS:-$HOME/Desktop/cgm21-work/buyer-agent/preview/words}"
export PREVIEW_SITE="http://crux.localhost:$PORT"
export CRUX_LOCAL_PREVIEW=1 NEXT_TELEMETRY_DISABLED=1 FG1_SITE_LIVE=1
export NEXT_PUBLIC_CRUX_CHAT=1 NEXT_PUBLIC_CRUX_CHAT_TYPED=1 NEXT_PUBLIC_CGM21_ANALYTICS_ENABLED=0
export NEXT_PUBLIC_API_URL="http://127.0.0.1:$GATEWAY_PORT/api"
node scripts/preview/gateway.mjs &
GATEWAY=$!
node_modules/.bin/next dev --port "$PORT" --hostname localhost &
SITE=$!
trap 'trap - EXIT INT TERM; kill $SITE $GATEWAY 2>/dev/null; wait 2>/dev/null' EXIT INT TERM
echo "Preview: $PREVIEW_SITE/preview-map"
wait $SITE
