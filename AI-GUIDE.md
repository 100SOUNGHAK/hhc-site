# Happy Home Care (HHC) 웹 프로그램 — AI 협업용 인수인계 문서

> 이 문서를 ChatGPT 등 다른 AI에게 그대로 붙여넣으면, 이 프로젝트의 구조와 규칙을
> 이해한 상태에서 작업을 시작할 수 있습니다. **여기 적힌 규칙을 어기는 수정은
> 실서비스 화면을 깨뜨립니다.** 마지막 갱신: 2027-01-02

---

## 0. ⛔ 작업 시작 전 3초 점검 (가장 사고가 잦은 곳)

1. **도메인** — 코드에 쓰는 기본 주소는 `https://happyhomecare.com.my` 다.
   오래된 사본에는 `hhc-3p8.pages.dev` 가 들어 있다. **옛 주소가 든 파일을 그대로 올리면
   도메인 전환이 그 파일만 되돌아간다.** 산출 직전 반드시 `hhc-3p8` 검색해 확인할 것.
   (단 4장의 「허용목록」 두 곳은 의도적으로 옛 주소를 남겨 둔 것이니 지우지 말 것)
2. **미러 스텁** — 3장 목록의 2~3KB 「길 안내」 파일을 큰 파일로 덮어쓰지 말 것.
3. **`_redirects`** — 지금 내용은 `/  /home  301` 한 줄. 늘리지 말 것.

---

## 1. 프로젝트 개요

- 말레이시아 홈케어 업체 **Happy Home Care** (법인: HAPPY WORKS SERVICES SDN. BHD., 1278908-M)의
  업무·고객용 웹 프로그램 모음.
- **빌드 도구 없음. 파일 하나 = 화면 하나**인 단일 HTML 파일들이다.
  npm, 번들러, 프레임워크(React 등) 절대 도입하지 말 것. 바닐라 HTML+CSS+JS만 사용.
- 저장소: GitHub `100SOUNGHAK/hhc-site` → **Cloudflare Pages** 자동 배포
- **정식 주소: `https://happyhomecare.com.my`** (2026-08-24 전환 완료)
  옛 주소 `https://hhc-3p8.pages.dev` 도 계속 살아 있다 — 기존 발송 링크 보호용, 폐기 금지
- 데이터: **Firebase Firestore** (프로젝트 `happywork-packageplan`) + Firebase Storage(사진·영상)
- 언어: 고객 화면은 **한국어/영어 이중 언어** (`T={ko:{...},en:{...}}` 객체 + `render()` 다시 그리기 방식)
- 연락처: WhatsApp +60 17-247 2774 / 입금계좌 MAY BANK 562179535697 (HAPPY WORKS SERVICES SDN BHD)

## 2. 파일 지도 (역할별)

### 고객용 화면
| 파일 | 역할 |
|---|---|
| `my.html` | 고객 마이페이지 (핵심). **자료는 `/api/my?c=` 에서 받음(2026-11-09)**. 앱형 UI: 흰 상단바·남색 인사카드·납부예정·**상단 고정 빠른메뉴**·회원권잔액/포인트·문서현황 행·하단 4탭. PWA 설치 지원 |
| `hhc-invoice.html` | 인보이스 작성(관리자)+고객 보기(`?view=ID`). Firebase **compat SDK** 사용 (유일). 첨부 사진 기능 있음 |
| `inspect.html` | 고객용 점검보고서 (부위 다이어그램·냉방성능·팝업). 출장·수리·설치·세탁기/건조기 보고서도 여기서 그림(`install.html`·`washer.html` 은 넘겨 줌). 관리자 화면은 inspect-admin |
| `presite.html` | 고객용 **설치 전 현장점검보고서**(type `presite`, 2027-01-02). 점검 결과 + 권장 방식 + 고객이 고를 2가지, 인쇄는 A4 따로 그림. 작성은 inspect-admin 의 「설치 전 점검」 |
| `quote.html` | 고객용 견적서 (`?id=`) |
| `admin.html` | 계약서 작성 + 고객 보기(`?view=ID&mode=all`) + 서비스 이용내역 |
| `coupon.html` | 고객용 상품권 보기 |
| `booking.html` / `request.html` | 예약 신청서 / 서비스 의뢰 요청서 (`request.html?edit=의뢰ID` = 품목 고치기 모드 — 새 의뢰를 만들지 않음, 11장 「최저청구금액 안내」) |
| `mincharge.html` | 최저청구금액 안내 (`/mincharge?r=의뢰ID`) — 고객이 「진행」·「취소」를 고름. 자료는 `/api/mincharge`, 보내기는 의뢰관리 ⋮ (2026-12-27) |
| `home.html` | **현재 홈페이지.** 가격정보 섹션 앵커는 `#pricing` |
| `event.html` | **이달의 이벤트 안내장 (자동).** 관리자 화면 promo-admin에서 공개한 이번 달 프로모션을 그대로 그린다. 고객에게는 항상 `/event` 하나만 보내면 된다. 없으면 상시 혜택 안내 |
| `draw.html` | **🎯 이벤트 룰렛 (2026-12-13).** `/draw` 진행 중 이벤트(링크 참여 = 이름+전화) · `/draw?e=ID&c=고객ID` 마이페이지 고객 참여 · `/draw?w=당첨ID` 당첨 1건 상세(발송 메시지 링크). 당첨은 서버 `functions/api/draw.js` 가 Firestore 트랜잭션으로 정함(수량·1인 횟수 보장). 마이페이지에는 `/api/my` 의 `draws`·`drawEv` 로 참여 카드·당첨 내역이 나온다. 공유 그림 `og-draw.jpg` |
| `event-oct.html` | 10월 한정 특별가 고정 안내장 (보존용). 11월부터는 열면 `event.html`로 넘어간다 |
| `service-info.html` | **예전 홈페이지.** 아직 저장소에 남아 있으나 어디서도 연결하지 않는다. 새 링크를 여기로 걸지 말 것 |
| `membership.html` | 멤버십 패키지 안내장 (영문 og용 `membership-en.html`) |
| `evoucher.html` / `points.html` | 전자상품권 · 적립포인트 안내장 (membership과 같은 구조) |
| `coupon-info.html` | 상품권/할인권 이용약관 |
| `my-en.html`, `request-en.html` | 영문 og 카드용 넘겨주기 페이지 (몇 KB, 실내용은 본 파일로 redirect) |
| `namecard.html` | 전자명함. **QR이 정적 SVG로 박혀 있다** — 4장 참조. 링크 미리보기 og 태그 있음(한국어판) |
| `namecard-en.html` | 전자명함 **영문 og 카드용** 넘겨주기 페이지 (my-en.html 과 같은 구조) |
| `namecard-share-ko.jpg` / `namecard-share-en.jpg` | 전자명함 발송 카드에 쓰는 배너 사진 1200×600 (한/영). **파일명이 바뀌면 카카오 카드에 사진이 안 뜬다** |

### 관리자 화면
| 파일 | 역할 |
|---|---|
| `customer-admin.html` | **총괄 고객관리** (허브). 고객 통합·검색·상세보기·마이페이지 발송(20여 종 메시지 템플릿·카카오톡 카드·WhatsApp)·문서 만들기 버튼 |
| `inspect-admin.html` | 점검보고서 작성 (점검항목·측정 OCR 7세그먼트 판독·문제사진·영상 첨부·자주쓰는 문구) |
| `booking-admin.html` | 예약 관리 (방문 안내 메시지 3종 포함) |
| `schedule.html` | 일정 캘린더 (방문 안내 메시지 3종 포함) |
| `schedule-widget.html` | 일정 위젯 (달력 + 오늘·내일). ☀️ 화면 켜둠(Wake Lock) 버튼 있음 · `?w=1` 초압축 모드 |
| `schedule-list-widget.html` | **일정 리스트 위젯.** 달력 없이 오늘 + 앞으로 2일만 리스트로. 위와 별개 앱 아이콘 |
| `floorplan-admin.html` | **배치도 보관함 (직원앱 「청구 → 배치도」, 2026-12-24).** 보고서와 따로 콘도별 집 배치도를 만들고 고침. 동호수를 더해 두면 그 집의 새 점검·출장·수리·설치 보고서에 자동으로 들어감. 저장 자료는 `floorplans`(5장), 그림·만들기 창은 `hhc-floorplan.js` |
| `draw-admin.html` | **🎯 추첨 이벤트 관리 (직원앱 「추첨 이벤트」 탭, 2026-12-13).** 이벤트(기간·참여 방식 my/link/both·1인 횟수·유효기간·공통 유의사항)와 상품(비중·총수량·혜택·조건·유의사항 한/영) 설정, 당첨 내역에서 왓츠앱·카톡(hhc-kkcard) 안내 발송·사용 처리·당첨 취소. 컬렉션 `draw_events`(서버만 `used` 를 고침) · `draw_wins` · `draw_entries`(중복 참여 막기). 당첨되면 관리자 앱에 푸시 알림 |
| `promo-admin.html` | **월별 프로모션 관리 (직원앱 「이벤트관리」 탭).** 달마다 할인 품목·최소 청구금액·안내문 입력 → 홈페이지 이벤트 영역 · 견적 계산기 · 의뢰신청서 계산기 · 전자명함 이벤트 줄 · `event.html` 에 한꺼번에 반영. 시작일·종료일에 맞춰 자동 노출/종료 |
| `quote-admin.html` / `request-admin.html` / `memo-admin.html` / `coupon-admin.html` / `expense-admin.html` / `review-admin.html` | 견적·의뢰·메모(수리요청)·상품권·지출·리뷰 관리 |
| `staffapp.html` | 직원용 허브 |

### 기타
- `sw.js`, `my-manifest.json`, `manifest*.json`, `schedule-widget-manifest.json`,
  `schedule-list-widget-manifest.json` — PWA 설치 설정 (전부 상대경로 — 도메인 바뀌어도 손댈 필요 없음).
  매니페스트는 미러(하이픈 없는 이름) 사본이 필요 없다 — 사람이 주소를 치는 파일이 아니기 때문
- `r.html` — 단축링크 리다이렉터(`?k=`)
- 링크 미리보기 카드(og 그림·제목) — 짧은 링크는 `functions/r.js`, 바로 주소는 `functions/_middleware.js`. 보고서·안내장·멤버십의 영어 문구는 `_middleware.js` 의 `EN` 표 한 곳(두 파일이 함께 씀) — 영어로 보내는 새 안내장을 만들면 여기에 한 줄 추가. `r.js` 규칙을 바꾸면 보관 주소의 `v=` 숫자를 올릴 것(안 올리면 이미 보낸 링크는 최대 7일간 예전 카드, 2026-12-26)
- `_redirects` — Cloudflare 리다이렉트. 내용은 `/  /home  301` 한 줄만. **함부로 늘리지 말 것**
  (Cloudflare는 파일이 있어도 리다이렉트를 우선하므로 잘못 넣으면 화면이 사라짐)
- `_headers` — 브라우저 캐시 규칙(`/*` 에 `Cache-Control: no-cache`) + **보안 헤더**(2026-11-09 추가:
  frame-ancestors·nosniff·Referrer-Policy·HSTS·Permissions-Policy) + 관리자·고객 개인문서 화면의 `X-Robots-Tag: noindex`.
  올린 파일이 화면에 바로 반영되게 하는 장치다. `_redirects` 와 **다른 파일**이니 헷갈리지 말 것.
  **새 관리자 화면을 만들면 `_headers` 의 noindex 목록에도 추가할 것.** (2026-12-24) Cloudflare 는 규칙을 **위에서 100개까지만** 적용한다(넘치면
  아래쪽 화면이 조용히 검색에 노출됨 — 117개라 고객 문서가 빠져 있던 것을 82개로 줄임). 그래서 `/x`·`/x.html` 두 줄 대신 `/x*` 한 줄로 넣되,
  공개 페이지나 manifest 와 앞 글자가 겹치는 이름(coupon ↔ coupon-info)은 두 줄로. 고객 문서를 맨 앞에. `/api/` 응답의 noindex 는 `functions/_middleware.js` 가 붙임. 카메라·마이크는 점검보고서가 쓰므로 막지 말 것.
- `hhc-auth.js` / `hhc-auth-boot.js` — **관리자 화면 공통 로그인**(Firebase Auth, 2026-11-09). 관리자 화면 `<head>` 의
  `<script type="module" src="/hhc-auth.js">` 한 줄로 붙는다(다른 module 스크립트보다 앞). compat 화면(hhc-invoice·expense-admin)은
  본문 firestore-compat 뒤에 auth-compat + `/hhc-auth-boot.js` 두 줄이 더 있다. 허용 계정 목록은 hhc-auth.js 의 `ALLOWED`.
  **모든 관리자 화면의 Firebase 설정은 appId 까지 hhc-auth.js 의 CFG 와 동일해야 한다**(다르면 duplicate-app 오류).
  고객이 여는 `admin.html?view=` · `hhc-invoice.html?view=` 에는 로그인 화면이 뜨지 않는다. 새 관리자 화면을 만들면 이 한 줄도 넣는다.
- `robots.txt` — `Allow: /` 만. 관리자 파일명을 여기에 나열하지 말 것(주소를 알려 주는 꼴). 검색 차단은 `_headers` 로.
- `functions/api/notify.js` — 새 의뢰·예약 푸시 알림(Pages Function). 우리 도메인 출처 요청만 받고 호출 횟수를 제한한다.
  루트에 같은 이름의 사본을 두지 말 것(2026-11-09 예전 사본 삭제).
- `functions/api/` — **고객 화면용 서버 창구(Pages Functions, 2026-11-09 보안 2단계).** 서비스 계정(FIREBASE_CLIENT_EMAIL /
  FIREBASE_PRIVATE_KEY, Pages 환경변수)으로 Firestore 를 읽고 쓴다. 공통 도구는 `functions/api/_lib/fs.js`(토큰·REST·값 변환·호출 제한·출처 검사),
  푸시는 `_lib/push.js`. 라우트: `my.js`(마이페이지 자료 — 고객 매칭 규칙은 예전 my.html load() 와 동일), `doc.js`(문서 1건: invoice·inspection·
  contract·quote·coupon·memo·booking), `booking.js`(GET/POST), `request.js`(POST 접수+푸시), `quote.js`(POST 고객 선택), `presite.js`(POST 설치 전 점검 고객 선택+푸시), `r.js`(단축주소), `notify.js`(호환용).
  **고객 화면(my·inv·inspect·install·washer·repair·quote·coupon·customer·booking·request·r, hhc-invoice?view, admin?view)은 더 이상 Firestore 를
  직접 읽지 않는다 — 고객 화면에 Firestore import 를 다시 넣지 말 것.** 공개 자료(promos·services·reviews·settings 일부)는 예외로 직접 읽는다.
  로컬 테스트는 `.dev.vars`(HHC_FS_BASE·HHC_TOKEN_URL 로 가짜 Firestore 지정) + `wrangler pages dev`.
- `firestore.rules` / `storage.rules` — **Firestore·Storage 보안 규칙의 원본(2026-11-09 3단계).** 저장소에 두는 것은 기록용이고,
  실제 적용은 Firebase 콘솔 규칙 탭에 붙여 넣어 게시해야 한다. 관리자 이메일 목록(ADMINS)은 hhc-auth.js 의 ALLOWED 와 항상 같게.
  공개 읽기는 promos·services·reviews 뿐. 새 컬렉션을 고객 화면이 직접 읽어야 한다면 규칙에 추가하지 말고 functions/api 에 창구를 만든다.
- `worker.js` — 구글 캘린더 → Firestore 동기화 Worker (웹사이트 아님, 주소 `https://hhc-site.kopeco100.workers.dev`).
  **(2026-12-15) 반대 방향도 함:** 확정 예약(bookings confirmed) + 직접 만든 일정(schedules, 미러·휴일·구글 제외)을
  구글 캘린더 「HHC 예약」 전용 캘린더로 내보냄(지난 7일~앞으로 60일, 15분마다 + `/push-now`). 전화번호·금액 줄은 넣지 않음.
  폰 홈 화면 위젯이 이 캘린더를 읽는다. 권한 `calendar.app.created` 가 필요해 권한을 바꾸면 `/auth` 로 다시 로그인해야 함
- `hhc-calpush.js` — (2026-12-15) schedule.html · booking-admin.html 의 실시간 구독에서 예약·일정이 바뀌면
  4초 뒤 Worker `/push-now` 에 「바뀌었다」 신호만 보냄(내용은 안 보냄). Worker 는 우리 도메인 출처만 받고 10초에 한 번만 처리
- `hhc-floorplan.js` — (2026-12-24) **집 배치도 엔진**(전역 `HHCFloor`). `inspect-admin.html`(만들기·핀)·`inspect.html`·`presite.html`(고객 화면·PDF)·`floorplan-admin.html`(보관함)이 함께 쓴다.
  고치면 네 화면을 모두 확인하고, 네 파일의 `?v=` 숫자도 같이 올릴 것(`presite.html` 은 `<script>` 태그가 아니라 `fpLoad()` 안의 주소)
- 작업용 미리보기·백업 파일(`*-preview.html`, `my (30).html` 같은 것)은 저장소에 올리지 말 것 — 공개 주소로 그대로 서빙된다 (2026-11-09 정리)

## 3. ⚠️ 미러 스텁 파일 — 절대 덮어쓰지 말 것

과거 주소 호환용으로, 아래 파일들은 **2~3KB짜리 「길 안내」 스텁**이다
(`location.replace('본파일'+location.search+location.hash)`만 수행).
**같은 이름의 큰 파일로 덮어쓰면 안 되고, 본 파일을 수정할 때 이 스텁을 같이 수정할 필요도 없다.**

```
inspectadmin.html → inspect-admin.html    hhcinvoice.html → hhc-invoice.html
bookingadmin.html → booking-admin.html    requestadmin.html → request-admin.html
quoteadmin.html → quote-admin.html        couponadmin.html → coupon-admin.html
customeradmin.html → customer-admin.html  reviewadmin.html → review-admin.html
serviceinfo.html → service-info.html      couponinfo.html → coupon-info.html
staff-app.html → staffapp.html            adminhub.html → staffapp.html
```
단독 파일(미러 없음): my.html, admin.html, inspect.html, quote.html, coupon.html,
memo-admin.html, schedule.html, home.html, membership.html, expense-admin.html, namecard.html 등.

## 4. 🌐 도메인 · 인프라 (2026-08-24 전환 완료)

### 현재 주소 구성
| 주소 | 역할 | 상태 |
|---|---|---|
| **happyhomecare.com.my** | **메인 도메인** — 모든 프로그램의 정식 주소 | ✅ 운영 중 |
| www.happyhomecare.com.my | 메인으로 연결 (Pages custom domain) | ✅ |
| happyhomecare.my | 메인으로 **301 리다이렉트** (경로 보존) | ✅ |
| hhc-3p8.pages.dev | **여전히 유효** — 기존 발송 링크 보호용, **폐기하지 말 것** | ✅ 유지 |

### 함정 4가지 (실제로 사고가 났던 곳)

**① 작업 사본이 옛 도메인일 수 있다**
전환 이전에 내려받은 파일에는 `hhc-3p8.pages.dev` 가 남아 있다.
그 파일을 그대로 올리면 **그 파일만 도메인이 되돌아간다.** (2026-08-24 my.html·hhc-invoice.html에서 실제 발생)
→ 산출 직전 `hhc-3p8` 를 검색해 확인한다. 바꿀 대상: `BASE`, `BASE_URL`, `BASE_SHORT`,
`SITE`, `HOME`, `PAGE_BASE`, `MY_BASE`, `INV_BASE`, og:url, og:image, twitter:image, canonical, JSON-LD.

**② 문서 뷰어 허용목록은 두 도메인 모두 남긴다**
`customer-admin.html`, `my.html` 의 검사식은 **일부러** 옛 도메인을 함께 허용한다.
지우면 Firestore에 저장된 기존 링크가 열리지 않는다. 「옛 도메인 잔재」로 오해하지 말 것.
```js
return /(^|\.)hhc-3p8\.pages\.dev$/i.test(u.hostname) || /(^|\.)happyhomecare\.com\.my$/i.test(u.hostname);
```

**③ `namecard.html` 의 QR은 정적 SVG다**
QR이 미리 그려진 SVG(`qrKo`, `qrEn`)로 코드에 박혀 있다. 주소 글자는 실행 시점에 다시 그려지므로
**도메인 상수만 바꾸면 글자는 새 주소·QR 그림은 옛 주소**가 된다.
→ 도메인이 바뀌면 **SVG 자체를 재생성**해야 한다. 확신이 없으면 이 파일은 건드리지 말 것.

**④ Cloudflare에서 `hhc-site` 라는 이름이 두 곳에 있다**
| 항목 | 실체 | 주의 |
|---|---|---|
| **Pages 프로젝트 `hhc`** | **실제 웹사이트** | 도메인·배포는 **여기** |
| Worker `hhc-site` | 캘린더 동기화 (`worker.js`) | 웹사이트 아님 |
| Worker `hhc-cal-sync2` | 구버전 동기화 Worker | 미사용 추정 |

이름이 헷갈려 도메인을 Worker에 잘못 연결한 사고가 있었다.
구분법: 대시보드 URL이 `/pages/view/...` 면 Pages, `/workers/services/view/...` 면 Worker.

### 설정 현황 (참고)
- Cloudflare: 두 도메인 모두 Free 플랜 zone, Active
  - `happyhomecare.com.my` NS: `nelci` / `patryk`.ns.cloudflare.com
  - `happyhomecare.my` NS: `heidi` / `henry`.ns.cloudflare.com
  - `.my` 리다이렉트: DNS A `@`/`www` → `192.0.2.1` (**Proxied 필수**) + Redirect Rule
    `concat("https://happyhomecare.com.my", http.request.uri.path)` / 301
- Google OAuth (`happywork-packageplan`) 클라이언트 `HHC Invoice Web`
  승인된 JavaScript 원본 4개: workers.dev · pages.dev · happyhomecare.com.my · www.happyhomecare.com.my
- 등록업체 Exabytes / 만기 `.com.my` 2031-08-22 · `.my` 2027-08-23 / **자동갱신 ON**
- 미완: EmailJS 템플릿 내 옛 주소 확인, SPF·DMARC 미설정, 회사 이메일(@happyhomecare.com.my) 미개설

## 5. 데이터 구조 (Firestore 컬렉션)

`customers`(고객 원장: name, phone, aliases[], member 등급, ca_ch 연락경로, pt_used/pt_adj/pt_ovr 포인트) ·
`invoices`(id=INV번호, customer{name,phone}, items[], status: billing/paid/overdue, creditUse, pointUse, **files[] 첨부**) ·
`inspections`(client, phone, type: inspect/dispatch/install/washer/hood/fabric/presite, results[], coolUnits[], workVideos[], pastFix[{d,l,loc,s,w,*_en}](dispatch 에서 켰을 때만). measurements[]: hp·lp·current·insulation·fix + 선택 comp·press2·plate·photoSet(11장 12/26). install: products[]·coolTests[]·refrigTests[]·installLeaks[] 의 줄은 `loc`(위치 이름)이 같으면 한 에어컨 · testPower/testNoise ok/bad/na · refrigTests[].photoSet{nameplate,pressure,current,vacuum,leakIn,leakOut}(에어컨별 이름 붙은 사진 1장씩) · testNote_en·addr_en·products[].loc_en/cap_en·materials[].name_en/qty_en·installLeaks[].label_en/loc_en·coolTests/refrigTests[].loc_en(저장할 때 번역). washer: checklist[{key,result ok/bad/na}](na=확인 안 함, 주방후드는 ok/bad 만)·eval(빈칸=점검표대로)·wProblems[]). presite: `presite`{units[{loc, hp, od `m1`…/`own`/'', pipe ok/bad/na/'', st ok/bad/na/'', issue, photoKey, photos[]}], sys single/multi, scope units/full, note} + loc_en·issue_en·note_en(저장할 때 번역, `note_auto`=의견 영문이 자동 번역) — 작성하는 값은 이 한 칸에만. 고객이 고른 것은 맨 위 칸 `presite_choice`{sys(2대 이상일 때만), scope, label, lang, at, by(없음=고객이 직접 보냄 · 'admin'=관리자 기기에서 보냄, 고객에게 안 보임 · 'edit'=관리자가 변경 창에서 바꿈, 고객 화면에도 현재 선택으로 보임), prev{앞 선택}} + `presite_choice_new`(true=관리자 확인 전) — 쓰는 곳은 `/api/presite` 와 `/hhc-pschoice.js` 창(확인·변경·삭제)뿐. `presite_reply`{at, via wa/kk/pn/cp, lang, for}=고객에게 확인 답장을 보낸 기록(`for` 가 지금 `presite_choice.at` 과 다르면 아직 안 보낸 것) ·
`contracts`(name, package_id, amount_paid, usage_history JSON) · `coupons`(name 구매자, receiver, code, type: gift/discount, status) ·
`bookings`(customer_name, booking_date/time, status: waiting/booked/confirmed · **deposit**=예약 없이 보낸 보증금 기록(예약 아님, booking_date 빈칸, deposit{}·dep_state 만 씀 — 예약 수·일정·「예약 아닌 나머지」 묶음에 넣지 말 것, 2026-12-28)) · `quotes` · `memos`(수리요청: name, req_date, visit_date, status: pending/contacted/done) ·
`draw_events`(룰렛 이벤트 · 필드는 `functions/api/draw.js` 머리말. **읽을 때 반드시 `evNow` 를 거칠 것** — 예약 칸 `next`, 11장 2027 새해맞이) ·
`schedules` · `settings/{points,kakao,insp_phrases}` ·
`insp_follow`(출장점검·수리 처리 기록, 문서ID=보고서ID, fu{st: sent/skip, ch: W/K, lang, at, by}, rv{bk 예약ID, at, by}, updated_at. 관리자만 — 고객 창구 `functions/api` 에서 읽지 말 것, 2026-12-25) ·
`floorplans`(집 배치도 보관함, 문서ID=콘도키(영문·숫자·한글만 대문자), name, plans{pid:{name, sqft, rooms[], off, pins?, outs?}}, units{동호수키:{pid, flip, pins, outs?}}. 네모가 아닌 방은 rooms 에 모양 글자 `s`(11장 「방 다각형」). 직접 넣은 벽·문·창문과 지운 벽은 글자 칸 `b`(11장 「벽·문·창문」·「벽 지우기·긴 문」). 방과 핀의 `f` = 층(없으면 1층, 0 지하, 2, 3, 9 다락 — `HHCFloor.FK/FE`). 핀의 `k` = 에어컨 종류(`wall` 벽걸이형·`duct` 매립천정형·`cas` 천정형, `HHCFloor.KIND`), 직원이 정한 핀에만 있고 없으면 벽걸이형. `outs` = 실외기 `[{x, y, f?, m? 멀티면 true, ac? 연결된 에어컨의 설치 위치 이름[], up? 앞 칸 위에 쌓였으면 true}]`(있을 때만, 11장 「실외기 놓기」). 관리자 화면만 읽고 씀.
  점검보고서의 에어컨별 종류는 `inspections.equipments[].acs[].type`(글자, 고른 경우에만) 한 곳 — 없으면 묶음 `equipments[].type`. `inspections.floorplan.pins` 에는 종류를 넣지 않음. 직원이 직접 고른 에어컨 상태는 `inspections.coolUnits[].state`(`ok` 정상 · `done` 조치 완료 · `care` 관리 권장 · `bad` 정비 필요, 고른 경우에만 — 자동이면 칸이 없음). 보고서의 실외기는 `inspections.floorplan.outs` — 모양은 같고 `ac` 만 번호 `A1`…. 설치보고서의 번호는 저장된 이름표가 아니라 `IW7.inst` 의 차례, 11장 「설치보고서에도 집 배치도」. 설치 전 점검은 `presite.units` 의 차례) ·
`promos`(문서ID=`YYYY-MM`, status: live/draft, from·to, emoji, title_ko/en·head·sub(비우면 자동 문구), items[]{it 품목, m 방식, q 최소수량, kind price특가/off할인액/pct할인율, val, best}, min_on·min_charge, notes[], **disp**{t_ko,t_en,c_ko,c_en} = 전자명함용 요약, 관리자 저장 시 자동 생성)

- `requests/{id}.min_offer`(최저청구금액 안내, 2026-12-27) = {id, state: open/agreed/declined/edited/off, amt 실 서비스 이용금액, min 320, items(보낼 때의 `items` 사본), at, sent_at, sent_n, answered_at}. 고객이 답해도 의뢰의 `status` 는 그대로. `edited` = 고객이 고치기 모드(`/request?edit=`)에서 품목을 바꿈 — 이때만 서버가 `items`·`items_struct`·`prev_items`{items, at} 도 함께 저장. 관리자 화면은 고객 답을 덮지 않게 `min_offer.칸` 으로 그 칸만 고침
- **의뢰접수로 되돌린 예약** (회사 사정 방문 취소, 2026-12-28): `bookings.req_back` = {at, from{date,time}, sent_at, sent_n} · 연결된 `requests.back_at`(시각, `converted_to_booking:false` 이고 `converted_booking_id` 는 남음). 되돌린 예약 = `waiting` + `req_back.at` + 날짜·후보 날짜 없음. `req_back` 은 고객 창구로도 내려가므로 날짜·횟수 말고 넣지 말 것.
- **공개 확정** (`invoices`·`inspections`·`quotes` 공통): 새 문서는 `cust_hidden:true`(확정 전 · 마이페이지에 안 나옴) → 「✅ 확정」 = `cust_hidden:false` + `cust_pub_at`. 필드가 없는 예전 문서는 그대로 보임. 수정 저장은 지금 상태를 이어받음. 「↩ 확정 취소」 = `cust_hidden:true` + `cust_pub_at:''` → 확정 전과 같은 상태(예전 문서도 됨, 결제완료 인보이스는 안내만). 결제완료 인보이스는 확정 전이어도 보임. 견적서 링크(`quote.html?id=`)는 확정과 상관없이 열림 (견적서는 2026-12-28 부터)
- 고객 매칭 규칙: 이름 정규화(`공백 제거·소문자`) + 별칭(aliases) + 전화번호 뒷자리. 수동 연결은 `ca_link`/`ca_links` 필드.
- 고객정보 통합(HHCC 엔진): 이름/전화 수정 시 9개 컬렉션에 전파. customer-admin이 원장.

## 6. 마이페이지(my.html) 주소 규칙 · 화면 구성

`my.html?c={고객문서ID}&v=iv,ip,ct,cp&lang=ko&f=bk&install=1`
- `c` 고객 ID (필수) · `v` 표시 항목(iv 인보이스, ip 점검, ct 계약, cp 상품권 — 없으면 기본 iv,ip,ct,cp)
- 상품권(cp)·견적·수리요청·예약은 v와 무관하게 항상 표시됨 (단 견적서는 「확정」한 것만 — 5장 공개 확정)
- `f` 열자마자 강조·이동할 섹션 (iv·ip·ct·cp·qt·bk·mm·pt·ap설치·sv의뢰·fee추가비용)
- `install=1` 설치 오버레이 즉시 표시 (카톡→외부브라우저 전환 흐름)
- 영문 발송은 `my-en.html?c=...` (og 카드가 영어로 나오게 하는 우회)

**화면 구성 (2026-08 기준)**
- 상단 고정 **빠른메뉴** `#qtiles` : 인보이스·점검보고서·정비내역·상품권·견적서 (자료 없는 항목은 자동 숨김,
  스크롤하면 상단바 아래 고정). 인보이스·점검보고서·정비내역·견적서는 누르면 내역 목록이 바로 펼쳐진다
- 납부 예정 금액 카드 → 「결제정보 보기」는 **입금계좌 팝업**(`#bank-pop`)을 연다
- 「문서 및 서비스 현황」 한 줄 행 : 인보이스 · 점검보고서 · 수리요청 처리내역 · **견적서** (같은 형식)
- 하단 4탭 : 홈 · 예약 · **가격정보**(`/home#pricing`) · 문의
- 열림 상태는 `OPEN={iv,ip,mm,qt,ec,pt}` 전역, 허브 배선은 `window.__hubSet` / `window.__openHub(k)`

## 7. 발송 메시지 규칙 (customer-admin)

- WhatsApp: 전체 문구+주소 그대로. `wa.me/60{전화}` 로 대화방 직접 열기
- **카카오톡: 텍스트형 카드 최대 200자.** 주소 줄과 「📱 MY PAGE」류 제목 줄은 자동 제거되고
  카드 하단 「마이페이지 열기」 버튼이 대신한다. JS 키는 `settings/kakao.jsKey` + localStorage `hhc_kakao_key`
- **카카오톡 그림 카드: 제목 + 본문 합쳐 4줄까지만 보인다 → 짧은 3줄(제목 · 날짜/금액 · 할 일)로 보낸다 (2026-12-28).**
  맞춤은 `hhc-kkcard.js` 한 곳(`fit` · `SHORT`)에서 한다. 문장 중간을 자르지 않고 덜 중요한 줄을 통째로 뺀다.
  왓츠앱 문장을 새로 만들거나 고치면 `SHORT` 의 짧은 문장도 함께 확인할 것(못 찾으면 줄 단위로만 줄어든다).
  `customer-admin.html`(caKkAuto · kkSend) · `msg-center.html` 미리보기도 같은 함수를 쓴다. 왓츠앱 · 복사 문구는 줄이지 않는다
- 왓츠앱 문구의 들여쓴 이어지는 줄은 `hhc-sendmsg.js` `joinWrap`(`applyEdits` 끝)이 보내기 직전에 한 문장으로 붙인다.
  새 문구는 `\n      ` 로 들여 쓰지 말 것. 메시지 관리실에서 고칠 수 있는 원본(`msg0` · `visitMsg0` 등)의 줄 나눔은 바꾸지 말 것 — 메시지 관리실에서 고친 문구가 「원래 줄」로 찾아진다
- 메시지 꼬리 형식: `\n\n📱 MY PAGE\n🔗 {주소}\n\nHappy Home Care 📞 +60 17-247 2774`

## 8. 디자인 토큰 (새 색 만들지 말 것)

고객 화면: 남색 `#0E2350→#16346E`, 청록 `#0b5f59→#0f766e`, 금색 `#C9A44C/#B98A16`,
빨강 `#DC2626`, 초록 `#0E9B63`, 잉크 `#14192A/#5A6478/#98A1B4`, 선 `#E4E9F2`, 배경 `#F6F8FC`.
그림자는 겹쳐서(접촉+중간+퍼짐). 카드 14px·히어로 16~18px·버튼 13px·배지 999px.
글꼴 Pretendard. 보라 그라데이션·왼쪽 색 세로줄·카드 3개 나열 같은 「AI 티」 패턴 금지.

## 9. 작업 수칙 (반드시)

1. **기존 파일을 읽고 그 안의 패턴을 따른다.** 추측으로 새 구조를 만들지 않는다.
2. 수정 후 각 `<script>` 블록이 문법 오류 없는지 확인한다 (`node --check` 수준).
3. 고객 화면은 한/영 양쪽 문구를 모두 넣는다 (`T` 객체).
4. 모바일 360/390/412px에서 가로 넘침이 없어야 한다.
5. Firebase 필드명을 바꾸지 않는다 — 다른 화면들이 같은 컬렉션을 읽는다.
6. 미러 스텁(3장)을 덮어쓰지 않는다. `_redirects`를 늘리지 않는다.
7. **산출 직전 `hhc-3p8` 를 검색해 옛 도메인이 남지 않았는지 확인한다** (0장·4장 참조).
7-1. **⛔ 고치기 전에 GitHub의 현재 파일과 내 사본이 같은지 반드시 확인한다.**
    작업 폴더의 사본이 오래된 것일 수 있다. 크기·수정일·`<title>` 을 GitHub 것과 대조하고,
    다르면 **GitHub 것을 받아 그 위에 고친다.**
    (2026-08-27 사고: 옛 사본에 og 태그만 얹어 올려 `namecard.html` 의 8/26 리디자인이 통째로 날아갔다.
     `git show origin/main:파일명` 또는 raw 주소로 실제 최신본을 먼저 가져올 것)
8. 파일 전체를 다시 쓰지 말고 **필요한 부분만 고친 전체 파일**을 산출한다
   (부분 코드 조각만 주면 통합 과정에서 사고가 난다).
9. 완성 파일은 배포 전 Claude(또는 검증 가능한 쪽)에서 Playwright 실화면 검증을 거친다.
10. **채팅으로 파일을 전달할 때는 반드시 `.zip` 으로 압축한다** — 파일을 하나만 고쳤을 때도 마찬가지다.
    (Claude Code 코드 탭에서는 브랜치로 올리므로 zip이 필요 없다 — 10장)
    채팅 앱이 내려받는 파일명에서 하이픈을 지워 버려(`customer-admin.html` → `customeradmin.html`),
    사장님이 매번 손으로 이름을 되돌려야 하는 일이 생겼다. 압축 안의 이름은 앱이 건드리지 못한다.
    자세한 방법은 10장 참조.

## 10. 협업 흐름 (2026-12 개편 — Claude Code 코드 탭 중심)

이제 작업은 **Claude Code 코드 탭**에서 한다. 파일을 채팅으로 주고받지 않고,
저장소 안에서 브랜치로 고친 뒤 미리보기로 확인하고, 승인되면 `main` 에 합쳐 자동 배포한다.

```
대표님 지시 → 총괄 → 담당 에이전트 → 브랜치 미리보기 → 대표님 「up」 → main 합치기 → 자동 반영
```

1. **지시** — 대표님이 코드 탭에서 총괄(이 저장소의 Claude Code)에게 할 일을 말한다.
2. **총괄이 나눠 맡김** — 총괄은 `CLAUDE.md` 의 담당표대로 일을 나눈다.
   | 담당 | 범위 |
   |---|---|
   | `homepage` | 홈페이지·안내장·가이드·멤버십·이벤트 등 홍보 페이지 |
   | `namecard` | 전자명함(`namecard.html`·`namecard-en.html`)·공유 이미지·QR |
   | `ops` | 관리자 화면, 고객 문서 화면, `functions/api`, 로그인·보안 규칙 |
   | `accounting` | `acct`·`acct-admin`·`expense-admin`, `functions/api/acct.js` |
   - 맡길 때 ① 무엇을 ② 왜 ③ 어느 파일 ④ 완료 기준을 함께 준다.
   - 여러 담당에 걸치면 **같은 파일을 동시에 고치지 않게** 순서를 정한다.
   - 공유 코드(`HHCPromo` 엔진 4곳, 가격표 `CATS`·`CALC_PRICES`)는 총괄이 직접 묶어 고치고 4곳이 같은지 마지막에 비교한다(13장).
3. **담당이 브랜치에서 작업** — 최신 `main` 에서 작업 브랜치(`hhc/<담당>-<짧은설명>`, 예 `hhc/ops-phone-fix`)를 만들고
   **요청에 있는 파일만** 고친다. 고치기 전 9장 7-1(최신본 확인)을 지킨다.
4. **점검** — 올리기 전에 9장 점검을 모두 통과시킨다:
   스크립트 문법 검사 · `hhc-3p8` 검색 · 미러 스텁·`_redirects` 그대로 ·
   모바일 360/390/412px 가로 넘침 없음 · 한/영 문구 · Playwright 실화면 확인.
5. **브랜치 미리보기** — 브랜치를 GitHub에 올리면 Cloudflare Pages(프로젝트 `hhc`)가
   그 브랜치 전용 미리보기 주소를 만든다. 총괄은 대표님께 아래 형식으로 보고한다.
   ```
   ✅ 한 일:
   📁 바뀐 파일: (덮어쓰기/새 파일 구분)
   🔗 미리보기: (브랜치 미리보기 주소)
   ⏭️ 승인 필요 / 남은 일:
   ```
6. **대표님 「up」** — 대표님이 미리보기를 보고 **「up」** 이라고 답하면 그것이 반영 승인이다.
   고칠 점이 있으면 그대로 말씀하시면 되고, 같은 브랜치에서 고쳐 다시 미리보기를 보여 드린다.
7. **main 합치기 → 자동 반영** — 「up」을 받은 뒤에만 총괄이 브랜치를 `main` 에 합친다.
   `main` 에 들어가면 Cloudflare Pages가 **자동으로 실서비스(happyhomecare.com.my)에 배포**한다.
   별도 업로드는 없다. 반영 후 실주소에서 바뀐 화면이 열리는지 한 번 확인한다.
8. **기록** — 끝나면 Notion 「HHC 작업 허브」에 결과를 남기고(쓸 수 있는 경우),
   큰 작업이면 11장(최근 작업)을 갱신한다.

**하지 않는 일**
- `main` 에 직접 올리기, 「up」 없이 합치기.
- 승인 없이: Firestore 데이터 변경·삭제, 보안 규칙(`firestore.rules`·`storage.rules`) 게시,
  고객에게 가는 메시지 발송, 결제·송금, 파일 삭제.

> 예전 흐름(ChatGPT가 전체 파일 작성 → Claude 검토 → 사장님이 GitHub에 직접 업로드)은 더 쓰지 않는다.
> 다른 AI와 채팅으로 파일을 주고받아야 할 때만 아래 zip 규칙을 따른다.

### 🔁 Claude Code ↔ Claude 프로젝트(채팅) 오가며 작업할 때

두 곳은 **자동으로 연결되지 않는다.** 서로의 대화 내용은 넘어가지 않고, 공통으로 보는 것은
**GitHub 저장소(main)·이 문서 11장·Notion 작업 허브**뿐이다. 순서를 어기면 예전 파일로 최근 작업을 덮어쓴다(가장 흔한 사고).

| | Claude Code(코드 탭) | Claude 프로젝트(채팅) |
|---|---|---|
| 코드를 보는 곳 | 저장소 최신본을 직접 본다 | 프로젝트 지식에 올린 파일만 본다(올린 시점 그대로) |
| 결과 | 브랜치 → 미리보기 → 「up」 → main | 파일(.zip)을 만들어 줄 뿐, 저장소에 직접 못 올린다 |

**① Claude Code → 프로젝트로 넘어갈 때**
1. 「up」을 받아 `main` 에 합쳐진 것만 최신본이다. 합치지 않은 브랜치 작업은 프로젝트에서 보이지 않는다.
2. 프로젝트를 열면 **프로젝트 지식부터 동기화(GitHub 연결 시 새로고침, 아니면 최신 파일로 다시 올리기)** 한다.
3. 프로젝트 쪽 Claude는 고치기 전에 「이 파일이 main 최신본인가」를 대표님께 확인한다. 모르면 고치지 않는다.

**② 프로젝트 → Claude Code로 넘어갈 때**
1. 프로젝트에서 받은 .zip은 GitHub에 직접 올리지 않고 **Claude Code 대화에 첨부**한다.
2. 총괄이 최신 `main` 과 비교(9장 7-1)해 사라지는 내용이 없는지 확인한 뒤, 브랜치 → 미리보기 → 「up」으로 반영한다.
3. 이미 GitHub에 직접 올렸다면 Claude Code가 최신본을 받아 이어서 작업하되, 9장 점검을 다시 돌린다.

**나눔 원칙**
- **화면 코드(HTML·`functions/api`)는 Claude Code에서만 고친다.**
- 프로젝트(채팅)는 코드가 아닌 일 — 카드뉴스, 회계 숫자 정리·대조, 기획·문구 다듬기 — 에 쓴다.
- 프로젝트에서 정한 문구·기획은 Claude Code 대화에 붙여 넣거나 Notion 작업 요청 DB에 등록해서 넘긴다.

### 📦 (채팅으로 주고받을 때만) 파일 전달 방식 — 반드시 압축(.zip)으로

채팅 앱은 내려받는 파일의 이름에서 **하이픈을 지운다.** 화면에 「Customer admin」처럼
보이는 것은 앱이 만든 표시용 제목이고, 실제로 저장되는 파일명에도 하이픈이 빠져 있다.
그대로 올리면 주소가 달라져 화면이 열리지 않는다.

- **파일이 1개든 10개든 `.zip` 으로 묶어서 전달한다.** 압축 안의 이름은 그대로 보존된다.
- 압축 파일 이름은 작업 내용이 드러나게 붙인다 (예: `hhc-명함발송.zip`).
- 압축 안에 **폴더를 만들지 않는다** — 파일만 평평하게 담는다.
  (폴더째 올리면 GitHub이 하위 폴더를 만들어 주소가 달라진다)
- 메시지에는 **① 안에 든 파일 목록 ② 덮어쓰기인지 새 파일인지 ③ 각 파일이 무엇을 바꾸는지**
  를 함께 적는다. 사장님이 목록과 대조할 수 있어야 한다.
- 사장님 안내: 압축을 푼 뒤 **폴더가 아니라 파일들을 선택해서** GitHub에 올린다.
  zip 파일 자체를 올리지 않는다.

## 11. 최근 완료된 주요 작업 (마지막 정리 2026-12-28)

> 위에서부터 최신순. 자세한 내용은 `git log` 를 볼 것. 8~10월 작업은 대부분 파일 업로드로 올라가
> 커밋 기록에 설명이 없다(10월 프로모션은 13장).

### 2027-01

**커튼 측정 방법 버튼 (1/2)** — 서비스 요금표(home · namecard · pricecard 같은 코드)의 커튼 「수거세탁」 줄에 「측정 방법」 버튼(품목 자료 `mz:1`). 누르면 그림 안내 창(한국어/EN 전환, 누르면 확대) — 창은 공용 파일 `hhc-measure.js`, 그림은 `curtain-measure-ko.jpg`·`-en.jpg`(바꾸면 `V` 숫자도 올림).
· `hhc-measure.js` 는 요금표 스크립트보다 **위에서 defer 없이** 읽을 것 — 늦게 읽으면 뒤로가기 한 번에 요금표까지 닫힘. `/pricecard` 는 방문 기록을 쌓지 않는 화면이라 버튼에 `data-nohist="1"`.

**고객 선택 확인 답장 (1/2)** — 「확인」이 저장되면 공용 발송 창(`HHCMsg.sendSheet`)이 바로 열리고, 그 뒤에는 「고객에게 답장」·「답장 보냄 …」+「다시 보내기」. 자동 발송 없음. 문구는 `hhc-sendmsg.js` `psr`·`psrKk`(메시지 관리실 키 `psr`), 창은 `hhc-pschoice.js` `HHCPs.reply` 한 곳(고객 상세 `psAct`, 점검보고서 `psChoiceAct` 가 함께 씀).
· 기본 언어는 고객이 고른 화면의 언어(`presite_choice.lang`). `by` 가 있으면(관리자가 바꿈·관리자 기기) 「보내 주신」이라고 쓰지 않음. 견적 날짜·금액은 약속하지 않음.
· 기록은 `inspections.presite_reply`(5장). 복사도 보낸 것으로 치는 것은 다른 발송 창과 같음. 보고서 수정 저장(`fsSetPs`)에서 남기고, 선택 삭제 때 함께 지우고, `/api/doc`·`/api/my` 응답에서 뺌.
· 확인·변경·삭제·답장 창은 휴대폰 뒤로가기로 창만 닫힘 — `hhc-pschoice.js` `hold`/`free` 가 방문 기록 한 칸을 쌓고 되돌림. 다른 화면의 발송 창은 예전 그대로.

**고객 선택 변경 · 삭제 (1/2)** — 고객 상세 보고서 줄(`psPick`)과 점검보고서 맨 위 상자(`psChoiceHtml`)에서 「확인」·「변경」·「삭제」. 창과 규칙은 새 파일 `hhc-pschoice.js`(`HHCPs`) 하나, 저장은 각 화면의 `psAct`·`psChoiceAct`(`psTx`). 고치면 두 화면의 `?v=` 도 바꿀 것. 푸시·이메일 없음, 새 컬렉션·규칙 변경 없음.
· 변경은 `by:'edit'` + `presite_choice_new:false`. 고객 화면에는 「현재 선택 내용입니다 · 바뀐 시각」으로 나오고 고객이 보냈다고 쓰지 않음. 그 뒤 고객이 같은 것을 보내면 그대로, 다른 것을 보내면 새 선택(변경 알림). `prev` 규칙은 `HHCPs.plan` 과 `functions/api/presite.js` 가 같아야 함.
· 삭제는 `presite_choice`·`presite_choice_new`·`presite_reply` 세 칸만 지움 — 고객 화면은 처음 상태. 되돌릴 수 없음.
· 세 가지 모두 화면에서 본 `at` 과 저장된 `at` 이 다르면 쓰지 않고 알린 뒤 새 내용을 보여 줌(`runTransaction`, 보관함이 꼬인 기기는 `fsRest` 의 updateTime 조건).

**설치 전 점검 고객 선택 받기 (1/2)** — `presite.html` 「선택 내용 보내기」 → 새 창구 `functions/api/presite.js` → `inspections.presite_choice`(5장) 저장 + 관리자 앱 알림(`push.js` `presite`, 탭 `inspect`) → 화면이 이메일 한 번(`choiceMail`, go.html 과 같은 EmailJS 양식). 새 컬렉션·규칙 변경 없음.
· 같은 내용을 또 보내면 저장·알림·이메일 모두 없음(`isNew:false`). 바꿔 보내면 「변경」 알림, 바로 앞 선택은 `prev`. 알림이나 이메일이 실패해도 저장은 그대로이고 고객에게 오류로 보이지 않음. 저장이 안 되면 사실대로 알리고 WhatsApp 단추를 냄.
· **설치 전 점검 수정 저장은 `fsSetPs()`** — 통째로 덮어쓰지 않고 `presite_choice`·`presite_choice_new`·`presite_reply` 세 칸을 그대로 둠(사진을 올리는 사이에 온 선택도 남음). `fsSet` 으로 되돌리면 고객 선택이 지워짐. 복제본에는 따라가지 않음.
· 관리자 확인: 점검보고서를 열면 맨 위 상자(`psChoiceHtml`, 권장안과 같음·다름, 「확인했습니다」), 목록 「고객 선택 도착」→「고객 선택 완료」, 고객 상세 보고서 줄(`psPick`), 관리자 앱 「청구 › 점검보고서」 배지(확인할 때까지 남음).
· 관리자 화면 안이나 관리자 로그인을 한 기기(`hhc_admin_dev`)에서 보내면 `by:'admin'` — 알림·이메일·확인 화면에 「관리자 기기에서 보냄」. 고객 기기에서는 이 기록을 「보냄」으로 치지 않음.
· 선택지 이름은 `presite.html` `T.ko.o`, `functions/api/presite.js`, `hhc-pschoice.js` `NM` 세 곳이 같은 말. `presite_choice_new` 는 `/api/doc`·`/api/my` 응답에서 뺌.

**설치 전 점검에도 집 배치도 · 내용이 채워진 링크 (1/2)** — `inspect-admin.html` m59(배치도)를 type `presite` 에서도 씀. 저장 칸은 같은 `inspections.floorplan`(없으면 칸 자체가 없음), `hhc-floorplan.js`·서버·규칙 변경 없음.
· 핀 번호 A1, A2…는 `presite.units` 의 차례. 줄을 지우거나 더하거나 위치를 바꾸면 핀과 실외기 연결이 따라감. 입력 칸은 `_f.loc` 값을 바꾸고 input·change 를 일으킬 것.
· 실외기 연결의 기준은 점검 내용 `units[].od`. 배치도 `outs` 가 다르면 `odDiff()` 가 배치도 창과 작성 화면 맨 위에 알리기만 함 — 자동으로 덮어쓰지 말 것. 배치도에 실외기를 놓지 않았으면 알리지 않음.
· 고객 화면은 「기존 설치 현황」 바로 아래, 인쇄는 1번 구역 뒤 한 덩어리. 핀 빨강 = 에어컨이나 배관 이상, 체크 = 둘 다 확인해서 이상 없음, 회색 = 하나라도 확인 안 함. 배치도가 없으면 부품 파일도 불러오지 않고 화면·인쇄가 예전과 똑같음.
· **채우기 링크**: `inspect-admin.html#psfill=<base64url(JSON, UTF-8)>` → 새 「설치 전 점검」이 채워진 채 열림(저장·확정·발송은 하지 않음, 「링크로 채운 내용입니다. 확인하고 저장하세요」). 받는 칸은 client, phone, date, addr, note, note_en, sys, scope, units[{loc, hp, od, pipe, st, issue}] 뿐 — 나머지는 버림. 칸을 더하려면 `psFillRead()` 의 길이 한도·허용 목록에도 넣을 것. 형식이 틀리면 아무것도 채우지 않고 한 줄로 알림. 쓰던 임시저장·작성 중인 내용이 있으면 먼저 물어봄. 고객 정보가 링크 글자 안에 그대로 들어 있으니 고객에게 보내지 말 것.

**설치 전 현장점검보고서 (1/2)** — 에어컨 교체 설치 전에 현장을 보고 「점검 결과 + 권장 방식 + 고객이 고를 2가지」를 보내는 보고서 종류 `presite`. 금액은 없음(견적은 고객이 고른 뒤). 새 파일 `presite.html`, 작성은 `inspect-admin.html` m62 블록(원본 입력 칸 `#presite-form-body`). 새 컬렉션·규칙 없음.
· **냉매배관은 육안 점검**(대표님 지시): 확인한 배관이 하나라도 있으면 결론 앞 「육안 점검 결과」(`pipeT`)와 「냉매배관 점검 안내」(`leakT`, 문구 `T.leak` 한/영)가 고객 화면·인쇄에 늘 나옴. 배관이 모두 「확인 안 함」이면 둘 다 없음. 저장하는 값 없음 — 이미 저장한 보고서에도 나옴.
· 저장하는 것은 사실뿐(`inspections.presite`, 5장). 합계·수량표·결론 문장·연결 그림은 `presite.html` `calc()` 가 그때그때 계산 — 숫자나 문장을 저장하거나 문구에 박지 말 것. 입력하지 않은 칸과 「확인 안 함」은 「양호」·「정상」으로 쓰지 않음.
· 고객 화면(`#app`)과 인쇄(`#pp`, A4)는 따로 그리지만 계산(`calc`)과 문구(`T`)는 하나. 문구를 고치면 한/영 둘 다.
· 고객이 고른 내용은 서버에 저장하고 알림을 보냄(위 「고객 선택 받기」). 에어컨이 1대면 작업 범위 1가지만 고름.
· 복제하면 사진은 비우고 날짜는 오늘.
· **결제 잠금 없음**(대표님 지시): 견적 전 보고서라 미결제 인보이스가 있어도 공유·인쇄(PDF)·워터마크 잠금을 걸지 않음. `presite.html` 에 `hhc-paylock.js` 를 다시 넣지 말 것, 마이페이지는 `my.html` `rpLk`.
· 보고서 종류를 새로 만들거나 화면 주소를 바꾸면 함께 고칠 곳: `inspect-admin.html`, `customer-admin.html`(`inspPage`·`inspLabel`·`insMsg`), `admin.html`, `hhc-invoice.html`, `schedule.html`(`sxRepKind`), `my.html`·`my-c.html`(`RPT`)·`my-old.html`, `thanks.html`, `functions/_middleware.js`(`EN`), `_headers`.

### 2026-12 (12/01~12/29)

**메모장 일정 = 메모 1건에 1건 (12/29)** — 고객관리에서 등록한 수리요청의 시간을 바꾸면 일정이 둘로 생기던 오류 고침. `memo-admin.html` `syncSchedule`: `schedules.memo_id` 가 기준, 일정 만들기와 `memos.schedule_id` 기록은 `writeBatch` 한 묶음으로. 같은 `memo_id` 일정이 둘 이상이면 다시 저장할 때 하나만 남김(다른 칸은 보존, `booking_id` 있는 것·조회 실패 때는 지우지 않음).
· 고객관리 안(`embed=1`)에서는 **일정 반영이 끝난 뒤에** 창을 닫을 것 — 닫는 순간 화면이 사라져 뒤의 저장이 끊김. 저장 중에는 저장 버튼 잠금(`_saving`).
· 메모를 지울 때도 그 `memo_id` 일정을 모두 지움 — `memo-admin.html` `delMemo` · `customer-admin.html` `caMemoDel` 두 곳을 같이 고칠 것(`caMemoDel` 은 `memo_id` 없는 옛 일정도 메모에 적힌 `schedule_id` 면 지움).

**에어컨 상태를 직접 고르기 (12/29)** — 점검보고서·출장점검/수리의 에어컨 창에 「고객에게 보일 상태」(자동·정상·조치 완료·관리 권장·정비 필요). 고르면 `coolUnits[].state` 에 저장되고 자동 판정(온도차·점검 항목·결함·누설·메모)보다 먼저 쓰임 — 목록·배치도 핀·결론·대수·할 일·3D 번호 색·PDF 까지. 종합 판정을 직접 골랐으면 그것이 그대로 우선.
· 규칙은 `inspect.html` `pkSet`·`pkParts`·`pkRecs`·`pkMild` 와 `inspect-admin.html` m58 `build`(+`headline`·`evalOf`·`state6`·`acStat`) 두 곳 — **한쪽을 고치면 양쪽**. 색은 낮추기만 하고, 「정비 필요」를 골라도 없는 문제 부위를 만들지 않음. 적은 글·사진·값은 지우지 않음.
· 그 점검에만 맞는 값이라 복제·지난 설비 불러오기에는 따라가지 않음. 자동 판정 규칙(`sevOf`)은 바꾸지 않았음.

**인보이스 당첨 쿠폰 할인 한도 (12/28)** — 룰렛 % 당첨은 상품 「사용 조건」의 할인 한도(예: 「할인 한도: 최대 RM200」)까지만 빠짐. `hhc-invoice.html` `_dwCap` 이 당첨 문서 `prize.ck`(한글 먼저, 없으면 `ce`)에서 금액을 읽어 `invoices.vouchers[].cap` 에 저장 — **조건 문구가 곧 계산값**이니 형식을 지킬 것. `cap` 없는 예전 인보이스의 저장된 금액은 바꾸지 않음.
· 커튼용처럼 한 가지 서비스용 당첨은 그 품목 금액에만 적용(`_dwTg` 가 상품 이름·「적용 대상」으로 판정 → `vouchers[].tg`, 품목 판정 `_tgLine`). 전 서비스·판정이 애매하면 인보이스 전체 기준. 할인권 금액 계산은 `_dcMax`·`_dcBase` 한 곳만 쓸 것. 불러오는 중(`_ivLoading`)에는 할인권을 다시 계산하지 않음(다시 열 때 금액이 바뀌던 오류).
· 유의사항에 「단독 의뢰시 사용 불가」가 있는 당첨은 그 품목만 있는 인보이스에서 쿠폰 창에 안내만 표시(`_dwSolo`·`_tgAlone`) — 막지 않기로 대표님 확정(12/28).

**월 프로모션 기준 = 예약 확정일 (12/28 · 대표님 지정)** — 행사 기간 안에 확정한 예약은 다음 달에 작업·발행해도 확정한 달의 행사를 적용(매달 같은 방식, 작업일이 다음 달 말일까지). `hhc-invoice.html` `pkBkHit`·`pkSgPromos` · 확정 시각은 `bookings.confirmed_first_at`(`booking-admin.html` `bkConfAt`, 다시 확정해도 처음 값 유지). 예약을 `confirmed` 로 만드는 길을 새로 만들면 이 값도 넣을 것. 기록 없는 예약은 2026-12 까지 확정한 것으로 봄.

**2027 새해맞이 룰렛 (12/28)** — 연말 룰렛과 **같은 `draw_events` 문서**가 2027-01-01 0시(말레이시아)에 새해 이름·그림·기간(~1/31)으로 자동 전환. 남은 수량(`used`)·1인 횟수·보낸 링크는 이어짐. 꾸미기 값 `theme:'newyear'`.
· 예약 칸 `draw_events.next{from,to,title_ko,title_en,theme}` — 날짜가 되면 덮어쓴 것처럼 봄. 규칙은 `functions/api/_lib/evnow.js`(서버) · `draw-admin.html` `evNow` · `customer-admin.html` `caEvNow` **3곳을 같이** 고칠 것. `next:null` = 취소.
· 2026 연말 이벤트 하나는 `next` 칸이 아예 없어도 바뀌게 기본 예약이 코드에 있음(`PRE` · 문서ID 고정). 관리자 「당첨 내역」 맨 위 카드에서 수정·취소. 2월 이후 지워도 됨.
· 고객 화면(home·namecard·draw·my)은 `/api/draw`·`/api/my` 의 `theme` 만 봄. 그림 `newyear-3d.svg`(양) · `newyear-sky.svg`(해돋이) · `og-draw-ny.jpg`/`-en`. 안내 페이지 `/newyear-event`(새해 전환 뒤 `/xmas-event` 는 여기로 넘김).

**의뢰접수로 되돌리기 · 사과 안내 (12/28)** — 확정했지만 회사 사정으로 못 가고 새 날짜도 아직 모를 때. 예약관리 카드 ⋮ 「📥 의뢰접수로 되돌리기」(`bkToReq`, `?open=ID&act=back`) → 예약은 지우지 않고 일정·후보만 비움(보증금·품목·위치·보낸 링크 유지, 5장) → 사과 안내 창(`bkSrySend`, `act=backmsg`, 문구 `HHCMsg.sry`, 메시지 관리실 키 `sry`). 고객 화면은 `/change?…&k=h`.
· 카드 그림은 사과 전용 `og-sorry.jpg`·`og-sorry-en.jpg`(빨강·취소 도장·연월 숫자 없음). 일반 취소(k=x)는 `og-cancel` 그대로. 그림을 정하는 곳 4곳(`bkSrySend` · 메시지 관리실 `showMove` · `functions/_middleware.js` · `functions/r.js`)을 같이 맞출 것.
· 되돌린 예약 판별 함수가 화면마다 하나씩 있음(`bkHeld` 예약관리·신청서 · `caHeld` 고객관리 · `held` change·go · `_hd` my) — 기준을 바꾸면 모두 같이. 고를 날짜가 없으므로 「날짜 고르기」·「마감 안내」를 보이지 말 것.
· 새 후보·날짜 저장, 확정, 삭제로 끝날 때는 `bkBackEnd` 가 `req_back` 을 지우고 의뢰를 다시 전환 완료로 돌림 — 예약을 저장·삭제하는 길을 새로 만들면 여기도 부를 것. 되돌아온 의뢰에서 「다시 일정 잡기」는 새 예약을 만들지 않고 남아 있는 그 예약을 엶.

**양도자 마이페이지 「회원권 계약서」 카드 (12/28)** — 유효 계약 없이 종료 계약만 있는 고객(전액 양도 등)은 회원권 카드가 없어 계약서로 갈 길이 없었음. `my.html` 빠른 메뉴 아래 카드(`CT_END` · `ctEndCard` · `SX.endct`)로 정리된 계약서·이용내역(`admin.html?view=`)을 엶. `D.member` 는 null 그대로 둘 것(포인트·판매 안내가 이 값을 봄). 「양도 완료」 판단은 `ctEndInfo` — 마지막 기록이 「일부」 양도이면 써서 끝난 것이라 「종료된 계약」.
· **새 계약번호 가림(대표님 결정):** 양도자에게 받는 분 이름은 보이고 새 계약번호는 안 보임. 저장 자료는 그대로, 고객에게 내보낼 때 `functions/api/_lib/xfermask.js`(`doc.js` 계약서 · `my.js`)가 뺌. 새 계약 ID 는 `x1` 같은 짝 값으로 나감. 「잔액 상계 — 양도 (양수인 …)」 문구를 바꾸면 이 파일과 `ctEndInfo` 도 함께. 양도 완료 안내장의 양도자용(`transfer.js` `doneSummary` w=out)도 번호를 보내지 않음.

**확정 취소 (12/28)** — 견적서·인보이스·점검보고서를 마이페이지에서 다시 숨김(5장 공개 확정). 고객 상세 문서 행 ⋮ 메뉴(`caUnpub`), 견적서는 견적관리 목록 · 할 일 창에도(`__unpubQuote`). 이미 보낸 문서 링크는 계속 열림. 계약서에는 확정 기능 자체가 없음.

**견적서도 「확정」 후 마이페이지 공개 (12/28)** — 새 견적서는 확정 전(`cust_hidden:true`)으로 저장되고, 견적관리(발송 창 · 목록 · 할 일 창)나 고객 상세의 「✅ 확정」을 눌러야 마이페이지에 나옴(5장 공개 확정). 거르는 곳은 `/api/my` 한 곳. 고객 상세 「견적서 발송」은 확정 전이면 견적서 링크를, 확정 후면 마이페이지 링크를 보냄(`link0`). 수정 저장(`__saveQuote`)은 문서를 통째로 덮으므로 확정 상태와 고객 연결 칸(`ca_link`·`ca_links`·`ca_off` 등)을 이어받음 — **견적서에 다른 화면이 쓰는 칸을 새로 만들면 여기에도 넣을 것.**

**고객 상세 「카톡」 버튼 (12/27)** — `customer-admin.html` 연락 버튼 줄(`.dz-q`)에 연락 경로가 K 인 고객만 WhatsApp 뒤에 나옴(`caKkOpen`). 고객명을 복사하고 카카오톡 앱만 엶 — 특정 고객 대화방을 바로 여는 카카오 공식 주소는 확인되지 않아 직원이 검색칸에 붙여넣음. `kakaotalk://launch` 도 공식 문서로 확인된 주소가 아님. 새 저장 칸 없음.

**출장점검 · 수리 배치도: 기록 없는 에어컨은 회색 핀 (12/27)** — 온도·문제·조치가 없어 목록에서 빠지는 에어컨(`has6`)도 핀이 있으면 고객 배치도에 회색 핀과 이름만 나옴(누를 수 없음, 상태·온도 없음). 범례 「위치만 표시」(한 일을 에어컨을 고르지 않고 적은 보고서에서도 맞는 말이 되게 「기록 없음」이라 하지 않음). 실외기 연결 설명에도 이름이 나옴. 새 저장 칸 없음.
· `inspect.html`: 걸러진 에어컨은 `OFF6` 에 따로 둠. **`U` 에 넣지 말 것** — 목록·대수·결론(`state6`)·할 일·확인서가 모두 `U` 를 셈. 모두 회색이면(`U` 가 빔) 제목은 「에어컨 위치」, 목록과 「누르면 …」 안내는 없음. 설비 줄에 없는 번호의 핀은 그리지 않음.
· `hhc-floorplan.js`: `report(d, A, o)` 의 `o.off=[{label,name}]`(핀 모양 `off`). 없으면 그림이 예전과 똑같음. `?v=20261227a`.
· 작성 화면(m59 `bare`): 노란 경고가 아니라 보통 안내. 「집 배치도」 줄은 놓인 핀을 모두 셈.
· 설치보고서의 노란 「기록 없음」은 다른 것(온도를 안 잰 에어컨, 목록에도 있음) — 그대로.

**최저청구금액 안내 · 진행/취소 (12/27)** — 의뢰관리 카드 ⋮ 「⚖️ 최저청구 안내 보내기」 → 금액 확인 창 → 저장 → 발송 창(`HHCMsg.mcAsk`). 고객은 `/mincharge` 에서 진행·취소를 고르고, 답은 카드 표시 + 관리자 앱 알림(`min_agree`·`min_decline`).
· 「품목 · 수량을 더 추가하셔도 됩니다」 안내는 발송 문구와 고객 화면(open 일 때만) 두 곳. 고객 화면의 「품목 · 수량 추가하기」는 `/request?edit=의뢰ID` 로 감(이미 예약전환된 의뢰만 왓츠앱).
· **고치기 모드**(`request.html` 「품목 고치기 모드」, `html.rq-edit`): 새 의뢰를 만들지 않고 원래 의뢰를 고침. 읽기·저장은 `/api/mincharge` 뿐이고(`act:'items'`) `/api/request`·EmailJS 는 쓰지 않음. 고칠 수 없으면 양식 대신 안내 + 왓츠앱. 고치지 않은 줄은 저장된 글·구조를 그대로 다시 보내고, 카탈로그에서 못 찾는 줄은 원래 글로 보임(수량·삭제만). 새로 담은 줄의 글은 화면 언어. 합계는 품목 고르기 창의 가격(P2)을 읽음.
· 고객이 품목을 바꾸면 state `edited` + 관리자 알림(`min_edit`). 카드에 바뀌기 전 품목과 새 합계가 나오고, 320 이하면 새 안내(새 id)를 보냄. 의뢰관리 ✏️ 수정 창은 저장 직전에 품목을 다시 읽어, 그사이 바뀌었으면 저장하지 않고 알림.
· 의뢰 품목이 안내 뒤에 바뀌면 고객은 답할 수 없음(409 `items-changed`). 같은 품목인지 보는 규칙은 `functions/api/mincharge.js` `sameItems` 와 `request-admin.html` `mcSame` 두 곳이 같아야 함.
· `request-admin.html` `MC_PRICES` 는 `request.html` `CALC_PRICES` 의 사본(가격표 5번째) — **요금을 바꾸면 함께 고칠 것.** 값을 정할 수 없는 품목(커튼·카페트·직접 입력·매장용 에어컨)은 일부러 없음 → 금액 직접 입력.
· 패키지 회원은 최저청구 면제라 카드에 권유를 띄우지 않고, 창을 열면 경고.

**설치보고서에도 집 배치도 (12/27)** — type `install` 에서도 같은 배치도(m59)를 씀. 저장 칸도 같은 `inspections.floorplan`(없으면 칸 자체가 없음). 세탁기/건조기·주방후드·커튼은 그대로 없음. `hhc-floorplan.js`·`iw7:core`·서버 변경 없음.
· **핀 번호**: 설치 에어컨에는 번호가 없으므로 `IW7.inst(저장 자료).U` 의 **차례대로** A1, A2… 로 봄(제품 줄 → 냉방 표에만 있는 것 → 냉매 표에만 있는 것). 번호를 따로 저장하지 않으므로 `IW7.inst` 가 묶는 차례나 규칙을 바꾸면 이미 저장된 보고서의 핀이 다른 에어컨에 붙음 — 바꾸지 말 것. 수량 2대인 줄도 핀은 하나.
· 작성 화면(`inspect-admin.html` m59, `I7()` 인 갈래): 위치는 m61 `setLoc` 으로 제품·냉방·냉매·누설 줄을 함께 바꿈. 줄을 지우거나 더해 번호가 밀리면 핀도 그 줄을 따라감(`moveRows`). 점검·출장·수리 ↔ 설치로 종류를 바꾸면 번호가 아니라 위치 이름으로 옮김(`turn`). `#fpl-card` 는 하나뿐이라 폼을 따라 자리를 옮김(`seatCard`).
· 종류(벽걸이·매립·천정)는 설치에 저장할 칸이 없어 묻지 않고, 보관함에 있는 `k` 도 그대로 둠.
· 고객 화면(`inspect.html` `units7`): 핀을 누르면 그 에어컨이 맨 위로 와서 펼쳐짐. 온도를 안 잰 에어컨의 핀은 「기록 없음」.

**출장점검 · 수리 보고서에도 집 배치도 (12/27)** — 점검보고서의 「집 배치도」(m59, 핀·실외기·종류·보관함 자동 불러오기)를 type `dispatch`(출장점검·수리, 구분이 없는 예전 것도)에서 똑같이 씀. 설치는 바로 위 항목, 세탁기/건조기·주방후드·커튼은 그대로 없음. 저장 칸도 같음(`inspections.floorplan`, 없으면 칸 자체가 없음).
· 쓸 수 있는 종류는 m59 의 `ON()` 한 곳에서 정함(배치도 파일을 못 불러왔을 때의 `collectData` 한 줄만 따로). 고객 화면은 `inspect.html` `units5`·`units7` 의 `plan5()`.
· 고객 화면은 출장·수리에서 적은 내용(온도·문제·조치 등)이 없는 에어컨을 목록에서 빼고(`has6`) 배치도에는 회색 핀으로만 둠(맨 위 항목). 작성 화면이 이를 알림(m59 `bare`, m58 의 `u.no` 와 같은 규칙).
· 저장된 보고서를 연 채 종류를 바꾸면 새 보고서가 되므로, 복제처럼 고객·주소가 달라지면 배치도를 빼 둠.

**점검 · 출장/수리 보고서: 에어컨 그림이 원인 부품을 정확히 가리키게 (12/26)** — 「컴프레서 정상, 실외기 PCB 불량」인데 7번 컴프레서가 빨강이던 것. `inspect.html`·`inspect-admin.html` 의 글 읽기 묶음(`pt9:start`~`pt9:end`)만 고침. 저장 자료 변경 없음 — 이미 저장된 보고서도 다시 저장하지 않고 고쳐져 보임. **두 파일에 글자까지 똑같이.**
· 먼저 「아니다」라고 말한 부분을 뺌(`negT`): 가능성은 낮으며·희박·배제·보기 어려움·확인되지 않음·「고장이 아닌/보다는」·특이사항 없음·비교적 균일·「작동하고 있는 것으로 판단」·저항값만 적은 말. 남는 문제가 없는 메모는 카드 상태에도 세지 않음(`sevN`).
· 원인과 결과: 「PCB 불량으로 컴프레서 멈춤」「인버터 과전류로 보호 정지」의 컴프레서·실외기·냉매는 결과라서 뺌. 「실외기 PCB」의 실외기는 콘덴서(6번)로 읽지 않음. 실외기 인버터·IPM 은 기판으로 봄.
· 컴프레서 점검 판정이 `ok` 면 글·전류 측정·온도차 때문에 7번이 나빠지지 않음. 예외(그대로 7번): 캐피시터, 압축 불량·압축력 저하, 고착·잠김, 소음·진동, 누유, 과열, 그리고 컴프레서에 바로 붙은 「불량·고장·파손·소손·교체·수리」(의심·추정·여부·가능성은 제외) — `ownC()`.
· 글이 실외기 기판이라고 분명히 말하면 8번을 실외기 쪽에 「실외기 기판(PCB)」로 표시(`P._eo`, 3D `opt.eo`). 글 하나라도 실외기 기판이라고 말하면 실외기 쪽이고, 실내기 기판·배선 고장을 같은 무게로 함께 적었을 때만 지금 자리(실내기). 잰 값만 적은 문장(정격 이하)은 문제로 세지 않음(`valS`). 실외기의 배선·통신·전원·단자·차단기 등도 콘덴서(6번)가 아니라 8번 「실외기 전기」(`outE`, `P._eo=3`). 온도센서·써미스터는 8번에 「실내기/실외기 온도센서」 이름으로(`senE`, 실외기 `P._eo=4`, 실내기는 자리 그대로 이름만 `P._en`; 어느 쪽인지 안 적으면 실내기). 실내기 배선·통신은 문제 낱말이 있을 때만 8번. 「배선 정상, 콘덴서 오염」처럼 한 줄에 섞이면 오염은 주의(`mixS`).
· 저장 때 「의견에 없습니다」 안내: 에어컨이 한 대뿐이면 이름이 없다는 이유만으로는 뜨지 않음(`miss()`).
· 설치·고정 문제의 소음·진동은 송풍팬(3번)이 아님 (2026-12-30): 소음·진동 + 고정·재설치·브라켓·수평 같은 낱말이 있고 팬·모터라는 말이 없으면 부위 키 `mount`(`RULES`/`PART`·`PKEY` 의 `fan` 바로 앞). 그림에 번호가 없어 `ORDER` 에는 넣지 않음 — 메모 글·사진·카드 상태는 그대로 나오고 그림에만 표시 안 됨. `P[k]` 를 읽는 곳은 `mount` 가 올 수 있음을 볼 것. 「고쳤는가」 판단(`asFan` 으로 감싼 `partsF`·`fixedS`·`joinM`)만 예전처럼 `fan` 과 한 부위로 봐서 조치 완료 상태가 바뀌지 않음.

**점검 · 출장/수리 보고서: 컴프레서 점검, 냉매 압력(운전 중 · 껐을 때) · 소비전류 · 명판 값과 사진 (12/26)** — `inspect-admin.html`(에어컨 창 → 실외기 측정), `inspect.html`. 모두 `measurements[]` 한 줄에 붙는 선택 항목이고, 넣지 않으면 저장 자료·고객 화면 어디에도 흔적이 없음. 새 컬렉션·규칙·서버 변경 없음.
· 컴프레서: `measurements[].comp` = {`type` `uvw`(인버터 3상)|`csr`(정속형 단상), 단자 사이 저항 `uv`·`vw`·`uw` 또는 `cr`·`cs`·`rs`(글자, Ω — `OL` 끊어짐, `NA` 못 잼), `ref` 제조사 기준, `judge` `ok`|`bad`|`check`|빈 글, `done` 이번에 교체·수리함, `memo`·`memo_en`, `photos`·`photoCaps`}. **절연저항은 새로 만들지 않고 그 줄의 `insulation` 한 칸을 같이 씀.**
· 판정은 사람이 누른 `judge` 만. 값이 이상하면 직원에게만 참고 알림이 뜨고 저장을 막지 않음. 기준은 `CP9.REF` 한 곳(제조사 기준이 아닌 참고값). 단상은 세 값이 원래 달라서 서로 비교하지 않고 R-S 가 C-R + C-S 와 맞는지만 봄. 불량 → 정비 필요, 추가 확인 → 관리 권장, 불량 + `done` → 조치 완료(`CP9.put()`). 이미 컴프레서 문제를 결함으로 적었으면 같은 말을 또 만들지 않음. 「정상」은 전기 부품만이라는 뜻(냉방 전체가 정상이라고 쓰지 말 것).
· 이름 붙은 값·사진: `measurements[].photoSet`{`pressure` 운전 중 냉매 압력, `press2` 껐을 때(OFF) 냉매 압력, `current` 소비전류, `nameplate` 명판} 칸마다 주소 1개, `press2`(글자, PSI), `plate`{`model`,`gas`,`charge` kg,`amps` A}. 운전 중 압력·전류 값은 예전 `hp`·`lp`·`current` 그대로. `press2` 는 바깥 온도에 따라 달라지므로 **운전 중 기준으로 판정하지 말고 상태·결론·할 일에도 쓰지 말 것.** 사진 틀은 설치보고서와 같은 `shotGrid`, 예전 `outdoorSets` 와 측정 사진 `photos` 는 그대로 둠.
· `CP9` 묶음(`cp9:core:start`~`end`)과 `MS9` 묶음(`ms9:core:start`~`end`, 이름·도움말은 여기만)은 두 파일에 글자까지 똑같이 — 한쪽을 고치면 다른 쪽에도 그대로.
· 고친 것: 실외기 측정에 이름·고압·저압이 없고 전류·절연저항이나 사진만 있으면 저장할 때 그 줄이 통째로 빠지던 것(`msrKeep`).

**설치 · 세탁기 보고서에 확인 안 함 · 에어컨별 사진 · 저장할 때 번역 (12/26)** — `inspect-admin.html`(m61 + 원본 입력 칸), `inspect.html`, `install.html`·`washer.html`(`?design=old`). 새 컬렉션·규칙·서버 변경 없음.
· 확인 안 함: 세탁기/건조기 `checklist[].result`, 설치 `testPower`·`testNoise` 에 값 `na`. 누르지 않은 항목과 값이 비어 있는 예전 항목도 `na`(예전 `ok` 는 그대로 정상). **읽을 때 「ok 가 아니면 이상」「bad 가 아니면 정상」으로 쓰지 말 것** — 세 가지를 모두 구분. `na` 가 있으면 고객 화면 결론은 「확인한 n개 항목은 정상」이고 확인하지 않은 것을 따로 적음(「모두 정상」·안심 문구 없음). 주방후드는 같은 입력 칸을 쓰지만 예전처럼 ok/bad 두 가지.
· 에어컨별 사진 6칸: `refrigTests[].photoSet`(명판·냉매 보유량·소비전류·배관 진공작업·기밀검사 실내기 측/실외기 측, 칸마다 주소 1개). 칸 이름은 작성 화면 `UNIT_SHOTS`, 고객 화면 `SHOT`(세 파일) — **칸을 더하거나 이름을 바꾸면 네 곳을 같이.** `refrigTests[].photos`(그 밖의 측정 사진)와 전체용 `installLeakPhotos`·`vacuumPhotos` 는 예전 그대로이고, 새 작성 화면에서 전체용 칸은 사진이 있을 때나 「공통 사진」을 눌렀을 때만 보임. 사진을 넣어도 누설 결과는 바뀌지 않음(「안 함」이면 알려 주기만).
· 저장할 때 번역: `translateInstallData()` — 고객 영어 화면에 나가는 한국어 칸마다 `_en`. 저장할 때마다 지우고 새로 만들고, 못 받으면(8초 한도) 비워 두고 저장은 그대로 → 고객 화면이 볼 때 번역. 고객 이름·모델명은 보내지 않음.
· 고친 것: 냉방·냉매 줄이 10개를 넘으면 1번 줄 사진이 10번 줄에도 붙던 것.

**설치 · 세탁기/건조기 보고서 새 디자인 (12/25)** — type `install`·`washer`(productType `top`|`front`|`dryer`)도 점검보고서와 같은 v5 · m58. 새로 저장하는 필드 없음. 주방후드·커튼은 그대로.
· 고객 화면은 `inspect.html` 한 곳이 그림(`#v5js` 「⑨」 묶음, `IW`·`L7`). `install.html`·`washer.html` 은 head 의 한 줄이 쿼리·해시를 그대로 붙여 `inspect?pg=install|washer` 로 넘기고, 넘어온 화면이 주소를 다시 `/install`·`/washer` 로 돌려 놓음 → **이미 보낸 링크·QR·링크 미리보기(og)는 그대로. 두 파일을 지우거나 og 를 옮기지 말 것.** `?design=old` 는 넘기지 않고 그 파일의 예전 화면. 그 한 줄을 지우면 예전으로 돌아감.
· 작성 화면은 `inspect-admin.html` m61 블록(틀·시트·보내기 창은 m58·m48 것을 씀, `window.__m58kit`). 설치는 에어컨 한 대 창에서 위치·온도·누설·냉매·제품을 함께 넣으면 네 표에 **같은 위치 이름**의 줄로 저장되고, 고객 화면은 그 이름으로 다시 묶음(이름이 비면 `AC 1` 식 임시 이름). 세탁기는 점검 항목을 「이상」으로 누르면 사진·메모 창이 바로 뜸.
· 결론 문장은 저장하지 않고 `iw7:core` 묶음(`IW7`)이 계산 — 두 파일에 글자까지 같은 코드라 **한쪽을 고치면 다른 쪽에 그대로 붙여 넣을 것**. 누설·12° 미만·기준을 벗어난 값·가동 불량·이상 항목이 있으면 「마쳤습니다」만 말하지 않고, 확인하지 않은 항목·재지 않은 온도는 「기록이 없다」고 말함.

**출장점검 · 수리 뒤에 할 일 3가지 (12/25)** — `inspect-admin.html` m60 블록(+ 「m60」 주석 줄들, 모듈의 `window.__dkdb`), 고객 화면은 `inspect.html` `past6()`. 모두 type `dispatch` 에만. 고객에게 자동으로 보내는 것은 없음.
· 백업(12/25): `backup-admin.html` 에 `insp_follow`·`floorplans` 추가. 새 컬렉션을 만들면 이 화면의 `GROUPS` 에도 한 줄 넣을 것.
· 재방문 예약: 처리 결과 「재방문 필요」 → 「재방문 예약 넣기」(작성 화면 · 저장 뒤 보내기 창). `bookings` 에 status `booked`(확정 전)로 1건, 확정은 예약관리에서. 같은 보고서로 두 번 안 들어가게 `insp_follow/{보고서ID}.rv.bk` 와 한 transaction 으로 씀. **예약 문서에 보고서 ID 를 적지 말 것**(예약은 고객에게 내려감 · `admin_memo` 만 빠짐). 예약관리에서 지우면 다시 넣을 수 있음.
· 수리 후 확인 안내: 목록 화면 상자. 방문 3~14일 뒤(m60 의 `FU_FROM`·`FU_TO`), 수리 · 완료 · 확정된 보고서만. 그 뒤 같은 고객의 새 출장/수리 보고서가 있으면 뺌. 직원이 문구를 보고 보냄(카카오 195자). 기록은 `insp_follow/{보고서ID}.fu`.
· 지난 수리 이력: 작성 화면에서 늘 직원만. 「고객에게도 보이기」를 켠 보고서에만 `inspections.pastFix`(최대 10줄 복사본)가 생기고, 끄면 칸 자체가 없음 — `/api/doc?t=inspection` 이 문서를 거의 그대로 내려보내므로 **꺼진 상태의 표시나 이력을 보고서 문서에 넣지 말 것**. 같은 고객·집·에어컨 규칙은 `functions/api/doc.js` `pickPrev` 와 같음(한쪽을 고치면 양쪽). 고객·주소·날짜·에어컨이 바뀌면 저장 때 빠지고, 복제하면 따라가지 않음.

**출장점검 · 수리 보고서 새 디자인 (12/25)** — type `dispatch`(dispatchKind `check`|`repair`, 구분이 없는 예전 것은 고객 화면이 수리로 봄)도 점검보고서와 같은 v5 · m58. 새로 저장하는 필드 없음(`verdict` 를 출장·수리에도 쓰되 비면 칸을 만들지 않음).
· 고객 화면 `inspect.html` `#v5js` 「⑧ 출장점검 · 수리」 묶음(`DK`·`L6`·`state6`·`op6`·`visit6`…): 결론 → 이번 방문(요청 → 원인 → 한 일 → 결과) → 수리 전·후 → 할 일 → 에어컨별 → 의견 나머지 → 점검표 → 사진 → 확인서. 의견 ①②③ 은 줄마다 이번 방문·할 일에 나눠 넣고 남은 줄만 의견에. `?design=old` = 예전 화면.
· 작성 화면 `inspect-admin.html` m58: 맨 위 「출장점검 | 수리」, 「이번 방문」(d-* 원본 칸을 읽고 씀), 「수리 전 · 후」. 배수배관 단추는 점검보고서에만(집 배치도 m59 는 12/27 부터 여기에도). 새 작성 화면에서는 손대지 않은 점검보고서 기본 항목이 출장·수리로 따라오지 않음.
· 결론 문장은 저장하지 않고 두 파일의 `state6()` 이 같은 규칙·문장으로 계산 — **한쪽을 고치면 양쪽**. 재방문·남은 문제·12° 미만·측정 불가가 있으면 「정상」·「완료」만 말하지 않음.
· 구분(dispatchKind)이 없는 예전 보고서는 열어서 저장해도 구분을 직접 고르기 전에는 빈칸 그대로(`__dkNone`).

**에어컨 종류 고르기 (12/25)** — 배치도에 에어컨을 놓을 때 벽걸이형·매립천정형·천정형을 한 대씩 고름. 보관함(`floorplan-admin.html` 「에어컨 위치」 아래 바)은 핀의 `k` 에, 점검보고서(m59 「고치기」 아래 「에어컨 종류」)는 `equipments[].acs[].type` 에 저장. 고객 화면 3D·형식 글자가 그 종류로 나옴(`inspect.html` buildAC 의 tyOf).
이름·글자 읽기·고르기 단추는 `hhc-floorplan.js` 의 `KIND`·`kindOf`·`kinds` 한 곳, 단추 그림은 `ac-kind-wall/duct/cas.webp`(고객 화면 3D 를 찍은 것). 설비 묶음을 종류별로 쪼개지 말 것(A1·A2 번호가 다시 매겨져 사진·온도가 다른 에어컨에 붙음).
새 보고서는 보관함의 `k` 로 저절로 채움(직원이 고른 에어컨은 그대로, 저장된 보고서는 안 바뀜). 묶음의 「형식」을 바꾸면 에어컨별 선택은 지워짐. 「보고서에 넣기」는 직원이 고른 종류(에어컨별 `me`·묶음 형식 `eq`)만 보관함의 `k` 를 바꾸고, 고르지 않은 에어컨은 저장돼 있던 `k` 를 남김.
「형식」만 바꿔도 보관함에 저장(대표님 지시): 고르는 순간이 아니라 **보고서 저장이 성공한 뒤** 그 집의 `k` 만 씀(m59 `kindsReady`·`kindsPlan`·`kindsSave`, `__fpdb.kinds` 트랜잭션). 같은 배치도(pid)를 쓰는 같은 집일 때만, 핀 자리·이름은 안 건드림. 기본 위치를 쓰던 집은 기본 위치를 그 집 것으로 옮겨 적고 `plans.*.pins` 는 그대로 둠. 실패해도 보고서 저장은 성공.
고르지 않으면 벽걸이형(대표님 지시): `k` 없음 = 벽걸이형(`HHCFloor.KIND0`)으로 보이기만 하고 `k` 를 저절로 써 넣지 않음. 점검보고서에서 직원이 대수를 넣을 때 「형식」이 비어 있으면 「벽걸이형」을 채움(불러올 때는 안 채움, `addEquip` 의 `typeDef`).
설비 줄(`acs`)이나 핀을 새로 만들어 담는 코드를 고칠 때 `type`·`k` 를 빠뜨리지 말 것. ⚠️ `?v=20261225a` 이전에 열어 둔 화면에서 저장하면 `k`·`type` 이 지워질 수 있으니 새로고침. PDF 분해 그림(`diagram`)도 종류별(카세트·덕트는 `indoorK`, 벽걸이·그 밖은 예전 그림 글자 그대로). 번호 1~10 은 `ORDER` 차례이고 PDF 에서 1.8배로 커지므로 번호 자리는 서로 36 이상 떨어뜨릴 것.

**실외기 놓기 · 멀티 실외기 (12/26)** — 배치도에 실외기를 놓음(m59 「실외기 놓기」, 보관함 「에어컨 위치」의 같은 단추). 방 안과 바깥벽 바로 밖(벽에서 .9칸, x·y 가 0보다 작거나 판보다 클 수 있음 → `at`·`roomAt` 에 넘기지 말고 `outRoom`) 둘 다. 종류는 일반(1대 연결)·멀티(`m`, 여러 대). 에어컨 한 대는 실외기 한 대에만.
자료는 에어컨 핀과 따로 `outs` 칸, 한 대도 없으면 칸을 만들지 않음. 읽기·이름·연결·고르기 상자는 모두 `hhc-floorplan.js` 의 `outsIn`·`outsOf`·`outsTo`·`outsLib`/`outsJoin`/`outsName`·`outTap`·`outKind`·`outBox` 한 곳. 연결은 보고서에서는 번호(A1), 보관함에서는 위치 이름이라 옮길 때 꼭 `outsName`/`outsJoin` 을 거칠 것.
작성 화면은 설비 줄을 따라가므로(`relink`) 에어컨을 지우거나 위치를 바꿔도 연결이 다른 에어컨으로 가지 않음. 보관함의 `outs` 는 직원이 실외기를 바꾼 때만 씀(집에 없으면 배치도 기본 위치 것을 씀 → 기본 위치에 실외기가 있는 집은 모두 지워도 다음 보고서에 다시 나옴).
실외기 측정값·설비 카드·상태 계산과는 잇지 않음. 고객 화면은 회색 네모 표시(누르는 단추 아님)와 아래 설명 줄. 실외기가 없는 배치도의 그림은 예전과 글자까지 같아야 함. ⚠️ `?v=20261226a` 이전에 열어 둔 화면에서 저장하면 `outs` 가 지워질 수 있으니 새로고침.
· **위아래로 쌓인 실외기**(대표님: 「한곳에 수직으로 여러대 설치되는 경우」): `outs` 에서 바로 앞 칸 위에 얹힌 것에만 `up:true`. 한 묶음은 배열에서 이어지고 아래→위 차례, x·y·f 가 같음. 자리가 같아도 `up` 이 없으면 묶음이 아님(예전 자료를 저절로 묶지 않음). 옮기기는 `outMove`, 더 놓기·순서·빼기·지우기·쌓기는 `outDo`, 묶음 찾기는 `outPile`·`outGroups` 로만 — 배열을 직접 자르면 묶음이 끊어짐. 끌어다 다른 실외기 위에 놓아도 저절로 쌓지 않고 「위로 쌓기」 단추만 보여 줌.
· 그림에는 묶음 하나(「실외기 3대」, 그림은 최대 3칸), 고객 설명은 「실외기 3대 (위아래로 설치)」 아래에 위에서부터 한 줄씩(위/가운데/아래, 4대부터 「1번째(맨 위)」…).
· 외벽: 저장된 x·y 는 그대로 두고 그릴 때만 벽에 붙임(`ouAt`, 화면이 넓으면 벽에서 떨어져 보이던 것). 그림 크기 24×21(묶음 24×26·24×29), 누르는 자리는 48px 그대로.
· **바로 옆 칸에 나란히 놓은 실외기**(대표님: 「실외기 바로옆에 실외기 배치할수 있게」 「그아래칸화면에 다른실외기 위치하고 보이게」): 저장 칸을 더하지 않음. 같은 방(또는 같은 외벽)에서 x 나 y 가 같고 **꼭 1칸** 떨어진 것이 「붙은 것」(`outRows`). 쌓은 것(`up`, 한 자리·한 그림)과 다름 — 그림도 이름도 저마다. 그릴 때는 칸이 아니라 **px 로 붙임**(`SGAP`, `ouAt` 의 `w`)이라 화면 폭이 달라도 벌어지거나 겹치지 않음.
· 놓기·끌기는 `apartO`: 겹치거나 거의 붙으면 놓은 쪽의 바로 옆 칸으로, 자리가 모자라면 붙은 줄을 조금 밀고(`mv` → 두 화면이 `F.outShift`) 말로 알림. 「실외기 놓기」 중에는 이미 놓인 실외기 위를 눌러도 새로 놓음. 정말 위에 겹쳤을 때만 「위로 쌓기」를 물음. 단추는 `outDo` 의 `t`·`b`·`l`·`r`(보이는 그림 기준, 뒤집기 반영은 `outWays`)이고 못 놓는 쪽은 잠김.
· 이름은 `rowLay` 가 저마다 그림 옆에 적고, 자리가 없을 때만 하나로 묶음(「실외기1·2」). 폭 1칸 방은 이름을 벽 밖에, 방 이름은 방 안 빈자리나 방 바로 밖에(`rowSlim`·`tuck`). ⚠️ 붙은 줄이 없는 그림은 예전과 글자까지 같아야 함.
· 이름이 겹치면 두 번 더 풀고 에어컨 이름도 두 줄로 꺾는 것(`fit` 의 `ouy`)은 실외기가 있는 그림에서만. ⚠️ `?v=20261226b` 이전에 열어 둔 화면에서 저장하면 `up` 이 지워져 겹쳐 보일 수 있으니 새로고침.

**한 방에 에어컨 2대 이상 (12/26)** — 점검보고서 배치도(m59)도 보관함처럼 이미 에어컨이 있는 방에 놓으면 다음 번호(안방2·방1-2)로 놓음(`nameFor(…, true)`). 놓여 있던 핀을 옮긴 때만 「A3과 위치 바꾸기」 단추로 예전처럼 서로 바꿈.
글 속의 이름이 어느 에어컨인지는 `locHit`(`loc2:start~end`)로만 볼 것 — 「안방2: 누설」이 안방에 붙지 않게. `inspect.html`·`inspect-admin.html` 에 똑같이 들어 있으니 **한쪽을 고치면 양쪽**.

**배치도 보관함 (12/24)** — 새 화면 `floorplan-admin.html` (직원앱 「청구 → 배치도」, 앱 사용자 메뉴 id `floorplan`). 콘도 목록·찾기, 새로 만들기·고치기·복사·숨기기, 동호수 여러 개 더하기(집마다 좌우 뒤집기)·빼기.
여러 집이 쓰는 배치도를 고치면 그 집들의 새 보고서에 모두 적용(저장 전에 묻고 「새 배치도로 저장」도 가능). 저장한 보고서는 복사본이라 안 바뀜. `units.pins` 가 비어 있으면 보고서에서 설치 위치대로 자동으로 놓임.
점검보고서(m59)는 새 보고서 시작·「집 배치도」 창을 열 때 보관함을 다시 읽음.
「콘도명 고치기」는 콘도키(문서ID)가 바뀌면 문서를 옮기고(runTransaction 으로 새 문서 쓰기+옛 문서 지우기) 이미 있는 콘도면 물어본 뒤 합침. `floorplans` 의 **있는 콘도는 updateDoc 으로만** 쓸 것(setDoc 이면 옛 자리에 반쪽 문서가 생김).

**배치도 끌기 멈춤 수정 (12/24)** — 방을 1칸으로 줄이는 순간 잡고 있던 손잡이를 화면에서 지워, 판 바깥에서 손을 떼면 끝 신호를 놓치고 만들기 창이 멈추던 결함을 고침. 끌기(방·손잡이·칸·벽·에어컨 위치)는 모두 `track()` 하나로 따라감. 새 끌기를 만들 때도 `track()` 을 쓰고, 끄는 동안에는 잡고 있는 요소를 DOM 에서 지우지 말 것. 시험할 때는 판 바깥·창 바깥에서 손을 떼는 경우도 꼭 볼 것.

**배치도 방 최소 1칸 (12/24)** — 방은 1×1칸까지 줄일 수 있음(전에는 2×2칸). 깎이지 않은 칸이 하나는 있어야 함(`fault`). 폭이 1칸인 방은 `slim(r)` 로 가려 손잡이를 방 바깥으로 빼고, 핀을 26px 로, 이름을 최소 9px 까지 줄임(그래도 안 들어가면 고객 화면에서는 이름을 적지 않음). 2×2칸이 들어가는 방은 `slim` 이 아니며 그림이 예전과 같아야 함. 저장 자료의 모양은 바뀌지 않음.

**배치도 벽 지우기·긴 문 (12/24)** — 「벽·문·창문」 안의 「벽 지우기」와 문 종류 「긴 문(현관문)」. 방의 `b` 에 낱말 두 가지를 더함: `x` = 지운 자동 벽(예 `xv5,2,3`, 끝 숫자는 길이), `g` = 긴 문(두 칸, 예 `gh0,3,1`, 끝 숫자는 방향 0~3). `x` 는 저절로 그려지는 벽 자리에만, 문·긴 문·창문은 남은 벽 위에만 있음(`assign` 이 거름). 두 방의 짝이 달라지면 지운 표시가 빠져 벽이 다시 생김.
⚠️ `?v=20261224g` 이전에 열어 둔 화면에서 배치도를 고쳐 저장하면 `x`·`g` 가 지워짐. `hhc-floorplan.js` 를 고치면 네 화면(`inspect-admin`·`inspect`·`presite`·`floorplan-admin`)의 `?v=` 를 함께 올릴 것.

**배치도 벽·문·창문 (12/24)** — 만들기·고치기 창의 「벽·문·창문」. 직접 넣은 것은 방의 글자 칸 `b` 하나에 담음(없으면 칸도 없음). 빈칸으로 나눈 낱말 = [없음 벽·d 문·w 창문][h 가로선·v 세로선]x,y,n(예 `'h1,2,3 dv4,1,3 wh0,0,4'`). x·y 는 그 방의 x·y 에서 잰 칸, n 은 벽·창문은 길이, 문은 방향 0~3.
⚠️ 방을 옮겨 담을 때 `s` 와 `b` 를 모두 빠뜨리지 말 것(`HHCFloor.bare` · `mirror` 사용). 벽은 방 안쪽이나 저절로 벽이 생기지 않는 두 방 사이(OPEN)에만, 문·창문은 벽 위에만 있음(비스듬한 벽은 안 됨). 두 방 사이의 것은 왼쪽·위쪽 방에 담음(`assign`). 방 배치를 바꾸는 기능을 더하면 `commit` 을 거칠 것 — `settle` 이 벽·문·창문의 자리를 다시 맞춤.

**배치도 방 다각형 (12/24)** — 만들기·고치기 창의 「모양 바꾸기」(칸 더하고 빼기 · 모서리 깎기) · 「옆 방과 합치기」. 네모가 아닌 방은 감싸는 네모 `x,y,w,h` 에 모양 글자 `s` 를 더함: 윗줄부터 한 칸에 한 글자, 줄은 `/`(예 `'111/001'`). 1 방, 0 빈 칸, a·b·c·d = 왼쪽 위·오른쪽 위·오른쪽 아래·왼쪽 아래를 비스듬히 깎은 칸. **네모인 방에는 `s` 를 넣지 않음**(예전 자료와 같음).
⚠️ 방을 옮겨 담을 때 `s` 를 빠뜨리지 말 것(`HHCFloor.bare` · `mirror` 사용). 겹침과 핀 위치는 감싸는 네모가 아니라 실제 칸으로 판단(`roomAt` · `at`). 방 배치를 고치면 핀 자리가 여전히 같은 이름의 방 안이거나 그 방을 통째로 합친 방 안일 때 기본 에어컨 위치가 남음(`keep`).

**배치도의 기본 에어컨 위치 (12/24)** — 동호수가 없어도 배치도 자체에 에어컨 위치를 정함: `plans.{pid}.pins`(`units.*.pins` 와 같은 모양, 없으면 칸도 없음). 집에 따로 정한 위치가 있으면 그 집 것만, 비어 있으면 기본 위치를 씀(`HHCFloor.pinsOf`, 섞지 않음).
⚠️ 이미 있는 `plans.{pid}` 를 **통째로 쓰면 기본 위치가 지워지므로 칸마다 쓸 것.** 기본 위치는 보관함에서만 정하고, 보고서는 방 배치를 고쳐 맞지 않게 된 핀만 뺌. 보고서가 집 위치를 처음 저장할 때는 점검하지 않은 자리도 기본 위치에서 옮겨 적고, 결과가 기본과 같으면 집 pins 는 비워 둠.

**배치도 보관함 에어컨 위치 · 완전히 지우기 (12/24)** — `floorplans.units.{동호수키}.pins` 는 보관함(「에어컨 위치」)과 점검보고서(m59)가 함께 씀. 바뀐 이름만 칸마다 쓰고, 보고서에 없는 에어컨의 자리는 지우지 않음(m59 store 의 merge — 5대 중 2대만 점검해도 3대가 남음).
같은 배치도의 다른 집에 복사 · 여러 집 지우기 · 되돌리기는 한 번의 쓰기로. 새 보고서의 「저장한 에어컨 위치로 채우기」는 빈 설치 위치만 채우고 에어컨 대수는 바꾸지 않음(점검하지 않은 에어컨이 고객에게 나가지 않게).
「완전히 지우기」는 배치도와 그 배치도를 쓰는 집을 runTransaction 으로 함께 지우고 되돌릴 수 없음. 마지막 배치도면 콘도 문서도 지움. 저장한 보고서는 사본이 있어 그대로. 보고서에서 저장할 때 보관함에 없는 배치도는 몰래 다시 만들지 않고 알림(store 의 check).
핀 이름 붙이기 · 자동 자리 · 옮기기는 `hhc-floorplan.js` 의 nameFor · seat · fromNames · byName · keep 한 곳에만. 이 파일을 고치면 네 화면의 `?v=` 를 함께 바꿀 것.

**층별 배치도 · 주택 (12/24)** — 만들기 창 「+ 층 추가」(지하·1·2·3층·다락). 고객 화면·PDF 는 아래층부터 차례로, 영어는 1층 Ground Floor·2층 First Floor(층이 여럿인 배치도가 든 보고서만. 나머지는 예전 「2F」).
핀을 만들거나 옮길 때는 `{x,y}` 를 직접 쓰지 말고 `HHCFloor.pin(x,y,f)`, 핀이 있는 방은 `roomAt` 대신 `HHCFloor.at(rooms,pin)` 을 쓸 것(층이 빠짐). 메모와 에어컨 위치를 견줄 때는 `HHCFloor.toks`.
주택은 `floorplans` 이름이 「길 이름, 동네」, units 가 집 번호. 주소가 애매하면 **자동으로 넣지 않는 것이 원칙**이니 `house()` 규칙을 느슨하게 하지 말 것(다른 집 배치도가 고객에게 나감).

**배치도 방 이름 직접 적기 (12/24)** — 만들기·고치기 창의 「이름 바꾸기」「방 추가」에 입력칸(12글자까지, 여러 개 둘 수 있는 이름 말고는 중복 불가). 위치와 방을 맞출 때 `r.n===` 로 비교하지 말고 `HHCFloor.roomFor` 를 쓸 것.
영어 고객 화면에서 사전에 없는 방 이름은 에어컨 위치와 같은 번역(`locName`)을 거침.

**점검보고서 집 배치도 (12/24)** — `inspect-admin.html` 「에어컨별」 맨 아래 「집 배치도」(선택 항목, m59 블록) + `inspect.html` v5 「에어컨별 상태」 맨 위 + 새 파일 `hhc-floorplan.js`.
기본 배치(방 2·3·4개)에서 방을 옮기고 크기를 바꿔 만들고, 에어컨 핀은 설치 위치대로 자동 배치. 핀을 다른 방에 놓으면 설치 위치도 m49 와 같은 길로 바뀜.
주소(없으면 고객명)에서 콘도명·동호수를 나눠 `floorplans` 보관함에서 찾음: 같은 동호수 + **새 보고서**일 때만 자동으로 넣고, 같은 콘도는 목록(같은 라인 먼저)에서 고름. 저장된 보고서는 열기만 해서는 안 바뀜.
보고서에는 `inspections.floorplan`(v, w, h, rooms, flip, pins, pid) 복사본만 저장 — 고객에게 그대로 내려가므로 콘도명·동호수·배치도 이름을 넣지 말 것. 배치도가 없으면 칸 자체가 없고 고객 화면도 예전 그대로.
점검보고서(type inspect)와 출장점검·수리(dispatch)·설치(install)(둘 다 12/27 부터 — 11장 위쪽 항목). 세탁기/건조기·주방후드·커튼에는 없음.

**메모장 접수 안내 = 진행 안내장 (12/18)** — `memo-admin.html` 🛠 수리요청 「📥 방문 접수」 · 🧺 커튼세탁 「① 접수 완료」 문구를
의뢰관리 접수완료 안내와 같은 모양으로 바꾸고 📍 진행 안내장 링크(`/go?j=m:메모ID&c=고객ID&vi=ir|ct`)를 넣음. 새 건 「저장 후 발송」은 접수 안내가 먼저 선택됨.
`/api/job` 이 `m:` 를 받아 메모를 안내장 모양으로 돌려줌(전화번호·관리자 메모·진단 결과는 안 보냄, 확정 = 작업방문등록 안내 발송),
`go.html` renderMemo: ① 접수 ② 일정 안내(왓츠앱 「OK」 회신) ③ 확정+작업방문등록 ④ 완료(커튼은 수거·세탁 문구).
`/api/note` 도 `m:` 를 받아 고객 요청을 메모 `cust_notes` 에 쌓고 메모장 카드에 노란 칸(✓ 확인)으로 보임.
링크 미리보기: 수리 `og-received-repair` · 커튼 `og-pickup` (vimg.js `/go` vi=ir·ct)

**비용청구 영수증 자동 읽기 개선 (12/18)** — `expense-admin.html` 「영수증 자동 읽기」 구역(rc-). ① 날짜: 저장용 문서 모드 사진 대신
「맞추기」 모서리(파일의 `_scan`)로 원본을 긴 변 3200px까지 다시 잘라 색 그대로, 글씨가 크게 보이게 위→아래 조각(최대 5)으로 보냄.
날짜가 없거나·애매하거나·연도가 이상하면 위/아래를 크게 잘라 날짜만 한 번 더 확인(`receipt_date`). 날짜 글자 풀이 보완(November·Disember·Mac,
앞뒤 시간, 301126·20261130, 연도만 틀린 경우 올해로). ② 품목 자동 분류: 영수증 물건 → `CATS` 품목 칩(노란 테두리), 같은 가게 지난 기록(비고 칸 상호)
참고, 손으로 칩을 누르면 덮어쓰지 않음. 비고 = 상호 · 산 물건.

**마이페이지 ↔ 홍보 화면 오가기 (12/17)** — 새 공용 스크립트 `hhc-myback.js`: 마이페이지에서 넘어온 같은 탭에서만
왼쪽 아래 「← 마이페이지」 버튼(명함으로 버튼과 같은 모양 `.hhcbk`). `my.html` 이 떠날 때(pagehide) 주소를 sessionStorage
`hhc_my_back` 에 저장하고, 홍보 화면(home·event·membership·guides·refer·review·hp-guide·evoucher·coupon-info·draw·request·namecard)은
같은 창으로 연다(문서·왓츠앱은 새 탭 그대로). 이 12개 화면에는 `<script src="/hhc-myback.js?v=…" defer>` 한 줄이 들어 있으니
새 홍보 화면을 만들면 같이 넣을 것. 이달의 혜택 카드는 품목·방식별 행사 가격 줄 + 각 탭 「전체 보기」 단추

**협업 방식** — Claude Code 코드 탭 총괄 체제로 전환. `CLAUDE.md`(총괄 규칙)와
담당 에이전트 4개(`.claude/agents/` ops·homepage·namecard·accounting) 추가, 10장 협업 흐름 개편

**연말 룰렛 이벤트** — 룰렛 화면(`draw.html`·`/api/draw`)·추첨 관리(`draw-admin.html`):
최고 경품 직접 지정(⭐)·상품 ▲▼ 순서·🧪 시험 돌리기·당첨 삭제(당첨 수·참여 횟수 되돌림)·
당첨 내역 🔗 고객 연결(전화번호 끝 8자리로 찾기) · 회전은 자바스크립트로 항상 5초(폰 「애니메이션 줄이기」 대응) ·
안내 페이지 `/xmas-event` · 홈 첫 화면 배너(#3 하얀 화면 사고로 되돌린 뒤 안전장치 넣어 #5 재반영) ·
전자명함 이벤트 카드(이벤트 종료일이 지나면 자동 숨김) · 마이페이지 연말 카드(3D 산타) ·
고객관리 🎯 이벤트 당첨 칸·「초대 보내기」 발송 · 링크 미리보기(`og-draw-xmas.jpg`) ·
인보이스에서 당첨 쿠폰 사용(저장 시 `draw_wins` 사용 완료, 빼면 되돌림)

**일정 변경 동의** — 확정 예약 「📆 일정 변경 동의 요청」(`move.html`·`/api/move`):
후보를 보내고 고객이 골라 동의하면 예약·캘린더 자동 변경 · 「저장만」 후 나중에 📤 보내기(보낸 날·횟수 기록) ·
동의 후 관리자 앱이 「변경 안내 보낼까요?」 묻고 변경 안내장 발송

**예약보증금** — 안내장 `/deposit`(`/api/deposit`) · 예약관리·고객 상세 납부 상태 ·
납부 확인 시 영수 인보이스(결제완료) 자동 작성 · 서비스 인보이스 자동 상계 ·
예약 없이도 보내기(12/28 — 고객 상세 「💰 예약보증금 안내 (예약 없이)」 → `booking-admin.html?from=deposit`, 저장할 때 `bookings` 에 `status:'deposit'` 1건, 예약 목록 「💰 예약 없는 보증금」 묶음) ·
회계에서 이중 집계 방지(영수 인보이스=선수금, 상계분은 입금에서 빼고 「보증금 상계」 표시)

**예약·일정** — 구글 캘린더 「HHC 예약」 내보내기(저장 즉시 반영, `worker.js`·`hhc-calpush.js`) · 고객 상세 「↩ 확정 전으로 되돌리기」 ·
가드하우스 도착 안내에 출입 수속 시간 · 후보 마감 규칙(다른 방문 전후 1시간·캘린더 수기 일정·말레이시아 공휴일) ·
「마감 안내로 정리」·처리 기록(`closed_log`)

**관리자 앱 사용자** — 초대 QR · 가입(`join.html`) · 승인(메뉴 고르기, 추첨 이벤트 포함) · 사용 중지 (`/api/team`, `hhc-auth.js`)

**회계관리 분리** — 회계관리를 별도 앱(`acct.html`·`acct-admin.html`·`/api/acct`)으로 분리,
관리자 앱 「기타」에 메뉴 · 기간 직접 지정 · 매출관리·비용관리

**점검보고서 작성·고객 화면 개선 1~3단계 (12/15)** — 작성 화면(`inspect-admin.html`, 덧붙인 모듈 m26~m56 층):
m55 「남은 일」 목록(필수 ❗·권장 ⚠️, 누르면 그 칸으로) + 아래 고정 바(이전·다음·임시저장·미리보기·저장, PC·폰 공통 — 옛 m26 폰 바·m36 PC 이전/다음은 이 바가 켜지면 숨김) ·
m28 판정 추천 기준(누설·위험도 상 → 🔴 / 정비 필요·ΔT<12·위험도 중 → 🟠 / 주의 → 🟡, 기사가 고른 판정은 「적용」을 눌러야만 바뀜, 간편 작성 마무리 버튼도 이 추천을 씀) ·
m56 에어컨별로 보기(탭·좌우 밀기, 숨기기만 하고 저장 자료 불변, 2대 이상일 때 기본 켜짐·기기별 기억 `hhc_m56`) · 사진 종류 먼저 고르고 찍기(온도 → 기존 판독 `handleCuPhotos`) ·
m43 지난 점검 「설비만 복사」. 고객 화면(`inspect.html`): 맨 위 「한눈에 보기」(결론 한 줄·해야 할 일) · 권장 정비 「예약하기」(의뢰서 `pk` 주소값으로 미리 채움, request.html 무변경) ·
지난번과 비교(`/api/doc` 가 `prev={date,ev,u:[{l,dt}]}` 만 덧붙임 — 같은 ca_link 또는 전화+이름 둘 다 같고 주소 다르면 제외, `doc.js` `pickPrev`) ·
냉방 기준 12°C 하나로 통일(고객 화면도 12°C 미만 = 정비 필요) · 미리보기(`?preview=1`)에 「아직 저장 전」 띠 · 세척 전·후 겹쳐 보기는 만들었다가 대표님 지시로 삭제(나란히 유지) ·
`inspectadmin.html` 이 큰 사본으로 남아 있던 것을 길 안내 스텁으로 되돌림(3장 규칙대로)

**점검보고서 새 디자인 · 작성 화면 개편 (12/23~24)** — 에어컨 점검보고서(KIND `inspect`). 출장점검·수리는 12/25 에 같은 디자인으로(위 기록), 설치·세탁기도 12/25(위 기록), 커튼·후드는 그대로.
· 고객 화면 `inspect.html` `#v5css`·`#v5js`: 결론 문장 → 온도차 그래프 → 할 일(기한·사진) → 에어컨별(펼친 칸에서만 3D) → 의견 → 점검표 → 다음 관리 → 확인서. 예전 날짜 보고서도 새 디자인. `?design=old` = 예전 화면.
· 작성 화면 `inspect-admin.html` m58: 고객 보고서와 같은 순서, 에어컨은 시트에서 한 번에 수정, PC(1100px~)는 오른쪽에 실제 고객 화면. 입력 칸·`collectData()`·`saveReport` 는 그대로 원본. 되돌리기: 더보기 → 「예전 화면」(이 기기 localStorage `hhc_m58`='0').
· 새 작성 화면은 배수배관 주의·권장 정비를 자동으로 넣지 않음(보고서 틀에 「주의」로 있어도 꺼진 채 시작) → 에어컨별 아래 「배수배관 주의 · 권장 정비 추가」 한 번으로 넣고 「빼기」로 되돌림(원본은 m38 배수 자료, 12/24 대표님 지시). 「문제」 단추는 종전처럼 한 장짜리 첨부 창(m45 저장 코드 그대로). 예전 화면(`hhc_m58`='0')은 예전 동작 그대로.
· 두 화면이 함께 지키는 약속(한쪽만 바꾸지 말 것): ① 상태 이름 정비 필요/측정 불가/관리 권장/조치 완료/정상 ② 결론 문장은 저장하지 않고 같은 규칙으로 계산(공용 결함·공용 누설이 있으면 「모두 정상」이라고 하지 않음) ③ 기한은 권장 정비 설명 속 「N주/일/개월 안에」 문구 ④ 새로 저장하는 필드는 `verdict`·`verdict_en`(고객에게 한 줄 설명)과 아래 사진 제목뿐.
· 고친 결함(12/23~24): 저장된 보고서를 열기만 해도 「빠른 보고서」가 판정을 「정상」으로 바꾸고 배수배관 주의·권장 정비를 더하던 것(예전 화면 포함) · 「열교환기 냉각편차」가 저장본에도 더해지던 것 · 앞서 연 보고서의 배수 선택이 남아 다음 보고서의 배수 비고 에어컨 이름이 바뀌던 것. `editReport` 가 저장본을 여는 동안 `__edOpen` 을 켜 두며, 새 보고서용 자동 채우기를 더할 때는 `currentEditId`·`__edOpen` 을 꼭 확인할 것. 이미 바뀐 채 저장된 자료는 고치지 않음.
· 사진 제목(12/24): `coolUnits[]`·`measurements[]` 의 `photoCaps`, 수리 후 사진은 `fix.aPhotoCaps`(직접 쓴 제목만 `_en`) — 사진 배열과 같은 순서·길이, 빈 글 = 기본 제목. 맨 위 단계의 `photoCaps`(문구 설정)와는 다른 것. 제목이 온도 측정·냉매 압력·전류·절연저항이면 수리 전 | 수리 후 나란히 보기에 들어감
· 「조치 완료」 규칙(12/24): 결함 모두 완료 + 수리 후 값 정상 + 누설·주의 항목 없음이면 같은 부위 문제 사진·메모는 남은 문제로 세지 않음. `inspect.html` `cure()`·`partsOf()` 와 `inspect-admin.html` m58 `curedParts()`·`partsOf()` 가 같은 규칙 — 한쪽을 고치면 양쪽
· 「조치 완료」 메모 규칙(12/28): 문제 사진·현장 메모가 스스로 「고쳤고, 그 뒤 정상을 확인했다」고 말하면(예 「캐피시터 고장. 교체수리후 정상작동 확인됨」) 남은 문제가 아니라 `u.done`(`_memo`)으로 세어 「조치 완료」. 판정은 `fixedS()`(pt9 묶음 안 — 두 파일이 글자까지 같아야 함) 하나이고 `memoIss`·`collectU`·m58 `memoAdd`·`acStat` 이 함께 씀. 필요·권장·예정·임시·여부·예상, 정상 확인 뒤의 다른 문제, 고친 부품과 다른 부위의 문제가 있으면 경고 그대로(애매하면 경고). 온도차 12° 미만·누설·냉방 불량·주의/정비 항목·다른 결함·메모가 있으면 그쪽이 이김. 이 `_memo` 는 위 12/24 규칙의 「완료된 결함」으로 세지 않음. **두 줄 이상으로 나눠 적어도 됨**(12/28 — 「캐피시터 고장⏎교체수리후 정상작동 확인됨」): 같은 메모 안에서 이어진 줄을 `joinM()`(역시 pt9 묶음 안)이 「. 」으로 이어 `fixedS()` 가 맞다고 할 때만 한 줄로 합침. 다른 위치·에어컨을 말하는 줄에서 끊고, 다른 사진의 메모끼리는 합치지 않음. 남은 줄이 부품 이름 없이 문제를 말하거나(「다시 고장남」·「재방문 필요」), 이름 없는 수리(「교체 후 정상」)인데 위에 다른 고장이 남으면 경고 그대로. 현장 메모(`#m31-memo` → `memoPartsFromField`)는 **저장할 때** 합쳐 `memoParts[].t` 한 줄로 넣음 — 부품 낱말이 없는 줄은 정해진 수리 말만 있을 때(`plainL`) 합치고, 「고객:」 줄과 금액·이름이 섞인 줄은 고객 자료에 넣지 않음. 그래서 **이미 저장된 보고서의 현장 메모는 다시 저장해야 바뀜**(문제 사진 메모는 저장하지 않아도 바로 바뀜). **현장 메모의 시각**(12/28 — 「🕘 시각 넣기」의 `[14:30]`, 줄 맨 앞에 손으로 쓴 「14:30」)은 메모칸에는 그대로 두고, 읽을 때 `timeM()`(loc2 묶음 — 두 파일 같음)으로 먼저 떼어 시각 없는 메모와 똑같이 저장. 전에는 위치가 「[14」로 저장돼 그 고장이 고객 화면에서 빠지고 「고객:」 줄이 고객 자료에 들어갔음. 그렇게 저장된 옛 `memoParts` 는 `partM()` 이 「30]」 조각과 「고객」 줄을 숨기되 **에어컨 상태는 바꾸지 않음**(고장 줄만 남고 「교체 후 정상」 줄은 빠져 있을 수 있어서) — 상태와 저장된 자료는 그 보고서를 다시 저장해야 바로잡힘. 메모를 읽는 코드를 새로 만들면 `timeM()` 부터 거칠 것. **고객 말을 적은 줄**(12/28 대표님 「고객 줄도 막아줘」): 「고객:」뿐 아니라 「고객님: · 고객 요청: · 손님: …」, 「고객 거실2 소음 난다고 함」도 `custM()` 이 걸러 `memoParts` · 최종 의견(자동 작성) · 현황판 · 빠진 문제 알림에 넣지 않음. 「고객 요청으로 캐피시터 교체 후 정상작동 확인」처럼 우리가 한 일, 「고객 대기실: …」 같은 장소, 줄 앞이 아닌 「…. 고객 확인 완료」는 그대로. 옛 저장본은 `/api/doc` 이 보낼 때 `dropCust()`(`functions/api/_lib/custline.js`)로 뺌 — 고객 화면에서 어느 에어컨에도 안 붙어 보이지 않던 줄만(이미 보낸 보고서의 상태·글이 바뀌지 않게), 저장된 자료는 그대로. `/api/my` 는 `memoParts` 를 아예 보내지 않음. 현장 메모의 「📋 의견 메모칸으로 보내기」(세탁기·후드 → 최종 의견, 설치 → 테스트 메모)도 `noCust()` 로 고객 말을 빼고 옮김. **한 줄 중간의 고객 말**(「거실2: 배관 불량. 고객 요청: 리모컨 교체」)은 `custN()` 이 그 자리에서 줄을 나눠 `custM()` 이 거르게 함 — 저장·의견·현황판·보내기 모두 `custN()` 부터 거칠 것. 「고객 확인 완료」·「고객 동의 후 교체」는 그대로 둠. 서버(custline.js)는 줄 중간을 거르지 않음: 옛 보고서에 이미 보이던 글이라 그 보고서를 다시 저장해야 빠짐. `timeM`·`custM` 은 inspect-admin.html 과 custline.js 가 글자까지 같아야 함

**점검보고서 작성 4단계 (12/16)** — 「📋 보고서 틀」 여러 개(m34 이어 씀: `settings/insp_presets` {sets,active} + 옛 `settings/insp_preset` = 기본 틀, 이번 보고서만 다른 틀 고르기 · 이름 바꾸기 · 삭제 · ⭐ 기본 지정, 화면 문구 「묶음」→「틀」) ·
온도 칸 숫자 키패드 · −0.5/+0.5(빈 칸이면 흡입 28.0 · 토출 9.5부터, `CU_START`, 수리 후 칸도 같음) · 냉방 차이 막대(15↑ 양호 · 12~15 정상범위 · 12↓ 저하) ·
⑪ 모듈끼리 서로 다시 그리던 고리 끊기(m27↔m28·m36·m44·m45 같은 값이면 안 씀, m28·m55 0.15초 한 번, m42 현황판은 이벤트 + 2초 확인) — 대기 중 다시 그림 약 200건/3초 → 0~1건, 판정 추천 지연 0.8~1초 → 0.15초

**점검보고서** — 세탁기 통돌이(위로 여는) 그림 · 건조기 보고서 표시 · 루버·스텝모터 부위(⑩) 추가 ·
세척 작업 내역 ▲▼ 순서 · 고객용 보고서 회사 전화번호 오타 수정(+60 17-247 2774)

**인보이스·마이페이지** — 결제완료 인보이스는 「확정 전」이어도 고객에게 표시 ·
계약서에 연결된 인보이스는 이름·전화가 달라도 마이페이지 목록에 함께 ·
회원정보가 늦게 정해져도 월 프로모션·회원 할인 다시 맞춤(패키지 50%·VVIP 30%)

### 2026-11

**보안 강화(11/09)** — 0단계 보안 헤더·검색 차단 → 1단계 관리자 공통 로그인(`hhc-auth.js`, Firebase Auth) →
2단계 고객 화면을 서버 창구(`functions/api`)로 전환 → 3단계 준비(일정 위젯 로그인·Firestore 규칙) ·
마이페이지 본인 확인(휴대폰 인증코드) · 관리자 휴대폰 보호 · 백업·복원 화면(`backup-admin.html`)

**마이페이지** — 새 디자인(C안)으로 교체(옛 화면은 `my-old.html` 보관) · 「지금 확인하실 일」 배너(보고서 종류별·사진 배경) ·
내 문서 타일·회원권 3D 카드 · 고객 앱 알림(웹 푸시, 매일 09:00 MYT 방문 전날·결제 알림, `/api/cpush`) ·
홈 화면 설치 안내 · 지인 추천 카드

**점검보고서** — 작성 화면 단계별 개편(6단계)·간편 작성·중간 저장 · 최종 의견 자동 작성(Claude, v7~v10) ·
사진 자동 분류·온도 판독 · 커튼·쇼파·매트리스·주방후드·설치보고서 추가 ·
고객용 보고서 새 디자인(v2·v3, 에어컨별 카드·상세) · 출장점검/수리 구분 · 「측정불가」 · 수리 의향서

**고객 안내장(새 페이지)** — 추가비용 `/fees` · 공동계약 `/joint` · 가입 감사 `/welcome` · 방문 시간 양해 `/visit-pm` ·
작업 완료 감사·청구 `/thanks` · 진행 안내 `/go` · 예약 변경·취소 `/change` · 접수 정리 `/closed` ·
커튼 수거세탁 `/pickup` · 이사 나갈 때 `/moveout` · 출장점검 비용 확인 `/visit-fee` · 해피포인트 `/hp-guide` ·
회원권 양도·상품권 전환 `/transfer`·`/transfer-in` · 세척 방법 비교(에어컨 4가지·커튼 3가지·매트리스/쇼파 2가지) ·
에어컨 안내장 7종 실사 3D 개편 · 3D 세척 범위 영상 `/ac-3d-scope`

**발송** — 발송 문구 공통 파일 `hhc-sendmsg.js`(버전 번호로 갱신) · 📨 메시지 관리실(`msg-center.html`) ·
방문 안내 8종(이동중·도착·가드하우스·지연·이른 방문) · 카카오 그림 카드·짧은 링크 미리보기 ·
왓츠앱 발송 개선(+60 외 번호)

**직원 일정표·위치** — 직원용 작업일정 `/work`(직원별 링크) · 출발·도착 알림·현장 사진 · Waze/구글맵 길안내 ·
고객용 「기사님 위치 보기」 `/track` · 위치 앱 설정 `loc-setup.html` · 고객 위치 연동·변경 승인

**계약서·인보이스·고객관리** — 계약 구분(신규·양도양수·갱신)·공동계약(골드 이상)·부가혜택 자동 선택 ·
인보이스 요금조정 개편(할인·주차·최소청구)·프로모션 자동 할인·번호 중복 방지 · 고객용 인보이스 재디자인 ·
총괄 고객관리 목록·상세 개편(모바일 우선, 패키지 금색·VVIP 파란색) · 메모장 개편 · 비용청구 영수증 자동 읽기

**홈페이지·전자명함** — 홈페이지 휴대폰 보기 최적화·상단 메뉴 A안·단계별 개선·현장 영상(한/영)·
간편 견적 계산기(`/calc`)·복사 방지 워터마크 · 전자명함 새 디자인(nc2)·대표 인사 영상·
목적별 재배치(B안)·이벤트 카드·멤버십/가격 안내 연결 · 멤버십·스마트 비용 절감 안내장 3D 재디자인

### 2026-08

**도메인 전환** — `hhc-3p8.pages.dev` → `happyhomecare.com.my` (25개 파일 106곳, `_redirects` `/  /home  301`,
namecard QR SVG 재생성, OAuth 원본 추가). 4장 참조

**마이페이지** — 앱형 개편(상단바·문서현황 행·하단 4탭·집 사진 히어로) ·
상단 고정 빠른메뉴 재구성(납부 제거, 정비내역·상품권·견적서 추가, 자료 없는 항목 자동 숨김) ·
결제정보 팝업(입금계좌) · 최근 서비스명 관리코드 숨김 + 한/영 서비스명 변환 ·
하단 탭 「서비스」→「가격정보」(`/home#pricing`) · 회원권/포인트 카드 컴팩트화 ·
견적서를 「문서 및 서비스 현황」 한 줄 행으로 통합 · PWA 설치 오버레이

**인보이스** — 첨부 사진 기능(작성·고객 화면·PDF·목록 📎 표시. 커튼 세탁 무게 측정 사진용) ·
인보이스 불러오기 고객 검색

**점검보고서** — 부위 다이어그램+팝업·배수관 표시·냉방능력 요약·구분 기본 접힘·표지 축소·
점검대상 설비 표지 이동 · 계측기 사진 7세그먼트 OCR(8↔6·9↔5 획 누락 보정, 정확도 100%) ·
점검항목별 비고 자동문구(빠른선택 시트 포함)

**메시지·안내장** — 예약확정/방문안내 메시지 개편+카카오 카드 발송 ·
전자상품권·적립포인트 안내장 신설 · 상품권 v= 무관 항상 표시 ·
**💼 전자명함 발송 신설**(카카오 feed 카드 = 위 사진·가운데 문구·아래 「명함보기」 버튼.
`namecard-share-ko/en.jpg` 배너 2종, 영문 미리보기용 `namecard-en.html`,
`namecard.html` 에 og 태그 추가. 카카오 카드는 제목+본문 합쳐 4줄까지만 보이므로 문구를 3줄로 유지할 것)

**예약관리** — 입력 오류 안내 개선(`******`·`---`·`미상` 등 「채워져 보이지만 번호가 아닌」 값을
콕 집어 알려주고, 확인을 누르면 접힌 카드를 펼쳐 해당 칸으로 이동 + 붉게 강조.
연락처 칸 아래 실시간 경고줄 추가)

**일정 위젯** — `schedule-widget.html` 에 ☀️ 화면 켜둠(Wake Lock) 추가 ·
**`schedule-list-widget.html` 신설**(캘린더 없이 오늘 + 앞으로 2일 리스트만.
전용 매니페스트 `schedule-list-widget-manifest.json` 로 별도 아이콘 설치)

---

## 12. 이 문서의 위치와 사용법 (상시 협업 장치)

- 이 파일은 저장소에 **`AI-GUIDE.md`** 로 올려 둔다. 갱신 시 이 파일만 다시 올리면 된다.
- 원문 주소(어느 AI에게든 이 주소를 주면 됨):
  `https://raw.githubusercontent.com/100SOUNGHAK/hhc-site/main/AI-GUIDE.md`
- 큰 작업이 끝날 때마다 11장(최근 작업)을 갱신해 두면, 어떤 AI와 새 대화를 시작해도
  같은 지점에서 이어서 작업할 수 있다.

## 13. 📅 월별 프로모션 시스템 (2026-10-26 신설)

- 입력: `promo-admin.html` → Firestore `promos/{YYYY-MM}`
- 「공개(live)」이고 오늘이 from~to 안에 드는 문서 하나가 「지금 진행 중」 (겹치면 늦게 시작한 쪽)
- 반영되는 곳 5곳: `home.html` #promotion·견적 계산기 / `request.html` 계산기 / `event.html` / `namecard.html` 이벤트 줄
- **⚠️ 계산 엔진 `HHCPromo` 가 4개 파일에 똑같은 내용으로 들어 있다** —
  `promo-admin.html`, `home.html`, `request.html`, `event.html`. 한 곳을 고치면 네 곳 모두 같게 고칠 것
  (파일 안 「HHC 월별 프로모션 엔진」 주석으로 찾는다)
- 품목·정상가는 각 화면의 가격표(home `CATS`, request `CALC_PRICES`)를 쓴다. 가격표에서 품목 이름을 바꾸면
  이미 저장된 프로모션의 그 품목은 할인이 빠진다 → 관리자 화면에서 다시 골라야 함. `promo-admin.html`·`event.html` 안의 CATS 사본도 같이 갱신
- 공개된 프로모션이 없을 때: 10/31까지는 기존 10월 고정 블록이 보이고, 그 뒤로는 상시 혜택만 보인다
- 관리자 「미리보기」는 `home.html` / `event.html` / `namecard.html` 을 `?promo_preview=1` 로 열고 작성 중(임시저장 포함) 내용을 postMessage로 넘긴다 (같은 도메인에서만). 이 모드에서는 저장된 데이터를 읽지 않으며, 홈페이지 계산기는 날짜와 상관없이 할인을 보여 준다
- `namecard.html`·`event.html` 은 Firebase SDK 없이 Firestore REST로 읽는다
- **♾️ 상시 혜택** — 같은 컬렉션의 문서 `promos/_always` (items[] 순서 = 화면 순서). 관리자 「상시 혜택」 탭에서 수정·숨김·삭제·추가·순서 변경.
  홈페이지 「상시 진행 혜택」 카드 · 전자명함 혜택 줄 · 이벤트 안내장(이벤트 없는 달) · 두 계산기의 상시 할인(커튼 30% 등)이 이 목록을 따른다.
  **이 문서가 아직 없으면 각 화면은 원래 고정 내용을 그대로 쓴다** (처음 저장하는 순간부터 관리자 내용으로 바뀜).
  월별 프로모션 목록에서는 `_` 로 시작하는 문서를 제외한다
