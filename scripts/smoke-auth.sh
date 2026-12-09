#!/usr/bin/env bash
# Signed-out check. Usage: scripts/smoke-auth.sh BASE_URL [HOST_HEADER]
#   local:  scripts/smoke-auth.sh http://127.0.0.1:3100 forgehand.example.ts.net
#   public: scripts/smoke-auth.sh https://forgehand.example.ts.net
# Prints PASS or FAIL per check and exits 1 if any check fails. Sends no password.
BASE="${1:?base url}"
HOSTH="${2:-}"
fail=0
req() { # method path expected_code [extra curl args]
  local m=$1 p=$2 want=$3; shift 3
  local args=(-s -o /dev/null -w '%{http_code}' -m 15 -X "$m")
  [ -n "$HOSTH" ] && args+=(-H "Host: $HOSTH")
  local got; got=$(curl "${args[@]}" "$@" "$BASE$p")
  if [ "$got" = "$want" ]; then echo "PASS $m $p -> $got"; else echo "FAIL $m $p -> $got (want $want)"; fail=1; fi
}
req GET / 303
req GET /api/models 401
req GET /api/tasks/1 401
req POST /api/chat 401 -H 'content-type: application/json' -d '{}'
req POST /api/tasks 401 -H 'content-type: application/json' -d '{}'
req GET /health 200
if [ -n "$HOSTH" ]; then
  got=$(curl -s -o /dev/null -w '%{http_code}' -m 15 -H "Host: evil.example.com" "$BASE/")
  if [ "$got" = "403" ]; then echo "PASS wrong Host -> 403"; else echo "FAIL wrong Host -> $got (want 403)"; fail=1; fi
fi
[ $fail = 0 ] && echo "ALL PASS" || echo "SOME CHECKS FAILED: do not publish"
exit $fail
