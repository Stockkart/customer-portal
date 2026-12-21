#!/usr/bin/env bash
# Prove that the site is serving a given commit.
#
# Usage:   scripts/deploy/verify-frontend.sh <base-url> <sha> [timeout-minutes]
#
# Passes when, within the timeout, GET <base>/ returns 200 and the HTML contains
#   <meta name="build-sha" content="<sha>">
# (rendered by app/root.tsx from VITE_BUILD_SHA at build time).

# shellcheck source=scripts/deploy/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

BASE=${1:-}
SHA=${2:-}
TIMEOUT_MIN=${3:-5}
[[ -n "$BASE" ]] || die "usage: verify-frontend.sh <base-url> <sha> [timeout-minutes]"
require_sha "$SHA"
require_cmd curl
BASE=${BASE%/}

LAST_REASON=""
serving_sha() {
  http_get "${BASE}/"
  if ! is_2xx; then
    LAST_REASON="GET ${BASE}/ returned HTTP ${HTTP_STATUS}"
    return 1
  fi
  local seen
  seen=$(build_sha_of "$HTTP_BODY")
  if [[ "$seen" == "$SHA" ]]; then
    return 0
  fi
  LAST_REASON="page serves build-sha '${seen:-<missing>}', expected '${SHA}'"
  return 1
}

log "verify: waiting up to ${TIMEOUT_MIN}m for ${BASE} to serve ${SHA}"
poll 10 "$TIMEOUT_MIN" serving_sha || die "verification failed after ${TIMEOUT_MIN}m: ${LAST_REASON}"
log "verify: ${BASE} is live on ${SHA}"
emit_output verified_sha "$SHA"
