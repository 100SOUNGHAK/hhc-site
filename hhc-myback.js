/* ══════════════════════════════════════════════════════════════════
   ↩ 마이페이지에서 넘어온 고객에게만 보이는 「← 마이페이지」 버튼 (2026-12-17)
   · my.html 이 다른 화면으로 넘어가기 직전(pagehide) 자기 주소를 sessionStorage
     'hhc_my_back' 에 남겨 둡니다 → 같은 탭에서 연 홈페이지 · 이벤트 · 멤버십 · 가이드 등은
     이 표시가 있으면 왼쪽 아래에 버튼을 띄웁니다. 여러 화면을 옮겨 다녀도 계속 보입니다.
   · 처음 오는 일반 방문자(표시 없음)에게는 보이지 않습니다.
   · 모양은 기존 「명함으로」 버튼(.hhcbk)과 같습니다. 명함에서 온 경우에는 명함 버튼이 우선입니다.
   · 쓰는 곳: <script src="/hhc-myback.js" defer></script> 한 줄 (home · event · membership · guides ·
     refer · review · hp-guide · evoucher · coupon-info · draw · request · namecard)
   ══════════════════════════════════════════════════════════════════ */
(function(){
  try{
    var KEY='hhc_my_back', MAX_AGE=6*3600*1000;
    var q=new URLSearchParams(location.search);
    var embedded=false;
    try{ embedded=(window.top!==window.self); }catch(e){ embedded=true; }
    if(embedded||q.get('embed')==='1'||q.get('pv')==='1') return;

    var rec=null;
    try{ rec=JSON.parse(sessionStorage.getItem(KEY)||'null'); }catch(e){}
    if(!rec||!rec.u||!(Date.now()-(+rec.t||0)<MAX_AGE)) return;
    var dest;
    try{ dest=new URL(rec.u,location.href); }catch(e){ return; }
    if(dest.origin!==location.origin||!/^\/my(-en|-c)?(\.html)?$/.test(dest.pathname)) return;

    var qlang=String(q.get('lang')||'').toLowerCase();
    var en=qlang?qlang==='en':!!rec.en;

    function css(){
      if(document.getElementById('hhcbk-css')) return;
      var s=document.createElement('style');s.id='hhcbk-css';
      s.textContent='.hhcbk{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom));'+
        'z-index:9990;display:none;align-items:center;gap:8px;padding:11px 17px 11px 13px;border-radius:999px;'+
        "font-family:'Pretendard Variable','Pretendard',-apple-system,BlinkMacSystemFont,system-ui,sans-serif;"+
        'font-size:14px;font-weight:700;letter-spacing:-.01em;color:#fdfcf9;'+
        'background:linear-gradient(150deg,#173a5e,#0f2540);border:1px solid rgba(227,201,138,.45);'+
        'box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 2px 6px rgba(4,12,26,.35),0 14px 28px -12px rgba(4,12,26,.8);'+
        'cursor:pointer;-webkit-tap-highlight-color:transparent;'+
        'transition:transform .16s cubic-bezier(.22,.61,.36,1),background .16s cubic-bezier(.22,.61,.36,1)}'+
        '.hhcbk.on{display:inline-flex}'+
        '.hhcbk:active{transform:translateY(1px);background:linear-gradient(150deg,#1d4870,#122c4d)}'+
        '.hhcbk i{font-style:normal;color:#e3c98a;font-size:16px;line-height:1}'+
        '@media (prefers-reduced-motion:reduce){.hhcbk{transition:none}}'+
        '@media print{.hhcbk{display:none!important}}';
      document.head.appendChild(s);
    }

    function boot(){
      /* 명함에서 온 경우 그 페이지의 「명함으로」 버튼이 이미 켜져 있으면 그대로 둡니다 */
      var card=document.getElementById('hhcBackToCard');
      if(card&&card.classList.contains('on')) return;
      if(document.getElementById('hhcBackToMy')) return;
      css();
      var b=document.createElement('button');
      b.type='button';b.className='hhcbk';b.id='hhcBackToMy';
      b.innerHTML='<i aria-hidden="true">&#8592;</i><span></span>';
      b.querySelector('span').textContent=en?'My page':'마이페이지';
      b.setAttribute('aria-label',en?'Back to my page':'내 마이페이지로 돌아가기');
      document.body.appendChild(b);
      b.classList.add('on');

      /* 화면 아래에 고정된 바(예약 바 등)가 있으면 그만큼 위로 띄웁니다 — 「명함으로」 버튼과 같은 방식 */
      function lift(){
        var vh=window.innerHeight,max=0;
        var els=document.querySelectorAll('body > *, body > * > *');
        for(var i=0;i<els.length;i++){
          var el=els[i];
          if(el===b) continue;
          var cs=getComputedStyle(el);
          if(cs.position!=='fixed'||cs.display==='none'||cs.visibility==='hidden') continue;
          var r=el.getBoundingClientRect();
          if(r.height>0&&r.height<170&&Math.abs(r.bottom-vh)<6&&r.width>120){ if(r.height>max) max=r.height; }
        }
        b.style.bottom='calc('+(14+max)+'px + env(safe-area-inset-bottom))';
      }
      lift();setTimeout(lift,900);setTimeout(lift,2500);
      window.addEventListener('resize',lift);

      b.addEventListener('click',function(){
        /* 마이페이지에서 바로 온 경우 → 뒤로 가기(스크롤 위치까지 그대로), 아니면 저장된 주소로 */
        var ref='';
        try{ var r=new URL(document.referrer); if(r.origin===location.origin) ref=r.pathname; }catch(e){}
        if(ref&&/^\/my(-en|-c)?(\.html)?$/.test(ref)&&history.length>1) history.back();
        else location.href=dest.href;
      });
    }
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot);
    else boot();
  }catch(e){}
})();
