#!/usr/bin/env bash
# Run on a trusted personal computer. Never supply credentials as arguments.
set +x
set -euo pipefail
umask 077
cd "$(dirname "$0")"
[[ -t 0 ]] || { echo "본인 터미널에서 실행하세요."; exit 1; }
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
w=(npx --yes wrangler@4.177.0)
"${w[@]}" whoami
if ! "${w[@]}" d1 info audi-admin --json | grep -Fq '189e7224-6eed-4a29-9f65-cb6b71e1b559'; then
  echo 'D1 ID 확인 실패. npx wrangler@4.177.0 login 후 계정을 확인하세요.'
  exit 1
fi
grep -Fxq 'name = "audi-manager"' wrangler.toml
grep -Fxq 'database_id = "189e7224-6eed-4a29-9f65-cb6b71e1b559"' wrangler.toml
echo '기존 데이터와 Secret을 유지하면서 D1 스키마만 갱신합니다.'
read -r -p '승인된 운영 마이그레이션에만 audi-admin 입력: ' target
[[ "$target" == audi-admin ]] || exit 1
CONFIRM_D1=audi-admin node migrate.mjs --remote
