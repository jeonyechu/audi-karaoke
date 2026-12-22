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
assets/js/audi.js       언어 전환·번호 복사·라이트박스·후기 초안·실후기 렌더링·클릭 추적
assets/images/          매장 사진·로고 (webp)
data/reviews.json       실제 Google Maps 후기 데이터 (정적 HTML은 fetch 실패 시 폴백)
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
