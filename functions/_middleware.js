// ─────────────────────────────────────────────────────────────────────────────
// 안내장 페이지의 링크 미리보기를 영어 링크(?lang=en)일 때 영어 그림·제목으로 (2026-11-21)
//
//  전자명함 「안내 링크 보내기」·고객관리 발송은 /guides?lang=en 처럼 안내장 주소를 바로 보냅니다.
//  왓츠앱·카카오톡은 페이지 머리글(og:*)만 읽어 미리보기를 만드는데, 안내장 페이지의 머리글은 한국어뿐이라
//  영어로 보내도 한국어 그림이 붙었습니다. → 아래 목록의 페이지 + lang=en 일 때만 머리글을 영어로 바꿉니다.
//
//  · 그 밖의 모든 요청(관리자 화면·/api·/r·한국어 링크)은 손대지 않고 그대로 통과합니다.
//  · 페이지 내용·동작은 바꾸지 않습니다. 머리글 태그(og:*, twitter:*, <title>)만 바꿉니다.
// ─────────────────────────────────────────────────────────────────────────────
const SITE = 'https://happyhomecare.com.my';
// 영어 미리보기 표 — 짧은 링크(functions/r.js)도 이 표를 가져다 씁니다. 문구는 여기서만 고치세요 (2026-12-26)
export const EN = {
  // 📋 고객 보고서 다섯 화면 (inspect 는 점검·출장점검·수리 보고서가 함께 쓰는 화면)
  'inspect':   ['og-report-en.jpg', 'Inspection & Service Report | Happy Home Care', 'View your results, recommendations and site photos'],
  'install':   ['og-report-en.jpg', 'Installation Report | Happy Home Care', 'View your installation details, readings and site photos'],
  'washer':    ['og-report-en.jpg', 'Washer & Dryer Report | Happy Home Care', 'View your results, recommendations and site photos'],
  'hood':      ['og-report-en.jpg', 'Kitchen Hood Report | Happy Home Care', 'View your results, recommendations and site photos'],
  'fabric':    ['og-report-en.jpg', 'Curtain, Sofa & Mattress Report | Happy Home Care', 'View your work details and process photos'],
  'membership': ['og-mem-en.jpg', 'Happy Membership — a spending limit larger than you pay', 'No expiry date · Up to RM 15,000 bonus credit · 5 membership tiers · Double bonus for new sign-ups.'],   // membership-en.html 과 같은 문구
  'guides':    ['og-guides-en.jpg?v=20261123', 'Our service process in photos & video | Happy Home Care', 'Air-con job videos & 3D · washer · dryer · sofa · mattress · curtains'],
  'ac-guides': ['og-ac-guides-en.jpg', 'Air-con: good to know | Happy Home Care', 'Causes & fixes by symptom · before you book'],
  'smart':     ['og-save-en.jpg',      'Smart ways to save | Happy Home Care', 'Membership bonus credit · E-voucher 10% off'],
  'prices':    ['og-prices-en.jpg',    'Prices by service | Happy Home Care', 'Air-con · washer · sofa · mattress · curtain prices at a glance'],
  'fees':      ['og-fees-en.jpg',      'Extra charges | Happy Home Care', 'Minimum charge · parking · booking deposit'],
  'visit-fee': ['og-visitfee-en.jpg',  'On-site check fee | Happy Home Care', 'Enter your address to see your on-site check fee'],
  'calc':      ['og-calc-en.jpg',      'Quick price calculator | Happy Home Care', 'Pick your items and see the estimate instantly'],
  'moveout':   ['og-move-en.jpg',   'Moving out — 2 services you need | Happy Home Care', 'Air-con · curtains before you hand over the keys'],
  'aircon-ways': ['og-acw-en.jpg', '4 ways to clean your air-con | Happy Home Care', 'Basic · chemical · steam · full overhaul compared'],   // ❄️ (2026-11-30)
  'fabric-ways': ['og-fbw-en.jpg', '2 ways to clean your sofa & mattress | Happy Home Care', 'Dry sanitising · wet steam clean compared'],   // 🛋️ (2026-11-30)
  'washer-ways': ['og-wmw-en.jpg', 'Washer & dryer full teardown cleaning | Happy Home Care', 'Where drum cleaners never reach · real before & after'],   // 🫧 (2026-11-30)
  'ac-drip':   ['og-drip-en.jpg', 'Why your aircon is dripping water | Happy Home Care', 'Blocked pipe · blocked drain · bad slope — see it in 3D'],   // 💧 (2026-12-02)
  'ac-cool':   ['og-cool-en.jpg', 'When your aircon isn\'t cooling | Happy Home Care', 'Dirty filter · coil · blower, outdoor unit, low gas — see it in 3D'],   // ❄️ (2026-12-02)
  'ac-odour':  ['og-odour-en.jpg', 'Why your aircon smells bad | Happy Home Care', 'Mould · poor cleaning · drain smell — see it in 3D'],   // 👃 (2026-12-02)
  'ac-gas':    ['og-gas-en.jpg', 'Why aircon refrigerant runs low | Happy Home Care', 'Leak points · top-up vs proper repair — see it in 3D'],   // 🧊 (2026-12-02)
  'ac-outdoor':['og-outdoor-en.jpg', 'Why clean the outdoor unit? | Happy Home Care', 'Dusty fins · blocked back · covers → overheating, in 3D'],   // 🌀 (2026-12-02)
  'ac-avoid':  ['og-avoid-en.jpg', 'Air-con companies to avoid | Happy Home Care', 'Real cases of poor cleaning · parts each cleaning must remove'],   // 🚫 (2026-12-02)
  'curtain-ways': ['og-cur3-en.jpg', '3 ways to clean your curtains | Happy Home Care', 'Pick-up laundry · on-site steam · quick steam compared'],   // 🧺 (2026-11-30)
  'visit-pm':  ['og-pmvisit-en.jpg', 'Visit time — our apologies | Happy Home Care', 'No morning slot available · visit around 3:30 PM'],
  // 포인트 · 요금표 · 수리 진행 · 회원권 안내 (2026-12-26)
  'hp-guide':  ['og-points-en.jpg', '3 ways to earn Happy Points — 1% on payments · refer a friend · review', '1% back automatically when you pay, RM 10 for referring a friend, RM 10 for a review. Use them like cash on your next payment.'],
  'refer':     ['og-refer-en.jpg', 'Refer a friend, get RM 10 in Happy Points | Happy Home Care', 'When your friend has their first service and pays, you get RM 10 and your friend gets RM 5 too. Send your link from “Refer a friend” on My Page.'],
  'review':    ['og-review-en.jpg', 'Leave a review, get RM 10 in Happy Points | Happy Home Care', 'Something off, could be better, or happy with it — any feedback is welcome. Leave a star rating and one line, and we add RM 10 once checked.'],
  'pricelist': ['og-prices-en.jpg', 'Service price list | Happy Home Care', 'Tap an item to see each service and its price.'],
  'pricecard': ['og-prices-en.jpg', 'Service price list | Happy Home Care', 'Tap an item to see each service and its price.'],
  'rplan':     ['og-repair-en.jpg', 'Repair Proposal | Happy Home Care', 'Check the parts to be repaired, the repair plan and the estimated cost, then let us know whether to proceed.'],
  'transfer':  ['og-contract-en.jpg', 'Leaving Malaysia? Your balance stays yours — transfer or convert to an e-voucher', 'If you must leave Malaysia, we can transfer your remaining membership balance to someone else or convert it into an e-voucher. Partial transfers are possible too.'],
  'transfer-in':   ['og-contract-en.jpg', 'Membership Balance Transfer | Happy Home Care', 'Please check the membership balance and contract details you are taking over.'],
  'transfer-news': ['og-contract-en.jpg', '✅ Membership transfer agreed | Happy Home Care', 'Swipe through the cards to see what happens next.'],
  'transfer-done': ['og-contract-en.jpg', '🎉 Membership transfer completed | Happy Home Care', 'The transfer contract has been settled. Please check your contract and balance.'],
  'welcome':   ['og-contract-en.jpg', 'Thank you for joining Happy Membership | Happy Home Care', 'Check your contract details and member benefits, and view your contract below.'],
  'request':   ['og-reqform-en.jpg', 'Service Request Form', 'About a minute, no sign-up needed · Instant price in the calculator · We will suggest available visit dates.'],   // request-en.html 과 같은 문구
  'joint':     ['og-joint-en.jpg', 'Joint Membership — join together, reach a higher tier', 'Join a Gold-or-above package with family, neighbours or friends. Same benefits for everyone; the credit is split for each to use.'],   // joint-en.html 과 같은 문구
  'track':     ['og-track-en.jpg', 'Track Your Technician | Happy Home Care', 'See the live location and estimated arrival time.'],   // 🚐 기사님 위치 — 영어 발송 문구가 lang=en 을 붙임 (2026-12-26)
  'home':      ['og-home-en.jpg', 'Happy Home Care | Air-con & Appliance Cleaning Specialists – HAPPY WORKS SERVICES', 'Professional air-con and home appliance cleaning, installation and repair by HAPPY WORKS SERVICES SDN. BHD., a registered Malaysian company.'],
  // 나머지 안내 화면 (2026-12-26) — 할인율·금액은 관리자 화면에서 바뀔 수 있어 되도록 적지 않음
  'draw':      ['og-draw-en.jpg', '🎯 Happy Home Care Lucky Wheel — every slot wins!', 'Spin the wheel for service discounts and free services. Use your prize coupon when you book.'],   // e= 가 있으면 위의 drawMeta 가 먼저
  'gold-draw': ['og-gold-draw-en.jpg', 'Gold & Above Welcome Lucky Card | Happy Home Care', 'Pick one gold card and receive up to RM 1,000 in membership credit. Every card wins.'],   // 👑 골드 이상 가입 추첨 (2027-01)
  'xmas-event': ['og-draw-xmas-en.jpg', '🎄 Happy Home Care Year-End Lucky Spin — every spin wins', 'Our year-end & Christmas thank-you event. Once your service payment is completed, we send your Lucky Spin link by WhatsApp. See the prizes and how to join.'],
  'newyear-event': ['og-draw-ny-en.jpg', '🌅 Happy Home Care 2027 New Year Lucky Spin — every spin wins', 'Our New Year thank-you event. Once your service payment is completed, we send your Lucky Spin link by WhatsApp. See the prizes and how to join.'],
  'curtain':   ['og-curtain-en.jpg', 'More than just a steam spray — 3-step on-site curtain wash | Happy Home Care', 'Hot-steam pre-treatment, special detergent, then a wet main wash with hot water and steam. Your curtains stay up and we finish the same day.'],
  'group':     ['og-group-en.jpg', 'Book with your neighbours, save more | Happy Home Care', 'One person books for everyone and each household pays separately. Can be combined with this month’s discount.'],
  'rental':    ['og-rental-en.jpg', 'Washer & Dryer Rental — for Gold-tier package members and above | Happy Home Care', 'Start with a deep-cleaned machine, with a free deep clean every 6 months. Monthly rent is deducted from your package balance.'],
  'pricing':   ['og-prices-en.jpg', 'Service Pricing | Happy Home Care', 'Only what you need, at a transparent price. Prices by service, extra charges and warranty.'],
  'ac-3d-scope': ['og-3d-scope.jpg', 'What each cleaning takes apart, in 3D | Happy Home Care', 'Basic · chemical · steam · semi and full overhaul — see in 3D how far we take the unit apart and how we clean it.'],   // 그림에 글자 없음 — 한/영 공용
  'coupon-info': ['og-voucher-en.jpg', 'Gift Voucher / Discount Coupon Guide | Happy Home Care', 'How to use your gift voucher or discount coupon.'],
  'estimate':  ['og-calc-en.jpg', 'Quick price calculator | Happy Home Care', 'Pick your items and see the estimate instantly'],
  'event':     ['og-event-now-en.jpg', 'This Month’s Offers | Happy Home Care', 'See the special prices running now and the offer terms. Discounts are applied automatically when you book.'],   // 달·할인율 없는 그림이라 매달 그대로 씁니다
};

// ─────────────────────────────────────────────────────────────────────────────
// 고객 문서 페이지를 링크로 「바로」 보낼 때의 미리보기 그림 (2026-11-21)
//  결제 계좌(/pay)처럼 짧은 링크(/r)를 거치지 않는 발송은 페이지 자체 머리글을 읽는데,
//  회사 아이콘(icon-512)이거나 그림 설정이 없었습니다 → 문서에 맞는 그림(og-*.jpg)으로.
//  영어 링크(lang=en · 인보이스는 ml=en · my-en)는 영어 그림. 제목·설명은 페이지 것을 그대로 두고,
//  페이지에 제목 태그가 없을 때만 아래 이름을 넣습니다.
// ─────────────────────────────────────────────────────────────────────────────
import { visitImg } from './api/_lib/vimg.js';
import { drawMeta } from './api/_lib/drawog.js';   // 🎯 룰렛 이벤트 링크 미리보기 (2026-12-14)   // 날짜·분이 찍힌 그림 (2026-11-21)
const DOC = {
  'pay': ['pay', '결제 계좌 안내', 'Payment details'], 'points': ['points', '해피포인트 안내', 'Happy Point'],
  'workpermit': ['permit', '작업방문 등록 안내', 'Work permit'], 'evoucher': ['voucher', '전자상품권 안내', 'E-voucher'],
  'coupon': ['voucher', '상품권 · 할인권', 'Gift voucher'], 'quote': ['quote', '견적서', 'Quotation'],
  'admin': ['contract', '계약서 · 이용내역', 'Contract & usage'], 'customer': ['contract', '계약서 · 이용내역', 'Contract & usage'],
  'booking': ['booking', '예약서', 'Booking'], 'hhc-invoice': ['invoice', '인보이스', 'Invoice'], 'inv': ['invoice', '인보이스', 'Invoice'],
  'go': ['received', '진행 안내', 'Progress'],   // 📍 진행 안내장 (2026-11-25)
  'change': ['change', '예약 변경 · 취소 안내', 'Booking change notice'],   // 🔁 예약 변경 · 취소 안내장 (2026-11-28)
  'closed': ['closed', '접수 정리 안내', 'Request closed'],   // 🗂 접수 정리 안내장 (2026-12-07)
  'deposit': ['fees', '예약보증금 안내', 'Booking deposit'],   // 💰 예약보증금 안내장 (2026-12-15)
  'move': ['change', '방문 일정 변경 동의 요청', 'Could we move your visit?'],   // 📆 확정 예약 일정 변경 동의 (2026-12-15)
  'mincharge': ['fees', '최저청구금액 안내', 'Minimum charge notice'],   // ⚖️ 최저청구금액 안내 · 진행/취소 (2026-12-27)
  'items': ['items', '의뢰 품목 · 수량 변경 안내', 'Service items updated'],   // 🧾 품목 · 수량 변경 안내장 (2026-11-30)
  'pickup': ['pickup', '커튼 전문수거세탁 안내', 'Curtain pick-up laundry'],
  'ac-setup': ['acset', '에어컨 구매 · 설치 안내', 'Air-con purchase & installation'],   // ❄️ 에어컨 설치 전 · 후 안내장 (2026-11-30)   // 🧺 커튼 전문수거세탁 안내장 (2026-11-30)
  'thanks': ['thanks', '작업 완료 감사 안내', 'Thank you for your service'],   // 🙏 작업 완료 감사 · 청구 안내장 (2026-11-25)
  'repair': ['repair', '방문 결과 보고서', 'Service visit report'],
  'my': ['my', 'MY PAGE', 'MY PAGE'], 'my-en': ['my', 'MY PAGE', 'MY PAGE'], 'mypage': ['my', 'MY PAGE', 'MY PAGE'],
};
// 마이페이지 링크의 발송 종류(f=) → 그림 (functions/r.js 와 같은 표)
const MY_F = { py:'invoice', ivl:'paid', rw:'points', ip:'svcreport', ct:'contract', cp:'voucher', qt:'quote', bk:'booking',
               rq:'received', mm:'confirmed', ap:'app', sv:'reqform', cr:'care' };
const PK = { sorry:'pt-sorry', referral:'pt-referral', review:'pt-review' };

async function docPreview(context, url, key){
  const res = await context.next();
  const type = res.headers.get('content-type') || '';
  if (!res.ok || type.indexOf('text/html') < 0) return res;
  const q = url.searchParams, [base, tk, te] = DOC[key];
  const en = (key === 'hhc-invoice' || key === 'inv') ? q.get('ml') === 'en' : (q.get('lang') === 'en' || key === 'my-en');
  let img = base;
  // 🙏 감사·청구 안내장 — 발송 내용(ts=)에 따라 그림: 청구 · 결제 확인 부탁 · 결제 완료 · 적립금 차감 (2026-11-26)
  if (key === 'thanks' && /^(bill|due|paid|cr)$/.test(q.get('ts') || '')) img = 'tk-' + q.get('ts');
  // 🔁 예약 변경 · 취소 안내장 — 취소(k=x) / 변경 그림 (2026-11-28) · 📥 회사 사정 방문 취소 · 사과(k=h)는 전용 그림 og-sorry (2026-12-28)
  if (key === 'change') img = q.get('k') === 'h' ? 'sorry' : q.get('k') === 'x' ? 'cancel' : 'change';
  // ❄️ 에어컨 설치 안내장 — 설치 후(s=post)는 「설치 완료」 그림 (2026-11-30)
  if (key === 'ac-setup' && q.get('s') === 'post') img = 'acdone';
  if (key === 'pickup' && q.get('s') === 'mv') img = 'pickup-mv';   // 🚚 커튼 수거 후 · 세탁공장 도착 (2026-12-01)
  if (base === 'my'){ const f = q.get('f') || ''; img = MY_F[f] || 'my'; if (f === 'rw' && PK[q.get('pk')]) img = PK[q.get('pk')]; const VI = { '1':'remind', tm:'remind-tmr', td:'remind-today', mv:'onway', dt:'delay', dw:'delayw', ar:'arrive' }; if ((f === 'bk' || f === 'mm') && VI[q.get('vi')]) img = VI[q.get('vi')]; if (f === 'ct' && q.get('vi') === 'aw') img = 'aftwork'; if ((f === 'bk' || f === 'mm') && q.get('vi') === 'pd') img = /^(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(q.get('vd') || '') ? 'd/' + q.get('vd') : 'remind'; }
  // 📅 예약 확정·신청 날짜 / ⏱ 00분 후 도착 / ⚡ 지금 방문 / 🔧 점검 접수 — 예약서(id) 조회는 미리보기 로봇일 때만 (고객 화면은 느려지지 않게)
  let W = '1200', H = '630';
  if (base === 'my' || key === 'workpermit' || key === 'booking' || key === 'go'){
    const bot = /whatsapp|facebookexternalhit|facebot|kakaotalk-scrap|kakao|telegram|twitterbot|slackbot|discordbot|linkedinbot|line-poker|skypeuri|googlebot|bingbot/i.test(context.request.headers.get('user-agent') || '');
    if (key !== 'booking' || bot){ let vx = null; try { vx = await visitImg(key === 'booking' ? context.env : null, url); } catch (_) {}
      if (vx){ img = vx.img; W = vx.w; H = vx.h; } }
  }
  const src = `${SITE}/og-${img}${en ? '-en' : ''}.jpg`, title = (en ? te : tk) + ' | Happy Home Care';
  let hasTitle = false, hasSite = false;
  // 🙏 감사 안내장(/thanks) — 발송 창이 붙인 카드 문구(pt · pd)를 미리보기 제목 · 설명으로 (2026-11-25)
  const AX = key === 'pickup' && q.get('s') === 'mv' ? [en ? 'Curtains Arrived at the Laundry | Happy Home Care' : '커튼 세탁공장 도착 안내 | Happy Home Care', en ? 'Estimated weight · expected finish date · rehanging to follow' : '예상 중량 · 세탁 완료 예정일 · 재설치 일정은 확정 후 안내']
    : key === 'ac-setup' && q.get('s') === 'post' ? [en ? 'Air-con Installation Completed | Happy Home Care' : '에어컨 설치 완료 안내 | Happy Home Care', en ? 'Installation invoice · report · warranty' : '설치 인보이스 · 설치 보고서 · 보증 안내를 확인하세요'] : null;
  const CX = key === 'change' ? (q.get('k') === 'h'
    ? [en ? 'Visit Cancelled · Our Apologies | Happy Home Care' : '방문 일정 취소 · 사과 안내 | Happy Home Care', en ? 'Your request is still with us · we will let you know a new date' : '의뢰하신 내용은 그대로 접수되어 있습니다 · 새 날짜가 정해지면 안내드립니다']
    : q.get('k') === 'x'
    ? [en ? 'Booking Cancelled | Happy Home Care' : '예약 취소 안내 | Happy Home Care', en ? 'Your booking has been cancelled · see the details' : '예약이 취소되었습니다 · 취소 내용과 보증금 정산을 확인하세요']
    : [en ? 'Booking Rescheduled | Happy Home Care' : '예약 일정 변경 안내 | Happy Home Care', en ? 'Your booking has been rescheduled · see the new date' : '예약 일정이 변경되었습니다 · 바뀐 일정과 보증금 정산을 확인하세요']) : null;   // 🔁 변경 · 취소 안내장 (2026-11-28)
  const pt = key === 'thanks' ? String(q.get('pt') || '').slice(0, 80) : CX ? CX[0] : AX ? AX[0] : '', pd = CX ? CX[1] : AX ? AX[1] : pt ? String(q.get('pd') || '').slice(0, 160) : '';
  const drop = { element(el){ el.remove(); } };
  return new HTMLRewriter()
    .on('meta[property="og:image"], meta[property="og:image:width"], meta[property="og:image:height"], meta[property="og:image:type"], meta[name="twitter:image"], meta[name="twitter:card"]', drop)
    // 영어 링크는 페이지의 한국어 제목·설명 대신 영어 제목
    .on('meta[property="og:title"], meta[name="twitter:title"]', { element(el){ if (pt) el.setAttribute('content', pt); else if (en) el.setAttribute('content', title); if (el.getAttribute('property') === 'og:title') hasTitle = true; } })
    .on('meta[property="og:description"], meta[name="twitter:description"]', { element(el){ if (pt) el.setAttribute('content', pd); else if (en) el.setAttribute('content', te + ' · Happy Home Care'); } })
    .on('meta[property="og:site_name"]', { element(){ hasSite = true; } })
    .on('head', { element(el){ el.onEndTag(function(end){
        end.before((hasTitle ? '' : `<meta property="og:title" content="${title}">`) +
                   (hasSite ? '' : '<meta property="og:site_name" content="Happy Home Care">') +
                   `<meta property="og:image" content="${src}"><meta property="og:image:width" content="${W}"><meta property="og:image:height" content="${H}">` +
                   `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${src}">`, { html: true });
      }); } })
    .transform(res);
}


// ─────────────────────────────────────────────────────────────────────────────
// ⚡ 화면 파일 「바뀐 것만 다시 받기」 (2026-11-21)
//  Cloudflare 가 HTML 을 압축하면서 ETag(파일 지문)를 지워 버려, 관리자 앱·전자명함 화면을 열 때마다
//  파일 전체(인보이스 188KB·점검보고서 223KB 등)를 매번 새로 받고 있었습니다.
//  → HTML 응답에 약한 ETag(W/"…")를 붙이고, 브라우저가 가진 지문과 같으면 「안 바뀜(304)」만 돌려줍니다.
//  · 파일이 바뀌면 지문도 바뀌므로 올리자마자 새 화면이 그대로 반영됩니다(no-cache 규칙 유지).
//  · 화면 내용·자료(Firestore)는 전혀 건드리지 않습니다. HTML 이 아닌 응답과 오류 응답은 그대로 통과.
// ─────────────────────────────────────────────────────────────────────────────
async function withEtag(request, res, rehash){
  try{
    const type = res.headers.get('content-type') || '';
    if (res.status !== 200 || type.indexOf('text/html') < 0) return res;
    let tag = rehash ? '' : (res.headers.get('etag') || '').replace(/^W\//, '');
    let body = null;
    if (!tag){
      body = await res.arrayBuffer();
      const d = new Uint8Array(await crypto.subtle.digest('SHA-1', body));
      tag = '"' + Array.from(d, b => b.toString(16).padStart(2, '0')).join('') + '"';
    }
    const hdr = new Headers(res.headers);
    hdr.set('etag', 'W/' + tag);
    const inm = request.headers.get('if-none-match') || '';
    if (inm && inm.split(',').some(t => t.trim().replace(/^W\//, '') === tag)){
      hdr.delete('content-length'); hdr.delete('content-encoding');
      return new Response(null, { status: 304, headers: hdr });
    }
    return new Response(body !== null ? body : res.body, { status: res.status, statusText: res.statusText, headers: hdr });
  }catch(_){ return res; }
}

export async function onRequest(context){
  const { request } = context;
  if (request.method !== 'GET') return context.next();
  const url = new URL(request.url);
  // 서버 창구(/api) 응답에는 _headers 규칙이 붙지 않으므로 검색 차단 표시를 여기서 붙입니다 (2026-12-24)
  if (url.pathname.startsWith('/api/')){
    const r = await context.next(), o = new Response(r.body, r);
    o.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return o;
  }
  const m = /^\/([a-z0-9-]+?)(\.html)?$/.exec(url.pathname);
  const key = m && m[1];
  // 문서 화면: 주소에 ?…가 없을 때(관리자 앱이 여는 인보이스·계약 화면)만 지문을 붙입니다 — 고객 링크는 그대로
  // 🎯 룰렛 이벤트 링크(/draw?e=…) — 이벤트 이름 · 최고 경품 · 연말 테마 그림으로 (2026-12-14)
  if (key === 'draw' && url.searchParams.get('e')){
    const res = await context.next();
    if (!res.ok || (res.headers.get('content-type') || '').indexOf('text/html') < 0) return res;
    const dm = await drawMeta(context.env, url).catch(() => null);
    if (!dm) return res;
    const set = (v) => ({ element(el){ el.setAttribute('content', v); } });
    return new HTMLRewriter()
      .on('meta[property="og:title"], meta[name="twitter:title"]', set(dm.title))
      .on('meta[property="og:description"], meta[name="twitter:description"]', set(dm.desc))
      .on('meta[property="og:image"], meta[name="twitter:image"]', set(dm.image))
      .transform(res);
  }
  if (key && DOC[key]){ const r = await docPreview(context, url, key); return url.search ? r : withEtag(request, r, true); }
  if (!key || !EN[key] || url.searchParams.get('lang') !== 'en') return withEtag(request, await context.next(), false);

  const res = await context.next();
  const type = res.headers.get('content-type') || '';
  if (!res.ok || type.indexOf('text/html') < 0) return res;
  const [img, title, desc] = EN[key];
  const set = (v) => ({ element(el){ el.setAttribute('content', v); } });
  const out = new HTMLRewriter()
    .on('title', { element(el){ el.setInnerContent(title); } })
    .on('meta[property="og:title"], meta[name="twitter:title"]', set(title))
    .on('meta[property="og:description"], meta[name="twitter:description"]', set(desc))
    .on('meta[property="og:image"], meta[name="twitter:image"]', set(`${SITE}/${img}`))
    .on('meta[property="og:image:width"]', set('1200'))
    .on('meta[property="og:image:height"]', set('630'))
    .on('meta[property="og:image:alt"]', set(title))
    .on('meta[property="og:url"]', set(`${SITE}/${key}?lang=en`))   // 페이스북 등은 이 주소를 다시 읽으므로 영어 주소로
    .on('meta[property="og:image:type"]', set('image/jpeg'))   // 표의 그림은 모두 jpg
    .on('meta[property="og:locale"]', set('en_US'))
    .on('meta[property="og:site_name"]', set('Happy Home Care'))
    .transform(res);
  return withEtag(request, out, false);
}
