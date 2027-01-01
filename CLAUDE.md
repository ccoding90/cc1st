# CLAUDE.md — CCGG (cc1st.pages.dev)

## 사이트 개요
- **CCGG**: 무료 심리테스트 사이트 (MBTI, 연애·성격 테스트, 블로그, 게시판, 웹소설, 미니게임)
- 주소: https://cc1st.pages.dev
- 스택: React 19 + React Router 7 (SPA) · Vite 6 · Firebase Firestore · Kakao JS SDK
- 과거 개발 환경: Firebase Studio (`.idx/`, `blueprint.md`는 그때의 흔적)

## 배포 구조
- `main` 브랜치에 push → **Cloudflare Pages가 자동 빌드·배포** (`npm run build` → `dist/`)
- 주소마다 빌드 때 만든 HTML(`dist/<경로>.html`)이 응답한다. 없는 주소는 `404.html`(상태 404). `public/_redirects`에 `/* /index.html 200`을 다시 넣지 말 것 (없는 주소가 모두 홈 화면으로 보임)
- `firebase.json`은 남아 있지만 Firebase Hosting은 쓰지 않음
- 환경변수(`VITE_FIREBASE_*`, `VITE_KAKAO_JS_KEY`)는 Cloudflare Pages 설정에 있음. 로컬은 `.env.example`을 복사해 `.env`로 사용 (`.env`는 커밋 금지)

## 로컬 실행
```
npm ci
npm start          # http://localhost:5173
npm run build      # 배포와 같은 빌드 확인
```
- `.env`가 없으면 Firestore 기능(게시판·웹소설·게임 랭킹)과 카카오 공유는 로컬에서 동작하지 않음. 테스트·커피내기 게임은 동작함

## 폴더 구조
| 위치 | 역할 |
|---|---|
| `index.html` | 진입점. 기본 SEO/OG 태그, **AdSense**, 카카오 SDK, JSON-LD |
| `src/App.jsx` | 상단 메뉴, 전체 라우트, 푸터 |
| `src/components/*Test.jsx` | 심리테스트 (테스트 1개 = 파일 1개) |
| `src/components/ShareButtons.jsx` | 결과 공유 버튼 (카카오 / 링크 복사) |
| `src/components/HomePage.jsx` | 홈(`/`). 이달의 테스트·새 글·게임이 데이터에서 자동으로 바뀜. 맨 위 대표 게임·테스트는 `FEATURED`에서 바꿈 |
| `src/data/testCatalog.js`, `gameCatalog.js` | 전체 테스트·게임 목록과 화면 아래 안내 글(결과 읽는 법, 질문, 이어 읽을 글) |
| `src/data/scoring.js` | 테스트 채점(`pickTopType`). 유형마다 나오는 횟수가 달라도 공평하게 계산 |
| `src/data/monthlyTests.js` | "이달의 테스트"(`/trending`) 목록 데이터 |
| `src/data/insightPosts.js`, `blogPosts.js`, `guidePosts.js` | 인사이트·MBTI·가이드 글 데이터 (글 1개 = 주소 1개, `/insight/<id>`, `/blog/<id>`, `/guide/<id>`) |
| `src/components/ArticleBlog.jsx` | 글 목록·본문 공통 화면 |
| `src/data/adConfig.js`, `src/components/AdSlot.jsx` | 애드센스 광고 자리 설정과 컴포넌트 |
| `src/components/TrendingTests.jsx` | 이달의 테스트와 전체 테스트 목록 (`/trending`) |
| `src/components/GameHub.jsx` 외 `*Game.jsx` | 게임 허브와 각 게임 |
| `src/components/coffee/` | 커피내기 공통 로직 (`games.js`에 게임 등록) |
| `src/components/stonemon/`, `threejo/` | 대형 게임 엔진 |
| `src/components/stonemon2/` | 스톤몬스터2 (`/stone-monster-2`). `config.js` 지명, `species.js` 도감 150종(한 줄 추가로 신규 등록), `stages.js` 맵, `sim.js` 이동 규칙, `battle.js` 능력치·포식, `arena.js` 실시간 대결 규칙(배틀로얄·일대일·피하기), `ults.js` 스톤몬별 필살기 150종(도감에 추가하면 여기도 한 줄), `ultart.js` 필살기 그림, `race.js` 달리기 대결, `fightview.js` 대결 화면, `story.js` 대본·기억 조각, `scenery.js` 배경, `terrain.js` 땅, `cast.js` 인물, `pics.js` 장면 그림, `light.js` 빛, `draw.js`·`art.js` 도트 그림, `game.js` 화면·입력 |
| `src/firebase.js` | Firestore 초기화 |
| `public/` | 정적 파일: `ads.txt`, `robots.txt`, `sitemap.xml`, `_redirects`, `coffee-bet/*/index.html`(단독 게임 페이지) |
| `style.css` | 전역 스타일 (테스트 화면은 `.mbti-wrapper` 계열 클래스) |
| `tools/stonemon/` | 스프라이트 제작용 Python 스크립트 (배포와 무관) |

## 새 심리테스트 추가 방법
1. 기존 테스트 하나(예: `DatingStyleTest.jsx`, `BoredomTest.jsx`)를 복사해 `src/components/<이름>Test.jsx` 생성
   - 구조 유지: `QUESTIONS` 배열 → 결과 배열 → `started / currentQuestion / showResult` 상태로 시작→문항→결과
   - 결과 계산은 `pickTopType(점수, QUESTIONS, 마지막 답)`을 쓴다 (가장 많이 고른 유형을 그냥 고르면 절대 안 나오는 결과가 생길 수 있음)
   - 제목은 `seoMeta.js`에서 자동으로 바뀌므로 `document.title`을 쓰지 않는다
   - 결과 화면에 `<ShareButtons shareText=... shareUrl=... testTitle=... />`
   - 맨 끝에 `{showResult && <AdSlot place="result" />}` (문항 화면에는 광고를 넣지 않음)
2. `src/App.jsx`의 `TEST_ROUTES`에 `['/<slug>', 새Test]` 추가 (`page(() => import(...))`로 불러옴)
   - `src/data/testCatalog.js`에도 한 항목 추가 (홈·목록 카드와 테스트 아래 안내 글)
3. `src/data/monthlyTests.js`의 해당 월(`'YYYY-MM'` 키, 없으면 맨 위에 새로 추가)에 카드 추가: `id, title, description, emoji, tags, path, isAvailable, isNew, searchRank`
4. `src/data/seoMeta.js`에 `'/<slug>': ['<제목> | CCGG', '<설명>']` 추가 (주소별 title·canonical·OG의 원본)
5. `public/sitemap.xml`에 새 URL 추가
6. `npm start`로 문항 진행·결과·공유 버튼 확인, `npm run build` 통과 확인

## SEO 구조
- `src/data/seoMeta.js`: 페이지별 title·description 목록
- 빌드 시 `vite.config.js`의 `seoPages` 플러그인이 `dist/<경로>.html`을 만들어 canonical·OG 태그를 페이지별로 넣음 (Cloudflare Pages가 `/mbti` 요청에 `mbti.html`을 응답)
- 화면 이동 시 `App.jsx`의 `SeoManager`가 같은 값으로 제목·메타를 갱신
- 공유 이미지: `public/og-image.png` (원본 `tools/og-image/og-image.html`)

- 모든 페이지는 빌드 때 화면을 미리 그려(`src/prerender.jsx`) HTML에 넣는다. 그래서 컴포넌트가 처음 그려질 때 `window`·`localStorage`·현재 시각에 따라 달라지는 내용을 쓰면 안 된다 (`useEffect` 안에서 쓸 것)
- `/novel`·`/board`는 글이 거의 없어 검색 제외(noindex) 상태. 글이 쌓이면 `vite.config.js`의 `NOINDEX`에서 빼고 `sitemap.xml`에 추가
- 글은 `sitemap.xml`에도 글 주소가 자동으로 추가됨. 새 글은 데이터 파일 맨 위에 추가만 하면 됨 (`id`는 겹치지 않게, 발행 후 변경 금지)

## 글 쓰는 기준
- 본문 문법: 빈 줄로 문단, `## 소제목`, `- 목록`, `1. 순서`, `> 강조`, `| 표 |` (`articleHtml.js`)
- 연구·통계는 원문을 확인한 것만 쓰고 `refs`에 출처를 적는다. 확인하지 못한 숫자는 쓰지 않는다
- 고치면 `updated` 날짜를 적는다. 이어서 해 볼 테스트·게임은 `cta`에 주소로 적는다
- 없는 후기, 방문자 수, 전문가 자격을 지어내지 않는다. 1,500자보다 짧은 글은 올리지 않는다

## 광고 (Google AdSense)
- 광고 자리: 글 본문 중간·끝(`article`), 심리테스트 결과 카드 아래(`result`)
- `src/data/adConfig.js`의 `AD_SLOTS`에 애드센스 광고 단위 번호가 들어 있음 (비우면 자리가 그려지지 않음). 여백과 "광고" 표시는 광고가 실제로 채워졌을 때만 보임
- 넣지 않는 곳: 게임, 테스트 문항, 게시판·웹소설, 연예인 이상형 테스트, 소개·개인정보처리방침·문의·404
- 애드센스의 '자동 광고'는 끈 상태를 전제로 함 (켜면 게임 화면에도 광고가 끼어들 수 있음)

## 커피내기 게임 (/coffee-bet)
- 목록: `CoffeeBetGame.jsx` → 개별: `/coffee-bet/:gameId` → `CoffeeGamePage.jsx` (설정 → 플레이 → 결과 공통 포맷)
- React 캔버스 게임은 `src/components/coffee/games.js`의 `COFFEE_GAMES`에 등록 (`create(players, env, opts)` 규격)
- 단독 HTML 게임은 `public/coffee-bet/<id>/index.html`로 만들고 `COFFEE_GAMES`에 `href`로 등록
- 참가자 명단·음소거는 localStorage 공유 (`coffee/players.js`)
- 모바일 한 손 조작 기준. 디자인 톤: 배경 `#fdfbf7`, 진한 갈색 `#3e2723`, Noto Sans KR

## QR 진검승부 (/coffee-bet/qr) — 폰 실시간 멀티플레이
- `QrDuelGame.jsx`: `?host=코드` → 호스트(PC 전광판, `qrduel/Host.jsx`), `?room=코드` → 참가자 폰(`qrduel/Player.jsx`), 없으면 방 만들기·코드 입력
- 실시간 통신은 Firestore `qrduel_rooms/{코드}`(호스트만 씀) + `players/{id}`(참가자가 자기 문서만 씀). 결과 판정은 호스트가 한 번 계산해 저장
- 미니게임 10종 규칙·판정·문제 생성(시드)은 `qrduel/logic.js`, 폰 화면은 `qrduel/MiniPlay.jsx`(3종)·`MiniGames2.jsx`(7종). 문제·배치는 같은 seed라 전원 동일
- 방장 권한: 방을 만든 기기의 localStorage에만 방장 열쇠(`hostKey`)가 있음. 열쇠 없는 기기가 `?host=` 주소로 오면 참가자 화면으로 전환 (시작·결과 확정은 방장만)
- 방장도 호스트 화면에서 "🙋 나도 참가"로 같은 기기에서 함께 플레이 가능 (게임 중엔 폰 화면, 끝나면 전광판으로 복귀)
- 로컬 테스트: Firestore 에뮬레이터(`firebase emulators:start --only firestore`) + `.env`에 `VITE_FIRESTORE_EMULATOR=127.0.0.1:8080`

## 작업 규칙
- **기존 디자인과 톤 유지**: 새 화면은 비슷한 기존 화면을 복사해서 시작하고, 색·폰트·말투(친근한 존댓말, 이모지)를 맞출 것
- **AdSense 코드는 삭제·이동 금지**: `index.html`의 `adsbygoogle.js` 스크립트, `google-adsense-account` 메타 태그, `public/ads.txt`. 광고를 추가·변경할 때는 먼저 제안하고 승인을 받을 것
- **수정 후 로컬에서 동작 확인**: `npm start`로 바뀐 화면을 직접 확인하고 `npm run build`가 통과해야 완료
- **commit 메시지는 한글로 짧게** (예: `연애 스타일 테스트 추가`)
- **push는 사용자 승인 뒤에만**: commit까지는 해도 되지만, push하기 전에 변경 요약을 보여주고 승인을 받을 것 (push = 즉시 실서비스 배포)
- `.env`, 비밀 키는 커밋하지 않음
