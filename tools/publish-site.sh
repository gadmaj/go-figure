#!/usr/bin/env bash
# Replace the gh-pages branch with a fresh build of the gallery.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run -s site
commit=$(git rev-parse --short HEAD)
export GIT_INDEX_FILE=$(mktemp -u)
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git --work-tree=site-dist add -A -f .
tree=$(git write-tree)
unset GIT_INDEX_FILE
git push -f origin "$(git commit-tree "$tree" -m "Gallery built from $commit"):refs/heads/gh-pages"
