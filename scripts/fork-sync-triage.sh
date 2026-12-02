#!/usr/bin/env bash
# Report an upstream sync classification as JSON without changing the branch or index.
# Requires Git with merge-tree --write-tree, jq, Node.js 18+, and gh for changed Rune pins.
set -euo pipefail

if [[ $# -ne 0 ]]; then
  echo "Usage: scripts/fork-sync-triage.sh" >&2
  exit 2
fi

cd "$(git rev-parse --show-toplevel)"
git fetch -q upstream dev
git fetch -q --prune origin

fork=$(git rev-parse --verify origin/dev)
upstream=$(git rev-parse --verify upstream/dev)
behind=$(git rev-list --count "$fork..$upstream")
if [[ "$behind" -eq 0 ]]; then
  jq -n --arg fork "$fork" --arg upstream "$upstream" \
    '{class: "noop", fork: $fork, upstream: $upstream, behind: 0}'
  exit 0
fi

preview=$(mktemp)
trap 'rm -f -- "$preview"' EXIT
merge_status=0
git merge-tree --write-tree --name-only --no-messages -z "$fork" "$upstream" >"$preview" || merge_status=$?
if [[ "$merge_status" -gt 1 ]]; then
  exit "$merge_status"
fi

classification=clean
{
  IFS= read -r -d '' tree
  while IFS= read -r -d '' path; do
    case "$path" in
      crates/opencode-ui/src/themes.rs|apps/desktop/assets/*theme*.json|features/settings/*|apps/desktop/src/*/appearance/*|apps/desktop/src/stories/shell/appearance.rs)
        classification=ui-semantic
        ;;
      Cargo.toml|Cargo.lock|README.md|apps/desktop/scripts/package-linux.sh|apps/desktop/src/workspace/lifecycle/launch/boot.rs|apps/desktop/src/workspace/system/export_logs.rs)
        if [[ "$classification" == clean ]]; then classification=mechanical; fi
        ;;
      *)
        if [[ "$classification" != ui-semantic ]]; then classification=rust-semantic; fi
        ;;
    esac
  done
} <"$preview"
conflicts=$(jq -Rs 'split("\u0000")[1:-1]' "$preview")

rune_pins() {
  git show "$1:Cargo.toml" \
    | sed -En '/^[[:space:]]*#/d; s@.*github\.com/anomalyco/rune"[^}]*[[:space:],]rev[[:space:]]*=[[:space:]]*"([^"]+)".*@\1@p' \
    | LC_ALL=C sort -u
}

fork_pin=$(rune_pins "$fork")
upstream_pin=$(rune_pins "$upstream")
rune_behind=null
if [[ ! "$fork_pin" =~ ^[0-9a-f]{40}$ || ! "$upstream_pin" =~ ^[0-9a-f]{40}$ ]]; then
  classification=ui-semantic
elif [[ "$fork_pin" == "$upstream_pin" ]]; then
  rune_behind=0
else
  rune_behind=$(gh api "repos/anomalyco/rune/compare/$fork_pin...$upstream_pin" --jq .behind_by)
  if [[ ! "$rune_behind" =~ ^(0|[1-9][0-9]*)$ ]]; then
    echo "fork-sync-triage: Rune compare did not return a valid behind_by count" >&2
    exit 2
  fi
  if [[ "$rune_behind" != 0 ]]; then classification=ui-semantic; fi
fi

if boundary_log=$(node scripts/guardrails/fork-boundary.mjs --tree "$tree" 2>&1); then
  boundary_passed=true
  boundary_log=
else
  boundary_passed=false
  classification=ui-semantic
fi

hot_paths=$(git diff --name-only -z "$fork...$upstream" -- \
  crates/opencode-ui/src/themes.rs apps/desktop/assets/themes.json apps/desktop/assets/shuvcode-themes.json \
  features/settings/ features/updater/ apps/desktop/src/workspace/servers/sidecar/ \
  crates/opencode-kit/src/client.rs crates/opencode-kit/src/local_service.rs \
  | jq -Rs 'split("\u0000")[:-1]')

jq -n \
  --arg class "$classification" --arg fork "$fork" --arg upstream "$upstream" \
  --arg tree "$tree" --argjson behind "$behind" --argjson conflicts "$conflicts" \
  --arg fork_pin "$fork_pin" --arg upstream_pin "$upstream_pin" --argjson rune_behind "$rune_behind" \
  --argjson boundary_passed "$boundary_passed" --arg boundary_log "$boundary_log" --argjson hot_paths "$hot_paths" \
  '{
    class: $class, fork: $fork, upstream: $upstream, behind: $behind,
    tree: $tree, conflicts: $conflicts, hot_paths: $hot_paths,
    rune: {fork_pin: $fork_pin, upstream_pin: $upstream_pin, behind_by: $rune_behind},
    fork_boundary: {passed: $boundary_passed, errors: ($boundary_log | split("\n") | map(select(length > 0)))}
  }'
