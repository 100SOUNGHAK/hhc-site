/* 🧾 간이견적서 그림(PNG) 만들기 (2026-12-12)
   · 홈페이지 간편 견적 계산기(home.html)에서 계산한 결과(P)를 받아 고객에게 보낼 간이견적서 그림을 그립니다.
   · 쓰는 곳 : 총괄 고객관리(customer-admin.html) 📤 마이페이지 발송 → 🧮 간이견적서
   · P 모양 (home.html estPayload 와 같음)
     {v:1, at, d:'YYYY-MM-DD', e:이벤트명, een:영문 이벤트명, x:이벤트 마지막 날, m:최소 청구금액, base, disc, tot, minOn, fin,
      L:[{ko,en,one,mko,men,q,uko,uen,u,dd,tg}], R:[[품목번호,방식번호,수량,단가,할인액,꼬리표]]}
   · HHCEstImg.file(P,en,name) → Promise<File(png)> · HHCEstImg.url(P,en,name) → 받은 견적서 주소(/home?open=est&e=…) */
(function(){
  var NAVY='#0E2350', NAVY2='#16346E', INK='#14192A', INK2='#5A6478', INK3='#98A1B4', LINE='#E4E9F2', SOFT='#F6F8FC',
      OK='#0E9B63', GOLD='#B98A16', GOLD5='#C9A44C', GOLD3='#E3C98A';
  var FF="HHCPret,'Pretendard Variable',Pretendard,-apple-system,'Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR','Malgun Gothic',sans-serif";
  var WA_TXT='+60 17-247 2774';

  /* 글꼴 (customer-admin 의 안내장 그림과 같은 Pretendard) — 못 받으면 기기 글꼴 */
  var fontP=null;
  function font(){
    if(fontP) return fontP;
    fontP=(async function(){
      try{
        if(!window.FontFace||!document.fonts) return false;
        var src='https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/woff2/Pretendard-';
        var fs=[['Medium',500],['Bold',700],['ExtraBold',800],['Black',900]].map(function(a){ return new FontFace('HHCPret','url('+src+a[0]+'.woff2)',{weight:String(a[1])}); });
        await Promise.race([Promise.all(fs.map(function(f){ return f.load(); })),new Promise(function(_,r){ setTimeout(function(){ r(0); },3500); })]);
        fs.forEach(function(f){ document.fonts.add(f); });
        return true;
      }catch(_){ return false; }
    })();
    return fontP;
  }

  function fmt(n){ return 'RM '+Math.round(+n||0).toLocaleString('en-MY'); }
  function dot(iso){ return String(iso||'').replace(/-/g,'. '); }
  function md(iso){ if(!iso) return ''; var a=String(iso).split('-'); return (+a[1])+'.'+(+a[2]); }
  function nmOf(nm){ return String(nm||'').trim().replace(/\s*(고객님|님)$/,'').trim(); }

  /* 받은 견적서 주소 — home.html enc() 와 같은 모양 (고객 이름을 넣어 다시 만듭니다) */
  function url(P,en,nm){
    if(!P||!P.R) return 'https://happyhomecare.com.my/calc';
    var o={v:1,d:P.d,n:nmOf(nm).slice(0,40),e:(en?(P.een||P.e):P.e)||'',x:P.x||'',m:P.m,L:P.R};
    var b=btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    return 'https://happyhomecare.com.my/home?open=est&e='+b+(en?'&lang=en':'');
  }

  function rr(x,X,Y,W,H,r){
    x.beginPath();
    if(x.roundRect){ x.roundRect(X,Y,W,H,r); return; }
    x.moveTo(X+r,Y); x.arcTo(X+W,Y,X+W,Y+H,r); x.arcTo(X+W,Y+H,X,Y+H,r); x.arcTo(X,Y+H,X,Y,r); x.arcTo(X,Y,X+W,Y,r); x.closePath();
  }
  function F(w,s){ return w+' '+s+'px '+FF; }
  /* 줄바꿈 — 영어는 띄어쓰기에서, 한글은 글자 단위로 (가능하면 띄어쓰기에서) */
  function wrap(x,t,maxW){
    var out=[], line='', lastSp=-1;
    Array.from(String(t||'')).forEach(function(ch){
      var test=line+ch;
      if(x.measureText(test).width>maxW && line){
        if(ch!==' ' && lastSp>0){ out.push(line.slice(0,lastSp)); line=line.slice(lastSp+1)+ch; }
        else { out.push(line.replace(/\s+$/,'')); line=ch===' '?'':ch; }
        lastSp=line.lastIndexOf(' ');
      }else{ line=test; if(ch===' ') lastSp=line.length-1; }
    });
    if(line) out.push(line);
    return out;
  }
  function pill(x,X,Y,t,bg,fg,s){
    x.font=F(800,s||11); var w=x.measureText(t).width+20, h=(s||11)+11;
    x.fillStyle=bg; rr(x,X,Y,w,h,h/2); x.fill();
    x.fillStyle=fg; x.textBaseline='middle'; x.fillText(t,X+10,Y+h/2+.5); x.textBaseline='alphabetic';
    return w;
  }
  function card(x,X,Y,W,H,r,soft){
    x.save();
    if(!soft){ x.shadowColor='rgba(14,35,80,.10)'; x.shadowBlur=18; x.shadowOffsetY=6; }
    x.fillStyle=soft?SOFT:'#fff'; rr(x,X,Y,W,H,r); x.fill();
    x.restore();
    if(soft){ x.strokeStyle=LINE; x.lineWidth=1; rr(x,X+.5,Y+.5,W-1,H-1,r); x.stroke(); }
  }
  function mark(x,X,Y,s,c){
    x.save(); x.translate(X,Y); x.scale(s/100,s/100); x.fillStyle=c;
    rr(x,15,14,19,74,3.5); x.fill(); rr(x,66,14,19,74,3.5); x.fill();
    x.beginPath(); x.moveTo(50,28); x.lineTo(85,51); x.lineTo(85,67); x.lineTo(50,43); x.lineTo(15,67); x.lineTo(15,51); x.closePath(); x.fill();
    x.restore();
  }

  /* 그리기 — 가로 540 (2배 = 1080px) · 세로는 내용만큼 */
  function draw(x,P,en,nm){
    var L=function(k,e){ return en?e:k; };
    var EV=(en?(P.een||P.e):P.e)||'';
    var W=540, PAD=18, CW=W-PAD*2, y=PAD;
    x.fillStyle='#EEF2F8'; x.fillRect(0,0,W,4000);

    /* ── 머리 + 금액 (남색 판) ── */
    var hx=PAD, hy=y, hh;
    var name=nmOf(nm), saved=Math.max(0,P.base-P.fin);
    var pills=[];
    if(saved>0.5) pills.push([L(fmt(saved)+' 절약',fmt(saved)+' saved'),'rgba(14,155,99,.26)','#8FE3BE']);
    if(P.disc>0&&EV) pills.push([EV+(P.x?L(' · '+md(P.x)+'까지',' · until '+md(P.x)):''),'rgba(201,164,76,.22)',GOLD3]);
    if(P.minOn) pills.push([L('최소 청구금액 적용','Minimum charge applied'),'rgba(255,255,255,.13)','#fff']);
    hh=226+(name?0:-6)+(pills.length?34:0);
    x.save(); x.shadowColor='rgba(11,24,51,.30)'; x.shadowBlur=30; x.shadowOffsetY=12;
    var g=x.createLinearGradient(hx,hy,hx+CW,hy+hh); g.addColorStop(0,NAVY); g.addColorStop(1,NAVY2);
    x.fillStyle=g; rr(x,hx,hy,CW,hh,18); x.fill(); x.restore();
    var gl=x.createRadialGradient(hx+60,hy+10,0,hx+60,hy+10,260); gl.addColorStop(0,'rgba(255,255,255,.10)'); gl.addColorStop(1,'rgba(255,255,255,0)');
    x.save(); rr(x,hx,hy,CW,hh,18); x.clip(); x.fillStyle=gl; x.fillRect(hx,hy,CW,hh); x.restore();
    x.strokeStyle='rgba(227,201,138,.35)'; x.lineWidth=1; rr(x,hx+.5,hy+.5,CW-1,hh-1,18); x.stroke();

    var ix=hx+22, iy=hy+22;
    mark(x,ix-3,iy-2,30,GOLD5);
    x.fillStyle='#fff'; x.font=F(800,15); x.textBaseline='alphabetic'; x.fillText('Happy HomeCare',ix+32,iy+12);
    x.fillStyle=GOLD3; x.font=F(700,8.5); try{x.letterSpacing='1.2px';}catch(_){}
    x.fillText('BY HAPPY WORKS SERVICES',ix+32,iy+25);
    x.textAlign='right'; x.fillStyle=GOLD5; x.font=F(900,9.5); try{x.letterSpacing='2px';}catch(_){}
    x.fillText('QUICK ESTIMATE',hx+CW-22,iy+12);
    try{x.letterSpacing='0px';}catch(_){}
    x.fillStyle='rgba(255,255,255,.62)'; x.font=F(700,10.5);
    x.fillText('No. EST-'+String(P.d).replace(/-/g,''),hx+CW-22,iy+26);
    x.textAlign='left';

    iy+=68;
    x.fillStyle='#fff'; x.font=F(900,26); try{x.letterSpacing='-0.6px';}catch(_){}
    x.fillText(L('간이 견적서','Quick Estimate'),ix,iy);
    try{x.letterSpacing='0px';}catch(_){}
    x.fillStyle='rgba(255,255,255,.66)'; x.font=F(700,11);
    x.fillText(L('견적일 ','Date ')+dot(P.d),ix,iy+20);
    if(name){
      x.textAlign='right'; x.font=F(800,12.5); x.fillStyle='#fff';
      var tail=L(' 님',''), nmMax=200, n2=name;
      while(x.measureText(n2+tail).width>nmMax&&n2.length>1) n2=n2.slice(0,-2)+'…';
      x.fillText(n2+tail,hx+CW-22,iy);
      x.font=F(700,10); x.fillStyle='rgba(255,255,255,.55)'; x.fillText(L('고객','Customer'),hx+CW-22,iy-17);
      x.textAlign='left';
    }
    iy+=36;
    x.fillStyle='rgba(255,255,255,.14)'; x.fillRect(ix,iy,CW-44,1);
    iy+=26;
    x.fillStyle='rgba(255,255,255,.7)'; x.font=F(800,11.5); x.fillText(L('예상 청구금액','Estimated amount'),ix,iy);
    iy+=44;
    x.fillStyle='#fff'; x.font=F(900,42); try{x.letterSpacing='-1.2px';}catch(_){}
    var amt=fmt(P.fin); x.fillText(amt,ix,iy);
    var aw=x.measureText(amt).width; try{x.letterSpacing='0px';}catch(_){}
    if(P.disc>0&&!P.minOn){
      x.font=F(700,14); x.fillStyle='rgba(255,255,255,.45)'; var bs=fmt(P.base), bw=x.measureText(bs).width;
      x.fillText(bs,ix+aw+12,iy-3); x.fillRect(ix+aw+12,iy-8,bw,1.5);
    }
    if(pills.length){
      iy+=16; var px=ix;
      pills.forEach(function(p){ var w=pill(x,px,iy,p[0],p[1],p[2],10.5); px+=w+6; });
    }
    y=hy+hh+14;

    /* ── 선택 품목 ── */
    x.font=F(800,13.5);
    var rows=P.L.map(function(l){
      var nmT=en?(l.en||l.ko):l.ko, mth=l.one?L('정찰가','Fixed price'):(en?(l.men||l.mko):l.mko);
      var sub=mth+' · '+l.q+(en?' '+(l.uen||l.uko):l.uko)+' × '+fmt(l.u);
      x.font=F(800,13.5); var nl=wrap(x,nmT,CW-36-110);
      x.font=F(500,11); var sl=wrap(x,sub,CW-36-110);
      var h=nl.length*18+sl.length*15+(l.dd>0&&l.tg?20:0)+20;
      return {l:l,nl:nl,sl:sl,h:h};
    });
    var ih=48+rows.reduce(function(s,r){ return s+r.h; },0)+6;
    card(x,PAD,y,CW,ih,14);
    var cx=PAD+18, cy=y+30;
    x.fillStyle=INK; x.font=F(900,13.5); x.fillText(L('선택 품목','Selected items'),cx,cy);
    x.textAlign='right'; x.fillStyle=INK3; x.font=F(700,11);
    x.fillText(L(P.L.length+'개 품목',P.L.length+(P.L.length===1?' item':' items')),PAD+CW-18,cy); x.textAlign='left';
    cy+=12;
    rows.forEach(function(r,i){
      if(i>0){ x.fillStyle=LINE; x.fillRect(cx,cy,CW-36,1); }
      var ty=cy+22;
      x.fillStyle=INK; x.font=F(800,13.5);
      r.nl.forEach(function(t,k){ x.fillText(t,cx,ty+k*18); });
      var sy=ty+(r.nl.length-1)*18+17;
      x.fillStyle=INK2; x.font=F(500,11);
      r.sl.forEach(function(t,k){ x.fillText(t,cx,sy+k*15); });
      if(r.l.dd>0&&r.l.tg){
        pill(x,cx,sy+(r.sl.length-1)*15+6,L('이벤트 ','Promo ')+r.l.tg,'rgba(185,138,22,.12)',GOLD,9.5);
      }
      var sum=r.l.u*r.l.q, net=sum-r.l.dd;
      x.textAlign='right';
      x.fillStyle=INK; x.font=F(900,14.5); x.fillText(fmt(net),PAD+CW-18,ty);
      if(r.l.dd>0){
        x.fillStyle=INK3; x.font=F(700,10.5); var st=fmt(sum), sw=x.measureText(st).width;
        x.fillText(st,PAD+CW-18,ty+16); x.fillRect(PAD+CW-18-sw,ty+12,sw,1);
      }
      x.textAlign='left';
      cy+=r.h;
    });
    y+=ih+12;

    /* ── 금액 정리 ── */
    var tl=[[L('정상가 합계','Regular total'),fmt(P.base),INK2,INK]];
    if(P.disc>0){
      tl.push([L('할인','Discount')+(EV?' ('+EV+')':''),'− '+fmt(P.disc),INK2,OK]);
      tl.push([L('할인 후 합계','Total after discount'),fmt(P.tot),INK2,INK]);
    }
    if(P.minOn) tl.push([L('최소 청구금액 기준 조정','Minimum charge adjustment'),'+ '+fmt(P.fin-P.tot),INK2,GOLD]);
    /* 할인 · 최소 청구 조정이 없으면 정상가 합계 = 예상 청구금액 (위 금액과 같은 뜻) → 이 칸은 뺍니다 */
    if(tl.length>1){
    var th=22+tl.length*24+58;
    card(x,PAD,y,CW,th,14);
    cy=y+30;
    tl.forEach(function(t){
      x.font=F(700,12); x.fillStyle=t[2];
      var lb=t[0]; while(x.measureText(lb).width>CW-36-120&&lb.length>4) lb=lb.slice(0,-2)+'…';
      x.fillText(lb,cx,cy);
      x.textAlign='right'; x.font=F(800,12.5); x.fillStyle=t[3]; x.fillText(t[1],PAD+CW-18,cy); x.textAlign='left';
      cy+=24;
    });
    x.fillStyle=LINE; x.fillRect(cx,cy-8,CW-36,1);
    cy+=24;
    x.fillStyle=NAVY; x.font=F(900,14.5); x.fillText(L('예상 청구금액','Estimated amount'),cx,cy);
    x.textAlign='right'; x.font=F(900,21); x.fillText(fmt(P.fin),PAD+CW-18,cy+2); x.textAlign='left';
    y+=th+12;
    }

    /* ── 꼭 확인해 주세요 ── */
    var N=en?[
      'This is an estimate for the selected items. The final price is confirmed after an on-site check.',
      'Extra charges (heavy dirt, installation conditions, multi-split outdoor units, larger sofas, etc.) may change the price.',
      'Minimum charge '+fmt(P.m)+' — if the total after discounts is below '+fmt(P.m)+', '+fmt(P.m)+' is charged. (Waived for package members)',
      'Paid parking RM 10 (per 2 hours) · parts, materials and repairs are charged separately.'
    ]:[
      '선택하신 품목 기준의 예상 금액이며, 현장 확인 후 최종 금액이 확정됩니다.',
      '오염 정도 · 설치 환경 · 멀티 실외기 · 쇼파 크기 등 추가비용이 있으면 금액이 달라질 수 있습니다.',
      '최소 청구금액 '+fmt(P.m)+' — 할인 후 합계가 '+fmt(P.m)+' 미만이면 '+fmt(P.m)+'이 청구됩니다. (패키지 회원 면제)',
      '유료 주차 시 RM 10(2시간 기준) 별도 · 부품비 · 자재비 · 수리비 별도입니다.'
    ];
    if(P.disc>0) N.push(en?'Promotion prices apply to services completed'+(P.x?' by '+md(P.x):' within the promotion period')+'.'
                         :'이벤트 할인은 '+(P.x?md(P.x)+'까지 ':'기간 내 ')+'완료된 서비스에 적용됩니다.');
    x.font=F(500,10.5);
    var NL=N.map(function(t){ return wrap(x,t,CW-36-16); });
    var nh=42+NL.reduce(function(s,a){ return s+a.length*15+5; },0)+8;
    card(x,PAD,y,CW,nh,14,true);
    cy=y+26;
    x.fillStyle=INK; x.font=F(900,11.5); x.fillText(L('꼭 확인해 주세요','Please note'),cx,cy);
    cy+=20;
    NL.forEach(function(a,i){
      x.fillStyle=INK3; x.font=F(800,10.5); x.fillText((i+1)+'.',cx,cy);
      x.fillStyle=INK2; x.font=F(500,10.5);
      a.forEach(function(t,k){ x.fillText(t,cx+16,cy+k*15); });
      cy+=a.length*15+5;
    });
    y+=nh+16;

    /* ── 연락처 ── */
    x.textAlign='center';
    x.fillStyle=NAVY; x.font=F(800,11.5);
    x.fillText('WhatsApp '+WA_TXT+'  ·  happyhomecare.com.my',W/2,y+8);
    x.fillStyle=INK3; x.font=F(700,9);
    x.fillText('HAPPY WORKS SERVICES SDN. BHD. (1278908-M)',W/2,y+24);
    x.textAlign='left';
    return y+24+PAD;
  }

  var cache={};
  function file(P,en,nm){
    if(!P||!P.L||!P.L.length) return Promise.reject(new Error('견적 내용이 없습니다'));
    var key=(en?'en':'ko')+'|'+(P.at||'')+'|'+P.d+'|'+nmOf(nm)+'|'+JSON.stringify(P.R||P.L);
    if(cache[key]) return cache[key];
    cache[key]=(async function(){
      await font();
      var S=2, tmp=document.createElement('canvas'); tmp.width=540*S; tmp.height=4000*S;
      var x=tmp.getContext('2d'); x.scale(S,S);
      var H=Math.ceil(draw(x,P,!!en,nm));
      var cv=document.createElement('canvas'); cv.width=540*S; cv.height=H*S;
      cv.getContext('2d').drawImage(tmp,0,0);
      var b=await new Promise(function(r){ cv.toBlob(r,'image/png'); });
      if(!b) throw new Error('그림을 만들지 못했습니다');
      return new File([b],'happyhomecare-estimate-'+String(P.d).replace(/-/g,'')+(en?'-en':'')+'.png',{type:'image/png'});
    })();
    cache[key].catch(function(){ delete cache[key]; });
    return cache[key];
  }
  window.HHCEstImg={file:file,url:url,fmt:fmt};
})();
