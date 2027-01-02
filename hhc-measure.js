/* ══════════════════════════════════════════════════════════════════
   📐 커튼 사이즈 측정 방법 창 (2027-01-02)
   · 서비스 요금표의 「수거세탁」 줄에 있는 「측정 방법」 버튼([data-mz])을 누르면 그림 안내를 엽니다.
   · 처음에는 보던 화면의 언어로 열리고, 위쪽 「한국어 / EN」 으로 바꿔 볼 수 있습니다.
   · 그림을 누르면 크게, 다시 누르면 화면에 맞게 보입니다.
   · 휴대폰 뒤로가기는 이 창만 닫습니다(요금표는 그대로). 단 /pricecard 는 방문 기록을 만들지 않는
     화면이라(닫으면 원래 글로 돌아가는 동작) 버튼에 data-nohist="1" 이 있으면 기록을 쌓지 않습니다.
   · ⚠ 이 파일은 요금표 스크립트보다 위에서, defer 없이 읽어야 합니다 — 브라우저가 뒤로가기 처리를
     등록한 순서대로 부르므로, 늦게 읽으면 뒤로가기 한 번에 요금표까지 닫힙니다.
   · 쓰는 곳: home · namecard · pricecard — 그림을 바꾸면 아래 V 숫자도 올려 주세요.
   ══════════════════════════════════════════════════════════════════ */
(function(){
  if(window.HHCMeasure)return;
  var V='20270102';
  var T={
    ko:{t:'커튼 사이즈 측정 방법',x:'닫기',big:'그림을 누르면 크게 볼 수 있습니다',fit:'다시 누르면 화면에 맞게 보입니다',err:'그림을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.',
      alt:'커튼 사이즈 측정 방법. 1 가로: 커튼 봉의 전체 길이를 피트로 측정합니다. 2 세로: 봉의 아래쪽부터 바닥까지의 길이를 피트로 측정합니다. 1쌍 기준 가로 곱하기 2 곱하기 세로가 총면적(sq)입니다. 예: 8 ft × 2 × 9 ft = 144 sq'},
    en:{t:'How to measure curtains',x:'Close',big:'Tap the picture to enlarge',fit:'Tap again to fit the screen',err:'The picture could not be loaded. Please try again shortly.',
      alt:'How to measure curtain size. 1 Width: measure the full length of the curtain rod in feet. 2 Height: measure from the rod to the floor in feet. For one pair, width × 2 × height = total area in square feet (sq).'}
  };
  var CSS='.hmz{position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;padding:24px;'+
      "font-family:'Pretendard Variable','Pretendard',-apple-system,BlinkMacSystemFont,system-ui,sans-serif}"+
    '.hmz.on{display:flex}.hmz *{box-sizing:border-box}'+
    '.hmz-bg{position:absolute;inset:0;background:rgba(4,12,26,.72)}'+
    '.hmz-sh{position:relative;display:flex;flex-direction:column;width:min(1080px,100%,max(520px,calc((100vh - 170px)*1.5)));max-height:100%;border-radius:24px;overflow:hidden;background:#fdfcf9;'+
      'box-shadow:0 2px 6px rgba(4,12,26,.3),0 14px 26px -6px rgba(4,12,26,.4),0 38px 68px -18px rgba(4,12,26,.7)}'+
    '.hmz-sh:focus{outline:none}'+
    '.hmz-tp{flex:none;display:flex;align-items:center;gap:10px;padding:12px 14px 12px 18px;background:#0f2540;color:#fff}'+
    '.hmz-tp h3{flex:1;min-width:0;margin:0;font-size:16px;font-weight:800;line-height:1.3;letter-spacing:-.03em;color:#fff}'+
    '.hmz-lg{flex:none;display:flex;padding:3px;border-radius:999px;background:rgba(255,255,255,.12)}'+
    '.hmz-lg button{height:36px;padding:0 12px;border:0;border-radius:999px;background:none;color:rgba(255,255,255,.75);font:inherit;font-size:13px;font-weight:800;cursor:pointer}'+
    '.hmz-lg button.on{background:#fff;color:#0f2540}'+
    '.hmz-x{flex:none;width:42px;height:42px;border:0;border-radius:12px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:16px;cursor:pointer}'+
    '.hmz button:focus-visible{outline:2px solid #e3c98a;outline-offset:2px}'+
    '.hmz-pic{flex:1 1 auto;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#fff}'+
    '.hmz-pic img{display:block;width:100%;height:auto;aspect-ratio:3/2;cursor:zoom-in}'+
    '.hmz.big .hmz-pic img{width:max(960px,160%);max-width:none;cursor:zoom-out}'+
    '.hmz-ft{flex:none;margin:0;padding:12px 16px;text-align:center;font-size:13px;line-height:1.5;font-weight:600;color:#4d5866;border-top:1px solid #e8e2d4}'+
    '@media (max-width:640px){.hmz{padding:12px}.hmz-sh{border-radius:18px}.hmz-tp{padding:10px 10px 10px 14px;gap:8px}.hmz-tp h3{font-size:15px}.hmz-lg button{padding:0 10px}}'+
    '@media print{.hmz{display:none!important}}';
  var box,sh,pic,img,ft,lang='ko',pushed=false,last=null,cw=null;

  function q(s){return box.querySelector(s);}
  function isOn(){return !!box&&box.classList.contains('on');}
  function make(){
    if(box)return;
    var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    box=document.createElement('div');box.className='hmz';
    box.innerHTML='<div class="hmz-bg"></div><div class="hmz-sh" role="dialog" aria-modal="true" tabindex="-1"><div class="hmz-tp"><h3></h3>'+
      '<div class="hmz-lg"><button type="button" data-l="ko">한국어</button><button type="button" data-l="en">EN</button></div>'+
      '<button type="button" class="hmz-x">✕</button></div><div class="hmz-pic"><img alt="" width="1536" height="1024"></div><p class="hmz-ft"></p></div>';
    document.body.appendChild(box);
    sh=q('.hmz-sh');pic=q('.hmz-pic');img=q('img');ft=q('.hmz-ft');
    img.addEventListener('error',function(){ft.textContent=T[lang].err;});
    box.addEventListener('click',function(e){
      e.stopPropagation();   // 아래 요금표 · 홈페이지의 클릭 처리로 넘어가지 않게
      var l=e.target.closest('[data-l]');
      if(l){lang=l.getAttribute('data-l');draw();return;}
      if(e.target===img){zoom(e);return;}
      if(e.target.closest('.hmz-x')||e.target.classList.contains('hmz-bg'))close();
    });
  }
  function draw(){
    var t=T[lang];
    box.classList.remove('big');
    sh.setAttribute('aria-label',t.t);sh.setAttribute('lang',lang);
    q('h3').textContent=t.t;q('.hmz-x').setAttribute('aria-label',t.x);ft.textContent=t.big;
    img.alt=t.alt;img.src='/curtain-measure-'+lang+'.jpg?v='+V;
    box.querySelectorAll('[data-l]').forEach(function(b){var on=b.getAttribute('data-l')===lang;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
    pic.scrollTop=pic.scrollLeft=0;
  }
  /* 누른 자리가 그대로 보이도록 키웁니다 */
  function zoom(e){
    var r=img.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;
    var big=box.classList.toggle('big');ft.textContent=T[lang][big?'fit':'big'];
    if(big){pic.scrollLeft=fx*img.offsetWidth-pic.clientWidth/2;pic.scrollTop=fy*img.offsetHeight-pic.clientHeight/2;}
    else pic.scrollLeft=pic.scrollTop=0;
  }
  function open(l,nohist){
    make();if(isOn())return;
    lang=l==='en'?'en':'ko';last=document.activeElement;draw();box.classList.add('on');
    if(nohist){   // 기록을 쌓지 않는 화면 — 지원하는 브라우저에서는 뒤로가기가 이 창만 닫습니다
      try{if(window.CloseWatcher){cw=new CloseWatcher();cw.onclose=function(){cw=null;hide();};}}catch(e){cw=null;}
    }else{
      try{var s=Object.assign({},history.state||{});s.hhcMz=1;history.pushState(s,'');pushed=true;}catch(e){}
    }
    try{sh.focus({preventScroll:true});}catch(e){}
  }
  function hide(){
    if(!isOn())return;
    box.classList.remove('on','big');
    try{if(last&&last.focus)last.focus({preventScroll:true});}catch(e){}
  }
  function close(){
    if(!isOn())return;
    hide();
    if(cw){var c=cw;cw=null;c.onclose=null;c.destroy();}
    if(pushed)try{history.back();}catch(e){pushed=false;}   // pushed 는 아래 popstate 에서 풉니다
  }
  /* 이 창이 쌓은 기록 한 칸이 빠질 때는 요금표 등 다른 창의 뒤로가기 처리가 함께 돌지 않게 막습니다 */
  window.addEventListener('popstate',function(e){
    if(!pushed)return;
    pushed=false;e.stopImmediatePropagation();hide();
  },true);
  window.addEventListener('keydown',function(e){
    if(!isOn())return;
    if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();close();return;}
    if(e.key==='Tab'){   // 창 밖으로 초점이 나가지 않게
      var b=box.querySelectorAll('button'),a=document.activeElement,f=b[0],z=b[b.length-1];
      if(e.shiftKey&&(a===f||a===sh)){e.preventDefault();z.focus();}
      else if(!e.shiftKey&&a===z){e.preventDefault();f.focus();}
    }
  },true);
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-mz]');if(!b)return;
    e.preventDefault();open(b.getAttribute('data-mz'),b.getAttribute('data-nohist')==='1');
  });
  window.HHCMeasure={open:open,close:close};
})();
