/* ─────────────────────────────────────────────────────────────────────────────
   💛 hhc-kkcard.js — 관리자 화면 공통 「카카오톡 그림 카드」 발송 도우미 (2026-11-20)

   사용: await hhcKkCard({ msg, img, btn, en, title?, desc?, url? })
     · msg   : 왓츠앱과 같은 전체 안내 문구 (*굵은 글씨* 포함 가능)
     · img   : 카드 위 그림 파일 이름 (예: 'og-booking.jpg') — 1200×630
     · btn   : 카드 버튼 이름 (예: '날짜 고르기') — 14자 이내 권장
     · title / desc / url 을 생략하면 msg 에서 자동으로 뽑습니다
         제목 = 첫 *굵은 글씨* 줄 · 설명 = 그 아래 안내 줄(주소·서명 제외) · 주소 = 첫 「👉 https://…」
     · copy:false 이면 문구를 복사하지 않습니다 (화면이 클립보드를 따로 쓰는 경우)
     · name  : 카톡 대화방 이름(고객명) — 생략하면 첫 줄 인사에서 찾음. 찾으면 문구 대신 고객명을 복사 (2026-12-08)
     · 카드 글은 제목 + 본문 합쳐 4줄까지만 보이므로 「제목 · 날짜(금액) · 할 일」 짧은 3줄로 맞춥니다 (2026-12-28, 아래 fit)
     · 주소가 두 개 이상이면 두 번째 주소는 카드의 두 번째 버튼이 됩니다 (그 줄 앞 글자가 버튼 이름)

   동작: ① 전체 문구(굵은 글씨 표시 제거)를 먼저 복사 ② 카카오 공유창을 그림 카드로 엶
         카드를 열 수 없으면(키 없음·SDK 실패) 복사만 하고 false 를 돌려줍니다 → 예전과 같은 결과
   카카오 키: 기기에 저장된 hhc_kakao_key(고객관리와 같은 값) → 없으면 한 번 입력
   이 파일은 이것만 합니다. 각 화면의 다른 동작에는 영향이 없습니다.
   ───────────────────────────────────────────────────────────────────────────── */
(function(){
  if (window.hhcKkCard) return;
  var SITE = 'https://happyhomecare.com.my';
  var EN_IMGS = /\/og-(quote|invoice|contract|booking|my|voucher|pay|permit|visitfee|points|svcreport|received|paid|care|app|repair|reqform|confirmed|remind|remind-tmr|remind-today|onway|delay|delayw|arrive|received-repair|now|early|draw|draw-xmas|draw-ny)\.jpg$/;
  var SDKS = ['https://t1.kakaocdn.net/kakao_js_sdk/2.7.5/kakao.min.js',
              'https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js',
              'https://developers.kakao.com/sdk/js/kakao.js'];

  // 관리자 허브(iframe) 안이면 최상위 창에서 공유 — iframe 이 kakaolink:// 로 바뀌어 빈 화면이 되는 것을 막음
  function win(){ try{ if(window.top && window.top!==window && window.top.location.origin===location.origin) return window.top; }catch(_){} return window; }
  function load(){
    var W = win(); if (W.Kakao) return Promise.resolve(W.Kakao); if (W.__hhcKkLoad) return W.__hhcKkLoad;
    W.__hhcKkLoad = new Promise(function(res, rej){ var i = 0; (function next(){
      if (i >= SDKS.length){ W.__hhcKkLoad = null; rej(new Error('sdk')); return; }
      var sc = W.document.createElement('script'); sc.src = SDKS[i++]; sc.async = true;
      sc.onload = function(){ W.Kakao ? res(W.Kakao) : next(); };
      sc.onerror = function(){ try{ sc.remove(); }catch(_){} next(); };
      W.document.head.appendChild(sc); })(); });
    return W.__hhcKkLoad;
  }
  function getKey(){
    var k = ''; try{ k = localStorage.getItem('hhc_kakao_key') || ''; }catch(_){}
    if (k) return k;
    var v = prompt('카카오 JavaScript 키를 입력하세요.\n\ndevelopers.kakao.com → 내 애플리케이션 → 앱 키 → JavaScript 키\n(처음 한 번만 입력하면 계속 사용됩니다 · 고객관리에 등록한 키와 같습니다)', '');
    k = String(v || '').trim(); if (k){ try{ localStorage.setItem('hhc_kakao_key', k); }catch(_){} }
    return k;
  }
  function plain(s){ return String(s || '').replace(/\*([^*\n]+)\*/g, '$1'); }
  // 앞쪽 그림문자·기호 떼기 (제목·설명·버튼용)
  function trimLead(s){ return String(s || '').replace(/^[\s -⯿☀-➿️‍\u{1F000}-\u{1FAFF}·•:\-–—]+/u, '').trim(); }
  function cut(s, n){ var a = Array.from(String(s || '')); return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join(''); }

  // ── ✂️ 카드 글 3줄 맞춤 (2026-12-28) ─────────────────────────────────────────────
  //  카카오 그림 카드는 「제목 + 본문」을 합쳐 4줄까지만 보여 주고 나머지는 「…」으로 자릅니다.
  //  → 문장 중간을 자르지 않고, 덜 중요한 줄을 통째로 뺍니다. 남기는 순서: 날짜·시간·금액 → 할 일(👉) → 그 밖
  //  왓츠앱 · 복사 문구는 줄이지 않습니다. customer-admin 의 caKkAuto · kkSend 도 이 함수를 씁니다.
  var ROW = 20;   // 한 줄에 들어가는 한글 글자 수 (실제 카톡 화면에서 잰 값 20.8 에서 여유를 둠)
  function wOf(c){ return /[ᄀ-ᇿ㄰-㆏가-힣一-鿿「」]/.test(c) ? 1 : c === ' ' ? .27 : /[0-9]/.test(c) ? .66 : /[.,·:;()'’"!|\/]/.test(c) ? .34 : /[A-Z]/.test(c) ? .72 : /[a-z]/.test(c) ? .58 : c === '️' || c === '‍' ? 0 : 1; }
  function width(s){ return Array.from(s).reduce(function(a, c){ return a + wOf(c); }, 0); }
  function rows(s){   // 낱말 단위로 줄바꿈했을 때 몇 줄인지
    return String(s || '').split('\n').reduce(function(n, para){
      var cur = '', r = 1;
      para.split(' ').forEach(function(w){
        var t = cur ? cur + ' ' + w : w;
        if (cur && width(t) > ROW){ r++; cur = w; } else cur = t;
        if (cur === w && width(w) > ROW) r += Math.ceil(width(w) / ROW) - 1;   // 한 낱말이 한 줄보다 긴 경우
      });
      return n + r; }, 0);
  }
  // 왓츠앱 문장이 카드에는 긴 경우 — 같은 뜻의 짧은 문장 [찾을 문장, 카드 문장('' = 뺌), 중요도]
  //  날짜 안내 3종의 짧은 문장은 hhc-sendmsg.js visitKk 와 같게 둡니다.
  var SHORT = [
    [/^작업방문등록\(Work Permit\)을 아직 안 하셨다면.*방문 전까지.*$/, '작업방문등록 미리 부탁드립니다.', 1],
    [/^작업방문등록\(Work Permit\)을 아직 안 하셨다면.*오늘 중으로.*$/, '작업방문등록 오늘 중 부탁드립니다.', 1],
    [/^작업방문등록\(Work Permit\)을 아직 안 하셨다면.*잠시 후 뵙겠습니다\.?$/, '잠시 후 뵙겠습니다.', 1],
    [/^If you haven't registered our visit \(Work Permit\) yet,.*before we arrive\.?$/, 'Please register our visit (Work Permit) in advance.', 1],
    [/^If you haven't registered our visit \(Work Permit\) yet,.*office today\.?$/, 'Please register our visit (Work Permit) today.', 1],
    [/^If you haven't registered our visit \(Work Permit\) yet,.*See you shortly!?$/, 'See you shortly!', 1],
    [/^작업방문등록\(Work Permit\)이 되어 있는지 한 번 더 확인해 주세요\.?$/, '작업방문등록을 한 번 더 확인해 주세요.', 1],
    [/^Please double-check that the Work Permit registration has been made\.?$/, 'Please double-check the Work Permit.', 1],
    [/^(방문 전 )?매니지먼트에 작업방문등록\(Work Permit\).*$/, '', 9],
    [/^(Please register|Register) our visit( \(Work Permit\))? with (your )?management.*$/, '', 9],
    [/^혹시 예약된 방문 시간보다 조금 일찍 방문드려도 괜찮으실까요\?$/, '조금 일찍 방문드려도 괜찮으실까요?', 0],
    [/^Would it be okay if we visit a little earlier than your scheduled time\?$/, 'May we visit a little earlier?', 0],
    [/^현재 약 (\d+분 후 도착 가능)합니다\.$/, '약 $1합니다.', 0],
    [/^편하실 때 답장 부탁드립니다\.$/, '답장 부탁드립니다.', 1],
    [/^현재 이동 중이나 교통체증으로 도착이 지연되고 있습니다\.$/, '교통체증으로 늦어지고 있습니다.', 0],
    [/^We are on our way, but heavy traffic is delaying our arrival\.$/, 'Heavy traffic is delaying us.', 0],
    [/^현재 작업이 지연되고 있어 약속드린 방문 시간보다 늦어질 것 같습니다\.$/, '앞 작업이 지연되어 늦어지고 있습니다.', 0],
    [/^Our current job is running late, so we will arrive later than the scheduled visit time\.$/, 'Our current job is running late.', 0],
    [/^We expect to arrive in about (\d+) min\.$/, 'Arriving in about $1 min.', 0],
    [/^Expected to arrive in about (\d+) min\.$/, 'Arriving in about $1 min.', 0],
    [/^(안녕하세요|Hello)[, ].*(해피홈케어입니다|this is Happy Home Care)\.?$/, '', 9],
    [/^수리 대상 부품과 .*예상 비용을 정리해 드렸습니다\.$/, '수리 계획과 예상 비용입니다.', 2],
    [/^We have prepared the parts to be repaired, .*estimated cost\.$/, 'Repair plan and estimated cost', 2],
    [/^확인하신 후 화면 아래 버튼으로 진행 여부를 회신해 주세요\.$/, '확인 후 진행 여부를 알려 주세요.', 1],
    [/^Please review and reply using the buttons.*$/, 'Please review and reply.', 1],
    [/^링크를 열고 새로 가능한 날짜·시간을 골라 주세요\.$/, '새로 가능한 날짜를 골라 주세요.', 1],
    [/^Please open the link and choose a new available date & time\.$/, 'Please choose a new date.', 1],
    [/^괜찮으시면 「OK」라고 회신 부탁드립니다 🙏/, '괜찮으시면 「OK」 회신 부탁드립니다.', 1],
    [/^If this is fine, please reply "OK" 🙏/, 'If this is fine, please reply "OK".', 1],
    [/^이미 이체하셨다면 영수증( 사진)?만 보내 주세요 🙏.*$/, '이체하셨다면 영수증을 보내 주세요.', 1],
    [/^(If you have already paid, just|Already paid\? Just) send us the receipt 🙏.*$/, 'If paid, please send the receipt.', 1],
    [/^이체 후 영수증 사진을 이 대화방에 보내 주세요\.$/, '이체 후 영수증을 보내 주세요.', 1],
    [/^After the transfer, please send the receipt in this chat\.$/, 'Please send the receipt after paying.', 1],
    [/^.+ 예약보다 조금 이른$/, '', 9],
    [/^(.+)에 방문드려도 괜찮으실까요\?$/, '$1 방문 가능하실까요?', 0],
    [/^가능하시면 답장 한 번만 부탁드립니다\..*$/, '가능 여부 답장 부탁드립니다.', 1],
    [/^Your visit is booked for .+\.$/, '', 9],
    [/^Would it be okay if we come a little earlier,$/, '', 9],
    [/^(around .+)\?$/, 'May we come $1?', 0],
    [/^We're waiting here — please let us know when you arrive\.$/, 'Please tell us when you arrive.', 0],
    [/^Please check the results and recommended actions, with photos\.$/, 'Please check the results.', 1],
    [/^서비스 받으실 때 직원에게 (.+) 화면을 보여 주세요\. \(발행 당일은 사용할 수 없습니다\)$/, '직원에게 $1 화면을 보여 주세요. (발행 당일 사용 불가)', 1],
    [/^Show the coupon screen to our staff when you use it\. \(Not valid on the date of issue\)$/, 'Show the coupon to our staff. (Not valid on issue date)', 1],
    [/^링크를 연 뒤$/, '링크를 열고 홈 화면에 추가해 주세요.', 1],
    [/^Open the link, then$/, 'Open the link and add it to your home screen.', 1],
    [/^Reinstallation visit (.+)$/, 'Visit: $1', 0],
    [/^담당 직원이 확인 후 가능 일정을 안내드리겠습니다\..*$/, '확인 후 방문 일정을 안내드리겠습니다.', 1],
    [/^세탁이 끝나는 대로 재설치 일정을 안내드리겠습니다\..*$/, '세탁 후 재설치 일정을 안내드립니다.', 1],
    [/^We will let you know the reinstallation schedule once the laundry is done\..*$/, "We'll share the reinstallation date.", 1],
    [/^Our staff will check and let you know the available schedule\..*$/, "We'll check and send you a visit date.", 1]
  ];
  function short(it){
    for (var i = 0; i < SHORT.length; i++) if (SHORT[i][0].test(it.s)) return { s: it.s.replace(SHORT[i][0], SHORT[i][1]), p: SHORT[i][2] };
    return it;
  }
  // 중요도: 0 날짜 · 시간 · 금액  1 할 일(👉) · 굵은 줄  2 그 밖  3 사과 · 인사
  function prio(s, act){
    if (act) return 1;
    if (/\d+월 \d+일|\d{1,2}:\d{2}|오[전후] ?\d|\d+분 후|\bRM ?\d|최고 경품|Top prize|\b\d+ min\b|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d|\b\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.test(s)) return 0;
    return /죄송합니다|감사합니다|apologi[sz]e|^Sorry|^Thank you/.test(s) ? 3 : 2;
  }
  // 같은 줄의 짧은 꼴들: 그대로 → 괄호 덧말 뺀 것 → 첫 문장만 → 「 — 」 앞만  (물음표에서는 끊지 않음 — 「Already paid?」만 남지 않게)
  function forms(s){
    var v = [s], a = s.replace(/\s*\([^()]*\)$/, '').trim(), m = /^(.*?[.!])\s/.exec(s), b = m ? m[1].trim() : '', c = s.split(' — ')[0].trim();
    if (a && v.indexOf(a) < 0) v.push(a);
    if (b.length > 5 && v.indexOf(b) < 0) v.push(b);
    if (c.length > 8 && v.indexOf(c) < 0) v.push(c);
    return v.sort(function(x, y){ return width(y) - width(x); });
  }
  // title(제목) · L = [{s:글, p:중요도}] → 본문 글 (줄바꿈으로 이음)
  function fit(title, L){
    var max = Math.max(1, 4 - Math.min(2, rows(title)));
    L = L.filter(function(x){ return x.s; });
    var all = L.map(function(x){ return x.s; }).join('\n');
    if (L.length <= 2 && rows(all) <= max) return all;
    var by = L.map(function(x, i){ return { i: i, p: x.p, f: forms(x.s), k: -1 }; });
    var ord = by.slice().sort(function(a, b){ return a.p - b.p || a.i - b.i; });
    var act = ord.filter(function(x){ return x.p === 1; })[0];
    if (act && ord[0].p === 0){ ord.splice(ord.indexOf(act), 1); ord.splice(1, 0, act); }   // 첫 날짜·금액 다음은 할 일
    var used = 0, n = 0;
    ord.forEach(function(x){ var k = x.f.length - 1, r = rows(x.f[k]);
      if (used + r > max || (n >= 2 && x.p > 1)) return; x.k = k; used += r; n++; });
    if (!n){   // 한 줄도 통째로 못 들어가는 아주 긴 문장 — 낱말 끝에서 줄임
      var t = '', ws = ord.length ? ord[0].f[ord[0].f.length - 1].split(' ') : [];
      for (var j = 0; j < ws.length && rows((t ? t + ' ' : '') + ws[j] + '…') <= max; j++) t += (t ? ' ' : '') + ws[j];
      return t ? t + '…' : '';
    }
    ord.forEach(function(x){ if (x.k < 0) return;   // 자리가 남으면 줄이지 않은 문장으로
      for (var k = 0; k < x.k; k++){ var d = rows(x.f[k]) - rows(x.f[x.k]); if (used + d <= max){ used += d; x.k = k; break; } } });
    return by.filter(function(x){ return x.k >= 0; }).map(function(x){ return x.f[x.k]; }).join('\n');
  }
  // 화면이 직접 정한 본문 — 4줄 안이면 그대로, 넘칠 때만 맞춤
  function fitText(title, desc){
    desc = String(desc == null ? '' : desc).trim();
    if (rows(desc) <= 4 - Math.min(2, rows(title))) return desc;
    return fit(title, desc.split('\n').map(function(x){ x = x.trim(); return { s: x, p: prio(x, /^(\u{1F449}|\u{1F64F})/u.test(x)) }; }));
  }

  // 제목 = 첫 *굵은 글씨* 줄(없으면 인사 다음 첫 줄) · 설명 = 그 아래 안내 줄(주소·서명 제외, 들여쓴 줄은 앞 줄에 이어 붙임)
  function parse(msg){
    var L = String(msg || '').split('\n'), links = [], reLink = /^(.*?)\s*\u{1F449}\s*(https?:\/\/\S+)\s*$/u;
    L.forEach(function(x){ var m = reLink.exec(x.trim()); if (m) links.push({ label: trimLead(plain(m[1])), url: m[2] }); });
    var ti = -1;
    for (var i = 0; i < L.length; i++){ if (/\*[^*\n]{2,}\*/.test(L[i])){ ti = i; break; } }
    if (ti < 0){ for (var j = 1; j < L.length; j++){ if (trimLead(plain(L[j])) && !/https?:\/\//.test(L[j])){ ti = j; break; } } }
    var title = ti >= 0 ? trimLead(plain(L[ti])).replace(/\s+/g, ' ') : '', D = [];
    L.slice(ti + 1).forEach(function(x){
      var y = trimLead(plain(x)).replace(/\s+/g, ' ');
      if (!y || /https?:\/\//.test(x) || /2774/.test(x) || /^Happy Home Care$/i.test(y)) return;
      if (D.length && /^\s{3,}\S/.test(x)) D[D.length - 1].s += ' ' + y;
      else D.push({ s: y, a: /^\s*\u{1F449}/u.test(x) || /^\s*\S*\s*\*[^*\n]+\*\s*$/.test(x) });
    });
    D = D.map(function(x){ return short({ s: x.s, p: prio(x.s, x.a) }); });
    return { title: title, desc: fit(cut(title, 60), D), links: links };
  }
  window.hhcKkFit = fitText;    // 고객관리(kkSend)에서도 씁니다
  window.hhcKkRows = rows;

  // 👤 고객명(= 카톡 대화방 이름) — 문구 첫 줄 인사에서 찾기 (2026-12-08)
  //    「안녕하세요, 홍길동 고객님」 「안녕하세요 홍길동님,」 「Hello, John 😊」 「Dear John,」
  function nameOf(msg){
    var L = plain(msg).split('\n').map(function(x){ return x.trim(); }).filter(Boolean)[0] || '', m, n = '';
    if ((m = /^안녕하세요[,!.]?\s*(.+?)\s*(?:고객)?님/.exec(L))) n = m[1];
    else if ((m = /^(?:Hello|Hi|Dear)[,!]?\s+(.+?)\s*(?:[,!:.]|\u{1F60A}|$)/u.exec(L))) n = m[1];
    n = n.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').trim();
    return (!n || /^(customer|고객|해피홈케어|happy home care)$/i.test(n)) ? '' : n.slice(0, 80);
  }
  // 고객명 복사 + 화면 위 안내 (마이페이지 발송과 같은 방식) — 다른 화면에서도 씁니다: hhcKkName(이름, 영어?)
  function banner(t){
    try{
      var d = document, el = d.getElementById('hhc-kk-nm');
      if (!el){ el = d.createElement('div'); el.id = 'hhc-kk-nm';
        el.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483647;max-width:92vw;padding:12px 18px;border-radius:14px;background:#FEE500;color:#191600;font:700 14px/1.4 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.18);text-align:center;pointer-events:none;transition:opacity .25s';
        d.body.appendChild(el); }
      el.textContent = t; el.style.opacity = '1'; el.style.display = 'block';
      clearTimeout(banner._t); banner._t = setTimeout(function(){ el.style.opacity = '0'; setTimeout(function(){ el.style.display = 'none'; }, 260); }, 4500);
    }catch(_){}
  }
  function copyName(nm, en, show){
    nm = String(nm || '').trim(); if (!nm) return false;
    try{ navigator.clipboard.writeText(nm).catch(function(){}); }catch(_){}
    if (show !== false) banner(en ? '💛 “' + nm + '” copied · paste it into the KakaoTalk search box' : '💛 「' + nm + '」 이름이 복사되었습니다 · 공유창 검색칸에 붙여넣으세요');
    return true;
  }
  window.hhcKkName = function(nm, en){ return copyName(nm, en); };
  window.hhcKkNameOf = nameOf;

  window.hhcKkCard = async function(o){
    o = o || {};
    var msg = String(o.msg || ''), en = !!o.en;
    // 💛 고객명을 먼저 복사(공유창 검색칸 붙여넣기용) — 고객명을 못 찾으면 예전처럼 전체 문구 복사 (2026-12-08)
    //    카드를 열지 못하면 전체 문구를 복사해 둡니다 (손으로 붙여 보내기)
    var nm = o.copy === false ? '' : String(o.name || nameOf(msg) || '').trim();
    if (o.copy !== false){ if (nm) copyName(nm, en, false); else { try{ await navigator.clipboard.writeText(plain(msg)); }catch(_){} } }
    var fail = async function(){ if (nm){ try{ await navigator.clipboard.writeText(plain(msg)); }catch(_){} } return false; };
    var p = parse(msg);
    var url = o.url || (p.links[0] && p.links[0].url) || '';
    if (!url) return fail();
    var key = getKey(); if (!key) return fail();
    var K; try{ K = await load(); }catch(_){ return fail(); }
    try{ if (!K.isInitialized()) K.init(key); }catch(_){ try{ localStorage.removeItem('hhc_kakao_key'); }catch(__){} return fail(); }
    var share = K.Share || K.Link; if (!share || !share.sendDefault) return fail();
    if (nm) copyName(nm, en);
    var lk = { mobileWebUrl: url, webUrl: url };
    var btns = [{ title: cut(o.btn || (en ? 'Open' : '열기'), 14), link: lk }];
    var two = p.links.filter(function(l){ return l.url !== url; })[0];
    if (two && o.btn2 !== false) btns.push({ title: cut(o.btn2 || two.label || (en ? 'More' : '자세히'), 14), link: { mobileWebUrl: two.url, webUrl: two.url } });
    var img = o.img ? (/^https?:/.test(o.img) ? o.img : SITE + '/' + String(o.img).replace(/^\//, '')) : SITE + '/og-my.jpg';
    // 영어 발송은 그림도 영어판(og-*-en.jpg) — 영어판이 있는 그림만 바꿉니다 (2026-11-21)
    if (en && EN_IMGS.test(img)) img = img.replace(/\.jpg$/, '-en.jpg');
    var ttl = cut(o.title || p.title || 'Happy Home Care', 60);
    try{
      share.sendDefault({ objectType: 'feed',
        content: { title: ttl, description: o.desc != null ? fitText(ttl, o.desc) : (o.title ? fitText(ttl, p.desc) : p.desc),
                   imageUrl: img, imageWidth: 1200, imageHeight: 630, link: lk },
        buttons: btns });
      return true;
    }catch(_){ return fail(); }
  };
  window.hhcKkParse = parse;   // 고객관리(caKkAuto) · 메시지 관리실 미리보기에서도 씁니다
})();
