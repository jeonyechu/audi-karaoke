# 연산동 아우디 노래방

부산 연제구 연산동 아우디 노래방(연산역 12번 출구 도보 5분 · 우성빌딩 1층)의 공식 안내 정적 웹사이트입니다.

- 라이브 주소: https://jeonyechu.github.io/audi-karaoke/
- 호스팅: GitHub Pages (main 브랜치 루트, 빌드 과정 없는 정적 HTML/CSS/JS)

## 폴더 구성

```text
index.html              한국어 (/)
en/index.html           English (/en/)
ja/index.html           日本語 (/ja/)
zh/index.html           中文 (/zh/)
404.html                오류 페이지 (GitHub Pages에서 HTTP 404로 서빙)
assets/css/audi.css     공통 스타일
assets/js/audi.js       언어 전환·번호 복사·라이트박스·방문후기 접수·승인 후기 렌더링·클릭 추적
assets/images/          매장 사진·로고 (webp)
data/reviews.json       Google 지도 후기 및 최초 이관 전 단골 후기
sitemap.xml             4개 언어 URL + hreflang
robots.txt              크롤링 허용 + 사이트맵 위치
.nojekyll               Jekyll 처리 방지용 빈 파일
```

## 수정할 때

- 표시되는 내용(전화번호·영업시간·주소·요금·FAQ 등)은 4개 언어 HTML에 각각 들어 있으므로 함께 고치세요.
- 이 사이트는 `https://jeonyechu.github.io/audi-karaoke/` 하위 경로에서 열립니다. 내부 이미지·스타일·스크립트 경로는 상대경로(`assets/...`, `../assets/...`)를 유지하세요. 루트 기준 절대경로(`/assets/...`)를 쓰면 404가 납니다.
- `404.html`은 어느 깊이의 잘못된 주소에서도 열리므로 `/audi-karaoke/...` 절대경로를 사용합니다.
- `main` 브랜치에 푸시하면 1~2분 안에 자동 반영됩니다.

## 커스텀 도메인 연결

저장소 Settings → Pages → Custom domain에 도메인을 입력하고, DNS에 `CNAME` 레코드(`www` 등 → `jeonyechu.github.io`)를 설정한 뒤 `Enforce HTTPS`를 켭니다. 연결 후 `index.html`(4개 언어)의 canonical·og:url·hreflang·JSON-LD URL, `sitemap.xml`, `robots.txt`, `404.html`의 `/audi-karaoke/` 경로를 새 도메인에 맞게 바꿉니다.

## 문의

- 예약: 010-4873-5070
- 매장: 051-867-5233


## 방문후기 전용 관리자

검토 브랜치에서는 Worker 주소를 설정하기 전까지 기존 단골 후기만 표시하고 접수 양식과 관리자 링크를 숨깁니다. 기존 Google 후기 영역은 독립적으로 유지합니다. 고객 브라우저에 저장된 과거 초안은 읽거나 전송하지 않습니다.

### 본인 컴퓨터에서 실제 연결

Node.js 24, npm, Bash가 있는 본인 PC에서 저장소 루트로 이동합니다. Cloudflare 무료 계정에서 workers.dev가 활성화되어 있어야 합니다. 이전 관리자 패키지나 GitHub 토큰을 사용하지 않습니다.

```bash
npx wrangler@4.177.0 login
bash worker/setup.sh
```

브라우저에서 Cloudflare 계정을 승인하세요. D1 ID 확인과 dry-run 후 검토용 배포에 동의할 때만 audi-manager를 입력합니다. 같은 이름으로 다른 서비스가 있으면 중단하세요. 기존 audi-admin DB에 새 테이블과 인덱스를 추가하고 기존 단골 후기 6건은 한 번만 가져옵니다. sessions와 attempts는 유지합니다. Worker는 audi-manager 한 곳으로만 배포합니다. Pages와 Git은 변경하지 않습니다.

숨김 입력에 공백 없는 새 무작위 비밀번호 20~256자를 두 번 입력합니다. PASSWORD_HASH만 Worker Secret으로 등록됩니다. 별도 GitHub 키는 필요 없습니다. 단독으로 password.mjs를 실행하거나 입력값을 공유하지 마세요. 재설정 시 같은 스크립트로 비밀번호를 교체하면 기존 로그인은 만료됩니다.

스크립트는 로그인, 비공개 점검용 접수, 대기 목록 확인, 공개 API 차단, 점검 데이터 삭제, 로그아웃을 검사합니다. 통신 오류 시 '연결 점검'이 남으면 승인하지 말고 삭제하세요. 성공하면 로컬 assets/js/audi.js에 공개 Worker 주소가 설정되고 data/reviews.json에서는 이미 이관된 단골 사본만 제외합니다. 이전 공개 Git 기록은 유지됩니다. 주소만 개발자에게 전달해 원본 작업 브랜치에도 같은 설정을 적용하세요. 이때 node worker/connect.mjs https://audi-manager.본인하위도메인.workers.dev 를 사용합니다. 실제 연결을 확인하기 전에는 실행하지 마세요.

로컬 검토는 저장소 루트에서 python3 -m http.server 8764 --bind 127.0.0.1 실행 후 http://127.0.0.1:8764/ 에서 진행합니다. 실제 원격 DB를 쓰므로 테스트 후기를 공개하지 마세요. Worker의 /admin/에서 관리하며 공개 승인 또는 비공개 후 홈페이지를 새로고침하면 반영됩니다. 공개 목록은 최신 100개, 관리자 목록은 상태별 20개씩입니다.

### 운영 및 테스트

- 접수 시 동의를 확인하고 IP별 1시간 4회, 동일 본문 24시간 중복 제한을 적용합니다. URL과 HTML, 자동입력용 숨김 필드를 검사합니다. 자동화 차단을 보장하지는 않습니다.
- 관리자 세션은 Worker 도메인의 Secure, HttpOnly, SameSite=Strict 쿠키를 사용합니다. 30분 동안 인증 요청이 없으면 만료됩니다. 로그인 실패는 IP당 15분 5회로 제한합니다.
- 무료 플랜의 CPU, D1 쿼리, 요청량을 확인합니다. 한도 초과 시 유료 전환 없이 중단합니다. 홈페이지 도메인을 변경하면 worker/wrangler.toml의 SITE도 갱신합니다.
- 로컬 통합 검증은 Wrangler 4, Chromium 및 Python Playwright 설치 후 python3 tests/reviews.py 로 실행합니다. 이관 전 원본 6건을 사용하는 브랜치 기준입니다. 임시 D1과 임시 비밀번호를 사용합니다.
