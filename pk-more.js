/* 👑 멤버십 · 공동계약 안내장 아래 「다음 안내」 카드 (2026-12-03)
   ·쓰는 곳: smart.html · membership.html · joint.html (2026-12-03 비용 절감 추가) — 전자명함 「멤버십 안내」에서 둘 다 골라 보내면 s=mem,jnt 처럼 순서가 붙음
   ·지금 보는 안내 말고 다른 하나를 보여 줌 (보내드린 안내면 금색 표시) · svc-more.js 와 같은 방식 */
(function(){
  var K=['sav','mem','jnt'];
  var D={
    sav:{u:'/smart',th:'gth-sav.jpg',ko:['스마트하게 비용 절감하는 방법','같은 돈으로 더 많이 받는 방법'],en:['Smart ways to save','Get more for the same money']},
    mem:{u:'/membership',th:'gth-mem.jpg',ko:['해피 멤버십 패키지','납부금액보다 더 많이 쓰는 멤버십'],en:['Happy membership packages','Use more than you pay']},
    jnt:{u:'/joint',th:'gth-jnt.jpg',ko:['함께 가입하는 공동계약','가족 · 이웃과 한 단계 위 등급으로'],en:['Joint membership','A higher tier, together']}
  };
  var qs=new URLSearchParams(location.search);
  var S=(qs.get('s')||'').split(',').filter(function(k){return D[k]});
  var path=location.pathname.replace(/\.html$/,'').replace(/\/$/,'');
  var cur=null;K.forEach(function(k){if(D[k].u===path)cur=k});
  var css='.pkm{margin:18px auto 8px;max-width:1000px;width:calc(100% - 28px);padding:15px 12px 12px;border-radius:20px;background:linear-gradient(165deg,#fbf5e6,#f1dfae);color:#14192A;box-shadow:inset 0 0 0 1px rgba(176,141,58,.35),0 1px 2px rgba(14,35,80,.08),0 14px 28px -14px rgba(143,111,40,.45);font-family:inherit}'+
    '.pkm-h{margin:0 3px 10px}.pkm-h b{display:block;font-size:15px;font-weight:900;letter-spacing:-.02em;line-height:1.3}.pkm-h b em{font-style:normal;color:#8f6f28}'+
    '.pkm-h small{display:block;margin-top:3px;font-size:12px;font-weight:700;color:#5A6478}'+
    '.pkm-l{display:grid;grid-template-columns:1fr;gap:9px}@media (min-width:640px){.pkm-l{grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}}'+
    '.pkm-c{display:grid;grid-template-columns:112px 1fr;align-items:center;border-radius:14px;overflow:hidden;background:#fff;border:1px solid rgba(176,141,58,.28);color:#14192A;text-decoration:none;box-shadow:0 1px 2px rgba(14,35,80,.06),0 8px 18px -8px rgba(14,35,80,.18);transition:transform .14s}'+
    '.pkm-c:active{transform:scale(.97)}.pkm-c.snt{border-color:#c9a44c;box-shadow:inset 0 0 0 1px #c9a44c,0 8px 18px -8px rgba(143,111,40,.35)}'+
    '.pkm-c .im{position:relative;display:block;aspect-ratio:4/3;background:#0b1f3d}.pkm-c .im img{display:block;width:100%;height:100%;object-fit:cover}'+
    '.pkm-c .im em{position:absolute;left:6px;top:6px;padding:2px 7px;border-radius:999px;font-style:normal;font-size:10px;font-weight:900;color:#1b1406;background:linear-gradient(180deg,#f8e6b0,#d9b664)}'+
    '.pkm-c .t{display:block;padding:8px 12px 10px;font-size:13.5px;font-weight:800;line-height:1.3;letter-spacing:-.02em}.pkm-c .t small{display:block;margin-top:3px;font-size:10.5px;font-weight:700;color:#5A6478}'+
    '.pkm-a{display:block;margin-top:10px;padding:6px;text-align:center;font-size:12.5px;font-weight:800;color:#8f6f28;text-decoration:none}'+
    '@media (prefers-reduced-motion:reduce){.pkm-c{transition:none}}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var box=document.createElement('section');box.className='pkm';box.setAttribute('aria-label','Membership guides');
  var app=document.getElementById('app'),mb=document.getElementById('mpBot')||document.getElementById('mbBody'),mc=mb&&mb.parentNode;
  var smc=document.querySelector('.sm-cards');
  if(cur==='sav'&&smc){smc.parentNode.insertBefore(box,smc.nextSibling);}
  else if(cur==='jnt'&&app){app.parentNode.insertBefore(box,app.nextSibling);}
  else if(mc){mc.insertBefore(box,mb.nextSibling);}else return;
  /* 회사 정보 줄은 이 줄 아래로 (안내장이 다시 그려져도) */
  function foot(){var f=cur==='jnt'?app&&app.querySelector(':scope > .jn-ft'):document.querySelector('#mpBot > .mb-ft');if(f&&box.nextSibling!==f)box.parentNode.insertBefore(f,box.nextSibling);}
  if(cur!=='sav')try{new MutationObserver(function(){setTimeout(foot,0)}).observe(cur==='jnt'?app:document.getElementById('mpBot')||mc,{childList:true})}catch(e){}
  if(cur!=='sav')setTimeout(foot,300);
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function render(){
    var E=document.documentElement.lang==='en',L=E?'en':'ko',many=S.length>1;
    var q=function(){var a=[];if(S.length)a.push('s='+S.join(','));if(E)a.push('lang=en');return a.length?'?'+a.join('&'):''};
    var ord=S.concat(K.filter(function(k){return S.indexOf(k)<0})).filter(function(k){return k!==cur});
    box.innerHTML='<div class="pkm-h"><b>'+(E?'Happy <em>membership</em>':'해피 <em>멤버십 안내</em>')+'</b><small>'+
      (many?(E?'Next guide we sent you':'함께 보내드린 다음 안내'):(E?ord.length+' more guide'+(ord.length>1?'s':'')+' · tap to open':'함께 보면 좋은 안내 '+ord.length+'개 · 눌러서 보기'))+'</small></div>'+
      '<div class="pkm-l">'+ord.map(function(k){var d=D[k],s=many&&S.indexOf(k)>=0;
        return '<a class="pkm-c'+(s?' snt':'')+'" href="'+d.u+q()+'"><span class="im"><img src="/'+d.th+'" alt="" loading="lazy">'+(s?'<em>'+(E?'Sent ':'보내드린 안내 ')+(S.indexOf(k)+1)+'</em>':'')+'</span><span class="t">'+esc(d[L][0])+'<small>'+esc(d[L][1])+'</small></span></a>'}).join('')+'</div>'+
      '';
  }
  render();
  try{new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})}catch(e){}
})();
