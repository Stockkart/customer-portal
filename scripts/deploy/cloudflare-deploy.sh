#!/usr/bin/env bash
# Build the guest ordering app and deploy it to Cloudflare as a static-assets Worker.
#
# Usage:   scripts/deploy/cloudflare-deploy.sh <sha>
#
# Environment:
#   CLOUDFLARE_API_TOKEN   API token with "Workers Scripts: Edit" (secret)
#   CLOUDFLARE_ACCOUNT_ID  Cloudflare account id
#   VITE_API_URL           API base baked into the build (including /api/v1)
#   WEB_URL                public URL of the site (optional; used for the previous sha)
#
# Outputs: deployment_url (Cloudflare dashboard page of the Worker's deployments),
#          version_id     (Worker version id Wrangler reports),
#          previous_sha   (build-sha the site served before, if it could be read)
#
# Must run from the repository root of the commit being deployed, with dependencies installed
# (pnpm install). Wrangler comes from the repo's devDependencies and needs Node.js 22+.
# Steps:
#   1. read what WEB_URL serves now (for the rollback hint in the summary)
#   2. pnpm build with VITE_BUILD_SHA=<sha>, so the page carries the sha
#   3. wrangler deploy (wrangler.jsonc at the repo root; uploads build/client)

# shellcheck source=scripts/deploy/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

SHA=${1:-}
require_sha "$SHA"
require_env CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID VITE_API_URL
require_cmd pnpm curl

[[ -f wrangler.jsonc ]] ||
  die "commit ${SHA} has no wrangler.jsonc: it predates Cloudflare hosting and cannot be deployed there"

export CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
export VITE_BUILD_SHA="$SHA"
export WRANGLER_SEND_METRICS=false

# --- 1. remember what is live now (for the rollback hint) --------------------
PREVIOUS_SHA=""
if [[ -n "${WEB_URL:-}" ]]; then
  http_get "${WEB_URL%/}/"
  if is_2xx; then
    PREVIOUS_SHA=$(build_sha_of "$HTTP_BODY")
  fi
  log "Cloudflare: ${WEB_URL} serves '${PREVIOUS_SHA:-<unknown>}' now"
fi

# --- 2. build ------------------------------------------------------------------
log "Cloudflare: building ${SHA}"
pnpm build >&2
[[ -f build/client/index.html ]] || die "the build did not write build/client/index.html"
[[ -f build/client/_headers ]] || die "build/client/_headers is missing; is public/_headers in the commit?"
WORKER_NAME=$(grep -Eo '"name": *"[^"]*"' wrangler.jsonc | head -1 | sed -E 's/"name": *"([^"]*)"/\1/')
[[ -n "$WORKER_NAME" ]] || die "could not read the Worker name from wrangler.jsonc"

# --- 3. deploy -----------------------------------------------------------------
log "Cloudflare: deploying ${WORKER_NAME}"
DEPLOY_LOG=$(mktemp)
if ! pnpm exec wrangler deploy --message "sha ${SHA} run ${GITHUB_RUN_ID:-local}" 2>&1 |
  tee "$DEPLOY_LOG" >&2; then
  die "wrangler deploy failed (see the log above)"
fi
VERSION_ID=$(grep -Eio 'version id: *[0-9a-f-]+' "$DEPLOY_LOG" | head -1 | sed -E 's/.*: *//' || true)
rm -f "$DEPLOY_LOG"

DEPLOYMENT_URL="https://dash.cloudflare.com/${CLOUDFLARE_ACCOUNT_ID}/workers/services/view/${WORKER_NAME}/production/deployments"
log "Cloudflare: version ${VERSION_ID:-<unknown>} of ${WORKER_NAME} is live"
emit_output deployment_url "$DEPLOYMENT_URL"
emit_output version_id "$VERSION_ID"
emit_output previous_sha "$PREVIOUS_SHA"
