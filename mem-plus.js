/* 👑 멤버십 안내장 가입 유도 보강 (2026-12-03) — membership.html 전용
   표지(3D 카드 · 등급 선택) 아래와 「한눈에 보는 3가지 혜택」 아래에 덧붙이는 부분:
   ① 이벤트 차이 띠 — 지금 가입 vs 이벤트 끝난 뒤 무상적립 비교 (이벤트 꺼지면 사라짐)
   ② 우리 집 맞춤 등급 찾기 — 에어컨 대수 · 1년 세척 횟수 · 세척 방식 · 그 밖의 서비스 → 추천 등급 · 아끼는 금액 · 몇 개월 쓰는지 → 그 등급으로 상담
   ③ 3D 등급 타워 — 등급별 이용 한도를 동전 탑으로 (남색 = 납부, 금색 = 무상적립, 반짝이는 금색 = 이벤트 추가분) · 누르면 표지 등급도 바뀜
   ④ 안심 포인트 4 · ⑤ 마지막 가입 상담 카드
   ·금액 · 이벤트는 HHCPackage(tiers · ev · amt) 그대로 씀 — 금액이 바뀌어도 여기는 고칠 필요 없음
   ·세척 단가는 홈페이지 간편 견적 계산기와 같음 (벽걸이 기본 80 · 약품 120 · 스팀 150 · 전체분해 250) */
(function(){
  var P=window.HHCPackage;if(!P||!document.getElementById('mbStage'))return;
  var T=P.tiers,WA='60172472774';
  var st={i:1,units:5,times:4,m:2,other:2,ev:1};   /* 대표님 지정 기본값: 5대 · 4회 · 스팀살균 · 그 밖의 서비스 RM 1,000(OT[2]) */
  var M=[[80,'기본세척','Basic'],[120,'약품세척','Chemical'],[150,'스팀살균','Steam'],[250,'전체분해','Full overhaul']];
  var OT=[0,500,1000,2000,3000,5000];
  function en(){return document.documentElement.lang==='en'}
  function rm(n){return 'RM '+Number(Math.round(n)).toLocaleString('en-MY')}
  function nm(t){return en()?t.en:t.ko}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function base(t){return {b:t.bonus,u:t.pay+t.bonus}}
  /* 스타일 */
  var css=`
.mp{max-width:1000px;margin:0 auto;padding:0 16px}
.mp-sec{margin-top:18px;border-radius:24px;background:#fff;box-shadow:0 1px 2px rgba(8,23,43,.06),0 14px 30px -16px rgba(8,23,43,.3);overflow:hidden}
.mp-hd{display:flex;align-items:center;gap:11px;padding:16px 16px 4px}
.mp-hd .ic{width:44px;height:44px;flex:none;border-radius:14px;display:grid;place-items:center;font-size:22px;background:linear-gradient(160deg,#fff7df,#f3e2b0);box-shadow:inset 0 1px 0 #fff,0 4px 10px -4px rgba(143,111,40,.5)}
.mp-hd small{display:block;font-size:11px;font-weight:900;letter-spacing:.08em;color:#8f6f28}
.mp-hd b{display:block;font-size:18px;font-weight:900;letter-spacing:-.03em;color:#0f2540;line-height:1.3}
.mp-p{padding:2px 16px 0;font-size:13px;font-weight:600;color:#4d5866;line-height:1.55}
/* ① 이벤트 띠 */
.mp-ev{position:relative;margin-top:16px;padding:14px 15px;border-radius:20px;color:#1b1406;overflow:hidden;
  background:linear-gradient(120deg,#f8e6b0,#d9b664 55%,#f3dc9a);box-shadow:0 14px 30px -14px rgba(143,111,40,.7)}
.mp-ev:after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.6) 45%,transparent 60%);transform:translateX(-100%);animation:mpShine 3.6s ease-in-out infinite}
@keyframes mpShine{60%,100%{transform:translateX(100%)}}
.mp-ev .t{position:relative;font-size:12px;font-weight:900;letter-spacing:.04em}
.mp-ev .h{position:relative;margin-top:3px;font-size:17px;font-weight:900;letter-spacing:-.03em;line-height:1.35}
.mp-ev .cmp{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.mp-ev .cmp div{padding:9px 10px;border-radius:14px;background:rgba(255,255,255,.55)}
.mp-ev .cmp div.now{background:#0f2540;color:#fff;box-shadow:0 8px 16px -8px rgba(8,23,43,.6)}
.mp-ev .cmp small{display:block;font-size:10.5px;font-weight:800;opacity:.75}
.mp-ev .cmp b{display:block;font-size:19px;font-weight:900;font-variant-numeric:tabular-nums}
.mp-ev .cmp div.now b{color:#f3dc9a}
/* ② 맞춤 등급 찾기 */
.mp-in{padding:12px 16px 4px;display:grid;gap:12px}
.mp-row .lb{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:900;color:#0f2540;margin-bottom:7px}
.mp-row .lb em{font-style:normal;font-size:11.5px;color:#8891a0;font-weight:700}
.mp-chips{display:flex;flex-wrap:wrap;gap:6px}
.mp-chips button{min-height:36px;padding:6px 12px;border-radius:999px;font:inherit;font-size:12.5px;font-weight:800;border:1px solid #e8e2d4;background:#faf7f0;color:#0f2540;cursor:pointer}
.mp-chips button small{display:block;font-size:10px;font-weight:700;color:#8891a0;line-height:1.1}
.mp-chips button.on{background:#0f2540;border-color:#0f2540;color:#fff}.mp-chips button.on small{color:#c9d3e2}
.mp-stp{display:flex;align-items:center;gap:0;border-radius:12px;border:1px solid #e8e2d4;overflow:hidden;width:max-content;background:#faf7f0}
.mp-stp button{width:42px;height:38px;border:0;background:none;font-size:19px;font-weight:900;color:#0f2540;cursor:pointer}
.mp-stp b{min-width:56px;text-align:center;font-size:16px;font-weight:900;font-variant-numeric:tabular-nums}
.mp-res{margin:12px 12px 12px;padding:15px 14px;border-radius:20px;color:#fff;background:radial-gradient(90% 70% at 100% 0,rgba(201,164,76,.28),transparent 60%),linear-gradient(160deg,#173a5e,#08172b);box-shadow:0 16px 30px -16px rgba(8,23,43,.8)}
.mp-res .yr{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;font-weight:800;color:#a9b8cf}
.mp-res .yr b{font-size:16px;color:#fff;font-variant-numeric:tabular-nums}
.mp-res .rc{display:flex;align-items:center;gap:12px;margin-top:12px;padding:12px;border-radius:16px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14)}
.mp-res .bd{flex:none;width:58px;height:40px;border-radius:9px;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 6px 12px -4px rgba(0,0,0,.5)}
.mp-res .rc small{display:block;font-size:11px;font-weight:800;color:#e3c98a}
.mp-res .rc b{display:block;font-size:20px;font-weight:900;letter-spacing:-.03em}
.mp-res .rc span{display:block;font-size:12px;font-weight:700;color:#c9d3e2}
.mp-res .g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:10px}
.mp-res .g3 div{padding:9px 4px;border-radius:12px;text-align:center;background:rgba(255,255,255,.06)}
.mp-res .g3 small{display:block;font-size:10px;font-weight:800;color:#a9b8cf;line-height:1.25}
.mp-res .g3 b{display:block;margin-top:2px;font-size:16px;font-weight:900;color:#f3dc9a;font-variant-numeric:tabular-nums}
.mp-cta{display:flex;gap:8px;margin-top:12px}
.mp-res .up{margin-top:10px;padding:9px 11px;border-radius:12px;font-size:12px;font-weight:700;color:#c9d3e2;background:rgba(227,201,138,.1);border:1px dashed rgba(227,201,138,.45)}
.mp-res .up b{color:#f3dc9a}
.mp-cta a,.mp-cta button{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:48px;border-radius:14px;font:inherit;font-size:14px;font-weight:900;text-decoration:none;border:0;cursor:pointer}
.mp-cta .go{background:linear-gradient(180deg,#f6e3a8,#d9b664);color:#1b1406;box-shadow:0 3px 0 #8f6f28}
.mp-cta .sc{flex:.7;background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2)}
.b-royal{background:linear-gradient(135deg,#3a6fb0,#1d3e6e)}.b-gold{background:linear-gradient(135deg,#f6e3a8,#c9a44c 55%,#8f6f28)}
.b-diamond{background:linear-gradient(135deg,#eef6ff,#b9d4f0 50%,#7fa6cf)}.b-titanium{background:linear-gradient(135deg,#d7dadf,#8e949c 50%,#5b6068)}
.b-special{background:linear-gradient(135deg,#2b2b2b,#0b0b0b 60%,#c9a44c)}
/* ③ 3D 타워 */
.mp-3d{position:relative;margin:10px 12px 0;border-radius:18px;overflow:hidden;background:linear-gradient(180deg,#0e2546,#061325);aspect-ratio:10/8}
.mp-3d canvas{display:block;width:100%;height:100%}
.mp-3d .fb{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:space-around;padding:16px 10px 34px}
.mp-3d.r3 .fb{display:none}
.mp-3d .fb i{display:block;width:13%;border-radius:6px 6px 0 0;background:linear-gradient(180deg,#f3dc9a 0 35%,#1d3e6e 35%)}
.mp-tl{position:absolute;transform:translate(-50%,-100%);text-align:center;pointer-events:none;white-space:nowrap}
.mp-tl b{display:block;font-size:12px;font-weight:900;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.mp-tl small{display:block;font-size:10px;font-weight:800;color:#f3dc9a;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.mp-tl.on b{font-size:14px;color:#f3dc9a}
.mp-tg{display:flex;gap:6px;justify-content:center;margin:10px 12px 0}
.mp-tg button{flex:1;min-height:38px;border-radius:12px;font:inherit;font-size:12.5px;font-weight:900;border:1px solid #e8e2d4;background:#faf7f0;color:#0f2540;cursor:pointer}
.mp-tg button.on{background:#0f2540;border-color:#0f2540;color:#fff}
.mp-lg{display:flex;gap:12px;justify-content:center;margin:9px 12px 0;font-size:11px;font-weight:800;color:#4d5866}
.mp-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
.mp-tb{margin:10px 12px 14px;border-radius:14px;overflow:hidden;border:1px solid #ece6d8}
.mp-tb button{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;width:100%;padding:10px 12px;border:0;border-top:1px solid #ece6d8;background:#fff;font:inherit;text-align:left;cursor:pointer}
.mp-tb button:first-child{border-top:0}
.mp-tb button b{font-size:13.5px;font-weight:900;color:#0f2540}
.mp-tb button span{font-size:12px;font-weight:700;color:#8891a0;font-variant-numeric:tabular-nums}
.mp-tb button em{font-style:normal;font-size:14px;font-weight:900;color:#0f766e;font-variant-numeric:tabular-nums}
.mp-tb button.on{background:#fbf5e6}
.mp-tb em .ap{display:block;text-align:right;font-size:10.5px;font-weight:900;color:#8f6f28}
.mp-res .g3 .dd{display:block;margin-top:1px;font-size:9.5px;font-weight:700;color:#8ea0b8}
.mp-tb .pp{display:inline-block;margin-left:5px;padding:1px 6px;border-radius:999px;font-size:9.5px;font-weight:900;color:#fff;background:#c0392b;vertical-align:1px}
/* ④ 안심 포인트 */
.mp-sf{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 12px 14px}
.mp-sf div{padding:13px 12px;border-radius:16px;background:#faf7f0;border:1px solid #ece6d8}
.mp-sf i{display:block;font-style:normal;font-size:22px;line-height:1}
.mp-sf b{display:block;margin-top:7px;font-size:13.5px;font-weight:900;color:#0f2540;letter-spacing:-.02em}
.mp-sf span{display:block;margin-top:3px;font-size:11.5px;font-weight:600;color:#4d5866;line-height:1.45}
.mp-nt{padding:0 16px 14px;font-size:11px;font-weight:600;color:#8891a0;line-height:1.5}
/* ⑤ 마지막 카드 */
.mp .mb-cmp{margin-top:16px}.mp .mb-ft{margin-top:14px}
.mp-end{margin-top:18px;padding:20px 16px 16px;border-radius:24px;text-align:center;color:#fff;background:radial-gradient(80% 60% at 50% 0,rgba(201,164,76,.3),transparent 70%),linear-gradient(170deg,#173a5e,#08172b)}
.mp-end small{font-size:11.5px;font-weight:900;letter-spacing:.12em;color:#e3c98a}
.mp-end h3{margin:6px 0 0;font-size:22px;font-weight:900;letter-spacing:-.03em;line-height:1.3}
.mp-end h3 em{font-style:normal;color:#f3dc9a}
.mp-end p{margin:6px 0 0;font-size:13px;font-weight:600;color:#c9d3e2}
@media (prefers-reduced-motion:reduce){.mp-ev:after{animation:none}}
`;
  var se=document.createElement('style');se.textContent=css;document.head.appendChild(se);
  /* 자리 만들기 */
  var stage=document.getElementById('mbStage'),body=document.getElementById('mbBody');
  var top=document.createElement('div');top.className='mp';top.id='mpTop';stage.parentNode.insertBefore(top,stage.nextSibling);
  var bot=document.createElement('div');bot.className='mp';bot.id='mpBot';body.parentNode.insertBefore(bot,body.nextSibling);
  /* 「5개 등급 혜택 한눈에 비교」 버튼 · 회사 정보 줄은 맨 아래로 (새 부분 뒤) */
  function moveFoot(){var f=body.querySelectorAll(':scope > .mb-cmp, :scope > .mb-ft');if(!f.length)return;bot.querySelectorAll(':scope > .mb-cmp, :scope > .mb-ft').forEach(function(x){x.remove()});f.forEach(function(x){bot.appendChild(x)})}
  try{new MutationObserver(moveFoot).observe(body,{childList:true})}catch(e){}
  function seg(){var b=document.querySelector('#mbSeg button.on');return b?+b.getAttribute('data-ti'):st.i}
  function pick(i){st.i=i;var b=document.querySelector('#mbSeg button[data-ti="'+i+'"]');if(b&&!b.classList.contains('on'))b.click();else draw()}
  function annual(){return st.units*st.times*M[st.m][0]+OT[st.other]}
  function rec(a){for(var i=0;i<T.length;i++){if(P.amt(T[i]).u>=a)return i}return T.length-1}
  function waLink(txt){return 'https://api.whatsapp.com/send?phone='+WA+'&text='+encodeURIComponent(txt)}
  function draw(){
    var E=en(),ev=P.ev,t=T[st.i],a=P.amt(t),b0=base(t);
    var h='';
    if(ev.on&&ev.mult>1){
      h+='<div class="mp-ev"><div class="t">🎉 '+esc(E?ev.tag[1]:ev.tag[0])+'</div><div class="h">'+(E?'Join now and get <u>'+rm(a.b-b0.b)+' more</u> free credit':'지금 가입하면 무상적립 <u>'+rm(a.b-b0.b)+' 더</u>')+'</div>'+
        '<div class="cmp"><div><small>'+(E?'After the event · ':'이벤트 끝나면 · ')+esc(nm(t))+'</small><b>'+rm(b0.b)+'</b><small>+'+Math.round(b0.b/t.pay*100)+'%</small></div><div class="now"><small>'+(E?'Join now · ':'지금 가입 · ')+esc(nm(t))+'</small><b>'+rm(a.b)+'</b><small>+'+a.p+'% · '+(E?'2× bonus':'2배')+'</small></div></div></div>';
    }
    // ② 맞춤 등급
    var an=annual(),ri=rec(an),rt=T[ri],ra=P.amt(rt),months=Math.max(1,Math.round(ra.u/an*12));
    h+='<section class="mp-sec"><div class="mp-hd"><span class="ic">🧮</span><div><small>'+(E?'FIND YOUR TIER':'우리 집 맞춤 등급')+'</small><b>'+(E?'Which tier fits my home?':'우리 집엔 어떤 등급이 맞을까?')+'</b></div></div>'+
      '<p class="mp-p">'+(E?'Tap your usual year — we\'ll suggest a tier and show what you save.':'1년 동안 쓰시는 만큼 골라 보세요. 맞는 등급과 아끼는 금액을 바로 보여 드려요.')+'</p><div class="mp-in">'+
      '<div class="mp-row"><div class="lb">'+(E?'Air-con units':'에어컨 대수')+'<em>'+(E?'wall-mounted':'벽걸이 기준')+'</em></div><div class="mp-stp"><button type="button" data-mu="-1">−</button><b>'+st.units+(E?'':'대')+'</b><button type="button" data-mu="1">+</button></div></div>'+
      '<div class="mp-row"><div class="lb">'+(E?'Cleanings per year':'1년 세척 횟수')+'<em>'+(E?'every 3 months recommended for health':'건강 측면 3개월마다 권장')+'</em></div><div class="mp-chips">'+[1,2,3,4].map(function(n){return '<button type="button" data-mt="'+n+'" class="'+(n===st.times?'on':'')+'">'+(E?n+'×':n+'회')+'</button>'}).join('')+'</div></div>'+
      '<div class="mp-row"><div class="lb">'+(E?'Cleaning type':'세척 방식')+'<em>'+(E?'per unit':'대당')+'</em></div><div class="mp-chips">'+M.map(function(m,i){return '<button type="button" data-mm="'+i+'" class="'+(i===st.m?'on':'')+'">'+(E?m[2]:m[1])+'<small>RM '+m[0]+'</small></button>'}).join('')+'</div></div>'+
      '<div class="mp-row"><div class="lb">'+(E?'Other services a year':'그 밖의 서비스 (1년)')+'<em>'+(E?'washer · sofa · mattress · curtains':'세탁기 · 쇼파 · 매트리스 · 커튼')+'</em></div><div class="mp-chips">'+OT.map(function(v,i){return '<button type="button" data-mo="'+i+'" class="'+(i===st.other?'on':'')+'">'+(v?rm(v):(E?'None':'없음'))+'</button>'}).join('')+'</div></div>'+
      '</div><div class="mp-res"><div class="yr"><span>'+(E?'Your estimated year':'1년 예상 이용 금액')+'</span><b>'+rm(an)+'</b></div>'+
      '<div class="rc"><span class="bd b-'+rt.k+'"></span><div style="flex:1"><small>'+(E?'RECOMMENDED':'추천 등급')+'</small><b>'+esc(nm(rt))+'</b><span>'+(E?'Pay ':'납부 ')+rm(rt.pay)+' → '+(E?'use ':'이용 ')+rm(ra.u)+'</span></div></div>'+
      '<div class="g3"><div><small>'+(E?'Free credit':'무상적립')+'</small><b>'+rm(ra.b)+'</b></div><div><small>'+(E?'More than you pay':'추가 적립')+'</small><b>+'+ra.p+'%</b><small class="dd">'+(E?'≈ '+P.dcp(rt)+'% off':'할인 효과 '+P.dcp(rt)+'%')+'</small></div><div><small>'+(E?'Lasts about':'이용 기간')+'</small><b>'+(E?months+' mo':months+'개월')+'</b></div></div>'+
      (ri<T.length-1?'<div class="up">⬆ '+(E?'One tier up — <b>'+esc(T[ri+1].en)+'</b>: <b>'+rm(P.amt(T[ri+1]).b)+' more</b> · +'+P.amt(T[ri+1]).p+'% credit':'한 등급 위 <b>'+esc(T[ri+1].ko)+'</b>라면 <b>'+rm(P.amt(T[ri+1]).b)+' 더 받기</b> · 납부금액의 '+P.amt(T[ri+1]).p+'% 추가 적립')+'</div>':'')+
      '<div class="mp-cta"><a class="go" target="_blank" rel="noopener" href="'+waLink(E?('Hello, I\'d like to join the Happy membership ('+rt.en+'). My estimate: '+st.units+' air-cons, '+st.times+'× a year, '+M[st.m][2]+', other services '+rm(OT[st.other])+' — about '+rm(an)+' a year.'):('안녕하세요. 해피 멤버십 '+rt.ko+' 등급 가입 상담 원합니다. 우리 집 예상: 에어컨 '+st.units+'대 · 1년 '+st.times+'회 '+M[st.m][1]+' · 그 밖의 서비스 '+rm(OT[st.other])+' — 1년 약 '+rm(an)+'.'))+'">💬 '+(E?'Join '+rt.en:rt.ko+' 가입 상담')+'</a>'+
      '<button type="button" class="sc" data-see="'+ri+'">'+(E?'See card ↑':'카드로 보기 ↑')+'</button></div></div></section>';
    top.innerHTML=h;
    // ③ 3D 타워 · ④ 안심 · ⑤ 마지막
    var b='<section class="mp-sec"><div class="mp-hd"><span class="ic">🏆</span><div><small>'+(E?'ALL TIERS AT A GLANCE':'5개 등급 한눈에')+'</small><b>'+(E?'The higher the tier, the more you get':'높을수록 더 많이 쌓이는 이용 한도')+'</b></div></div>'+
      '<div class="mp-3d" id="mp3d"><div class="fb">'+T.map(function(){return '<i style="height:60%"></i>'}).join('')+'</div><canvas id="mpCv" aria-hidden="true"></canvas>'+T.map(function(x,i){return '<div class="mp-tl'+(i===st.i?' on':'')+'" id="mpL'+i+'"><b>'+esc(x.k==='special'?(E?'Special':'스페셜'):nm(x))+'</b><small>'+rm(st.ev&&ev.on?P.amt(x).u:base(x).u)+'</small></div>'}).join('')+'</div>'+
      (ev.on&&ev.mult>1?'<div class="mp-tg"><button type="button" data-ev="0" class="'+(st.ev?'':'on')+'">'+(E?'Normal':'평소')+'</button><button type="button" data-ev="1" class="'+(st.ev?'on':'')+'">🎉 '+(E?'Join now (event)':'지금 가입 (이벤트)')+'</button></div>':'')+
      '<div class="mp-lg"><span><i style="background:#1d3e6e"></i>'+(E?'You pay':'납부 금액')+'</span><span><i style="background:#c9a44c"></i>'+(E?'Free credit':'무상적립')+'</span>'+(ev.on&&ev.mult>1?'<span><i style="background:#ffe9a6;box-shadow:0 0 6px #ffd76a"></i>'+(E?'Event extra':'이벤트 추가')+'</span>':'')+'</div>'+
      '<div class="mp-tb">'+T.map(function(x,i){var q=st.ev&&ev.on?P.amt(x):{u:base(x).u,b:base(x).b};return '<button type="button" data-tt="'+i+'" class="'+(i===st.i?'on':'')+'"><b>'+esc(nm(x))+(x.pop?'<span class="pp">'+(E?'POPULAR':'인기')+'</span>':'')+'</b><span>'+rm(x.pay)+' →</span><em>'+rm(q.u)+'<small class="ap">+'+Math.round(q.b/x.pay*100)+'%</small></em></button>'}).join('')+'</div></section>';
    b+='<section class="mp-sec"><div class="mp-hd"><span class="ic">🛡️</span><div><small>'+(E?'PEACE OF MIND':'안심하고 가입하세요')+'</small><b>'+(E?'Simple and safe to use':'쓰기 쉽고 안전한 멤버십')+'</b></div></div><div class="mp-sf">'+
      [['∞',E?'No expiry':'유효기간 없음',E?'Use your balance whenever you need it.':'잔액은 기한 없이 필요할 때 쓰세요.'],
       ['🏠',E?'Every home care service':'모든 홈케어 서비스',E?'Air-con, washer, sofa, mattress, curtains and more.':'에어컨 · 세탁기 · 쇼파 · 매트리스 · 커튼 등 자유롭게.'],
       ['📱',E?'Live balance on MY PAGE':'MY PAGE 실시간 잔액',E?'Balance, history and reports from one link.':'잔액 · 이용내역 · 점검보고서를 링크 하나로.'],
       ['🤝',E?'Transfer or e-voucher':'양도 · 상품권 전환',E?'With prior notice, transfer the balance or turn it into e-vouchers. Partial transfer is also possible.':'사전 통보 시 잔액 양도 또는 전자상품권 전환 가능. 일부 양도도 가능.']].map(function(x){return '<div><i>'+x[0]+'</i><b>'+esc(x[1])+'</b><span>'+esc(x[2])+'</span></div>'}).join('')+
      '</div><p class="mp-nt">'+(E?'※ Takes effect once payment is confirmed; refunds are not available. Tier benefits apply while the balance is above RM 500.':'※ 결제 확인 즉시 효력이 발생하며 환불은 불가합니다. 등급 혜택은 잔액 RM 500 초과일 때 적용됩니다.')+'</p></section>';
    b+='<div class="mp-end"><small>HAPPY MEMBERSHIP</small><h3>'+(E?'Start saving from<br><em>this very visit</em>':'이번 방문 서비스부터<br><em>바로 아끼세요</em>')+'</h3><p>'+(ev.on&&ev.mult>1?(E?esc(ev.tag[1])+' · double free credit for new sign-ups':esc(ev.tag[0])+' · 신규가입 무상적립 '+ev.mult+'배'):(E?'Consultation is free.':'상담은 무료입니다.'))+'</p>'+
      '<div class="mp-cta"><a class="go" target="_blank" rel="noopener" href="'+waLink(E?'Hello, I would like to join the Happy membership ('+T[st.i].en+').':'안녕하세요. 해피 멤버십 '+T[st.i].ko+' 등급 가입 상담 원합니다.')+'">💬 '+(E?'Talk about '+T[st.i].en:nm(T[st.i])+' 가입 상담')+'</a></div></div>';
    bot.innerHTML=b;moveFoot();
    if(window.__mp3d)window.__mp3d.mount();
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest('#mpTop button,#mpBot button');if(!b)return;
    if(b.dataset.mu){st.units=Math.max(1,Math.min(12,st.units+(+b.dataset.mu)))}
    else if(b.dataset.mt){st.times=+b.dataset.mt}
    else if(b.dataset.mm){st.m=+b.dataset.mm}
    else if(b.dataset.mo){st.other=+b.dataset.mo}
    else if(b.dataset.ev){st.ev=+b.dataset.ev}
    else if(b.dataset.tt){pick(+b.dataset.tt);return}
    else if(b.dataset.see){pick(+b.dataset.see);document.getElementById('mbStage').scrollIntoView({behavior:'smooth'});return}
    draw();
  });
  // 표지 등급 · 언어가 바뀌면 다시 그림
  var seg0=document.getElementById('mbSeg');
  try{new MutationObserver(function(){var i=seg();if(i!==st.i){st.i=i;draw()}}).observe(seg0,{subtree:true,attributes:true,attributeFilter:['class'],childList:true})}catch(e){}
  try{new MutationObserver(function(){draw()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})}catch(e){}
  st.i=seg();draw();
  window.MP={st:st,draw:draw,pick:pick};
  /* ③ 3D 동전 탑 — three.js 는 필요할 때 불러옴 */
  var THREEP=null;
  window.__mp3d={mount:function(){
    var box=document.getElementById('mp3d');if(!box)return;
    if(!THREEP)THREEP=import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
    THREEP.then(function(THREE){tower(THREE,box)}).catch(function(){});
  }};
  var G=null;
  function tower(THREE,box){
    var cv=document.getElementById('mpCv');
    try{
      if(!G){
        var R=new THREE.WebGLRenderer({antialias:true,alpha:true});
        var MOB=(window.matchMedia&&matchMedia('(max-width:700px)').matches)||/iPhone|iPad|Android/i.test(navigator.userAgent);
        R.setPixelRatio(Math.min(MOB?1.5:2,window.devicePixelRatio||1));R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.1;
        R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
        var S=new THREE.Scene(),C=new THREE.PerspectiveCamera(32,10/8,.1,60);
        S.add(new THREE.HemisphereLight(0xeef3ff,0x2a3550,1.6));
        var key=new THREE.DirectionalLight(0xfff1d6,2.6);key.position.set(3,8,6);key.castShadow=true;key.shadow.mapSize.set(MOB?1024:2048,MOB?1024:2048);Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6});S.add(key);
        var rim=new THREE.DirectionalLight(0x9ec3ff,1.2);rim.position.set(-5,3,-4);S.add(rim);
        var pl=new THREE.PointLight(0xffd76a,6,8,1.6);pl.position.set(0,3,2);S.add(pl);
        var fl=new THREE.Mesh(new THREE.CircleGeometry(6,64),new THREE.MeshStandardMaterial({color:0x0d2242,roughness:.35,metalness:.4}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;S.add(fl);
        var mNavy=new THREE.MeshStandardMaterial({color:0x3f6fb8,metalness:.35,roughness:.35});
        var mGold=new THREE.MeshStandardMaterial({color:0xe2bd62,metalness:.55,roughness:.28});
        var mEv=new THREE.MeshStandardMaterial({color:0xffe9a6,metalness:.45,roughness:.2,emissive:0xb07800,emissiveIntensity:.6});
        var cg=new THREE.CylinderGeometry(.34,.34,.075,40);
        G={THREE:THREE,R:R,S:S,C:C,cols:[],shown:[],vis:true,mNavy:mNavy,mGold:mGold,mEv:mEv,cg:cg,ring:null,pl:pl,last:performance.now()};
        var ring=new THREE.Mesh(new THREE.TorusGeometry(.5,.03,12,60),new THREE.MeshBasicMaterial({color:0xf3dc9a}));ring.rotation.x=-Math.PI/2;ring.position.y=.01;S.add(ring);G.ring=ring;
        document.addEventListener('visibilitychange',function(){G.vis=!document.hidden});
        requestAnimationFrame(loop);
      }
      // 캔버스가 다시 그려졌으면 새 캔버스에 붙임
      if(G.cv!==cv){var old=G.R.domElement;cv.replaceWith(old);old.id='mpCv';G.cv=old;G.box=box;old.addEventListener('click',hit);}
      build();size();box.classList.add('r3');
    }catch(err){}
  }
  var MAXC=34;
  function counts(i){var t=T[i],ev=P.ev,a=P.amt(t),b0=base(t),evOn=st.ev&&ev.on;
    var u=evOn?a.u:b0.u,maxU=P.amt(T[T.length-1]).u;var n=Math.max(4,Math.round(Math.sqrt(u/maxU)*MAXC));
    var np=Math.max(2,Math.round(n*t.pay/u)),nb0=Math.round(n*b0.b/u),ne=evOn?Math.max(0,n-np-nb0):0;if(!evOn)nb0=n-np;return [np,nb0,ne];}
  function build(){
    var THREE=G.THREE;G.cols.forEach(function(c){G.S.remove(c)});G.cols=[];
    T.forEach(function(t,i){var g=new THREE.Group(),x=(i-2)*1.15;g.position.set(x,0,0);g.userData.i=i;
      var c=counts(i),k=0;
      for(var j=0;j<MAXC+2;j++){var m=new THREE.Mesh(G.cg,G.mNavy);m.castShadow=true;m.position.set((Math.random()-.5)*.03,.04+j*.08,(Math.random()-.5)*.03);m.rotation.y=Math.random()*3;m.visible=false;g.add(m)}
      g.userData.c=c;G.S.add(g);G.cols.push(g);if(G.shown[i]==null)G.shown[i]=0;});
  }
  function size(){var w=G.box.clientWidth||340,h=Math.round(w*8/10);G.R.setSize(w,h,false);G.C.aspect=w/h;G.C.updateProjectionMatrix()}
  function hit(e){var r=G.cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1;var best=0,bd=9;G.cols.forEach(function(g,i){var v=g.position.clone().project(G.C),d=Math.abs(v.x-x);if(d<bd){bd=d;best=i}});pick(best)}
  addEventListener('resize',function(){if(G&&G.box)size()});
  window.__mp3d.mount();
  function loop(now){requestAnimationFrame(loop);if(!G||!G.vis||!G.box||!G.box.isConnected)return;try{
    var dt=Math.max(0,Math.min(.05,(now-G.last)/1000));G.last=now;var t=now/1000;
    G.cols.forEach(function(g,i){var c=g.userData.c,tot=c[0]+c[1]+c[2];G.shown[i]+=(tot-G.shown[i])*Math.min(1,dt*4);var n=Math.round(G.shown[i]);
      g.children.forEach(function(m,j){m.visible=j<n;m.material=j<c[0]?G.mNavy:(j<c[0]+c[1]?G.mGold:G.mEv)});
      var on=i===st.i;g.position.y+=((on?.12:0)-g.position.y)*.1;g.rotation.y=on?Math.sin(t*1.2)*.15:0;
      var L=document.getElementById('mpL'+i);if(L){var top=new G.THREE.Vector3(g.position.x,.2+n*.08+.12+g.position.y,0).project(G.C);var cvh=G.cv.clientHeight;L.style.left=((top.x+1)/2*100)+'%';L.style.top=((1-top.y)/2*cvh)+'px';L.classList.toggle('on',on)}});
    var sx=G.cols[st.i]?G.cols[st.i].position.x:0;G.ring.position.x+=(sx-G.ring.position.x)*.12;G.pl.position.x=G.ring.position.x;
    G.mEv.emissiveIntensity=.45+.3*Math.sin(t*4);
    var sw=Math.sin(t*.3)*.08;G.C.position.set(Math.sin(sw)*8.6,3.6,Math.cos(sw)*8.6);G.C.lookAt(0,1.45,0);
    G.R.render(G.S,G.C)}catch(e){}}
})();
