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
"${w[@]}" deploy --dry-run --name audi-manager
echo 'Cloudflare 대시보드에서 계정과 이름을 확인하세요. 같은 이름의 다른 Worker가 있으면 중단하세요.'
read -r -p 'audi-admin에 후기 테이블을 추가하고 검토용 Worker를 배포하려면 audi-manager 입력: ' target
[[ "$target" == audi-manager ]] || exit 1
tmp=$(mktemp -d)
unset pass again
trap 'unset pass again; rm -f "$tmp/initial.sql" "$tmp/deploy.log"; rmdir "$tmp"' EXIT
node seed.mjs > "$tmp/initial.sql"
"${w[@]}" d1 execute audi-admin --remote --file schema.sql --yes
"${w[@]}" d1 execute audi-admin --remote --file "$tmp/initial.sql" --yes
"${w[@]}" deploy --name audi-manager --keep-vars | tee "$tmp/deploy.log"
url=$(grep -Eo 'https://audi-manager\.[a-z0-9-]+\.workers\.dev' "$tmp/deploy.log" | head -1)
[[ -n "$url" ]] || exit 1
IFS= read -r -s -p '새 관리자 비밀번호 (공백 없는 20~256자): ' pass
echo
IFS= read -r -s -p '비밀번호 확인: ' again
echo
[[ "$pass" == "$again" && "$pass" != *[[:space:]]* ]] || { echo '비밀번호를 확인하세요.'; exit 1; }
printf '%s' "$pass" | node password.mjs | "${w[@]}" secret put PASSWORD_HASH --name audi-manager
printf '%s' "$pass" | node verify.mjs "$url"
unset pass again
node connect.mjs "$url"
