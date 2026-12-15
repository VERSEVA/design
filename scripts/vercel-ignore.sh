#!/usr/bin/env bash
# Last-Line Cloud Guard: Vercel Ignored Build Step
# Copy to `scripts/vercel-ignore.sh` in any owned repo and wire in `vercel.json`:
#   {
#     "ignoreCommand": "bash scripts/vercel-ignore.sh"
#   }
#
# CRITICAL VERCEL EXIT-CODE SEMANTICS (do NOT invert!):
#   exit 0 -> SKIP the Vercel cloud build (0 build minutes burned)
#   exit 1 -> RUN  the Vercel cloud build
#
# Rules:
#   1. `main` and `staging`: ALWAYS BUILD (exit 1), UNLESS:
#      - commit message contains `[skip vercel]`, OR
#      - only markdown/docs/ops files changed (`git diff --quiet HEAD^ HEAD -- . ':!*.md' ':!docs/' ':!ops/'`).
#   2. Any other branch (feature/fix/chore): SKIP (exit 0), UNLESS:
#      - commit message explicitly contains `[vercel-preview]` (opt-in cloud preview).
#      For local visual previews without burning Vercel cloud builds, run `scripts/prebuilt-preview.sh`.

set -euo pipefail

BRANCH="${VERCEL_GIT_COMMIT_REF:-$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "")}"
COMMIT_MSG="${VERCEL_GIT_COMMIT_MESSAGE:-$(git log -1 --pretty=%B 2>/dev/null || echo "")}"

has_tag() {
  printf '%s' "$COMMIT_MSG" | grep -qiF "$1"
}

if has_tag "[skip vercel]"; then
  echo "[vercel-ignore] SKIP (exit 0): commit message contains [skip vercel] on branch '${BRANCH}'."
  exit 0
fi

if [[ "$BRANCH" == "main" || "$BRANCH" == "staging" ]]; then
  if git rev-parse --verify HEAD^ >/dev/null 2>&1; then
    if git diff --quiet HEAD^ HEAD -- . ':!*.md' ':!docs/' ':!ops/'; then
      echo "[vercel-ignore] SKIP (exit 0): only markdown/docs/ops files changed on '${BRANCH}'."
      exit 0
    fi
  fi

  echo "[vercel-ignore] BUILD (exit 1): deploying coalesced '${BRANCH}' branch."
  exit 1
fi

if has_tag "[vercel-preview]"; then
  echo "[vercel-ignore] BUILD (exit 1): opt-in [vercel-preview] tag found on branch '${BRANCH}'."
  exit 1
fi

echo "[vercel-ignore] SKIP (exit 0): non-release branch '${BRANCH}' blocked by Last-Line Cloud Guard (use prebuilt-preview.sh or add [vercel-preview] to opt in)."
exit 0
