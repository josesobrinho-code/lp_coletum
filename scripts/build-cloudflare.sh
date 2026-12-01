#!/bin/sh
set -eu

repo=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
destination=${1:-dist}
mkdir -- "$destination"

cp -R "$repo/index.html" "$repo/css" "$repo/js" "$repo/assets" "$destination/"
cp "$repo/api/qualificacao.mjs" "$destination/_worker.js"
cat > "$destination/_routes.json" <<'JSON'
{
  "version": 1,
  "include": ["/api/qualificacao"],
  "exclude": []
}
JSON
