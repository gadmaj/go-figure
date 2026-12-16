#!/usr/bin/env bash
# Replace the gh-pages branch with a fresh build of the gallery.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run -s site
commit=$(git rev-parse --short HEAD)
index=$(mktemp -u)
trap 'rm -f "$index"' EXIT
GIT_INDEX_FILE=$index git --work-tree=site-dist add -A -f .
tree=$(GIT_INDEX_FILE=$index git write-tree)
git push -f origin "$(git commit-tree "$tree" -m "Gallery built from $commit"):refs/heads/gh-pages"
