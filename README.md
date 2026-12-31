# 연산동 아우디 노래방

부산 연제구 연산동 아우디 노래방(연산역 12번 출구 도보 5분 · 우성빌딩 1층)의 공식 안내 정적 웹사이트입니다.

- 라이브 주소: https://jeonyechu.github.io/audi-karaoke/
- 호스팅은 GitHub Pages입니다. main에 푸시하면 GitHub Actions에서 검사 후 공개합니다.

## 폴더 구성

```text
index.html              대표 고객 안내와 공유 썸네일 (/)
men/index.html          남성 고객 안내
women/index.html        여성 고객 안내
group/index.html        일반·혼성 고객 안내
all/index.html          전체 이용 안내
media/                  고객 안내 스타일시트, 이미지와 공유 카드
venue.html              한국어 매장 정보, 방문 후기, 요금 안내
en/index.html           English (/en/)
ja/index.html           日本語 (/ja/)
zh/index.html           中文 (/zh/)
404.html                오류 페이지 (GitHub Pages에서 HTTP 404로 서빙)
assets/css/audi.css     공통 스타일
assets/js/audi.js       언어 전환·라이트박스·방문후기 접수·승인 후기 렌더링·클릭 추적
assets/images/          매장 사진·로고 (webp)
data/reviews.json       Google 지도 후기 및 최초 이관 전 단골 후기
sitemap.xml             4개 언어 URL + hreflang
robots.txt              크롤링 허용 + 사이트맵 위치
.nojekyll               Jekyll 처리 방지용 빈 파일
```

## 수정할 때

- 표시되는 내용(전화번호·영업시간·주소·요금·FAQ 등)은 4개 언어 매장 HTML과 고객 안내 각 페이지에 들어 있으므로 함께 고치세요.
- 이 사이트는 `https://jeonyechu.github.io/audi-karaoke/` 하위 경로에서 열립니다. 내부 이미지·스타일·스크립트 경로는 상대경로(`assets/...`, `../assets/...`)를 유지하세요. 루트 기준 절대경로(`/assets/...`)를 쓰면 404가 납니다.
- `404.html`은 어느 깊이의 잘못된 주소에서도 열리므로 `/audi-karaoke/...` 절대경로를 사용합니다.

## 커스텀 도메인 연결

저장소 Settings → Pages → Custom domain에 도메인을 입력하고, DNS에 `CNAME` 레코드(`www` 등 → `jeonyechu.github.io`)를 설정한 뒤 `Enforce HTTPS`를 켭니다. 연결 후 `index.html`(4개 언어)의 canonical·og:url·hreflang·JSON-LD URL, `sitemap.xml`, `robots.txt`, `404.html`의 `/audi-karaoke/` 경로를 새 도메인에 맞게 바꿉니다.

## 문의와 후기 관리

`inquiry.html`은 기존 주소로 접속하는 사용자를 `inquiry-board.html`로 안내합니다. 언어는 `?lang=ko|en|ja|zh`로 선택합니다. 홈페이지의 후기와 게시판은 각각 `assets/js/audi.js`, `assets/js/inquiry.js`에서 audi-manager를 호출합니다. 관리자 화면은 같은 Worker의 `/admin/`입니다. 관리자 파일을 바꾸면 `node worker/build-wrapper.mjs`로 wrapper.mjs도 갱신합니다.

- 공개 문의 목록에는 닉네임, 작성일, 상태와 조회용 ID만 내려갑니다. 닉네임이 NULL인 구형 문의는 목록에 올리지 않습니다. 비밀번호 검증값이 없는 글은 고객이 열 수 없습니다. 기존 행은 보존합니다.
- 게시글 수신 동의가 명시된 글(wants_board=1)만 답변을 저장할 수 있습니다. 구형 비동의 글의 답변은 DB에 남겨 두되 양쪽 화면에 제공하지 않습니다. 동의와 실제 답변이 모두 있으면 답변 완료, 그 외에 handled이면 처리 완료, 나머지는 접수입니다. 전화·문자 처리 버튼은 발송 기능이 없습니다.
- 관리자가 저장하거나 삭제할 때 조회한 version이 필요합니다. 다른 작업이 먼저 저장되면 409가 발생합니다. 목록을 다시 열어 변경 내용을 비교한 뒤 수정하세요. 삭제된 글은 404입니다.
- 문의 비밀번호는 최소 4자이며 임의 salt와 PBKDF2-SHA256 10만 회를 사용합니다. 조회는 IP별 15분에 15회입니다. 게시글별 세 번째 실패부터 2초, 4초, 8초 순으로 최대 60초를 기다립니다. 차단 요청은 게시글 제한을 연장하지 않습니다. 첫 시도부터 15분 후 또는 성공 시 초기화합니다. 만료 기록은 새 제한 구간이 시작될 때 정리합니다.
- 문의 접수는 IP당 시간당 6회입니다. 같은 요청 키와 같은 내용은 기존 ID를 돌려줍니다. 같은 키로 다른 내용을 보내면 409입니다. 이전 클라이언트에는 서버가 키를 할당합니다. 닉네임·본문·연락처·연락 방식이 같은 새 요청은 2분 동안 제한합니다. 숨은 입력란을 채운 요청은 거절합니다. 후기 등록과 수정은 다른 후기 중 최근 24시간에 생성된 동일 정규화 본문을 차단합니다.
- 운영 SITE는 GitHub Pages 출처로 유지합니다. localhost는 로컬 Wrangler에서만 SITE로 지정합니다. 관리자 요청은 Worker 자체 출처에서만 보냅니다. 비밀번호, 해시, 전화번호, 요청 본문을 로그나 Git에 남기지 마세요. D1 백업도 개인정보로 보호하세요.

## 문의 보관

문의가 처음 처리 완료되거나 게시글 답변이 저장된 시점부터 90일이 지난 문의는 매일 UTC 03:17에 자동 삭제합니다. 미처리 문의와 완료 시점을 알 수 없는 문의는 삭제하지 않습니다. 기존 완료 문의는 마이그레이션 시 마지막 수정 시각을 완료 시각으로 사용합니다. 이후 답변 수정은 완료 시각을 연장하지 않습니다. retention_hold=1인 행은 자동 삭제에서 제외됩니다. 관리자 목록은 전화번호를 반환하지 않으며, 연락처 보기 버튼을 눌렀을 때만 인증된 요청으로 조회합니다.

## 로컬 검증

Node.js 22.19 이상 또는 24 LTS, Wrangler 4.177.0, Python 3, Playwright와 Chromium을 사용합니다. 저장소 루트에서 순서대로 실행합니다. 통합 테스트는 127.0.0.1의 8764, 8765 포트와 임시 DB를 사용합니다. 두 포트가 비어 있는지 먼저 확인하세요.

```sh
node worker/test-inquiries.mjs
node worker/test-review-fixes.mjs
python3 tests/migration.py
python3 tests/reviews.py
python3 tests/layout.py
```

단독 로컬 설치는 `WRANGLER=wrangler node worker/migrate.mjs --local "$(mktemp -d)"`로 실행합니다. tests/reviews.py가 임시 Secret을 만들고 verify.mjs를 호출합니다. verify는 로컬 전용이며 점검용 대기 후기를 등록하고 삭제합니다. 레이아웃 테스트는 외부 연결을 차단하고 정적 배포 파일을 검사합니다.

## 승인 후 운영 반영

1. 최신 main을 비교하고 Cloudflare의 대상 계정, audi-admin 바인딩과 복구 지점 또는 안전한 백업을 확인합니다. 작업자는 한 명만 진행합니다.
2. 승인된 터미널에서 `bash worker/setup.sh`를 실행합니다. D1 ID를 확인하고 명시적 확인 후 스키마만 적용합니다. PRAGMA로 빠진 컬럼만 추가하고 인덱스를 생성합니다. 중단되면 원인을 확인한 뒤 재실행합니다. 후기 이관, 비밀번호 설정, Worker 배포는 포함하지 않습니다. 개별 SQL을 순서 없이 실행하지 마세요.
3. worker 폴더에서 audi-manager와 기존 PASSWORD_HASH 등록 여부를 확인한 후 `npx wrangler@4.177.0 deploy --keep-vars`로 배포합니다. 기존 관리자 탭은 새로고침합니다. 이전 버전에는 수정용 version이 없으므로 새 화면이 필요합니다.
4. GitHub Settings → Pages → Source를 GitHub Actions로 전환합니다. 승인한 변경이 main에 들어가면 .github/workflows/pages.yml이 scripts/build-pages.sh로 새 _site를 만들고 그 디렉터리만 배포합니다. 새 공개 파일은 허용 목록에 추가합니다. 기존 _site가 있으면 새 출력 경로를 지정하세요.
5. Actions 성공 후 기존 주소와 4개 언어, 이미지, 문의 목록, 후기 표시를 읽기 전용으로 확인합니다. /audi-karaoke/worker/api.mjs, /audi-karaoke/tests/reviews.py, /audi-karaoke/README.md가 HTTP 404인지 확인합니다. 공개 저장소에서는 여전히 소스와 Git 이력을 읽을 수 있습니다.
6. 문제 발생 시 이전 Worker와 Pages 아티팩트로 복구합니다. 추가한 DB 컬럼은 유지합니다. 데이터 복구는 신규 접수 유실 위험을 검토한 뒤 별도 승인으로 진행합니다.

관리자 정적 자산은 Worker wrapper에 포함됩니다. worker/public/_headers는 현재 배포에서 사용되지 않으며 실제 보안 헤더는 worker/wrapper.mjs가 설정합니다.

문의 작성자는 게시판에서 글을 선택하고 비밀번호로 연 뒤 내 문의 삭제를 누를 수 있습니다. 비밀번호를 다시 입력하면 문의와 연락처가 영구 삭제됩니다. 조회와 삭제는 동일한 시도 제한을 사용합니다.

문의 작성자는 글을 열고 수정하기를 선택해 닉네임과 본문을 변경할 수 있습니다. 저장 시 비밀번호를 다시 확인합니다. 기존 답변과 연락 방법, 완료 시각은 유지됩니다.
