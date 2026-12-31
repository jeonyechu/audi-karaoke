#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
out=${1:-_site}
# Refuse a reused path so stale files cannot enter the artifact.
mkdir "$out"
for f in index.html venue.html {men,women,group,all}/index.html media/audi.css media/*.{jpg,webp} 404.html inquiry.html inquiry-board.html {en,ja,zh}/index.html {en,ja,zh}/{home,men,women,group,all}/index.html robots.txt sitemap.xml data/reviews.json assets/css/{audi,inquiry,guest}.css assets/js/{audi,inquiry}.js assets/images/*.{webp,svg,jpg}; do
  [[ -f "$f" && ! -L "$f" ]]
  install -Dm644 "$f" "$out/$f"
done
