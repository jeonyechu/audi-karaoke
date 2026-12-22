# 아우디 관리자 연결 및 검토

운영 Pages는 main 루트에서 배포됩니다. feature/audi-admin은 공개 작업 브랜치입니다. 테스트 중에도 개인정보, 비공개 초안, 동의 증빙을 올리지 마세요. 삭제한 데이터와 사진도 Git 기록에 남습니다. Google 후기와 단골 후기는 data/reviews.json에 함께 있으며 관리자가 쓰는 부분은 regularReviews입니다. 기존 기기별 후기 초안은 서버로 수집하지 않습니다.

## 계정 소유자가 직접 할 일

1. [Cloudflare](https://dash.cloudflare.com/)에서 무료 Workers 계정과 workers.dev 하위 도메인을 준비합니다. 무료 플랜을 유지하고 유료 전환은 하지 않습니다. Node.js 24와 Git이 설치된 본인 컴퓨터에서 작업 브랜치를 받고 worker 폴더로 이동합니다.
2. 아래 명령으로 브라우저에서 Cloudflare에 로그인하고 D1 데이터베이스를 만듭니다. 생성 결과의 database_id만 wrangler.toml의 REPLACE_WITH_D1_ID 자리로 옮깁니다. 기존 DB가 있다면 이름과 소유 계정을 먼저 확인하세요.

```bash
git switch feature/audi-admin
git pull --ff-only origin feature/audi-admin
cd worker
npx wrangler@4 login
npx wrangler@4 d1 create audi-admin
# database_id 설정 후
npx wrangler@4 d1 execute audi-admin --remote --file schema.sql
```

3. [GitHub 세분화 토큰](https://github.com/settings/personal-access-tokens/new)을 만듭니다. 소유자는 jeonyechu, 저장소는 audi-karaoke 하나만 선택하고 Contents 읽기·쓰기와 기본 Metadata 읽기만 허용합니다. 만료일을 정합니다. 토큰 자체는 브랜치에 한정되지 않으므로 유출 시 바로 폐기하고 교체하세요. 관리자에게 GitHub 로그인 정보나 토큰을 전달할 필요가 없습니다.
4. 대화에 쓰지 않은 새 무작위 비밀번호를 비밀번호 관리자에 저장합니다. 최소 14자이며 20자 이상을 권장합니다. 아래는 Bash 터미널에서 실행합니다. 비밀번호 원문은 숨김 입력하고 GitHub 토큰은 마지막 명령의 보안 프롬프트에만 입력합니다. 비밀번호와 토큰, 해시를 채팅이나 Git에 붙여넣지 마세요.

```bash
# 검토용 Worker만 배포. BRANCH는 feature/audi-admin 유지.
npx wrangler@4 deploy
read -rs -p '새 관리자 비밀번호 ' pass
echo
verifier=$(printf '%s' "$pass" | node password.mjs) && printf '%s' "$verifier" | npx wrangler@4 secret put PASSWORD_HASH
unset pass verifier
npx wrangler@4 secret put GITHUB_TOKEN
```

비밀번호 변경은 위의 read부터 unset까지 반복합니다. 기존 세션은 무효화됩니다. 토큰 변경은 마지막 명령을 반복합니다. 로그인은 IP당 15분에 실패 5회까지 허용하고, 인증 요청이 30분 동안 없으면 다시 로그인합니다. 세션 토큰은 브라우저 메모리에만 보관합니다. 새로고침 전에 저장하세요.

5. Worker의 공개 HTTPS 주소만 개발자에게 전달하면 됩니다. 끝의 / 없이 admin/config.mjs의 apiOrigin에 설정합니다. 설정 전에는 로그인 요청이 전송되지 않습니다. GitHub Pages와 Worker의 호스트는 다릅니다.

## 검토용 연결

운영 전 검토에는 신뢰하는 로컬 기기에서만 worker/wrangler.toml의 ORIGIN을 http://127.0.0.1:8000 으로 바꿔 검토 Worker를 다시 배포합니다. ORIGIN에는 경로가 없습니다. 저장소 루트에서 python3 -m http.server 8000 --bind 127.0.0.1 실행 후 http://127.0.0.1:8000/admin/ 을 엽니다. 공개 테스트 저장소는 사용하지 않습니다. 원격 저장 후 git pull --ff-only origin feature/audi-admin 으로 사진 등 새 파일을 받아야 로컬에 표시됩니다. 검토가 끝나면 ORIGIN을 원래 설정으로 돌립니다.

- 상단에서 feature/audi-admin 표시를 확인하고 기존 공지 순서를 바꿔 저장합니다. 변경 이력에서 이전 커밋의 복구안을 열고 미리보기 후 저장합니다. 이력은 최근 30건이며 data/site.json 도입 전 커밋은 복구할 수 없습니다. 복구는 관리 대상 내용만 새 커밋으로 저장하며 소스 코드, Google 후기, 기존 사진 파일은 유지합니다.
- 사진은 12MB 이하 JPEG·PNG·WebP를 선택합니다. 브라우저가 최대 1600px WebP로 재인코딩합니다. 사진 한 장의 인코딩 결과가 약 825KB를 넘거나 요청이 3.5MB를 넘으면 크기를 줄이거나 나누어 저장합니다. 원본 사진은 최초 사진으로 되돌립니다.
- 상세 문구와 공지는 하단 언어 선택에서 각각 편집합니다. 공통 영업시간은 월~목, 금·토의 기존 요일 구조를 따릅니다. 주소 문구는 길 안내와 푸터, 요금·주차·서비스는 안내 표에 반영합니다. 실제 이전이나 운영 정책 변경 시 지도 좌표·FAQ·검색 메타데이터·별도 홍보 문구는 추가 검토합니다.
- 편집 전 최신 데이터를 불러옵니다. 열어 둔 사이 다른 사람이 저장했다면 충돌을 알리고 중단합니다. 편집 내용을 별도로 보관한 뒤 새로 로그인합니다. 피클이가 공지와 매장 정보를 직접 수정할 때는 data/site.json도 동기화하세요.
- 무료 Workers의 CPU 한도, D1 용량과 GitHub API 한도를 확인합니다. 특히 실제 계정에서 로그인과 여러 장 저장 시 CPU 초과가 없는지 확인합니다. 실패 시 유료 전환 없이 중단하고 원인을 확인합니다.

## 최종 승인 이후에만

1. 먼저 최신 main과 충돌 여부를 확인하고 승인된 코드와 공개 Worker 주소를 병합합니다. Workers의 ORIGIN은 https://jeonyechu.github.io 로 복원합니다. 실제 관리자 저장을 허용할 때만 wrangler.toml의 [vars] 아래 BRANCH를 main으로 바꾸고 ALLOW_MAIN = "approved"를 추가해 Worker를 다시 배포합니다. 이때부터 관리자가 저장하면 즉시 운영 배포가 시작됩니다. 잠그려면 ALLOW_MAIN을 제거하고 다시 배포합니다.
2. GitHub Pages의 해당 커밋 배포 완료 후 저장소에서 git fetch origin main으로 최신 커밋을 받고 python3 tests/pages.py 커밋전체SHA 를 실행합니다. 이 명령은 운영 파일을 읽기만 합니다. 배포 SHA와 실제 네 언어 HTML, 관리자 모듈, 데이터, 사진이 같은지 비교합니다.
3. 네 언어에서 하단 링크와 로그인, 변경된 콘텐츠, 예약 전화·문자, 지도 및 Google 후기 표시를 확인합니다. 관리자 저장 응답은 GitHub 커밋 성공만 의미합니다. Pages 검증을 마친 후에만 운영 반영을 확정합니다.

## 로컬 회귀 테스트

저장소 루트에서 node tests/manager.mjs 와 python3 tests/browser.py 를 실행합니다. 전자는 Node 24 내장 SQLite와 모의 GitHub, 후자는 Python Playwright와 /usr/bin/chromium, 모의 API를 씁니다. 두 테스트 모두 외부에 저장하지 않습니다.
