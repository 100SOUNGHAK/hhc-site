/* ══ hhc-pschoice.js — 설치 전 점검 「고객 선택」 확인 · 변경 · 삭제 · 고객에게 답장 (관리자 전용 · 2027-01-02)
   쓰는 곳: customer-admin.html(고객 상세 보고서 줄) · inspect-admin.html(보고서 맨 위 상자). 자료는 inspections.presite_choice (AI-GUIDE 5장)
   · by 값: 없음 = 고객이 직접 보냄 · 'admin' = 관리자 기기에서 보고서 화면으로 보냄(고객에게 안 보임) · 'edit' = 관리자가 여기서 바꿈(고객 화면에도 현재 선택으로 보임)
   · 저장은 각 화면이 함(run). 여기서는 창과 규칙(plan)만. 화면에서 본 선택(at)과 지금 저장된 선택이 다르면 덮거나 지우지 않고 알림
   · 선택지 이름은 presite.html T.ko.o · functions/api/presite.js 와 같은 말 · prev 규칙도 functions/api/presite.js 와 같음
   · 답장(reply): 「확인」이 저장되면 바로, 또는 「고객에게 답장」을 누르면 발송 창(hhc-sendmsg.js sendSheet · 문구 psr)이 열림. 자동으로 보내지 않음
     보낸 뒤 inspections.presite_reply{at, via(wa·kk·pn·cp), lang, for(그 선택의 at)} 를 적음 — for 가 지금 선택의 at 과 다르면 아직 안 보낸 것으로 봄. 보내기 · 복사를 누르면 보낸 것으로 치는 것은 다른 발송 창과 같음
   · 창이 열려 있을 때 휴대폰 뒤로가기는 창만 닫음(hold · free) — 창을 열 때 방문 기록을 한 칸 쌓고, 닫을 때 되돌림
   · 고치면 두 화면의 ?v= 숫자도 바꿀 것 ══ */
(function(){
  'use strict';
  var NM={single:'싱글 실외기 제품',multi:'멀티 실외기 제품',units:'에어컨만 교체 설치',full:'냉매배관 포함 전체 신규 설치'},
    EN={single:'Single-split units',multi:'Multi-split units',units:'Replace units only',full:'Full new installation with piping',sys:'Air-conditioning system',scope:'Scope of work'},   /* presite.html T.en.o · oK 와 같은 말 */
    KD=[['sys','에어컨 시스템',['single','multi']],['scope','작업 범위',['units','full']]],F=['presite_choice','presite_choice_new','presite_reply'];
  function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function at(t){var d=new Date(Date.parse(t)+288e5);return isNaN(d)?'':d.toISOString().slice(0,16).replace(/-/g,'.').replace('T',' ');}   /* 말레이시아 시각 */
  function who(c){return c.by==='edit'?'관리자가 변경한 선택':c.by==='admin'?'관리자 기기에서 보낸 선택':'고객 선택';}
  function num(d){return d&&d.presite&&Array.isArray(d.presite.units)?d.presite.units.length:0;}
  function kinds(n){return n>1?KD:KD.slice(1);}
  function label(v,n){return kinds(n).map(function(k){return NM[v[k[0]]];}).join(' · ');}
  function cut(c){var o={};Object.keys(c).forEach(function(k){if(k!=='prev')o[k]=c[k];});return o;}
  function same(a,b){return (a.sys||'')===(b.sys||'')&&a.scope===b.scope;}

  /* 지금 저장된 문서 d 를 보고 쓸 칸을 정함 → {up} 쓸 것 · {stop:'안내'} 그사이 바뀌어 쓰지 않음. DEL = 그 화면의 deleteField() */
  function plan(d,seen,act,v,DEL){
    var c=d&&d.presite_choice,n=num(d),x,p;
    if(!d)return {stop:'보고서가 지워져 있습니다.'};
    if(!c||!c.scope)return {stop:'그사이 선택이 지워졌습니다.'};
    if(c.at!==seen)return {stop:(c.by==='edit'?'그사이 다른 관리자가 선택을 바꿨습니다.':c.by==='admin'?'그사이 관리자 기기에서 새 선택을 보냈습니다.':'그사이 고객이 새 선택을 보냈습니다.')+' 지금 선택: '+(c.label||'')+' ('+at(c.at)+')'};
    if(act==='ok')return {up:{presite_choice_new:false}};
    if(act==='reply')return {up:{presite_reply:{at:new Date().toISOString(),via:String(v.via||''),lang:v.lang==='en'?'en':'ko',for:c.at}}};
    if(act==='del')return {up:{presite_choice:DEL,presite_choice_new:DEL,presite_reply:DEL}};
    if((n>1)!==!!v.sys)return {stop:'그사이 보고서의 에어컨 대수가 바뀌었습니다.'};
    x={scope:v.scope,label:label(v,n),lang:c.lang==='en'?'en':'ko',at:new Date().toISOString(),by:'edit'};if(n>1)x.sys=v.sys;
    p=c.by==='admin'&&c.prev?c.prev:c;if(!same(p,x))x.prev=cut(p);
    return {up:{presite_choice:x,presite_choice_new:false}};
  }

  /* ── 휴대폰 뒤로가기 = 열린 창만 닫기 ── 창 하나가 방문 기록 한 칸을 씀. 창이 바로 이어 열리면(저장 → 안내) 같은 칸을 이어 씀 */
  var cur=null,has=false,going=false,done=[];
  function push(){try{history.pushState({hpsc:1},'');has=true;}catch(e){}}
  function settle(){going=false;has=false;if(cur)push();done.splice(0).forEach(function(f){f();});}
  function hold(c){cur=c;if(!has&&!going)push();}
  function free(c){if(cur!==c)return;cur=null;setTimeout(function(){if(cur||!has||going)return;
    if(!(history.state&&history.state.hpsc)){settle();return;}going=true;history.back();setTimeout(function(){if(going)settle();},800);},0);}
  function rested(){return new Promise(function(f){setTimeout(function(){if(has||going)done.push(f);else f();},1);});}   /* 기록 칸까지 정리된 뒤 */
  window.addEventListener('popstate',function(e){
    if(going){e.stopImmediatePropagation();settle();return;}if(!has)return;
    e.stopImmediatePropagation();has=false;var c=cur;if(!c)return;if(c.busy()){push();return;}cur=null;c.close();},true);

  /* ── 창 ── */
  function css(){if(document.getElementById('hpsc-css'))return;var s=document.createElement('style');s.id='hpsc-css';
    s.textContent='.hpsc{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(11,24,51,.55);font-family:inherit}'+
    '.hpsc *{box-sizing:border-box}.hpsc-w{width:100%;max-width:420px;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;background:#fff;color:#14192A;border-radius:16px;box-shadow:0 2px 6px rgba(11,24,51,.16),0 38px 68px -18px rgba(11,24,51,.48);outline:0;text-align:left;word-break:keep-all}'+
    '.hpsc h3{margin:0;padding:20px 20px 0;font-size:18px;line-height:26px;font-weight:800;letter-spacing:-.02em;color:#14192A}.hpsc-b{padding:8px 20px 4px;overflow:auto;font-size:15px;line-height:22px}'+
    '.hpsc-b p{margin:0 0 10px;color:#5A6478;font-size:14px;line-height:21px}.hpsc-b p b{color:#14192A}.hpsc-now{margin:4px 0 12px;padding:12px 14px;border-radius:12px;background:#F6F8FC}.hpsc-now small{display:block;color:#5A6478;font-size:13px;line-height:19px}.hpsc-now b{font-weight:700}'+
    '.hpsc fieldset{border:0;margin:0 0 14px;padding:0;min-width:0}.hpsc legend{padding:0;margin:4px 0 8px;font-size:14px;font-weight:700}'+
    '.hpsc label{position:relative;display:flex;align-items:center;gap:10px;min-height:50px;margin-bottom:8px;padding:10px 14px;border-radius:12px;box-shadow:inset 0 0 0 1px #D5DCEA;cursor:pointer;font-size:15px;line-height:21px;font-weight:600}.hpsc label.on{background:#F6F8FC;box-shadow:inset 0 0 0 2px #0E2350}'+
    '.hpsc label span{flex:1;min-width:0}.hpsc label em{flex:none;font-style:normal;font-size:12px;line-height:18px;font-weight:700;padding:1px 8px;border-radius:999px;background:#0E2350;color:#fff}.hpsc input{flex:none;width:20px;height:20px;margin:0;accent-color:#0E2350}.hpsc label:focus-within{outline:2px solid #2563EB;outline-offset:2px}'+
    '.hpsc-e{color:#DC2626;font-size:14px;line-height:20px;font-weight:600;padding:0 20px}.hpsc-e:not(:empty){padding-top:6px}.hpsc-f{display:flex;gap:8px;padding:12px 20px 20px}'+
    '.hpsc-f button{flex:1;min-height:48px;padding:0 12px;border:0;border-radius:13px;background:#EAF0FA;color:#0E2350;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}.hpsc-f .go{background:#0E2350;color:#fff}.hpsc-f .rd{background:#DC2626;color:#fff}.hpsc-f button:disabled{background:#E4E9F2;color:#5A6478;cursor:default}';
    document.head.appendChild(s);}
  function open(title,body,btns,on){   /* on(값,창) — 창.close() 로 닫음. 뒤로가기 · Esc · 바깥 누름 = 취소(저장 중에는 닫지 않음) */
    css();var w=document.createElement('div'),old=document.activeElement,B={busy:false},H={busy:function(){return B.busy;},close:function(){B.close();}};w.className='hpsc';
    w.innerHTML='<div class="hpsc-w" role="dialog" aria-modal="true" aria-labelledby="hpsc-t" tabindex="-1"><h3 id="hpsc-t">'+esc(title)+'</h3><div class="hpsc-b">'+body+'</div><div class="hpsc-e" role="alert"></div><div class="hpsc-f">'+btns.map(function(b){return '<button type="button" data-v="'+b[0]+'" class="'+(b[2]||'')+'">'+esc(b[1])+'</button>';}).join('')+'</div></div>';
    B.el=w;B.err=function(t){w.querySelector('.hpsc-e').textContent=t||'';};
    B.close=function(){w.remove();window.removeEventListener('keydown',key,true);free(H);try{if(old&&old.isConnected)old.focus({preventScroll:true});}catch(e){}};
    function key(e){if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();   /* 뒤의 고객 상세까지 닫히지 않게 */
      if(!B.busy)B.close();}
      else if(e.key==='Tab'){var L=[].slice.call(w.querySelectorAll('input,button:not(:disabled)')),a=document.activeElement,i=L.indexOf(a);if(L.length&&(i<0||(e.shiftKey?i===0:i===L.length-1))){e.preventDefault();L[e.shiftKey?L.length-1:0].focus();}}}
    w.addEventListener('click',function(e){e.stopPropagation();if(e.target===w){if(!B.busy)B.close();return;}var b=e.target.closest('button[data-v]');if(!b||B.busy)return;if(b.dataset.v==='no')B.close();else on(b.dataset.v,B,b);});
    window.addEventListener('keydown',key,true);hold(H);document.body.appendChild(w);w.firstChild.focus({preventScroll:true});return B;
  }
  function tell(title,msg){open(title,'<p>'+esc(msg)+'</p>',[['no','닫기','go']],function(){});}
  function why(e){return navigator.onLine===false?'인터넷 연결이 없습니다.':String((e&&e.message)||e||'알 수 없는 오류').slice(0,120);}
  /* 저장 단추 공통 — run(act,값) 은 {stop} 이나 {up} 을 돌려주고, 저장하지 못하면 throw */
  function go(B,b,run,act,v,word){
    var tx=b.textContent,off=function(v){B.busy=v;[].forEach.call(B.el.querySelectorAll('input,button'),function(x){x.disabled=v;});};off(true);b.textContent='저장 중';B.err('');
    Promise.resolve().then(function(){return run(act,v);}).then(function(r){B.close();if(r&&r.stop)tell(word+'하지 않았습니다',r.stop);},
      function(e){off(false);b.textContent=tx;B.err(word+'하지 못했습니다. 선택은 그대로 있습니다. ('+why(e)+')');});
  }
  function now(c){return '<div class="hpsc-now"><small>'+who(c)+' · '+at(c.at)+'</small><b>'+esc(c.label)+'</b></div>';}

  /* 답장 문구의 선택 줄 · 답장 기록 */
  function rows(d,en){var c=d.presite_choice||{};return KD.filter(function(k){return c[k[0]];}).map(function(k){return '· '+(en?EN[k[0]]:k[1])+': '+((en?EN:NM)[c[k[0]]]||c[k[0]]);});}
  function replied(d){var c=d&&d.presite_choice,r=d&&d.presite_reply;return c&&r&&r.at&&r.for===c.at?r:null;}
  function sent(r){return '답장 보냄 '+at(r.at).slice(5).replace('.','/')+({wa:' · WhatsApp',kk:' · 카카오톡',pn:' · 앱 알림',cp:' · 문구 복사'}[r.via]||'');}

  window.HHCPs={NM:NM,F:F,at:at,who:who,plan:plan,rows:rows,replied:replied,sent:sent,
    /* d = 보고서(presite · presite_choice), rec = 권장안 {sys,scope} */
    edit:function(d,rec,run){
      var c=d.presite_choice,K=kinds(num(d)),v={};K.forEach(function(k){if(k[2].indexOf(c[k[0]])>=0)v[k[0]]=c[k[0]];});
      var B=open('고객 선택 변경',K.map(function(k){return '<fieldset><legend>'+k[1]+'</legend>'+k[2].map(function(o){return '<label><input type="radio" name="hpsc-'+k[0]+'" data-k="'+k[0]+'" value="'+o+'"'+(v[k[0]]===o?' checked':'')+'><span>'+NM[o]+'</span>'+(rec&&rec[k[0]]===o?'<em>권장</em>':'')+'</label>';}).join('')+'</fieldset>';}).join('')+
        '<p>저장하면 고객 화면에도 이 선택이 보입니다. 고객에게 알림은 가지 않습니다.</p>',[['no','취소'],['go','변경 저장','go']],function(x,B,b){go(B,b,run,'edit',v,'변경');});
      function paint(){[].forEach.call(B.el.querySelectorAll('label'),function(l){l.classList.toggle('on',l.firstChild.checked);});
        B.el.querySelector('.go').disabled=!K.every(function(k){return v[k[0]];})||K.every(function(k){return v[k[0]]===c[k[0]];});}
      B.el.addEventListener('change',function(e){if(e.target.dataset.k){v[e.target.dataset.k]=e.target.value;B.err('');paint();}});paint();
    },
    del:function(d,run){
      open('고객 선택을 지울까요?',now(d.presite_choice)+'<p>고객 화면은 아직 고르지 않은 처음 상태로 돌아가고, 고객이 다시 골라 보낼 수 있습니다. 보고서는 그대로 남습니다.</p><p><b>지운 선택은 되돌릴 수 없습니다.</b></p>',
        [['no','취소'],['go','선택 삭제','rd']],function(x,B,b){go(B,b,run,'del',null,'삭제');});
    },
    ok:function(btn,run){
      var tx=btn.textContent;btn.disabled=true;btn.textContent='확인 중';
      return Promise.resolve().then(function(){return run('ok');}).then(function(r){if(r&&r.stop)tell('확인 처리하지 않았습니다',r.stop);return !!(r&&r.up);},
        function(e){tell('확인 처리하지 못했습니다',why(e));return false;}).then(function(y){if(btn.isConnected){btn.disabled=false;btn.textContent=tx;}return y;});   /* true = 확인됨 */
    },
    /* 고객에게 답장 — 공용 발송 창. o: id, d(보고서), name, phone, cust()→Promise<{id,name,ch}|null>, short(주소)→Promise, db(Firestore 함수 묶음), toast, run(저장), ok(방금 확인함), before()→Promise(고친 문구 읽기) */
    reply:function(o){
      var M=window.HHCMsg,d=o.d,c=d.presite_choice,q=null,cu=function(){return q||(q=Promise.resolve().then(o.cust).catch(function(){return null;}));};if(!M||!c||document.getElementById('cls-ov'))return;
      var H={busy:function(){return false;},close:shut};
      function shut(){var b=document.querySelector('#cls-ov #cls-x');if(b)b.click();}
      function key(e){if(e.key==='Escape'&&document.getElementById('cls-ov')){e.stopImmediatePropagation();e.preventDefault();shut();}}
      var D=o.db,lang=c.lang==='en'?'en':'ko';
      M.sendSheet({
        title:'고객에게 확인 답장',curLb:'설치 방식 확인 답장',sub:(o.name||'고객')+(o.ok?' · 확인 처리했습니다':''),en:lang==='en',phone:o.phone,
        kkName:function(){return cu().then(function(m){return m&&m.name||o.name||'';});},
        build:function(en){lang=en?'en':'ko';return Promise.all([cu(),o.before?o.before():0]).then(function(a){
          var long=M.BASE+'/presite.html?id='+encodeURIComponent(o.id)+'&lang='+(en?'en':'ko');
          return Promise.race([Promise.resolve(o.short(long)),new Promise(function(f){setTimeout(f,5000);})]).catch(function(){}).then(function(link){link=link||long;return {long:long,link:link,msg:M.psr({name:a[0]&&a[0].name||o.name,en:en,by:c.by||'',items:rows(d,en),link:link})};});});},
        kk:function(en){var K=M.psrKk(en);return {title:K.t,desc:K.d,img:'og-report'+(en?'-en':'')+'.jpg',btn:K.btn};},
        hint:M.waNum(o.phone)?'':'등록된 전화번호가 없습니다. WhatsApp 은 받는 사람을 직접 골라야 합니다. 문구를 복사해서 보낼 수도 있습니다.',
        closeNote:o.ok?'보내지 않고 닫아도 확인 처리는 그대로입니다.':'',toast:o.toast,
        /* 앱 알림 · 연락 경로 표시 — request-admin clsPush · clsCh 와 같은 칸 */
        push:{count:function(){return cu().then(function(m){if(!m||!m.id)return 0;
            return Promise.all([D.getDocs(D.query(D.collection(D.db,'cust_push'),D.where('c','==',m.id))),D.getDocs(D.collection(D.db,'push_subs')).catch(function(){return null;})]).then(function(a){
              var adm={},n=0;if(a[1])a[1].forEach(function(x){var e=(x.data()||{}).endpoint;if(e)adm[e]=1;});a[0].forEach(function(x){x=x.data()||{};if(x.explicit===true||!adm[x.endpoint])n++;});return n;});});},
          send:function(title,body,url){return cu().then(function(m){if(!m||!m.id)return {ok:false};
            return D.addDoc(D.collection(D.db,'cust_push_out'),{c:m.id,name:m.name||o.name||'',title:title,body:body,url:url,tpl:'psr',lang:lang,created_at:new Date().toISOString()}).then(function(r){
              return fetch('/api/cpush',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'send',id:r.id})}).then(function(x){return x.json();});});});}},
        ch:{get:function(){return cu().then(function(m){return {ok:!!(m&&m.id),v:String(m&&m.ch||'').toUpperCase()};});},
          set:function(v){return cu().then(function(m){if(!m||!m.id)throw new Error('고객 없음');return D.updateDoc(D.doc(D.db,'customers',m.id),{ca_ch:v,updated_at:new Date().toISOString()}).then(function(){m.ch=v;});});}},
        /* WhatsApp 새 창이 안 열리는 기기는 이 약속이 끝난 뒤 이 화면에서 넘어가므로, 기록 저장과 뒤로가기 칸 정리를 모두 기다림 */
        onSent:function(via){return Promise.all([rested(),Promise.resolve().then(function(){return o.run('reply',{via:via,lang:lang});}).then(function(r){if(r&&r.stop)tell('답장 기록은 남기지 않았습니다',r.stop+' 방금 보낸 답장은 앞 선택 내용입니다.');},
          function(e){tell('답장 기록을 저장하지 못했습니다','보내기는 그대로 진행됩니다. 기록만 남지 않아 「고객에게 답장」이 다시 보일 수 있습니다. ('+why(e)+')');})]);},
        onClose:function(){window.removeEventListener('keydown',key,true);free(H);}
      });
      hold(H);window.addEventListener('keydown',key,true);
    }};
})();
