/* ══ 🔒 결제 전 보기 전용 (2026-12-10) ═══════════════════════════════════════
   고객에게 보낸 인보이스 · 점검보고서는 결제가 끝나기 전에는 화면으로 보기만 되고,
   결제완료가 되면 공유 · 인쇄(PDF 저장)가 열립니다.
   · 인보이스(hhc-invoice.html?view=) : 인보이스 상태·남은 금액으로 판단
   · 보고서(inspect · install · washer · hood · fabric) : 서버 /api/doc?t=inspection 의 pay.locked
   사용법:  HHCPayLock.set(잠금여부, 'ko'|'en', '막을 단추 선택자', 하단바요소)
           HHCPayLock.lang('ko'|'en')  — 언어만 바꿀 때
   · 막는 것: 공유·인쇄 단추, window.print(), Ctrl/⌘+P, 브라우저 메뉴 인쇄(인쇄하면 안내 문구만 찍힘)
   ※ 이 파일을 빼고 각 화면의 HHCPayLock 한 줄을 지우면 예전처럼 돌아갑니다. */
(function(){
  if(window.HHCPayLock)return;
  var S={on:false,en:false,sel:'',bar:null,wm:false};
  var TX={
    ko:{strip:'🔒 결제 완료 후 공유 · 인쇄(PDF 저장)할 수 있어요',
        h:'결제 완료 후 공유 · 인쇄할 수 있어요',
        p:'지금은 화면으로 보기만 가능합니다.<br>결제가 확인되면 이 화면에서 바로 <b>PDF 저장 · 인쇄 · 공유</b>를 하실 수 있어요.',
        ok:'확인',
        print:'🔒 결제 완료 후 인쇄할 수 있습니다 · Printing is available after payment',
        wm1:'결제 전 · 증빙자료 사용 불가',wm2:'UNPAID · NOT VALID AS PROOF'},
    en:{strip:'🔒 Share & print (PDF) open after payment',
        h:'Share & print open after payment',
        p:'For now this page is view-only.<br>Once your payment is confirmed, you can <b>save as PDF, print and share</b> right here.',
        ok:'OK',
        print:'🔒 Printing is available after payment · 결제 완료 후 인쇄할 수 있습니다',
        wm1:'UNPAID · NOT VALID AS PROOF',wm2:'결제 전 · 증빙자료 사용 불가'}
  };
  function T(){return S.en?TX.en:TX.ko;}
  var CSS=''+
    '#pl-strip{position:fixed;left:0;right:0;z-index:69;display:none;justify-content:center;pointer-events:none;padding:0 12px 8px}'+
    'html.paylock #pl-strip{display:flex}'+
    '#pl-strip span{pointer-events:auto;max-width:536px;width:100%;text-align:center;font:700 13px/1.35 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",-apple-system,sans-serif;'+
      'letter-spacing:-.01em;color:#6B4E0B;background:#FBF3DC;border:1px solid #EAD596;border-radius:12px;padding:8px 12px;box-shadow:0 6px 16px -8px rgba(80,60,10,.35)}'+
    'html.paylock .pl-lk{position:relative;opacity:.55;filter:grayscale(.4)}'+
    'html.paylock .pl-lk::after{content:"🔒";position:absolute;top:-6px;right:-4px;font-size:13px;line-height:1;background:#fff;border-radius:999px;padding:3px;box-shadow:0 1px 4px rgba(0,0,0,.2);filter:none}'+
    '#pl-sh{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(9,18,40,.45);opacity:0;transition:opacity .18s}'+
    '#pl-sh.on{opacity:1}'+
    '#pl-sh .pn{width:100%;max-width:480px;background:#fff;border-radius:22px 22px 0 0;padding:22px 20px calc(18px + env(safe-area-inset-bottom));text-align:center;transform:translateY(24px);transition:transform .2s;'+
      'font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",-apple-system,sans-serif;color:#14192A}'+
    '#pl-sh.on .pn{transform:none}'+
    '#pl-sh .ic{width:56px;height:56px;margin:0 auto 12px;border-radius:18px;display:grid;place-items:center;font-size:28px;background:#FBF3DC;box-shadow:inset 0 0 0 1px #EAD596}'+
    '#pl-sh b.h{display:block;font-size:18px;font-weight:800;letter-spacing:-.03em;margin-bottom:8px}'+
    '#pl-sh p{font-size:14.5px;line-height:1.6;color:#4A5468;margin:0 0 18px}'+
    '#pl-sh button{width:100%;border:none;border-radius:14px;padding:15px;font-size:15.5px;font-weight:800;line-height:1;font-family:inherit;color:#fff;background:linear-gradient(150deg,#16346E,#0E2350);cursor:pointer}'+
    /* 💧 워터마크 (2026-12-10) — 결제 전 문서는 「증빙자료로 사용 불가」. 결제완료되면 사라짐 */
    '#pl-wm{position:fixed;inset:0;z-index:50;pointer-events:none;overflow:hidden;display:none}'+
    'html.paywm #pl-wm{display:block}'+
    '.pl-wmg{position:absolute;left:-50%;top:-50%;width:200%;height:200%;display:flex;flex-wrap:wrap;align-content:flex-start;gap:120px 80px;padding:20px;transform:rotate(-28deg);transform-origin:50% 50%;pointer-events:none}'+
    '.pl-wmg span{display:block;text-align:center;white-space:nowrap;font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",-apple-system,sans-serif;color:rgba(185,40,40,.22);-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
    '.pl-wmg span b{display:block;font-size:34px;font-weight:900;letter-spacing:.02em}'+
    '.pl-wmg span i{display:block;font-style:normal;font-size:18px;font-weight:800;letter-spacing:.06em;margin-top:4px}'+
    '.pl-wmd{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5}'+
    /* 인쇄: 보고서는 화면 워터마크가 페이지마다 찍힘 · 인보이스(A4 문서)는 문서 안 워터마크를 씀 · 잠금 상태 인쇄는 안내 문구만 */
    '@media print{html.paywm #pl-wm{display:block!important;visibility:visible!important}html.paylock.paywm #pl-wm{display:none!important}'+
      'html.paywm .pl-wmg span{color:rgba(185,40,40,.24)!important}}'+
    '@media print{'+
      'html.paylock body *{visibility:hidden!important}'+
      'html.paylock body>*{display:none!important}'+
      'html.paylock body>#hdoc-root,html.paylock.hdoc-ready body>#hdoc-root{display:none!important}'+
      'html.paylock body{background:#fff!important;min-height:0!important;height:auto!important}'+
      'html.paylock body::before{content:attr(data-plmsg);display:block!important;visibility:visible!important;padding:40mm 10mm;text-align:center;font:700 16pt/1.6 sans-serif;color:#14192A}'+
    '}';
  function css(){
    if(document.getElementById('pl-css'))return;
    var st=document.createElement('style');st.id='pl-css';st.textContent=CSS;
    (document.head||document.documentElement).appendChild(st);
  }
  function strip(){
    if(!document.body)return;
    var el=document.getElementById('pl-strip');
    if(!el){el=document.createElement('div');el.id='pl-strip';el.innerHTML='<span></span>';document.body.appendChild(el);}
    el.firstChild.textContent=T().strip;
    var h=0;try{if(S.bar&&S.bar.getBoundingClientRect)h=S.bar.getBoundingClientRect().height||0;}catch(e){}
    el.style.bottom=(h?h:12)+'px';
  }
  function mark(){
    Array.prototype.forEach.call(document.querySelectorAll('.pl-lk'),function(b){b.classList.remove('pl-lk');});
    if(!S.on||!S.sel)return;
    Array.prototype.forEach.call(document.querySelectorAll(S.sel),function(b){b.classList.add('pl-lk');});
  }
  function wmGrid(n){var t=T(),one='<span><b>'+t.wm1+'</b><i>'+t.wm2+'</i></span>',h='';for(var k=0;k<n;k++)h+=one;return '<div class="pl-wmg">'+h+'</div>';}
  function wm(){
    var el=document.getElementById('pl-wm');
    if(!S.wm){if(el)el.innerHTML='';return;}
    if(!el){el=document.createElement('div');el.id='pl-wm';el.setAttribute('aria-hidden','true');document.body.appendChild(el);}
    el.innerHTML=wmGrid(90);
  }
  function paint(){
    css();
    document.documentElement.classList.toggle('paylock',S.on);
    document.documentElement.classList.toggle('paywm',S.wm);
    wm();
    if(document.body)document.body.setAttribute('data-plmsg',T().print);
    if(S.on)strip();
    mark();
  }
  function notice(){
    var old=document.getElementById('pl-sh');if(old)old.remove();
    var t=T(),sh=document.createElement('div');sh.id='pl-sh';
    sh.innerHTML='<div class="pn" role="dialog" aria-label="'+t.h+'"><div class="ic">🔒</div><b class="h">'+t.h+'</b><p>'+t.p+'</p><button type="button">'+t.ok+'</button></div>';
    document.body.appendChild(sh);
    requestAnimationFrame(function(){sh.classList.add('on');});
    function close(){sh.classList.remove('on');setTimeout(function(){sh.remove();},200);}
    sh.addEventListener('click',function(e){if(e.target===sh||e.target.tagName==='BUTTON')close();});
  }
  /* 공유·인쇄 단추 — 다른 처리보다 먼저(capture) 가로챕니다 */
  document.addEventListener('click',function(e){
    if(!S.on||!S.sel||!e.target||!e.target.closest)return;
    var b=e.target.closest(S.sel);if(!b)return;
    e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
    notice();
  },true);
  /* Ctrl/⌘ + P */
  document.addEventListener('keydown',function(e){
    if(!S.on)return;
    if((e.ctrlKey||e.metaKey)&&(e.key==='p'||e.key==='P')){e.preventDefault();e.stopPropagation();notice();}
  },true);
  /* 화면 안의 다른 인쇄 호출도 막음 */
  var _print=window.print;
  window.print=function(){if(S.on){notice();return;}return _print.apply(window,arguments);};
  window.addEventListener('resize',function(){if(S.on)strip();});
  window.HHCPayLock={
    /* wm: 결제 전(남은 금액 있음)이면 워터마크 — 관리자 예외(공유·인쇄 허용)여도 결제 전이면 남김. 생략하면 on 과 같음 */
    set:function(on,lang,sel,bar,wmOn){S.on=!!on;S.wm=(wmOn===undefined?!!on:!!wmOn);S.en=(lang==='en');if(sel!=null)S.sel=sel;if(bar!==undefined)S.bar=bar;
      if(document.body)paint();else document.addEventListener('DOMContentLoaded',paint);},
    lang:function(l){S.en=(l==='en');if(document.body)paint();},
    refresh:function(){if(document.body)paint();},
    on:function(){return S.on;},
    wmOn:function(){return S.wm;},
    /* 문서(A4 인쇄·PDF 공유) 안에 넣는 워터마크 — 감싸는 상자가 position:relative 여야 함 */
    wmHTML:function(){return S.wm?'<div class="pl-wmd" aria-hidden="true">'+wmGrid(160)+'</div>':'';},
    notice:notice
  };
})();
