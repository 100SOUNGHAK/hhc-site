/* 🏷️ 가격 · 비용 안내 아래 「다른 안내도 보기」 줄 (2026-12-03)
   ·쓰는 곳: pricecard(서비스별 가격정보) · home?open=calc(간편 견적 계산기) · fees(추가비용) · visit-fee(출장점검)
   ·전자명함 「가격 · 비용 안내」에서 여러 개를 골라 보내면 s=prc,fee 처럼 고른 순서가 붙음 → 보내드린 안내 먼저 (금색 표시)
   ·추가비용(fees)은 「서비스 방법 안내」로도 보낼 수 있음 — 그때(s 에 서비스 안내만 있을 때)는 svc-more.js 줄이 대신 나옴
   ·svc-more.js 와 같은 방식 · 그림 gth-prc · gth-calc · gth-fee · gth-insp.jpg */
(function(){
  var K=['prc','calc','fee','insp'];
  var D={
    prc:{u:'/prices',th:'gth-prc.jpg',ko:['서비스별 가격정보','에어컨 · 세탁기 · 쇼파 · 커튼 가격'],en:['Prices by service','Air-con · washer · sofa · curtains']},
    calc:{u:'/calc',th:'gth-calc.jpg',ko:['간편 견적 계산기','품목 · 수량만 고르면 바로 계산'],en:['Quick estimate','Pick items — see your estimate']},
    fee:{u:'/fees',th:'gth-fee.jpg',ko:['추가비용 안내','최소청구 · 주차비 · 예약보증금'],en:['Extra charges','Min. charge · parking · deposit']},
    insp:{u:'/visit-fee',th:'gth-insp.jpg',ko:['출장점검/진단 안내','주소로 우리 집 비용 확인'],en:['On-site inspection','See your visit fee by address']}
  };
  var SVC=['acw','cu3','fbw','wmw','mvo'];
  var qs=new URLSearchParams(location.search),raw=(qs.get('s')||'').split(',');
  var S=raw.filter(function(k){return D[k]});
  var path=location.pathname.replace(/\.html$/,'').replace(/\/$/,'');
  var cur=path==='/pricecard'||path==='/prices'?'prc':path==='/fees'?'fee':path==='/visit-fee'?'insp':(path==='/home'||path==='')&&qs.get('open')==='calc'?'calc':null;
  if(!cur)return;
  /* 추가비용을 「서비스 방법 안내」로 받았으면(가격 안내 없이) 이 줄은 쉼 — svc-more.js 가 보여 줌 */
  if(cur==='fee'&&raw.some(function(k){return SVC.indexOf(k)>=0})&&!S.some(function(k){return k!=='fee'}))return;
  var css='.prm{margin:18px 14px 8px;padding:15px 12px 12px;border-radius:20px;background:linear-gradient(165deg,#fbf5e6,#f1dfae);color:#14192A;box-shadow:inset 0 0 0 1px rgba(176,141,58,.35),0 1px 2px rgba(14,35,80,.08),0 14px 28px -14px rgba(143,111,40,.45);font-family:inherit;text-align:left}'+
    '.prm-h{margin:0 3px 10px}.prm-h b{display:block;font-size:15px;font-weight:900;letter-spacing:-.02em;line-height:1.3;color:#14192A}.prm-h b em{font-style:normal;color:#8f6f28}'+
    '.prm-h small{display:block;margin-top:3px;font-size:12px;font-weight:700;color:#5A6478}'+
    '.prm-l{display:flex;gap:9px;overflow-x:auto;padding-bottom:4px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}.prm-l::-webkit-scrollbar{display:none}'+
    '.prm-c{flex:none;width:140px;scroll-snap-align:start;border-radius:14px;overflow:hidden;background:#fff;border:1px solid rgba(176,141,58,.28);color:#14192A;text-decoration:none;box-shadow:0 1px 2px rgba(14,35,80,.06),0 8px 18px -8px rgba(14,35,80,.18);transition:transform .14s}'+
    '.prm-c:active{transform:scale(.97)}.prm-c.snt{border-color:#c9a44c;box-shadow:inset 0 0 0 1px #c9a44c,0 8px 18px -8px rgba(143,111,40,.35)}'+
    '.prm-c .im{position:relative;display:block;aspect-ratio:360/344;background:#0b1f3d}.prm-c .im img{display:block;width:100%;height:100%;object-fit:cover}'+
    '.prm-c .im em{position:absolute;left:6px;top:6px;padding:2px 7px;border-radius:999px;font-style:normal;font-size:10px;font-weight:900;color:#1b1406;background:linear-gradient(180deg,#f8e6b0,#d9b664)}'+
    '.prm-c .t{display:block;padding:8px 9px 10px;font-size:12.5px;font-weight:800;line-height:1.3;letter-spacing:-.02em;color:#14192A}.prm-c .t small{display:block;margin-top:3px;font-size:10.5px;font-weight:700;color:#5A6478}'+
    '#pricing:not(.only-calc) .prm{display:none}#pricing .prm{margin:18px 0 6px}'+
    '.pt-mbody .prm{margin:18px 12px 24px}'+
    '@media (min-width:760px){.prm{max-width:720px;margin-left:auto;margin-right:auto}}'+
    '@media (prefers-reduced-motion:reduce){.prm-c{transition:none}}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var box=document.createElement('section');box.className='prm';box.setAttribute('aria-label','Price guides');
  /* 붙일 곳 — 화면마다 다름. 화면이 다시 그려져 빠지면 다시 붙임 */
  function place(){
    if(box.isConnected&&!(cur==='prc'&&!box.closest('.pt-mbody')))return true;
    if(cur==='fee'){var a=document.getElementById('app');if(!a)return false;a.parentNode.insertBefore(box,a.nextSibling);box.style.marginBottom='110px';return true}
    if(cur==='insp'){var pg=document.querySelector('.pg'),f=pg&&pg.querySelector(':scope > .foot');if(!pg)return false;if(f)pg.insertBefore(box,f);else pg.appendChild(box);return true}
    if(cur==='calc'){var cb=document.getElementById('calcBox');if(!cb)return false;cb.parentNode.insertBefore(box,cb.nextSibling);return true}
    if(cur==='prc'){var mb=document.querySelector('.pt-mbody');if(!mb)return false;mb.appendChild(box);return true}
    return false;
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function render(){
    var E=document.documentElement.lang==='en'||qs.get('lang')==='en',L=E?'en':'ko',many=S.length>1;
    var q=function(){var a=[];if(S.length)a.push('s='+S.join(','));if(E)a.push('lang=en');return a.length?'?'+a.join('&'):''};
    var ord=S.concat(K.filter(function(k){return S.indexOf(k)<0})).filter(function(k){return k!==cur});
    box.innerHTML='<div class="prm-h"><b>'+(E?'Happy Home Care <em>prices &amp; costs</em>':'해피홈케어 <em>가격 · 비용 안내</em>')+'</b><small>'+
      (many?(E?'Guides we sent you come first · '+ord.length+' in all':'보내드린 안내가 먼저 나와요 · 모두 '+ord.length+'개'):(E?ord.length+' more guides · swipe to see':'다른 안내 '+ord.length+'개 더 있어요 · 옆으로 넘겨 보세요'))+'</small></div>'+
      '<div class="prm-l">'+ord.map(function(k){var d=D[k],s=many&&S.indexOf(k)>=0;
        return '<a class="prm-c'+(s?' snt':'')+'" href="'+d.u+q()+'"><span class="im"><img src="/'+d.th+'" alt="" loading="lazy">'+(s?'<em>'+(E?'Sent ':'보내드린 안내 ')+(S.indexOf(k)+1)+'</em>':'')+'</span><span class="t">'+esc(d[L][0])+'<small>'+esc(d[L][1])+'</small></span></a>'}).join('')+'</div>';
  }
  function sw(){if(window.HHCSwipe)return HHCSwipe(box,'prm');(window.__hhcSw=window.__hhcSw||[]).push([box,'prm']);
    if(!document.getElementById('hhc-sw-js')){var j=document.createElement('script');j.id='hhc-sw-js';j.src='/more-swipe.js?v=20261206';document.head.appendChild(j)}}
  render();sw();
  var tries=0;(function go(){if(!place()&&tries++<60)setTimeout(go,250)})();
  try{new MutationObserver(function(){if(!box.isConnected||(cur==='prc'&&!box.closest('.pt-mbody')))place()}).observe(document.body,{childList:true,subtree:true})}catch(e){}
  try{new MutationObserver(function(){render();sw()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})}catch(e){}
})();
