/* 🏠 서비스 방법 안내장 아래 「해피홈케어 서비스 방법 안내 — 다른 안내도 보기」 줄 (2026-12-03)
   ·쓰는 곳: aircon-ways · curtain-ways · fabric-ways · washer-ways · moveout · fees(추가비용 — 2026-12-03, 서비스 안내로 받았을 때만)
   ·전자명함 「서비스 방법 안내」에서 여러 개를 골라 보내면 s=acw,cu3 처럼 고른 순서가 붙음 → 보내드린 안내 먼저
   ·ac-more.js(에어컨 알고 쓰면 다릅니다)와 같은 방식 · 그림은 gth-acw.jpg 등 (공유 그림 오른쪽 사진 부분) */
(function(){
  var K=['acw','cu3','fbw','wmw','mvo','fee'];
  var D={
    acw:{u:'/aircon-ways',th:'gth-acw.jpg',ko:['에어컨 세척 4가지 방법','기본 · 약품 · 스팀 · 전체분해 비교'],en:['4 ways to clean your air-con','Basic · chemical · steam · overhaul']},
    cu3:{u:'/curtain-ways',th:'gth-cu3.jpg',ko:['커튼 세탁 3가지 방법','수거세탁 · 현장 스팀 · 약식 스팀'],en:['3 ways to clean your curtains','Pick-up · on-site steam · quick steam']},
    fbw:{u:'/fabric-ways',th:'gth-fbw.jpg',ko:['매트리스 · 쇼파 세탁 2가지 방법','건식살균 · 습식스팀세탁'],en:['2 ways to clean sofa & mattress','Dry sanitising · wet steam']},
    wmw:{u:'/washer-ways',th:'gth-wmw.jpg',ko:['세탁기 · 건조기 완전 분해 세척','분해 전후 실제 사진'],en:['Washer & dryer full teardown','Real before & after']},
    mvo:{u:'/moveout',th:'gth-mvo.jpg',ko:['이사 나갈 때 꼭 필요한 서비스','에어컨 기본세척 · 커튼 스팀'],en:['Moving out? 2 services you need','Air-con basic · curtain steam']},
    fee:{u:'/fees',th:'gth-fee.jpg',ko:['추가비용 안내','최소청구 · 주차비 · 예약보증금'],en:['Extra charges','Min. charge · parking · deposit']}
  };
  var qs=new URLSearchParams(location.search);
  var S=(qs.get('s')||'').split(',').filter(function(k){return D[k]});
  var path=location.pathname.replace(/\.html$/,'').replace(/\/$/,'');
  var cur=null;K.forEach(function(k){if(D[k].u===path)cur=k});
  var css='.svm{margin:18px 14px 8px;padding:15px 12px 12px;border-radius:20px;background:linear-gradient(165deg,#fbf5e6,#f1dfae);color:#14192A;box-shadow:inset 0 0 0 1px rgba(176,141,58,.35),0 1px 2px rgba(14,35,80,.08),0 14px 28px -14px rgba(143,111,40,.45);font-family:inherit}'+
    '.svm-h{margin:0 3px 10px}.svm-h b{display:block;font-size:15px;font-weight:900;letter-spacing:-.02em;line-height:1.3}.svm-h b em{font-style:normal;color:#8f6f28}'+
    '.svm-h small{display:block;margin-top:3px;font-size:12px;font-weight:700;color:#5A6478}'+
    '.svm-l{display:flex;gap:9px;overflow-x:auto;padding-bottom:4px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}.svm-l::-webkit-scrollbar{display:none}'+
    '.svm-c{flex:none;width:140px;scroll-snap-align:start;border-radius:14px;overflow:hidden;background:#fff;border:1px solid rgba(176,141,58,.28);color:#14192A;text-decoration:none;box-shadow:0 1px 2px rgba(14,35,80,.06),0 8px 18px -8px rgba(14,35,80,.18);transition:transform .14s}'+
    '.svm-c:active{transform:scale(.97)}.svm-c.snt{border-color:#c9a44c;box-shadow:inset 0 0 0 1px #c9a44c,0 8px 18px -8px rgba(143,111,40,.35)}'+
    '.svm-c .im{position:relative;display:block;aspect-ratio:4/3;background:#0b1f3d}.svm-c .im img{display:block;width:100%;height:100%;object-fit:cover}'+
    '.svm-c .im em{position:absolute;left:6px;top:6px;padding:2px 7px;border-radius:999px;font-style:normal;font-size:10px;font-weight:900;color:#1b1406;background:linear-gradient(180deg,#f8e6b0,#d9b664)}'+
    '.svm-c .t{display:block;padding:8px 9px 10px;font-size:12.5px;font-weight:800;line-height:1.3;letter-spacing:-.02em}.svm-c .t small{display:block;margin-top:3px;font-size:10.5px;font-weight:700;color:#5A6478}'+
    '.svm-a{display:block;margin-top:10px;padding:6px;text-align:center;font-size:12.5px;font-weight:800;color:#8f6f28;text-decoration:none}'+
    '@media (prefers-reduced-motion:reduce){.svm-c{transition:none}}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var box=document.createElement('section');box.className='svm';box.setAttribute('aria-label','Service guides');
  if(cur==='fee'){
    /* 추가비용 화면: 서비스 안내와 함께 받았을 때만 이 줄 (아니면 pr-more.js 가격 · 비용 줄) */
    if(!S.some(function(k){return k!=='fee'})){st.remove();return}
    var app=document.getElementById('app');if(!app)return;app.parentNode.insertBefore(box,app.nextSibling);box.style.marginBottom='110px';
  }else{
  var host=document.querySelector('.wrap')||document.querySelector('.pg');if(!host)return;
  var foot=host.querySelector(':scope > .note:last-of-type')||host.querySelector(':scope > .foot');
  if(foot)host.insertBefore(box,foot);else host.appendChild(box);
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function render(){
    var E=document.documentElement.lang==='en',L=E?'en':'ko',many=S.length>1;
    var q=function(){var a=[];if(S.length)a.push('s='+S.join(','));if(E)a.push('lang=en');return a.length?'?'+a.join('&'):''};
    var ord=S.concat(K.filter(function(k){return S.indexOf(k)<0})).filter(function(k){return k!==cur});
    box.innerHTML='<div class="svm-h"><b>'+(E?'Happy Home Care <em>service guides</em>':'해피홈케어 <em>서비스 방법 안내</em>')+'</b><small>'+
      (many?(E?'Guides we sent you come first · '+ord.length+' in all':'보내드린 안내가 먼저 나와요 · 모두 '+ord.length+'개'):(E?ord.length+' more guides · swipe to see':'다른 안내 '+ord.length+'개 더 있어요 · 옆으로 넘겨 보세요'))+'</small></div>'+
      '<div class="svm-l">'+ord.map(function(k){var d=D[k],s=many&&S.indexOf(k)>=0;
        return '<a class="svm-c'+(s?' snt':'')+'" href="'+d.u+q()+'"><span class="im"><img src="/'+d.th+'" alt="" loading="lazy">'+(s?'<em>'+(E?'Sent ':'보내드린 안내 ')+(S.indexOf(k)+1)+'</em>':'')+'</span><span class="t">'+esc(d[L][0])+'<small>'+esc(d[L][1])+'</small></span></a>'}).join('')+'</div>'+
      '<a class="svm-a" href="/prices'+(E?'?lang=en':'')+'">'+(E?'All services & prices ›':'서비스 · 가격 전체 보기 ›')+'</a>';
  }
  function sw(){if(window.HHCSwipe)return HHCSwipe(box,'svm');(window.__hhcSw=window.__hhcSw||[]).push([box,'svm']);
    if(!document.getElementById('hhc-sw-js')){var j=document.createElement('script');j.id='hhc-sw-js';j.src='/more-swipe.js?v=20261206';document.head.appendChild(j)}}
  render();sw();
  try{new MutationObserver(function(){render();sw()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})}catch(e){}
})();
