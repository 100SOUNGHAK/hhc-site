/* ══ 📤🖨️ 고객 문서 공유 · 인쇄 도우미 (2026-12-13) ══════════════════════════
   인보이스(hhc-invoice ?view=) · 보고서(inspect · install · washer · hood · fabric)에서 씀.
   · 카카오톡 안에서 연 화면(안내장 「청구·인보이스 보기」 등)은 인쇄가 안 되고 공유 창도 없음
     → 인쇄: 「크롬(기본 브라우저)으로 열기」 창을 띄우고, 열리면 인쇄 창을 자동으로 띄움(?hhcact=print)
     → 공유: 휴대폰 공유 창이 있으면 바로, 없으면 고르기 창(왓츠앱 · 카카오톡 · 링크 복사 · 브라우저로 열기)
   · 마이페이지 앱에서 열린 작은 창(크롬 맞춤 탭)처럼 인쇄를 무시하는 곳: onFail(인보이스는 PDF 저장)
   사용법:
     HHCDoc.print(lang, onFail)            — 인쇄 단추
     HHCDoc.share({title,text,url}, lang)  — 공유 단추(이 화면 링크)
     HHCDoc.kakao                          — 카카오톡 안인지
     HHCDoc.openExt(url)                   — 카카오톡 밖(기본 브라우저)으로 열기
     window.__hhcPrint = function(){…}     — 「브라우저로 열기」 후 자동 인쇄에 쓸 함수(화면이 정해 둠)
   ※ 이 파일을 빼고 각 화면의 HHCDoc 줄을 지우면 예전처럼 돌아갑니다. */
(function(){
  if(window.HHCDoc)return;
  var UA=navigator.userAgent||'';
  var KK=/KAKAOTALK/i.test(UA);
  var TX={
    ko:{ph:'카카오톡 안에서는 인쇄가 안 돼요',pp:'아래 단추를 누르면 크롬(기본 브라우저)으로 열리고, 인쇄 창이 바로 떠요.<br>인쇄 창에서 <b>PDF로 저장</b>도 고를 수 있어요.',
        po:'크롬으로 열어 인쇄하기',fh:'이 창에서는 인쇄가 안 돼요',fp:'오른쪽 위 메뉴(⋮)에서 <b>「Chrome에서 열기」</b>를 누른 뒤 다시 인쇄해 주세요.',
        sh:'이 화면 공유',wa:'왓츠앱',kk:'카카오톡',cp:'링크 복사',ex:'크롬으로 열기',cx:'닫기',ok:'확인',
        kkc:'안내 문구와 링크를 복사했어요 — 카카오톡 대화창에 붙여 넣어 주세요',cpd:'링크를 복사했어요'},
    en:{ph:'Printing is not available inside KakaoTalk',pp:'Tap below to open this page in Chrome (your browser). The print window opens right away,<br>and you can also choose <b>Save as PDF</b> there.',
        po:'Open in Chrome to print',fh:'Printing is not available in this window',fp:'Tap the menu (⋮) at the top right, choose <b>“Open in Chrome”</b>, then print again.',
        sh:'Share this page',wa:'WhatsApp',kk:'KakaoTalk',cp:'Copy link',ex:'Open in Chrome',cx:'Close',ok:'OK',
        kkc:'Message and link copied — paste it in KakaoTalk',cpd:'Link copied'}
  };
  var F='"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",-apple-system,sans-serif';
  var CSS=''+
    '#hd-sh{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:flex-end;justify-content:center;background:rgba(9,18,40,.45);opacity:0;transition:opacity .18s;font-family:'+F+'}'+
    '#hd-sh.on{opacity:1}'+
    '#hd-sh .pn{width:100%;max-width:520px;background:#fff;border-radius:22px 22px 0 0;padding:20px 18px calc(16px + env(safe-area-inset-bottom));transform:translateY(24px);transition:transform .2s;color:#14192A}'+
    '#hd-sh.on .pn{transform:none}'+
    '#hd-sh .gr{width:40px;height:4px;border-radius:4px;background:#D9DFEA;margin:0 auto 14px}'+
    '#hd-sh .ic0{width:56px;height:56px;margin:0 auto 12px;border-radius:18px;display:grid;place-items:center;font-size:27px;background:#EAF0FB;box-shadow:inset 0 0 0 1px #D5DCEA}'+
    '#hd-sh b.h{display:block;text-align:center;font-size:18px;font-weight:800;letter-spacing:-.03em;margin-bottom:8px}'+
    '#hd-sh p{text-align:center;font-size:14.5px;line-height:1.6;color:#4A5468;margin:0 0 16px}'+
    '#hd-sh .ap{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:4px 0 12px}'+
    '#hd-sh .ap button{border:none;background:#F6F8FC;border-radius:16px;padding:14px 4px 12px;font:700 13.5px/1.2 '+F+';color:#14192A;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer}'+
    '#hd-sh .ap i{width:48px;height:48px;border-radius:15px;display:flex;align-items:center;justify-content:center;font-size:23px;font-style:normal}'+
    '#hd-sh .ap .wa i{background:#25D366}#hd-sh .ap .kk i{background:#FEE500}#hd-sh .ap .cp i{background:#E4E9F2}'+
    '#hd-sh .pr{width:100%;border:none;border-radius:14px;padding:15px;font:800 15.5px/1 '+F+';color:#fff;background:linear-gradient(150deg,#16346E,#0E2350);cursor:pointer}'+
    '#hd-sh .sub{width:100%;margin-top:8px;border:1px solid #D5DCEA;background:#fff;border-radius:13px;padding:13px;font:700 14.5px/1 '+F+';color:#0E2350;cursor:pointer}'+
    '#hd-sh .cx{width:100%;margin-top:4px;border:none;background:none;padding:11px;font:600 14px/1 '+F+';color:#98A1B4;cursor:pointer}'+
    '#hd-sh button:active{transform:scale(.97)}'+
    '#hd-toast{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(10px);z-index:2147483002;max-width:88vw;background:rgba(20,25,42,.94);color:#fff;'+
      'font:600 13.5px/1.45 '+F+';padding:10px 16px;border-radius:12px;opacity:0;transition:opacity .2s,transform .2s;pointer-events:none;text-align:center}'+
    '#hd-toast.on{opacity:1;transform:translateX(-50%)}'+
    '@media print{#hd-sh,#hd-toast{display:none!important}}';
  function css(){if(document.getElementById('hd-css'))return;var s=document.createElement('style');s.id='hd-css';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);}
  function T(l){return l==='en'?TX.en:TX.ko;}
  function toast(m,ms){css();var t=document.getElementById('hd-toast');if(!t){t=document.createElement('div');t.id='hd-toast';document.body.appendChild(t);}
    t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('on');},ms||2600);}
  function copy(s){var ok=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(s);ok=true;}}catch(e){}
    if(!ok){try{var a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;opacity:0;top:0';document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();}catch(e){}}}
  function sheet(html,bind){
    css();var old=document.getElementById('hd-sh');if(old)old.remove();
    var sh=document.createElement('div');sh.id='hd-sh';sh.innerHTML='<div class="pn" role="dialog"><div class="gr"></div>'+html+'</div>';
    document.body.appendChild(sh);requestAnimationFrame(function(){sh.classList.add('on');});
    function close(){sh.classList.remove('on');setTimeout(function(){sh.remove();},200);}
    sh.addEventListener('click',function(ev){if(ev.target===sh){close();return;}var b=ev.target.closest('[data-a]');if(!b)return;
      var a=b.getAttribute('data-a');if(a==='cx'){close();return;}bind(a,close);});
    return close;
  }
  function withAct(u,act){try{var x=new URL(u,location.href);x.searchParams.set('hhcact',act);return x.toString();}catch(e){return u;}}
  function openExt(u){location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(u);}
  function locked(){return !!(window.HHCPayLock&&HHCPayLock.on&&HHCPayLock.on());}

  function kkPrintSheet(l){
    var t=T(l);
    sheet('<div class="ic0">🖨️</div><b class="h">'+t.ph+'</b><p>'+t.pp+'</p>'+
      '<button class="pr" data-a="ex">🌐 '+t.po+'</button><button class="cx" data-a="cx">'+t.cx+'</button>',
      function(a,close){if(a==='ex'){openExt(withAct(location.href,'print'));close();}});
  }
  function failSheet(l){
    var t=T(l);
    sheet('<div class="ic0">🖨️</div><b class="h">'+t.fh+'</b><p>'+t.fp+'</p><button class="pr" data-a="cx">'+t.ok+'</button>',function(){});
  }
  function print(l,onFail){
    if(locked()){try{HHCPayLock.notice();}catch(e){}return;}
    if(KK){kkPrintSheet(l);return;}
    var fired=false;function on(){fired=true;}
    window.addEventListener('beforeprint',on);
    var t0=Date.now();
    try{window.print();}catch(e){}
    if(Date.now()-t0>600)fired=true;   // 컴퓨터: 인쇄 창이 닫힐 때까지 기다렸다 돌아옴
    setTimeout(function(){
      window.removeEventListener('beforeprint',on);
      if(fired||document.hidden)return;
      if(onFail)onFail();else failSheet(l);
    },900);
  }
  function share(o,l,more){
    if(locked()){try{HHCPayLock.notice();}catch(e){}return;}
    o=o||{};var url=o.url||location.href;
    if(navigator.share){
      navigator.share({title:o.title||document.title,text:o.text||'',url:url}).then(function(){},function(e){if(!(e&&e.name==='AbortError'))shareSheet(o,l,more);});
      return;
    }
    shareSheet(o,l,more);
  }
  function shareSheet(o,l,more){
    var t=T(l),url=o.url||location.href,msg=(o.text?o.text+'\n':'')+url;
    var extra=more&&more.html?more.html:'';
    sheet('<b class="h" style="text-align:left;margin-bottom:12px">🔗 '+t.sh+'</b>'+
      '<div class="ap"><button class="wa" data-a="wa"><i>💬</i>'+t.wa+'</button><button class="kk" data-a="kk"><i>💭</i>'+t.kk+'</button><button class="cp" data-a="cp"><i>🔗</i>'+t.cp+'</button></div>'+
      extra+(KK&&!(more&&more.noExt)?'<button class="sub" data-a="ex">🌐 '+t.ex+'</button>':'')+
      '<button class="cx" data-a="cx">'+t.cx+'</button>',
      function(a,close){
        if(a==='wa'){var w='https://api.whatsapp.com/send?text='+encodeURIComponent(msg);if(KK)location.href=w;else window.open(w,'_blank');close();return;}
        if(a==='kk'){copy(msg);toast(t.kkc,4500);close();return;}
        if(a==='cp'){copy(url);toast(t.cpd);close();return;}
        if(a==='ex'){openExt(location.href);close();return;}
        if(more&&more.on)more.on(a,close);
      });
  }
  // 「크롬으로 열기」로 들어오면 인쇄 창 자동으로(화면이 다 그려진 뒤)
  (function auto(){
    var q;try{q=new URLSearchParams(location.search);}catch(e){return;}
    if(q.get('hhcact')!=='print'||KK)return;
    try{q.delete('hhcact');var s=q.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:'')+location.hash);}catch(e){}
    var n=0;(function wait(){
      n++;var ready=document.readyState==='complete'&&typeof window.__hhcPrint==='function'&&(!window.__hhcReady||window.__hhcReady());
      if(ready){setTimeout(function(){try{window.__hhcPrint();}catch(e){}},700);return;}
      if(n<40)setTimeout(wait,400);
    })();
  })();
  window.HHCDoc={kakao:KK,print:print,share:share,shareSheet:shareSheet,openExt:openExt,withAct:withAct,toast:toast,copy:copy};
})();
