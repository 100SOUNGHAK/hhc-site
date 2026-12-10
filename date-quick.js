/* 날짜 빠른 선택 (date-quick.js)
   <input type="date" data-dq="past">  → 오늘·어제·그제 단추 + ◀ ▶ 하루 이동
   <input type="date" data-dq="due:inv-date"> → 기준 날짜(id) +3일·+7일·+14일·월말
   날짜 글자를 누르면 폰 기본 달력이 그대로 열립니다.
   값을 바꾸면 input·change 이벤트를 보내므로 기존 처리(번호·만기일 자동 등)가 그대로 돕니다.
   <html lang="en"> 이면 영어로 보입니다. 화면 언어를 바꾼 뒤 DQ.redraw() 를 부르면 다시 그립니다. */
(function(){
  if(window.DQ)return;
  var WK=['일','월','화','수','목','금','토'],WKE=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
      MOE=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],ALL=[];
  function EN(){return /^en/i.test(document.documentElement.lang||'');}
  function p2(n){return(n<10?'0':'')+n;}
  function ymd(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());}
  function parse(s){var m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null;}
  function add(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x;}
  function today(){var d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate());}
  function diff(d){return Math.round((d-today())/864e5);}

  var css='.dq{position:relative}'+
  '.dq-row{display:flex;align-items:stretch;gap:6px}'+
  '.dq-nav{flex:0 0 38px;border:1.5px solid #E4E9F2;background:#fff;border-radius:10px;font-size:15px;color:#5A6478;cursor:pointer;padding:0}'+
  '.dq-nav:active{background:#F6F8FC}'+
  '.dq-face{flex:1;position:relative;min-width:0;border:1.5px solid #E4E9F2;border-radius:10px;background:#fff;padding:7px 10px;display:flex;align-items:baseline;gap:6px;overflow:hidden}'+
  '.dq-face input{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;opacity:0!important;cursor:pointer;border:0!important;padding:0!important;margin:0!important;min-height:0!important}'+
  '.dq-d{font-size:15px;font-weight:700;color:#14192A;letter-spacing:-.02em;white-space:nowrap;font-variant-numeric:tabular-nums}'+
  '.dq-t{flex:1;display:flex;align-items:baseline;gap:6px;min-width:0}'+
  '.dq-y{font-size:11px;color:#98A1B4;font-weight:600}'+
  '.dq-rel{margin-left:auto;font-size:11px;font-weight:700;color:#2563EB;white-space:nowrap}'+
  '.dq-rel.past{color:#98A1B4}'+
  '.dq-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}'+
  '.dq-c{border:1px solid #E4E9F2;background:#F6F8FC;color:#5A6478;border-radius:999px;padding:5px 11px;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit}'+
  '.dq-c.on{background:#0E2350;border-color:#0E2350;color:#fff}'+
  '.dq-c:active{transform:scale(.96)}'+
  '.dq-ym{margin-left:auto;border:1px solid #E4E9F2;background:#fff;color:#0E2350;border-radius:999px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit}'+
  '.dq-ym.on{border-color:#2563EB;color:#2563EB}'+
  '.dq-pan{display:none;margin-top:8px;border:1px solid #E4E9F2;border-radius:12px;background:#fff;padding:10px;box-shadow:0 1px 2px rgba(14,35,80,.06),0 8px 18px -8px rgba(14,35,80,.16)}'+
  '.dq-pan.open{display:block}'+
  '.dq-yr{display:flex;align-items:center;gap:6px;margin-bottom:8px}'+
  '.dq-yr select{flex:1;width:auto;padding:7px 10px;border:1.5px solid #E4E9F2;border-radius:9px;font-size:14px;font-weight:700;color:#14192A;background:#F6F8FC;text-align:center}'+
  '.dq-yr button{flex:0 0 36px;height:34px;border:1.5px solid #E4E9F2;background:#fff;border-radius:9px;color:#5A6478;cursor:pointer;padding:0}'+
  '.dq-mg{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}'+
  '.dq-m{border:1px solid #E4E9F2;background:#F6F8FC;border-radius:9px;padding:8px 0;font-size:13px;font-weight:600;color:#14192A;cursor:pointer;font-family:inherit}'+
  '.dq-m.on{background:#0E2350;border-color:#0E2350;color:#fff}'+
  '.dq-m.now{border-color:#2563EB}'+
  '.dq-empty{color:#98A1B4;font-weight:600}';

  function relTxt(d){
    var n=diff(d);
    if(EN()){if(n===0)return'Today';if(n===-1)return'Yesterday';if(n===1)return'Tomorrow';
      if(n<-60||n>60)return'';return n<0?(-n)+' days ago':'in '+n+' days';}
    if(n===0)return'오늘';if(n===-1)return'어제';if(n===-2)return'그제';if(n===1)return'내일';
    if(n<-60||n>60)return'';
    return n<0?(-n)+'일 전':n+'일 후';
  }
  function set(inp,v){
    if(inp.value===v)return;
    inp.value=v;
    inp.dispatchEvent(new Event('input',{bubbles:true}));
    inp.dispatchEvent(new Event('change',{bubbles:true}));
  }

  function spanRow(wrap){
    var cell=wrap,par=wrap.parentNode;
    for(var i=0;i<3&&par&&par!==document.body;i++){
      var cs=getComputedStyle(par),k=0;
      [].forEach.call(par.children,function(c){if(c!==cell&&c.tagName!=='INPUT'&&getComputedStyle(c).display!=='none')k++;});
      if(cs.display==='grid'&&par.children.length>1){
        if(k&&cs.gridTemplateColumns.split(' ').length>1){cell.style.gridColumn='1/-1';par.style.gridTemplateColumns='repeat('+Math.min(k,3)+',minmax(0,1fr))';}
        return;}
      if(cs.display==='flex'&&cs.flexDirection.indexOf('row')===0&&k){par.style.flexWrap='wrap';cell.style.flex='1 1 100%';return;}
      if(cell!==wrap&&cell.children.length>1)break;   // 라벨+칸 묶음까지만 올라갑니다
      cell=par;par=par.parentNode;
    }
  }
  function attach(inp){
    if(!inp||inp._dq)return;inp._dq=1;
    var mode=inp.getAttribute('data-dq')||'past',base=null;
    if(mode.indexOf('due:')===0){base=mode.slice(4);mode='due';}
    var wrap=document.createElement('div');wrap.className='dq';
    var row=document.createElement('div');row.className='dq-row';
    var prev=document.createElement('button');prev.type='button';prev.className='dq-nav';prev.textContent='◀';prev.setAttribute('aria-label','하루 전');
    var next=document.createElement('button');next.type='button';next.className='dq-nav';next.textContent='▶';next.setAttribute('aria-label','하루 뒤');
    var face=document.createElement('label');face.className='dq-face';
    var txt=document.createElement('span');txt.className='dq-t';face.appendChild(txt);
    inp.parentNode.insertBefore(wrap,inp);
    // 두세 칸 나란히 놓인 줄 안에 있으면 날짜 칸은 한 줄 전체를 씁니다 (휴대폰에서 좁아지지 않게)
    spanRow(wrap);
    face.appendChild(inp);
    row.appendChild(prev);row.appendChild(face);row.appendChild(next);wrap.appendChild(row);
    var chips=document.createElement('div');chips.className='dq-chips';wrap.appendChild(chips);
    var ym=document.createElement('button');ym.type='button';ym.className='dq-ym';
    var pan=document.createElement('div');pan.className='dq-pan';wrap.appendChild(pan);
    var py=new Date().getFullYear();   // 패널에 보이는 연도
    ym.onclick=function(){var d=parse(inp.value)||today();py=d.getFullYear();pan.classList.toggle('open');drawPan();draw();};
    function drawPan(){
      if(!pan.classList.contains('open'))return;
      var d=parse(inp.value)||today(),ny=new Date().getFullYear(),o='';
      for(var y=ny+1;y>=2000;y--)o+='<option value="'+y+'"'+(y===py?' selected':'')+'>'+y+(EN()?'':'년')+'</option>';
      var h='<div class="dq-yr"><button type="button" data-y="-1" aria-label="이전 해">◀</button><select>'+o+'</select><button type="button" data-y="1" aria-label="다음 해">▶</button></div><div class="dq-mg">';
      var tn=new Date();
      for(var m=0;m<12;m++)h+='<button type="button" class="dq-m'+(py===d.getFullYear()&&m===d.getMonth()?' on':'')+(py===tn.getFullYear()&&m===tn.getMonth()?' now':'')+'" data-m="'+m+'">'+(EN()?MOE[m]:(m+1)+'월')+'</button>';
      pan.innerHTML=h+'</div>';
      pan.querySelector('select').onchange=function(){py=+this.value;drawPan();};
      [].forEach.call(pan.querySelectorAll('[data-y]'),function(b){b.onclick=function(){py=Math.min(ny+1,Math.max(2000,py+(+b.getAttribute('data-y'))));drawPan();};});
      [].forEach.call(pan.querySelectorAll('[data-m]'),function(b){b.onclick=function(){
        var m=+b.getAttribute('data-m'),last=new Date(py,m+1,0).getDate();
        pan.classList.remove('open');set(inp,ymd(new Date(py,m,Math.min(d.getDate(),last))));draw();};});
    }

    function baseDate(){var b=base&&document.getElementById(base);return parse(b&&b.value)||today();}
    function opts(){
      var en=EN();
      if(mode==='due'){var b=baseDate(),e=new Date(b.getFullYear(),b.getMonth()+1,0);
        return[[en?'+3 days':'+3일',add(b,3)],[en?'+7 days':'+7일',add(b,7)],[en?'+14 days':'+14일',add(b,14)],[en?'Month end':'월말',e]];}
      var t=today();
      if(mode==='next')return[[en?'Today':'오늘',t],[en?'Tomorrow':'내일',add(t,1)],[en?'In 2 days':'모레',add(t,2)],[en?'+7 days':'+7일',add(t,7)]];
      return[[en?'Today':'오늘',t],[en?'Yesterday':'어제',add(t,-1)],[en?'2 days ago':'그제',add(t,-2)]];
    }
    function draw(){
      var d=parse(inp.value);
      var en=EN();
      prev.setAttribute('aria-label',en?'Previous day':'하루 전');next.setAttribute('aria-label',en?'Next day':'하루 뒤');
      if(!d){txt.innerHTML='<span class="dq-d dq-empty">'+(en?'Pick a date':'날짜 고르기')+'</span>';}
      else{
        var ty=d.getFullYear()!==new Date().getFullYear();
        txt.innerHTML='<span class="dq-d">'+(en?WKE[d.getDay()]+', '+d.getDate()+' '+MOE[d.getMonth()]:(d.getMonth()+1)+'월 '+d.getDate()+'일 ('+WK[d.getDay()]+')')+'</span>'+
          '<span class="dq-y">'+d.getFullYear()+'</span>'+
          '<span class="dq-rel'+(diff(d)<0?' past':'')+'">'+relTxt(d)+'</span>';
        if(!ty)txt.querySelector('.dq-y').style.display='none';
      }
      chips.innerHTML='';
      opts().forEach(function(o){
        var v=ymd(o[1]),c=document.createElement('button');c.type='button';
        c.className='dq-c'+(v===inp.value?' on':'');c.textContent=o[0];
        c.onclick=function(){set(inp,v);};chips.appendChild(c);
      });
      var dd=d||today();ym.textContent=en?MOE[dd.getMonth()]+' '+dd.getFullYear()+' ▾':dd.getFullYear()+'년 '+(dd.getMonth()+1)+'월 ▾';
      ym.classList.toggle('on',pan.classList.contains('open'));if(mode!=='due')chips.appendChild(ym);
    }
    prev.onclick=function(){set(inp,ymd(add(parse(inp.value)||today(),-1)));};
    next.onclick=function(){set(inp,ymd(add(parse(inp.value)||today(),1)));};
    face.addEventListener('click',function(e){
      if(inp.showPicker){try{inp.showPicker();e.preventDefault();}catch(_){}}
    });
    inp.addEventListener('input',draw);inp.addEventListener('change',draw);
    // 코드에서 value를 직접 넣는 경우(새 인보이스·불러오기)도 표시를 맞춥니다
    var desc=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
    Object.defineProperty(inp,'value',{configurable:true,get:function(){return desc.get.call(this);},
      set:function(v){desc.set.call(this,v);draw();}});
    if(base){var b=document.getElementById(base);if(b){b.addEventListener('input',draw);b.addEventListener('change',draw);}}
    ALL.push(function(){draw();drawPan();});
    draw();
  }
  function scan(root){(root||document).querySelectorAll('input[type=date][data-dq]').forEach(attach);}
  var st=document.createElement('style');st.textContent=css;
  (document.head||document.documentElement).appendChild(st);
  window.DQ={attach:attach,scan:scan,redraw:function(){ALL.forEach(function(f){f();});}};
  var pend=0;
  function start(){
    scan();
    // 나중에 그려지는 창(고객 상세·수정 창 등)의 날짜 칸도 자동으로 바꿉니다
    if(window.MutationObserver)new MutationObserver(function(ms){
      for(var i=0;i<ms.length;i++)if(ms[i].addedNodes.length){
        if(!pend){pend=1;setTimeout(function(){pend=0;scan();},0);}return;}
    }).observe(document.body,{childList:true,subtree:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
