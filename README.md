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
data/reviews.json       Google 지도 후기와 단골 방문후기 (regularReviews)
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


## GitHub에서 단골 후기 관리

저장소 쓰기 권한이 있는 GitHub 계정으로 로그인합니다. 홈페이지 맨 아래 오른쪽 **후기 관리 ↗** 또는 [운영 후기 편집](https://github.com/jeonyechu/audi-karaoke/edit/main/data/reviews.json)을 엽니다. 누구나 링크를 볼 수 있지만 권한 없는 사용자는 운영 파일을 직접 변경할 수 없습니다.

1. **regularReviews** 배열만 편집합니다. 위쪽 reviews, rating, reviewCount 등은 Google 지도 영역에 사용됩니다.
2. 등록하려면 아래 형식으로 항목을 추가합니다. 수정은 해당 값만 바꾸고, 삭제는 해당 중괄호 묶음과 인접한 쉼표 하나를 지웁니다. 배열 순서대로 표시되며 모두 지울 때는 []로 둡니다.
3. 공개에 동의한 닉네임, 실제 별점(정수 1~5)과 후기만 넣습니다. tag와 icon은 선택 사항입니다. 비공개 정보는 삭제해도 Git 기록에 남습니다.
4. GitHub에서 변경 내용을 확인하고 **Commit changes**를 누릅니다. main에 저장되거나 작업 브랜치의 변경이 main으로 병합되면 GitHub Pages가 자동 배포합니다. 검토 중에는 작업 브랜치에만 저장하세요. [배포 기록](https://github.com/jeonyechu/audi-karaoke/actions)에서 완료를 확인하고 네 언어 페이지를 새로고침합니다.

```json
{
  "author": "공개 동의한 닉네임",
  "rating": 5,
  "text": "실제 후기 첫 줄\n두 번째 줄"
}
```

항목 사이에만 쉼표를 넣고 마지막 항목 뒤에는 넣지 않습니다. JSON 문법이 잘못되면 단골 후기 전체가 숨겨집니다. 파일의 History에서 이전 정상 내용을 찾아 수정 커밋을 추가하세요. JavaScript와 JSON을 불러와야 카드가 표시됩니다. 방문자 기기에 저장된 후기 초안은 공개되지 않습니다.
