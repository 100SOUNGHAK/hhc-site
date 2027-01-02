/* ══ hhc-pschoice.js — 설치 전 점검 「고객 선택」 확인 · 변경 · 삭제 (관리자 전용 · 2027-01-02 대표님 지시 「선택 삭제 또는 변경할 수 있게 해줘」)
   쓰는 곳: customer-admin.html(고객 상세 보고서 줄) · inspect-admin.html(보고서 맨 위 상자). 자료는 inspections.presite_choice (AI-GUIDE 5장)
   · by 값: 없음 = 고객이 직접 보냄 · 'admin' = 관리자 기기에서 보고서 화면으로 보냄(고객에게 안 보임) · 'edit' = 관리자가 여기서 바꿈(고객 화면에도 현재 선택으로 보임)
   · 저장은 각 화면이 함(run). 여기서는 창과 규칙(plan)만. 화면에서 본 선택(at)과 지금 저장된 선택이 다르면 덮거나 지우지 않고 알림
   · 선택지 이름은 presite.html T.ko.o · functions/api/presite.js 와 같은 말 · prev 규칙도 functions/api/presite.js 와 같음
   · 고치면 두 화면의 ?v= 숫자도 바꿀 것 ══ */
(function(){
  'use strict';
  var NM={single:'싱글 실외기 제품',multi:'멀티 실외기 제품',units:'에어컨만 교체 설치',full:'냉매배관 포함 전체 신규 설치'},
    KD=[['sys','에어컨 시스템',['single','multi']],['scope','작업 범위',['units','full']]];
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
    if(act==='del')return {up:{presite_choice:DEL,presite_choice_new:DEL}};
    if((n>1)!==!!v.sys)return {stop:'그사이 보고서의 에어컨 대수가 바뀌었습니다.'};
    x={scope:v.scope,label:label(v,n),lang:c.lang==='en'?'en':'ko',at:new Date().toISOString(),by:'edit'};if(n>1)x.sys=v.sys;
    p=c.by==='admin'&&c.prev?c.prev:c;if(!same(p,x))x.prev=cut(p);
    return {up:{presite_choice:x,presite_choice_new:false}};
  }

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
    css();var w=document.createElement('div'),old=document.activeElement,B={busy:false};w.className='hpsc';
    w.innerHTML='<div class="hpsc-w" role="dialog" aria-modal="true" aria-labelledby="hpsc-t" tabindex="-1"><h3 id="hpsc-t">'+esc(title)+'</h3><div class="hpsc-b">'+body+'</div><div class="hpsc-e" role="alert"></div><div class="hpsc-f">'+btns.map(function(b){return '<button type="button" data-v="'+b[0]+'" class="'+(b[2]||'')+'">'+esc(b[1])+'</button>';}).join('')+'</div></div>';
    B.el=w;B.err=function(t){w.querySelector('.hpsc-e').textContent=t||'';};
    B.close=function(){w.remove();window.removeEventListener('keydown',key,true);window.removeEventListener('popstate',pop);try{if(old&&old.isConnected)old.focus({preventScroll:true});}catch(e){}};
    function key(e){if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();   /* 뒤의 고객 상세까지 닫히지 않게 */
      if(!B.busy)B.close();}
      else if(e.key==='Tab'){var L=[].slice.call(w.querySelectorAll('input,button:not(:disabled)')),a=document.activeElement,i=L.indexOf(a);if(L.length&&(i<0||(e.shiftKey?i===0:i===L.length-1))){e.preventDefault();L[e.shiftKey?L.length-1:0].focus();}}}
    function pop(){B.close();}
    w.addEventListener('click',function(e){e.stopPropagation();if(e.target===w){if(!B.busy)B.close();return;}var b=e.target.closest('button[data-v]');if(!b||B.busy)return;if(b.dataset.v==='no')B.close();else on(b.dataset.v,B,b);});
    window.addEventListener('keydown',key,true);window.addEventListener('popstate',pop);document.body.appendChild(w);w.firstChild.focus({preventScroll:true});return B;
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

  window.HHCPs={NM:NM,at:at,who:who,plan:plan,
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
      Promise.resolve().then(function(){return run('ok');}).then(function(r){if(r&&r.stop)tell('확인 처리하지 않았습니다',r.stop);},
        function(e){tell('확인 처리하지 못했습니다',why(e));}).then(function(){if(btn.isConnected){btn.disabled=false;btn.textContent=tx;}});
    }};
})();
