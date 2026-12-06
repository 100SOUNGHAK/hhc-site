/* 🎯 에어컨 안내장 아래 「에어컨, 알고 쓰면 다릅니다 — 다른 안내도 보기」 줄 (2026-12-03)
   ·쓰는 곳: ac-drip · ac-cool · ac-odour · ac-gas · ac-outdoor · ac-avoid (항상) · visit-fee (s= 로 들어왔을 때만)
   ·전자명함에서 여러 안내장을 골라 보내면 주소에 s=gas,leak 처럼 고른 순서가 붙습니다
     → 보내드린 안내를 금색 「보내드린 안내 N」 표시와 함께 먼저, 그다음 나머지 / 지금 보는 안내는 빼고 보여 줍니다
   ·화면 언어(한국어/EN)가 바뀌면 다시 그립니다 (html lang 감시) · 카드를 눌러 넘어가도 s= · lang 을 이어 줍니다 */
(function(){
  var K=['leak','cool','odour','gas','outdoor','avoid','insp'];
  var D={
    leak:{u:'/ac-drip',th:'gth-leak.jpg',ko:['에어컨에서 물이 떨어질 때','배관 막힘 · 하수구 · 기울기'],en:['When your aircon drips water','Blocked pipe · drain · slope']},
    cool:{u:'/ac-cool',th:'gth-cool.jpg',ko:['에어컨이 시원하지 않을 때','필터 · 냉각핀 · 실외기 · 냉매'],en:['When your aircon isn\'t cooling','Filter · coil · outdoor · gas']},
    odour:{u:'/ac-odour',th:'gth-odour.jpg',ko:['에어컨에서 냄새가 나는 이유','곰팡이 · 불량 세척 · 하수구'],en:['Why your aircon smells bad','Mould · poor cleaning · drain']},
    gas:{u:'/ac-gas',th:'gth-gas.jpg',ko:['냉매(가스)가 부족할 때','새는 곳 · 충전 vs 수리'],en:['When refrigerant runs low','Leaks · top-up vs repair']},
    outdoor:{u:'/ac-outdoor',th:'gth-outdoor.jpg',ko:['실외기는 왜 청소할까요?','막히면 컴프레서 과열'],en:['Why clean the outdoor unit?','Blocked → overheating']},
    avoid:{u:'/ac-avoid',th:'gth-avoid.jpg',ko:['이런 에어컨 업체는 피하세요','실제 불량 세척 사례'],en:['Air-con companies to avoid','Real poor-cleaning cases']},
    insp:{u:'/visit-fee',th:'gth-inspection.jpg',ko:['출장점검 서비스 비용','주소로 우리 집 비용 확인'],en:['On-site inspection fee','Check the fee for your address']}
  };
  var qs=new URLSearchParams(location.search);
  var S=(qs.get('s')||'').split(',').filter(function(k){return D[k]});
  var path=location.pathname.replace(/\.html$/,'').replace(/\/$/,'');
  var cur=null;K.forEach(function(k){if(D[k].u===path)cur=k});
  if(cur==='insp'&&S.length<2)return;   // 출장비 화면은 여러 안내를 함께 받았을 때만
  var css='.acm{margin:18px 14px 8px;padding:15px 12px 12px;border-radius:20px;background:linear-gradient(165deg,#fbf5e6,#f1dfae);color:#14192A;box-shadow:inset 0 0 0 1px rgba(176,141,58,.35),0 1px 2px rgba(14,35,80,.08),0 14px 28px -14px rgba(143,111,40,.45);font-family:inherit}'+
    '.acm-h{margin:0 3px 10px}.acm-h b{display:block;font-size:15px;font-weight:900;letter-spacing:-.02em;line-height:1.3}.acm-h b em{font-style:normal;color:#8f6f28}'+
    '.acm-h small{display:block;margin-top:3px;font-size:12px;font-weight:700;color:#5A6478}'+
    '.acm-l{display:flex;gap:9px;overflow-x:auto;padding-bottom:4px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}.acm-l::-webkit-scrollbar{display:none}'+
    '.acm-c{flex:none;width:140px;scroll-snap-align:start;border-radius:14px;overflow:hidden;background:#fff;border:1px solid rgba(176,141,58,.28);color:#14192A;text-decoration:none;box-shadow:0 1px 2px rgba(14,35,80,.06),0 8px 18px -8px rgba(14,35,80,.18);transition:transform .14s}'+
    '.acm-c:active{transform:scale(.97)}.acm-c.snt{border-color:#c9a44c;box-shadow:inset 0 0 0 1px #c9a44c,0 8px 18px -8px rgba(143,111,40,.35)}'+
    '.acm-c .im{position:relative;display:block;aspect-ratio:4/3;background:#0b1f3d}.acm-c .im img{display:block;width:100%;height:100%;object-fit:cover}'+
    '.acm-c .im em{position:absolute;left:6px;top:6px;padding:2px 7px;border-radius:999px;font-style:normal;font-size:10px;font-weight:900;color:#1b1406;background:linear-gradient(180deg,#f8e6b0,#d9b664)}'+
    '.acm-c .t{display:block;padding:8px 9px 10px;font-size:12.5px;font-weight:800;line-height:1.3;letter-spacing:-.02em}.acm-c .t small{display:block;margin-top:3px;font-size:10.5px;font-weight:700;color:#5A6478}'+
    '.acm-a{display:block;margin-top:10px;padding:6px;text-align:center;font-size:12.5px;font-weight:800;color:#8f6f28;text-decoration:none}'+
    '@media (prefers-reduced-motion:reduce){.acm-c{transition:none}}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var box=document.createElement('section');box.className='acm';box.setAttribute('aria-label','Air-con guides');
  var host=document.querySelector('.wrap')||document.querySelector('.pg');if(!host)return;
  var foot=host.querySelector(':scope > .note:last-of-type')||host.querySelector(':scope > .foot');
  if(foot)host.insertBefore(box,foot);else host.appendChild(box);
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function render(){
    var E=document.documentElement.lang==='en',L=E?'en':'ko',many=S.length>1;
    var q=function(){var a=[];if(S.length)a.push('s='+S.join(','));if(E)a.push('lang=en');if(!S.length)a.push('from=ac');return a.length?'?'+a.join('&'):''};
    var ord=S.concat(K.filter(function(k){return S.indexOf(k)<0})).filter(function(k){return k!==cur});
    box.innerHTML='<div class="acm-h"><b>'+(E?'Air-con: <em>good to know</em>':'에어컨, <em>알고 쓰면 다릅니다</em>')+'</b><small>'+
      (many?(E?'Guides we sent you come first · '+ord.length+' in all':'보내드린 안내가 먼저 나와요 · 모두 '+ord.length+'개'):(E?ord.length+' more guides · swipe to see':'다른 안내 '+ord.length+'개 더 있어요 · 옆으로 넘겨 보세요'))+'</small></div>'+
      '<div class="acm-l">'+ord.map(function(k){var d=D[k],s=many&&S.indexOf(k)>=0;
        return '<a class="acm-c'+(s?' snt':'')+'" href="'+d.u+q()+'"><span class="im"><img src="/'+d.th+'" alt="" loading="lazy">'+(s?'<em>'+(E?'Sent ':'보내드린 안내 ')+(S.indexOf(k)+1)+'</em>':'')+'</span><span class="t">'+esc(d[L][0])+'<small>'+esc(d[L][1])+'</small></span></a>'}).join('')+'</div>'+
      '<a class="acm-a" href="/ac-guides'+(E?'?lang=en':'')+'">'+(E?'See all guides ›':'안내장 전체 보기 ›')+'</a>';
  }
  function sw(){if(window.HHCSwipe)return HHCSwipe(box,'acm');(window.__hhcSw=window.__hhcSw||[]).push([box,'acm']);
    if(!document.getElementById('hhc-sw-js')){var j=document.createElement('script');j.id='hhc-sw-js';j.src='/more-swipe.js?v=20261206';document.head.appendChild(j)}}
  render();sw();
  try{new MutationObserver(function(){render();sw()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})}catch(e){}
})();
