# 차근차근 장례 후 할 일

돌아가신 날짜로 사망신고·안심상속·상속포기·상속세·취득세·자동차 이전·보험금·유족연금 마감일을 계산하는 정적 웹앱.

- 주소: https://chakeun.gudwnslaaa.workers.dev
- 배포: Cloudflare Workers 정적 자산(스크립트 없음). main에 푸시하면 Workers Builds가 자동 배포 (수동: `npx wrangler deploy`)
- 구조
  - `index.html` 계산기(모든 기능이 이 파일 하나)
  - `guide/<주제>/index.html` 가이드 글 6편, `guide/index.html` 목록
  - `about.html`, `privacy.html`, `404.html`
  - `assets/site.css` 가이드·안내 페이지 공용 스타일
  - `src/og-image.svg` → `og-image.png` (1200×630), `src/favicon.svg`
  - `robots.txt`, `sitemap.xml`

## 검색엔진 소유 확인
- 메타태그 방식: `index.html` `<head>`의 주석 처리된 `google-site-verification` / `naver-site-verification` 줄 주석을 풀고 코드 입력
- 파일 방식: 받은 파일(`googleXXXX.html`, `naverXXXX.html`)을 저장소 맨 위 폴더에 그대로 넣고 배포

## 도메인을 연결할 때
`https://chakeun.gudwnslaaa.workers.dev` 를 새 도메인으로 모두 바꾸기(index.html, guide/, about/privacy, sitemap.xml, robots.txt) + `wrangler.jsonc`에 routes 추가.
