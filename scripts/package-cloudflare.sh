#!/bin/sh
set -eu

if [ "$#" -ne 1 ]; then
  echo "Uso: sh scripts/package-cloudflare.sh /caminho/absoluto/coletum-pages.zip" >&2
  exit 1
fi

case "$1" in
  /*.zip) archive=$1 ;;
  *) echo "Informe um caminho absoluto com extensão .zip." >&2; exit 1 ;;
esac

if [ -e "$archive" ]; then
  echo "O arquivo de destino já existe: $archive" >&2
  exit 1
fi

repo=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
staging=$(mktemp -d)
trap 'rm -rf "$staging"' EXIT

sh "$repo/scripts/build-cloudflare.sh" "$staging/site"
cd "$staging/site"
zip -q -r "$archive" index.html css js assets _worker.js _routes.json -x '*/.DS_Store'
