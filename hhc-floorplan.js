/* ══ 점검보고서 「집 배치도」 공용 부품 (2026-12-24) ══════════════════════════
   쓰는 곳: inspect-admin.html(직원 작성 · m59 블록) · inspect.html(고객 화면 · v5js 의 units5) · floorplan-admin.html(배치도 보관함)
   · 방 목록(12×10칸 직사각형) → 배치도 그림(SVG) · 에어컨 핀 · 좌우 뒤집기 · 방 이름 영어
   · 배치도 만들기 창(edit) · 직원용 핀 옮기기(stage) · 고객용 배치도(report)
   · 주소 · 고객명에서 콘도명 · 동호수 나누기(home) · 설치 위치 이름 → 방 맞추기(roomFor)
   이 파일은 서버에 아무것도 보내지 않고, 읽지도 않음. 자료 모양(점검보고서 문서의 floorplan 칸):
     {v:1, w:12, h:10, rooms:[{n,x,y,w,h}], flip:false, pins:{A1:{x,y}}, pid}
     x · y 는 칸 단위(핀은 소수 가능), 핀은 항상 「뒤집기 전」 기준. 뒤집기는 그릴 때만
     층이 여럿인 집: 방과 핀에 층 번호 f 가 붙음 — 0 지하 · 2 2층 · 3 3층 · 9 다락. 1층은 f 를 넣지 않음(층이 하나인 배치도는 예전과 똑같은 자료)
   되돌리기: 두 화면에서 이 파일을 부르는 script 줄만 지우면 배치도가 없던 화면과 같음(저장된 floorplan 은 그대로 남음) */
(function(){
'use strict';
if(window.HHCFloor)return;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m];});}
function num(x){return typeof x==='number'&&isFinite(x);}
function own(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
function r2(n){return Math.round(n*100)/100;}
function lim(v,a,b){return Math.min(b,Math.max(a,v));}
function josa(s,a,b){s=String(s);var c=s.charCodeAt(s.length-1);return s+((c>=0xAC00&&c<=0xD7A3?(c-0xAC00)%28>0:/[013678LMNR]$/i.test(s))?a:b);}   /* 받침 있으면 a, 없으면 b */

/* ══ 이름 ══ */
var GC=12,GR=10,GU=32;
var NAMES=['안방','방1','방2','방3','방4','거실','주방','욕실','베란다','다용도실','서재','사무실','회의실','현관','복도'];
var MANY={'주방':1,'욕실':1,'베란다':1,'다용도실':1,'사무실':1,'회의실':1,'복도':1},WET={'욕실':1,'베란다':1,'다용도실':1};   /* MANY: 여러 개 둘 수 있는 이름 */
var OPEN={'거실|복도':1,'거실|현관':1,'복도|현관':1,'복도|복도':1};   /* 이 사이에는 벽을 그리지 않음 */
/* 방 이름 → 영어 (inspect.html IN_EN_WORD 와 같은 이름. 욕실은 그 사전에 없어 여기에만 있음) */
var EN={'안방':'Master Bedroom','거실':'Living Room','방':'Room','주방':'Kitchen','복도':'Hallway','현관':'Entry','베란다':'Balcony','욕실':'Bath','다용도실':'Utility','서재':'Study','사무실':'Office','회의실':'Meeting Room'};
function listed(n){return NAMES.indexOf(n)>=0;}   /* 목록에서 고른 이름인지. 아니면 직원이 직접 적은 이름 */
function fold(s){return String(s||'').normalize('NFC').toLowerCase().replace(/\s+/g,'');}   /* 띄어쓰기 · 대소문자만 다르면 같은 이름 */
function enName(s){var m=/^(.*?)\s*(\d*)$/.exec(String(s));return EN[m[1]]?EN[m[1]]+(m[2]?' '+m[2]:''):String(s);}

/* ══ 층 ══ 번호마다 이름이 정해져 있어 방 자료만 있으면 어느 층인지 알 수 있음(층 목록을 따로 저장하지 않음). 영어는 말레이시아 방식: 1층 Ground Floor, 2층 First Floor */
var FK={0:'지하',1:'1층',2:'2층',3:'3층',9:'다락'},FE={0:'Basement',1:'Ground Floor',2:'First Floor',3:'Second Floor',9:'Attic'},FL=[0,1,2,3,9];
function fl(r){return r.f==null?1:r.f;}
function levels(R){return FL.filter(function(f){return R.some(function(r){return fl(r)===f;});});}   /* 아래층부터 */
function onF(R,f){return R.filter(function(r){return fl(r)===f;});}
function multi(R){return Array.isArray(R)&&R.some(function(r){return !!r&&r.f!=null&&r.f!==1;});}
function pin(x,y,f){var p={x:x,y:y};if(f!=null&&f!==1)p.f=f;return p;}
function at(R,p){return roomAt(levels(R).length<2&&p.f==null?R:onF(R,fl(p)),p.x,p.y);}   /* 핀이 놓인 방 */
/* 목록에 붙이는 한마디: 「2층 주택」. 층이 하나면 빈 글자 */
function storey(R){var L=levels(R);if(L.length<2)return '';var t=Math.max.apply(null,[1].concat(L.filter(function(f){return f<9;})));return [t>1?t+'층 주택':'주택',L.indexOf(0)>=0?'지하':'',L.indexOf(9)>=0?'다락':''].filter(Boolean).join(' · ');}

/* ══ 자료 확인 ══ 모양이 조금이라도 이상하면 null (그리지 않음) */
function meet(a,b){return fl(a)===fl(b)&&a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;}
function rooms(L){
  if(!Array.isArray(L)||!L.length||L.length>300)return null;var out=[],many={};
  for(var i=0;i<L.length;i++){var r=L[i];if(!r||typeof r!=='object'||typeof r.n!=='string'||!r.n.trim())return null;
    var q=[r.x,r.y,r.w,r.h];if(!q.every(function(v){return num(v)&&v===Math.floor(v);})||r.x<0||r.y<0||r.w<1||r.h<1||r.x+r.w>GC||r.y+r.h>GR)return null;
    if(r.f!==undefined&&FL.indexOf(r.f)<0)return null;many[fl(r)]=(many[fl(r)]||0)+1;if(many[fl(r)]>60)return null;
    var o={id:'r'+i,n:r.n.trim().slice(0,20),x:r.x,y:r.y,w:r.w,h:r.h};if(fl(r)!==1)o.f=r.f;if(out.some(function(p){return meet(p,o);}))return null;out.push(o);}
  return out;
}
function read(d){
  if(!d||typeof d!=='object'||d.v!==1||d.w!==GC||d.h!==GR)return null;var R=rooms(d.rooms);if(!R)return null;
  var P={};if(d.pins&&typeof d.pins==='object'&&!Array.isArray(d.pins))Object.keys(d.pins).slice(0,99).forEach(function(k){var p=d.pins[k];if(p&&num(p.x)&&num(p.y)&&p.x>=0&&p.x<=GC&&p.y>=0&&p.y<=GR&&at(R,p))P[k]=pin(p.x,p.y,p.f);});
  return {rooms:R,flip:d.flip===true,pins:P,pid:typeof d.pid==='string'?d.pid:''};
}
function wf(o,r){if(fl(r)!==1)o.f=r.f;return o;}
function copy(a){return a.map(function(r){return wf({id:r.id,n:r.n,x:r.x,y:r.y,w:r.w,h:r.h},r);});}
function bare(a){return a.map(function(r){return wf({n:r.n,x:r.x,y:r.y,w:r.w,h:r.h},r);});}
/* 보고서에 넣을 자료. 콘도명 · 동호수 · 직원이 붙인 배치도 이름은 넣지 않음(고객에게 그대로 내려가는 문서) */
function out(s){var P={};Object.keys(s.pins).sort().forEach(function(k){var p=s.pins[k];P[k]=pin(r2(p.x),r2(p.y),p.f);});
  var o={v:1,w:GC,h:GR,rooms:bare(s.rooms),flip:!!s.flip,pins:P};if(s.pid)o.pid=s.pid;return o;}
function byId(a,id){return a.filter(function(r){return r.id===id;})[0]||null;}
function roomAt(R,x,y){x=Math.min(GC-.001,x);y=Math.min(GR-.001,y);return R.filter(function(r){return x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;})[0]||
  R.filter(function(r){return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;})[0]||null;}

/* ══ 설치 위치 이름(자유 입력 포함) → 방 ══ 어느 방인지 하나로 정해지지 않으면 null */
var SYN=[['안방',/안방|큰방|마스터(?:룸|베드룸|침실)?|주침실|master(?:bed)?(?:room)?/g],['욕실',/욕실|화장실|샤워실|bath(?:room)?|toilet|washroom/g],['거실',/거실|리빙(?:룸)?|응접실|living(?:room)?|lounge|livinghall/g],
  ['주방',/주방|부엌|키친|다이닝(?:룸)?|식당|kitchen|dining(?:room)?|pantry/g],['베란다',/베란다|발코니|테라스|balcony|terrace/g],['다용도실',/다용도실|다용도|세탁실|유틸리티|utility(?:room)?|laundry(?:room)?|yard/g],
  ['서재',/서재|공부방|study(?:room)?/g],['회의실',/회의실|미팅룸|meeting(?:room)?|conference(?:room)?/g],['사무실',/사무실|오피스|office/g],['복도',/복도|hallway|corridor/g],['현관',/현관|입구|entrance|entry|foyer/g]];
function canon(loc){   /* → {b 기본 이름, d 숫자} · 뜻을 모르면 null */
  var s=String(loc||'').toLowerCase().replace(/\s+/g,''),hit=[],m;if(!s)return null;
  SYN.forEach(function(q){var t=s.replace(q[1],'\u0001');if(t!==s){hit.push(q[0]);s=t;}});
  if(hit.length>1)return null;
  if(hit.length){m=/\u0001(\d)/.exec(s);return {b:hit[0],d:m?+m[1]:0};}
  if(m=/^(?:작은)?(?:방|침실|룸|room|bed(?:room)?|br)(\d)/.exec(s)||/^(\d)번?(?:방|침실)/.exec(s))return {b:'방',d:+m[1]};
  if(/^(?:작은방|방|침실|room|bedroom|smallroom)(?!\d)/.test(s))return {b:'방',d:0};
  return null;
}
/* 방 이름 전체가 아는 말이면(「마스터룸」 = 안방) {b,d}, 아니면 null(「아이방」 · 「안방 욕실」은 그 이름 그대로의 방). 목록 이름은 늘 자기 자신 */
var BS={};
function base(n){
  if(own(BS,n))return BS[n];var s=fold(n),c=null,m;
  SYN.some(function(q){m=/^\u0001(\d?)$/.exec(s.replace(q[1],'\u0001'));if(m)c={b:q[0],d:+m[1]};return !!m;});
  if(!c&&(m=/^(?:작은)?(?:방|침실|룸|room|bed(?:room)?|br)(\d)$/.exec(s)||/^(\d)번?(?:방|침실)$/.exec(s)))c={b:'방',d:+m[1]};
  if(!c&&/^(?:작은방|방|침실|room|bedroom|smallroom)$/.test(s))c={b:'방',d:0};
  return BS[n]=c;
}
function bn(n){var c=base(n);return c?c.b:n;}
function wet(n){return !!WET[bn(n)];}
/* 「아이방 창가」 · 「매장2」 → 직접 적은 방 「아이방」 · 「매장」 */
function under(f,n){if(f.length<=n.length||f.indexOf(n)!==0)return false;var t=f.slice(n.length);return /^\d+$/.test(t)?!/\d$/.test(n):n.length>1&&/[가-힣]$/.test(n);}
/* 설치 위치에 적힌 층: 「2층 거실」 · 「2F Living」 · 「거실(2층)」 → {f 층 번호, rest 층을 뺀 이름}. 층이 안 적혔으면 null
   f=null 은 층 이야기지만 몇 층인지 모름(「1st floor」 는 나라마다 다름) · 'up' · 'dn' = 위층 · 아래층 · -1 = 없는 층이거나 서로 다른 층이 함께 적힘 */
function floorIn(loc){
  var s=' '+String(loc||'').normalize('NFC')+' ',L=[];
  function cut(re,f){s=s.replace(re,function(m,a){L.push(typeof f==='function'?f(a):f);return ' ';});}
  cut(/\d+(?:st|nd|rd|th)\s*(?:floor|fl)(?![a-z])|(?:first|second|third)\s*floor|level\s*\d+|복층|중층|mezzanine/ig,null);
  cut(/(?:반)?지하\s*(?:1?\s*층|실)?|basement/ig,0);cut(/다락(?:방(?!\s*\d)|층)?|attic/ig,9);
  cut(/(\d{1,2})\s*층/g,function(a){return +a>=1&&+a<=3?+a:-1;});cut(/[ (]([일이삼])\s*층/g,function(a){return '일이삼'.indexOf(a)+1;});
  cut(/(?:윗|위)\s*층|upstairs|upper\s*floor/ig,'up');cut(/(?:아래|아랫|밑)\s*층|downstairs|lower\s*floor/ig,'dn');
  s=s.replace(/([^0-9a-z])(\d)\s*\/?\s*f(?:l|loor)?(?![a-z0-9])/ig,function(m,b,a){L.push(+a>=1&&+a<=3?+a:-1);return b+' ';}).replace(/([^a-z])(?:g\s*\/?\s*f(?![a-z0-9])|ground(?:\s*(?:floor|fl))?(?![a-z]))/ig,function(m,b){L.push(1);return b+' ';});
  if(!L.length)return null;
  return {f:L.every(function(x){return x===L[0];})?L[0]:-1,rest:s.replace(/[()\[\]]/g,' ').replace(/\s+/g,' ').replace(/^[\s\-_\/·,.]+|[\s\-_\/·,.]+$/g,'')};
}
function roomFor(R,loc){
  var L=levels(R),s=String(loc||'').trim(),f=fold(s),a,q,T;if(L.length<2)return roomIn(R,s);if(!f)return null;
  a=R.filter(function(r){return fold(r.n)===f;});if(a.length===1)return a[0];
  q=floorIn(s);if(!q)return roomIn(R,s);
  if(q.f===null)T=R;else if(typeof q.f==='string')T=L.length===2?onF(R,L[q.f==='up'?1:0]):R.filter(function(r){return fl(r)!==(q.f==='up'?L[0]:L[L.length-1]);});
  else T=onF(R,q.f);
  if(!T.length)return roomIn(R.filter(function(r){return !base(r.n);}),s);   /* 없는 층: 「다락방」처럼 직접 적은 방 이름일 때만 */
  return q.rest?roomIn(T,q.rest):T.length===1?T[0]:null;
}
/* 같은 이름의 방이 다른 층에도 있는지 → 있으면 위치 이름에 층을 붙임 */
function twin(R,r){var c=base(r.n);return R.some(function(q){if(fl(q)===fl(r))return false;var b=base(q.n);return fold(q.n)===fold(r.n)||!!(b&&c&&b.b===c.b&&b.d===c.d);});}
/* 층이 여럿인 보고서에서 메모 글과 견줄 낱말: 「2층 거실」을 「2층」 · 「거실」로 쪼개면 다른 층 에어컨까지 맞아 버림. 그 이름이 한 곳뿐이면 이름만으로도 */
function toks(loc,plan,all){
  if(!plan||!multi(plan.rooms))return null;var q=floorIn(loc);if(!q||!own(FK,q.f)||!q.rest)return null;
  var a=fold(FK[q.f]),b=fold(q.rest),n=(all||[]).filter(function(x){return fold(x).indexOf(b)>=0;}).length;return [a+b,b+a].concat(n===1?[b]:[]);
}
/* 글 속의 층을 영어로(층이 여럿인 보고서에서만 부름) */
function floorEn(s){return String(s==null?'':s).replace(/(?:반)?지하(?:\s*1?\s*층|실)?[ ]*/g,FE[0]+' ').replace(/다락(?:방(?!\s*\d)|층)?[ ]*/g,FE[9]+' ').replace(/(^|[^\d])([123])\s*층[ ]*/g,function(m,a,n){return a+(/[가-힣]/.test(a)?' ':'')+FE[n]+' ';}).replace(/ +(?=[)\]:,.]|$)/gm,'');}
function roomIn(R,loc){
  var s=String(loc||'').trim(),f=fold(s),a=R.filter(function(r){return r.n===s;});if(a.length===1)return a[0];if(!f)return null;
  a=R.filter(function(r){return fold(r.n)===f;});if(a.length)return a.length===1?a[0]:null;
  a=R.filter(function(r){return !base(r.n)&&under(f,fold(r.n));}).sort(function(p,q){return fold(q.n).length-fold(p.n).length;});if(a.length)return a[1]&&fl(a[1])!==fl(a[0])&&fold(a[1].n)===fold(a[0].n)?null:a[0];
  var c=canon(s);if(!c)return null;
  a=R.filter(function(r){var q=base(r.n);return q&&q.b===c.b;});
  if(c.d){var same=a.filter(function(r){return base(r.n).d===c.d;});a=same.length||c.b==='방'?same:a.filter(function(r){return !base(r.n).d;});}
  return a.length===1?a[0]:null;
}

/* ══ 콘도명 · 동호수 나누기 ══ 확실하지 않으면 빈칸으로 둠 */
function condoKey(s){   /* work-admin.html · functions/api/work.js placeKey 와 같은 규칙. 길 이름으로 시작하면(주택) 길 번호의 / 를 남김: SS2/24 와 SS22/4 는 다른 길 */
  var t=street(s);if(!t)return String(s||'').toUpperCase().replace(/[^A-Z0-9가-힣]/g,'').slice(0,60);
  return t.toUpperCase().replace(/\s*\/\s*/g,'-').replace(/(\d[A-Z]?)[^A-Z0-9가-힣]+(?=\d)/g,'$1-').replace(/[^A-Z0-9가-힣\-]/g,'').replace(/([A-Z])-(?=[A-Z])/g,'$1').slice(0,90);}
function unitParts(u){return String(u||'').toUpperCase().replace(/^\s*(?:NO\.?|#)\s*(?=\d)/,'').replace(/[동호층]/g,' ').split(/[^A-Z0-9]+/).filter(Boolean).map(function(x){return x.replace(/^0+(?=[0-9A-Z])/,'');});}
function unitKey(u){return unitParts(u).join('-').slice(0,40);}   /* A-05-07 = a 5 7 */
/* 같은 동 · 같은 라인: D-31-07 과 D-25-07, 25-08 과 12-08 */
function sameLine(a,b){var x=unitParts(a),y=unitParts(b),n=x.length;if(n!==y.length||n<2||n>3||x[n-1]!==y[n-1]||x.join()===y.join())return false;return n===3?x[0]===y[0]:/^\d/.test(x[0])&&/^\d/.test(y[0]);}
var STREET=/(?:^|\s)(?:off\s+)?(?:jalan|jln\.?|lorong|lrg|persiaran|lebuh(?:raya)?|lingkaran|taman|kampung|kg\.|street|road|avenue)(?=\s|$).*/i,
  KADDR=/[가-힣]+(?:특별시|광역시|시|도)\s+[가-힣]+(?:구|시|군)|[가-힣]+(?:대로|로|길)\s*\d/,
  AREA=/^(?:wp|wilayah persekutuan|federal territory|kuala lumpur|kl|kl city|klcc|selangor|petaling jaya|pj|malaysia|mont ?kiara|mk|bangsar(?: south)?|sri hartamas|hartamas|desa park ?city|bukit bintang|damansara(?: heights)?|bukit damansara|ara damansara|mutiara damansara|cheras|ampang|subang(?: jaya)?|shah alam|puchong|cyberjaya|putrajaya|sunway|segambut|sentul|setapak|setia alam|klang|kajang|bangi|johor(?: bahru)?|penang|dutamas|solaris|몽키아라|몽키 아라|쿠알라룸푸르|암팡|방사|하타마스|말레이시아)$/i,
  BLDG=/residen[cs]|residensi|condo|suites?\b|menara|plaza|apartment|아파트|콘도|레지던스|레지던시|빌딩|오피스텔/i,
  UN=[/(^|[\s(#])([A-Z]{1,3}\d{0,2}[A-Z]?-\d{1,3}[A-Z]{0,2}-\d{1,3}[A-Z]?)(?![\w\/-])/i,/(^|[\s(#])(\d{1,3}[A-Z]?-\d{1,3}[A-Z]?-\d{1,3}[A-Z]?)(?![\w\/-])/i,
      /(^|[\s(#])(\d{1,3}[A-Z]?-\d{1,3}[A-Z]?)(?![\w\/-])/i,/(^|[\s(#])([A-Z]{1,2}\d{0,2}-\d{1,4}[A-Z]?)(?![\w\/-])/i];
function split1(src){
  var s=String(src||'').normalize('NFKC').replace(/[‐‑‒–—―−]/g,'-').replace(/^[^\w가-힣#(]+/,'').replace(/(?:\+?6?0)1\d[\s-]?\d{3,4}[\s-]?\d{4}/g,' ')
    .replace(/(^|[\s,(#])([A-Za-z]{1,2}\d?|\d{1,3}[A-Za-z]?) - (?=\d{1,3}[A-Za-z]?(?:\s|-|,|\)|$))/g,'$1$2-').replace(/(-\d{1,3}[A-Za-z]?) - (?=\d)/g,'$1-');
  var unit='',tower='',floor='',names=[];
  s.split(/[,;\n|·]+/).forEach(function(g){
    g=(' '+g.replace(/[()\[\]]/g,' ')+' ').replace(/\s+/g,' ');if(KADDR.test(g))return;
    g=g.replace(STREET,' ');
    var m;if(!unit)UN.some(function(re){m=re.exec(g);if(!m)return false;unit=m[2].toUpperCase();g=g.slice(0,m.index)+' '+g.slice(m.index+m[0].length)+' ';return true;});
    if(!unit&&(m=/(\d{1,4})\s*동\s*(\d{1,4})\s*호/.exec(g))){unit=m[1]+'-'+m[2];g=g.replace(m[0],' ');}
    if(!unit&&(m=/(?:^|\s)(\d{3,4})\s*호(?=\s|$)/.exec(g))){unit=m[1];g=g.replace(m[0],' ');}
    g=g.replace(/\s(?:tower|block|blk\.?|tw)\s*([A-Z]\d?|\d{1,2})(?=\s)/i,function(a,t){tower=t.toUpperCase();return ' ';}).replace(/\smenara\s+([A-Z])(?=\s)/i,function(a,t){tower=t.toUpperCase();return ' ';});
    g=g.replace(/\s(?:level|lvl|lv)\.?\s*(\d{1,3}[A-Z]?)(?=\s)/i,function(a,t){floor=t.toUpperCase();return ' ';}).replace(/\s(\d{1,3})(?:st|nd|rd|th)?\s+floor(?=\s)/i,function(a,t){floor=t;return ' ';});
    if(!unit&&(m=/\s(?:unit|suite|room)\s*(?:no\.?\s*)?#?(\d{1,4}[A-Z]?)(?=\s)/i.exec(g))){unit=m[1].toUpperCase();g=g.replace(m[0],' ');if(floor&&unit.length<3)unit=floor+'-'+unit;}
    g=g.replace(/\s\d{5}(?=\s).*$/,' ').replace(/\s(?:unit|no\.?|lot|suite|block|blk|tower|#)\s*$/i,' ').replace(/^\s*(?:unit|no\.?|lot|#)\s/i,' ').replace(/^[\s\-\/.#]+|[\s\-\/.#]+$/g,'').replace(/\s+/g,' ');
    if(!g||/^(?:no\.?\s*)?\d+[a-z]?$/i.test(g)||AREA.test(g)||g.replace(/[^A-Za-z가-힣]/g,'').length<2)return;
    names.push(g);
  });
  if(unit&&tower&&!/^[A-Z]/.test(unit)&&unit.split('-').length<3)unit=tower+'-'+unit;
  return {condo:names[0]||'',unit:unit};
}
/* ══ 주택 주소 ══ 「12, Jalan Kiara 3, Mont Kiara」 → 이름 「Jalan Kiara 3, Mont Kiara」 + 집 번호 「12」
   같은 길 이름 · 같은 번호가 다른 동네에도 있으므로, 동네까지 또렷하고 뜻 모르는 말이 하나도 없을 때만 나눔. 아니면 빈칸(직원이 직접 적음) */
var ST={jalan:'Jalan',jln:'Jalan',jl:'Jalan',lorong:'Lorong',lrg:'Lorong',persiaran:'Persiaran',psn:'Persiaran',lebuh:'Lebuh',leboh:'Lebuh',lebuhraya:'Lebuhraya',lingkaran:'Lingkaran',changkat:'Changkat',solok:'Solok'},
  STR=/^(jalan|jln|jl|lorong|lrg|persiaran|psn|lebuhraya|lebuh|leboh|lingkaran|changkat|solok)(?:\.\s*|\s+)(\S.*)$/i,
  /* U = 이름만으로 한 곳인 동네, C = 시 · 구처럼 넓어서 같은 길 이름이 여럿일 수 있는 곳, W = 주 · 나라(버림) */
  AU=['Mont Kiara','Bangsar','Bangsar South','Sri Hartamas','Desa ParkCity','Bukit Bintang','Damansara Heights','Bukit Damansara','Ara Damansara','Mutiara Damansara','Kota Damansara','Bandar Sri Damansara','Bandar Utama','Taman Tun Dr Ismail','Dutamas','Setia Eco Park','Setia Alam','Kota Kemuning','Tropicana','Bandar Kinrara','Bandar Sunway','Bukit Jelutong','Bukit Tunku','Country Heights','Sierramas','Taman Desa'],
  AC=['Kuala Lumpur','Petaling Jaya','Subang Jaya','Shah Alam','Klang','Puchong','Cheras','Ampang','Kajang','Bangi','Cyberjaya','Putrajaya','Sunway','Segambut','Sentul','Setapak','Damansara','Seri Kembangan','Semenyih','Rawang','Sungai Buloh','Batu Caves','Selayang','Gombak','Kepong','Nilai','Seremban','Melaka','Johor Bahru','Iskandar Puteri','George Town','Ipoh'],
  AN={mk:'Mont Kiara',montkiara:'Mont Kiara','몽키아라':'Mont Kiara','방사':'Bangsar',hartamas:'Sri Hartamas','하타마스':'Sri Hartamas',ttdi:'Taman Tun Dr Ismail',kl:'Kuala Lumpur',klcity:'Kuala Lumpur','쿠알라룸푸르':'Kuala Lumpur',pj:'Petaling Jaya',subang:'Subang Jaya','암팡':'Ampang',jb:'Johor Bahru'},
  AW=/^(?:wp|w\.p\.|wilayah persekutuan(?: kuala lumpur)?|federal territory|selangor(?: darul ehsan)?|malaysia|말레이시아|johor|penang|pulau pinang|perak|melaka|negeri sembilan)$/i,
  EST=/^(?:taman|kampung|kg\.?|bandar|seksyen|section|sek\.?|ss|usj|pju|pjs)\s*[a-z0-9][a-z0-9 .'\/]*$/i,HN='(?:no\\.?\\s*|#\\s*)?(\\d{1,4}[a-z]{0,2})';
function area(g){if(/\d/.test(g))return null;var k=g.toLowerCase().replace(/[^a-z가-힣]/g,'');if(own(AN,k))g=AN[k];k=g.toLowerCase().replace(/[^a-z가-힣]/g,'');
  function f(L){return L.filter(function(x){return x.toLowerCase().replace(/ /g,'')===k;})[0];}var a=f(AU);if(a)return {k:'U',n:a};a=f(AC);return a?{k:'C',n:a}:null;}
function house(src){
  var s=String(src||'').normalize('NFKC').replace(/[‐‑‒–—―−]/g,'-').replace(/^[^\w가-힣#(]+/,'').replace(/(?:\+?6?0)1\d[\s-]?\d{3,4}[\s-]?\d{4}/g,' '),G=s.split(/[,;\n|·]+/).map(function(g){return g.replace(/\s+/g,' ').trim();}).filter(Boolean),no='',m,q,st,nm,pc='',U='',C='',E='';
  if(!G.length)return null;
  if(m=new RegExp('^'+HN+'$','i').exec(G[0])){no=m[1];G.shift();}
  else if((m=new RegExp('^'+HN+'\\s+(?=[a-z])','i').exec(G[0]))&&STR.test(G[0].slice(m[0].length))){no=m[1];G[0]=G[0].slice(m[0].length);}
  if(!G.length||!(m=STR.exec(G.shift())))return null;
  st=ST[m[1].toLowerCase()];nm=m[2];
  if(m=/^(.*?\S)\s+(\d{5})(?=\s|$)\s*(.*)$/.exec(nm)){nm=m[1];G.unshift(m[2]+' '+m[3]);}
  /* 번호가 길 이름 뒤에 있으면 No 가 붙은 것만. 두 번 나오면 어느 것인지 모름 */
  if(m=/^(.*?\S)\s+(?:no\.?\s*|#\s*)(\d{1,4}[a-z]{0,2})$/i.exec(nm)){if(no)return null;no=m[2];nm=m[1];}
  else if(G[0]&&(m=/^(?:no\.?\s*|#\s*)(\d{1,4}[a-z]{0,2})$/i.exec(G[0]))){if(no)return null;no=m[1];G.shift();}
  if(!no)return null;
  if(!G.length||/^\d{5}\b/.test(G[0]))for(q=nm.split(' '),m=1;m<q.length&&m<5;m++)if(/\d[a-z]?$/i.test(q.slice(0,m).join(' '))&&area(q.slice(m).join(' '))){G.unshift(q.slice(m).join(' '));nm=q.slice(0,m).join(' ');break;}   /* 쉼표 없이 이어 적은 동네 */
  if(!/^[a-z0-9][a-z0-9 .'\/]*$/i.test(nm)||BLDG.test(nm)||/\b(?:tower|block|blk|level|floor|unit|lot|no|off)\b/i.test(nm))return null;
  for(var i=0;i<G.length;i++){
    var g=G[i].replace(/[()\[\]]/g,' ').replace(/(^|\s)(\d{5})(?=\s|$)/,function(a,b,p){if(pc&&pc!==p)no='';pc=p;return ' ';}).replace(/\s+/g,' ').trim();if(!g||AW.test(g))continue;
    m=area(g);if(m&&m.k==='U')U=U||m.n;else if(m){if(C&&C!==m.n)return null;C=m.n;}else if(EST.test(g)&&!BLDG.test(g)){if(E)return null;E=g;}else return null;}   /* 모르는 말(콘도 이름일 수 있음) */
  if(!no)return null;
  if(E&&nm.replace(/ /g,'').toUpperCase().indexOf(E.replace(/ /g,'').toUpperCase()+'/')===0)E='';   /* Jalan SS2/24 의 SS2 */
  q=U?[U]:E&&(C||pc)?[E,C||pc]:C&&/\d[a-z]?\s*\/\s*\d/i.test(nm)?[C]:C&&pc?[pc+' '+C]:null;
  return q?{condo:[st+' '+nm].concat(q).join(', '),unit:no.toUpperCase()}:null;
}
/* 길 이름으로 시작하면 같은 말로 맞춘 이름(Jln → Jalan · MK → Mont Kiara), 아니면 빈 글자 */
function street(s){s=String(s||'').normalize('NFKC').replace(/\s+/g,' ').trim();var m=STR.exec(s),h=m&&house('1, '+s);return !m?'':h?h.condo:ST[m[1].toLowerCase()]+' '+m[2];}
/* known(키) → 보관함에 있는 콘도인지. sure=false 면 이름만으로는 콘도인지 알 수 없음 */
function home(addr,client,known){
  var a=split1(addr),c=split1(client),k=function(n){return !!(known&&n&&known(condoKey(n)));};
  /* 「12-1, Jalan …, Bandar …」: 동네 이름은 콘도가 아님 */
  if(a.condo&&/^\d+[A-Z]?(?:-\d+[A-Z]?)?$/.test(a.unit)&&(area(a.condo)||EST.test(a.condo))&&/(?:^|[\s,])(?:jalan|jln|lorong|lrg|persiaran|lebuh)[\s.]/i.test(addr))return {condo:'',unit:a.unit};
  if(a.condo&&(a.unit||BLDG.test(a.condo)))return a;
  var h=!a.unit&&!c.unit&&house(addr);if(h)return h;
  if(k(a.condo))return a;
  if(c.condo&&c.unit&&(!/^[가-힣]{2,4}(?:\s*(?:님|고객님|사장님|대표님))?$/.test(c.condo)||k(c.condo)))return c;
  return {condo:'',unit:a.unit||c.unit};
}

/* ══ 그림 ══ */
function line(d,x,a,b,cls){return '<path class="'+cls+'" d="'+(d==='h'?'M'+a+' '+x+'H'+b:'M'+x+' '+a+'V'+b)+'"/>';}
/* 방 목록 → 그림 자료. 칸 경계를 훑어 바깥은 굵은 벽, 맞닿은 변은 얇은 벽 한 줄 */
function build(R,all){   /* all = 집 전체(모든 층) — 층마다 같은 크기 · 같은 자리로 그림 */
  var x0=99,y0=99,x1=0,y1=0;(all||R).forEach(function(r){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.h);});
  var bw=x1-x0,bh=y1-y0,W=Math.max(bw,8)*GU+16,H=Math.max(bh,6)*GU+16,ox=(W-bw*GU)/2-x0*GU,oy=(H-bh*GU)/2-y0*GU,walls=[];
  function at(x,y){return R.filter(function(r){return x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;})[0]||null;}
  function kind(a,b){if(a===b)return 0;if(!a||!b)return 1;return OPEN[[bn(a.n),bn(b.n)].sort().join('|')]?0:2;}
  function scan(d,i,n,get,oi,oj){var k=0,from=0;for(var j=0;j<=n;j++){var c=j<n?get(j):0;if(c!==k){if(k)walls.push([d,i*GU+oi,from*GU+oj,j*GU+oj,k]);k=c;from=j;}}}
  for(var y=0;y<=GR;y++)scan('h',y,GC,function(j){return kind(at(j,y-1),at(j,y));},oy,ox);
  for(var x=0;x<=GC;x++)scan('v',x,GR,function(j){return kind(at(x-1,j),at(x,j));},ox,oy);
  walls.sort(function(a,b){return b[4]-a[4];});
  return {w:W,h:H,ox:ox,oy:oy,walls:walls,rooms:R,all:all||R};
}
function svg(P,o){
  o=o||{};var s='';
  P.rooms.forEach(function(r){var at='x="'+(r.x*GU+P.ox)+'" y="'+(r.y*GU+P.oy)+'" width="'+r.w*GU+'" height="'+r.h*GU+'"',tn=o.tint&&o.tint[r.id];
    s+='<rect class="fp-r'+(tn?' '+tn:wet(r.n)?' wet':'')+'" '+at+'/>';if(o.hl===r.id)s+='<rect class="fp-r hl" '+at+'/>';});
  P.walls.forEach(function(w){var th=w[4]===1?3.5:1.75;s+=line(w[0],w[1],w[2]-th,w[3]+th,w[4]===1?'fp-w1':'fp-w2');});
  return '<svg class="fp-svg'+(o.mini?' fp-mini':'')+'" viewBox="0 0 '+P.w+' '+P.h+'" aria-hidden="true"><g'+(o.flip?' transform="translate('+P.w+' 0) scale(-1 1)"':'')+'>'+s+'</g></svg>';
}
function px(P,x,flip){var v=(x*GU+P.ox)/P.w*100;return flip?100-v:v;}
function py(P,y){return (y*GU+P.oy)/P.h*100;}
/* 영어 화면의 방 이름: 목록 이름은 위 사전, 직접 적은 이름은 고객 화면이 에어컨 위치에 쓰는 번역(o.tr) 그대로 */
function shown(n,o){if(!o.en)return n;var e=enName(n);return e!==n||!o.tr?e:o.tr(n)||n;}
/* 그림 + 방 이름(핀이 없는 방만). data-cu = 직접 적은 이름이 쓸 수 있는 높이(그림 높이에 대한 비율) */
function plane(P,o){
  return svg(P,o)+P.rooms.map(function(r){if(o.has&&o.has[r.id])return '';
    return '<span class="fp-rn'+(r.w<=2?' fp-tiny':'')+'"'+(listed(r.n)?'':' data-cu="'+r2((r.h*GU-6)/P.h)+'"')+' style="width:'+r2((r.w*GU-6)/P.w*100)+'%;left:'+r2(px(P,r.x+r.w/2,o.flip))+'%;top:'+r2(py(P,r.y+r.h/2))+'%">'+esc(shown(r.n,o))+'</span>';}).join('');
}
function frame(P,pdf){   /* pdf = 그림의 가장 큰 높이(px), 화면이면 없음 */
  return 'aspect-ratio:'+P.w+'/'+P.h+';width:'+(pdf?Math.round(Math.min(440,pdf*P.w/P.h)):'min(100%,'+Math.round(560*P.w/P.h)+'px)')+(pdf?'px':'');}
/* 고객 화면 기호: 정상(흰 바탕 체크) · 조치 완료(초록 바탕 체크) · 관리 권장(노랑 느낌표) · 정비 필요(빨강 렌치) · 측정 불가(노랑 줄) */
var CHK='<path d="M4.8 10.600l3.6 3.5 6.8-7.7"/>',IC={ok:CHK,done:CHK,care:'<path d="M10 4v7.200M10 15.600v.1"/>',na:'<path d="M5.4 10h9.200"/>'};
function icon(k,s){return k==='bad'?'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.3 6.600a5.8 5.8 0 0 1-7.7 7.200l-6.7 6.700a2.4 2.4 0 0 1-3.4-3.400l6.7-6.700a5.8 5.8 0 0 1 7.2-7.700l-3.5 3.5.6 2.7 2.7.6z"/></svg>':
  '<svg width="'+s+'" height="'+s+'" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[k]+'</svg>';}
function mark(k,s){return '<span class="fp-dot fp-'+k+'">'+icon(k,s)+'</span>';}
var WARN='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4L2.8 19.500h18.400zM12 10v4.500M12 17v.1"/></svg>';

/* 직접 적은 이름이 방 밖으로 넘치면 글자를 줄이고, 그래도 넘치면(긴 영어 번역) 방 안에서 자름. 목록 이름은 건드리지 않음 */
function squeeze(e,w,h){
  var s=e.style;s.fontSize=s.lineHeight=s.maxHeight=s.overflow=s.overflowWrap='';if(!w||!h)return;
  function over(){return e.offsetHeight>h+1||e.scrollWidth>w+1;}
  function size(z){s.fontSize=z+'px';s.lineHeight=z+2+'px';return !over();}
  if(/[A-Za-z]{4}/.test(e.textContent)){s.overflowWrap='normal';if(!over()||[11,10,9].some(size))return;s.fontSize=s.lineHeight=s.overflowWrap='';}   /* 영어 낱말은 가운데서 끊기보다 글자를 먼저 줄임 */
  if(over()&&![11,10,9].some(size)){s.maxHeight=Math.max(1,Math.floor(h/11))*11+'px';s.overflow='hidden';}
}
function snug(s){[].forEach.call(s.querySelectorAll('.fp-rn[data-cu]'),function(e){squeeze(e,e.clientWidth,+e.getAttribute('data-cu')*s.clientHeight);});}
/* 이름표가 도면 밖으로 나가거나 다른 핀 · 이름표와 겹치지 않게: 아래가 막히면 위로 */
function fit(s){
  if(s&&!s.classList.contains('fp-stage')){[].forEach.call(s.querySelectorAll('.fp-stage'),fit);return;}   /* 층마다 따로 */
  if(!s||!s.isConnected)return;var R=s.getBoundingClientRect();if(!R.width)return;snug(s);
  var A=[].slice.call(s.querySelectorAll('.fp-pin')),done=[],dots=A.map(function(b){return b.querySelector('.fp-dot').getBoundingClientRect();}),names=[].map.call(s.querySelectorAll('.fp-rn'),function(e){return e.getBoundingClientRect();});
  function hit(a,b){return a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;}
  function deep(a,b){return Math.min(Math.min(a.right,b.right)-Math.max(a.left,b.left),Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));}   /* 겹친 깊이(px) */
  A.forEach(function(b,i){
    var e=b.querySelector('.fp-lb'),best=null,rw=+b.getAttribute('data-rw')||0;
    e.classList.remove('two');if(rw&&e.offsetWidth>rw*R.width-4&&/\s/.test(e.textContent.replace(/\u00a0/g,'')))e.classList.add('two');   /* 좁은 방: 긴 이름은 두 줄 */
    e.classList.remove('cut');e.style.maxWidth='';if(b.hasAttribute('data-cu')){var mw=Math.max(90,rw*R.width-4);if(e.offsetWidth>mw||e.scrollWidth>e.clientWidth+1){e.classList.add('cut');e.style.maxWidth=mw+'px';}}   /* 직접 적은 방의 긴 이름(띄어쓰기 없음)은 방 너비에서 줄을 바꿈 */
    /* 아래 → 위. 직접 적은 방의 긴 이름은 두 곳 다 막히면 핀 옆으로도 */
    ['','up'].concat(b.hasAttribute('data-cu')?['r','l']:[]).forEach(function(o){
      if(best&&(!best.n||(o.length===1&&best.n<.8)))return;
      b.classList.toggle('up',o==='up');e.style.setProperty('--dx','0px');e.style.setProperty('--dy','0px');
      var r=e.getBoundingClientRect(),d=dots[i],sx=o==='r'?d.right+3-r.left:o==='l'?d.left-3-r.right:0,dy=sx?(d.top+d.bottom-r.top-r.bottom)/2:0,l=r.left+sx,g=r.right+sx,dx=sx+Math.max(0,R.left+4-l)-Math.max(0,g-R.right+4),q={left:r.left+dx,right:r.right+dx,top:r.top+dy,bottom:r.bottom+dy};
      var dt=dots.filter(function(x,j){return j!==i&&hit(q,x);}),nm=names.filter(function(x){return hit(q,x);}),cu=b.hasAttribute('data-cu'),
        n=done.filter(function(x){return hit(q,x);}).length+(cu?dt.reduce(function(c,x){return c+Math.min(1.5,.2+deep(q,x)/12);},0):dt.length)+(q.bottom>R.bottom||q.top<R.top?cu?3:1:0)+nm.length*.5;
      if(sx)n+=(hit(q,d)?2:0)+nm.filter(function(x){return deep(q,x)<Math.min(x.width,x.height)-1||q.left>x.left+3||q.right<x.right-3;}).length;   /* 방 이름을 반쯤 가리면 읽을 수 없는 글자가 남음 */
      if(!best||n<best.n)best={n:n,o:o,dx:dx,dy:dy,q:q};
    });
    b.classList.toggle('up',best.o==='up');e.style.setProperty('--dx',best.dx+'px');e.style.setProperty('--dy',best.dy+'px');done.push(best.q);
  });
}
function fitAll(){[].forEach.call(document.querySelectorAll('.fp-stage'),fit);}
var rT;addEventListener('resize',function(){clearTimeout(rT);rT=setTimeout(fitAll,120);});
if(document.fonts){if(document.fonts.ready)document.fonts.ready.then(fitAll);if(document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',fitAll);}
function lbl(s){return esc(String(s).replace(/ (\d)$/,'\u00a0$1'));}

/* ══ 고객 화면 ══
   A = 에어컨 목록(아래 「에어컨별 상태」 목록과 같은 순서) [{label,name,st,stT,dt,line}] · o = {en,pdf,sel, tr(이름) 직접 적은 방 이름의 영어}
   놓인 핀이 하나도 없거나 자료가 이상하면 '' → 화면은 예전과 똑같음. 「자세히 보기」는 inspect.html 의 data-v5go 를 그대로 씀 */
var TX={ko:{hint:'배치도에서 에어컨을 누르면 결과를 볼 수 있습니다',simp:'간이 배치도 · 실제 크기와 다를 수 있습니다',rest:'배치도에 표시되지 않은 에어컨은 아래 목록에서 보실 수 있습니다.',plan:'집 배치도. 에어컨 위치와 상태 표시',dt:'온도차',see:'자세히 보기'},
  en:{hint:'Tap an AC on the layout to see its result',simp:'Simplified layout · not to scale',rest:'AC units not marked here are in the list below.',plan:'Home layout with AC positions and status',dt:'Cooling drop',see:'See details'}};
function report(d,A,o){
  var s=read(d);if(!s)return '';var V=levels(s.rooms),mf=V.length>1,PS={},t=TX[o.en?'en':'ko'],tint={},has={},used={},L=[];
  A.forEach(function(u,i){var p=own(s.pins,u.label)?s.pins[u.label]:null;if(!p||used[u.label])return;used[u.label]=1;var r=at(s.rooms,p);
    has[r.id]=1;if(u.st==='bad')tint[r.id]='bad';else if((u.st==='care'||u.st==='na')&&tint[r.id]!=='bad')tint[r.id]='wn';L.push({u:u,i:i,p:p,r:r});});
  if(!L.length)return '';
  V.forEach(function(f){PS[f]=build(mf?onF(s.rooms,f):s.rooms,s.rooms);});
  function pins(L){return L.map(function(x){var u=x.u,P=PS[fl(x.r)],g=o.pdf?'span':'button',on=!o.pdf&&o.sel===x.i;
    return '<'+g+(o.pdf?'':' type="button" data-fp="'+x.i+'" aria-pressed="'+on+'" aria-label="'+esc(u.name+', '+u.stT)+'"')+' class="fp-pin '+u.st+'"'+(listed(x.r.n)?'':' data-cu')+' data-rw="'+r2(x.r.w*GU/P.w)+'" style="left:'+r2(px(P,x.p.x,s.flip))+'%;top:'+r2(py(P,x.p.y))+'%">'+mark(u.st,u.st==='bad'?22:20)+'<span class="fp-lb">'+lbl(mf?bareName(u.name,fl(x.r),o.en):u.name)+'</span></'+g+'>';}).join('');}
  function board(P,id,name,pn){return '<div class="fp-stage"'+id+' role="group" aria-label="'+name+t.plan+'" style="'+frame(P,o.pdf&&(V.length>2?240:320))+'">'+plane(P,{flip:s.flip,tint:tint,has:has,en:o.en,tr:o.tr})+pn+'</div>';}
  var kinds=['ok','done','care','na','bad'].filter(function(k){return L.some(function(x){return x.u.st===k;});});
  return '<div class="v5-face fp-root fp-cust'+(o.en?' en':'')+(mf?' fp-mf':'')+'" id="fpCust">'+(o.pdf?'':'<p class="fp-hint">'+t.hint+'</p>')+
    (!mf?board(PS[V[0]],' id="fpStage"','',pins(L)):'<div class="fp-fls" id="fpStage">'+V.map(function(f){var n=(o.en?FE:FK)[f];return '<div class="fp-lv"><h3 class="fp-fh">'+n+'</h3>'+board(PS[f],'',n+', ',pins(L.filter(function(x){return fl(x.r)===f;})))+'</div>';}).join('')+'</div>')+
    '<ul class="fp-lg">'+kinds.map(function(k){return '<li>'+mark(k,k==='bad'?13:12)+esc(L.filter(function(x){return x.u.st===k;})[0].u.stT)+'</li>';}).join('')+'</ul>'+
    '<p class="fp-simp">'+t.simp+(A.length>L.length?'<br>'+t.rest:'')+'</p>'+
    (o.pdf?'':'<div class="fp-sum" id="fpSum" aria-live="polite">'+sum(A[o.sel],o.sel,o.en)+'</div>')+'</div>';
}
/* 층 제목 아래 핀 이름표에서는 같은 층 이름을 뺌: 「2층 거실」 → 「거실」 */
function bareName(s,f,en){s=String(s);if(en)return s.indexOf(FE[f]+' ')===0?s.slice(FE[f].length+1):s;var q=floorIn(s);return q&&q.f===f&&q.rest?q.rest:s;}
/* 핀 아래 짧은 요약 — 자세한 내용은 목록에 있으므로 한 줄만 */
function sum(u,i,en){if(!u)return '';var t=TX[en?'en':'ko'];
  return '<div><h3>'+esc(u.name)+'</h3><p class="fp-st '+u.st+'">'+mark(u.st,u.st==='bad'?13:12)+esc(u.stT)+(u.dt!=null?'<span>'+t.dt+' <b>'+esc(u.dt)+'</b></span>':'')+'</p>'+(u.line?'<p class="fp-line">'+esc(u.line)+'</p>':'')+'</div><button type="button" class="fp-b2" data-v5go="'+i+'">'+t.see+'</button>';}
function select(i,u,en){   /* 핀을 눌렀을 때: 전체를 다시 그리지 않고 표시만 바꿈 */
  var s=document.getElementById('fpStage'),e=document.getElementById('fpSum');if(!s||!e)return;
  [].forEach.call(s.querySelectorAll('.fp-pin'),function(b){b.setAttribute('aria-pressed',+b.getAttribute('data-fp')===i);});e.innerHTML=sum(u,i,en);fit(s);}

/* ══ 자동 배치 ══ 한 방에 여러 대면 떨어뜨려 놓음. busy = 그 방에 이미 있는 핀 */
function cand(r,n){
  var X=r.x+r.w/2,Y=r.y+r.h/2,up=Math.min(.31,Math.max(0,r.h/2-.75)),one={x:X,y:Y-up};if(n<2)return [one];
  var a=r.w>=7?r.w*.25:r.h>=5?0:Math.max(r.w*.22,Math.min(r.w/2-.44,.69)),b=r.w>=7?0:r.h>=5?r.h*.22:Math.max(r.h*.2,Math.min(r.h/2-.44,.69));
  return [{x:X-a,y:Y-b-(a&&b?.12:up)},{x:X+a,y:Y+b-(a&&b?.25:up)},one,{x:X-a,y:Y+b-(a&&b?.25:up)},{x:X+a,y:Y-b-(a&&b?.12:up)}];
}
function spot(r,n,busy){
  var C=cand(r,n);if(!busy.length)return C[0];
  function near(c){return Math.min.apply(null,busy.map(function(p){return Math.sqrt((p.x-c.x)*(p.x-c.x)+(p.y-c.y)*(p.y-c.y));}));}
  if(n<2)C=cand(r,2);
  var ok=C.filter(function(c){return near(c)>=1.3;})[0];return ok||C.slice().sort(function(a,b){return near(b)-near(a);})[0];
}
/* 방이 아닌 곳이면 가장 가까운 방 안쪽으로 (m = 벽에서 띄울 칸) */
function into(R,x,y,m){
  m=m==null?.44:m;if(roomAt(R,x,y))return {x:x,y:y};var b=null;
  R.forEach(function(r){var c={x:lim(x,r.x+m,r.x+r.w-m),y:lim(y,r.y+m,r.y+r.h-m)},d=(c.x-x)*(c.x-x)+(c.y-y)*(c.y-y);if(!b||d<b.d)b={d:d,c:c};});return b.c;
}
/* 배치도를 고친 뒤: 핀을 그 방 안 같은 비율 자리로. 방이 없어졌으면 null */
function carry(old,R,p){
  var a=at(old,p),b=a&&(byId(R,a.id)||R.filter(function(r){return r.n===a.n&&fl(r)===fl(a);})[0]);if(!b)return null;var m=.44;
  return pin(lim(b.x+(p.x-a.x)/a.w*b.w,b.x+m,b.x+b.w-m),lim(b.y+(p.y-a.y)/a.h*b.h,b.y+m,b.y+b.h-m),b.f);
}

/* ══ 설치 위치 이름 ↔ 핀 ══ 점검보고서(m59)와 배치도 보관함이 함께 씀
   st = {rooms, pins:{번호:{x,y,f, a 자동으로 놓은 핀}}, seen:{번호:설치 위치 이름}} */
/* 이 위치 이름에 이 핀을 써도 되는지: 이름이 가리키는 방이 따로 있으면 그 방에 있어야 함 */
function fits(R,loc,p){if(!p||!at(R,p))return false;var r=roomFor(R,loc);return !r||r===at(R,p);}
function seat(st,L){   /* 자동 배치: 같은 방의 자동 핀끼리는 다시 고르게 놓음. 직원이 놓은 핀은 그대로 */
  var by={};L.forEach(function(l){var r=roomFor(st.rooms,st.seen[l]);if(r)(by[r.id]=by[r.id]||[]).push(l);});
  Object.keys(by).forEach(function(id){
    var r=byId(st.rooms,id),busy=[],mv=by[id].slice();
    Object.keys(st.pins).forEach(function(k){if(mv.indexOf(k)>=0||at(st.rooms,st.pins[k])!==r)return;if(st.pins[k].a)mv.push(k);else busy.push(st.pins[k]);});
    mv.sort(function(a,b){return a.localeCompare(b,'en',{numeric:true});}).forEach(function(k){var p=spot(r,mv.length+busy.length,busy);st.pins[k]=Object.assign(pin(p.x,p.y,r.f),{a:true});busy.push(p);});});
}
/* 에어컨 l 을 방 r 에 놓았을 때의 설치 위치 이름. each=true 면 이미 쓰는 이름에 숫자를 붙여 한 방에 여러 대를 둠(보관함). 아니면 같은 이름을 돌려주고 부른 쪽이 서로 바꿈(보고서)
   「거실 큰 것」 · 「아이방」처럼 직원이 지은 위치 이름은 그대로. 다만 다른 방의 이름이거나, 이름을 직접 적은 방으로 옮겨 오면 그 방 이름으로
   같은 이름의 방이 여러 층에 있으면 「2층 거실」처럼 층을 붙임. 다른 층 이름이 적힌 위치는 그대로 두지 않음 */
function nameFor(st,l,r,each){
  var R=st.rooms,cur=own(st.seen,l)?st.seen[l]:'',to=cur&&roomFor(R,cur),q=multi(R)&&cur&&floorIn(cur),far=!!q&&typeof q.f==='number'&&q.f!==fl(r);if(cur&&(to===r||(!to&&!far&&!canon(cur)&&(listed(r.n)||(st.pins[l]&&at(R,st.pins[l]))===r))))return cur;
  function has(n){return each?used.some(function(x){return fold(x)===fold(n);}):used.indexOf(n)>=0;}
  function ok(n){var q=!has(n)&&roomFor(R,n);return q!==false&&(!q||q===r);}   /* 「거실2」라고 직접 적은 방이 따로 있으면 그 이름은 건너뜀 */
  function more(n){if(!each||!has(n))return n;for(var i=2,c;i<99;i++){c=n+(/\d$/.test(n)?'-':'')+i;if(ok(c))return c;}return n;}   /* 안방2 · 방1-2 */
  var used=Object.keys(st.seen).filter(function(k){return k!==l;}).map(function(k){return st.seen[k];}),i;
  if(twin(R,r)){var n=FK[fl(r)]+' '+r.n;if((r.n==='거실'||own(MANY,r.n))&&has(n))for(i=2;i<10;i++)if(ok(n+i))return n+i;return more(n);}
  if(r.n==='거실'){for(i=each&&has('거실')?2:1;i<10;i++)if(ok('거실'+i))return '거실'+i;}
  if(own(MANY,r.n)&&has(r.n)){for(i=2;i<10;i++)if(ok(r.n+i))return r.n+i;}
  return more(r.n);
}
/* 보관함에 저장된 이름별 핀 → st. 이름과 방이 어긋난 핀은 이름대로 다시 놓고, 놓을 곳을 모르면 핀 없이 이름만 */
function fromNames(R,pins){
  var st={rooms:R,pins:{},seen:{}},P=pins&&typeof pins==='object'&&!Array.isArray(pins)?pins:{};
  Object.keys(P).filter(function(n){return n.trim()&&P[n]&&typeof P[n]==='object';}).sort(byLoc).forEach(function(n,i){var p=P[n],l=String(i+1);st.seen[l]=n;if(num(p.x)&&num(p.y)&&fits(R,n,p))st.pins[l]=pin(p.x,p.y,p.f);});
  seat(st,Object.keys(st.seen).filter(function(l){return !st.pins[l];}));return st;
}
function byName(st){var o={};Object.keys(st.pins).forEach(function(l){var n=st.seen[l],p=st.pins[l];if(n&&!/^__.*__$/.test(n))o[n]=pin(r2(p.x),r2(p.y),p.f);});return o;}   /* fromNames 의 반대: 저장할 모양 */
/* 방 이름 순서(안방 · 방1 · … · 거실), 층은 아래부터 */
function byLoc(a,b){
  function k(s){var q=floorIn(s),c=canon(q&&q.rest||s),i=c?NAMES.indexOf(c.b==='방'?'방'+Math.min(4,Math.max(1,c.d)):c.b):-1;return [q&&typeof q.f==='number'?q.f:1,i<0?99:i];}
  var x=k(a),y=k(b);return x[0]-y[0]||x[1]-y[1]||a.localeCompare(b,'ko',{numeric:true});}
/* 글자는 달라도 같은 자리를 말하는지: 거실 = 거실1 · 마스터룸 = 안방 */
function sameLoc(R,a,b){
  if(fold(a)===fold(b))return true;var r=roomFor(R,a);if(!r||r!==roomFor(R,b))return false;
  function k(s){var q=multi(R)&&floorIn(s),c=base(q&&q.rest||s);return c?c.b+(c.d||1):'';}return !!k(a)&&k(a)===k(b);}
/* 이 집에 쓸 에어컨 자리: 집에 따로 정한 것(units.*.pins)이 있으면 그것만, 비어 있으면 배치도의 기본 위치(plans.*.pins). 섞지 않음 */
function pinsOf(plan,unit){function ob(v){return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}var a=ob(unit&&unit.pins);return Object.keys(a).length?a:ob(plan&&plan.pins);}
/* 방 배치가 달라졌을 때: 이름 · 자리 · 크기가 똑같은 방에 있던 핀만 남김 */
function keep(from,to,pins){var o={},P=pins&&typeof pins==='object'&&!Array.isArray(pins)?pins:{};Object.keys(P).forEach(function(l){var p=P[l];if(!p||!isFinite(p.x)||!isFinite(p.y))return;var a=at(from,p),b=at(to,p);if(a&&b&&JSON.stringify(bare([a]))===JSON.stringify(bare([b])))o[l]=p;});return o;}

/* ══ 직원용: 핀을 끌어 옮기는 배치도 ══
   el 안에 그림. cb = {name(라벨,방) 놓았을 때 이름 미리보기, place(라벨,{x,y,f}) 놓음, next() 눌러서 놓을 라벨 또는 '', pick(라벨) 핀을 눌러 고름(층이 여럿일 때만. solo:true 면 층이 하나여도)}
   next() 가 '+' 면 고른 핀이 없을 때 빈 자리를 눌러 새로 놓는 화면(보관함) → place('+',자리)
   층이 여럿이면 el 안에 층마다 제목과 그림을 1층부터 차례로. 다른 층으로는 핀을 누른 다음 그 층 그림을 눌러 옮김 */
function stage(el,cb){
  var A=null,M={};
  return {draw:function(s,units){
    var L=levels(s.rooms);
    if(L.length<2){Object.keys(M).forEach(function(f){el.removeChild(M[f].e);});M={};el.classList.remove('fp-fls');(A=A||one(el,cb)).draw(s,units);return;}
    if(A)A.off();el.classList.add('fp-fls');Object.keys(M).forEach(function(f){if(L.indexOf(+f)<0){el.removeChild(M[f].e);delete M[f];}});
    L.forEach(function(f,i){var m=M[f],d;if(!m){m=M[f]={e:document.createElement('div')};m.e.className='fp-lv';m.e.innerHTML='<div class="fp-fh" role="heading" aria-level="4">'+FK[f]+'</div>';d=m.e.appendChild(document.createElement('div'));d.setAttribute('role','group');d.setAttribute('aria-label',FK[f]+' 배치도');m.s=one(d,cb,f);}
      if(el.children[i]!==m.e)el.insertBefore(m.e,el.children[i]||null);m.s.draw(s,units);});}};
}
function one(el,cb,fn){   /* fn = 층 번호. 층이 하나뿐인 배치도면 없음 */
  var S=null,P=null,PIN={},moved=false,sel=fn!=null||!!cb.solo;   /* sel = 핀을 눌러 고르는 화면 */
  function go(k,p){cb.place(k,p?pin(p.x,p.y,fn):null);}
  function off(){S=null;el.classList.remove('fp-stage','fp-move','fp-aim');el.style.cssText='';el.innerHTML='';PIN={};}
  function draw(s,units){
    el.classList.add('fp-stage','fp-move');S=s;
    if(fn!=null){S={rooms:onF(s.rooms,fn),flip:s.flip,pins:{}};Object.keys(s.pins).forEach(function(k){if(fl(s.pins[k])===fn)S.pins[k]=s.pins[k];});}
    P=build(S.rooms,s.rooms);el.style.cssText=frame(P);base();
    var keep={};units.forEach(function(u){var p=S.pins[u.label];if(!p)return;keep[u.label]=1;var b=PIN[u.label]||(PIN[u.label]=make(u.label));if(b.parentNode!==el)el.appendChild(b);put(b,p);
      b.querySelector('.fp-lb').textContent=u.loc||u.label;var r=roomAt(S.rooms,p.x,p.y);b.setAttribute('data-rw',r?r2(r.w*GU/P.w):0);b.toggleAttribute('data-cu',!!r&&!listed(r.n));b.setAttribute('aria-label',u.label+' '+(u.loc||'')+'. 끌거나 화살표 키로 옮기기'+(fn!=null?'. 누른 다음 다른 층을 누르거나 Page Up, Page Down 키를 누르면 층을 옮깁니다':''));if(sel)b.setAttribute('aria-pressed',cb.next()===u.label);else b.removeAttribute('aria-pressed');});
    Object.keys(PIN).forEach(function(k){if(!keep[k]&&PIN[k].parentNode)el.removeChild(PIN[k]);});
    var nx=cb.next();el.classList.toggle('fp-aim',!!nx&&nx!=='+');fit(el);
  }
  function base(hl){[].slice.call(el.children).forEach(function(e){if(!e.classList.contains('fp-pin'))el.removeChild(e);});
    var has={};Object.keys(S.pins).forEach(function(k){var p=S.pins[k],r=roomAt(S.rooms,p.x,p.y);if(r)has[r.id]=1;});el.insertAdjacentHTML('afterbegin',plane(P,{flip:S.flip,hl:hl,has:has}));snug(el);}
  function put(b,p){b.style.left=px(P,p.x,S.flip)+'%';b.style.top=py(P,p.y)+'%';}
  function box(){return el.getBoundingClientRect();}
  function cell(x,y){   /* 화면 px → 칸. 그림 밖 · 빈 칸으로는 못 나감 */
    var R=box(),k=R.width/P.w,m=18/k/GU;x=(S.flip?R.width-x:x)/k;y=y/k;x=(x-P.ox)/GU;y=(y-P.oy)/GU;
    var x0=99,y0=99,x1=0,y1=0;S.rooms.forEach(function(r){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.h);});
    return into(S.rooms,lim(x,x0+m,x1-m),lim(y,y0+m,y1-m));
  }
  function apart(k,p){   /* 다른 핀 바로 위에 놓으면 살짝 비켜 놓음 (방은 그대로일 때만) */
    var c=box().width/P.w*GU,r0=roomAt(S.rooms,p.x,p.y),q=p;
    Object.keys(S.pins).forEach(function(j){if(j===k)return;var o=S.pins[j],dx=(q.x-o.x)*c,dy=(q.y-o.y)*c,d=Math.sqrt(dx*dx+dy*dy);if(d>=40)return;
      [d<1?0:Math.atan2(dy,dx),0,Math.PI,Math.PI/2,-Math.PI/2].some(function(a){var n=into(S.rooms,o.x+Math.cos(a)*42/c,o.y+Math.sin(a)*42/c),r=roomAt(S.rooms,n.x,n.y),ex=(n.x-o.x)*c,ey=(n.y-o.y)*c;
        if(r!==r0||ex*ex+ey*ey<1500)return false;q=n;return true;});});
    return q;
  }
  function make(k){
    var b=document.createElement('button'),g=null;b.type='button';b.className='fp-pin';b.setAttribute('data-l',k);b.innerHTML='<span class="fp-dot fp-n">'+esc(k)+'</span><span class="fp-lb"></span>';
    b.addEventListener('pointerdown',function(e){if(e.button)return;moved=false;var r=b.getBoundingClientRect();g={id:e.pointerId,ox:e.clientX-r.left-r.width/2,oy:e.clientY-r.top-r.height/2,x:e.clientX,y:e.clientY,p:null,rm:null};try{b.setPointerCapture(e.pointerId);}catch(x){}});
    b.addEventListener('pointermove',function(e){
      if(!g||e.pointerId!==g.id||(!g.p&&Math.abs(e.clientX-g.x)+Math.abs(e.clientY-g.y)<4))return;if(!g.p)b.classList.add('drag');
      var R=box();g.p=cell(e.clientX-g.ox-R.left,e.clientY-g.oy-R.top);put(b,g.p);var r=roomAt(S.rooms,g.p.x,g.p.y);if(r&&r!==g.rm){g.rm=r;base(r.id);b.querySelector('.fp-lb').textContent=cb.name(k,r);}});
    function end(ok){return function(e){if(!g||e.pointerId!==g.id)return;var p=g.p;g=null;moved=!!p;b.classList.remove('drag');if(p)go(k,ok?apart(k,p):null);};}
    b.addEventListener('pointerup',end(true));b.addEventListener('pointercancel',end(false));
    b.addEventListener('keydown',function(e){
      var U={PageUp:1,PageDown:-1}[e.key];if(U&&fn!=null){   /* 위층 · 아래층의 같은 자리로 */
        e.preventDefault();e.stopPropagation();var w=el.closest('.fp-fls'),L=levels(P.all),f=L[L.indexOf(fn)+U];if(f==null)return;var t=into(onF(P.all,f),S.pins[k].x,S.pins[k].y);cb.place(k,pin(t.x,t.y,f));w=w&&w.querySelector('.fp-pin[data-l="'+k+'"]');if(w)w.focus();return;}
      var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();
      var R=box(),p=S.pins[k],x=px(P,p.x,S.flip)*R.width/100,y=py(P,p.y)*R.height/100,s=e.shiftKey?24:8,q,n=1,c=R.width/P.w*GU;
      do{q=cell(x+d[0]*s*n,y+d[1]*s*n);}while((Math.abs(q.x-p.x)+Math.abs(q.y-p.y))*c<1&&++n<40);
      go(k,q);if(b.isConnected)b.focus({preventScroll:true});});
    return b;
  }
  el.addEventListener('click',function(e){
    var pn=e.target.closest('.fp-pin');if(pn&&(moved||(!e.detail&&!sel))){moved=false;return;}   /* 끌고 난 뒤의 누름 · 키보드는 제외 */
    if(!S||(pn&&sel&&cb.pick&&cb.pick(pn.getAttribute('data-l'))))return;
    var k=cb.next();if(!k||(pn&&!e.detail))return;var R=box();go(k,apart(k,cell(e.clientX-R.left,e.clientY-R.top)));});
  return {draw:draw,off:off};
}

/* ══ 확인 창 ══ o = {t 제목, p 설명, a:[큰 단추, 할 일], b:[작은 단추, 할 일], del 작은 단추가 지우는 일} */
var AK=null;
function ask(o){
  if(!AK){AK=document.createElement('dialog');AK.className='fp-ask fp-root';AK.setAttribute('aria-labelledby','fpAkT');AK.innerHTML='<h2 id="fpAkT"></h2><p></p><button type="button" class="fp-btn"></button><button type="button" class="fp-b2"></button>';document.body.appendChild(AK);
    var B=AK.querySelectorAll('button');[0,1].forEach(function(i){B[i].addEventListener('click',function(){var f=(i?AK._o.b:AK._o.a)[1];hide(AK);if(f)f();});});
    AK.addEventListener('keydown',function(e){e.stopPropagation();});}
  AK._o=o;var B2=AK.querySelectorAll('button');AK.querySelector('h2').textContent=o.t;AK.querySelector('p').textContent=o.p;B2[0].textContent=o.a[0];B2[1].textContent=o.b[0];B2[1].classList.toggle('fp-del',!!o.del);show(AK);B2[0].focus();
}
function show(d){if(d.showModal){if(!d.open)d.showModal();}else d.setAttribute('open','');}
function hide(d){if(d.close)d.close();else d.removeAttribute('open');}

/* ══ 배치도 만들기 · 고치기 창 ══
   판은 12×10칸, 방은 {id,n,x,y,w,h} 직사각형(최소 2×2칸). 겹침은 어느 순간에도 만들지 않음
   edit({rooms 없으면 새로 만들기, name, area, done({rooms,name,area})}) */
var PRE=[
  {t:'방 2개',s:'안방, 방1',r:[['안방',0,0,5,4],['방1',5,0,3,4],['거실',8,0,4,8],['욕실',0,4,3,2],['복도',3,4,5,2],['욕실',0,6,3,4],['현관',3,6,2,4],['주방',5,6,3,2],['다용도실',5,8,3,2],['베란다',8,8,4,2]]},
  {t:'방 3개',s:'안방, 방1, 방2',r:[['안방',0,0,4,4],['방1',4,0,4,3],['방2',8,0,4,3],['욕실',0,4,2,2],['욕실',2,4,2,2],['복도',4,3,8,2],['거실',4,5,8,3],['주방',0,6,4,2],['다용도실',0,8,4,2],['현관',4,8,2,2],['베란다',6,8,6,2]]},
  {t:'방 4개',s:'안방, 방1, 방2, 방3',r:[['안방',0,0,3,4],['방1',3,0,3,3],['방2',6,0,3,3],['방3',9,0,3,3],['욕실',0,4,3,3],['복도',3,3,9,2],['욕실',3,5,2,2],['거실',5,5,7,3],['다용도실',0,7,2,3],['주방',2,7,3,3],['현관',5,8,2,2],['베란다',7,8,5,2]]}
];
function preRooms(i){return PRE[i].r.map(function(q,n){return {id:'p'+i+'_'+n,n:q[0],x:q[1],y:q[2],w:q[3],h:q[4]};});}
/* 위층 기본 배치. 방 이름은 다른 층에 없는 것부터 써서 설치 위치 이름이 겹치지 않게 */
var UP=[['',0,0,5,4],['',5,0,4,4],['',9,0,3,4],['욕실',0,4,3,2],['복도',3,4,9,2],['',0,6,5,4],['욕실',5,6,3,4],['베란다',8,6,4,4]];
function upRooms(has){var L=NAMES.slice(0,5).filter(function(n){return has.indexOf(n)<0;}),i=5;while(L.length<4){if(has.indexOf('방'+i)<0)L.push('방'+i);i++;}
  return UP.map(function(q){return {id:'u'+(ED.n++),n:q[0]||L.shift(),x:q[1],y:q[2],w:q[3],h:q[4]};});}
/* 놓을 자리 판정: move 빈 자리 · swap 자리 바꿈 · same 그대로 · no 겹침 */
function plan(R,id,x,y,cx,cy){
  var me=byId(R,id),t={x:lim(x,0,GC-me.w),y:lim(y,0,GR-me.h),w:me.w,h:me.h};if(t.x===me.x&&t.y===me.y)return {k:'same',t:t};
  var hit=R.filter(function(r){return r.id!==id&&meet(r,t);});if(!hit.length)return {k:'move',t:t};
  var o=R.filter(function(r){return r.id!==id&&cx>=r.x&&cx<r.x+r.w&&cy>=r.y&&cy<r.y+r.h;})[0];
  return o?{k:'swap',t:{x:o.x,y:o.y,w:o.w,h:o.h},o:o}:{k:'no',t:t,o:hit[0]};
}
function moved2(R,id,d){
  var a=copy(R),me=byId(a,id);if(d.k==='move'){me.x=d.t.x;me.y=d.t.y;}
  if(d.k==='swap'){var o=byId(a,d.o.id),q=[me.x,me.y,me.w,me.h];me.x=o.x;me.y=o.y;me.w=o.w;me.h=o.h;o.x=q[0];o.y=q[1];o.w=q[2];o.h=q[3];}return a;
}
function edge(a,id,s,n){   /* 한 변을 n칸(+ 바깥 · − 안쪽) 한 칸씩 옮김. 이웃은 그만큼 줄고 2칸이면 거기서 멈춤 */
  var me=byId(a,id),hz=s==='l'||s==='r',Q=hz?'x':'y',S=hz?'w':'h',fwd=s==='r'||s==='b',max=hz?GC:GR,stop=null;
  for(;n>0&&!stop;n--){if(fwd?me[Q]+me[S]>=max:me[Q]<=0)break;
    var t={x:me.x,y:me.y,w:me.w,h:me.h};t[S]++;if(!fwd)t[Q]--;
    var hit=a.filter(function(r){return r.id!==id&&meet(r,t);}),tight=hit.filter(function(r){return r[S]<=2;})[0];if(tight){stop=tight.n;break;}
    hit.forEach(function(r){r[S]--;if(fwd)r[Q]++;});me[Q]=t[Q];me[S]=t[S];}
  for(;n<0&&!stop;n++){if(me[S]<=2){stop='self';break;}me[S]--;if(!fwd)me[Q]++;}
  return stop;
}
function stopMsg(s){return s==='self'?'방은 2칸보다 작게 줄일 수 없습니다.':s?josa(s,'이','가')+' 가장 작은 크기라 더 넓힐 수 없습니다. 먼저 그 방을 옮기거나 지워 주세요.':'';}
function sized(R,id,k,gx,gy){
  var a=copy(R),r=byId(a,id),s1=edge(a,id,k[1]==='w'?'l':'r',k[1]==='w'?r.x-gx:gx-r.x-r.w),s2=edge(a,id,k[0]==='n'?'t':'b',k[0]==='n'?r.y-gy:gy-r.y-r.h);
  return {a:a,stop:s1&&s1!=='self'?s1:s2||s1};
}
/* ED: 여는 동안만 있음. base=취소 확인 기준, mk=층마다 기본 배치 바꿀 때 확인 기준
   rooms=지금 보는 층(f)의 방, all={층 번호:방} 집 전체. 방에는 층 번호를 적지 않다가 마칠 때 붙임 */
var ED=null,EL={},D=null,$={},HS=null,TG=null;
function sig(r){return JSON.stringify(copy(r));}
function formSig(){return $.nm.value.trim()+'|'+$.ar.value.replace(/\D/g,'');}
function lv(){ED.all[ED.f]=ED.rooms;return FL.filter(function(f){return own(ED.all,f);});}
function whole(){var o=[];lv().forEach(function(f){copy(ED.all[f]).forEach(function(r){if(f!==1)r.f=f;o.push(r);});});return o;}
function esig(){return JSON.stringify([lv(),whole()]);}
function shot(){var a={};lv().forEach(function(f){a[f]=copy(ED.all[f]);});return {a:a,f:ED.f};}
function keep1(){ED.undo.push(shot());if(ED.undo.length>100)ED.undo.shift();}
function sw(f){lv();ED.f=f;ED.rooms=ED.all[f];ED.sel=null;ED.panel='';}   /* 다른 층 보기 */
function dirty(){return !!ED.base&&(esig()!==ED.base||formSig()!==ED.form);}
function comma(n){return Number(n).toLocaleString('en-US');}
function edit(o){
  if(!D)wire();var R=o.rooms?copy(o.rooms):null;Object.keys(EL).forEach(function(k){if(EL[k].parentNode)$.bd.removeChild(EL[k]);delete EL[k];});
  var all={1:[]},L=R?levels(R):[1];if(R)all={};L.forEach(function(f){all[f]=copy(R?onF(R,f):[]).map(function(r){delete r.f;return r;});});
  ED={o:o,old:!!R,f:L.indexOf(1)<0?L[0]:1,all:all,rooms:[],sel:null,undo:[],panel:'',txt:'',txt0:'',err:'',base:'',mk:{},from:document.activeElement,n:Date.now()%1e6,ov:document.documentElement.style.overflow};
  ED.rooms=all[ED.f];if(R){ED.base=esig();L.forEach(function(f){ED.mk[f]=sig(all[f]);});}
  $.nm.value=o.name||'';$.ar.value=o.area?comma(o.area):'';ED.form=formSig();document.documentElement.style.overflow='hidden';show(D);step(R?'edit':'pre');
}
function step(k){
  ED.step=k;var pre=k==='pre';$.pre.hidden=!pre;$.wk.hidden=pre;$.ok.style.visibility=pre?'hidden':'';
  $.no.textContent=pre&&ED.base?'돌아가기':'취소';$.t.textContent=pre?(lv().length>1?FK[ED.f]+' ':'')+'기본 배치 고르기':ED.old?'배치도 고치기':'배치도 만들기';
  if(pre&&ED.f!==1)$.pre.innerHTML='<p>'+josa(FK[ED.f],'을','를')+' 어떻게 시작할지 골라 주세요. 다른 층은 그대로입니다.</p>'+
    '<button type="button" data-pre="up">'+mini(upRooms([]))+'<span><b>방 4개</b><small>욕실 2, 복도, 베란다</small></span></button><button type="button" data-pre="no"><svg class="fp-svg" viewBox="0 0 400 336" aria-hidden="true"><path d="M8 8h384v320H8z" fill="#fff" stroke="var(--n)" stroke-width="3" stroke-dasharray="14 12"/></svg><span><b>빈 층</b><small>방을 하나씩 놓습니다</small></span></button>';
  else if(pre)$.pre.innerHTML='<p>집과 가장 비슷한 것을 골라 주세요. 다음 화면에서 방을 옮기고 크기를 바꿀 수 있습니다.</p>'+PRE.map(function(q,i){
    var c={},L=[];q.r.forEach(function(r){if(/^(안방|방\d)$/.test(r[0]))return;if(!c[r[0]]){c[r[0]]=0;L.push(r[0]);}c[r[0]]++;});
    return '<button type="button" data-pre="'+i+'">'+mini(preRooms(i))+'<span><b>'+q.t+'</b><small>'+q.s+'</small><small>'+L.map(function(x){return x+(c[x]>1?' '+c[x]:'');}).join(', ')+'</small></span></button>';}).join('');
  else{ED.panel='';paint();say();}
  $.b.scrollTop=0;$.t.focus({preventScroll:true});
}
function mini(R,flip){var L=levels(R);return svg(build(L.length<2?R:onF(R,L.indexOf(1)<0?L[0]:1)),{mini:1,flip:flip});}
function edClose(){var e=ED;ED=null;hide(D);document.documentElement.style.overflow=e.ov;if(e.from&&e.from.focus&&e.from.isConnected)e.from.focus({preventScroll:true});}
function edBack(){   /* 취소 · Esc */
  if(!ED||ED.g)return;
  if(ED.panel){var w=ED.panel;panel('');focusTool(w);return;}
  if(ED.step==='pre'&&ED.base){step('edit');return;}
  if(!dirty()){edClose();return;}
  ask({t:'고친 내용을 버릴까요?',p:ED.old?'배치도가 고치기 전 모습으로 남습니다.':'지금 만들던 배치도가 사라집니다.',a:['계속 고치기'],b:['버리기',edClose],del:true});
}
function say(t,bad){$.m.classList.toggle('bad',!!bad);
  $.m.textContent=t||(!ED.rooms.length?'방이 없습니다. 「방 추가」로 방을 하나 이상 놓으면 완료할 수 있습니다.':ED.sel?'방을 끌면 옮겨지고, 파란 모서리를 끌면 크기가 바뀝니다.':'방을 끌어서 옮기세요. 다른 방 위에 놓으면 두 방의 자리가 바뀝니다.');}
function setBox(e,r){e.style.left=r.x/GC*100+'%';e.style.top=r.y/GR*100+'%';e.style.width=r.w/GC*100+'%';e.style.height=r.h/GR*100+'%';}
function big(r){var e=EL[r.id];if(e)squeeze(e.firstChild,listed(r.n)?0:e.clientWidth-6,e.clientHeight-6);}
function paint(){   /* 요소를 다시 만들지 않고 고쳐 그림: 끄는 중에도 초점 · 손가락이 끊기지 않음 */
  Object.keys(EL).forEach(function(id){if(!byId(ED.rooms,id)){if(EL[id].parentNode)$.bd.removeChild(EL[id]);delete EL[id];}});
  ED.rooms.forEach(function(r){
    var e=EL[r.id];if(!e){e=EL[r.id]=document.createElement('button');e.type='button';e.innerHTML='<span></span>';e.setAttribute('data-r',r.id);$.bd.appendChild(e);}
    e.className='fp-er'+(wet(r.n)?' wet':'')+(r.w<3||r.h<3?' sm':'');setBox(e,r);e.style.transform='';e.firstChild.textContent=r.n;big(r);
    e.setAttribute('aria-pressed',r.id===ED.sel);e.setAttribute('aria-label',r.n+', 가로 '+r.w+'칸 세로 '+r.h+'칸. 화살표로 옮기기, Shift와 화살표로 크기, Delete로 삭제');});
  handles();tools();floors();$.ok.disabled=!ED.rooms.length&&lv().length<2;
}
/* 그림 위 층 탭. 층이 하나면 「층 추가」만 */
function floors(){
  var L=lv(),mf=L.length>1,h=(mf?L.map(function(f){return '<button type="button" class="fp-b2" data-f="'+f+'" aria-pressed="'+(f===ED.f)+'">'+FK[f]+'</button>';}).join(''):'')+(L.length<FL.length?'<button type="button" class="fp-b2" data-f="add">+ 층 추가</button>':'');
  if($.fh!==h)$.fl.innerHTML=$.fh=h;$.bd.setAttribute('aria-label',(mf?FK[ED.f]+' ':'')+'배치도 판. 가로 12칸, 세로 10칸');
}
function addFloor(f){
  var has=[],up=f===2||f===3;whole().forEach(function(r){has.push(fold(r.n));});keep1();ED.all[f]=up?upRooms(has):[];sw(f);ED.mk[f]=sig(ED.rooms);paint();
  say(josa(FK[f],'을','를')+' 추가했습니다. '+(up?'실제 집에 맞게 방을 옮기고, 없는 방은 지워 주세요.':'「방 추가」로 방을 놓아 주세요.'));$.b.scrollTop=0;
  var b=$.fl.querySelector('[data-f="'+f+'"]');if(b)b.focus({preventScroll:true});}
function delFloor(){
  var f=ED.f,n=ED.rooms.length;function go(){keep1();var L=lv(),i=L.indexOf(f);delete ED.all[f];ED.f=L[i-1]!=null?L[i-1]:L[i+1];ED.rooms=ED.all[ED.f];ED.sel=null;ED.panel='';paint();say(josa(FK[f],'을','를')+' 지웠습니다. 「되돌리기」로 되살릴 수 있습니다.');focusTool('undo');}
  if(!n){go();return;}
  ask({t:josa(FK[f],'을','를')+' 지울까요?',p:FK[f]+'에 그린 방 '+n+'개도 함께 지워집니다. 다른 층은 그대로입니다.',a:['그대로 두기'],b:['지우기',go],del:true});}
/* 고른 방을 다른 층으로: 같은 자리가 비어 있으면 그 자리, 아니면 들어갈 수 있는 빈 곳 */
function toFloor(f){
  var r=byId(ED.rooms,ED.sel),T=ED.all[f],t;if(!r||!T)return;
  if(!MANY[r.n]&&T.some(function(q){return fold(q.n)===fold(r.n);})){ED.panel='';paint();say(FK[f]+'에는 이미 '+josa(r.n,'이','가')+' 있습니다. 먼저 이름을 바꿔 주세요.',true);return;}
  t={id:r.id,n:r.n,x:r.x,y:r.y,w:r.w,h:r.h};if(T.some(function(q){return meet(q,t);}))t=room4(r.n,T,[[r.w,r.h]]);
  if(!t){ED.panel='';paint();say(FK[f]+'에 빈 칸이 없습니다. 그 층의 방을 줄이거나 지운 다음 옮겨 주세요.',true);return;}
  t.id=r.id;keep1();ED.rooms=ED.rooms.filter(function(q){return q!==r;});lv();ED.all[f]=T.concat(t);sw(f);ED.sel=t.id;paint();say(josa(r.n,'을','를')+' '+FK[f]+(f===9?'으로':f===0?'로':'으로')+' 옮겼습니다.');$.b.scrollTop=0;if(EL[t.id])EL[t.id].focus({preventScroll:true});}
/* 손잡이: 누르는 자리 44px. 방 안쪽을 덜 가리게 바깥쪽으로 치우치고, 판 가장자리에서는 안으로 당김 */
function handles(){
  var r=ED.sel&&byId(ED.rooms,ED.sel),B=$.bd.getBoundingClientRect(),cw=B.width/GC,ch=B.height/GR,pad=12;
  HS.forEach(function(e){
    if(!r||!B.width){if(e.parentNode)$.bd.removeChild(e);return;}
    var k=e.getAttribute('data-h'),x=(k[1]==='w'?r.x:r.x+r.w)*cw,y=(k[0]==='n'?r.y:r.y+r.h)*ch,l=lim(k[1]==='w'?x-30:x-14,-pad,B.width+pad-44),t=lim(k[0]==='n'?y-30:y-14,-pad,B.height+pad-44);
    e.style.left=l+'px';e.style.top=t+'px';e.style.setProperty('--cx',x-l+'px');e.style.setProperty('--cy',y-t+'px');if(!e.parentNode)$.bd.appendChild(e);});
}
function tools(){
  var r=ED.sel&&byId(ED.rooms,ED.sel),h;
  if(ED.panel==='floor'||ED.panel==='mv'){var L=lv(),ad=ED.panel==='floor';
    h='<div class="fp-names"><h3>'+(ad?'추가할 층 고르기':esc(josa(r.n,'을','를'))+' 옮길 층 고르기')+'<button type="button" class="fp-b2" data-e="shut">닫기</button></h3><div>'+FL.filter(function(f){return ad?L.indexOf(f)<0:L.indexOf(f)>=0&&f!==ED.f;}).map(function(f){return '<button type="button" data-l="'+f+'">'+FK[f]+'</button>';}).join('')+'</div></div>';
  }else if(ED.panel){var cur=ED.panel==='name'&&r?r.n:'';
    h='<div class="fp-names"><h3>'+(cur?esc(cur)+' 이름 바꾸기':'추가할 방 고르기')+'<button type="button" class="fp-b2" data-e="shut">닫기</button></h3><p>흐린 이름은 이미 놓은 방입니다.</p><div>'+NAMES.map(function(n){return '<button type="button" data-n="'+n+'"'+(!MANY[n]&&ED.rooms.some(function(q){return q.n===n;})?' disabled':'')+'>'+n+'</button>';}).join('')+'</div></div>'+
      '<div class="fp-ty"><label for="fpTy">직접 적기</label><div><input id="fpTy" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="예: 아이방" aria-describedby="fpTyE"><button type="button" class="fp-b2" data-e="type">'+(ED.panel==='name'?'바꾸기':'추가')+'</button></div><p id="fpTyE" role="alert"></p></div>';
  }else h='<div class="fp-et'+(r&&lv().length>1?' fp-e3':'')+'">'+(r?'<b>'+esc(r.n)+'</b><button type="button" class="fp-b2" data-e="name">이름 바꾸기</button>'+(lv().length>1?'<button type="button" class="fp-b2" data-e="mv">층 옮기기</button>':'')+'<button type="button" class="fp-b2 fp-del" data-e="del">삭제</button>':'<p>방을 누르면 이름을 바꾸거나 지울 수 있습니다.</p>'+(ED.f!==1&&lv().length>1?'<button type="button" class="fp-b2 fp-del" data-e="fdel">'+FK[ED.f]+' 지우기</button>':''))+'</div>'+
    '<div class="fp-et"><button type="button" class="fp-b2 fp-grow" data-e="add">+ 방 추가</button><button type="button" class="fp-b2 fp-grow" data-e="undo"'+(ED.undo.length?'':' disabled')+'>되돌리기</button></div>';
  if($.h!==h||!$.tl.firstChild)$.tl.innerHTML=$.h=h;
  var i=$.tl.querySelector('#fpTy');if(!i){$.b.classList.remove('kb');return;}if(i.value!==ED.txt)i.value=ED.txt;$.tl.querySelector('#fpTyE').textContent=ED.err;
}
/* 직접 적은 방 이름 → {n} 또는 {e 안내}. 12글자: 가장 작은 방(2×2칸)에 360px 휴대폰에서도 세 줄로 다 보이는 길이. 쌍점은 설치 위치 이름에 쓸 수 없어 뺌(m49 와 같음) */
var LONG=12;
function typed(v,id){
  var s=String(v||'').normalize('NFC').replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g,'').replace(/[\u0000-\u001f\u007f:：\s]+/g,' ').trim(),q='',j;
  if(!s)return {e:'방 이름을 적어 주세요.'};if(!/[0-9A-Za-z\u00c0-\u024f\u0400-\u1fff\u3040-\ud7a3]/.test(s))return {e:'방 이름은 한글, 영문, 숫자로 적어 주세요.'};
  s=NAMES.filter(function(n){return n===fold(s);})[0]||s;if(s.length>LONG)return {e:'방 이름은 '+LONG+'글자까지 적을 수 있습니다. 지금은 '+s.length+'글자입니다.'};
  if(!MANY[s])q=ED.rooms.filter(function(r){return r.id!==id&&fold(r.n)===fold(s);})[0];
  if(q){j=josa(q.n,'은','는');return {e:'「'+q.n+'」'+j.slice(q.n.length)+' 이미 있는 방입니다. 다른 이름으로 적어 주세요.'};}
  return {n:s};
}
function type(){   /* 직접 적기 저장. 안 되면 까닭을 입력칸 아래에 */
  var t=typed(ED.txt,ED.panel==='name'?ED.sel:null),i;if(t.n){name(t.n);return true;}
  ED.err=t.e;tools();i=$.tl.querySelector('#fpTy');i.setAttribute('aria-invalid','true');i.focus({preventScroll:true});return false;}
function name(n){   /* 고른 방 이름 바꾸기 · 새 방 추가 */
  var a=copy(ED.rooms),was=ED.panel;ED.panel='';
  if(was==='name'){var o=byId(a,ED.sel),old=o.n;o.n=n;commit(a,old===n?'':old+' → '+n);focusTool('name');}
  else{var t=room4(n);if(!t){paint();say(FULL,true);return;}a.push(t);ED.sel=t.id;commit(a,josa(n,'을','를')+' 추가했습니다. 끌어서 제자리에 놓아 주세요.');EL[t.id].focus({preventScroll:true});}
  $.b.scrollTop=0;
}
var FULL='빈 칸이 없습니다. 방 크기를 줄이거나 필요 없는 방을 지운 다음 추가해 주세요.';
function panel(k){var r=k==='name'&&byId(ED.rooms,ED.sel);ED.panel=k;ED.txt=ED.txt0=r?r.n:'';ED.err='';tools();say();if(k){$.tl.scrollIntoView({block:'nearest'});var b=$.tl.querySelector('[data-n]:not([disabled]),[data-l]');if(b)b.focus({preventScroll:true});}}
function focusTool(k){var b=k==='floor'?$.fl.querySelector('[data-f=add]'):$.tl.querySelector('[data-e="'+k+'"]:not([disabled])')||$.tl.querySelector('[data-e=add]');if(b)b.focus({preventScroll:true});}
function pick(id){if(ED.sel===id)return;ED.sel=id;if(ED.panel!=='add')ED.panel='';paint();say();}
function commit(R,msg){   /* 바뀐 것이 있을 때만 되돌리기 목록에 쌓음 */
  if(sig(R)!==sig(ED.rooms)){keep1();ED.rooms=R;}
  if(!byId(ED.rooms,ED.sel))ED.sel=null;paint();say(msg);
}
function room4(n,T,Z){   /* 새 방 자리: 3×3부터 2×2까지 빈 곳 찾기. T=그 층의 방, Z=먼저 볼 크기 */
  var S=(Z||[]).concat([[3,3],[3,2],[2,3],[2,2]]);T=T||ED.rooms;
  for(var i=0;i<S.length;i++)for(var y=0;y<=GR-S[i][1];y++)for(var x=0;x<=GC-S[i][0];x++){var t={id:'n'+(ED.n++),n:n,x:x,y:y,w:S[i][0],h:S[i][1]};if(!T.some(function(r){return meet(r,t);}))return t;}
  return null;
}
function del(){var r=byId(ED.rooms,ED.sel);if(!r)return;commit(ED.rooms.filter(function(q){return q.id!==r.id;}),ED.rooms.length>1?josa(r.n,'을','를')+' 지웠습니다. 「되돌리기」로 되살릴 수 있습니다.':'');focusTool('undo');}
function wire(){
  D=document.createElement('dialog');D.className='fp-ed fp-root';D.id='fpEd';D.setAttribute('aria-labelledby','fpEdT');
  D.innerHTML='<div class="fp-eh"><button type="button" data-x="no">취소</button><h2 id="fpEdT" tabindex="-1"></h2><button type="button" data-x="ok">완료</button></div><div class="fp-eb"><div class="fp-pre"></div><div class="fp-wk"><div class="fp-ft" role="group" aria-label="층"></div><div class="fp-bd" role="group" aria-label="배치도 판. 가로 12칸, 세로 10칸"></div><p class="fp-em" role="status"></p><div class="fp-tl"></div>'+
    '<div class="fp-fl"><label>배치도 이름<input data-x="nm" maxlength="20" autocomplete="off"></label><label>면적 (sq ft, 선택)<input data-x="ar" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="예: 1,100"></label></div><button type="button" class="fp-b2 fp-again" data-x="re">기본 배치 다시 고르기</button></div></div>';
  document.body.appendChild(D);
  ['no','ok','nm','ar','re'].forEach(function(k){$[k]=D.querySelector('[data-x='+k+']');});$.t=D.querySelector('h2');$.b=D.querySelector('.fp-eb');$.pre=D.querySelector('.fp-pre');$.wk=D.querySelector('.fp-wk');$.bd=D.querySelector('.fp-bd');$.fl=D.querySelector('.fp-ft');$.m=D.querySelector('.fp-em');$.tl=D.querySelector('.fp-tl');
  HS=['nw','ne','sw','se'].map(function(k){var e=document.createElement('div');e.className='fp-hd4';e.setAttribute('data-h',k);e.setAttribute('aria-hidden','true');return e;});TG=document.createElement('div');TG.className='fp-tg';
  var bd=$.bd;
  /* 손가락 · 마우스 */
  bd.addEventListener('pointerdown',function(e){
    if(!ED||ED.g||e.button)return;var h=e.target.closest('.fp-hd4'),b=e.target.closest('.fp-er');if(!h&&!b){if(ED.panel!=='add')pick(null);return;}
    var B=bd.getBoundingClientRect(),id=h?ED.sel:b.getAttribute('data-r');
    ED.g={p:e.pointerId,h:h&&h.getAttribute('data-h'),id:id,x:e.clientX,y:e.clientY,cw:B.width/GC,ch:B.height/GR,B:B,on:false,d:null};try{(h||b).setPointerCapture(e.pointerId);}catch(x){}});
  bd.addEventListener('pointermove',function(e){
    var g=ED&&ED.g;if(!g||e.pointerId!==g.p)return;var dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.on){if(Math.abs(dx)+Math.abs(dy)<5)return;g.on=true;if(ED.sel!==g.id)pick(g.id);if(!g.h){EL[g.id].classList.add('drag');HS.forEach(function(q){if(q.parentNode)bd.removeChild(q);});}}
    var r=byId(ED.rooms,g.id);
    if(g.h){
      var gx=Math.round((g.h[1]==='w'?r.x:r.x+r.w)+dx/g.cw),gy=Math.round((g.h[0]==='n'?r.y:r.y+r.h)+dy/g.ch),key=gx+','+gy;if(key===g.key)return;g.key=key;
      g.d=sized(ED.rooms,g.id,g.h,gx,gy);var keep=ED.rooms;ED.rooms=g.d.a;paint();ED.rooms=keep;say(stopMsg(g.d.stop),g.d.stop);return;}
    dx=lim(dx,-r.x*g.cw,g.B.width-(r.x+r.w)*g.cw);dy=lim(dy,-r.y*g.ch,g.B.height-(r.y+r.h)*g.ch);
    var fx=r.x+dx/g.cw,fy=r.y+dy/g.ch,d=g.d=plan(ED.rooms,g.id,Math.round(fx),Math.round(fy),fx+r.w/2,fy+r.h/2),el=EL[g.id];
    el.style.transform='translate('+dx+'px,'+dy+'px)';el.classList.toggle('no',d.k==='no');TG.classList.toggle('no',d.k==='no');setBox(TG,d.t);if(!TG.parentNode)bd.appendChild(TG);
    var m=d.k==='swap'?josa(d.o.n,'과','와')+' 자리를 바꿉니다.':d.k==='no'?josa(d.o.n,'과','와')+' 겹쳐서 여기에는 놓을 수 없습니다.':'';if(m!==g.m){g.m=m;say(m,d.k==='no');}});
  function drop(ok){return function(e){
    var g=ED&&ED.g;if(!g||e.pointerId!==g.p)return;ED.g=null;if(TG.parentNode)bd.removeChild(TG);
    if(!g.on){   /* 누르기만 함: 손잡이 위였다면 그 밑의 방을 고름 */
      if(!ok)return;var x=(e.clientX-g.B.left)/g.cw,y=(e.clientY-g.B.top)/g.ch,q=ED.rooms.filter(function(r){return x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;})[0];if(q){pick(q.id);EL[q.id].focus({preventScroll:true});}return;}
    if(!ok||!g.d){paint();say();return;}
    if(g.h)commit(g.d.a,stopMsg(g.d.stop));
    else if(g.d.k==='no'){paint();say(josa(g.d.o.n,'과','와')+' 겹쳐서 원래 자리로 돌렸습니다. 자리를 바꾸려면 그 방 한가운데에 놓아 주세요.',true);}
    else commit(moved2(ED.rooms,g.id,g.d),g.d.k==='swap'?josa(byId(ED.rooms,g.id).n,'과','와')+' '+g.d.o.n+' 자리를 바꿨습니다.':'');};}
  bd.addEventListener('pointerup',drop(true));bd.addEventListener('pointercancel',drop(false));
  bd.addEventListener('click',function(e){var b=e.target.closest('.fp-er');if(b&&!e.detail&&!ED.g)pick(b.getAttribute('data-r'));});   /* 키보드 Enter · Space */
  bd.addEventListener('keydown',function(e){
    var b=e.target.closest('.fp-er');if(!b||ED.g)return;var id=b.getAttribute('data-r'),r=byId(ED.rooms,id),K={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();pick(id);del();return;}
    if(!K)return;e.preventDefault();pick(id);
    if(e.shiftKey){var a=copy(ED.rooms),s=edge(a,id,K[0]?'r':'b',K[0]||K[1]);commit(a,stopMsg(s));return;}
    var d=plan(ED.rooms,id,r.x+K[0],r.y+K[1],-1,-1);
    if(d.k==='no'){   /* 옆이 막혀 있으면 가장 많이 맞닿은 방과 자리를 바꿈 */
      var o=ED.rooms.filter(function(q){return q.id!==id&&meet(q,d.t);}).sort(function(p,q){function c(z){return K[0]?Math.min(z.y+z.h,r.y+r.h)-Math.max(z.y,r.y):Math.min(z.x+z.w,r.x+r.w)-Math.max(z.x,r.x);}return c(q)-c(p);})[0];d={k:'swap',o:o,t:o};}
    commit(moved2(ED.rooms,id,d),d.k==='swap'?josa(r.n,'과','와')+' '+d.o.n+' 자리를 바꿨습니다.':'');});
  /* 단추 */
  $.fl.addEventListener('click',function(e){var b=e.target.closest('[data-f]'),f=b&&b.getAttribute('data-f');if(!b||ED.g)return;
    if(f==='add'){ED.sel=null;ED.panel='floor';paint();panel('floor');return;}
    if(+f!==ED.f){sw(+f);paint();say();b=$.fl.querySelector('[data-f="'+f+'"]');if(b)b.focus({preventScroll:true});}});
  $.tl.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;var k=b.getAttribute('data-e'),n=b.getAttribute('data-n'),l=b.getAttribute('data-l');
    if(k==='shut'){var w=ED.panel;panel('');focusTool(w);}
    else if(k==='name')panel('name');
    else if(k==='del')del();
    else if(l){if(ED.panel==='floor')addFloor(+l);else toFloor(+l);}
    else if(k==='mv')panel('mv');
    else if(k==='fdel')delFloor();
    else if(k==='undo'){if(ED.undo.length){var u=ED.undo.pop();ED.all=u.a;ED.f=u.f;ED.rooms=u.a[u.f];if(!byId(ED.rooms,ED.sel))ED.sel=null;paint();say('한 단계 되돌렸습니다.');focusTool('undo');}}
    else if(k==='add'){if(room4('')){ED.sel=null;ED.panel='add';paint();panel('add');}else say(FULL,true);}
    else if(k==='type')type();
    else if(n)name(n);});
  $.tl.addEventListener('input',function(e){if(e.target.id!=='fpTy')return;ED.txt=e.target.value;ED.err='';e.target.removeAttribute('aria-invalid');$.tl.querySelector('#fpTyE').textContent='';});
  $.tl.addEventListener('keydown',function(e){if(e.target.id!=='fpTy'||e.key!=='Enter')return;if(e.isComposing||e.keyCode===229)return;e.preventDefault();if(!e.repeat)type();});   /* 한글 조합을 끝내는 Enter 는 제외 */
  /* 휴대폰 자판이 화면 아래 절반을 덮으므로, 적는 동안 입력칸 · 단추를 창 맨 위로 올림 */
  $.tl.addEventListener('focusin',function(e){if(e.target.id!=='fpTy'||innerWidth>=980)return;var w=e.target.closest('.fp-ty');$.b.classList.add('kb');function up(){if(w.isConnected)w.scrollIntoView({block:'start'});}up();setTimeout(up,350);});
  $.pre.addEventListener('click',function(e){
    var b=e.target.closest('[data-pre]');if(!b)return;var k=b.getAttribute('data-pre'),i=+k,has=[];if(k==='up')lv().forEach(function(f){if(f!==ED.f)ED.all[f].forEach(function(r){has.push(fold(r.n));});});
    function go(){var first=!ED.base,clean=!ED.old&&!first&&!dirty(),r=k==='up'?upRooms(has):k==='no'?[]:preRooms(i);if(!first&&sig(r)!==sig(ED.rooms))keep1();ED.rooms=r;ED.sel=null;ED.mk[ED.f]=sig(r);if(first||clean)ED.base=esig();step('edit');}
    if(ED.base&&ED.rooms.length&&sig(ED.rooms)!==ED.mk[ED.f])ask({t:k==='no'?'빈 층으로 바꿀까요?':'기본 배치로 바꿀까요?',p:k==='no'?FK[ED.f]+'에 놓은 방이 모두 없어집니다.':'지금까지 고친 방이 '+(k==='up'?'방 4개':PRE[i].t)+' 기본 배치로 바뀝니다.',a:['계속 고치기'],b:[k==='no'?'빈 층으로 바꾸기':'기본 배치로 바꾸기',go],del:true});else go();});
  $.re.addEventListener('click',function(){step('pre');});
  $.no.addEventListener('click',function(){if(ED.panel){ED.panel='';tools();}edBack();});
  $.ar.addEventListener('input',function(){var v=this.value.replace(/\D/g,'').slice(0,5);this.value=v?comma(v):'';});
  $.ok.addEventListener('click',function(){
    if(ED.panel&&ED.txt.trim()&&ED.txt!==ED.txt0){var add=ED.panel==='add';if(!type()||add)return;}   /* 적어만 두고 완료를 누름: 이름은 반영하고 끝냄. 새 방은 놓인 자리를 보여 주고 한 번 더 */
    var L=lv(),em=L.filter(function(x){return !ED.all[x].length;})[0];if(L.length<2&&!ED.rooms.length)return;
    if(em!=null){if(ED.step!=='edit'||em!==ED.f){sw(em);paint();}say(FK[em]+'에 방이 없습니다. '+(em===1?'「방 추가」로 방을 놓아 주세요.':'「방 추가」로 방을 놓거나, 필요 없는 층이면 「'+FK[em]+' 지우기」를 눌러 주세요.'),true);$.m.scrollIntoView({block:'nearest'});return;}
    var f=ED.o.done,v={rooms:whole(),name:$.nm.value.trim()||'직접 만든 배치도',area:+$.ar.value.replace(/\D/g,'')||0,same:!!ED.old&&!dirty()};edClose();f(v);});
  /* Esc · 휴대폰 뒤로: 바로 닫지 않고 한 단계씩. 화면 쪽 단축키가 함께 움직이지 않게 여기서 멈춤 */
  D.addEventListener('keydown',function(e){e.stopPropagation();});
  D.addEventListener('cancel',function(e){if(e.target!==this)return;e.preventDefault();edBack();});
  D.addEventListener('close',function(e){if(e.target===this&&ED){show(this);edBack();}});
  addEventListener('resize',function(){if(ED&&ED.step==='edit'&&!ED.g){handles();ED.rooms.forEach(big);}});
}

/* Esc 는 맨 위 창 하나만 닫음: 밑에 깔린 화면(작성 화면의 시트)이 먼저 받아 함께 닫히지 않게 가장 앞에서 받음 */
addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;var a=AK&&AK.hasAttribute('open');if(!a&&!ED)return;e.preventDefault();e.stopImmediatePropagation();if(a)hide(AK);else edBack();},true);

/* ══ 모양 ══ 색은 모두 고객 보고서(v5)에 이미 있는 값 */
var CSS='.fp-root{--n:#0E2350;--n2:#16346E;--bl:#2563EB;--ink:#14192A;--ink2:#5A6478;--ink3:#98A1B4;--line:#E4E9F2;--soft:#F6F8FC;--ok:#0E9B63;--wn:#F0B429;--wn-t:#A36A00;--wn-bg:#FDF4DF;--red:#DC2626;--red-bg:#FDECEC;--gold:#C9A44C;--e1:0 1px 2px rgba(11,24,51,.09),0 5px 12px -3px rgba(11,24,51,.14);--ease:cubic-bezier(.22,.61,.36,1);--fcard:0 1px 2px rgba(14,35,80,.06),0 8px 18px -8px rgba(14,35,80,.16);color:var(--ink);word-break:keep-all;overflow-wrap:anywhere}'+
'.fp-root *{box-sizing:border-box}.fp-root [hidden]{display:none!important}'+
'dialog.fp-root{font:400 16px/1.6 "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",-apple-system,sans-serif;letter-spacing:-.01em}'+
'dialog.fp-root :is(h2,h3,p){margin:0}dialog.fp-root :is(button,input){font-family:inherit;letter-spacing:inherit}dialog.fp-root button{border:0;background:none;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}'+
'.fp-root :focus-visible{outline:3px solid var(--gold);outline-offset:2px}'+
'.fp-root .fp-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:52px;padding:0 20px;border:0;border-radius:13px;background:var(--n);color:#fff;font-family:inherit;font-size:17px;font-weight:700;letter-spacing:-.02em;cursor:pointer;transition:transform .14s,background .14s}'+
'.fp-root .fp-btn:active{transform:scale(.98);background:var(--n2)}.fp-root .fp-btn:disabled{background:rgba(14,35,80,.07);color:var(--ink2);cursor:default;transform:none}'+
'.fp-root .fp-b2{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 16px;border:0;border-radius:12px;background:rgba(14,35,80,.07);color:var(--n);font-family:inherit;font-size:15px;line-height:1.3;font-weight:600;white-space:nowrap;cursor:pointer;transition:transform .14s,background .14s}'+
'.fp-root .fp-b2:active{transform:scale(.97)}.fp-root .fp-b2[aria-pressed=true]{background:var(--n);color:#fff}.fp-root .fp-b2:disabled{color:var(--ink2);opacity:.55;cursor:default;transform:none}.fp-root .fp-b2.fp-del{color:var(--red)}'+
/* 도면 */
'.fp-stage{position:relative;margin:0 auto;font-size:16px;letter-spacing:-.01em;user-select:none;-webkit-user-select:none}'+
'.fp-stage>.fp-svg{position:absolute;inset:0;width:100%;height:100%;display:block}.fp-stage.fp-aim{cursor:crosshair}'+
'.fp-rn{position:absolute;transform:translate(-50%,-50%);font-size:12px;line-height:14px;text-align:center;color:var(--ink2);pointer-events:none}.fp-rn.fp-tiny{font-size:11px;letter-spacing:-.03em}'+
'.fp-fls{display:grid;gap:20px}dialog.fp-root .fp-fh,.fp-root .fp-fh,.fp-fh{margin:0 0 6px;padding:0 4px;font-size:15px;line-height:22px;font-weight:700;letter-spacing:-.02em;color:var(--n)}'+
'.fp-w1,.fp-w2{fill:none;stroke:var(--n)}.fp-w1{stroke-width:7}.fp-w2{stroke-width:3.5}'+
'.fp-r{fill:#fff}.fp-r.wet{fill:var(--soft)}.fp-r.wn{fill:var(--wn-bg)}.fp-r.bad{fill:var(--red-bg)}.fp-r.hl{fill:var(--bl);fill-opacity:.1}.fp-mini .fp-w1{stroke-width:9}.fp-mini .fp-w2{stroke-width:5}'+
/* 핀 */
'.fp-stage .fp-pin{position:absolute;width:48px;height:48px;min-width:0;min-height:0;margin:-24px 0 0 -24px;padding:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:inherit;display:grid;place-items:center;z-index:2;cursor:pointer;-webkit-tap-highlight-color:transparent}'+
'.fp-pin:focus-visible{outline-offset:-2px!important;border-radius:50%}'+
'.fp-dot{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:50%;box-shadow:var(--e1);transition:transform .16s var(--ease),box-shadow .16s}.fp-dot svg{display:block}'+
'.fp-lb{position:absolute;left:50%;top:43px;transform:translate(calc(-50% + var(--dx,0px)),var(--dy,0px));padding:0 6px;border-radius:6px;background:rgba(255,255,255,.92);font-size:13px;line-height:18px;font-weight:600;letter-spacing:-.02em;color:var(--ink);white-space:nowrap;pointer-events:none}'+
'.fp-pin.up .fp-lb{top:auto;bottom:43px}.fp-cust.en .fp-lb{padding:0 4px;font-size:12px}.fp-lb.two{width:min-content;white-space:normal;overflow-wrap:normal;line-height:15px;text-align:center}.fp-lb.cut{width:max-content;white-space:normal;overflow-wrap:anywhere;line-height:15px;text-align:center}'+
'.fp-stage.fp-move .fp-pin{touch-action:none;cursor:grab}.fp-n{background:var(--n);color:#fff;font-size:14px;font-weight:700;line-height:1;letter-spacing:-.03em}'+
'.fp-stage .fp-pin.drag{z-index:9;cursor:grabbing}.fp-pin.drag .fp-dot{transform:scale(1.18);box-shadow:0 2px 6px rgba(11,24,51,.16),0 14px 26px -6px rgba(11,24,51,.24)}.fp-pin.drag .fp-lb{--dy:0px!important;top:auto;bottom:48px;background:var(--n);color:#fff}'+
'.fp-ok{background:#fff;color:var(--ok);box-shadow:inset 0 0 0 2px var(--ok),var(--e1)}.fp-done{background:var(--ok);color:#fff}.fp-care,.fp-na{background:var(--wn);color:var(--ink)}.fp-bad{background:var(--red);color:#fff}'+
'.fp-stage .fp-pin.bad{z-index:3}.fp-pin.bad .fp-dot{width:40px;height:40px}.fp-pin.bad .fp-lb{top:47px}.fp-pin.bad.up .fp-lb{top:auto;bottom:47px}'+
'.fp-fls .fp-aim .fp-pin{pointer-events:none}.fp-fls .fp-aim .fp-dot{pointer-events:auto}'+   /* 옮길 자리를 고르는 동안: 작은 방에서도 핀 둘레의 빈 곳을 누를 수 있게 */
'.fp-move .fp-pin[aria-pressed=true]{z-index:4}.fp-move .fp-pin[aria-pressed=true] .fp-dot{outline:3px solid var(--bl);outline-offset:2px}'+
'.fp-cust .fp-pin[aria-pressed=true]{z-index:4}.fp-cust .fp-pin[aria-pressed=true] .fp-dot{outline:3px solid var(--n);outline-offset:2px}.fp-cust .fp-pin[aria-pressed=true] .fp-lb{background:var(--n);color:#fff}'+
'.fp-cust .fp-pin[aria-pressed=true]:not(.up) .fp-lb{margin-top:4px}.fp-cust .fp-pin[aria-pressed=true].up .fp-lb{margin-bottom:4px}.fp-cust button.fp-pin:active .fp-dot{transform:scale(.94)}'+
/* 고객 화면 */
'.fp-cust.fp-cust .fp-fh{padding:0 20px}.fp-lv{break-inside:avoid;page-break-inside:avoid}html.v5.pdfdoc .fp-cust.fp-mf{break-inside:auto;page-break-inside:auto}.fp-cust.fp-mf :is(.fp-lg,.fp-simp){break-before:avoid;break-inside:avoid;page-break-before:avoid}'+   /* PDF: 층 그림 하나씩은 자르지 않고, 층 사이에서만 쪽을 나눔 */
'.fp-cust{padding:16px 0 0}.fp-cust .fp-hint{padding:0 20px 12px;font-size:15px;line-height:22px;color:var(--ink2);text-wrap:pretty}'+
'.fp-lg{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0;padding:12px 20px 0;list-style:none;font-size:13px;line-height:20px;color:var(--ink2)}.fp-lg li{display:flex;align-items:center;gap:6px}.fp-lg .fp-dot,.fp-st .fp-dot{width:20px;height:20px;box-shadow:none}.fp-lg .fp-ok,.fp-st .fp-ok{box-shadow:inset 0 0 0 1.5px var(--ok)}'+
'.fp-cust .fp-simp{padding:4px 20px 16px;font-size:13px;line-height:20px;color:var(--ink2);text-wrap:pretty}'+
'.fp-sum{display:flex;align-items:center;gap:12px;padding:14px 16px 16px 20px;box-shadow:inset 0 1px var(--line)}.fp-sum:empty{display:none}.fp-sum>div{flex:1;min-width:0}.fp-sum>.fp-b2{flex:none;padding:0 14px}'+
'.fp-sum h3{font-size:17px;line-height:24px;font-weight:700;letter-spacing:-.02em}.fp-sum .fp-st{display:flex;flex-wrap:wrap;align-items:center;gap:0 12px;margin-top:2px;font-size:14px;line-height:22px;font-weight:600}.fp-st .fp-dot{margin-right:-6px}.fp-st>span:last-child:not(.fp-dot){font-weight:400;color:var(--ink2);white-space:nowrap}.fp-st>span b{font-weight:700;color:var(--ink)}'+
'.fp-st:is(.ok,.done){color:var(--ink2)}.fp-st:is(.care,.na){color:var(--wn-t)}.fp-st.bad{color:var(--red)}.fp-sum .fp-line{margin-top:2px;font-size:15px;line-height:22px;color:var(--ink);text-wrap:pretty}'+
/* 만들기 창 */
'.fp-ed{position:fixed;inset:0;z-index:99990;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:var(--soft);overflow:hidden}.fp-ed[open]{display:flex;flex-direction:column}'+
'.fp-eh{flex:none;display:grid;grid-template-columns:minmax(80px,auto) minmax(0,1fr) minmax(80px,auto);align-items:center;padding:env(safe-area-inset-top) max(4px,env(safe-area-inset-right)) 0 max(4px,env(safe-area-inset-left));background:var(--n);color:#fff}'+
'.fp-eh h2{height:52px;font-size:16px;line-height:52px;font-weight:700;letter-spacing:-.02em;text-align:center;white-space:nowrap;outline:0!important}dialog.fp-root .fp-eh button{min-height:44px;padding:0 16px;font-size:16px;color:rgba(255,255,255,.86);white-space:nowrap}dialog.fp-root .fp-eh [data-x=ok]{color:#fff;font-weight:700}dialog.fp-root .fp-eh [data-x=ok]:disabled{color:rgba(255,255,255,.72);opacity:.55;font-weight:500;cursor:default}'+
'.fp-eb{flex:1;min-height:0;overflow:hidden auto;overscroll-behavior:contain;padding:12px 12px calc(72px + env(safe-area-inset-bottom))}.fp-eb.kb{padding-bottom:75vh}'+   /* 아래 72px: 왼쪽 아래 계정 단추(hhc-auth.js)가 맨 끝 단추를 덮지 않게 */
'.fp-pre{max-width:520px;margin:0 auto;padding:4px 8px 0}.fp-pre>p{color:var(--ink2);font-size:15px;line-height:22px;text-wrap:pretty}'+
'dialog.fp-root .fp-pre button{display:flex;align-items:center;gap:16px;width:100%;margin-top:12px;padding:12px 16px 12px 12px;border-radius:14px;background:#fff;box-shadow:var(--fcard);text-align:left;transition:transform .14s}.fp-pre button:active{transform:scale(.98)}'+
'.fp-pre .fp-svg{flex:none;width:132px;height:112px}.fp-pre b{display:block;font-size:17px;line-height:26px;letter-spacing:-.02em}.fp-pre small{display:block;font-size:14px;line-height:20px;color:var(--ink2);text-wrap:pretty}'+
'.fp-wk{max-width:560px;margin:0 auto}.fp-ft{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px;padding:0 8px}dialog.fp-root .fp-ft .fp-b2{min-width:48px;padding:0 12px}.fp-ft [data-f=add]:last-child{margin-left:auto}'+
'.fp-bd{position:relative;width:min(100%,max(280px,calc((100dvh - 140px)*1.2)));aspect-ratio:12/10;margin:0 auto;border-radius:4px;touch-action:none;user-select:none;-webkit-user-select:none;--d:rgba(90,100,120,.42) 1.3px,transparent 1.8px;background:radial-gradient(circle at 0 0,var(--d)),radial-gradient(circle at 100% 0,var(--d)),radial-gradient(circle at 0 100%,var(--d)),radial-gradient(circle at 100% 100%,var(--d));background-size:calc(100%/12) calc(100%/10)}'+
'dialog.fp-root .fp-er{position:absolute;display:grid;place-items:center;padding:3px;background:#fff;box-shadow:inset 0 0 0 1px var(--n),0 0 0 .5px var(--n);touch-action:none;cursor:grab;font-size:14px;line-height:17px;font-weight:600;letter-spacing:-.03em;text-align:center}dialog.fp-root .fp-er.wet{background:var(--line)}dialog.fp-root .fp-er.sm{font-size:12px;line-height:15px}.fp-er span{pointer-events:none}'+
'dialog.fp-root .fp-er[aria-pressed=true]{z-index:3;box-shadow:inset 0 0 0 2px var(--bl),0 0 0 1px var(--bl)}.fp-er:focus-visible{z-index:4;outline-offset:1px!important}dialog.fp-root .fp-er.drag{z-index:8;cursor:grabbing;opacity:.92;box-shadow:inset 0 0 0 2px var(--bl),0 14px 26px -6px rgba(11,24,51,.24)}dialog.fp-root .fp-er.no{background:var(--red-bg);color:var(--red);box-shadow:inset 0 0 0 2px var(--red),0 14px 26px -6px rgba(11,24,51,.24)}'+
'.fp-tg{position:absolute;z-index:6;pointer-events:none;border:2px dashed var(--bl);background:rgba(37,99,235,.1)}.fp-tg.no{border-color:var(--red);background:none}'+
'.fp-hd4{position:absolute;z-index:7;width:44px;height:44px;touch-action:none}.fp-hd4::before{content:"";position:absolute;left:var(--cx);top:var(--cy);width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#fff;box-shadow:0 0 0 2.5px var(--bl),var(--e1)}.fp-hd4[data-h=nw],.fp-hd4[data-h=se]{cursor:nwse-resize}.fp-hd4[data-h=ne],.fp-hd4[data-h=sw]{cursor:nesw-resize}'+
'dialog.fp-root .fp-em{min-height:40px;margin:12px 0 4px;padding:0 8px;font-size:15px;line-height:20px;color:var(--ink2);text-wrap:pretty}dialog.fp-root .fp-em.bad{color:var(--red);font-weight:600}'+
'.fp-et{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:44px;padding:0 8px}.fp-et+.fp-et{margin-top:8px}.fp-et b{flex:1;min-width:64px;font-size:17px;letter-spacing:-.02em}.fp-et p{flex:1;min-width:150px;font-size:15px;line-height:22px;color:var(--ink2)}dialog.fp-root .fp-et .fp-b2{padding:0 14px}.fp-et .fp-grow{flex:1}.fp-et.fp-e3 b{flex:1 0 100%}.fp-e3 .fp-b2{flex:1 0 auto}'+
'.fp-names{padding:0 8px}.fp-names h3{display:flex;align-items:center;justify-content:space-between;font-size:16px;line-height:44px;font-weight:700}dialog.fp-root .fp-names p{margin:-6px 0 8px;font-size:14px;line-height:20px;color:var(--ink2)}.fp-names div{display:flex;flex-wrap:wrap;gap:8px}'+
'dialog.fp-root .fp-names div button{min-width:60px;min-height:44px;padding:0 14px;border-radius:12px;background:#fff;box-shadow:var(--fcard);font-size:15px;font-weight:600;transition:transform .14s}.fp-names div button:active{transform:scale(.96)}dialog.fp-root .fp-names div button:disabled{background:none;box-shadow:none;color:var(--ink2);opacity:.6;font-weight:400;cursor:default;transform:none}'+
'.fp-ty{margin-top:12px;padding:4px 8px 0;scroll-margin-top:4px}.fp-ty label{font-size:14px;line-height:20px;color:var(--ink2)}.fp-ty div{display:flex;gap:8px;margin-top:4px}dialog.fp-root .fp-ty input{flex:1;min-width:0;width:auto;height:48px;margin:0;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font-size:16px}dialog.fp-root .fp-ty input:focus{outline:2px solid var(--bl);outline-offset:-1px}dialog.fp-root .fp-ty input[aria-invalid]{border-color:var(--red)}.fp-ty .fp-b2{flex:none;min-width:76px;min-height:48px}dialog.fp-root .fp-ty p{margin-top:6px;font-size:14px;line-height:20px;font-weight:600;color:var(--red);text-wrap:pretty}.fp-ty p:empty{display:none}'+
'.fp-fl{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:12px;margin-top:16px;padding:0 8px}.fp-fl label{font-size:14px;line-height:20px;color:var(--ink2)}dialog.fp-root .fp-fl input{display:block;width:100%;height:48px;margin-top:4px;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font-size:16px}dialog.fp-root .fp-fl input:focus{outline:2px solid var(--bl);outline-offset:-1px}dialog.fp-root .fp-again{margin:16px 8px 0}'+
'.fp-ask{width:min(360px,calc(100vw - 40px));margin:auto;padding:24px 20px 20px;border:0;border-radius:16px;background:#fff;box-shadow:0 2px 6px rgba(11,24,51,.16),0 38px 68px -18px rgba(11,24,51,.48)}.fp-ask::backdrop{background:rgba(14,35,80,.5)}.fp-ask h2{font-size:18px;line-height:26px;font-weight:700;letter-spacing:-.02em}dialog.fp-ask p{margin-top:4px;color:var(--ink2);text-wrap:pretty}dialog.fp-ask .fp-btn{margin-top:20px}dialog.fp-ask .fp-b2{width:100%;min-height:48px;margin-top:8px}'+
'@media (min-width:980px){.fp-eb{padding:32px 40px}.fp-wk{max-width:1040px;display:grid;grid-template-columns:minmax(0,1fr) 336px;gap:0 40px;align-items:start}.fp-ft{grid-area:1/1;padding:0}.fp-bd{grid-area:2/1/span 9;width:min(100%,calc((100dvh - 120px)*1.2))}dialog.fp-root .fp-em{margin-top:0}}'+
'@media (prefers-reduced-motion:reduce){.fp-root *{transition:none!important}}';
var st=document.createElement('style');st.id='fp-css';st.textContent=CSS;(document.head||document.documentElement).appendChild(st);

window.HHCFloor={read:read,rooms:rooms,out:out,bare:bare,roomAt:roomAt,roomFor:roomFor,canon:canon,listed:listed,at:at,pin:pin,levels:levels,multi:multi,storey:storey,floorIn:floorIn,floorEn:floorEn,toks:toks,twin:twin,enName:enName,FK:FK,FE:FE,spot:spot,into:into,carry:carry,fits:fits,seat:seat,nameFor:nameFor,fromNames:fromNames,byName:byName,byLoc:byLoc,sameLoc:sameLoc,pinsOf:pinsOf,keep:keep,
  condoKey:condoKey,unitKey:unitKey,sameLine:sameLine,home:home,street:street,area:area,josa:josa,WARN:WARN,
  mini:mini,stage:stage,edit:edit,ask:ask,fit:fit,report:report,select:select,_t:{build:build,PRE:PRE,preRooms:preRooms,enName:enName,split1:split1,house:house}};
try{window.dispatchEvent(new Event('hhcfloor'));}catch(e){}
})();
