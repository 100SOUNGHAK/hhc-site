/* ↔️ 안내장 아래 「다른 안내도 보기」 줄을 옆으로 넘길 수 있다는 걸 잘 보이게 (2026-12-06)
   ·ac-more.js · svc-more.js · pr-more.js 가 줄을 그린 뒤 HHCSwipe(상자, 접두사) 로 부름 (없으면 이 파일을 불러와 줄 세워 둠)
   ·하는 일: ① 좌우 화살표 버튼(끝에 닿으면 숨김) ② 넘길 쪽 가장자리 흐리게 ③ 아래 진행 막대(지금 어디쯤인지)
             ④ 줄이 화면에 처음 보일 때 한 번 살짝 옆으로 밀었다 돌아옴(넘길 수 있다는 신호 · 움직임 줄이기 설정이면 안 함)
   ·언어가 바뀌어 줄이 다시 그려지면 다시 부름 → 매번 새로 붙임 */
(function(){
  if(window.HHCSwipe)return;
  var css='.hsw-w{position:relative}'+
    '.hsw-w.r>[data-hsw]{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 34px),transparent)}'+
    '.hsw-w.l>[data-hsw]{-webkit-mask-image:linear-gradient(90deg,transparent,#000 34px);mask-image:linear-gradient(90deg,transparent,#000 34px)}'+
    '.hsw-w.l.r>[data-hsw]{-webkit-mask-image:linear-gradient(90deg,transparent,#000 34px,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(90deg,transparent,#000 34px,#000 calc(100% - 34px),transparent)}'+
    '.hsw-b{position:absolute;z-index:2;width:36px;height:36px;margin-top:-18px;border:0;border-radius:999px;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;'+
      'background:rgba(255,255,255,.95);color:#0E2350;box-shadow:0 1px 2px rgba(4,12,26,.3),0 8px 18px -6px rgba(4,12,26,.7);transition:opacity .18s,transform .14s;-webkit-tap-highlight-color:transparent}'+
    '.hsw-b svg{width:16px;height:16px}.hsw-b:active{transform:scale(.92)}'+
    '.hsw-b.p{left:-4px}.hsw-b.n{right:-4px}.hsw-b[hidden]{display:flex;opacity:0;pointer-events:none}'+
    '.hsw-f{display:flex;align-items:center;gap:10px;margin:10px 3px 0}'+
    '.hsw-t{position:relative;flex:1;height:4px;border-radius:999px;background:rgba(255,255,255,.16);overflow:hidden}'+
    '.hsw-t i{position:absolute;top:0;bottom:0;left:0;border-radius:999px;background:#ECD89D}'+
    '.hsw-c{flex:none;font-size:11.5px;font-weight:800;color:#ECD89D;font-variant-numeric:tabular-nums;letter-spacing:-.01em}'+
    '@media (prefers-reduced-motion:reduce){.hsw-b{transition:none}}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  var AR='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3l5 5-5 5"/></svg>';
  var AL='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3L5 8l5 5"/></svg>';
  window.HHCSwipe=function(box,p){
    var l=box.querySelector('.'+p+'-l');if(!l||l.hasAttribute('data-hsw'))return;
    var cs=l.querySelectorAll('.'+p+'-c'),n=cs.length;if(!n)return;
    var E=document.documentElement.lang==='en';
    l.setAttribute('data-hsw','');
    var w=document.createElement('div');w.className='hsw-w';l.parentNode.insertBefore(w,l);w.appendChild(l);
    var bp=document.createElement('button'),bn=document.createElement('button');
    bp.type=bn.type='button';bp.className='hsw-b p';bn.className='hsw-b n';bp.innerHTML=AL;bn.innerHTML=AR;
    bp.setAttribute('aria-label',E?'Previous':'이전 안내');bn.setAttribute('aria-label',E?'More guides':'다음 안내');
    w.appendChild(bp);w.appendChild(bn);
    var f=document.createElement('div');f.className='hsw-f';f.innerHTML='<span class="hsw-t"><i></i></span><span class="hsw-c"></span>';
    w.parentNode.insertBefore(f,w.nextSibling);
    var bar=f.querySelector('i'),cnt=f.querySelector('.hsw-c');
    function step(){var c=cs[0],g=parseFloat(getComputedStyle(l).columnGap)||9;return c.offsetWidth+g}
    function upd(){
      var cw=l.clientWidth;if(!cw)return;
      var sl=l.scrollLeft,mx=Math.max(0,l.scrollWidth-cw),fit=Math.max(1,Math.floor((cw+4)/step()));
      var atS=sl<=4,atE=sl>=mx-4;
      bp.hidden=atS;bn.hidden=atE||mx<=0;
      w.classList.toggle('l',!atS);w.classList.toggle('r',!atE&&mx>0);
      var im=cs[0].querySelector('.im');var y=(im?im.offsetHeight:cs[0].offsetHeight)/2;bp.style.top=bn.style.top=y+'px';
      var tw=Math.min(100,cw/l.scrollWidth*100);bar.style.width=tw+'%';bar.style.left=(mx?sl/mx*(100-tw):0)+'%';
      var seen=atE?n:Math.min(n,Math.floor((sl+cw+4)/step()));if(seen<fit)seen=Math.min(n,fit);
      cnt.textContent=seen+' / '+n;
      f.style.display=mx>0?'':'none';
    }
    function go(d){l.scrollBy({left:d*Math.max(step(),l.clientWidth-step()*.5),behavior:RM?'auto':'smooth'})}
    bp.onclick=function(){go(-1)};bn.onclick=function(){go(1)};
    l.addEventListener('scroll',upd,{passive:true});
    window.addEventListener('resize',upd);
    try{new ResizeObserver(upd).observe(l)}catch(e){}
    Array.prototype.forEach.call(l.querySelectorAll('img'),function(i){i.addEventListener('load',upd)});
    upd();
    /* 처음 보일 때 한 번만 살짝 밀었다 돌아오기 */
    if(RM||box.__hswNudged||!('IntersectionObserver' in window))return;
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting||box.__hswNudged)return;box.__hswNudged=1;io.disconnect();
      if(l.scrollLeft>4||l.scrollWidth-l.clientWidth<=0)return;
      var touched=0;l.addEventListener('pointerdown',function(){touched=1},{once:true});
      setTimeout(function(){if(touched)return;l.style.scrollSnapType='none';l.scrollTo({left:Math.min(64,step()*.5),behavior:'smooth'});
        setTimeout(function(){if(!touched)l.scrollTo({left:0,behavior:'smooth'});setTimeout(function(){l.style.scrollSnapType=''},500)},520)},350);
    })},{threshold:.6});
    io.observe(l);
  };
  var q=window.__hhcSw||[];window.__hhcSw={push:function(a){window.HHCSwipe(a[0],a[1])}};
  q.forEach(function(a){window.HHCSwipe(a[0],a[1])});
})();
