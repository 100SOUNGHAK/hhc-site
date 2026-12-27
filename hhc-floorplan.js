/* ══ 점검보고서 「집 배치도」 공용 부품 (2026-12-24) ══════════════════════════
   쓰는 곳: inspect-admin.html(직원 작성 · m59 블록) · inspect.html(고객 화면 · v5js 의 units5) · floorplan-admin.html(배치도 보관함)
   · 방 목록(12×10칸, 네모 또는 여러 모양) → 배치도 그림(SVG) · 에어컨 핀 · 좌우 뒤집기 · 방 이름 영어
   · 배치도 만들기 창(edit) · 직원용 핀 옮기기(stage) · 고객용 배치도(report)
   · 주소 · 고객명에서 콘도명 · 동호수 나누기(home) · 설치 위치 이름 → 방 맞추기(roomFor)
   이 파일은 서버에 아무것도 보내지 않고, 읽지도 않음. 자료 모양(점검보고서 문서의 floorplan 칸):
     {v:1, w:12, h:10, rooms:[{n,x,y,w,h}], flip:false, pins:{A1:{x,y}}, pid}
     x · y 는 칸 단위(핀은 소수 가능), 핀은 항상 「뒤집기 전」 기준. 뒤집기는 그릴 때만
     층이 여럿인 집: 방과 핀에 층 번호 f 가 붙음 — 0 지하 · 2 2층 · 3 3층 · 9 다락. 1층은 f 를 넣지 않음(층이 하나인 배치도는 예전과 똑같은 자료)
     네모가 아닌 방: x · y · w · h 는 그 방을 감싸는 네모, s 가 모양. 윗줄부터 한 칸에 한 글자, 줄은 / 로 나눔(예: 3×2칸 ㄱ자 '111/001')
       1 = 방 · 0 = 방이 아닌 칸 · a b c d = 왼쪽 위 · 오른쪽 위 · 오른쪽 아래 · 왼쪽 아래 모서리를 비스듬히 깎은 칸(깎인 삼각형은 빈 자리)
       네모인 방에는 s 를 넣지 않음(예전과 똑같은 자료). 방은 한 덩어리이고 가운데가 비지 않아야 함(ring). 한 칸은 한 방만 씀
       ⚠️ 방을 새로 만들어 담을 때 s 와 b 를 빠뜨리지 말 것 — copy · bare · mirror 를 쓸 것
     직접 넣은 벽 · 문 · 창문: 방의 글자 칸 b. 하나에 한 낱말, 사이는 빈칸(예: 'h0,3,2 dv4,1,2 wh0,0,3'). 없는 방에는 b 를 넣지 않음(예전과 똑같은 자료)
       낱말 = [없음 벽 · d 문 · w 창문][h 가로선 · v 세로선]x,y,n — x · y 는 그 방의 x · y 에서 잰 칸, n 은 벽 · 창문은 길이, 문은 방향 0~3(DOOR)
       벽은 방 안쪽이나 저절로 벽이 생기지 않는 두 방 사이(OPEN)에만, 문 · 창문은 벽(저절로 생긴 벽 · 넣은 벽) 위에만. 두 방 사이의 것은 왼쪽 · 위쪽 방에, 그쪽에 방이 없으면 남은 방에 담음(assign)
     에어컨 종류(KIND: wall 벽걸이형 · duct 매립천정형 · cas 천정형): 보관함(floorplans)의 핀에만 고른 경우에 한해 k 로 담음 — pins:{이름:{x,y,f?,k?}}. 직원이 누르지 않았으면 k 칸이 없음(예전과 똑같은 자료)
       k 없음 = 벽걸이형(기본, KIND0). 화면에는 벽걸이형으로 보이되 k 를 저절로 써 넣지 않음 (2026-12-25 대표님 지시 「선택하지 않는 경우 기본적으로 벽걸이형으로」)
       보고서의 floorplan.pins 에는 넣지 않음(read · out 이 뺌). 보고서의 종류는 inspections.equipments[].acs[].type 한 곳만 기준
     실외기(2026-12-26 대표님 지시 「실외기도 배치하게 해줘」 · 「멀티 실외기도 선택하게 해줘」): 에어컨 핀과 섞지 않고 따로 outs:[{x,y,f?,m?,ac?}, …]. 한 대도 없으면 칸이 없음(예전과 똑같은 자료)
       m:true = 멀티 실외기(일반이면 칸 없음). ac = 연결된 에어컨 — 보고서에서는 에어컨 번호(['A1','A2']), 보관함에서는 설치 위치 이름(['거실1','안방']). 연결이 없으면 칸 없음. 한 에어컨은 실외기 한 대에만
       자리는 방 안이거나 바깥벽 바로 바깥(벽에서 OUTD 칸, 그래서 x · y 가 0 보다 작거나 12 · 10 보다 클 수 있음 → at · roomAt 에 넘기지 말고 outRoom 을 쓸 것). 에어컨 번호 · 상태 · 실외기 측정값과는 아무 관계 없음
       up:true = 바로 앞 칸의 실외기 위에 얹힌 것(2026-12-26 대표님 지시 「한곳에 수직으로 여러대 설치되는 경우도 있다」). 한 묶음은 배열에서 이어지고 아래 → 위 차례, x · y · f 가 모두 같음. 쌓이지 않았으면 칸 없음. 자리가 같아도 up 이 없으면 묶음이 아님
         → 차례를 바꾸거나 빼고 더하는 일은 outMove · outDo 로만(splice 하면 묶음이 어긋남). 묶음 읽기는 outPile. 그림에는 묶음 하나, 층마다의 내용은 글로
       바로 옆 칸에 나란히 놓은 것(2026-12-26 대표님 지시 「실외기 바로옆에 실외기 배치할수 있게 해줘」 · 「그아래칸화면에 다른실외기 위치하고 보이게」): 칸을 더하지 않음. 같은 방 · 같은 외벽에서 꼭 1칸 떨어진 것(outRows). 쌓은 것(up)과 다름 — 그림도 이름도 저마다
       보관함에서는 pins 와 같은 자리(units.*.outs · 배치도 기본 plans.*.outs)이고 고르는 규칙도 같음(outsOf)
       화면에서 고치는 동안만 쓰는 칸(저장하지 않음): un = 보관함에 적혀 있지만 지금 맞는 에어컨이 없는 이름 · au = 이름으로 이어진 연결 {번호:이름}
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
var EN={'안방':'Master Bedroom','거실':'Living Room','방':'Room','주방':'Kitchen','복도':'Hallway','현관':'Entry','베란다':'Balcony','욕실':'Bath','다용도실':'Utility','서재':'Study','사무실':'Office','회의실':'Meeting Room','다이닝룸':'Dining Room'};   /* 다이닝룸: 목록에는 없지만 자주 직접 적는 이름 */
function listed(n){return NAMES.indexOf(n)>=0;}   /* 목록에서 고른 이름인지. 아니면 직원이 직접 적은 이름 */
function fold(s){return String(s||'').normalize('NFC').toLowerCase().replace(/\s+/g,'');}   /* 띄어쓰기 · 대소문자만 다르면 같은 이름 */
function enName(s){var m=/^(.*?)\s*(\d*)$/.exec(String(s));return EN[m[1]]?EN[m[1]]+(m[2]?' '+m[2]:''):String(s);}

/* ══ 에어컨 종류 ══ 이름 · 그림은 여기 한 곳. 그림은 고객 화면 3D(inspect.html PM3)를 찍은 것 */
var KIND=[{k:'wall',ko:'벽걸이형',en:'Wall-mounted'},{k:'duct',ko:'매립천정형',en:'Ceiling Concealed (Ducted)'},{k:'cas',ko:'천정형',en:'Ceiling Cassette'}];
var KIND0='wall';   /* 고르지 않았을 때 보이는 종류 */
KIND.forEach(function(q){q.img='/ac-kind-'+q.k+'.webp';});
function kind(k){return KIND.filter(function(q){return q.k===k;})[0]||null;}
/* 형식 글자 → 종류. inspect.html acKind 와 같은 차례(매립 먼저). 벽걸이라고 적힌 것만 wall, 스탠드형처럼 셋 다 아니면 '' */
function kindOf(t){t=String(t||'');return /덕트|duct|fcu|매립|conceal/i.test(t)?'duct':/카세트|cassette|4\s*-?\s*way|천장형|천정형|ceiling/i.test(t)?'cas':/벽걸이|wall/i.test(t)?'wall':'';}
/* 종류 고르기 단추 셋. on = 고른 종류, attr(k) = 단추에 붙일 속성 글자 */
function kinds(on,attr,label){return '<div class="fp-kd" role="group" aria-label="'+esc(label||'에어컨 종류')+'">'+KIND.map(function(q){return '<button type="button" class="fp-kb" aria-pressed="'+(on===q.k)+'"'+attr(q.k)+'><img src="'+q.img+'" width="66" height="42" alt="" decoding="sync"><span>'+q.ko+'</span></button>';}).join('')+'</div>';}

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
/* 모양 계산. 방향은 1 위 · 2 오른쪽 · 4 아래 · 8 왼쪽, SD = 그 칸에 남아 있는 변 */
var SD={'0':0,'1':15,a:6,b:12,c:9,d:3},DIR=[[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]];
function stAt(r,x,y){return x<r.x||y<r.y||x>=r.x+r.w||y>=r.y+r.h?'0':r.s?r.s.charAt((y-r.y)*(r.w+1)+x-r.x):'1';}
function cells(r){var o=[];for(var y=r.y;y<r.y+r.h;y++)for(var x=r.x;x<r.x+r.w;x++){var c=stAt(r,x,y);if(c!=='0')o.push([x,y,c]);}return o;}
function common(a,b){   /* 두 방이 함께 쓰는 칸 수 */
  if(fl(a)!==fl(b))return 0;var n=0,x0=Math.max(a.x,b.x),x1=Math.min(a.x+a.w,b.x+b.w),y0=Math.max(a.y,b.y),y1=Math.min(a.y+a.h,b.y+b.h);if(x0>=x1||y0>=y1)return 0;if(!a.s&&!b.s)return (x1-x0)*(y1-y0);
  for(var y=y0;y<y1;y++)for(var x=x0;x<x1;x++)if(stAt(a,x,y)!=='0'&&stAt(b,x,y)!=='0')n++;return n;}
function meet(a,b){return common(a,b)>0;}
/* 바깥선을 시계 방향으로 한 바퀴 [[x,y]]. 떨어진 조각 · 가운데 구멍 · 모서리로만 닿은 모양이면 null */
function ring(r){
  if(!r.s)return [[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h]];
  var E={},n=0,bad=false,k0='';
  function add(a,b,c,d){var k=a+','+b;if(E[k])bad=true;E[k]=[c,d];n++;k0=k0||k;}
  cells(r).forEach(function(q){var x=q[0],y=q[1],c=q[2],m=SD[c];function o(i){return SD[stAt(r,x+DIR[i][0],y+DIR[i][1])]&DIR[i][3];}
    if(m&1&&!o(0))add(x,y,x+1,y);if(m&2&&!o(1))add(x+1,y,x+1,y+1);if(m&4&&!o(2))add(x+1,y+1,x,y+1);if(m&8&&!o(3))add(x,y+1,x,y);
    if(c==='a')add(x,y+1,x+1,y);if(c==='b')add(x,y,x+1,y+1);if(c==='c')add(x+1,y,x,y+1);if(c==='d')add(x+1,y+1,x,y);
    if(c!=='1')DIR.forEach(function(d){if(!(m&d[2])&&stAt(r,x+d[0],y+d[1])!=='0')bad=true;});});   /* 깎인 쪽에 같은 방이 붙으면 뾰족한 틈이 생김 */
  if(bad||!n)return null;
  var out=[],k=k0,p,i=0;do{p=k.split(',').map(Number);out.push(p);if(!E[k])return null;k=E[k].join(',');i++;}while(k!==k0&&i<=n);if(i!==n)return null;
  return out.filter(function(q,i){var a=out[(i+out.length-1)%out.length],b=out[(i+1)%out.length];return (q[0]-a[0])*(b[1]-q[1])!==(q[1]-a[1])*(b[0]-q[0]);});}
/* 저장된 모양 글자 확인. 네모면 '' · 이상하면 null */
function shape(r){
  var L=typeof r.s==='string'?r.s.split('/'):[],q;if(L.length!==r.h||!L.every(function(t){return t.length===r.w&&/^[01abcd]+$/.test(t);}))return null;
  if(/^[1\/]+$/.test(r.s))return '';q=/[1abcd]/;if(!q.test(L[0])||!q.test(L[r.h-1])||!L.some(function(t){return t[0]!=='0';})||!L.some(function(t){return t[r.w-1]!=='0';}))return null;
  return ring(r)?r.s:null;}
/* 칸 표({'x,y':글자}) → 방. 감싸는 네모를 꼭 맞게 다시 잡고, 네모면 s 를 넣지 않음. 깎인 쪽에 칸이 붙었으면 그 모서리는 도로 채움 */
function gridOf(r){var g={};cells(r).forEach(function(q){g[q[0]+','+q[1]]=q[2];});return g;}
function toRoom(r,g){
  var K=Object.keys(g).filter(function(k){return g[k]!=='0';}).map(function(k){return k.split(',').map(Number);}),again=true,o;if(!K.length)return null;g=Object.assign({},g);
  while(again){again=false;K.forEach(function(p){var k=p.join(',');if(g[k]!=='1'&&DIR.some(function(d){var t=g[(p[0]+d[0])+','+(p[1]+d[1])];return !(SD[g[k]]&d[2])&&t&&t!=='0';})){g[k]='1';again=true;}});}
  var X=K.map(function(p){return p[0];}),Y=K.map(function(p){return p[1];}),x0=Math.min.apply(null,X),y0=Math.min.apply(null,Y),w=Math.max.apply(null,X)-x0+1,h=Math.max.apply(null,Y)-y0+1,L=[],x,y,t;
  for(y=0;y<h;y++){t='';for(x=0;x<w;x++)t+=g[(x+x0)+','+(y+y0)]||'0';L.push(t);}
  o={id:r.id,n:r.n,x:x0,y:y0,w:w,h:h};t=L.join('/');if(!/^[1\/]+$/.test(t))o.s=t;if(r.b)bear(o,inn(r));return wf(o,r);}
/* 좌우를 뒤집은 방 목록 */
function mirror(R){return fix(R.map(function(r){var o=Object.assign({},r,{x:GC-r.x-r.w});if(r.s)o.s=r.s.split('/').map(function(t){return t.split('').reverse().map(function(c){return {a:'b',b:'a',c:'d',d:'c'}[c]||c;}).join('');}).join('/');
  if(r.b)o.b=enc(dec(r).map(function(e){var d=e[0]==='D'||e[0]==='G';return e[1]==='h'?[e[0],'h',r.w-1-e[2]-(e[0]==='G'),e[3],d?e[4]^1:1]:[e[0],'v',r.w-e[2],e[3],d?e[4]^2:1];}));return o;}));}

/* ══ 직접 넣은 벽 · 문 · 창문 · 지운 벽 ══ 한 칸짜리 선분 하나를 'h,x,y'(그 칸의 윗변) · 'v,x,y'(왼변)로 부름. M = {W 벽, D 문:방향, N 창문, X 지운 벽, G 긴 문:방향}
   X 는 저절로 그려지는 벽(바깥벽 · 방 사이)에만 있음. G 는 두 칸이고 첫 칸(왼쪽 · 위쪽)으로 부름. 방의 b 에는 앞글자 없음 벽 · d 문 · w 창문 · x 지운 벽 · g 긴 문
   문 방향(DOOR): 0 · 1 = 왼쪽 · 위쪽 방으로, 2 · 3 = 오른쪽 · 아래쪽 방으로 열림. 짝수는 왼쪽 · 위쪽 끝, 홀수는 오른쪽 · 아래쪽 끝이 경첩 */
var KS='WDNXG',KC={W:'',D:'d',N:'w',X:'x',G:'g'},CK={d:'D',w:'N',x:'X',g:'G'};
function none(){return {W:{},D:{},N:{},X:{},G:{}};}
function nxt(k,n){var e=ep(k);return e[0]==='h'?ek('h',e[1]+n,e[2]):ek('v',e[1],e[2]+n);}   /* 같은 줄에서 n칸 옆 */
function cover(G,k){return own(G,k)?k:own(G,nxt(k,-1))?nxt(k,-1):'';}   /* 그 칸을 덮는 긴 문 */
function ek(d,x,y){return d+','+x+','+y;}
function ep(k){k=k.split(',');return [k[0],+k[1],+k[2]];}
function dec(r){   /* 방의 b → [종류, h·v, x, y, 값] (방 기준 칸). 뜻을 모르는 낱말은 버림 */
  var o=[];(typeof r.b==='string'&&r.b.length<4000?r.b:'').split(' ').forEach(function(t){
    var m=/^([dwxg]?)([hv])(\d\d?),(\d\d?),(\d\d?)$/.exec(t),x,y,n,i;if(!m)return;x=+m[3];y=+m[4];n=+m[5];
    if(m[1]==='d'||m[1]==='g'){if(n<4)o.push([CK[m[1]],m[2],x,y,n]);return;}for(i=0;i<n&&i<GC;i++)o.push([m[1]?CK[m[1]]:'W',m[2],m[2]==='h'?x+i:x,m[2]==='h'?y:y+i,1]);});return o;}
function enc(L){   /* dec 의 반대. 이어진 벽 · 창문은 한 낱말로, 순서는 늘 같게 */
  var o=[],q=null;L.map(function(e){return e[1]==='h'?[e[0],e[1],e[3],e[2],e[4]]:e;}).sort(function(a,b){return KS.indexOf(a[0])-KS.indexOf(b[0])||(a[1]<b[1]?-1:a[1]>b[1]?1:0)||a[2]-b[2]||a[3]-b[3];}).forEach(function(e){
    if(e[0]!=='D'&&e[0]!=='G'&&q&&q[0]===e[0]&&q[1]===e[1]&&q[2]===e[2]&&q[3]+q[4]===e[3]){q[4]++;return;}o.push(q=e.slice());});
  return o.map(function(e){return KC[e[0]]+e[1]+(e[1]==='h'?e[3]+','+e[2]:e[2]+','+e[3])+','+e[4];}).join(' ');}
function abs(R){var M=none();R.forEach(function(r){if(r.b)dec(r).forEach(function(e){var x=e[2]+r.x,y=e[3]+r.y,k=ek(e[1],x,y);if(!own(M[e[0]],k)&&both(r,[0,e[1],x,y]))M[e[0]][k]=e[4];});});return M;}   /* 그 방에 닿지 않는 값은 버림 */
function cmap(R){var m={};R.forEach(function(r){cells(r).forEach(function(q){m[q[0]+','+q[1]]=[r,q[2]];});});return m;}
/* 선분 양쪽의 방 [왼쪽 · 위쪽, 오른쪽 · 아래쪽]. 깎여서 그 변이 없는 칸은 빈 자리로 봄 */
function sides(m,e){var h=e[0]==='h',a=m[(h?e[1]:e[1]-1)+','+(h?e[2]-1:e[2])],b=m[e[1]+','+e[2]];return [a&&SD[a[1]]&(h?4:2)?a[0]:null,b&&SD[b[1]]&(h?1:8)?b[0]:null];}
function openTo(a,b){return a===b||!!OPEN[[bn(a.n),bn(b.n)].sort().join('|')];}
/* 그 선분에 벽이 있는지: 0 없음 · 1 바깥벽 · 2 안쪽 벽 · 3 직접 넣은 벽. X 를 주면 지운 벽은 0 */
function wallK(m,W,k,X){if(X&&own(X,k))return 0;var s=sides(m,ep(k));return !s[0]&&!s[1]?0:!s[0]||!s[1]?1:!openTo(s[0],s[1])?2:own(W,k)?3:0;}
/* 문이 그쪽으로 열릴 수 있는지: 그쪽에 방이 있고, 경첩 쪽 모서리가 깎이지 않았을 때 */
function swingOk(m,e,v){var s=sides(m,e),h=e[0]==='h',c=m[(h||v>1?e[1]:e[1]-1)+','+(h&&v<2?e[2]-1:e[2])];return !!s[v>>1]&&!!(SD[c[1]]&(h?v&1?2:8:v&1?4:1));}
/* 긴 문을 놓을 수 있는지: 두 칸이 모두 벽이고, 양쪽이 같은 두 방(또는 같은 방의 바깥벽)이고, 가운데로 다른 벽이 와서 붙지 않을 때 */
function longK(m,W,k,X){
  var e=ep(k),h=e[0]==='h',j=nxt(k,1),a=sides(m,e),b=sides(m,ep(j));if(!wallK(m,W,k,X)||!wallK(m,W,j,X)||a[0]!==b[0]||a[1]!==b[1])return false;
  return ![h?ek('v',e[1]+1,e[2]-1):ek('h',e[1]-1,e[2]+1),h?ek('v',e[1]+1,e[2]):ek('h',e[1],e[2]+1)].some(function(q){return wallK(m,W,q,X);})&&!!ways(m,k,true).length;}
/* 그 문이 열릴 수 있는 방향들. 긴 문은 경첩이 있는 칸의 모서리를 봄 */
function ways(m,k,g){return [0,1,3,2].filter(function(v){return swingOk(m,ep(g&&v&1?nxt(k,1):k),v);});}
/* M 가운데 자리가 맞는 것만 방들에 나눠 담음. R 의 방을 바로 고침(한 층만) */
function assign(R,M){
  var m=cmap(R),B={},W={},X={},G={};function put(t,k,v){var e=ep(k),s=sides(m,e),r=s[0]||s[1],i=R.indexOf(r);(B[i]=B[i]||[]).push([t,e[0],e[1]-r.x,e[2]-r.y,v]);}
  Object.keys(M.W).forEach(function(k){var s=sides(m,ep(k));if(s[0]&&s[1]&&openTo(s[0],s[1])){W[k]=1;put('W',k,1);}});
  Object.keys(M.X).forEach(function(k){if(wallK(m,{},k)){X[k]=1;put('X',k,1);}});
  Object.keys(M.D).forEach(function(k){if(wallK(m,W,k,X)){var e=ep(k),v=M.D[k],q=[v,v^1,v^2,v^3].filter(function(z){return swingOk(m,e,z);})[0];if(q!=null)put('D',k,q);}});
  Object.keys(M.G).forEach(function(k){var j=nxt(k,1),v=M.G[k],Q;if(!longK(m,W,k,X)||own(M.D,k)||own(M.D,j)||cover(G,k)||cover(G,j))return;Q=ways(m,k,true);G[k]=1;put('G',k,[v,v^1,v^2,v^3].filter(function(z){return Q.indexOf(z)>=0;})[0]);});
  Object.keys(M.N).forEach(function(k){if(wallK(m,W,k,X)&&!own(M.D,k)&&!cover(G,k))put('N',k,1);});
  R.forEach(function(r,i){if(B[i])r.b=enc(B[i]);else delete r.b;});return R;}
function fix(R){if(R.some(function(r){return r.b!=null;}))levels(R).forEach(function(f){var L=onF(R,f);assign(L,abs(L));});return R;}
/* 방 안쪽(두 칸 다 그 방)에 있는 것만 [종류, h·v, x, y, 값] — 판 기준 칸 */
function inn(r){return !r.b?[]:dec(r).map(function(e){return [e[0],e[1],e[2]+r.x,e[3]+r.y,e[4]];}).filter(function(e){return both(r,e)>1;});}
function both(r,e){return (stAt(r,e[1]==='h'?e[2]:e[2]-1,e[1]==='h'?e[3]-1:e[3])!=='0')+(stAt(r,e[2],e[3])!=='0');}
function bear(r,L){L=L.filter(function(e){return both(r,e);}).map(function(e){return [e[0],e[1],e[2]-r.x,e[3]-r.y,e[4]];});if(L.length)r.b=enc(L);else delete r.b;return r;}
/* 방 안에서 가장 넓은 네모 자리(방 이름 · 자동 핀). 네모인 방은 방 전체 */
var CORE={};
function core(r){return r.s?widest(r,''):r;}
/* 2×2칸이 들어가는 첫 자리(깎인 칸도 셈). 없으면 null */
function block(r){for(var y=r.y;y<r.y+r.h-1;y++)for(var x=r.x;x<r.x+r.w-1;x++)if(stAt(r,x,y)!=='0'&&stAt(r,x+1,y)!=='0'&&stAt(r,x,y+1)!=='0'&&stAt(r,x+1,y+1)!=='0')return {x:x,y:y,w:2,h:2};return null;}
/* 폭이 1칸뿐인 방: 이름 · 핀 · 손잡이를 작은 방에 맞게. 2×2칸이 들어가는 방은 아님 */
function slim(r){if(!r.s)return r.w<2||r.h<2;var c=core(r);return c.w*c.h<2||!block(r);}
/* 이름 · 자동 핀 자리: 방 안에 넣은 벽에 걸치지 않게. 안쪽 벽이 없는 방은 core 와 같음 */
function calm(r){var L=inn(r).filter(function(e){return e[0]==='W';});return L.length?widest(r,enc(L.map(function(e){return [e[0],e[1],e[2]-r.x,e[3]-r.y,1];}))):core(r);}
function widest(r,b){
  var k=(r.s||r.w+'x'+r.h)+'|'+b,q=CORE[k],W=r.w,H=r.h,L,V={},cx=0,cy=0,n=0;
  if(!q){b&&dec({b:b}).forEach(function(e){V[ek(e[1],e[2],e[3])]=1;});b=null;L=(r.s||Array(H+1).join('/'+Array(W+1).join('1')).slice(1)).split('/');L.forEach(function(t,y){for(var x=0;x<W;x++)if(t[x]!=='0'){cx+=x+.5;cy+=y+.5;n++;}});cx/=n;cy/=n;
    for(var y=0;y<H;y++)for(var x=0;x<W;x++)for(var m=W-x,h=1;y+h<=H&&m>0;h++){var c=0;while(c<m&&L[y+h-1][x+c]==='1'&&!(c&&V[ek('v',x+c,y+h-1)])&&!(h>1&&V[ek('h',x+c,y+h-1)]))c++;m=c;
      for(var w=m;w>0;w--){var v=w*h*(w>1&&h>1?10:1)+w*.01-(Math.abs(x+w/2-cx)+Math.abs(y+h/2-cy))*.0005;if(!b||v>b.v)b={v:v,x:x,y:y,w:w,h:h};}}
    if(!b)L.some(function(t,y){var x=t.search(/[abcd]/),c=t[x];if(x<0)return false;b={x:x+(c==='a'||c==='d'?.5:0),y:y+(c==='a'||c==='b'?.5:0),w:.5,h:.5};return true;});   /* 깎인 칸뿐인 방 */
    q=CORE[k]=b;}
  return {x:r.x+q.x,y:r.y+q.y,w:q.w,h:q.h};}
function tri(c,u,v,e){if(e==null)e=.02;return c==='1'||(c==='a'?u+v>=1-e:c==='c'?u+v<=1+e:c==='b'?v-u>=-e:c==='d'?u-v>=-e:false);}   /* 깎인 칸에서 방 쪽인지. .02 = 저장할 때 소수 둘째 자리 반올림 */
function inside(r,x,y){if(!r.s)return x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;var X=Math.floor(x),Y=Math.floor(y);return tri(stAt(r,X,Y),x-X,y-Y);}
function touch(r,x,y){if(!r.s)return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
  return [Math.floor(x),Math.ceil(x)-1].some(function(X){return [Math.floor(y),Math.ceil(y)-1].some(function(Y){return tri(stAt(r,X,Y),x-X,y-Y);});});}
/* 핀이 있는 줄에서 방의 너비(이름표 너비 기준) */
function span(r,p){if(!r.s)return r.w;var y=lim(Math.floor(p.y),r.y,r.y+r.h-1),x=lim(Math.floor(p.x),r.x,r.x+r.w-1),a=x,b=x;while(stAt(r,a-1,y)!=='0')a--;while(stAt(r,b+1,y)!=='0')b++;return b-a+1;}
function covers(b,a){return cells(a).every(function(q){return stAt(b,q[0],q[1])!=='0';});}
function rooms(L){
  if(!Array.isArray(L)||!L.length||L.length>300)return null;var out=[],many={};
  for(var i=0;i<L.length;i++){var r=L[i];if(!r||typeof r!=='object'||typeof r.n!=='string'||!r.n.trim())return null;
    var q=[r.x,r.y,r.w,r.h];if(!q.every(function(v){return num(v)&&v===Math.floor(v);})||r.x<0||r.y<0||r.w<1||r.h<1||r.x+r.w>GC||r.y+r.h>GR)return null;
    if(r.f!==undefined&&FL.indexOf(r.f)<0)return null;many[fl(r)]=(many[fl(r)]||0)+1;if(many[fl(r)]>60)return null;
    var o={id:'r'+i,n:r.n.trim().slice(0,20),x:r.x,y:r.y,w:r.w,h:r.h};if(r.s!=null){var sh=shape(r);if(sh===null)return null;if(sh)o.s=sh;}if(r.b!=null)o.b=r.b;if(fl(r)!==1)o.f=r.f;if(out.some(function(p){return meet(p,o);}))return null;out.push(o);}
  return fix(out);
}
function read(d){
  if(!d||typeof d!=='object'||d.v!==1||d.w!==GC||d.h!==GR)return null;var R=rooms(d.rooms);if(!R)return null;
  var P={};if(d.pins&&typeof d.pins==='object'&&!Array.isArray(d.pins))Object.keys(d.pins).slice(0,99).forEach(function(k){var p=d.pins[k];if(p&&num(p.x)&&num(p.y)&&p.x>=0&&p.x<=GC&&p.y>=0&&p.y<=GR&&at(R,p))P[k]=pin(p.x,p.y,p.f);});
  var s={rooms:R,flip:d.flip===true,pins:P,pid:typeof d.pid==='string'?d.pid:''},O=outsIn(R,d.outs);if(O.length)s.outs=O;return s;
}
function wf(o,r){if(fl(r)!==1)o.f=r.f;return o;}
function ws(o,r){if(r.s)o.s=r.s;if(r.b)o.b=r.b;return wf(o,r);}
function copy(a){return a.map(function(r){return ws({id:r.id,n:r.n,x:r.x,y:r.y,w:r.w,h:r.h},r);});}
function bare(a){return a.map(function(r){return ws({n:r.n,x:r.x,y:r.y,w:r.w,h:r.h},r);});}
/* 보고서에 넣을 자료. 콘도명 · 동호수 · 직원이 붙인 배치도 이름은 넣지 않음(고객에게 그대로 내려가는 문서) */
function out(s){var P={};Object.keys(s.pins).sort().forEach(function(k){var p=s.pins[k];P[k]=pin(r2(p.x),r2(p.y),p.f);});
  var o={v:1,w:GC,h:GR,rooms:bare(s.rooms),flip:!!s.flip,pins:P};if(s.pid)o.pid=s.pid;if(s.outs&&s.outs.length)o.outs=s.outs.map(function(p){return outNew(r2(p.x),r2(p.y),p.f,p);});return o;}
function byId(a,id){return a.filter(function(r){return r.id===id;})[0]||null;}
function roomAt(R,x,y){x=Math.min(GC-.001,x);y=Math.min(GR-.001,y);return R.filter(function(r){return inside(r,x,y);})[0]||
  R.filter(function(r){return touch(r,x,y);})[0]||null;}

/* ══ 실외기 ══ 방 안 또는 바깥벽 바로 바깥 */
var OUTD=.9,OUTW=24,OUTMAX=20,OUTN={ko:['실외기','멀티 실외기'],en:['Outdoor unit','Multi outdoor unit']};
/* ── 바로 옆 칸에 나란히 놓은 실외기 ── 저장 칸은 따로 없음: 같은 방 · 같은 외벽에서 x 나 y 가 같고 꼭 1칸 떨어진 것이 「붙은 것」
   그림은 칸이 아니라 px 로 붙임(SGAP) → 화면이 넓어도 떨어지지 않고 좁아도 겹치지 않음. 새로 놓거나 끌어 놓을 때는 바로 옆 칸에 붙거나, 가장 좁은 화면에서도 겹치지 않을 만큼 떨어짐(clash) */
var SHIFT=' 자리가 모자라 옆의 실외기를 조금 옮겼습니다.',SGAP=2,CMIN=18,ROWX=3.2,SD4=[[0,1],[1,0],[0,-1],[-1,0]],DW={b:['아래쪽',[0,1]],t:['위쪽',[0,-1]],l:['왼쪽',[-1,0]],r:['오른쪽',[1,0]]};
function clash(p,q){return fl(p)===fl(q)&&Math.abs(p.x-q.x)<1.43&&Math.abs(p.y-q.y)<1.25;}
/* 묶음(outGroups)마다 null(혼자) 또는 붙은 줄 {c 줄의 묶음들(화면에서 왼쪽 → 오른쪽, 위 → 아래), v 세로 한 줄이면 1 · 가로 한 줄이면 0 · 섞이면 -1, a 줄 가운데 자리, ox,oy 가운데에서 띄울 px, hx,hy 줄 전체 크기의 반(px), top 첫째, r 방(바깥이면 null)} */
function outRows(R,L,flip){
  var G=outGroups(L),room=G.map(function(g){return outRoom(R,L[g[0]]);}),N=G.map(function(){return null;}),done={};
  function step(i,j){var p=L[G[i][0]],q=L[G[j][0]],x=q.x-p.x,y=q.y-p.y;if(fl(p)!==fl(q)||room[i]!==room[j])return null;
    return Math.abs(y)<.015&&Math.abs(Math.abs(x)-1)<.015?[x>0?1:-1,0]:Math.abs(x)<.015&&Math.abs(Math.abs(y)-1)<.015?[0,y>0?1:-1]:null;}
  function box4(Q,f){var a=1e9,b=-1e9;Q.forEach(function(q){var v=f(q);a=Math.min(a,v[0]-v[1]);b=Math.max(b,v[0]+v[1]);});return [(a+b)/2,(b-a)/2];}
  G.forEach(function(g,i){if(done[i])return;done[i]=1;var Q=[[i,0,0]],k,j,d;
    for(k=0;k<Q.length;k++)for(j=0;j<G.length;j++)if(!done[j]&&(d=step(Q[k][0],j))){done[j]=1;Q.push([j,Q[k][1]+d[0]*(OUTW+SGAP),Q[k][2]+d[1]*((ouH(G[Q[k][0]].length)+ouH(G[j].length))/2+SGAP)]);}
    if(Q.length<2)return;Q.sort(function(a,b){return Math.abs(a[2]-b[2])>12?a[2]-b[2]:(a[1]-b[1])*(flip?-1:1);});
    var c=Q.map(function(q){return G[q[0]];}),X=box4(Q,function(q){return [q[1],OUTW/2];}),Y=box4(Q,function(q){return [q[2],ouH(G[q[0]].length)/2];}),x=box4(Q,function(q){return [L[G[q[0]][0]].x,0];}),y=box4(Q,function(q){return [L[G[q[0]][0]].y,0];}),v=x[1]<.02?1:y[1]<.02?0:-1;
    Q.forEach(function(q,n){N[q[0]]={c:c,v:v,a:{x:x[0],y:y[0]},ox:q[1]-X[0],oy:q[2]-Y[0],hx:X[1],hy:Y[1],top:!n,r:room[i]};});});
  return N;}
/* 줄의 이름을 하나로 적을 때: 「실외기1·2」 · 「실외기 2대 · 실외기3」. 화면에 보이는 차례대로 */
function rowTag(L,c,en){
  var T=[];c.forEach(function(g){var m=!!L[g[0]].m,u=T[T.length-1],n=g.length<2?(/\d+$/.exec(outName(L,g[0],en))||[''])[0]:'';if(n&&u&&u.n&&u.m===m){u.n.push(n);return;}T.push(n?{m:m,n:[n]}:{t:outTag(L,g[0],en)});});
  return T.map(function(u){return u.t||OUTN[en?'en':'ko'][+u.m]+(en?(u.n.length>1?'s ':' '):'')+u.n.join('·');}).join(' · ');}
/* 폭이 1칸인 세로 방 r 의 줄: s 이름을 적을 쪽(l · r, 방이 없는 쪽 먼저) · n 방 이름을 적을 곳({y} 방 안의 빈자리 · 'b' 't' 방 바로 밖 아래 · 위 · '' 자리 없음). 그런 방이 아니면 null */
function rowSlim(R,L,r){
  if(!r||!slim(r)||r.h<=r.w)return null;var F=onF(R,fl(r)),c=calm(r),e=c.y,b=null,U=[];
  function open_(f){return !F.some(function(q){return q!==r&&f(q);});}
  function wide(q){return q.y<r.y+r.h&&q.y+q.h>r.y;}function tall(q){return q.x<r.x+r.w&&q.x+q.w>r.x;}
  function bare_(y){return !L.some(function(p){return fl(p)===fl(r)&&!outRoom(R,p)&&Math.abs(p.x-r.x-r.w/2)<2&&Math.abs(p.y-y)<1.6;});}
  outGroups(L).forEach(function(g){var p=L[g[0]],h=ouH(g.length)/2/CMIN;if(outRoom(R,p)===r)U.push([p.y-h,p.y+h]);});U.sort(function(a,d){return a[0]-d[0];}).concat([[c.y+c.h,0]]).forEach(function(u){if(!b||u[0]-e>b[1]-b[0])b=[e,u[0]];e=Math.max(e,u[1]);});
  return {s:open_(function(q){return wide(q)&&q.x+q.w===r.x;})?'l':'r',n:b[1]-b[0]>=1?{y:(b[0]+b[1])/2,h:b[1]-b[0]}:open_(function(q){return tall(q)&&q.y===r.y+r.h;})&&bare_(r.y+r.h)?'b':open_(function(q){return tall(q)&&q.y+q.h===r.y;})&&bare_(r.y)?'t':''};}
/* 자리 (x,y) 에 놓을 수 있는지. o = 기준이 되는 실외기(같은 방 · 같은 외벽), row = 그 줄(바로 옆이라 겹침을 따로 봄), skip = 셈에서 뺄 것, ac = 에어컨과 떨어질 칸 */
function canAt(st,o,x,y,row,skip,ac){
  var r=outRoom(st.rooms,o),q,p={x:x,y:y,f:o.f},m=.43;
  if(r){if(![[m,0],[-m,0],[0,m],[0,-m]].every(function(d){return inside(r,x+d[0],y+d[1]);}))return false;}
  else{if(outRoom(st.rooms,p))return false;q=rim(lay1(st.rooms,o),x,y);if(!q||Math.abs(q.x-x)+Math.abs(q.y-y)>.03)return false;}
  if(st.outs.some(function(u,j){return skip.indexOf(j)<0&&(row.indexOf(j)>=0?fl(u)===fl(p)&&Math.abs(u.x-x)<.9&&Math.abs(u.y-y)<.9:clash(u,p));}))return false;
  return !Object.keys(st.pins||{}).some(function(k){var u=st.pins[k];return fl(u)===fl(p)&&(u.x-x)*(u.x-x)+(u.y-y)*(u.y-y)<ac*ac;});}
function flat(C){return [].concat.apply([],C);}
/* i 가 든 줄의 묶음들. 혼자면 하나. skip = 옮기는 중이라 없는 셈 치는 것 */
function rowOf(st,i,skip){
  var M=st.outs.map(function(p,j){return j;}).filter(function(j){return skip.indexOf(j)<0;}),L=M.map(function(j){return st.outs[j];}),n=M.indexOf(i),G=outGroups(L),k=G.map(function(g){return g.indexOf(n)>=0;}).indexOf(true),w=outRows(st.rooms,L)[k];
  return (w?w.c:[G[k]]).map(function(g){return g.map(function(j){return M[j];});});}
/* 실외기 i 의 줄에 바로 붙는 빈자리들 [{x,y,g 붙는 묶음,d 방향}] */
function slots(st,i,skip){
  var o=[],C=rowOf(st,i,skip),row=flat(C);C.forEach(function(g){var p=st.outs[g[0]];SD4.forEach(function(d){var x=r2(p.x+d[0]),y=r2(p.y+d[1]);if(canAt(st,p,x,y,row,skip,1.3))o.push({x:x,y:y,g:g,d:d});});});return o;}
/* i 의 d 방향 바로 옆 칸(이미 붙은 것이 있으면 그다음 칸) → {x,y, mv 자리를 만들려고 밀 것 [[차례들],dx,dy]} 또는 null */
function slotAt(st,i,d,skip){
  var C=rowOf(st,i,skip),row=flat(C),p=st.outs[i],x=p.x,y=p.y,n,u,v,all=row.concat(skip);
  function by(q){var o=st.outs[q[0]];return Math.abs(o.x-x)<.03&&Math.abs(o.y-y)<.03;}
  do{x+=d[0];y+=d[1];}while(C.some(by));
  if(canAt(st,p,x,y,row,skip,1.3))return {x:r2(x),y:r2(y)};
  for(n=1;n<28;n++){u=-d[0]*n*.05;v=-d[1]*n*.05;if(canAt(st,p,x+u,y+v,row,all,1.3)&&C.every(function(g){var q=st.outs[g[0]];return canAt(st,q,q.x+u,q.y+v,row,all,1.2);}))return {x:r2(x+u),y:r2(y+v),mv:[row,r2(u),r2(v)]};}
  return null;}
function outShift(L,mv){if(mv)mv[0].forEach(function(j){L[j].x=r2(L[j].x+mv[1]);L[j].y=r2(L[j].y+mv[2]);});}
/* 「바로 옆에 놓기」에서 누를 수 있는 쪽(배치도에 보이는 방향) {b,t,l,r: slotAt} 와 best = 자리가 가장 많은 쪽 */
function outWays(st,i){
  var o={best:''},m=-1,p=st.outs[i],R=outRoom(st.rooms,p);Object.keys(DW).forEach(function(k){
    var d=DW[k][1],q=slotAt(st,i,st.flip?[-d[0],0+d[1]]:d,[]),n=0,e=st.flip?-d[0]:d[0];if(!q)return;o[k]=q;while(n<30&&(R?inside(R,q.x+e*n*.2,q.y+d[1]*n*.2):canAt(st,p,q.x+e*n*.2,q.y+d[1]*n*.2,[],st.outs.map(function(u,j){return j;}),0)))n++;
    if(R&&(R.h>R.w)===!!d[1])n+=15;if(q.mv)n-=8;if(n>m){m=n;o.best=k;}});return o;}
/* 방 이름을 골라 놓기(보관함) → {p 자리, mv}. 그 방에 가까이 놓인 실외기가 있으면 바로 옆 칸에 붙임 */
function outSpot(st,r,k){
  var skip=k==='+'?[]:outPile(st.outs,k),M=st.outs.map(function(p,j){return j;}).filter(function(j){return skip.indexOf(j)<0&&!st.outs[j].up&&outRoom(st.rooms,st.outs[j])===r;}),
    q=spot(r,2,M.map(function(j){return st.outs[j];}).concat(Object.keys(st.pins).map(function(l){return st.pins[l];}).filter(function(p){return at(st.rooms,p)===r;}))),b=null,S=null;
  function far(t){return (t.x-q.x)*(t.x-q.x)+(t.y-q.y)*(t.y-q.y);}
  M.forEach(function(j){var d=far(st.outs[j]);if(d<4&&(!b||d<b.d))b={d:d,j:j};});
  if(b){S=slots(st,b.j,skip).sort(function(a,c){return far(a)-far(c);})[0];SD4.some(function(d){return S=S||slotAt(st,b.j,d,skip);});}
  return S?{p:pin(S.x,S.y,r.f),mv:S.mv}:{p:pin(q.x,q.y,r.f)};}
/* 그림: 일반은 팬 하나와 바람구멍, 멀티는 팬 둘 */
function outIcon(m,w){var f=function(x,q){return '<circle cx="'+x+'" cy="12.500" r="'+q+'"/><path d="M'+x+' 12.500v-'+(q-2)+'M'+x+' 12.500l'+r2(q*.6)+' '+r2(q*.35)+'M'+x+' 12.500l-'+r2(q*.6)+' '+r2(q*.35)+'"/>';};w=w||OUTW;
  return '<svg viewBox="0 0 30 26" width="'+w+'" height="'+Math.round(w*26/30)+'" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 23.500v1.500M23 23.500v1.500"/><rect x="1.500" y="1.500" width="27" height="22" rx="3" fill="#fff"/>'+(m?f(8.7,5.2)+f(21.3,5.2):f(11.5,7)+'<path d="M22.500 8h2.500M22.500 12.500h2.500M22.500 17h2.500"/>')+'</svg>';}
/* 쌓인 묶음의 그림: 위에서부터 세 대까지 층층이. M = 멀티인지(위 → 아래) */
function pileIcon(M,w){
  var n=Math.min(M.length,3),h=n<3?14:10.4,H=3+n*h+(n-1)*1.2,o='';w=w||OUTW;
  M.slice(0,3).forEach(function(m,i){var y=1.5+i*(h+1.2),c=r2(y+h/2),q=n<3?4.2:2.900,f=function(x){return '<circle cx="'+x+'" cy="'+c+'" r="'+q+'"/>';};
    o+='<rect x="1.500" y="'+r2(y)+'" width="27" height="'+h+'" rx="2.500" fill="#fff"/>'+(m?f(8.7)+f(21.3):f(10)+'<path d="M19 '+r2(c-2)+'h5M19 '+r2(c+2)+'h5"/>');});
  return '<svg viewBox="0 0 30 '+r2(H)+'" width="'+w+'" height="'+Math.round(w*H/30)+'" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+o+'</svg>';}
/* ── 위아래로 쌓인 묶음 ── */
function outPile(L,i){var a=i,b=i;while(a>0&&L[a].up)a--;while(L[b+1]&&L[b+1].up)b++;var o=[];for(;a<=b;a++)o.push(a);return o;}   /* i 가 든 묶음의 차례들(아래 → 위). 혼자면 [i] */
function outGroups(L){return L.map(function(p,i){return i;}).filter(function(i){return !L[i].up;}).map(function(i){return outPile(L,i);});}
/* 묶음 이름 「실외기 3대」. 똑같은 이름이 둘 이상이면 ① ② 를 붙임. 혼자면 outName */
function outTag(L,i,en){
  function nm(g){var m=g.every(function(j){return L[j].m;}),n=g.length;return en?n+' '+(m?'multi outdoor units':'outdoor units'):OUTN.ko[+m]+' '+n+'대';}
  var g=outPile(L,i),t,S;if(g.length<2)return outName(L,i,en);t=nm(g);S=outGroups(L).filter(function(q){return q.length>1&&nm(q)===t;});return t+(S.length>1?' '+String.fromCharCode(9312+S.map(function(q){return q[0];}).indexOf(g[0])):'');}
/* 묶음에서 몇 번째인지. n 대 중 위에서 k(0부터) */
function outLv(n,k,en){
  if(n<4)return (en?n===2?['Top','Bottom']:['Top','Middle','Bottom']:n===2?['위','아래']:['위','가운데','아래'])[k];
  var q=k+1,e=k===0?1:k===n-1?2:0;return en?q+(q%10===1&&q!==11?'st':q%10===2&&q!==12?'nd':q%10===3&&q!==13?'rd':'th')+['',' (top)',' (bottom)'][e]:q+'번째'+['','(맨 위)','(맨 아래)'][e];}
function outPick(L,cur,i){return cur!==''&&cur!=='+'&&L[cur]&&outPile(L,cur).indexOf(i)>=0?'':outPile(L,i).pop();}   /* 그림의 묶음을 누름: 맨 위 한 대를 고르고, 이미 고른 묶음이면 풂 */
function outMove(L,i,p){outPile(L,i).forEach(function(j){delete L[j].f;Object.assign(L[j],pin(p.x,p.y,p.f));});}   /* 묶음은 함께 움직임 */
/* 고른 한 대(i)에 할 일 → {i 새 차례, t 알릴 글자, wn}. add 위에 한 대 쌓기 · b t l r 바로 옆 칸(아래 · 위 · 왼 · 오른쪽, 보이는 그림 기준)에 한 대 더 · up · down 위아래 순서 · off 묶음에서 빼기 · del 지우기 · pile 따로 놓인 묶음 to 위로 쌓기 */
function outDo(st,i,k,to){
  var L=st.outs,g=outPile(L,i),p=L[i],n=g.length,at_=g.indexOf(i),j,q,X,nm=outName(L,i);delete st.one;
  function cut(a){var c=L.splice(a,1)[0];if(!c.up&&L[a]&&L[a].up)delete L[a].up;delete c.up;return c;}   /* 빼낸 자리는 위의 것이 내려와 메움 */
  if(k==='add'){if(L.length>=OUTMAX)return {i:i,t:'실외기는 '+OUTMAX+'대까지 놓을 수 있습니다.',wn:true};
    q=pin(p.x,p.y,p.f);q.up=true;j=g[n-1]+1;L.splice(j,0,q);return {i:j,t:'위에 한 대를 쌓았습니다. 종류와 연결된 에어컨을 눌러 주세요. 안 골라도 됩니다.'};}
  if(DW[k]){if(L.length>=OUTMAX)return {i:i,t:'실외기는 '+OUTMAX+'대까지 놓을 수 있습니다.',wn:true};
    q=outWays(st,i)[k];if(!q)return {i:i,t:'그쪽에는 놓을 자리가 없습니다.',wn:true};
    outShift(L,q.mv);L.push(pin(q.x,q.y,p.f));return {i:L.length-1,t:'바로 옆 '+DW[k][0]+'에 한 대를 더 놓았습니다. 종류와 연결된 에어컨을 눌러 주세요. 안 골라도 됩니다.'+(q.mv?SHIFT:'')};}
  if(k==='up'||k==='down'){j=g[at_+(k==='up'?1:-1)];if(j==null)return {i:i,t:k==='up'?'맨 위입니다.':'맨 아래입니다.'};
    X=L[j];L[j]=p;L[i]=X;q=!!p.up;if(X.up)p.up=true;else delete p.up;if(q)X.up=true;else delete X.up;return {i:j,t:'순서를 바꿨습니다. 이 실외기는 '+outLv(n,n-1-g.indexOf(j))+'입니다.'};}
  if(k==='del'){cut(i);return {i:n<2?'':Math.min(i,g[n-1]-1),t:josa(nm,'을','를')+' 지웠습니다.'+(n>2?' 묶음에는 '+(n-1)+'대가 남았습니다.':'')};}
  if(k==='off'){if(n<2)return {i:i,t:''};X=cut(i);j=g[n-1];L.splice(j,0,X);q=slots(st,g[0],[j])[0]||outNear({rooms:st.rooms,pins:st.pins,outs:L.filter(function(u){return u!==X;})},X);outMove(L,j,q);return {i:j,t:'묶음에서 빼서 옆에 따로 놓았습니다. 끌어서 자리를 맞춰 주세요.'};}
  if(k==='pile'){if(!L[to]||g.indexOf(to)>=0)return {i:i,t:''};X=g.map(function(a){return L[a];});q=L[to];L.splice(g[0],n);j=outPile(L,L.indexOf(q)).pop()+1;
    X.forEach(function(x){delete x.f;Object.assign(x,pin(q.x,q.y,q.f));x.up=true;});L.splice.apply(L,[j,0].concat(X));return {i:j+at_,t:'위로 쌓았습니다. '+outTag(L,j)+'가 위아래로 달려 있습니다.'};}
  return {i:i,t:''};}
/* 묶음에서 뺀 실외기를 놓을 가까운 빈 자리 */
function outNear(st,p){
  var R=lay1(st.rooms,p),r0=outRoom(st.rooms,p),O=Object.keys(st.pins||{}).map(function(k){return st.pins[k];}).concat(st.outs).filter(function(q){return fl(q)===fl(p);}),b=null;
  function gap(q){return O.reduce(function(m,o){return Math.min(m,Math.sqrt((q.x-o.x)*(q.x-o.x)+(q.y-o.y)*(q.y-o.y)));},9);}
  (r0?[1,0]:[0]).forEach(function(inr){if(b&&b.g>=1.7)return;[2,2.6,3.4,4.5].forEach(function(m){for(var a=0;a<16;a++){var x=p.x+Math.cos(a*Math.PI/8)*m,y=p.y+Math.sin(a*Math.PI/8)*m,q=inr?into([r0],x,y):rim(R,x,y),g,d;if(!q)continue;
    g=gap(q);d=(q.x-p.x)*(q.x-p.x)+(q.y-p.y)*(q.y-p.y);if(!b||(g>=1.7?b.g<1.7||d<b.d:g>b.g))b={x:q.x,y:q.y,g:g,d:d};}});});
  return b?pin(r2(b.x),r2(b.y),p.f):p;}
/* 이름: 같은 종류가 한 대면 번호 없이, 여러 대면 놓은 차례대로 번호. 실외기1 · 실외기2 · 멀티 실외기 */
function outName(L,i,en){var m=!!L[i].m,S=L.filter(function(p){return !!p.m===m;});return OUTN[en?'en':'ko'][+m]+(S.length>1?(en?' ':'')+(S.indexOf(L[i])+1):'');}
function outArt(L,g,w){return g.length<2?outIcon(L[g[0]].m,w):pileIcon(g.slice().reverse().map(function(j){return !!L[j].m;}),w);}
function byNo(a,b){return a.localeCompare(b,'en',{numeric:true});}
function outNew(x,y,f,q){var p=pin(x,y,f);if(q&&q.m)p.m=true;if(q&&q.ac&&q.ac.length)p.ac=q.ac.slice().sort(byNo);if(q&&q.up)p.up=true;return p;}
function outsCopy(L){return JSON.parse(JSON.stringify(L||[]));}
function lay1(R,p){return levels(R).length<2&&p.f==null?R:onF(R,fl(p));}   /* 그 자리의 층 */
function outRoom(R,p){return p.x<0||p.y<0||p.x>=GC||p.y>=GR?null:lay1(R,p).filter(function(r){return inside(r,p.x,p.y);})[0]||null;}   /* 실외기가 놓인 방. 바깥이면 null */
/* (x,y) 에서 가장 가까운 「바깥벽 바로 바깥」 자리. R = 한 층의 방들. 옆의 다른 벽에 걸리지 않는 곳만 */
function rim(R,x,y){
  var m=cmap(R),K=Object.keys(m).map(function(k){return k.split(',').map(Number);}),b=null;
  function free(cx,cy){return !K.some(function(q){var dx=Math.max(q[0]-cx,0,cx-q[0]-1),dy=Math.max(q[1]-cy,0,cy-q[1]-1);return dx*dx+dy*dy<.15;});}
  K.forEach(function(q){var c=m[q[0]+','+q[1]][1];DIR.forEach(function(d,i){
    if(!(SD[c]&d[2]))return;var t=m[(q[0]+d[0])+','+(q[1]+d[1])];if(t&&SD[t[1]]&d[3])return;
    var h=!d[0],ax=q[0]+(i===1?1:0),ay=q[1]+(i===2?1:0),v=lim(h?x-ax:y-ay,0,1);
    [v,.3,.5,.7,0,1].forEach(function(u){[OUTD,.6,.5].some(function(o){var cx=ax+(h?u:d[0]*o),cy=ay+(h?d[1]*o:u),z=(cx-x)*(cx-x)+(cy-y)*(cy-y);if(!free(cx,cy))return false;if(!b||z<b.z-1e-9)b={z:z,x:cx,y:cy};return true;});});});});   /* 벽에서 OUTD 칸. 좁은 틈이면 더 가까이 */
  return b&&{x:b.x,y:b.y};
}
function outOk(R,p){if(outRoom(R,p))return true;var L=lay1(R,p),q=L.length&&rim(L,p.x,p.y);return !!q&&Math.abs(q.x-p.x)+Math.abs(q.y-p.y)<.4;}
/* 저장된 outs → 쓸 수 있는 것만 */
function outsIn(R,L){var had={};return Array.isArray(L)?L.filter(function(p){return !!p&&typeof p==='object'&&num(p.x)&&num(p.y)&&p.x>-2&&p.y>-2&&p.x<GC+2&&p.y<GR+2&&(p.f===undefined||FL.indexOf(p.f)>=0)&&outOk(R,p);}).slice(0,OUTMAX).map(function(p){
  var a=(Array.isArray(p.ac)?p.ac:[]).filter(function(n){if(typeof n!=='string'||!n.trim()||n.length>40||own(had,n))return false;return had[n]=true;});return outNew(p.x,p.y,p.f,{m:p.m===true||a.length>1,ac:a,up:p.up===true});}).map(function(p,i,A){var q=A[i-1];if(p.up&&!(q&&same2(p,q)))delete p.up;return p;}):[];}
function same2(p,q){return r2(p.x)===r2(q.x)&&r2(p.y)===r2(q.y)&&fl(p)===fl(q);}
/* 이 집에 쓸 실외기: 집에 따로 정한 것이 있으면 그것만, 없으면 배치도의 기본 위치 (pinsOf 와 같은 규칙) */
function outsOf(plan,unit){function ar(v){return v&&Array.isArray(v.outs)?v.outs:[];}var a=ar(unit);return a.length?a:ar(plan);}
function outsEq(a,b){a=a||[];b=b||[];function k(p){return !p?'':JSON.stringify([r2(p.x),r2(p.y),fl(p),!!p.m,(p.ac||[]).slice().sort(),!!p.up]);}return a.length===b.length&&a.every(function(p,i){return k(p)===k(b[i]);});}
/* 방 배치가 바뀐 뒤의 실외기 → {L 남은 것, lost 빠진 수}. 방 안의 것은 에어컨 핀과 같은 규칙(mv = 방을 따라 옮김 carry, 아니면 같은 방 안에 남은 것만 keep), 바깥 것은 가까운 바깥벽 밖으로 다시 붙이고 멀면 뺌 */
function outsTo(from,to,L,mv){
  var o=[],n=0,M=[];outsCopy(L).forEach(function(p){
    var a=outRoom(from,p),T,b,q=null;if(a){if(mv)q=carry(from,to,p);else{b=outRoom(to,p);q=b&&(fold(b.n)===fold(a.n)||covers(b,a))?p:null;}}
    else{T=lay1(to,p);b=T.length?rim(T,p.x,p.y):null;q=b&&(b.x-p.x)*(b.x-p.x)+(b.y-p.y)*(b.y-p.y)<=6.25?b:null;}
    if(q){p.x=r2(q.x);p.y=r2(q.y);M.push(o.push(p)-1);}else{n++;M.push(-1);}});   /* 묶음은 자리가 같아 함께 남거나 함께 빠짐 */
  /* 붙은 줄은 방이 늘거나 줄어도 붙은 채로: 먼저 놓은 것을 기준으로 다시 붙이고, 들어가지 않으면 줄을 조금 밀어 봄. 그래도 안 되면 저마다의 자리 그대로 */
  var K=outsCopy(L);outRows(from,K).forEach(function(w){if(!w||!w.top)return;var C=w.c.filter(function(g){return M[g[0]]>=0;}),a,A,T,b=null;if(C.length<2)return;
    a=C.reduce(function(x,g){return g[0]<x[0]?g:x;});A=o[M[a[0]]];T=C.map(function(g){return {g:g,x:A.x+K[g[0]].x-K[a[0]].x,y:A.y+K[g[0]].y-K[a[0]].y};});
    [[1,0],[0,1]].forEach(function(d){for(var i=0;i<80;i++){if(b&&i>=b[0])return;var v=(i%2?1:-1)*Math.ceil(i/2)*.05;if(T.every(function(t){return canAt({rooms:to,outs:[]},A,t.x+d[0]*v,t.y+d[1]*v,[],[],0);})){b=[i,d[0]*v,d[1]*v];return;}}});
    if(b)T.forEach(function(t){t.g.forEach(function(j){var p=o[M[j]];p.x=r2(t.x+b[1]);p.y=r2(t.y+b[2]);});});});
  return {L:o,lost:n};}
/* ── 연결된 에어컨: 이름 ↔ 번호 ── st = {rooms, seen:{번호:위치 이름}, outs}. 고치는 동안에는 언제나 번호(ac), 보관함에는 이름 */
function outsLib(R,L){return outsIn(R,L).map(function(p){p.un=p.ac||[];delete p.ac;return p;});}   /* 보관함 것을 읽어 옴. outsJoin 이 번호를 찾아 줌 */
/* 아직 맞는 에어컨이 없는 이름(un)을 지금 에어컨과 잇기. 글자가 같은 것 먼저, 없으면 같은 자리를 말하는 것이 하나일 때만(거실 = 거실1, 안방 ≠ 안방2) */
function outsJoin(st){
  var S=st.seen,K=Object.keys(S),used={},ch=false,names=[];st.outs.forEach(function(p){(p.ac||[]).forEach(function(l){used[l]=1;});names=names.concat(p.un||[]);});
  [0,1].forEach(function(near){st.outs.forEach(function(p){if(!p.un||!p.un.length)return;p.un=p.un.filter(function(n){
    var L=K.filter(function(l){return S[l]&&!used[l]&&(near?sameLoc(st.rooms,S[l],n)&&!names.some(function(x){return x!==n&&fold(x)===fold(S[l]);}):fold(S[l])===fold(n));});if(!L.length||(near&&L.length>1))return true;
    used[L[0]]=1;(p.ac=p.ac||[]).push(L[0]);(p.au=p.au||{})[L[0]]=n;ch=true;return false;});});});
  return ch;}
/* 보관함에 넣을 모양: 번호 → 이름. 지금 없는 에어컨의 이름(un)도 남김 */
function outsName(st){
  var had={};return (st.outs||[]).map(function(p){var a=[];(p.ac||[]).map(function(l){var n=st.seen[l]||'',u=p.au&&p.au[l];return u&&n&&sameLoc(st.rooms,n,u)?u:n;}).concat(p.un||[]).forEach(function(n){if(n&&!/^__.*__$/.test(n)&&!own(had,n)){had[n]=1;a.push(n);}});
    return outNew(r2(p.x),r2(p.y),p.f,{m:p.m,ac:a,up:p.up});});}
/* 「연결된 에어컨」에서 l 을 누름 → 알릴 글자. st.one = 일반으로 바꾸려고 남길 한 대를 고르는 중 */
function outTap(st,i,l){
  var L=st.outs,p=L[i],nm=l+(st.seen[l]?' '+st.seen[l]:''),was=-1,wn,a=p.ac||[];
  if(st.one===i+1){delete st.one;off();p.ac=[l];p.un=[];delete p.m;return nm+'만 남기고 일반 실외기로 바꿨습니다.';}
  if(a.indexOf(l)>=0){p.ac=a.filter(function(x){return x!==l;});return nm+' 연결을 풀었습니다.';}
  L.forEach(function(q,j){if(j!==i&&(q.ac||[]).indexOf(l)>=0)was=j;});wn=was<0?'':outName(L,was);off();(p.ac=p.ac||[]).push(l);
  a=p.ac.length+(p.un||[]).length>1&&!p.m;if(a)p.m=true;
  return josa(nm,'을','를')+' '+(wn?wn+'에서 이 실외기로 옮겨 연결했습니다.':'연결했습니다.')+(a?' 두 대 이상이라 멀티 실외기로 바꿨습니다.':'');
  function off(){L.forEach(function(q){if(q.ac)q.ac=q.ac.filter(function(x){return x!==l;});if(q.un)q.un=q.un.filter(function(n){return fold(n)!==fold(st.seen[l]);});});}
}
/* 종류 고르기 → {t 알릴 글자, wn} . 여러 대가 연결된 멀티를 일반으로 바꾸려면 남길 한 대를 먼저 고르게 함 */
function outKind(st,i,m){
  var p=st.outs[i],n=(p.ac||[]).length,u=(p.un||[]).slice();delete st.one;
  if(m){p.m=true;return {t:'멀티 실외기로 정했습니다. 연결된 에어컨을 모두 눌러 주세요.'};}
  if(!p.m)return {t:'일반 실외기입니다.'};
  if(n>1){st.one=i+1;return {t:'에어컨 '+n+'대가 연결돼 있습니다. 일반 실외기에는 1대만 연결합니다. 남길 에어컨 한 대를 눌러 주세요.',wn:true};}
  if(n)p.un=[];else p.un=u.slice(0,1);u=n?u:u.slice(1);delete p.m;return {t:'일반 실외기로 정했습니다.'+(u.length?' 이번에 점검하지 않는 '+u.join(', ')+' 연결은 뺐습니다.':''),wn:!!u.length};}
/* 묶음이면 위에서부터의 목록, 종류 단추 둘, 연결된 에어컨 단추들, 쌓기 단추. i<0 이면 새로 놓는 중(m = 놓을 종류). at(할 일,값) = 단추에 붙일 속성 */
function outBox(st,i,m,at){
  var p=st.outs[i],K=p?Object.keys(st.seen).sort(byNo):[],on=p?!!p.m:!!m,G=p?outPile(st.outs,i).reverse():[],n=G.length;
  function b(k,t,off){return '<button type="button" class="fp-b2"'+at('od',k)+(off?' disabled':'')+'>'+t+'</button>';}
  return (n<2?'':'<h5>위에서부터 차례대로</h5><div class="fp-os" role="group" aria-label="위아래로 쌓인 실외기">'+G.map(function(j,k){var a=(st.outs[j].ac||[]).map(function(l){return st.seen[l]||l;}).concat(st.outs[j].un||[]).join(', ');
      return '<button type="button" class="fp-b2" aria-pressed="'+(j===i)+'"'+at('os',j)+'><i>'+outLv(n,k)+'</i><span>'+outName(st.outs,j)+(a?' <small>'+esc(a)+'</small>':'')+'</span></button>';}).join('')+'</div>'+(n>1?'<div class="fp-oa fp-ow">'+b('up','한 층 위로',G[0]===i)+b('down','한 층 아래로',G[n-1]===i)+b('off','묶음에서 빼기')+'</div>':''))+
    '<div class="fp-kd fp-k2" role="group" aria-label="실외기 종류">'+[0,1].map(function(k){return '<button type="button" class="fp-kb" aria-pressed="'+(on===!!k)+'"'+at('ok',k)+'>'+outIcon(k,36)+'<span>'+['일반 실외기','멀티 실외기'][k]+'</span></button>';}).join('')+'</div>'+
    (!p?'':'<h5>연결된 에어컨</h5>'+(K.length?'<div class="fp-oa">'+K.map(function(l){var me=(p.ac||[]).indexOf(l)>=0,j=me?-1:st.outs.map(function(q){return (q.ac||[]).indexOf(l)>=0;}).indexOf(true);
      return '<button type="button" class="fp-b2" aria-pressed="'+me+'"'+at('ol',l)+'><i>'+esc(l)+'</i>'+esc(st.seen[l]||'위치 안 정함')+(j<0?'':' <small>'+outName(st.outs,j)+'</small>')+'</button>';}).join('')+'</div>':'<p>에어컨을 먼저 놓으면 연결할 수 있습니다.</p>')+'<h5 class="fp-oh">위로 쌓기 <small>실제로 위아래로 달린 것. 그림에서는 같은 자리</small></h5><div class="fp-oa fp-ow">'+b('add','위에 한 대 쌓기')+'</div>'+
      '<h5 class="fp-oh">바로 옆에 놓기 <small>배치도에서 보이는 방향</small></h5><div class="fp-oa fp-ow fp-o4">'+(function(W){return ['t','b','l','r'].map(function(k){return b(k,'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+{t:'M8 13V3M4 7l4-4 4 4',b:'M8 3v10M4 9l4 4 4-4',l:'M13 8H3M7 4L3 8l4 4',r:'M3 8h10M9 4l4 4-4 4'}[k]+'"/></svg>'+DW[k][0]+(W.best===k?' <small>추천</small>':''),!W[k]);}).join('')+(W.best?'':'<p class="fp-o0">바로 옆에 놓을 자리가 없습니다. 다른 곳에 놓거나 실외기를 옮겨 주세요.</p>');})(outWays(st,i))+'</div>');}
/* 바깥에 놓인 것이 그림 밖으로 나가지 않게 넓힐 칸 [왼쪽, 위, 오른쪽, 아래]. 없으면 null → 그림이 예전과 똑같음 */
var PADX=2.7,PADY=1.6;   /* 고치는 화면. 고객 화면은 padOf 에서 한쪽만 넓힐 때 덜 넓힘 */
function padOf(R,L){
  var x0=99,y0=99,x1=0,y1=0,p=[0,0,0,0];R.forEach(function(r){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.h);});
  (L||[]).forEach(function(o){if(outRoom(R,o))return;var v=outPile(L,L.indexOf(o)).length>1?PADY:1.3;if(o.x<x0+.7)p[0]=PADX;if(o.y<y0+.7)p[1]=Math.max(p[1],v);if(o.x>x1-.7)p[2]=PADX;if(o.y>y1-.7)p[3]=Math.max(p[3],v);});
  if((L||[]).length>1)outRows(R,L).forEach(function(w){   /* 바로 옆 칸에 놓은 줄: 이름을 저마다 옆에 적을 자리, 좁은 방이면 방 이름을 밖에 적을 자리 */
    if(!w)return;var r=w.r,k=rowSlim(R,L,r);if(!r&&w.v===1){if(w.a.x<x0)p[0]=3.5;if(w.a.x>x1)p[2]=3.5;}if(!k)return;
    if(k.s==='l'&&r.x===x0)p[0]=Math.max(p[0],ROWX);if(k.s==='r'&&r.x+r.w===x1)p[2]=Math.max(p[2],ROWX);if(k.n==='b'&&r.y+r.h===y1)p[3]=Math.max(p[3],1);if(k.n==='t'&&r.y===y0)p[1]=Math.max(p[1],1);});
  if(!p[0]!==!p[2]&&p[p[0]?0:2]===PADX)p[p[0]?0:2]=2.2;return p.some(Boolean)?p:null;}
function outSide(R,p,flip){   /* 화면에서 볼 때 어느 바깥인지: '' 방 안 · h 위 · 아래 벽 밖 · l 왼쪽 · r 오른쪽 벽 밖. 이름을 벽 반대쪽으로 밀어 적는 데 씀 */
  if(outRoom(R,p))return '';var b=null;lay1(R,p).forEach(function(r){cells(r).forEach(function(q){var dx=p.x-lim(p.x,q[0],q[0]+1),dy=p.y-lim(p.y,q[1],q[1]+1),d=dx*dx+dy*dy;if(!b||d<b[0]-1e-9)b=[d,dx,dy];});});
  return !b||Math.abs(b[2])>=Math.abs(b[1])?'h':(b[1]>0)===!flip?'r':'l';}

/* 화면에서의 자리(css). 바깥 것은 그림 크기와 상관없이 외벽에 바짝 붙여 그림(저장된 x · y 는 그대로): 벽선 % + 그림 반 + 2px. 움푹 들어간 모서리면 옆벽과도 떨어뜨림. n = 묶음의 대수 */
function ouAt(P,p,flip,n,w){   /* w = 붙은 줄(outRows): 줄 가운데에서 px 로 띄우고, 방 안이면 줄이 벽을 넘지 않게(방보다 길면 가운데로) */
  var R=P.rooms,x=r2(px(P,w?w.a.x:p.x,flip))+'%',y=r2(py(P,w?w.a.y:p.y))+'%',E=[null,null],m;
  if(w)(function(){var q=w.r&&!w.r.s&&w.r,a,b;function on(v,lo,hi,h){return !q?v:'max('+r2(lo)+'% + '+h+'px, min('+r2(hi)+'% - '+h+'px, '+v+')) + min(0px, '+r2((hi-lo)/2)+'% - '+h+'px)';}
    if(w.v!==1){if(q){a=px(P,q.x,flip);b=px(P,q.x+q.w,flip);}x=on(x,Math.min(a,b),Math.max(a,b),w.hx)+sg(flip?-w.ox:w.ox);}
    if(w.v!==0)y=on(y,q&&py(P,q.y),q&&py(P,q.y+q.h),w.hy)+sg(w.oy);})();
  function sg(v){return !v?'':(v<0?' - ':' + ')+Math.abs(v)+'px';}
  function ca(v){return v.indexOf(' ')<0?v:'calc('+v+')';}
  if(outRoom(R,{x:p.x,y:p.y}))return {left:ca(x),top:ca(y)};
  m=cmap(R);Object.keys(m).forEach(function(k){var q=k.split(',').map(Number),c=m[k][1];DIR.forEach(function(d,i){
    if(!(SD[c]&d[2]))return;var t=m[(q[0]+d[0])+','+(q[1]+d[1])],h=!d[0],L,z;if(t&&SD[t[1]]&d[3])return;
    L=h?q[1]+(i===2?1:0):q[0]+(i===1?1:0);z=h?(p.y-L)*d[1]:(p.x-L)*d[0];if(z<=0||z>1.2||(h?p.x<q[0]||p.x>q[0]+1:p.y<q[1]||p.y>q[1]+1))return;
    if(!E[+h]||z<E[+h].z)E[+h]={z:z,L:L,s:h?d[1]:d[0]};});});
  function css(e,v,o,f,hz,far){if(!e)return ca(v);var s=hz&&flip?-e.s:e.s,w=r2(f(e.L+e.s*3.5/GU))+'% '+(s>0?'+ ':'- ')+o+'px';return far?'calc('+w+')':(s>0?'max(':'min(')+w+', '+v+')';}
  var a=E[0],b=E[1],ax=!!a&&(!b||a.z<=b.z);
  return {left:css(a,x,OUTW/2+2,function(v){return px(P,v,flip);},true,ax),top:css(b,y,ouH(n)/2+2,function(v){return py(P,v);},false,!!b&&!ax)};}
/* 붙은 줄의 표시: data-rg 줄 번호 · data-ri 줄에서 몇 번째 · data-rv 방향 · data-rn 하나로 적을 이름 · data-sd 이름을 적을 쪽 · data-sx 그쪽 벽의 자리(%) · data-rm 적을 곳이 없는 방 이름(실외기 이름 위에 함께) */
function rowAt(P,w,R,L,flip,g,o_,has){var en=o_.en,o={rg:null,ri:null,rv:null,rn:null,rm:null,sd:null,sx:null},k;if(!w)return o;k=rowSlim(R,L,w.r);o.rg=w.c.reduce(function(a,h){return Math.min(a,h[0]);},99);o.ri=w.c.map(function(h){return h[0];}).indexOf(g[0]);o.rv=w.v;o.rn=rowTag(L,w.c,en);if(k&&k.n===''&&!has[w.r.id]&&w.top)o.rm=shown(w.r.n,o_);if(k){o.sd=flip?k.s==='l'?'r':'l':k.s;o.sx=r2(px(P,k.s==='l'?w.r.x:w.r.x+w.r.w,flip));}return o;}
function ouH(n){return n<2?21:n<3?26:29;}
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
function build(R,all,raw,pad){   /* all = 집 전체(모든 층) — 층마다 같은 크기 · 같은 자리로 그림. raw = 만들기 창의 판 전체(12×10칸)에 맞춤 */
  var M=abs(R),x0=99,y0=99,x1=0,y1=0;(all||R).forEach(function(r){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.h);});
  var bw=x1-x0,bh=y1-y0,W=Math.max(bw,8)*GU+16,H=Math.max(bh,6)*GU+16,ox=(W-bw*GU)/2-x0*GU,oy=(H-bh*GU)/2-y0*GU,walls=[],doors=[],thin=[],cut={};if(raw){W=GC*GU;H=GR*GU;ox=oy=0;}if(pad){ox+=pad[0]*GU;oy+=pad[1]*GU;W+=(pad[0]+pad[2])*GU;H+=(pad[1]+pad[3])*GU;}   /* pad = 바깥에 놓은 실외기 자리(칸) */
  
  function at(x,y,m){return R.filter(function(r){return SD[stAt(r,x,y)]&m;})[0]||null;}   /* m = 그 칸의 이쪽 변까지 방인지(깎인 모서리) */
  function kind(a,b,d,x,y){if(own(M.X,ek(d,x,y)))return a&&b?0:3;if(a!==b&&(!a||!b))return 1;return a&&openTo(a,b)?own(M.W,ek(d,x,y))?2:0:a?2:0;}
  function scan(d,i,n,get,oi,oj){var k=0,from=0;for(var j=0;j<=n;j++){var c=j<n?get(j):0;if(c!==k){if(k)(k===3?thin:walls).push([d,i*GU+oi,from*GU+oj,j*GU+oj,k]);k=c;from=j;}}}
  for(var y=0;y<=GR;y++)scan('h',y,GC,function(j){return kind(at(j,y-1,4),at(j,y,1),'h',j,y);},oy,ox);
  for(var x=0;x<=GC;x++)scan('v',x,GR,function(j){return kind(at(x-1,j,2),at(x,j,8),'v',x,j);},ox,oy);
  Object.keys(M.X).forEach(function(k){var e=ep(k),x=e[1]*GU+ox,y=e[2]*GU+oy;cut[x+','+y]=cut[e[0]==='h'?x+GU+','+y:x+','+(y+GU)]=1;});   /* 지운 벽의 두 끝 */
  ['D','G'].forEach(function(t){Object.keys(M[t]).forEach(function(k){   /* 문 자리는 벽을 끊음. 벽 자료의 6 · 7번째 = 그 끝을 늘이지 않음 */
    var e=ep(k),h=e[0]==='h',c=h?e[2]*GU+oy:e[1]*GU+ox,n=t==='G'?JL:JB,a=(h?e[1]*GU+ox:e[2]*GU+oy)+n,z=a+GU*(t==='G'?2:1)-n*2,w=walls.filter(function(w){return w[0]===e[0]&&w[1]===c&&w[2]<a&&w[3]>z;})[0];if(!w)return;
    walls.push([w[0],c,z,w[3],w[4],1,w[6]]);w[3]=a;w[6]=1;doors.push([e[0],c,a,z,M[t][k]]);});});
  walls.sort(function(a,b){return b[4]-a[4];});
  var slant=[],dv={};   /* 비스듬한 벽(언제나 바깥 벽)과 그 끝점 */
  R.forEach(function(r){if(!r.s||!/[abcd]/.test(r.s))return;var g=ring(r);(g||[]).forEach(function(p,i){var q=g[(i+1)%g.length];if(p[0]===q[0]||p[1]===q[1])return;var e=[p[0]*GU+ox,p[1]*GU+oy,q[0]*GU+ox,q[1]*GU+oy];slant.push(e);dv[e[0]+','+e[1]]=dv[e[2]+','+e[3]]=1;});});
  return {w:W,h:H,ox:ox,oy:oy,walls:walls,thin:thin,cut:cut,slant:slant,dv:dv,rooms:R,all:all||R,doors:doors,wins:enc(Object.keys(M.N).map(function(k){var e=ep(k);return ['N',e[0],e[1],e[2],1];})).split(' ').filter(Boolean).map(function(t){t=t.slice(2).split(',').map(Number).concat(t[1]);return t[3]==='h'?['h',t[1]*GU+oy,t[0]*GU+ox,(t[0]+t[2])*GU+ox]:['v',t[0]*GU+ox,t[1]*GU+oy,(t[1]+t[2])*GU+oy];})};
}
function svg(P,o){
  o=o||{};var s='';if(o.zone)s+='<g class="fp-oz">'+P.rooms.map(function(r){return '<path d="M'+ring(r).map(function(p){return (p[0]*GU+P.ox)+' '+(p[1]*GU+P.oy);}).join('L')+'Z"/>';}).join('')+'</g>';   /* 실외기를 놓는 중: 놓을 수 있는 바깥 띠 */
  P.rooms.forEach(function(r){var tn=o.tint&&o.tint[r.id],tag=r.s?'<path':'<rect',at=r.s?'d="M'+ring(r).map(function(p){return (p[0]*GU+P.ox)+' '+(p[1]*GU+P.oy);}).join('L')+'Z"':'x="'+(r.x*GU+P.ox)+'" y="'+(r.y*GU+P.oy)+'" width="'+r.w*GU+'" height="'+r.h*GU+'"';
    s+=tag+' class="fp-r'+(tn?' '+tn:wet(r.n)?' wet':'')+'" '+at+'/>';if(o.hl===r.id)s+=tag+' class="fp-r hl" '+at+'/>';});
  s+=lines(P);
  return '<svg class="fp-svg'+(o.mini?' fp-mini':'')+'" viewBox="0 0 '+P.w+' '+P.h+'" aria-hidden="true"><g'+(o.flip?' transform="translate('+P.w+' 0) scale(-1 1)"':'')+'>'+s+'</g></svg>';
}
var JB=5,JL=10;   /* 문 양옆에 남기는 벽: 방문 · 긴 문 */
function lines(P){
  var s='';P.walls.forEach(function(w){var th=w[4]===1?3.5:1.75;function e(v){var p=w[0]==='h'?v+','+w[1]:w[1]+','+v;return w[4]===1&&P.dv[p]?1.45:own(P.cut,p)?stub(P,w,v):th;}s+=line(w[0],w[1],w[2]-(w[5]?0:e(w[2])),w[3]+(w[6]?0:e(w[3])),w[4]===1?'fp-w1':'fp-w2');});
  P.slant.forEach(function(q){var x=q[2]>q[0]?1.03:-1.03,y=q[3]>q[1]?1.03:-1.03;s+='<path class="fp-w1" d="M'+r2(q[0]-x)+' '+r2(q[1]-y)+'L'+r2(q[2]+x)+' '+r2(q[3]+y)+'"/>';});   /* 45도로 꺾이는 곳: 1.45 = 굵기 절반 × tan 22.5도 */
  return s+P.thin.map(function(w){return line(w[0],w[1],w[2],w[3],'fp-w0');}).join('')+marks(P);
}
/* 옆의 벽을 지워 끊긴 끝 v 를 얼마나 늘일지: 만나는 다른 벽의 굵기 절반까지. 만나는 벽이 없으면 그 자리에서 딱 끝남 */
function stub(P,w,v){var n=0;P.walls.forEach(function(q){if(q[0]!==w[0]?q[1]===v&&q[2]<=w[1]&&q[3]>=w[1]:q!==w&&q[1]===w[1]&&q[4]<w[4]&&(q[2]===v||q[3]===v))n=Math.max(n,q[4]===1?3.5:1.75);});return n;}
/* 창문: 벽 자리에 겹줄. 문: 끊긴 자리에 열린 문짝과 열리는 자리 */
function marks(P){
  return P.wins.map(function(w){return line(w[0],w[1],w[2]+1,w[3]-1,'fp-w1')+line(w[0],w[1],w[2]+3,w[3]-3,'fp-wi');}).join('')+P.doors.map(function(q){
    var h=q[0]==='h',n=q[3]-q[2],u=q[4]&1?q[3]:q[2],o=q[4]&1?q[2]:q[3],t=q[1]+(q[4]>1?n:-n),z=(q[4]>1)===!(q[4]&1)?0:1;if(!h)z=1-z;
    function p(a,b){return h?a+' '+b:b+' '+a;}return '<path class="fp-da" d="M'+p(o,q[1])+'A'+n+' '+n+' 0 0 '+(1-z)+' '+p(u,t)+'"/><path class="fp-dl" d="M'+p(u,q[1])+'L'+p(u,t)+'"/>';}).join('');
}
function px(P,x,flip){var v=(x*GU+P.ox)/P.w*100;return flip?100-v:v;}
function py(P,y){return (y*GU+P.oy)/P.h*100;}
/* 영어 화면의 방 이름: 목록 이름은 위 사전, 직접 적은 이름은 고객 화면이 에어컨 위치에 쓰는 번역(o.tr) 그대로 */
function shown(n,o){if(!o.en)return n;var e=enName(n);return e!==n||!o.tr?e:o.tr(n)||n;}
/* 방 이름의 세로 자리(칸): 가운데가 문짝과 겹치면 위아래로 조금 비킴. 문이 없으면 늘 가운데 */
function nameY(P,r,c){
  var y=c.y+c.h/2,x=(c.x+c.w/2)*GU+P.ox,w=Math.min(c.w*GU-6,r.n.length*13)/2,best=y,min=1e9;if(!P.doors.length)return y;
  [0,.3,-.3,.6,-.6,.9,-.9,1.2,-1.2].forEach(function(d){if(Math.abs(d)>c.h/2-.4)return;var t=(y+d)*GU+P.oy,n=0;
    P.doors.forEach(function(q){var h=q[0]==='h',k=q[3]-q[2],o=q[4]>1?0:-k,X=h?q[2]:q[1]+o,Y=h?q[1]+o:q[2],a=Math.min(x+w,X+k)-Math.max(x-w,X),b=Math.min(t+8,Y+k)-Math.max(t-8,Y);if(a>0&&b>0)n+=a*b;});
    if(n<min-1){min=n;best=y+d;}});return best;}
/* 가로로 긴 1칸 방은 위아래로 비킬 곳이 없으므로 이름을 옆으로 비킴. 다른 방은 늘 가운데 */
function nameX(P,r,c){
  var x=c.x+c.w/2,best=x,min=1e9,w=Math.min(c.w*GU-6,r.n.length*12)/2,y=(c.y+c.h/2)*GU+P.oy;if(!P.doors.length||c.h>1||c.w<2||!slim(r))return x;
  for(var i=0;i<c.w*4;i++){var d=(i%2?1:-1)*Math.ceil(i/2)*.5,t=(x+d)*GU+P.ox,n=0;if(Math.abs(d)*GU+w>c.w*GU/2-2)continue;
    P.doors.forEach(function(q){var h=q[0]==='h',k=q[3]-q[2],o=q[4]>1?0:-k,X=h?q[2]:q[1]+o,Y=h?q[1]+o:q[2],a=Math.min(t+w,X+k)-Math.max(t-w,X),b=Math.min(y+8,Y+k)-Math.max(y-8,Y);if(a>0&&b>0)n+=a*b;});if(n<min-1){min=n;best=x+d;}}
  return best;}
/* 실외기만 있는 방의 이름: 실외기 그림과 겹치지 않는 자리로 비킴. 실외기가 없는 방이면 '' */
function aside(P,r,c,o){
  var L=o.outs.filter(function(p){return outRoom(P.rooms,{x:p.x,y:p.y})===r;}),t=shown(r.n,o),best=null,w,x,y,k=slim(r),e=k?.5:.55;if(!L.length)return '';
  w=Math.min(c.w-.2,(t.length*(/[A-Za-z]/.test(t)?7:12.5)+4)/20);   /* 글자는 화면이 좁아도 크기가 같으므로 한 칸을 20px 로 봄 */
  function hit(p,X,Y,a,b,dy){var dx=Math.min(X+w/2,p.x+a)-Math.max(X-w/2,p.x-a),d=Math.min(Y+.3,p.y+dy+b)-Math.max(Y-.3,p.y+dy-b);return dx>0&&d>0?dx*d:0;}
  for(y=c.y+e;y<=c.y+c.h-e+1e-6;y+=(c.h-e*2)/4||9)for(x=c.x+w/2+.1;x<=c.x+c.w-w/2-.1+1e-6;x+=(c.w-w-.2)/6||9){
    var n=L.reduce(function(s,p){return s+hit(p,x,y,.8,.7,0)*4+(k?hit(p,x,y,2.8,.5,0):hit(p,x,y,o.en?1.7:1.1,.4,1)+hit(p,x,y,o.en?1.7:1.1,.4,-1)*.7);},0)+(Math.abs(x-c.x-c.w/2)+Math.abs(y-c.y-c.h/2))*.02;if(!best||n<best.n)best={n:n,x:x,y:y};}
  return !best?'':'<span class="fp-rn'+(c.w<=2?' fp-tiny':'')+'" data-cu="'+r2((c.h*GU-6)/P.h)+'" style="width:'+r2(w*GU/P.w*100)+'%;left:'+r2(px(P,best.x,o.flip))+'%;top:'+r2(py(P,best.y))+'%">'+esc(t)+'</span>';}
/* 그림 + 방 이름(핀이 없는 방만). data-cu = 직접 적은 이름이 쓸 수 있는 높이(그림 높이에 대한 비율) */
/* 붙은 줄이 있는 좁은 방의 이름: 방 안의 빈자리 → 방 바로 밖. 그런 방이 아니면 null */
function tuck(P,r,c,o){
  var k=o.rows&&o.rows.some(function(w){return w&&w.r&&w.r.id===r.id;})&&rowSlim(P.all,o.L,byId(P.all,r.id)),n=k&&k.n;if(!k)return null;if(!n)return '';
  var out_=typeof n==='string',y=out_?n==='b'?r.y+r.h:r.y:n.y;
  return '<span class="fp-rn fp-tiny"'+(out_?'':' data-cu="'+r2((n.h*GU-4)/P.h)+'" data-sl')+' style="width:'+r2((out_?3*GU:c.w*GU-4)/P.w*100)+'%;left:'+r2(px(P,c.x+c.w/2,o.flip))+'%;top:'+(out_?'calc('+r2(py(P,y))+'% '+(n==='b'?'+':'-')+' 12px)':r2(py(P,y))+'%')+'">'+esc(shown(r.n,o))+'</span>';}
function plane(P,o){
  return svg(P,o)+P.rooms.map(function(r){if(o.has&&o.has[r.id])return '';var c=calm(r),tk=tuck(P,r,c,o);if(tk!=null)return tk;var q=o.outs&&o.outs.length&&(!slim(r)||r.w>2)&&aside(P,r,c,o);if(q)return q;
    return '<span class="fp-rn'+(c.w<=2?' fp-tiny':'')+'"'+(slim(r)?' data-cu="'+r2((c.h*GU-4)/P.h)+'" data-sl'+(c.h>1?'="v"':''):listed(r.n)&&(r.s||c===r)?'':' data-cu="'+r2((c.h*GU-6)/P.h)+'"')+' style="width:'+r2((c.w*GU-(slim(r)?4:6))/P.w*100)+'%;left:'+r2(px(P,nameX(P,r,c),o.flip))+'%;top:'+r2(py(P,nameY(P,r,c)))+'%">'+esc(shown(r.n,o))+'</span>';}).join('');
}
function frame(P,pdf){   /* pdf = 그림의 가장 큰 높이(px), 화면이면 없음 */
  return 'aspect-ratio:'+P.w+'/'+P.h+';width:'+(pdf?Math.round(Math.min(440,pdf*P.w/P.h)):'min(100%,'+Math.round(560*P.w/P.h)+'px)')+(pdf?'px':'');}
/* 고객 화면 기호: 정상(흰 바탕 체크) · 조치 완료(초록 바탕 체크) · 관리 권장(노랑 느낌표) · 정비 필요(빨강 렌치) · 측정 불가(노랑 줄) · 기록 없음(회색, 위치만 — off) */
var CHK='<path d="M4.8 10.600l3.6 3.5 6.8-7.7"/>',IC={ok:CHK,done:CHK,care:'<path d="M10 4v7.200M10 15.600v.1"/>',na:'<path d="M5.4 10h9.200"/>',off:'<path d="M10 10v.1" stroke-width="6.500"/>'};
function icon(k,s){return k==='bad'?'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.3 6.600a5.8 5.8 0 0 1-7.7 7.200l-6.7 6.700a2.4 2.4 0 0 1-3.4-3.400l6.7-6.700a5.8 5.8 0 0 1 7.2-7.700l-3.5 3.5.6 2.7 2.7.6z"/></svg>':
  '<svg width="'+s+'" height="'+s+'" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[k]+'</svg>';}
function mark(k,s){return '<span class="fp-dot fp-'+k+'">'+icon(k,s)+'</span>';}
var WARN='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4L2.8 19.500h18.400zM12 10v4.500M12 17v.1"/></svg>';

/* 직접 적은 이름이 방 밖으로 넘치면 글자를 줄이고, 그래도 넘치면(긴 영어 번역) 방 안에서 자름. 목록 이름은 건드리지 않음
   sl = 폭이 1칸인 방('v' 는 세로로 김): 9px 까지 줄여도 안 들어가는 이름은, 세로로 긴 방이면 글자를 눕혀 적고 그래도 안 되면 적지 않음(out: 만들기 창은 자름) */
function squeeze(e,w,h,sl,out){
  var s=e.style;s.fontSize=s.lineHeight=s.maxHeight=s.overflow=s.overflowWrap=s.writingMode=s.whiteSpace=s.visibility='';if(e._w!=null){s.width=e._w;e._w=null;}if(!w||!h)return;
  function over(){return e.offsetHeight>h+1||e.scrollWidth>w+1;}
  function size(z){s.fontSize=z+'px';s.lineHeight=z+2+'px';return !over();}
  if(sl){s.overflowWrap=/[A-Za-z]{3}/.test(e.textContent)?'normal':'';if(!over()||[11,10,9].some(size))return;
    if(sl==='v'){e._w=s.width;s.width='auto';s.writingMode='vertical-rl';s.whiteSpace='nowrap';if([11,10,9].some(function(z){size(z);return e.offsetHeight<=h+1;}))return;s.width=e._w;e._w=null;s.writingMode=s.whiteSpace='';}
    if(out){s.visibility='hidden';return;}s.overflowWrap='';}
  else if(/[A-Za-z]{4}/.test(e.textContent)){s.overflowWrap='normal';if(!over()||[11,10,9].some(size))return;s.fontSize=s.lineHeight=s.overflowWrap='';}   /* 영어 낱말은 가운데서 끊기보다 글자를 먼저 줄임 */
  if(over()&&![11,10,9].some(size)){s.maxHeight=Math.max(1,Math.floor(h/11))*11+'px';s.overflow='hidden';}
}
function snug(s){[].forEach.call(s.querySelectorAll('.fp-rn[data-cu]'),function(e){if(e._w!=null){e.style.width=e._w;e._w=null;}squeeze(e,e.clientWidth,+e.getAttribute('data-cu')*s.clientHeight,e.hasAttribute('data-sl')?e.getAttribute('data-sl')||'h':'',true);});}
/* 이름표가 도면 밖으로 나가거나 다른 핀 · 이름표와 겹치지 않게: 아래가 막히면 위로 */
function fit(s){
  if(s&&!s.classList.contains('fp-stage')){[].forEach.call(s.querySelectorAll('.fp-stage'),fit);return;}   /* 층마다 따로 */
  if(!s||!s.isConnected)return;var R=s.getBoundingClientRect();if(!R.width)return;snug(s);
  if(s.querySelector('.fp-ou[data-rg]'))[].forEach.call(s.querySelectorAll('.fp-rn:not([data-cu])'),function(e){if(/^[A-Za-z]+$/.test(e.textContent))e.style.whiteSpace='nowrap';});   /* 줄 이름 자리를 넓혀 방이 조금 작아져도 영어 방 이름이 낱말 가운데서 끊기지 않게 */
  var A=[].slice.call(s.querySelectorAll('.fp-pin:not(.fp-ou)')).concat([].slice.call(s.querySelectorAll('.fp-ou'))),done=[],dots=A.map(function(b){return b.querySelector('.fp-dot').getBoundingClientRect();}),RG=A.map(function(b){return b.getAttribute('data-rg');}),names=[].map.call(s.querySelectorAll('.fp-rn'),function(e){return e.getBoundingClientRect();});
  function hit(a,b){return a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;}
  function deep(a,b){return Math.min(Math.min(a.right,b.right)-Math.max(a.left,b.left),Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));}   /* 겹친 깊이(px) */
  /* Q = 지금까지 정한 이름표 자리. 실외기가 있는 그림은 자리가 좁아 한 번에 안 풀리면 남은 겹침을 두 번 더 풀고, 에어컨 이름도 두 줄로 꺾어 봄(실외기가 없으면 한 번만 · 예전과 똑같음) */
  var Q=[],ouy=!!s.querySelector('.fp-ou'),RW={};
  RG.forEach(function(k,i){if(k!=null)(RW[k]=RW[k]||[]).push(i);});Object.keys(RW).forEach(function(k){RW[k].sort(function(a,b){return A[a].getAttribute('data-ri')-A[b].getAttribute('data-ri');});});
  function whole(i){return RW[RG[i]].reduce(function(o,j){var d=dots[j];return {left:Math.min(o.left,d.left),right:Math.max(o.right,d.right),top:Math.min(o.top,d.top),bottom:Math.max(o.bottom,d.bottom)};},{left:1e9,right:-1e9,top:1e9,bottom:-1e9});}
  /* 바로 옆 칸에 놓은 줄의 이름: 저마다 자기 그림 옆에(세로 줄은 한쪽에 나란히, 가로 두 대는 양옆에). 자리가 없으면 하나로 묶어 적음 */
  function txt(b,t){var e=b.querySelector('.fp-lb'),m=b.getAttribute('data-rm');e.textContent=t.replace(/ ([\u2460-\u2473])$/,'\u00a0$1');if(m){var q=document.createElement('span');q.className='fp-lr';q.textContent=m+' ';e.insertBefore(q,e.firstChild);}}
  function rowLay(I){
    var W=whole(I[0]),v=A[I[0]].getAttribute('data-rv'),sd=A[I[0]].getAttribute('data-sd'),ou=A[I[0]].getAttribute('data-ou'),sx=A[I[0]].getAttribute('data-sx'),best=null,cost=Q.filter(function(x,j){return x&&I.indexOf(j)<0;});
    I.forEach(function(j){var b=A[j],e=b.querySelector('.fp-lb');b.classList.remove('fp-lx','up','fp-rc');b._own=b._own||e.textContent;txt(b,b._own);e.classList.remove('cut');e.style.width=e.style.maxWidth='';e.style.setProperty('--dx','0px');e.style.setProperty('--dy','0px');});
    var left_=Math.min(W.left-3,sd==='l'?R.left+sx*R.width/100-5:1e9),right_=Math.max(W.right+3,sd==='r'?R.left+sx*R.width/100+5:-1e9);   /* 이름을 적을 수 있는 자리의 끝. 좁은 방이면 벽 밖부터 */
    function wrap(e,w){var g=document.createRange(),m=e.getBoundingClientRect().width;if(w<=m)return;e.style.width=Math.floor(w)+'px';g.selectNodeContents(e);e.style.width=Math.ceil(g.getBoundingClientRect().width)+5+'px';}   /* 두 줄 이름: 옆에 남은 폭만큼 쓰고, 글자 폭에 맞춰 줄임 */
    if(v==='1'||(v==='0'&&I.length===2))(v==='0'?['']:ou==='l'||sd==='l'?['l','r']:['r','l']).forEach(function(k){[0,1].forEach(function(two){
      if(best&&best.n<.05)return;var r=I.map(function(j){var e=A[j].querySelector('.fp-lb');e.style.width='';if(e.classList.toggle('two',!!two&&/\s/.test(e.textContent))&&k)wrap(e,k==='l'?left_-R.left:R.right-right_);return e.getBoundingClientRect();}),y0=[];
      if(v==='1'){I.forEach(function(j,i){y0[i]=(dots[j].top+dots[j].bottom)/2-r[i].height/2;});
        for(var t=0;t<40;t++)for(var i=1;i<I.length;i++){var o=y0[i-1]+r[i-1].height-1-y0[i];if(o>.1){y0[i-1]-=o/2;y0[i]+=o/2;}}}   /* 이름끼리 겹치면 위아래로 조금씩 벌림 */
      (v==='1'?[0,4,-4,8,-8,12,-12,16,-16]:[0]).forEach(function(sh){   /* 에어컨 이름 · 방 이름에 걸리면 이름 줄을 위아래로 조금 비킴. 좁은 방이면 옆방 쪽(1.2)보다 바깥쪽 먼저 */
      if(best&&best.n<.05)return;var y=y0.map(function(u){return u+sh;}),n=(two?.05:0)+Math.abs(sh)*.012+(sd&&k!==sd?1.2:0),q;
      q=I.map(function(j,i){var h=k||(i?'r':'l'),w=r[i].right-r[i].left,x=h==='l'?left_-w:right_,g=y[i]!=null?y[i]:ou==='h'&&r[i].height>16?(dots[j].top+dots[j].bottom<R.top+R.bottom?dots[j].bottom-r[i].height:dots[j].top):(dots[j].top+dots[j].bottom-r[i].height)/2,z={left:x,right:x+w,top:g,bottom:g+r[i].height,dx:x-r[i].left,dy:g-r[i].top,two:!!two,w:A[j].querySelector('.fp-lb').style.width};
        var c={left:x+2,right:x+w-2,top:g+1,bottom:g+r[i].height-1};n+=(x<R.left-1||x+w>R.right+1?3:0)+(g<R.top-6||z.bottom>R.bottom+6?3:0)+cost.filter(function(p){return hit(c,p);}).length*2+dots.filter(function(d,m){return I.indexOf(m)<0&&hit(c,d);}).length*2+names.filter(function(d){return hit(c,d);}).length+(y[i]!=null&&Math.abs((z.top+z.bottom-dots[j].top-dots[j].bottom)/2)>17?.6:0);return z;});
      if(!best||n<best.n-.01)best={n:n,q:q};});});});
    var h=A[I[0]],e=h.querySelector('.fp-lb'),x;if(best&&best.n<.5)x=null;else{h.classList.add('fp-rc');txt(h,sd||h.getAttribute('data-rn').indexOf(' · ')<0?h.getAttribute('data-rn'):h.getAttribute('data-rn').split(' · ').map(function(t){return t.replace(/ /g,'\u00a0');}).join('\u00a0· '));x=lay(h,I[0]);if(best&&best.n<=x.n)x=null;}
    if(x){I.forEach(function(j,i){A[j].classList.toggle('fp-lx',!!i);if(i)Q[j]=null;});return set(h,I[0],x);}
    h.classList.remove('fp-rc');e.style.width='';I.forEach(function(j,i){var b=A[j];txt(b,b._own);set(b,j,{n:best.n,two:best.q[i].two&&/\s/.test(b._own),w:best.q[i].w,o:'',dx:best.q[i].dx,dy:best.q[i].dy,q:best.q[i]});});return best.n;}
  function lay(b,i,again){
    var wh=RG[i]!=null&&whole(i),wx=0,wy=0,sd=b.getAttribute('data-sd'),e=b.querySelector('.fp-lb'),best=null,done=Q.filter(function(x,j){return x&&j!==i;}),rw=+b.getAttribute('data-rw')||0,ou0=b.getAttribute('data-ou');
    if(ouy)e.style.width=again===2&&ou0===''?'min-content':'';e.classList.remove('two');if(again===2&&/\s/.test(e.textContent.replace(/\u00a0/g,'')))e.classList.add('two');else if((rw?e.offsetWidth>rw*R.width-4:b.hasAttribute('data-ou')&&b.getAttribute('data-ou')!=='h')&&/\s/.test(e.textContent.replace(/\u00a0/g,'')))e.classList.add('two');   /* 좁은 방: 긴 이름은 두 줄 */
    e.classList.remove('cut');e.style.maxWidth='';if(b.hasAttribute('data-cu')){var mw=Math.max(90,rw*R.width-4);if(e.offsetWidth>mw||e.scrollWidth>e.clientWidth+1){e.classList.add('cut');e.style.maxWidth=mw+'px';}}   /* 직접 적은 방의 긴 이름(띄어쓰기 없음)은 방 너비에서 줄을 바꿈 */
    /* 아래 → 위. 직접 적은 방의 긴 이름은 두 곳 다 막히면 핀 옆으로도. 폭이 1칸인 방은 옆 방 핀이 가까우므로 조금만 겹쳐도 옆을 봄 */
    var ou=b.getAttribute('data-ou'),sl=b.classList.contains('sl')||ou!=null;(sd?sd==='l'?['l','r','','up']:['r','l','','up']:ou==='h'?['r','l','','up']:['','up'].concat(sl||b.hasAttribute('data-cu')?['r','l']:[])).forEach(function(o){   /* data-ou = 실외기(h 는 위 · 아래 바깥벽 밖: 이름을 옆에) */
      if(best&&(!best.n||(o.length===1&&!sl&&best.n<.8)))return;
      b.classList.toggle('up',o==='up');e.style.setProperty('--dx','0px');e.style.setProperty('--dy','0px');
      var r=e.getBoundingClientRect(),d=wh||dots[i];if(wh){wx=o.length===1?0:(d.left+d.right-dots[i].left-dots[i].right)/2;wy=o.length===1?0:o?d.top-dots[i].top:d.bottom-dots[i].bottom;r={left:r.left+wx,right:r.right+wx,top:r.top+wy,bottom:r.bottom+wy};}var sx=o==='r'?d.right+3-r.left:o==='l'?d.left-3-r.right:ou==='r'?Math.max(0,d.left-r.left):ou==='l'?Math.min(0,d.right-r.right):0,dy=o.length===1?(d.top+d.bottom-r.top-r.bottom)/2:0,l=r.left+sx,g=r.right+sx,mg=ou==null?4:1,dx=sx+Math.max(0,R.left+mg-l)-Math.max(0,g-R.right+mg),q={left:r.left+dx,right:r.right+dx,top:r.top+dy,bottom:r.bottom+dy};
      var dt=dots.filter(function(x,j){return j!==i&&(!wh||RG[j]!==RG[i])&&hit(q,x);}),nm=names.filter(function(x){return hit(q,x);}),cu=b.hasAttribute('data-cu'),
        n=done.reduce(function(c,x){return c+(hit(q,x)?again?1+deep(q,x)/40:1:0);},0)*(ou==null?1:2)+(cu?dt.reduce(function(c,x){return c+Math.min(1.5,.2+deep(q,x)/12);},0):dt.length*(ou==null&&RG.some(function(k){return k!=null;})?1.5:1))+(ou!=null?(q.bottom>R.bottom+6||q.top<R.top-6?3:0):q.bottom>R.bottom||q.top<R.top?cu?3:1:0)+nm.length*.5+(ou!=null&&Math.abs(dx-sx)>2&&o.length===1?.6:0)+(wh&&ou==='h'&&o.length!==1?2.5:0);
      if(o.length===1)n+=(hit(q,d)?2:0)+nm.filter(function(x){return deep(q,x)<Math.min(x.width,x.height)-1||q.left>x.left+3||q.right<x.right-3;}).length;   /* 방 이름을 반쯤 가리면 읽을 수 없는 글자가 남음 */
      if(!best||n<best.n)best={n:n,o:o,dx:dx+wx,dy:dy+wy,q:q};
    });
    best.two=e.classList.contains('two');best.w=ouy?e.style.width:'';return best;
  }
  function set(b,i,best){var e=b.querySelector('.fp-lb');e.classList.toggle('two',best.two);if(ouy)e.style.width=best.w;b.classList.toggle('up',best.o==='up');e.style.setProperty('--dx',best.dx+'px');e.style.setProperty('--dy',best.dy+'px');Q[i]=best.q;return best.n;}
  function put(b,i){return RG[i]==null?set(b,i,lay(b,i)):RW[RG[i]][0]===i?rowLay(RW[RG[i]]):0;}
  var bad=A.map(put);
  if(ouy)[1,2].forEach(function(){if(!bad.some(Boolean))return;A.forEach(function(b,i){if(RG[i]!=null){bad[i]=put(b,i);return;}var x=lay(b,i,1),y=x.n&&(!x.two||b.getAttribute('data-ou')==='')?lay(b,i,2):null;bad[i]=set(b,i,y&&y.n<x.n-.01?y:x);});});
}
function fitAll(){[].forEach.call(document.querySelectorAll('.fp-stage'),fit);}
var rT;addEventListener('resize',function(){clearTimeout(rT);rT=setTimeout(fitAll,120);});
if(document.fonts){if(document.fonts.ready)document.fonts.ready.then(fitAll);if(document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',fitAll);}
function lbl(s){return esc(String(s).replace(/ (\d)$/,'\u00a0$1'));}

/* ══ 고객 화면 ══
   A = 에어컨 목록(아래 「에어컨별 상태」 목록과 같은 순서) [{label,name,st,stT,dt,line}] · o = {en,pdf,sel, tr(이름) 직접 적은 방 이름의 영어, off}
   off = [{label,name}] 이번 방문 기록이 없어 목록에 없는 에어컨(출장점검 · 수리, 2026-12-27 대표님 지시): 회색 핀과 이름만. 상태 · 온도 없음, 누르는 단추 아님, 방 색도 안 칠함. 놓인 핀이 이것뿐이면 「누르면 …」 안내와 요약도 없음
   놓인 핀이 하나도 없거나 자료가 이상하면 '' → 화면은 예전과 똑같음. 「자세히 보기」는 inspect.html 의 data-v5go 를 그대로 씀 */
var TX={ko:{hint:'배치도에서 에어컨을 누르면 결과를 볼 수 있습니다',simp:'간이 배치도 · 실제 크기와 다를 수 있습니다',rest:'배치도에 표시되지 않은 에어컨은 아래 목록에서 보실 수 있습니다.',plan:'집 배치도. 에어컨 위치와 상태 표시',dt:'온도차',see:'자세히 보기',off:'위치만 표시'},
  en:{hint:'Tap an AC on the layout to see its result',simp:'Simplified layout · not to scale',rest:'AC units not marked here are in the list below.',plan:'Home layout with AC positions and status',dt:'Cooling drop',see:'See details',off:'Location only'}};
function report(d,A,o){
  var s=read(d);if(!s)return '';var V=levels(s.rooms),mf=V.length>1,PS={},t=TX[o.en?'en':'ko'],tint={},has={},used={},L=[],G=[];
  var N=A.length,S0=A[o.sel];A.forEach(function(u,i){var p=own(s.pins,u.label)?s.pins[u.label]:null;if(!p||used[u.label])return;used[u.label]=1;var r=at(s.rooms,p);
    has[r.id]=1;if(u.st==='bad')tint[r.id]='bad';else if((u.st==='care'||u.st==='na')&&tint[r.id]!=='bad')tint[r.id]='wn';L.push({u:u,i:i,p:p,r:r});});
  (o.off||[]).forEach(function(u){var p=own(s.pins,u.label)?s.pins[u.label]:null,r;if(!p||used[u.label])return;used[u.label]=1;r=at(s.rooms,p);has[r.id]=1;G.push({u:{label:u.label,name:u.name,st:'off',stT:t.off},p:p,r:r});});
  if(!L.length&&!G.length)return '';if(G.length)A=A.concat(G.map(function(x){return x.u;})).sort(function(a,b){return a.label.localeCompare(b.label,'en',{numeric:true});});var O=s.outs||[],pad=padOf(s.rooms,O);
  V.forEach(function(f){PS[f]=build(mf?onF(s.rooms,f):s.rooms,s.rooms,false,pad);});
  function pins(L){return L.map(function(x){var u=x.u,P=PS[fl(x.r)],g=o.pdf||u.st==='off'?'span':'button',on=!o.pdf&&o.sel===x.i;
    return '<'+g+(u.st==='off'?' role="img" aria-label="'+esc(u.name+', '+u.stT)+'"':o.pdf?'':' type="button" data-fp="'+x.i+'" aria-pressed="'+on+'" aria-label="'+esc(u.name+', '+u.stT)+'"')+' class="fp-pin '+u.st+(slim(x.r)?' sl':'')+'"'+(listed(x.r.n)?'':' data-cu')+' data-rw="'+r2(span(x.r,x.p)*GU/P.w)+'" style="left:'+r2(px(P,x.p.x,s.flip))+'%;top:'+r2(py(P,x.p.y))+'%">'+mark(u.st,slim(x.r)?16:u.st==='bad'?22:20)+'<span class="fp-lb">'+lbl(mf?bareName(u.name,fl(x.r),o.en):u.name)+'</span></'+g+'>';}).join('');}
  /* 실외기: 상태가 없는 네모 표시. 누르는 단추가 아니고 에어컨 핀 아래에 깔림. 연결된 에어컨은 그림 아래에 글로 */
  function tied(p){return A.filter(function(u,i){return (p.ac||[]).indexOf(u.label)>=0&&A.map(function(x){return x.label;}).indexOf(u.label)===i;}).map(function(u){return u.name.replace(/ (\d+)$/,'\u00a0$1');}).join(', ');}
  function tell(i){var n=outName(O,i,o.en),a=tied(O[i]);return a?n+': '+a+(o.en?'':' 연결'):n;}
  /* 묶음: 첫 줄 「실외기 3대 (위아래로 설치)」, 다음은 위에서부터 한 줄씩. 연결도 없고 종류도 같으면 첫 줄만 */
  function pile(g){var T=g.slice().reverse(),n=T.length,mix=T.some(function(j){return !!O[j].m!==!!O[T[0]].m;}),q=mix||T.some(function(j){return tied(O[j]);});
    return [outTag(O,g[0],o.en)+(o.en?' (stacked vertically)':' (위아래로 설치)')].concat(!q?[]:T.map(function(j,k){var a=tied(O[j]),v=outLv(n,k,o.en),t=OUTN[o.en?'en':'ko'][+!!O[j].m];return a?v+(mix?' ('+t+')':'')+': '+a+(o.en?'':' 연결'):v+': '+t;}));}
  var RW=outRows(s.rooms,O,s.flip);
  function outs(f){return outGroups(O).map(function(g,gi){var w=RW[gi],ra=rowAt(PS[mf?fl(O[g[0]]):V[0]],w,s.rooms,O,s.flip,g,o,has),i=g[0],p=O[i],n=g.length;if(mf&&fl(p)!==f)return '';var P=PS[mf?f:V[0]],c=ouAt(P,p,s.flip,n,w);return '<span class="fp-pin fp-ou"'+Object.keys(ra).map(function(k){return ra[k]==null?'':' data-'+k+'="'+esc(ra[k])+'"';}).join('')+' role="img" aria-label="'+esc(n>1?pile(g).join(', '):tell(i))+'" data-ou="'+outSide(s.rooms,p,s.flip)+'"'+(n>1?' data-n="'+Math.min(n,3)+'"':'')+' style="left:'+c.left+';top:'+c.top+'"><span class="fp-dot fp-od">'+outArt(O,g)+'</span><span class="fp-lb">'+lbl(outTag(O,i,o.en))+'</span></span>';}).join('');}
  function inRow(){var o=[],u={};outGroups(O).forEach(function(g,i){(RW[i]?RW[i].c:[g]).forEach(function(h){if(!u[h[0]]){u[h[0]]=1;o.push(h);}});});return o;}   /* 설명의 차례: 붙은 것끼리는 그림에 보이는 차례대로 */
  /* 표시 설명: 연결이 없는 것은 종류마다 한 번, 연결이 있는 것은 한 대에 한 줄 */
  function outLg(){var G=inRow(),one=G.filter(function(g){return g.length<2;}).map(function(g){return O[g[0]];});return [false,true].map(function(m){return one.some(function(p){return !!p.m===m&&!tied(p);})?'<li><span class="fp-od">'+outIcon(m,20)+'</span>'+OUTN[o.en?'en':'ko'][+m]+'</li>':'';}).join('')+G.map(function(g){var i=g[0],p=O[i];if(g.length>1)return '<li class="fp-ol"><span class="fp-od">'+outArt(O,g,20)+'</span><span>'+pile(g).map(function(t,k){return '<span class="fp-ol'+(k?2:1)+'">'+esc(t)+'</span>';}).join('')+'</span></li>';return tied(p)?'<li class="fp-ol"><span class="fp-od">'+outIcon(p.m,20)+'</span><span>'+esc(tell(i))+'</span></li>':'';}).join('');}
  function board(P,id,name,pn){return '<div class="fp-stage"'+id+' role="group" aria-label="'+name+t.plan+'" style="'+frame(P,o.pdf&&(V.length>2?240:320))+'">'+plane(P,{flip:s.flip,tint:tint,has:has,en:o.en,tr:o.tr,outs:O.filter(function(p){return !p.up&&(!mf||P===PS[fl(p)]);}),L:O,rows:RW})+pn+'</div>';}
  var all=L.concat(G),kinds=['ok','done','care','na','bad','off'].filter(function(k){return all.some(function(x){return x.u.st===k;});});
  return '<div class="v5-face fp-root fp-cust'+(o.en?' en':'')+(mf?' fp-mf':'')+'" id="fpCust">'+(o.pdf||!L.length?'':'<p class="fp-hint">'+t.hint+'</p>')+
    (!mf?board(PS[V[0]],' id="fpStage"','',pins(all)+outs()):'<div class="fp-fls" id="fpStage">'+V.map(function(f){var n=(o.en?FE:FK)[f];return '<div class="fp-lv"><h3 class="fp-fh">'+n+'</h3>'+board(PS[f],'',n+', ',pins(all.filter(function(x){return fl(x.r)===f;}))+outs(f))+'</div>';}).join('')+'</div>')+
    '<ul class="fp-lg">'+kinds.map(function(k){return '<li>'+mark(k,k==='bad'?13:12)+esc(all.filter(function(x){return x.u.st===k;})[0].u.stT)+'</li>';}).join('')+outLg()+'</ul>'+
    '<p class="fp-simp">'+t.simp+(N>L.length?'<br>'+t.rest:'')+'</p>'+
    (o.pdf||!L.length?'':'<div class="fp-sum" id="fpSum" aria-live="polite">'+sum(S0,o.sel,o.en)+'</div>')+'</div>';
}
/* 층 제목 아래 핀 이름표에서는 같은 층 이름을 뺌: 「2층 거실」 → 「거실」 */
function bareName(s,f,en){s=String(s);if(en)return s.indexOf(FE[f]+' ')===0?s.slice(FE[f].length+1):s;var q=floorIn(s);return q&&q.f===f&&q.rest?q.rest:s;}
/* 핀 아래 짧은 요약 — 자세한 내용은 목록에 있으므로 한 줄만 */
function sum(u,i,en){if(!u)return '';var t=TX[en?'en':'ko'];
  return '<div><h3>'+esc(u.name)+'</h3><p class="fp-st '+u.st+'">'+mark(u.st,u.st==='bad'?13:12)+esc(u.stT)+(u.dt!=null?'<span>'+t.dt+' <b>'+esc(u.dt)+'</b></span>':'')+'</p>'+(u.line?'<p class="fp-line">'+esc(u.line)+'</p>':'')+'</div><button type="button" class="fp-b2" data-v5go="'+i+'">'+t.see+'</button>';}
function select(i,u,en){   /* 핀을 눌렀을 때: 전체를 다시 그리지 않고 표시만 바꿈 */
  var s=document.getElementById('fpStage'),e=document.getElementById('fpSum');if(!s||!e)return;
  [].forEach.call(s.querySelectorAll('.fp-pin[data-fp]'),function(b){b.setAttribute('aria-pressed',+b.getAttribute('data-fp')===i);});e.innerHTML=sum(u,i,en);fit(s);}

/* ══ 자동 배치 ══ 한 방에 여러 대면 떨어뜨려 놓음. busy = 그 방에 이미 있는 핀 */
function cand(r,n,sl){   /* sl = 폭이 1칸인 방: 긴 쪽으로만 벌려 놓음. 1×1칸은 비스듬히 조금씩 */
  if(sl){var L=Math.max(r.w,r.h),v=r.h>r.w;return (n<2?[.5]:L<2?[.28,.72]:[.25,.75,.5,.5/L,1-.5/L]).map(function(q){return L<2?{x:r.x+q,y:r.y+q}:v?{x:r.x+r.w/2,y:r.y+r.h*q}:{x:r.x+r.w*q,y:r.y+r.h/2};});}
  var X=r.x+r.w/2,Y=r.y+r.h/2,up=Math.min(.31,Math.max(0,r.h/2-.75)),one={x:X,y:Y-up};if(n<2)return [one];
  var a=r.w>=7?r.w*.25:r.h>=5?0:Math.max(r.w*.22,Math.min(r.w/2-.44,.69)),b=r.w>=7?0:r.h>=5?r.h*.22:Math.max(r.h*.2,Math.min(r.h/2-.44,.69));
  return [{x:X-a,y:Y-b-(a&&b?.12:up)},{x:X+a,y:Y+b-(a&&b?.25:up)},one,{x:X-a,y:Y+b-(a&&b?.25:up)},{x:X+a,y:Y-b-(a&&b?.12:up)}];
}
function spot(r,n,busy){
  var k=calm(r),sl=slim(r),C=cand(k,n,sl);if(!busy.length)return C[0];
  function near(c){return Math.min.apply(null,busy.map(function(p){return Math.sqrt((p.x-c.x)*(p.x-c.x)+(p.y-c.y)*(p.y-c.y));}));}
  if(n<2)C=cand(k,2,sl);
  var ok=C.filter(function(c){return near(c)>=1.3;})[0];if(!ok&&(r.s||k!==r))C=C.concat(cells(r).filter(function(q){return q[2]==='1';}).map(function(q){return {x:q[0]+.5,y:q[1]+.5};}));   /* 네모가 아닌 방: 가장 넓은 자리가 차면 다른 쪽 칸으로 */
  return ok||C.slice().sort(function(a,b){return near(b)-near(a);})[0];
}
/* 방이 아닌 곳이면 가장 가까운 방 안쪽으로 (m = 벽에서 띄울 칸) */
function into(R,x,y,m){
  m=m==null?.44:m;var b=null,r0=roomAt(R,x,y);if(r0&&(!r0.s||tri(stAt(r0,Math.floor(x),Math.floor(y)),x-Math.floor(x),y-Math.floor(y),0)))return {x:x,y:y};
  R.forEach(function(r){if(r.s){cells(r).forEach(function(q){near(inCell(r,q,x,y,m));});return;}near({x:lim(x,r.x+m,r.x+r.w-m),y:lim(y,r.y+m,r.y+r.h-m)});});return b.c;
  function near(c){var d=(c.x-x)*(c.x-x)+(c.y-y)*(c.y-y);if(!b||d<b.d)b={d:d,c:c};}
}
/* 모양이 있는 방의 한 칸 안에서 가장 가까운 자리: 벽이 있는 쪽에서만 띄우고, 깎인 칸은 깎인 선에서도 띄움 */
function inCell(r,q,x,y,m){
  function g(i){return stAt(r,q[0]+DIR[i][0],q[1]+DIR[i][1])==='0'?m:0;}
  var c=q[2],u=lim(x-q[0],Math.max(.02,g(3)),1-Math.max(.02,g(1))),v=lim(y-q[1],Math.max(.02,g(0)),1-Math.max(.02,g(2))),p=c==='a'||c==='d'?1:-1,t=c==='a'||c==='b'?1:-1,k;
  if(c!=='1'){k=1.3-((p>0?u:1-u)+(t>0?v:1-v));if(k>0){u=lim(u+p*k/2,.1,.9);v=lim(v+t*k/2,.1,.9);k=1.3-((p>0?u:1-u)+(t>0?v:1-v));if(k>0){u=lim(u+p*k,.1,.9);v=lim(v+t*k,.1,.9);}}}
  return {x:q[0]+u,y:q[1]+v};
}
/* 배치도를 고친 뒤: 핀을 그 방 안 같은 비율 자리로. 방이 없어졌으면 null. 모양이 있는 방은 자리가 아직 그 방 안이면 그대로, 옆 방과 합쳐진 방의 핀도 그 자리 그대로 */
function carry(old,R,p){
  var a=at(old,p),b=a&&(byId(R,a.id)||R.filter(function(r){return r.n===a.n&&fl(r)===fl(a);})[0]);if(!b){b=a&&at(R,p);return b&&covers(b,a)?pin(p.x,p.y,p.f):null;}var m=.44;
  if(a.s||b.s){if(at(R,p)===b)return pin(p.x,p.y,b.f);var q=into([b],b.x+(p.x-a.x)/a.w*b.w,b.y+(p.y-a.y)/a.h*b.h);return pin(q.x,q.y,b.f);}
  return pin(lim(b.x+(p.x-a.x)/a.w*b.w,b.x+m,b.x+b.w-m),lim(b.y+(p.y-a.y)/a.h*b.h,b.y+m,b.y+b.h-m),b.f);
}

/* ══ 설치 위치 이름 ↔ 핀 ══ 점검보고서(m59)와 배치도 보관함이 함께 씀
   st = {rooms, pins:{번호:{x,y,f, a 자동으로 놓은 핀}}, seen:{번호:설치 위치 이름}, kinds:{번호:에어컨 종류 — 고른 것만}} */
/* 이 위치 이름에 이 핀을 써도 되는지: 이름이 가리키는 방이 따로 있으면 그 방에 있어야 함 */
function fits(R,loc,p){if(!p||!at(R,p))return false;var r=roomFor(R,loc);return !r||r===at(R,p);}
function seat(st,L){   /* 자동 배치: 같은 방의 자동 핀끼리는 다시 고르게 놓음. 직원이 놓은 핀은 그대로 */
  var by={};L.forEach(function(l){var r=roomFor(st.rooms,st.seen[l]);if(r)(by[r.id]=by[r.id]||[]).push(l);});
  Object.keys(by).forEach(function(id){
    var r=byId(st.rooms,id),busy=[],mv=by[id].slice();
    Object.keys(st.pins).forEach(function(k){if(mv.indexOf(k)>=0||at(st.rooms,st.pins[k])!==r)return;if(st.pins[k].a)mv.push(k);else busy.push(st.pins[k]);});(st.outs||[]).forEach(function(p){if(outRoom(st.rooms,p)===r)busy.push(p);});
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
  var st={rooms:R,pins:{},seen:{},kinds:{}},P=pins&&typeof pins==='object'&&!Array.isArray(pins)?pins:{};
  Object.keys(P).filter(function(n){return n.trim()&&P[n]&&typeof P[n]==='object';}).sort(byLoc).forEach(function(n,i){var p=P[n],l=String(i+1);st.seen[l]=n;if(kind(p.k))st.kinds[l]=p.k;if(num(p.x)&&num(p.y)&&fits(R,n,p))st.pins[l]=pin(p.x,p.y,p.f);});
  seat(st,Object.keys(st.seen).filter(function(l){return !st.pins[l];}));return st;
}
function byName(st){var o={};Object.keys(st.pins).forEach(function(l){var n=st.seen[l],p=st.pins[l];if(!n||/^__.*__$/.test(n))return;o[n]=pin(r2(p.x),r2(p.y),p.f);if(st.kinds&&kind(st.kinds[l]))o[n].k=st.kinds[l];});return o;}   /* fromNames 의 반대: 저장할 모양 */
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
/* 방 배치가 달라졌을 때 남길 핀: 핀 자리가 여전히 같은 이름의 방 안이거나, 그 방을 통째로 합친 방 안일 때. 방을 넓히거나 모양을 바꿔도 남고, 방이 없어지거나 옮겨져 다른 방 · 빈 자리가 되면 빠짐 */
function keep(from,to,pins){var o={},P=pins&&typeof pins==='object'&&!Array.isArray(pins)?pins:{};Object.keys(P).forEach(function(l){var p=P[l];if(!p||!isFinite(p.x)||!isFinite(p.y))return;var a=at(from,p),b=at(to,p);if(a&&b&&(fold(a.n)===fold(b.n)||(covers(b,a)&&fits(to,l,p))))o[l]=p;});return o;}

/* ══ 직원용: 핀을 끌어 옮기는 배치도 ══
   el 안에 그림. cb = {name(라벨,방) 놓았을 때 이름 미리보기, place(라벨,{x,y,f}) 놓음, next() 눌러서 놓을 라벨 또는 '', pick(라벨) 핀을 눌러 고름(층이 여럿일 때만. solo:true 면 층이 하나여도)}
   cb.out(없으면 실외기는 보이기만 함) = {next() '' 또는 '+' 새로 놓기 또는 고른 실외기의 차례(0부터), place('+'·차례,자리,바로 위에 놓은 실외기의 차례,자리를 만들려고 밀 것 → outShift), pick(차례)}. 놓는 중 · 고른 중에는 빈 자리를 누른 것이 모두 실외기로 감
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
/* 끌기 하나를 끝까지 따라감. 움직임과 끝 신호는 창 전체에서 받음: 잡고 있던 요소가 지워지거나 판 · 창 바깥에서 떼어도 놓치지 않게
   move(e) · done(ok,e) — ok=false 는 취소(제자리로). e 가 없으면 끝 신호를 놓친 것: 마지막으로 보이던 상태로 마무리 */
var TR=null;
function track(e,el,safe,move,done){
  var id=e.pointerId,L=[];if(TR)TR(true);
  function on(t,k,f){t.addEventListener(k,f,true);L.push([t,k,f]);}
  function hold(t){try{t.setPointerCapture(id);return true;}catch(x){return false;}}
  function fin(ok,q){if(TR!==fin)return;TR=null;L.forEach(function(a){a[0].removeEventListener(a[1],a[2],true);});done(ok,q);}
  TR=fin;if(!hold(el))hold(safe);
  on(window,'pointermove',function(q){if(q.pointerId!==id)return;if(!q.buttons)fin(true);else move(q);});   /* 누른 단추가 없음 = 창 바깥에서 뗐음 */
  on(window,'pointerup',function(q){if(q.pointerId===id)fin(true,q);});
  on(window,'pointercancel',function(q){if(q.pointerId===id)fin(false,q);});
  on(window,'lostpointercapture',function(q){if(q.pointerId===id&&!hold(safe))fin(true);});
  on(window,'blur',function(q){if(q.target===window)fin(true);});on(window,'pagehide',function(){fin(true);});on(document,'visibilitychange',function(){if(document.hidden)fin(true);});
}
addEventListener('pointerdown',function(e){if(TR&&e.isPrimary)TR(true);},true);   /* 그래도 남아 있으면 다음 누르기에서 정리하고 이어 감. 두 번째 손가락은 끄는 일을 막지 않음 */
function one(el,cb,fn){   /* fn = 층 번호. 층이 하나뿐인 배치도면 없음 */
  var S=null,P=null,PIN={},SO=[],O=[],NR=null,MV=null,moved=false,sel=fn!=null||!!cb.solo;   /* sel = 핀을 눌러 고르는 화면 */
  function go(k,p,ou){var n=NR,m=MV;NR=MV=null;(ou?cb.out:cb).place(k,p?pin(p.x,p.y,fn):null,n,m);}   /* NR = 실외기를 다른 실외기 바로 위에 놓았으면 그 차례(위로 쌓을지 물어보는 데 씀) · MV = 자리를 만들려고 밀 실외기(outShift) */
  function aim(){return cb.out?cb.out.next():'';}
  function pos(k,ou){return ou?O.filter(function(q){return q.g.indexOf(k)>=0;})[0].p:S.pins[k];}
  function off(){S=null;el.classList.remove('fp-stage','fp-move','fp-aim','fp-ao');el.style.cssText='';el.innerHTML='';PIN={};}
  function draw(s,units){
    el.classList.add('fp-stage','fp-move');S=s;
    if(fn!=null){S={rooms:onF(s.rooms,fn),flip:s.flip,pins:{}};Object.keys(s.pins).forEach(function(k){if(fl(s.pins[k])===fn)S.pins[k]=s.pins[k];});}
    var A=SO=s.outs||[],rw=outRows(s.rooms,A,s.flip);O=outGroups(A).map(function(g,i){return {i:g[0],p:A[g[0]],g:g,w:rw[i]};}).filter(function(q){return fn==null||fl(q.p)===fn;});   /* 묶음은 하나로 */
    P=build(S.rooms,s.rooms,false,cb.out&&(A.length||aim()!=='')?(function(q){return [0,1,2,3].map(function(i){return Math.max(q&&q[i]||0,i%2?PADY:PADX);});})(padOf(s.rooms,A)):padOf(s.rooms,A));el.style.cssText=frame(P);base();   /* 고치는 화면은 끌어서 밖으로 옮길 수 있게 네 쪽 모두 */
    var keep={};units.forEach(function(u){var p=S.pins[u.label];if(!p)return;keep[u.label]=1;var b=PIN[u.label]||(PIN[u.label]=make(u.label));if(b.parentNode!==el)el.appendChild(b);put(b,p);
      b.querySelector('.fp-lb').textContent=u.loc||u.label;var r=roomAt(S.rooms,p.x,p.y);b.setAttribute('data-rw',r?r2(span(r,p)*GU/P.w):0);b.toggleAttribute('data-cu',!!r&&!listed(r.n));b.classList.toggle('sl',!!r&&slim(r));b.setAttribute('aria-label',u.label+' '+(u.loc||'')+'. 끌거나 화살표 키로 옮기기'+(fn!=null?'. 누른 다음 다른 층을 누르거나 Page Up, Page Down 키를 누르면 층을 옮깁니다':''));if(sel)b.setAttribute('aria-pressed',cb.next()===u.label);else b.removeAttribute('aria-pressed');});
    var has={};Object.keys(S.pins).forEach(function(k){var p=S.pins[k],r=roomAt(S.rooms,p.x,p.y);if(r)has[r.id]=1;});
    O.forEach(function(q){var k='o:'+q.i,b=PIN[k]||(PIN[k]=make(q.i,true)),n=outTag(A,q.i),ic=outArt(A,q.g);keep[k]=1;b._n=q.g.length;b._w=q.w;b._own=n;b.classList.remove('fp-lx','fp-rc');(function(a){Object.keys(a).forEach(function(x){if(a[x]==null)b.removeAttribute('data-'+x);else b.setAttribute('data-'+x,a[x]);});})(rowAt(P,q.w,s.rooms,A,S.flip,q.g,{},has));if(b._n>1)b.setAttribute('data-n',Math.min(b._n,3));else b.removeAttribute('data-n');if(b.parentNode!==el)el.appendChild(b);put(b,q.p,q.w);b.querySelector('.fp-lb').textContent=n;if(b._m!==ic)b.querySelector('.fp-dot').innerHTML=b._m=ic;
      b.setAttribute('data-ou',outSide(S.rooms,q.p,S.flip));b.setAttribute('aria-label',n+(cb.out?'. 눌러서 고르고, 끌거나 화살표 키로 옮기기'+(fn!=null?'. Page Up, Page Down 키를 누르면 층을 옮깁니다':''):''));b.setAttribute('aria-pressed',q.g.indexOf(aim())>=0);});
    Object.keys(PIN).forEach(function(k){if(!keep[k]&&PIN[k].parentNode)el.removeChild(PIN[k]);});
    var nx=cb.next(),oa=aim()!=='';el.classList.toggle('fp-aim',oa||(!!nx&&nx!=='+'));el.classList.toggle('fp-ao',oa);fit(el);
  }
  function base(hl){[].slice.call(el.children).forEach(function(e){if(!e.classList.contains('fp-pin'))el.removeChild(e);});
    var has={};Object.keys(S.pins).forEach(function(k){var p=S.pins[k],r=roomAt(S.rooms,p.x,p.y);if(r)has[r.id]=1;});el.insertAdjacentHTML('afterbegin',plane(P,{flip:S.flip,hl:hl,has:has,zone:aim()!=='',outs:O.map(function(q){return q.p;}),L:SO,rows:O.map(function(q){return q.w;})}));snug(el);}
  function put(b,p,w){if(b._n){var c=ouAt(P,p,S.flip,b._n,w);b.style.left=c.left;b.style.top=c.top;return;}b.style.left=px(P,p.x,S.flip)+'%';b.style.top=py(P,p.y)+'%';}
  function box(){return el.getBoundingClientRect();}
  function cell(x,y){   /* 화면 px → 칸. 그림 밖 · 빈 칸으로는 못 나감 */
    var R=box(),k=R.width/P.w,m=18/k/GU;x=(S.flip?R.width-x:x)/k;y=y/k;x=(x-P.ox)/GU;y=(y-P.oy)/GU;
    var x0=99,y0=99,x1=0,y1=0;S.rooms.forEach(function(r){x0=Math.min(x0,r.x);y0=Math.min(y0,r.y);x1=Math.max(x1,r.x+r.w);y1=Math.max(y1,r.y+r.h);});
    var p=into(S.rooms,lim(x,x0+m,x1-m),lim(y,y0+m,y1-m)),r=roomAt(S.rooms,p.x,p.y);return r&&!r.s&&slim(r)?{x:lim(p.x,r.x+.44,r.x+r.w-.44),y:lim(p.y,r.y+.44,r.y+r.h-.44)}:p;   /* 폭이 1칸인 방에서는 가운데 줄로 */
  }
  function ocell(x,y){   /* 실외기: 방 안이면 에어컨과 같은 규칙, 아니면 가장 가까운 바깥벽 바로 바깥 */
    var R=box(),k=R.width/P.w,X=((S.flip?R.width-x:x)/k-P.ox)/GU,Y=(y/k-P.oy)/GU;return outRoom(S.rooms,{x:X,y:Y})?cell(x,y):rim(S.rooms,X,Y);}
  function mid(b){var r=b.querySelector('.fp-dot').getBoundingClientRect(),B=box();return {x:r.left+r.width/2-B.left,y:r.top+r.height/2-B.top};}   /* 그림에 보이는 가운데(px) */
  function nearO(e){var b=null;O.forEach(function(q){var n=PIN['o:'+q.i],r=n.querySelector('.fp-dot').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=x*x+y*y;if(!b||d<b.d)b={d:d,b:n,q:q};});return b;}   /* 붙어 있으면 누르는 범위가 겹치므로 누른 자리에서 가장 가까운 것 */
  /* 실외기 놓을 자리 정하기. (X,Y) = 놓은 자리(px), p = 그 칸. 다른 실외기와 겹치거나 거의 붙으면 그 바로 옆 칸(놓은 쪽)에 붙이고, 에어컨 바로 위면 가까운 빈 자리로 */
  function apartO(k,p,X,Y){
    var c=box().width/P.w*GU,r0=outRoom(S.rooms,p),T={rooms:P.all,pins:S.pins,outs:SO},skip=k==='+'?[]:outPile(SO,k),pf=pin(p.x,p.y,fn),b=null;NR=MV=null;
    var Z=O.filter(function(q){return skip.indexOf(q.i)<0;}),AP=Object.keys(S.pins).map(function(j){return S.pins[j];});
    function free(q){return AP.every(function(o){return (q.x-o.x)*(q.x-o.x)+(q.y-o.y)*(q.y-o.y)>=1290/c/c;})&&!Z.some(function(o){return clash(o.p,pin(q.x,q.y,fn));});}
    function hug(q){var x=Math.abs(q.p.x-p.x),y=Math.abs(q.p.y-p.y),m=1.95+(q.w?(q.w.c.length-1)*.2:0);return clash(q.p,pf)||(x<.5&&y<m)||(y<.5&&x<m);}
    function put_(t,o,q){var m=mid(PIN['o:'+o.i]),x=m.x+t.d[0]*(S.flip?-1:1)*(OUTW+SGAP)-X,y=m.y+t.d[1]*((ouH(o.g.length)+ouH(skip.length||1))/2+SGAP)-Y,d=x*x+y*y;if(!b||d<b.d-.01)b={d:d,x:q.x,y:q.y,mv:q.mv};}
    var H=Z.filter(function(q){return outRoom(S.rooms,q.p)===r0&&hug(q);});
    Z.forEach(function(q){var m=mid(PIN['o:'+q.i]);if(Math.abs(m.x-X)<=OUTW/2&&Math.abs(m.y-Y)<=ouH(q.g.length)/2){NR=q.i;if(H.indexOf(q)<0)H.push(q);}});
    H.forEach(function(q){slots(T,q.i,skip).forEach(function(t){put_(t,O.filter(function(x){return x.i===t.g[0];})[0],t);});});
    if(b)return b;if(free(p)&&NR==null)return p;
    H.forEach(function(q){SD4.forEach(function(d){var t=slotAt(T,q.i,d,skip);if(t)put_({d:d},q,t);});});if(b){MV=b.mv;return b;}
    [1,1.5,2,3,4].forEach(function(m){for(var i=0;i<16;i++){var x=p.x+Math.cos(i*Math.PI/8)*m*37/c,y=p.y+Math.sin(i*Math.PI/8)*m*37/c,q=r0?into([r0],x,y):rim(S.rooms,x,y),d=(q.x-p.x)*(q.x-p.x)+(q.y-p.y)*(q.y-p.y);if((!b||d<b.d)&&free(q))b={d:d,x:q.x,y:q.y};}});
    return b||p;
  }
  function apart(k,p){   /* 다른 핀 바로 위에 놓으면 살짝 비켜 놓음 (방은 그대로일 때만) */
    var c=box().width/P.w*GU,r0=roomAt(S.rooms,p.x,p.y),q=p;
    Object.keys(S.pins).concat(O).forEach(function(j){if(j===k)return;var o=j.p||S.pins[j],dx=(q.x-o.x)*c,dy=(q.y-o.y)*c,d=Math.sqrt(dx*dx+dy*dy);if(d>=40)return;
      [d<1?0:Math.atan2(dy,dx),0,Math.PI,Math.PI/2,-Math.PI/2].some(function(a){var n=into(S.rooms,o.x+Math.cos(a)*42/c,o.y+Math.sin(a)*42/c),r=roomAt(S.rooms,n.x,n.y),ex=(n.x-o.x)*c,ey=(n.y-o.y)*c;
        if(r!==r0||ex*ex+ey*ey<1500)return false;q=n;return true;});});
    return q;
  }
  function make(k,ou){   /* ou = 실외기(k 는 차례) */
    var b=document.createElement('button'),g=null;b.type='button';b.className='fp-pin'+(ou?' fp-ou':'');b.setAttribute(ou?'data-o':'data-l',k);b.innerHTML='<span class="fp-dot fp-'+(ou?'od':'n')+'">'+(ou?'':esc(k))+'</span><span class="fp-lb"></span>';if(ou&&!cb.out)b.tabIndex=-1;
    b.addEventListener('pointerdown',function(e){if(!(e.button||TR||(ou&&!cb.out)))(ou?nearO(e).b:b)._down(e);});
    b._down=function(e){moved=false;var r=b.getBoundingClientRect();g={id:e.pointerId,ox:e.clientX-r.left-r.width/2,oy:e.clientY-r.top-r.height/2,x:e.clientX,y:e.clientY,p:null,rm:null};track(e,b,el,mv,end);};
    function mv(e){
      if(!g||!S||!el.isConnected||(!g.p&&Math.abs(e.clientX-g.x)+Math.abs(e.clientY-g.y)<4))return;if(!g.p){b.classList.add('drag');if(b._w){b.classList.remove('fp-lx');b.querySelector('.fp-lb').textContent=b._own;}}
      var R=box();g.X=e.clientX-g.ox-R.left;g.Y=e.clientY-g.oy-R.top;g.p=(ou?ocell:cell)(g.X,g.Y);put(b,g.p);if(ou){r=outRoom(S.rooms,g.p);if(r!==g.rm){g.rm=r;base(r&&r.id);}return;}var r=roomAt(S.rooms,g.p.x,g.p.y);if(r&&r!==g.rm){g.rm=r;base(r.id);b.querySelector('.fp-lb').textContent=cb.name(k,r);}}
    function end(ok){if(!g)return;var p=g.p,X=g.X,Y=g.Y;g=null;moved=!!p;setTimeout(function(){moved=false;},60);b.classList.remove('drag');if(p&&S)go(k,ok?el.isConnected?ou?apartO(k,p,X,Y):apart(k,p):p:null,ou);}   /* moved 는 곧바로 이어지는 click 만 거름 */
    b.addEventListener('keydown',function(e){
      var U={PageUp:1,PageDown:-1}[e.key];if(U&&fn!=null){   /* 위층 · 아래층의 같은 자리로 */
        e.preventDefault();e.stopPropagation();var w=el.closest('.fp-fls'),L=levels(P.all),f=L[L.indexOf(fn)+U];if(f==null)return;var T=onF(P.all,f),u=pos(k,ou),t=!ou||outRoom(T,{x:u.x,y:u.y,f:f})?into(T,u.x,u.y):rim(T,u.x,u.y);(ou?cb.out:cb).place(k,pin(t.x,t.y,f));w=w&&w.querySelector('.fp-pin['+(ou?'data-o':'data-l')+'="'+k+'"]');if(w)w.focus();return;}
      var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();e.stopPropagation();
      var R=box(),p=pos(k,ou),x=px(P,p.x,S.flip)*R.width/100,y=py(P,p.y)*R.height/100,s=e.shiftKey?24:8,q,n=1,c=R.width/P.w*GU;if(ou){x=mid(b);y=x.y;x=x.x;}
      do{q=(ou?ocell:cell)(x+d[0]*s*n,y+d[1]*s*n);if(ou)q=apartO(k,q,x+d[0]*s*n,y+d[1]*s*n);}while((MV||(Math.abs(q.x-p.x)+Math.abs(q.y-p.y))*c<1)&&++n<40);
      if(ou){if(MV)q=p;NR=MV=null;}go(k,q,ou);if(b.isConnected)b.focus({preventScroll:true});});
    return b;
  }
  el.addEventListener('click',function(e){
    var pn=e.target.closest('.fp-pin');if(pn&&(moved||(!e.detail&&!sel&&!pn.classList.contains('fp-ou')))){moved=false;return;}   /* 끌고 난 뒤의 누름 · 키보드는 제외 */
    if(pn&&pn.classList.contains('fp-ou')){moved=false;if(!S||!cb.out)return;if(!e.detail||aim()!=='+'){cb.out.pick(e.detail?nearO(e).q.i:+pn.getAttribute('data-o'));return;}pn=null;}   /* 놓는 중에는 다른 실외기 바로 옆이나 위를 눌러도 새로 놓음 */
    if(S&&!pn&&aim()!==''){var B=box(),ko=aim();go(ko,apartO(ko,ocell(e.clientX-B.left,e.clientY-B.top),e.clientX-B.left,e.clientY-B.top),true);return;}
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
   판은 12×10칸, 방은 {id,n,x,y,w,h, s 모양}(가장 작은 방은 1×1칸. 깎이지 않은 칸이 하나는 있어야 함). 겹침은 어느 순간에도 만들지 않음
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
  var me=byId(R,id),t={x:lim(x,0,GC-me.w),y:lim(y,0,GR-me.h),w:me.w,h:me.h};if(me.s)t.s=me.s;if(t.x===me.x&&t.y===me.y)return {k:'same',t:t};
  var hit=R.filter(function(r){return r.id!==id&&meet(r,t);});if(!hit.length)return {k:'move',t:t};
  var o=R.filter(function(r){return r.id!==id&&inside(r,cx,cy);})[0];
  return o?{k:'swap',t:o,o:o}:{k:'no',t:t,o:hit[0]};
}
function moved2(R,id,d){
  var a=copy(R),me=byId(a,id),L;if(d.k==='move'){L=inn(me).map(function(e){return [e[0],e[1],e[2]+d.t.x-me.x,e[3]+d.t.y-me.y,e[4]];});me.x=d.t.x;me.y=d.t.y;if(me.b){bear(me,L);a.mv=id;}}
  if(d.k==='swap'){var o=byId(a,d.o.id),i=a.indexOf(me),j=a.indexOf(o);a[i]=ws({id:me.id,n:me.n,x:o.x,y:o.y,w:o.w,h:o.h},o);a[j]=ws({id:o.id,n:o.n,x:me.x,y:me.y,w:me.w,h:me.h},me);}return a;   /* 자리와 모양을 함께 맞바꿈. 벽 · 문 · 창문은 그 자리에 남음 */
}
function edge(a,id,s,n){var was=copy(a),stop=edge0(a,id,s,n);was.forEach(function(o){var r=o.b&&byId(a,o.id);if(r&&!r.s)bear(r,inn(o));});return stop;}   /* 안쪽 벽은 판 위의 제자리에 */
function edge0(a,id,s,n){   /* 한 변을 n칸(+ 바깥 · − 안쪽) 한 칸씩 옮김. 이웃은 그만큼 줄고 1칸이면 거기서 멈춤. 네모인 방만 부름(모양이 있는 방은 「모양 바꾸기」로) */
  var me=byId(a,id),hz=s==='l'||s==='r',Q=hz?'x':'y',S=hz?'w':'h',fwd=s==='r'||s==='b',max=hz?GC:GR,stop=null;
  for(;n>0&&!stop;n--){if(fwd?me[Q]+me[S]>=max:me[Q]<=0)break;
    var t={x:me.x,y:me.y,w:me.w,h:me.h};t[S]++;if(!fwd)t[Q]--;
    var hit=a.filter(function(r){return r.id!==id&&meet(r,t);}),less={},tight=hit.filter(function(r){if(!r.s)return r[S]<=1;less[r.id]=minus(r,cells(t));return !good(less[r.id]);})[0];if(tight){stop=tight.n;break;}
    hit.forEach(function(r){if(r.s){a[a.indexOf(r)]=less[r.id];return;}r[S]--;if(fwd)r[Q]++;});me[Q]=t[Q];me[S]=t[S];}
  for(;n<0&&!stop;n++){if(me[S]<=1){stop='self';break;}me[S]--;if(!fwd)me[Q]++;}
  return stop;
}
/* ══ 방 모양 바꾸기 ══ 칸을 더하고 빼기 · 모서리 비스듬히 깎기 · 옆 방과 합치기. 모두 새 방을 만들어 돌려주고, 쓰기 전에 fault 로 확인 */
function plus(r,L){var g=gridOf(r);L.forEach(function(q){var k=q[0]+','+q[1];if(!g[k])g[k]=q[2]||'1';});return toRoom(r,g);}
function minus(r,L){var g=gridOf(r);L.forEach(function(q){delete g[q[0]+','+q[1]];});return toRoom(r,g);}
function parts(r){var g=gridOf(r),n=0,k,Q;while((k=Object.keys(g)[0])){n++;Q=[k];delete g[k];while(Q.length){var p=Q.pop().split(',').map(Number),m=SD[stAt(r,p[0],p[1])];
  DIR.forEach(function(d){var t=(p[0]+d[0])+','+(p[1]+d[1]);if(g[t]&&m&d[2]&&SD[g[t]]&d[3]){delete g[t];Q.push(t);}});}}return n;}
/* 쓸 수 없는 모양이면 까닭: small 깎이지 않은 칸이 하나도 없음(이름 · 핀 자리가 없음) · split 둘로 나뉨 · hole 가운데가 빔. 괜찮으면 '' */
function fault(r){return !r?'small':!r.s?'':!ring(r)?parts(r)>1?'split':'hole':r.s.indexOf('1')<0?'small':'';}
function good(r){return !fault(r);}
/* 비스듬히 깎을 수 있는 바깥 모서리 [{k 방향, x,y 모서리 칸, n 지금 깎인 칸 수, vx,vy 꼭짓점}] */
var CS={a:[1,1,0,0],b:[-1,1,1,0],c:[-1,-1,1,1],d:[1,-1,0,1]};
function corners(r){
  var o=[];cells(r).forEach(function(q){var x=q[0],y=q[1],n,c;
    if(q[2]==='1'){for(var k in CS){c=CS[k];if(stAt(r,x-c[0],y)==='0'&&stAt(r,x,y-c[1])==='0')o.push({k:k,x:x,y:y,n:0,vx:x+c[2],vy:y+c[3]});}return;}
    c=CS[q[2]];if(stAt(r,x-c[0],y+c[1])===q[2])return;for(n=1;stAt(r,x+n*c[0],y-n*c[1])===q[2];)n++;y-=(n-1)*c[1];o.push({k:q[2],x:x,y:y,n:n,vx:x+c[2],vy:y+c[3]});});
  return o.filter(function(c){return c.n||trim(r,c,1);});
}
function trim(r,c,n){   /* 그 모서리를 n칸만큼 깎은 방(0 = 깎지 않은 모양). 못 깎으면 null */
  var g=gridOf(r),q=CS[c.k],i,j,t;function k(i,j){return (c.x+i*q[0])+','+(c.y+j*q[1]);}
  for(i=0;i<c.n;i++)for(j=0;i+j<c.n;j++)g[k(i,j)]='1';
  for(i=0;i<n;i++){if(g[k(i,-1)]||g[k(-1,i)])return null;for(j=0;i+j<n;j++){if(g[k(i,j)]!=='1')return null;if(i+j<n-1)delete g[k(i,j)];else g[k(i,j)]=c.k;}}
  t=toRoom(r,g);return good(t)?t:null;}
/* 칸 L 가운데 방에 이어 붙는 것 add, 떨어진 것 left */
function grow(r,L){var g=gridOf(r),add=[],go=true;L=L.slice();while(go){go=false;L=L.filter(function(q){if(!DIR.some(function(d){return g[(q[0]+d[0])+','+(q[1]+d[1])];}))return true;g[q[0]+','+q[1]]='1';add.push(q);go=true;return false;});}return {add:add,left:L};}
function owner(x,y){return ED.rooms.filter(function(r){return stAt(r,x,y)!=='0';})[0]||null;}
function beside(r){return ED.rooms.filter(function(o){return o!==r&&grow(r,cells(o)).add.length;});}
function swapIn(L){var a=copy(ED.rooms);L.forEach(function(n){a[a.indexOf(byId(a,n.id))]=n;});return a;}   /* 바뀐 방만 갈아 끼운 목록 */
var BAD={small:'방에는 깎이지 않은 칸이 하나 이상 있어야 합니다.',split:'방이 둘로 나뉩니다. 방은 한 덩어리로 이어져 있어야 합니다.',hole:'가운데가 빈 모양은 만들 수 없습니다. 벽에 붙은 칸부터 눌러 주세요.'};
/* 다른 방 칸까지 가져오기 → {L 바뀐 방들, n 가져오는 칸 수, who 이름} 또는 {e 안내} */
function taking(r,L){
  var me=grow(r,L).add,by=[],n=0,out,bad;me.forEach(function(q){var o=owner(q[0],q[1]);if(!o||o===r)return;n++;if(by.indexOf(o)<0)by.push(o);});if(!n)return null;
  out=by.map(function(o){var t=minus(o,me);if(!bad&&!good(t))bad=o;return t;});if(bad)return {e:josa(bad.n,'이','가')+' 너무 작아지거나 둘로 나뉘어 그 칸은 가져올 수 없습니다.'};
  me=plus(r,me);if(!good(me))return {e:BAD[fault(me)]};return {L:[me].concat(out),n:n,who:by.map(function(o){return o.n;}).join(', ')};}
function paintCells(add,L){   /* 한 번 누르거나 끈 칸들을 반영 */
  var r=byId(ED.rooms,ED.sel),t,a,rest,free,f;ED.take=null;
  if(!add){t=minus(r,L);f=fault(t);if(f){paint();say(BAD[f],true);return;}commit(swapIn([t]),L.length+'칸을 뺐습니다.');return;}
  free=L.filter(function(q){return !owner(q[0],q[1]);});rest=L.filter(function(q){return owner(q[0],q[1]);});a=grow(r,free);t=a.add.length?plus(r,a.add):r;f=fault(t);
  if(f){paint();say(BAD[f],true);return;}
  var k=rest.length?taking(t,rest.concat(a.left)):null;
  if(a.add.length)commit(swapIn([t]),a.add.length+'칸을 넓혔습니다.'+(a.left.length&&!k?' 방과 떨어진 칸은 뺐습니다.':''));
  if(k&&!k.e){ED.take=k;paint();say('이미 '+k.who+'의 자리입니다. 옮겨 오려면 아래 「'+k.n+'칸 가져오기」를 눌러 주세요.');return;}
  if(!a.add.length){paint();say(k?k.e:(rest.length?'이미 '+owner(rest[0][0],rest[0][1]).n+'의 자리입니다. ':'')+'방과 붙어 있는 칸부터 눌러 주세요.',true);}
}
function cutAt(c){   /* 누를 때마다 1칸 · 2칸 · … 더 깎고, 더 못 깎으면 처음 모양으로 */
  var r=byId(ED.rooms,ED.sel),t=c.n<4?trim(r,c,c.n+1):null,o;ED.take=null;
  if(t){var c2=corners(t).filter(function(q){return q.k===c.k&&q.vx===c.vx&&q.vy===c.vy;})[0];commit(swapIn([t]),'모서리를 깎았습니다. 한 번 더 누르면 '+(c2&&c2.n<4&&trim(t,c2,c2.n+1)?'더 크게 깎입니다.':'처음 모양으로 돌아갑니다.'));return;}
  t=trim(r,c,0);o=t&&ED.rooms.filter(function(q){return q!==r&&meet(q,t);})[0];
  if(!t||o){paint();say(o?'깎은 자리에 '+josa(o.n,'이','가')+' 있어 처음 모양으로 되돌릴 수 없습니다.':'이 모서리는 더 깎을 수 없습니다.',true);return;}
  commit(swapIn([t]),'모서리를 처음 모양으로 되돌렸습니다.');}
function square(){   /* 네모로 되돌리기: 감싸는 네모에 다른 방이 없으면 그대로, 있으면 방 안의 가장 넓은 네모 */
  var r=byId(ED.rooms,ED.sel),t={id:r.id,n:r.n,x:r.x,y:r.y,w:r.w,h:r.h},c=core(r),hit=ED.rooms.some(function(q){return q!==r&&meet(q,t);});ED.take=null;
  if(hit){if(c.w<2||c.h<2)c=block(r)||c;t.x=c.x;t.y=c.y;t.w=c.w;t.h=c.h;}bear(t,inn(r));commit(swapIn([t]),hit?'옆에 다른 방이 있어 방 안에서 가장 넓은 네모로 바꿨습니다.':'네모로 되돌렸습니다.');}
function join(id){
  var r=byId(ED.rooms,ED.sel),o=byId(ED.rooms,id),t;if(!r||!o||o===r)return;
  if(beside(r).indexOf(o)<0){say(josa(o.n,'은','는')+' '+josa(r.n,'과','와')+' 떨어져 있습니다. 「모양 바꾸기」로 사이의 칸을 먼저 채워 주세요.',true);return;}
  t=plus(r,cells(o));if(!good(t)){say('합치면 '+(fault(t)==='hole'?'가운데가 빈 모양이 되어':'한 덩어리로 이어지지 않아')+' 합칠 수 없습니다.',true);return;}
  bear(t,inn(r).concat(inn(o)));var a=abs(ED.rooms),m=cmap(ED.rooms),in2=Object.keys(a.W).some(function(k){var s=sides(m,ep(k));return s.indexOf(r)>=0&&s.indexOf(o)>=0;});
  ED.panel='';var J=swapIn([t]).filter(function(q){return q.id!==id;});J.al={};J.al[id]=r.id;commit(J,josa(r.n,'과','와')+' '+josa(o.n,'을','를')+' 합쳤습니다. 방 이름은 「'+r.n+'」입니다.'+(in2?' 두 방 사이에 넣은 벽은 남아 있습니다. 「벽·문·창문」에서 누르면 지워집니다.':''));focusTool('join');$.b.scrollTop=0;}
function side(r,o){var a=core(r),b=core(o),x=b.x+b.w/2-a.x-a.w/2,y=b.y+b.h/2-a.y-a.h/2;return Math.abs(x)>Math.abs(y)?x<0?'왼쪽':'오른쪽':y<0?'위쪽':'아래쪽';}
function shaping(k){var w=ED.shape==='wall';if(k==='wall')ED.sel=null;ED.door='';ED.shape=k;ED.take=null;ED.panel='';ED.cur=null;paint();say();if(k){SH.focus({preventScroll:true});$.b.scrollTop=0;}else focusTool(w?'wall':'shape');}
/* ══ 벽 · 문 · 창문 ══ 방 배치가 A 에서 B 로 바뀐 뒤 제자리를 다시 찾음. B 의 방들은 안쪽 것을 이미 데려온 상태(toRoom · bear)
   넣은 벽: 두 방 사이에 놓은 것은 그 두 방의 경계를 따라가고, 두 방이 떨어지면 빠짐. 문 · 창문: 그 자리에 여전히 벽이 있으면 그대로, 벽이 옮겨 갔으면 따라가고, 벽이 없어지면 빠짐
   지운 벽: 그 두 방(바깥벽이면 그 방과 빈 자리)의 경계를 따라가고, 짝이 달라지면 빠져서 벽이 다시 생김
   방을 통째로 옮기면(B.mv) 바깥벽의 것은 방과 함께 감. B.al = 합쳐서 없어진 방 {없어진 id:남은 id}. GONE = 빠진 수 [벽, 문, 창문, 다시 생긴 벽, 긴 문]. B 는 고치지 않고 새 목록을 돌려줌 */
var GONE=null;
function settle(A,B){
  GONE=null;if(!A.some(function(r){return r.b;})&&!B.some(function(r){return r.b;}))return B;GONE=[0,0,0,0,0];
  var id0=B.mv,al=B.al||{},mv=id0&&[byId(A,id0),byId(B,id0)],a=abs(A),ma=cmap(A),mb=cmap(B=copy(B)),M=none(),used={};
  function idOf(r){return r?al[r.id]||r.id:'';}
  function wallAt(t,k){return t==='G'?longK(mb,M.W,k,M.X):wallK(mb,M.W,k,M.X);}
  function seek(k,p,q,wall){   /* 같은 줄에서 가장 가까운 「p 다음 q」 경계. wall = 문 · 창문 종류, '' = 바깥벽도 짝이 꼭 맞는 것만 */
    var e=ep(k),h=e[0]==='h',b=null,at=h?e[2]:e[1];for(var i=0;i<=(h?GR:GC);i++){var z=ek(e[0],h?e[1]:i,h?i:e[2]),s=sides(mb,ep(z)),u=idOf(s[0]),v=idOf(s[1]),d=Math.abs(i-at);
      if(u===v||(p?u!==p:v!==q)||(p&&q&&v!==q)||(wall===''&&(u!==p||v!==q))||(wall&&!wallAt(wall,z)))continue;if(!b||d<b.d)b={d:d,k:z};}return b&&b.k;}
  B.forEach(function(r){if(r.b)dec(r).forEach(function(e){var k=ek(e[1],e[2]+r.x,e[3]+r.y),s=sides(mb,ep(k)),o=sides(ma,ep(k));if((s[0]===r&&s[1]===r)||(o[0]&&o[0]===o[1]&&o[0].id===r.id))M[e[0]][k]=e[4];});});
  ['D','N','G'].forEach(function(t){Object.keys(M[t]).forEach(function(k){used[k]=1;if(t==='G')used[nxt(k,1)]=1;});});
  Object.keys(a.W).forEach(function(k){var s=sides(ma,ep(k)),p=idOf(s[0]),q=idOf(s[1]),n=sides(mb,ep(k)),u=idOf(n[0]),v=idOf(n[1]),z;if(s[0]===s[1])return;
    if((u===p&&v===q)||(u===q&&v===p))M.W[k]=1;else if(z=seek(k,p,q))M.W[z]=1;else if(u&&u===v&&(!byId(B,p)||!byId(B,q)))M.W[k]=1;});
  Object.keys(a.X).forEach(function(k){var e=ep(k),s=sides(ma,e),p=idOf(s[0]),q=idOf(s[1]),n,u,v,z=k;if(p===q){GONE[3]--;return;}
    if(mv&&(p||q)===id0&&(!p||!q))z=ek(e[0],e[1]+mv[1].x-mv[0].x,e[2]+mv[1].y-mv[0].y);n=sides(mb,ep(z));u=idOf(n[0]);v=idOf(n[1]);
    if(!(u===p&&v===q)&&!(p&&q&&u===q&&v===p))z=z===k&&seek(k,p,q,'');if(p&&q&&(u=byId(B,p))&&(v=byId(B,q))&&openTo(u,v))GONE[3]--;else if(z)M.X[z]=1;});   /* 이름이 바뀌어 원래 벽이 없는 사이가 된 것은 다시 생긴 것이 아님 */
  ['D','G','N'].forEach(function(t){Object.keys(a[t]).forEach(function(k){var e=ep(k),s=sides(ma,e),p=idOf(s[0]),q=idOf(s[1]),z;if(s[0]===s[1])return;
    if(mv&&(p||q)===id0&&(!p||!q)){z=ek(e[0],e[1]+mv[1].x-mv[0].x,e[2]+mv[1].y-mv[0].y);if(!wallAt(t,z))z='';}
    else z=wallAt(t,k)?k:seek(k,p,q,t);
    if(z&&!own(used,z)&&!(t==='G'&&own(used,nxt(z,1)))){M[t][z]=a[t][k];used[z]=1;if(t==='G')used[nxt(z,1)]=1;}});});
  assign(B,M);var b=abs(B);function n(o){return Object.keys(o).length;}
  GONE=[Object.keys(a.W).filter(function(k){return !wallK(mb,{},k);}).length-n(b.W),n(a.D)-n(b.D),n(a.N)-n(b.N),GONE[3]+n(a.X)-n(b.X),n(a.G)-n(b.G)];return B;}
function goneTxt(G){var L=G?[G[0]>0?'벽 '+G[0]+'칸':'',G[1]>0?'문 '+G[1]+'개':'',G[4]>0?'긴 문 '+G[4]+'개':'',G[2]>0?'창문 '+G[2]+'칸':''].filter(Boolean):[],x=G&&G[3]>0?'지운 벽 '+G[3]+'칸은 다시 생겼습니다.':'';return (L.length?'자리가 없어진 '+L.join(', ')+josa(L[L.length-1],'은','는').slice(L[L.length-1].length)+' 빠졌습니다.':'')+(L.length&&x?' ':'')+x;}
function tally(R){var M=abs(R);return KS.split('').map(function(t){return Object.keys(M[t]).length;});}
/* 문이 열리는 방향 고르기: 복도 · 현관 · 거실보다 방 쪽으로, 같으면 작은 방 쪽으로. 경첩은 모서리에 가까운 쪽 */
var HALL={'복도':1,'현관':2,'거실':3,'주방':4};
function jam(m,M,k){var v=M.G[k],e=ep(k),h=e[0]==='h',r=v==null?null:sides(m,e)[v>>1],q=h?e[2]:e[1],a=(h?e[1]:e[2])+(v&1),p=v>1?1:-1;return !!r&&slim(r)&&wallK(m,M.W,h?ek('h',a,q+p):ek('v',q+p,a),M.X)>0;}   /* 긴 문의 문짝이 깊이 1칸 방을 지나 맞은편 벽에 걸리는지 */
function swing(m,W,e,X,g){   /* g = 긴 문: 문짝이 지나가는 자리에 다른 벽이 덜 걸리는 쪽 먼저 */
  var s=sides(m,e),h=e[0]==='h',v;function rank(r){return HALL[bn(r.n)]||5;}
  v=!s[0]?1:!s[1]?0:s[0]===s[1]?1:rank(s[0])!==rank(s[1])?+(rank(s[1])>rank(s[0])):+(cells(s[1]).length<=cells(s[0]).length);
  function far(end){for(var i=0;i<GC;i++){var c=end?i+(g?2:1):-i,k=h?ek('v',e[1]+c,v?e[2]:e[2]-1):ek('h',v?e[1]:e[1]-1,e[2]+c);if(wallK(m,W,k,X))return i;}return 99;}
  function hits(z){var n=0,p=z>1?1:-1,q=h?e[2]:e[1],t=z>1?q:q-1;[0,1].forEach(function(i){var a=(h?e[1]:e[2])+i,w=(z&1)===i?3:1,c=m[h?a+','+t:t+','+a];if(wallK(m,W,h?ek('h',a,q+p):ek('v',q+p,a),X))n+=w;if(c&&c[1]!=='1')n+=w;c=m[h?a+','+(t+p):(t+p)+','+a];if(c&&c[1]!=='1')n+=w;});
    var a=(h?e[1]:e[2])+1;return n+(wallK(m,W,h?ek('v',a,t+p):ek('h',t+p,a),X)?2:0);}
  v=v*2+(far(1)<far(0)?1:0);if(g){var Q=ways(m,ek.apply(null,e),true);return [v,v^1,v^2,v^3].filter(function(z){return Q.indexOf(z)>=0;}).map(function(z,i){return [hits(z)*10+i,z];}).sort(function(a,b){return a[0]-b[0];})[0][1];}return [v,v^1,v^2,v^3].filter(function(z){return swingOk(m,e,z);})[0];}
var KN={W:'벽',D:'문',N:'창문',X:'벽 지우기',G:'긴 문'},HOWTO={X:'지울 벽을 누르거나 벽을 따라 끌어 주세요. 지운 자리를 다시 누르면 벽이 되살아납니다.',G:'벽을 누르면 두 칸짜리 긴 문이 놓입니다. 다시 누르면 지워집니다.',W:'선을 따라 끌면 벽이 놓입니다. 놓은 벽을 누르거나 그 위를 끌면 지워집니다.',D:'벽을 누르면 문이 놓입니다. 문을 다시 누르면 지워집니다.',N:'벽을 누르거나 벽을 따라 끌면 창문이 놓입니다. 다시 누르면 지워집니다.'};
function kd(){return ED.kind==='D'&&ED.big?'G':ED.kind;}   /* 지금 놓는 것. 「문」 안에서 방문과 긴 문을 고름 */
function lay(){return {m:cmap(ED.rooms),a:abs(ED.rooms)};}
function canPut(L,k){if(ED.kind!=='W')return (ED.kind==='X'&&own(L.a.X,k))||wallK(L.m,L.a.W,k,L.a.X)>0;if(own(L.a.X,k))return true;var s=sides(L.m,ep(k));return !!s[0]&&!!s[1]&&openTo(s[0],s[1]);}
function whyNot(L,k,x,y){
  if(ED.kind==='W')return wallK(L.m,L.a.W,k)?'거기에는 이미 벽이 있습니다. 없애려면 「벽 지우기」를 고른 다음 눌러 주세요.':'벽은 방 안쪽 선이나, 거실과 복도 사이처럼 벽이 없는 자리에 놓을 수 있습니다.';
  var c=L.m[Math.floor(x)+','+Math.floor(y)],er=ED.kind==='X';if(own(L.a.X,k))return '벽을 지운 자리에는 '+josa(KN[kd()],'을','를')+' 놓을 수 없습니다. 「벽」으로 벽을 먼저 놓아 주세요.';
  return c&&c[1]!=='1'?er?'비스듬한 벽은 지울 수 없습니다. 곧은 벽을 눌러 주세요.':'비스듬한 벽에는 '+josa(KN[kd()],'을','를')+' 놓을 수 없습니다. 곧은 벽 위를 눌러 주세요.':er?'지울 벽 위를 눌러 주세요. 거기에는 벽이 없습니다.':'벽 위를 눌러 주세요. 벽이 없는 자리에는 「벽」을 먼저 놓으면 됩니다.';}
/* 그 칸을 품는 긴 문 자리(첫 칸). f = 누른 곳이 칸의 어디쯤인지(0~1): 가까운 쪽 먼저, 다른 긴 문과 겹치는 쪽은 나중 */
function pairAt(L,k,f){var c=cover(L.a.G,k),S;if(c)return c;S=[k,nxt(k,-1)];if(f<.5)S.reverse();S=S.filter(function(z){return longK(L.m,L.a.W,z,L.a.X);});return S.filter(function(z){return !cover(L.a.G,z)&&!cover(L.a.G,nxt(z,1));})[0]||S[0]||'';}
var NOPAIR='긴 문은 곧은 벽 두 칸이 이어진 곳에 놓입니다. 벽이 더 긴 자리를 누르거나 「방문」을 골라 주세요.';
/* 누른 자리에서 가장 가까운 선 한 칸. 놓을 수 있는 선을 조금 더 쳐 줌 */
function aim(L,x,y){
  var cx=lim(Math.floor(x),0,GC-1),cy=lim(Math.floor(y),0,GR-1),u=x-cx,v=y-cy,C=[['h',cx,cy,v],['h',cx,cy+1,1-v],['v',cx,cy,u],['v',cx+1,cy,1-u]].map(function(c){var k=ek(c[0],c[1],c[2]),ok=canPut(L,k);return {k:k,d:c[3],ok:ok,v:c[3]+(ok?0:.15)};}).sort(function(a,b){return a.v-b.v;}),c=C[0];
  if(c.ok&&ED.kind!=='W'&&c.d>.43)c={k:c.k};if(c.ok&&kd()==='G'){c.k=pairAt(L,c.k,c.k[0]==='h'?u:v);if(!c.k)return {L:[],why:NOPAIR};}return c.ok?{L:[c.k]}:{L:[],why:whyNot(L,c.k,x,y)};}
/* 끈 자리: 가로나 세로로 곧은 한 줄. 끝은 반 칸쯤 덜 끌어도 채움 */
function strip(L,g,x,y){
  var dx=x-g.x0,dy=y-g.y0,h=g.ax?Math.abs(dx)*(g.ax==='h'?1.4:1)>=Math.abs(dy)*(g.ax==='h'?1:1.4):Math.abs(dx)>=Math.abs(dy),a=h?g.x0:g.y0,z=h?x:y,p=h?g.y0:g.x0,max=h?GC:GR,lo=lim(Math.floor(Math.min(a,z)+.25),0,max-1),hi=lim(Math.ceil(Math.max(a,z)-.25),lo+1,max),n=Math.round(p),o=p>n?n+1:n-1,out;g.ax=h?'h':'v';
  function row(q){var o=[];for(var i=lo;i<hi;i++)o.push(h?ek('h',i,q):ek('v',q,i));return z<a?o.reverse():o;}
  function some(R){return R.some(function(k){return canPut(L,k);});}
  out=row(n);if(!some(out)&&Math.abs(p-o)<=.7&&some(row(o)))out=row(o);
  return some(out)?{L:out.filter(function(k){return canPut(L,k);}),cut:out.some(function(k){return !canPut(L,k);})}:{L:[],why:whyNot(L,out[0],g.x0,g.y0)};}
function trace(g,x,y){   /* 지금 손가락 자리로 놓일 칸을 정함. 첫 칸에 이미 있으면 지우기 */
  var L=lay(),t=ED.kind==='D'?aim(L,x,y):Math.max(Math.abs(x-g.x0),Math.abs(y-g.y0))<.45?aim(L,g.x0,g.y0):strip(L,g,x,y),H=L.a[kd()];
  t.add=!(t.L.length&&own(H,t.L[0]));t.L=t.L.filter(function(k){return own(H,k)!==t.add;});return t;}
function putOn(t){
  if(!t.L.length){paint();say(t.why||HOWTO[kd()],!!t.why);return;}
  var K=kd(),L=lay(),M=L.a,was=tally(ED.rooms),R=copy(ED.rooms),n=t.L.length,x={D:0,N:0,G:0},now,msg,q;ED.door='';
  t.L.forEach(function(k){
    if(!t.add){delete M[K][k];return;}
    if(K==='X'&&own(M.W,k)){delete M.W[k];return;}if(K==='W'&&own(M.X,k)){delete M.X[k];return;}   /* 넣은 벽은 빼고, 지운 자리는 원래 벽을 되살림: 둘이 겹치지 않게 */
    if(K==='W'||K==='X'){M[K][k]=1;return;}
    (K==='G'?[k,nxt(k,1)]:[k]).forEach(function(c){var g=cover(M.G,c);if(g&&(K!=='G'||g!==k)){delete M.G[g];x.G++;}['D','N'].forEach(function(z){if(z!==K&&own(M[z],c)){delete M[z][c];x[z]++;}});});
    M[K][k]=K==='N'?1:swing(L.m,M.W,ep(k),M.X,K==='G');if(K!=='N')ED.door=k;});
  assign(R,M);now=tally(R);q=[x.D?'문 '+x.D+'개':'',x.N?'창문 '+x.N+'칸':'',x.G?'긴 문 '+x.G+'개':''].filter(Boolean).join(', ');
  if(K==='G')msg=t.add?(q?q+josa(q.slice(-1),'을','를').slice(1)+' 긴 문으로 바꿨습니다.':'긴 문을 놓았습니다.')+(jam(L.m,M,ED.door)?' 방이 좁아 문짝이 맞은편 벽에 걸립니다.':'')+' 열리는 방향은 아래 단추로 바꿀 수 있습니다.':'긴 문을 지웠습니다.';
  else if(K==='D')msg=t.add?(x.G?'긴 문을 방문으로 바꿨습니다.':x.N?'창문을 문으로 바꿨습니다.':'문을 놓았습니다.')+' 열리는 방향은 아래 단추로 바꿀 수 있습니다.':'문을 지웠습니다.';
  else if(K==='X')msg='벽 '+n+'칸을 '+(t.add?'지웠습니다.'+onIt(was,now,'그 위의'):'되살렸습니다.');
  else msg=KN[K]+' '+n+'칸을 '+(t.add?'놓았습니다.':'지웠습니다.')+(t.cut&&K==='W'&&t.add?' 이미 벽이 있는 자리는 뺐습니다.':'')+(x.D?' 그 자리의 문은 창문으로 바뀌었습니다.':'')+(x.G?' 그 자리의 긴 문은 빠졌습니다.':'')+(K==='W'?onIt(was,now,t.add?'그 벽에 걸리는':'그 위의'):'');
  commit(R,msg,1);}
function onIt(a,b,w){var L=[a[1]>b[1]?'문 '+(a[1]-b[1])+'개':'',a[4]>b[4]?'긴 문 '+(a[4]-b[4])+'개':'',a[2]>b[2]?'창문 '+(a[2]-b[2])+'칸':''].filter(Boolean);return L.length?' '+w+' '+L.join(', ')+'도 함께 지웠습니다.':'';}
function count(K){var n=tally(ED.rooms);return n[KS.indexOf(K)]+(K==='D'?n[4]:0);}   /* 「문」은 방문과 긴 문을 함께 셈 */
function wipe(){   /* 지금 고른 종류만, 지금 보는 층에서 모두 지움(지운 벽은 모두 되살림) */
  var K=ED.kind,M=abs(ED.rooms),was=tally(ED.rooms),R=copy(ED.rooms),n=count(K),fl1=lv().length>1?FK[ED.f]+'에 ':'';if(!n)return;M[K]={};if(K==='D')M.G={};assign(R,M);ED.door='';
  commit(R,K==='X'?fl1.replace('에 ','에서 ')+'지운 벽 '+n+'칸을 모두 되살렸습니다.':fl1+'넣은 '+KN[K]+' '+n+(K==='D'?'개를':'칸을')+' 모두 지웠습니다.'+(K==='W'?onIt(was,tally(R),'그 위의')+' 방 둘레의 벽은 그대로입니다.':''),1);}
function turn(){   /* 방금 놓은 문의 방향을 차례로 */
  var M=abs(ED.rooms),k=ED.door,R=copy(ED.rooms),T=own(M.G,k)?M.G:M.D,Q;if(!own(T,k))return;Q=ways(cmap(R),k,T===M.G);if(Q.length<2)return;
  T[k]=Q[(Q.indexOf(T[k])+1)%Q.length];assign(R,M);commit(R,'문이 열리는 방향을 바꿨습니다. 한 번 더 누르면 다른 방향이 됩니다.',1);}
function turns(){var M=abs(ED.rooms),k=ED.door,g=own(M.G,k);return !!k&&(g||own(M.D,k))&&ways(cmap(ED.rooms),k,g).length>1;}
/* 만들기 판 위의 벽 · 문 · 창문. 벽 도구를 쓰는 동안은 완성된 그림과 같은 벽을 모두 보여 주고, 아니면 넣은 것만. skip = 끌고 있는 방 */
function board3(skip){
  var w=ED.shape==='wall',P,h='';$.bd.classList.toggle('fp-wm',w);
  if(w||ED.rooms.some(function(r){return r.b;})){
    if(w){P=build(ED.rooms,null,1);h=lines(P);}
    else{var R=skip?copy(ED.rooms).filter(function(r){return r.id!==skip;}):ED.rooms;if(skip)fix(R);P=build(R,null,1);var m0=skip&&cmap(ED.rooms);Object.keys(abs(R).X).forEach(function(k){if(!skip||!sides(m0,ep(k)).some(function(r){return r&&r.id===skip;}))h+=one4(k,'fp-gp')+one4(k,'fp-op');});Object.keys(abs(R).W).forEach(function(k){h+=one4(k,'fp-w2');});P.doors.forEach(function(q){h+=line(q[0],q[1],q[2],q[3],'fp-gp');});h+=marks(P);}}
  if(!h){if(WL.parentNode)$.bd.removeChild(WL);return;}
  if(WL._h!==h)WL.innerHTML='<svg class="fp-svg" viewBox="0 0 '+GC*GU+' '+GR*GU+'" aria-hidden="true">'+(WL._h=h)+'</svg>';if(!WL.parentNode)$.bd.appendChild(WL);}
function one4(k,c){var e=ep(k),t=c==='fp-w2'?1.75:0;return line(e[0],(e[0]==='h'?e[2]:e[1])*GU,(e[0]==='h'?e[1]:e[2])*GU-t,((e[0]==='h'?e[1]:e[2])+1)*GU+t,c);}
function wall2(g){   /* 벽 도구 판: 놓을 수 있는 선은 흐리게, 넣은 것은 파랗게, 놓는 중인 것은 굵게 */
  var L=lay(),h='',d='',o='',x,y,k,s;
  if(ED.kind==='W')for(x=0;x<=GC;x++)for(y=0;y<=GR;y++)['h','v'].forEach(function(t){k=ek(t,x,y);if(!canPut(L,k)||own(L.a.W,k))return;s=sides(L.m,ep(k));k='M'+x*GU+' '+y*GU+(t==='h'?'h':'v')+GU;if(s[0]===s[1])d+=k;else o+=k;});
  if(ED.kind!=='W')Object.keys(L.a.X).forEach(function(k){var e=ep(k);o+='M'+e[1]*GU+' '+e[2]*GU+e[0]+GU;});   /* 지운 벽은 어느 도구에서나 점선 */
  if(d)h+='<path class="gr" d="'+d+'"/>';if(o)h+='<path class="op" d="'+o+'"/>';
  Object.keys(ED.kind==='W'?L.a.W:{}).forEach(function(k){h+=one4(k,'mw');});
  if(ED.kind==='D'&&ED.door&&(own(L.a.D,ED.door)||own(L.a.G,ED.door)))h+=ring4(ED.door,'on',own(L.a.G,ED.door)?2:1);
  if(g&&g.t&&g.t.L.length)h+='<path class="'+(g.t.add===(ED.kind!=='X')?'nw':'er')+'" d="'+g.t.L.map(function(k){var e=ep(k);return 'M'+e[1]*GU+' '+e[2]*GU+e[0]+GU*(kd()==='G'?2:1);}).join('')+'"/>';
  if(ED.cur)h+=ring4(ek.apply(null,ED.cur),'cu');return h;}
function ring4(k,c,n){var e=ep(k),h=e[0]==='h',z=GU*(n||1)-2;return '<rect class="'+c+'" x="'+(e[1]*GU-(h?-1:9))+'" y="'+(e[2]*GU-(h?9:-1))+'" width="'+(h?z:18)+'" height="'+(h?18:z)+'" rx="5"/>';}
/* 모양 바꾸기 판: 방 위에 덮여 누름 · 끌기 · 화살표 키를 받음 */
function board2(){
  var wl=ED.shape==='wall',r=wl||ED.shape&&byId(ED.rooms,ED.sel);board3();$.bd.classList.toggle('fp-on',!!r&&!wl);Object.keys(EL).forEach(function(id){EL[id].inert=!!r;});
  if(!r){if(SH.parentNode)$.bd.removeChild(SH);return;}
  var h='',g=ED.g&&ED.g.sh?ED.g:null,box=function(x,y,c,m){return '<rect class="'+c+'" x="'+(x+m)+'" y="'+(y+m)+'" width="'+(1-m*2)+'" height="'+(1-m*2)+'" rx=".12"/>';},line='';
  if(wl)h=wall2(ED.g&&ED.g.wl?ED.g:null);
  else if(ED.shape==='cell'){
    cells(r).forEach(function(q){if(stAt(r,q[0]+1,q[1])!=='0')line+='M'+(q[0]+1)+' '+(q[1]+.12)+'v.76';if(stAt(r,q[0],q[1]+1)!=='0')line+='M'+(q[0]+.12)+' '+(q[1]+1)+'h.76';});h+='<path class="gr" d="'+line+'"/>';line='';
    for(var y=0;y<GR;y++)for(var x=0;x<GC;x++)if(!owner(x,y)&&grow(r,[[x,y]]).add.length){h+=box(x,y,'pl',.1);line+='M'+(x+.32)+' '+(y+.5)+'h.36M'+(x+.5)+' '+(y+.32)+'v.36';}
    h+='<path class="ps" d="'+line+'"/>';if(ED.take)cells(ED.take.L[0]).forEach(function(q){if(stAt(r,q[0],q[1])==='0')h+=box(q[0],q[1],'tk',.06);});
    if(g)Object.keys(g.L).forEach(function(k){h+=box(g.L[k][0],g.L[k][1],g.add?'ad':'rm',0);});if(ED.cur)h+=box(ED.cur[0],ED.cur[1],'cu',.03);
  }else corners(r).forEach(function(c,i){var p=mark4(c);h+='<circle class="co'+(c.n?' on':'')+(ED.cur&&ED.cur[0]===i?' cu':'')+'" cx="'+p[0]+'" cy="'+p[1]+'" r=".34"/>';});
  if(SH._h!==h)SH.innerHTML='<svg viewBox="0 0 '+(wl?GC*GU+' '+GR*GU:'12 10')+'" aria-hidden="true">'+(SH._h=h)+'</svg>';if(!SH.parentNode)$.bd.appendChild(SH);
  SH.setAttribute('aria-label',wl?ED.kind==='X'?'벽 지우기. 화살표로 선을 옮기고 스페이스 키로 지우거나 되살립니다':KN[kd()]+' 놓기. 화살표로 선을 옮기고 스페이스 키로 놓거나 지웁니다':r.n+' 모양 바꾸기. '+(ED.shape==='cell'?'화살표로 칸을 옮기고 스페이스 키로 더하거나 뺍니다':'화살표로 모서리를 고르고 스페이스 키로 깎습니다'));
}
function mark4(c){var q=CS[c.k];return [lim(c.vx+q[0]*c.n/2,.36,GC-.36),lim(c.vy+q[1]*c.n/2,.36,GR-.36)];}
function shWire(){
  function ptOf(e){var B=$.bd.getBoundingClientRect();return [lim((e.clientX-B.left)/B.width*GC,0,GC-.001),lim((e.clientY-B.top)/B.height*GR,0,GR-.001)];}
  function cellOf(e){var B=$.bd.getBoundingClientRect();return [lim(Math.floor((e.clientX-B.left)/B.width*GC),0,GC-1),lim(Math.floor((e.clientY-B.top)/B.height*GR),0,GR-1)];}
  function put(g,x,y){var mine=stAt(byId(ED.rooms,ED.sel),x,y)!=='0';if(mine!==g.add)g.L[x+','+y]=[x,y];}
  SH.addEventListener('pointerdown',function(e){
    e.stopPropagation();if(!ED||ED.g||e.button)return;ED.cur=null;ED.take=null;
    if(ED.shape==='wall'){var q=ptOf(e);ED.door='';ED.g={sh:1,wl:1,p:e.pointerId,x0:q[0],y0:q[1]};track(e,SH,$.bd,move,end);ED.g.t=trace(ED.g,q[0],q[1]);tools();board2();return;}var c=cellOf(e);ED.g={sh:1,p:e.pointerId,add:ED.shape==='cell'&&!(stAt(byId(ED.rooms,ED.sel),c[0],c[1])!=='0'),L:{},at:c};
    track(e,SH,$.bd,move,end);if(ED.shape==='cell'){put(ED.g,c[0],c[1]);tools();board2();}});
  function move(e){
    var g=ED&&ED.g,n;if(!g||!g.sh)return;
    if(g.wl){var q=ptOf(e),k=JSON.stringify(g.t);g.t=trace(g,q[0],q[1]);if(JSON.stringify(g.t)===k)return;board2();n=g.t.L.length;say(n?(ED.kind==='X'?'벽':KN[kd()])+(ED.kind==='D'?'을':' '+n+'칸을')+(ED.kind==='X'?g.t.add?' 지우는':' 되살리는':g.t.add?' 놓는':' 지우는')+' 중입니다.':g.t.why||'',!n&&!!g.t.why);return;}
    if(ED.shape!=='cell')return;var c=cellOf(e),a=g.at;n=Math.max(Math.abs(c[0]-a[0]),Math.abs(c[1]-a[1]));if(!n)return;
    for(var i=1;i<=n;i++)put(g,Math.round(a[0]+(c[0]-a[0])*i/n),Math.round(a[1]+(c[1]-a[1])*i/n));g.at=c;board2();var k=Object.keys(g.L).length;say(k+'칸을 '+(g.add?'더하는':'빼는')+' 중입니다.');}
  function end(ok,e){
    var g=ED&&ED.g;if(!g)return;ED.g=null;if(!ok||(!e&&ED.shape==='cut')){paint();say();return;}if(g.wl){putOn(g.t);return;}
    if(ED.shape==='cell'){paintCells(g.add,Object.keys(g.L).map(function(k){return g.L[k];}));return;}
    var B=$.bd.getBoundingClientRect(),x=(e.clientX-B.left)/B.width*GC,y=(e.clientY-B.top)/B.height*GR,b=null;corners(byId(ED.rooms,ED.sel)).forEach(function(c){var p=mark4(c),d=(p[0]-x)*(p[0]-x)+(p[1]-y)*(p[1]-y);if(d<2&&(!b||d<b.d))b={d:d,c:c};});
    if(b)cutAt(b.c);else say('방 모서리의 동그라미를 눌러 주세요.',true);}
  SH.addEventListener('keydown',function(e){
    if(!ED||ED.g)return;var K={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],go=e.key==='Enter'||e.key===' ',r=byId(ED.rooms,ED.sel),c,C;if(!K&&!go)return;e.preventDefault();
    if(ED.shape==='wall'){   /* ← → 는 같은 방향 선으로, ↑ ↓ 는 가로선과 세로선을 번갈아: 모든 선에 닿음 */
      var L=lay(),k,t;c=ED.cur;if(!c){t=cells(ED.rooms[0])[0];ED.cur=[ED.kind==='W'?'v':'h',t[0]+(ED.kind==='W'?1:0),t[1]];}
      else if(K){ED.door='';if(K[0])c[1]=lim(c[1]+K[0],0,c[0]==='h'?GC-1:GC);else if(c[0]==='h'){if(K[1]>0?c[2]<GR:c[2]>0)ED.cur=['v',c[1],K[1]>0?c[2]:c[2]-1];}else ED.cur=['h',Math.min(c[1],GC-1),K[1]>0?c[2]+1:c[2]];}
      c=ED.cur;k=ek(c[0],c[1],c[2]);if(go){t=canPut(L,k)?(k=kd()==='G'?pairAt(L,k,1):k)?{L:[k],add:!own(L.a[kd()],k)}:{L:[],why:NOPAIR}:{L:[],why:whyNot(L,k,Math.min(c[1],GC-1),Math.min(c[2],GR-1))};putOn(t);return;}
      board2();t=wallK(L.m,L.a.W,k,L.a.X);say((c[0]==='h'?'가로선':'세로선')+', 가로 '+(c[1]+1)+', 세로 '+(c[2]+1)+'. '+(own(L.a.D,k)?'문':cover(L.a.G,k)?'긴 문':own(L.a.N,k)?'창문':own(L.a.X,k)?'지운 벽':t===3?'넣은 벽':t?'벽':canPut(L,k)?'벽 없음':'놓을 수 없는 자리'));return;}
    if(ED.shape==='cut'){C=corners(r);if(!C.length)return;if(!ED.cur)ED.cur=[0];else if(K)ED.cur=[(ED.cur[0]+(K[0]+K[1])+C.length)%C.length];c=C[Math.min(ED.cur[0],C.length-1)];
      if(go){cutAt(c);C=corners(byId(ED.rooms,ED.sel));C.some(function(q,i){if(q.k===c.k&&q.vx===c.vx&&q.vy===c.vy){ED.cur=[i];return true;}return false;});board2();}
      else{board2();say({a:'왼쪽 위',b:'오른쪽 위',c:'오른쪽 아래',d:'왼쪽 아래'}[c.k]+' 모서리'+(c.n?', '+c.n+'칸 깎임':'')+'. 가로 '+(c.x+1)+', 세로 '+(c.y+1));}return;}
    c=cells(r)[0];if(!ED.cur)ED.cur=[c[0],c[1]];else if(K)ED.cur=[lim(ED.cur[0]+K[0],0,GC-1),lim(ED.cur[1]+K[1],0,GR-1)];
    var x=ED.cur[0],y=ED.cur[1],o=owner(x,y);if(go)paintCells(o!==r,[[x,y]]);else{board2();say('가로 '+(x+1)+', 세로 '+(y+1)+'. '+(o===r?'이 방':o?o.n:'빈 칸'));}});
}
/* 옆 방을 넓히다가 폭이 1칸으로 줄어든 방 알림 */
function thinned(A,B,id){var L=B.filter(function(r){var o=r.id!==id&&byId(A,r.id);return !!o&&slim(r)&&!slim(o);}).map(function(r){return r.n;}),t=L.join(', ');return L.length?t+josa(L[L.length-1],'이','가').slice(L[L.length-1].length)+' 1칸 폭으로 줄었습니다.':'';}
function told(s,A,B,id){return [stopMsg(s),thinned(A,B,id)].filter(Boolean).join(' ');}
function stopMsg(s){return s==='self'?'방은 1칸보다 작게 줄일 수 없습니다.':s?josa(s,'이','가')+' 가장 작은 크기라 더 넓힐 수 없습니다. 먼저 그 방을 옮기거나 지워 주세요.':'';}
function sized(R,id,k,gx,gy){
  var a=copy(R),r=byId(a,id),s1=edge(a,id,k[1]==='w'?'l':'r',k[1]==='w'?r.x-gx:gx-r.x-r.w),s2=edge(a,id,k[0]==='n'?'t':'b',k[0]==='n'?r.y-gy:gy-r.y-r.h);
  return {a:settle(R,a),stop:s1&&s1!=='self'?s1:s2||s1};
}
/* ED: 여는 동안만 있음. base=취소 확인 기준, mk=층마다 기본 배치 바꿀 때 확인 기준
   rooms=지금 보는 층(f)의 방, all={층 번호:방} 집 전체. 방에는 층 번호를 적지 않다가 마칠 때 붙임 */
var ED=null,EL={},D=null,$={},HS=null,TG=null,SH=null,WL=null;   /* ED.shape = 모양 바꾸는 중: 'cell' 칸 · 'cut' 모서리 · 'wall' 벽 도구(ED.kind = W 벽 · D 문 · N 창문 · X 벽 지우기, ED.big = 긴 문, ED.door = 방금 놓은 문). ED.take = 다른 방에서 가져올 칸(단추를 눌러야 반영) */
function sig(r){return JSON.stringify(copy(r));}
function formSig(){return $.nm.value.trim()+'|'+$.ar.value.replace(/\D/g,'');}
function lv(){ED.all[ED.f]=ED.rooms;return FL.filter(function(f){return own(ED.all,f);});}
function whole(){var o=[];lv().forEach(function(f){copy(ED.all[f]).forEach(function(r){if(f!==1)r.f=f;o.push(r);});});return o;}
function esig(){return JSON.stringify([lv(),whole()]);}
function shot(){var a={};lv().forEach(function(f){a[f]=copy(ED.all[f]);});return {a:a,f:ED.f};}
function keep1(){ED.undo.push(shot());if(ED.undo.length>100)ED.undo.shift();}
function sw(f){lv();ED.f=f;ED.rooms=ED.all[f];ED.sel=null;ED.panel=ED.shape='';}   /* 다른 층 보기 */
function dirty(){return !!ED.base&&(esig()!==ED.base||formSig()!==ED.form);}
function comma(n){return Number(n).toLocaleString('en-US');}
function edit(o){
  if(TR)TR(false);if(!D)wire();var R=o.rooms?copy(o.rooms):null;Object.keys(EL).forEach(function(k){if(EL[k].parentNode)$.bd.removeChild(EL[k]);delete EL[k];});
  var all={1:[]},L=R?levels(R):[1];if(R)all={};L.forEach(function(f){all[f]=copy(R?onF(R,f):[]).map(function(r){delete r.f;return r;});});
  ED={o:o,old:!!R,f:L.indexOf(1)<0?L[0]:1,all:all,rooms:[],sel:null,undo:[],panel:'',shape:'',take:null,cur:null,kind:'W',big:false,door:'',txt:'',txt0:'',err:'',base:'',mk:{},from:document.activeElement,n:Date.now()%1e6,ov:document.documentElement.style.overflow};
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
  else{ED.panel=ED.shape='';paint();say();}
  $.b.scrollTop=0;$.t.focus({preventScroll:true});
}
function mini(R,flip){var L=levels(R);return svg(build(L.length<2?R:onF(R,L.indexOf(1)<0?L[0]:1)),{mini:1,flip:flip});}
function edClose(){if(TR)TR(false);var e=ED;ED=null;hide(D);document.documentElement.style.overflow=e.ov;if(e.from&&e.from.focus&&e.from.isConnected)e.from.focus({preventScroll:true});}
function edBack(){   /* 취소 · Esc */
  if(!ED||ED.g)return;if(ED.shape){shaping('');return;}
  if(ED.panel){var w=ED.panel;panel('');focusTool(w);return;}
  if(ED.step==='pre'&&ED.base){step('edit');return;}
  if(!dirty()){edClose();return;}
  ask({t:'고친 내용을 버릴까요?',p:ED.old?'배치도가 고치기 전 모습으로 남습니다.':'지금 만들던 배치도가 사라집니다.',a:['계속 고치기'],b:['버리기',edClose],del:true});
}
function say(t,bad){$.m.classList.toggle('bad',!!bad);
  $.m.textContent=t||(ED.shape==='wall'?HOWTO[kd()]:ED.shape==='cell'?'빈 칸을 누르면 붙고, 방의 칸을 누르면 빠집니다. 끌면 여러 칸이 한 번에 바뀝니다.':ED.shape?corners(byId(ED.rooms,ED.sel)).length?'동그라미를 누르면 그 모서리가 비스듬히 깎입니다. 누를 때마다 더 크게 깎입니다.':'이 방은 작아서 깎을 모서리가 없습니다.':ED.panel==='join'?'합칠 방을 배치도에서 누르거나 아래에서 골라 주세요.':!ED.rooms.length?'방이 없습니다. 「방 추가」로 방을 하나 이상 놓으면 완료할 수 있습니다.':ED.sel?(byId(ED.rooms,ED.sel).s?'방을 끌면 옮겨집니다. 크기는 「모양 바꾸기」에서 칸을 더하거나 빼서 바꿉니다.':'방을 끌면 옮겨지고, 파란 모서리를 끌면 크기가 바뀝니다.'):'방을 끌어서 옮기세요. 다른 방 위에 놓으면 두 방의 자리가 바뀝니다.');}
function setBox(e,r){e.style.left=r.x/GC*100+'%';e.style.top=r.y/GR*100+'%';e.style.width=r.w/GC*100+'%';e.style.height=r.h/GR*100+'%';}
function big(r){var e=EL[r.id];if(!e)return;var c=calm(r),k=e.clientWidth/r.w,j=e.clientHeight/r.h,p=r.s||c!==r;if(slim(r)){squeeze(e.firstChild,c.w*k-2,c.h*j-2,c.h>1?'v':'h');return;}squeeze(e.firstChild,listed(r.n)&&(r.s||c===r)?0:p?c.w*k:e.clientWidth-6,p?c.h*j-6:e.clientHeight-6);}
/* 네모가 아닌 방의 바깥선 그림(방을 감싸는 네모 안) */
function outline(r){return '<svg viewBox="0 0 '+r.w+' '+r.h+'" preserveAspectRatio="none" aria-hidden="true"><path d="M'+ring(r).map(function(p){return (p[0]-r.x)+' '+(p[1]-r.y);}).join('L')+'Z"/></svg>';}
function dress(e,r){   /* 방 단추를 모양대로: 빈 쪽은 눌리지 않게 잘라 내고, 이름은 가장 넓은 자리에 */
  var k=r.s||'',c=calm(r),p=e.firstChild.style,z=k+(c===r||(r.s&&c===core(r))?'':'|'+[r.w,r.h,c.x-r.x,c.y-r.y,c.w,c.h]);if((e._s||'')===z)return;e._s=z;if(e.lastChild!==e.firstChild)e.removeChild(e.lastChild);
  e.style.clipPath=k?'polygon('+ring(r).map(function(p){return r2((p[0]-r.x)/r.w*100)+'% '+r2((p[1]-r.y)/r.h*100)+'%';}).join(',')+')':'';
  if(k){e.insertAdjacentHTML('beforeend',outline(r));}if(k||c!==r){p.left=r2((c.x-r.x+c.w/2)/r.w*100)+'%';p.top=r2((c.y-r.y+c.h/2)/r.h*100)+'%';p.width=r2(c.w/r.w*100)+'%';}else p.left=p.top=p.width='';}
function paint(){   /* 요소를 다시 만들지 않고 고쳐 그림: 끄는 중에도 초점 · 손가락이 끊기지 않음 */
  Object.keys(EL).forEach(function(id){if(!byId(ED.rooms,id)){if(EL[id].parentNode)$.bd.removeChild(EL[id]);delete EL[id];}});
  if(ED.shape==='wall'?!ED.rooms.length:ED.shape&&!byId(ED.rooms,ED.sel))ED.shape='';
  var PD=ED.rooms.some(function(r){return r.b&&/[dg]/.test(r.b);})?build(ED.rooms,null,1):null;   /* 문이 있을 때만: 이름이 문짝을 피함 */
  ED.rooms.forEach(function(r){
    var e=EL[r.id],c=calm(r);if(!e){e=EL[r.id]=document.createElement('button');e.type='button';e.innerHTML='<span></span>';e.setAttribute('data-r',r.id);$.bd.appendChild(e);}
    e.className='fp-er'+(wet(r.n)?' wet':'')+(r.s?' shp':c!==r?' wld':'')+(c.w<3||c.h<3?' sm':'')+(slim(r)?' sl':'');setBox(e,r);dress(e,r);e.style.transform='';e.firstChild.textContent=r.n;big(r);e.firstChild.style.translate=PD?r2((nameX(PD,r,c)-c.x-c.w/2)/r.w*e.clientWidth)+'px '+r2((nameY(PD,r,c)-c.y-c.h/2)/r.h*e.clientHeight)+'px':'';
    e.setAttribute('aria-pressed',r.id===ED.sel);e.setAttribute('aria-label',r.n+', 가로 '+r.w+'칸 세로 '+r.h+'칸'+(r.s?', 네모가 아닌 모양':'')+'. 화살표로 옮기기, Shift와 화살표로 크기, Delete로 삭제');});
  handles();tools();floors();board2();$.ok.disabled=!ED.rooms.length&&lv().length<2;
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
  t=ws({id:r.id,n:r.n,x:r.x,y:r.y,w:r.w,h:r.h},r);if(r.b)bear(t,inn(r).concat(outer(r)));if(T.some(function(q){return meet(q,t);})){t=r.s&&same4(t,T);if(!t){var c=core(r),m1=slim(r),Z=[[c.w,c.h]];if(m1){for(var l=Math.max(c.w,c.h);l>0;l--)Z.push([c.h>c.w?1:l,c.h>c.w?l:1],[c.h>c.w?l:1,c.h>c.w?1:l]);Z.only=true;}   /* 1칸 폭의 방은 옮기다가 커지지 않게: 같은 폭으로 짧게만 */
    t=room4(r.n,T,Z);if(t)bear(t,inn(r).map(function(e){return [e[0],e[1],e[2]+t.x-c.x,e[3]+t.y-c.y,e[4]];}));}}
  if(!t){ED.panel='';paint();say(FK[f]+'에 빈 칸이 없습니다. 그 층의 방을 줄이거나 지운 다음 옮겨 주세요.',true);return;}
  t.id=r.id;keep1();var n0=tally(ED.rooms).map(function(n,i){return n+tally(T)[i];}),rest=copy(ED.rooms).filter(function(q){return q.id!==r.id;}),G;ED.rooms=rest=settle(ED.rooms,rest);lv();ED.all[f]=T=fix(copy(T).concat(t));var MX=abs(T),mx=cmap(T);Object.keys(MX.X).forEach(function(k){var s=sides(mx,ep(k));if(s[0]&&s[1]&&s.indexOf(t)>=0)delete MX.X[k];});assign(T,MX);   /* 바깥벽을 지운 자리에 다른 방이 붙으면 벽이 다시 생김 */
  G=tally(rest);G=tally(ED.all[f]).map(function(n,i){return n0[i]-n-G[i];});sw(f);ED.sel=t.id;paint();say(josa(r.n,'을','를')+' '+FK[f]+(f===9?'으로':f===0?'로':'으로')+' 옮겼습니다.'+(r.s&&!t.s?' 자리가 좁아 네모로 바꿨습니다.':'')+(goneTxt(G)?' '+goneTxt(G):''));$.b.scrollTop=0;if(EL[t.id])EL[t.id].focus({preventScroll:true});}
/* 바깥벽(옆이 빈 자리)에 있는 그 방의 문 · 창문 · 지운 벽 */
function outer(r){var m=cmap(ED.rooms),a=abs(ED.rooms),o=[];['D','N','X','G'].forEach(function(t){Object.keys(a[t]).forEach(function(k){var e=ep(k),s=sides(m,e);if((s[0]===r&&!s[1])||(s[1]===r&&!s[0]))o.push([t].concat(e,a[t][k]));});});return o;}
/* 손잡이: 누르는 자리 44px. 방 안쪽을 덜 가리게 바깥쪽으로 치우치고, 판 가장자리에서는 안으로 당김
   폭이 1칸인 방: 방을 덮으면 끌어 옮길 수 없으므로 모서리 바깥으로 완전히 빼고, 판 가장자리에 닿은 모서리의 것은 숨김(판 구석의 1×1칸이면 하나만 남음) */
function handles(){
  var r=ED.sel&&byId(ED.rooms,ED.sel),B=$.bd.getBoundingClientRect(),cw=B.width/GC,ch=B.height/GR,pad=12,sm=!!r&&slim(r),i=sm?2:14,o=sm?5:0,lo=sm?Math.min.apply(null,HS.map(at4)):9;
  function at4(e){var k=e.getAttribute('data-h');return (k[1]==='w'?r.x===0:r.x+r.w===GC)+(k[0]==='n'?r.y===0:r.y+r.h===GR);}   /* 그 모서리가 닿은 판 가장자리 수 */
  HS.forEach(function(e){   /* 크기를 바꾸는 동안에는 보이던 것만 그대로: 잡고 있는 손잡이가 지워지면 끝 신호를 놓침. 정리는 손을 뗀 뒤 */
    if(ED.g&&ED.g.h?!e.parentNode:!r||r.s||ED.shape||!B.width||(sm&&at4(e)>lo)){if(e.parentNode)$.bd.removeChild(e);return;}
    var k=e.getAttribute('data-h'),x=(k[1]==='w'?r.x:r.x+r.w)*cw,y=(k[0]==='n'?r.y:r.y+r.h)*ch,l=lim(k[1]==='w'?x-44+i:x-i,-pad,B.width+pad-44),t=lim(k[0]==='n'?y-44+i:y-i,-pad,B.height+pad-44);
    e.style.left=l+'px';e.style.top=t+'px';e.style.setProperty('--cx',x-l+(k[1]==='w'?-o:o)+'px');e.style.setProperty('--cy',y-t+(k[0]==='n'?-o:o)+'px');if(!e.parentNode)$.bd.appendChild(e);});
}
function tools(){
  var r=ED.sel&&byId(ED.rooms,ED.sel),h;
  if(ED.panel==='floor'||ED.panel==='mv'){var L=lv(),ad=ED.panel==='floor';
    h='<div class="fp-names"><h3>'+(ad?'추가할 층 고르기':esc(josa(r.n,'을','를'))+' 옮길 층 고르기')+'<button type="button" class="fp-b2" data-e="shut">닫기</button></h3><div>'+FL.filter(function(f){return ad?L.indexOf(f)<0:L.indexOf(f)>=0&&f!==ED.f;}).map(function(f){return '<button type="button" data-l="'+f+'">'+FK[f]+'</button>';}).join('')+'</div></div>';
  }else if(ED.panel==='join'){var N=beside(r);
    h='<div class="fp-names"><h3>'+esc(josa(r.n,'과','와'))+' 합칠 방 고르기<button type="button" class="fp-b2" data-e="shut">닫기</button></h3><p>'+(N.length?'떨어진 방은 「모양 바꾸기」로 사이의 칸을 먼저 채우면 합칠 수 있습니다.':'맞닿은 방이 없습니다. 방을 옮겨 붙이거나 「모양 바꾸기」로 사이의 칸을 먼저 채워 주세요.')+'</p><div>'+N.map(function(o){return '<button type="button" data-j="'+esc(o.id)+'">'+esc(o.n+(N.some(function(q){return q!==o&&q.n===o.n;})?' ('+side(r,o)+')':''))+'</button>';}).join('')+'</div></div>';
  }else if(ED.shape==='wall'){
    h='<div class="fp-et fp-e4" role="group" aria-label="할 일">'+['W','D','N','X'].map(function(k){return '<button type="button" class="fp-b2 fp-grow" data-e="k'+k+'" aria-pressed="'+(ED.kind===k)+'">'+KN[k]+'</button>';}).join('')+'</div>'+
      (ED.kind==='D'?'<div class="fp-et" role="group" aria-label="문 종류"><button type="button" class="fp-b2 fp-grow" data-e="dD" aria-pressed="'+!ED.big+'">방문</button><button type="button" class="fp-b2 fp-grow" data-e="dG" aria-pressed="'+ED.big+'">긴 문(현관문)</button></div>':'')+
      '<div class="fp-et"><button type="button" class="fp-b2 fp-grow" data-e="undo"'+(ED.undo.length?'':' disabled')+'>되돌리기</button><button type="button" class="fp-b2 fp-grow" data-e="wipe"'+(count(ED.kind)?'':' disabled')+'>'+(ED.kind==='X'?'지운 벽 모두 되살리기':'넣은 '+KN[ED.kind]+' 모두 지우기')+'</button></div>'+
      '<div class="fp-et">'+(ED.kind==='D'&&turns()?'<button type="button" class="fp-b2 fp-grow" data-e="turn">문 방향 바꾸기</button>':'')+'<button type="button" class="fp-b2 fp-grow fp-main" data-e="wlend">끝내기</button></div>';
  }else if(ED.shape&&r){
    h='<div class="fp-et"><b>'+esc(r.n)+' 모양</b><button type="button" class="fp-b2" data-e="cell" aria-pressed="'+(ED.shape==='cell')+'">칸 더하고 빼기</button><button type="button" class="fp-b2" data-e="cut" aria-pressed="'+(ED.shape==='cut')+'">모서리 깎기</button></div>'+
      (ED.take?'<div class="fp-et"><button type="button" class="fp-b2 fp-grow fp-main" data-e="take">'+esc(ED.take.who)+'에서 '+ED.take.n+'칸 가져오기</button></div>':'')+
      '<div class="fp-et"><button type="button" class="fp-b2 fp-grow" data-e="undo"'+(ED.undo.length?'':' disabled')+'>되돌리기</button><button type="button" class="fp-b2 fp-grow" data-e="sq"'+(r.s?'':' disabled')+'>네모로 되돌리기</button></div>'+
      '<div class="fp-et"><button type="button" class="fp-b2 fp-grow'+(ED.take?'':' fp-main')+'" data-e="shend">모양 끝내기</button></div>';
  }else if(ED.panel){var cur=ED.panel==='name'&&r?r.n:'';
    h='<div class="fp-names"><h3>'+(cur?esc(cur)+' 이름 바꾸기':'추가할 방 고르기')+'<button type="button" class="fp-b2" data-e="shut">닫기</button></h3><p>흐린 이름은 이미 놓은 방입니다.</p><div>'+NAMES.map(function(n){return '<button type="button" data-n="'+n+'"'+(!MANY[n]&&ED.rooms.some(function(q){return q.n===n;})?' disabled':'')+'>'+n+'</button>';}).join('')+'</div></div>'+
      '<div class="fp-ty"><label for="fpTy">직접 적기</label><div><input id="fpTy" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="예: 아이방" aria-describedby="fpTyE"><button type="button" class="fp-b2" data-e="type">'+(ED.panel==='name'?'바꾸기':'추가')+'</button></div><p id="fpTyE" role="alert"></p></div>';
  }else h='<div class="fp-et'+(r&&lv().length>1?' fp-e3':'')+'">'+(r?'<b>'+esc(r.n)+'</b><button type="button" class="fp-b2" data-e="name">이름 바꾸기</button>'+(lv().length>1?'<button type="button" class="fp-b2" data-e="mv">층 옮기기</button>':'')+'<button type="button" class="fp-b2 fp-del" data-e="del">삭제</button>':'<p>방을 누르면 이름과 모양을 바꾸거나 지울 수 있습니다.</p>'+(ED.f!==1&&lv().length>1?'<button type="button" class="fp-b2 fp-del" data-e="fdel">'+FK[ED.f]+' 지우기</button>':''))+'</div>'+
    (r?'<div class="fp-et"><button type="button" class="fp-b2 fp-grow" data-e="shape">모양 바꾸기</button><button type="button" class="fp-b2 fp-grow" data-e="join">옆 방과 합치기</button></div>':'')+
    '<div class="fp-et"><button type="button" class="fp-b2 fp-grow" data-e="add">+ 방 추가</button><button type="button" class="fp-b2 fp-grow" data-e="wall"'+(ED.rooms.length?'':' disabled')+'>벽·문·창문</button><button type="button" class="fp-b2 fp-grow" data-e="undo"'+(ED.undo.length?'':' disabled')+'>되돌리기</button></div>';
  if($.h!==h||!$.tl.firstChild)$.tl.innerHTML=$.h=h;
  var i=$.tl.querySelector('#fpTy');if(!i){$.b.classList.remove('kb');return;}if(i.value!==ED.txt)i.value=ED.txt;$.tl.querySelector('#fpTyE').textContent=ED.err;
}
/* 직접 적은 방 이름 → {n} 또는 {e 안내}. 12글자: 2×2칸 방에 360px 휴대폰에서도 세 줄로 다 보이는 길이(1칸 방에서는 줄이거나 자름 — squeeze). 쌍점은 설치 위치 이름에 쓸 수 없어 뺌(m49 와 같음) */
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
  else{var t=room4(n,null,null,true);if(!t){paint();say(FULL,true);return;}a.push(t);ED.sel=t.id;commit(a,josa(n,'을','를')+' 추가했습니다. '+(slim(t)?'빈 자리가 좁아 작게 놓았습니다. ':'')+'끌어서 제자리에 놓아 주세요.');EL[t.id].focus({preventScroll:true});}
  $.b.scrollTop=0;
}
var FULL='빈 칸이 없습니다. 방 크기를 줄이거나 필요 없는 방을 지운 다음 추가해 주세요.';
function panel(k){var r=k==='name'&&byId(ED.rooms,ED.sel);ED.panel=k;ED.txt=ED.txt0=r?r.n:'';ED.err='';tools();say();if(k){$.tl.scrollIntoView({block:'nearest'});var b=$.tl.querySelector('[data-n]:not([disabled]),[data-l],[data-j]');if(b)b.focus({preventScroll:true});}}
function focusTool(k){var b=k==='floor'?$.fl.querySelector('[data-f=add]'):$.tl.querySelector('[data-e="'+k+'"]:not([disabled])')||$.tl.querySelector('[data-e=add]');if(b)b.focus({preventScroll:true});}
function pick(id){if(ED.sel===id)return;ED.sel=id;if(ED.panel!=='add')ED.panel='';ED.shape='';ED.take=null;paint();say();}
function commit(R,msg,raw){   /* 바뀐 것이 있을 때만 되돌리기 목록에 쌓음. raw 1 = 벽 도구(제자리 찾기를 하지 않음) · 2 = 빠진 벽을 알리지 않음 */
  if(raw!==1){R=settle(ED.rooms,R);var x=raw?'':goneTxt(GONE);if(x)msg=(msg?msg+' ':'')+x;}
  if(sig(R)!==sig(ED.rooms)){keep1();ED.rooms=R;}ED.take=null;
  if(!byId(ED.rooms,ED.sel))ED.sel=null;paint();say(msg);
}
function same4(t,T){for(var y=0;y<=GR-t.h;y++)for(var x=0;x<=GC-t.w;x++){t.x=x;t.y=y;if(!T.some(function(r){return meet(r,t);}))return t;}return null;}   /* 모양 그대로 들어갈 빈 곳 */
function room4(n,T,Z,tiny){   /* 새 방 자리: 3×3부터 2×2까지 빈 곳 찾기. T=그 층의 방, Z=먼저 볼 크기, tiny=2×2 자리도 없을 때만 1칸 폭으로 */
  var S=(Z||[]).concat(Z&&Z.only?[]:[[3,3],[3,2],[2,3],[2,2]],tiny?[[3,1],[1,3],[2,1],[1,2],[1,1]]:[]);T=T||ED.rooms;
  for(var i=0;i<S.length;i++)for(var y=0;y<=GR-S[i][1];y++)for(var x=0;x<=GC-S[i][0];x++){var t={id:'n'+(ED.n++),n:n,x:x,y:y,w:S[i][0],h:S[i][1]};if(!T.some(function(r){return meet(r,t);}))return t;}
  return null;
}
function del(){var r=byId(ED.rooms,ED.sel);if(!r)return;commit(ED.rooms.filter(function(q){return q.id!==r.id;}),ED.rooms.length>1?josa(r.n,'을','를')+' 지웠습니다. 「되돌리기」로 되살릴 수 있습니다.':'',2);focusTool('undo');}
function wire(){
  D=document.createElement('dialog');D.className='fp-ed fp-root';D.id='fpEd';D.setAttribute('aria-labelledby','fpEdT');
  D.innerHTML='<div class="fp-eh"><button type="button" data-x="no">취소</button><h2 id="fpEdT" tabindex="-1"></h2><button type="button" data-x="ok">완료</button></div><div class="fp-eb"><div class="fp-pre"></div><div class="fp-wk"><div class="fp-ft" role="group" aria-label="층"></div><div class="fp-bd" role="group" aria-label="배치도 판. 가로 12칸, 세로 10칸"></div><p class="fp-em" role="status"></p><div class="fp-tl"></div>'+
    '<div class="fp-fl"><label>배치도 이름<input data-x="nm" maxlength="20" autocomplete="off"></label><label>면적 (sq ft, 선택)<input data-x="ar" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="예: 1,100"></label></div><button type="button" class="fp-b2 fp-again" data-x="re">기본 배치 다시 고르기</button></div></div>';
  document.body.appendChild(D);
  ['no','ok','nm','ar','re'].forEach(function(k){$[k]=D.querySelector('[data-x='+k+']');});$.t=D.querySelector('h2');$.b=D.querySelector('.fp-eb');$.pre=D.querySelector('.fp-pre');$.wk=D.querySelector('.fp-wk');$.bd=D.querySelector('.fp-bd');$.fl=D.querySelector('.fp-ft');$.m=D.querySelector('.fp-em');$.tl=D.querySelector('.fp-tl');
  HS=['nw','ne','sw','se'].map(function(k){var e=document.createElement('div');e.className='fp-hd4';e.setAttribute('data-h',k);e.setAttribute('aria-hidden','true');return e;});TG=document.createElement('div');TG.className='fp-tg';SH=document.createElement('div');SH.className='fp-sh';SH.tabIndex=0;SH.setAttribute('role','application');WL=document.createElement('div');WL.className='fp-wv';shWire();
  var bd=$.bd;
  /* 손가락 · 마우스 */
  bd.addEventListener('pointerdown',function(e){
    if(!ED||ED.g||e.button)return;var h=e.target.closest('.fp-hd4'),b=e.target.closest('.fp-er');if(!h&&!b){if(ED.panel!=='add')pick(null);return;}
    var B=bd.getBoundingClientRect(),id=h?ED.sel:b.getAttribute('data-r');
    ED.g={p:e.pointerId,h:h&&h.getAttribute('data-h'),id:id,x:e.clientX,y:e.clientY,cw:B.width/GC,ch:B.height/GR,B:B,on:false,d:null};track(e,h||b,bd,move,drop);});
  function move(e){
    var g=ED&&ED.g;if(!g)return;var dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(ED.panel==='join')return;if(!g.on){if(Math.abs(dx)+Math.abs(dy)<5)return;g.on=true;if(ED.sel!==g.id)pick(g.id);if(!g.h){board3(g.id);EL[g.id].classList.add('drag');HS.forEach(function(q){if(q.parentNode)bd.removeChild(q);});}}
    var r=byId(ED.rooms,g.id);
    if(g.h){
      var gx=Math.round((g.h[1]==='w'?r.x:r.x+r.w)+dx/g.cw),gy=Math.round((g.h[0]==='n'?r.y:r.y+r.h)+dy/g.ch),key=gx+','+gy;if(key===g.key)return;g.key=key;
      g.d=sized(ED.rooms,g.id,g.h,gx,gy);var keep=ED.rooms;ED.rooms=g.d.a;paint();ED.rooms=keep;say(told(g.d.stop,ED.rooms,g.d.a,g.id),g.d.stop);return;}
    dx=lim(dx,-r.x*g.cw,g.B.width-(r.x+r.w)*g.cw);dy=lim(dy,-r.y*g.ch,g.B.height-(r.y+r.h)*g.ch);
    var fx=r.x+dx/g.cw,fy=r.y+dy/g.ch,co=core(r),d=g.d=plan(ED.rooms,g.id,Math.round(fx),Math.round(fy),fx+co.x-r.x+co.w/2,fy+co.y-r.y+co.h/2),el=EL[g.id];
    el.style.transform='translate('+dx+'px,'+dy+'px)';el.classList.toggle('no',d.k==='no');TG.classList.toggle('no',d.k==='no');setBox(TG,d.t);TG.classList.toggle('shp',!!d.t.s);if((TG._s||'')!==(d.t.s||'')){TG._s=d.t.s||'';TG.innerHTML=d.t.s?outline(d.t):'';}if(!TG.parentNode)bd.appendChild(TG);
    var m=d.k==='swap'?josa(d.o.n,'과','와')+' 자리를 바꿉니다.':d.k==='no'?josa(d.o.n,'과','와')+' 겹쳐서 여기에는 놓을 수 없습니다.':'';if(m!==g.m){g.m=m;say(m,d.k==='no');}}
  function drop(ok,e){
    var g=ED&&ED.g;if(!g)return;ED.g=null;if(TG.parentNode)bd.removeChild(TG);
    if(!g.on){   /* 누르기만 함: 손잡이 위였다면 그 밑의 방을 고름 */
      if(!ok||!e)return;var x=(e.clientX-g.B.left)/g.cw,y=(e.clientY-g.B.top)/g.ch,q=ED.rooms.filter(function(r){return inside(r,x,y);})[0];if(q&&ED.panel==='join'){join(q.id);return;}if(q){pick(q.id);EL[q.id].focus({preventScroll:true});}return;}
    if(!ok||!g.d){paint();say();return;}
    if(g.h)commit(g.d.a,told(g.d.stop,ED.rooms,g.d.a,g.id));
    else if(g.d.k==='no'){paint();say(josa(g.d.o.n,'과','와')+' 겹쳐서 원래 자리로 돌렸습니다. 자리를 바꾸려면 그 방 한가운데에 놓아 주세요.',true);}
    else commit(moved2(ED.rooms,g.id,g.d),g.d.k==='swap'?josa(byId(ED.rooms,g.id).n,'과','와')+' '+g.d.o.n+' 자리를 바꿨습니다.':'');}
  bd.addEventListener('click',function(e){var b=e.target.closest('.fp-er');if(!b||e.detail||ED.g)return;if(ED.panel==='join')join(b.getAttribute('data-r'));else pick(b.getAttribute('data-r'));});   /* 키보드 Enter · Space */
  bd.addEventListener('keydown',function(e){
    var b=e.target.closest('.fp-er');if(!b||ED.g)return;var id=b.getAttribute('data-r'),r=byId(ED.rooms,id),K={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();pick(id);del();return;}
    if(!K)return;e.preventDefault();pick(id);
    if(e.shiftKey&&r.s){say();return;}
    if(e.shiftKey){var a=copy(ED.rooms),s=edge(a,id,K[0]?'r':'b',K[0]||K[1]);commit(a,told(s,ED.rooms,a,id));return;}
    var d=plan(ED.rooms,id,r.x+K[0],r.y+K[1],-1,-1);
    if(d.k==='no'){   /* 옆이 막혀 있으면 가장 많이 맞닿은 방과 자리를 바꿈 */
      var o=ED.rooms.filter(function(q){return q.id!==id&&meet(q,d.t);}).sort(function(p,q){return common(q,d.t)-common(p,d.t);})[0];d={k:'swap',o:o,t:o};}
    commit(moved2(ED.rooms,id,d),d.k==='swap'?josa(r.n,'과','와')+' '+d.o.n+' 자리를 바꿨습니다.':'');});
  /* 단추 */
  $.fl.addEventListener('click',function(e){var b=e.target.closest('[data-f]'),f=b&&b.getAttribute('data-f');if(!b||ED.g)return;
    if(f==='add'){ED.sel=null;ED.panel='floor';paint();panel('floor');return;}
    if(+f!==ED.f){var wl=ED.shape==='wall';sw(+f);if(wl)ED.shape='wall';ED.cur=null;ED.door='';paint();say();b=$.fl.querySelector('[data-f="'+f+'"]');if(b)b.focus({preventScroll:true});}});
  $.tl.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;var k=b.getAttribute('data-e'),n=b.getAttribute('data-n'),l=b.getAttribute('data-l'),j=b.getAttribute('data-j');
    if(k==='shut'){var w=ED.panel;panel('');focusTool(w);}
    else if(k==='name')panel('name');
    else if(k==='del')del();
    else if(l){if(ED.panel==='floor')addFloor(+l);else toFloor(+l);}
    else if(j)join(j);
    else if(k==='shape')shaping('cell');
    else if(k==='cell'||k==='cut')shaping(k);
    else if(k==='shend'||k==='wlend')shaping('');
    else if(k==='wall')shaping('wall');
    else if(/^(k[WDNX]|d[DG])$/.test(k)){if(k[0]==='d')ED.big=k==='dG';else ED.kind=k[1];ED.door='';ED.cur=null;paint();say();focusTool(k);}
    else if(k==='wipe'){wipe();focusTool('undo');}
    else if(k==='turn'){turn();focusTool('turn');}
    else if(k==='sq'){square();focusTool('undo');}
    else if(k==='take'){if(ED.take){var T=ED.take;commit(swapIn(T.L),T.who+'에서 '+T.n+'칸을 가져왔습니다.');focusTool('undo');}}
    else if(k==='join')panel('join');
    else if(k==='mv')panel('mv');
    else if(k==='fdel')delFloor();
    else if(k==='undo'){if(ED.undo.length){var u=ED.undo.pop();ED.all=u.a;ED.f=u.f;ED.rooms=u.a[u.f];ED.take=null;if(!byId(ED.rooms,ED.sel))ED.sel=null;paint();say('한 단계 되돌렸습니다.');focusTool('undo');}}
    else if(k==='add'){if(room4('',null,null,true)){ED.sel=null;ED.panel='add';paint();panel('add');}else say(FULL,true);}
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
  $.no.addEventListener('click',function(){if(ED.g)return;if(ED.panel||ED.shape){ED.panel=ED.shape='';paint();}edBack();});
  $.ar.addEventListener('input',function(){var v=this.value.replace(/\D/g,'').slice(0,5);this.value=v?comma(v):'';});
  $.ok.addEventListener('click',function(){
    if(ED.panel&&ED.txt.trim()&&ED.txt!==ED.txt0){var add=ED.panel==='add';if(!type()||add)return;}   /* 적어만 두고 완료를 누름: 이름은 반영하고 끝냄. 새 방은 놓인 자리를 보여 주고 한 번 더 */
    var L=lv(),em=L.filter(function(x){return !ED.all[x].length;})[0];if(L.length<2&&!ED.rooms.length)return;
    if(em!=null){if(ED.step!=='edit'||em!==ED.f){sw(em);paint();}say(FK[em]+'에 방이 없습니다. '+(em===1?'「방 추가」로 방을 놓아 주세요.':'「방 추가」로 방을 놓거나, 필요 없는 층이면 「'+FK[em]+' 지우기」를 눌러 주세요.'),true);$.m.scrollIntoView({block:'nearest'});return;}
    var f=ED.o.done,v={rooms:whole(),name:$.nm.value.trim()||'직접 만든 배치도',area:+$.ar.value.replace(/\D/g,'')||0,same:!!ED.old&&!dirty()};edClose();f(v);});
  /* Esc · 휴대폰 뒤로: 바로 닫지 않고 한 단계씩. 화면 쪽 단축키가 함께 움직이지 않게 여기서 멈춤 */
  D.addEventListener('keydown',function(e){e.stopPropagation();});
  D.addEventListener('cancel',function(e){if(e.target!==this)return;e.preventDefault();edBack();});
  D.addEventListener('close',function(e){if(e.target===this&&ED){if(TR)TR(true);show(this);edBack();}});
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
/* 에어컨 종류 고르기 */
'.fp-kd{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.fp-root .fp-kb{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;min-height:72px;margin:0;padding:6px 2px;border:0;border-radius:12px;background:rgba(14,35,80,.07);color:var(--n);font-family:inherit;font-size:14px;line-height:18px;font-weight:600;letter-spacing:-.03em;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .14s,background .14s}'+
'.fp-kb img{display:block;width:66px;height:42px;object-fit:contain}.fp-root .fp-kb:active{transform:scale(.97)}.fp-root .fp-kb[aria-pressed=true]{background:var(--n);color:#fff}'+
/* 도면 */
'.fp-stage{position:relative;margin:0 auto;font-size:16px;letter-spacing:-.01em;user-select:none;-webkit-user-select:none}'+
'.fp-stage>.fp-svg{position:absolute;inset:0;width:100%;height:100%;display:block}.fp-stage.fp-aim{cursor:crosshair}'+
'.fp-rn{position:absolute;transform:translate(-50%,-50%);font-size:12px;line-height:14px;text-align:center;color:var(--ink2);pointer-events:none}.fp-rn.fp-tiny{font-size:11px;letter-spacing:-.03em}'+
'.fp-fls{display:grid;gap:20px}dialog.fp-root .fp-fh,.fp-root .fp-fh,.fp-fh{margin:0 0 6px;padding:0 4px;font-size:15px;line-height:22px;font-weight:700;letter-spacing:-.02em;color:var(--n)}'+
'.fp-w0,.fp-w1,.fp-w2,.fp-dl,.fp-da{fill:none;stroke:var(--n)}.fp-w0{stroke-width:1.2;opacity:.6}.fp-w1{stroke-width:7}.fp-w2{stroke-width:3.5}.fp-wi{fill:none;stroke:#fff;stroke-width:3.4}.fp-dl{stroke-width:2.4}.fp-da{stroke-width:1.2;opacity:.6}'+
'.fp-r{fill:#fff}.fp-r.wet{fill:var(--soft)}.fp-r.wn{fill:var(--wn-bg)}.fp-r.bad{fill:var(--red-bg)}.fp-r.hl{fill:var(--bl);fill-opacity:.1}.fp-mini .fp-w0{stroke-width:2}.fp-mini .fp-w1{stroke-width:9}.fp-mini .fp-w2{stroke-width:5}'+
/* 핀 */
'.fp-stage .fp-pin{position:absolute;width:48px;height:48px;min-width:0;min-height:0;margin:-24px 0 0 -24px;padding:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:inherit;display:grid;place-items:center;z-index:2;cursor:pointer;-webkit-tap-highlight-color:transparent}'+
'.fp-pin:focus-visible{outline-offset:-2px!important;border-radius:50%}'+
'.fp-dot{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:50%;box-shadow:var(--e1);transition:transform .16s var(--ease),box-shadow .16s}.fp-dot svg{display:block}'+
'.fp-lb{position:absolute;left:50%;top:43px;transform:translate(calc(-50% + var(--dx,0px)),var(--dy,0px));padding:0 6px;border-radius:6px;background:rgba(255,255,255,.92);font-size:13px;line-height:18px;font-weight:600;letter-spacing:-.02em;color:var(--ink);white-space:nowrap;pointer-events:none}'+
'.fp-pin.up .fp-lb{top:auto;bottom:43px}.fp-cust.en .fp-lb{padding:0 4px;font-size:12px}.fp-lb.two{width:min-content;white-space:normal;overflow-wrap:normal;line-height:15px;text-align:center}.fp-lb.cut{width:max-content;white-space:normal;overflow-wrap:anywhere;line-height:15px;text-align:center}'+
'.fp-stage.fp-move .fp-pin{touch-action:none;cursor:grab}.fp-n{background:var(--n);color:#fff;font-size:14px;font-weight:700;line-height:1;letter-spacing:-.03em}'+
'.fp-stage .fp-pin.drag{z-index:9;cursor:grabbing}.fp-pin.drag .fp-dot{transform:scale(1.18);box-shadow:0 2px 6px rgba(11,24,51,.16),0 14px 26px -6px rgba(11,24,51,.24)}.fp-pin.drag .fp-lb{--dy:0px!important;top:auto;bottom:48px;background:var(--n);color:#fff}'+
'.fp-ok{background:#fff;color:var(--ok);box-shadow:inset 0 0 0 2px var(--ok),var(--e1)}.fp-done{background:var(--ok);color:#fff}.fp-care,.fp-na{background:var(--wn);color:var(--ink)}.fp-bad{background:var(--red);color:#fff}.fp-off{background:var(--line);color:var(--ink2);box-shadow:inset 0 0 0 2px var(--ink3),var(--e1)}.fp-stage .fp-pin.off{pointer-events:none;cursor:default}.fp-pin.off .fp-lb{color:var(--ink2)}'+
'.fp-stage .fp-pin.bad{z-index:3}.fp-pin.bad .fp-dot{width:40px;height:40px}.fp-pin.bad .fp-lb{top:47px}.fp-pin.bad.up .fp-lb{top:auto;bottom:47px}'+
'.fp-pin.sl .fp-dot{width:26px;height:26px}.fp-pin.bad.sl .fp-dot{width:28px;height:28px}.fp-pin.sl .fp-lb{top:39px}.fp-pin.sl.up .fp-lb{top:auto;bottom:39px}'+
'.fp-fls .fp-aim .fp-pin{pointer-events:none}.fp-fls .fp-aim .fp-dot{pointer-events:auto}'+   /* 옮길 자리를 고르는 동안: 작은 방에서도 핀 둘레의 빈 곳을 누를 수 있게 */
'.fp-move .fp-pin[aria-pressed=true]{z-index:4}.fp-move .fp-pin[aria-pressed=true] .fp-dot{outline:3px solid var(--bl);outline-offset:2px}'+
'.fp-cust .fp-pin[aria-pressed=true]{z-index:4}.fp-cust .fp-pin[aria-pressed=true] .fp-dot{outline:3px solid var(--n);outline-offset:2px}.fp-cust .fp-pin[aria-pressed=true] .fp-lb{background:var(--n);color:#fff}'+
'.fp-cust .fp-pin[aria-pressed=true]:not(.up) .fp-lb{margin-top:4px}.fp-cust .fp-pin[aria-pressed=true].up .fp-lb{margin-bottom:4px}.fp-cust button.fp-pin:active .fp-dot{transform:scale(.94)}'+
/* 실외기 */
'.fp-stage .fp-ou{z-index:1}.fp-stage .fp-od,.fp-od{color:var(--ink2)}.fp-stage .fp-od{width:24px;height:21px;border-radius:5px;background:none;box-shadow:none}.fp-stage .fp-ou .fp-lb{top:36px;color:var(--ink2)}.fp-stage .fp-ou.up .fp-lb{top:auto;bottom:36px}'+
'.fp-stage [data-n] .fp-od{height:26px}.fp-stage [data-n="3"] .fp-od{height:29px}.fp-stage .fp-ou[data-n] .fp-lb{top:39px}.fp-stage .fp-ou[data-n="3"] .fp-lb{top:41px}.fp-stage .fp-ou[data-n].up .fp-lb{top:auto;bottom:39px}.fp-stage .fp-ou[data-n="3"].up .fp-lb{bottom:41px}'+
'.fp-lx .fp-lb{display:none}.fp-lr{display:block;font-weight:500}.fp-stage .fp-ou.fp-rc[data-ou=""]:not([data-sd]) .fp-lb.two{max-width:104px}.fp-stage .fp-ou[data-rg]:not(.fp-rc) .fp-lb.two,.fp-stage .fp-ou[data-sd] .fp-lb.two{width:min-content;box-sizing:border-box}.fp-ou[data-rg]:not(.drag) .fp-lb{margin:0!important;padding:0 2px}.fp-move .fp-ou[data-rg][aria-pressed=true] .fp-dot{outline-width:2px;outline-offset:0}'+
'.fp-root .fp-oh{margin:16px 0 6px}.fp-root .fp-oh small{font-size:12px;font-weight:400}.fp-root .fp-oh+.fp-ow{margin-top:0}.fp-root .fp-oa.fp-o4{display:grid;grid-template-columns:1fr 1fr}.fp-root .fp-oa.fp-o4 .fp-b2{gap:6px;padding:0 10px;width:100%}.fp-o4 .fp-o0{grid-column:1/-1;margin:2px 0 0;font-size:14px}'+
'.fp-stage .fp-ou.drag .fp-lb{color:#fff}.fp-ou:not(.drag):is([data-ou=h],[data-ou=l],[data-ou=r]) .fp-lb{padding:0;background:none}.fp-ou .fp-lb{font-size:12px}.fp-ou[aria-pressed=true]:not(.up) .fp-lb{margin-top:6px}.fp-ou .fp-lb.two{line-height:14px}.fp-ou[data-ou=""] .fp-lb.two{width:max-content;max-width:84px}'+
'.fp-cust .fp-ou{pointer-events:none;cursor:default}.fp-ao .fp-pin:not(.fp-ou){pointer-events:none}.fp-aim:not(.fp-ao) .fp-ou{pointer-events:none}.fp-aim:not(.fp-ao) .fp-od{pointer-events:auto}'+
'.fp-oz path{fill:none;stroke:var(--bl);stroke-width:86;stroke-linejoin:round}.fp-oz{opacity:.12}'+
'.fp-lg .fp-od{display:grid;flex:none}.fp-lg .fp-od svg{display:block}.fp-lg .fp-ol{flex:1 0 100%;align-items:flex-start}.fp-lg .fp-ol .fp-od{margin-top:1px}.fp-ol1,.fp-ol2{display:block}'+
'.fp-root .fp-os{display:flex;flex-direction:column;gap:4px}.fp-root .fp-os+.fp-ow{margin:8px 0 12px}.fp-root .fp-oa+.fp-ow,.fp-root h5+p+.fp-ow{margin-top:12px}.fp-root .fp-os .fp-b2{white-space:normal;justify-content:flex-start;gap:10px;width:100%;padding:8px 12px 8px 8px;text-align:left}.fp-os i{display:grid;place-items:center;flex:none;min-width:52px;height:28px;padding:0 8px;border-radius:14px;background:var(--n);color:#fff;font-style:normal;font-size:12px;font-weight:700}.fp-os [aria-pressed=true] i{background:#fff;color:var(--n)}.fp-os small{margin-left:4px;font-size:13px;font-weight:400}.fp-root .fp-oa.fp-ow .fp-b2{padding:0 14px}.fp-root h5{margin:0 0 6px;font-size:14px;line-height:20px;font-weight:600;color:var(--ink2)}'+
'.fp-kd.fp-k2{grid-template-columns:repeat(2,minmax(0,1fr))}.fp-k2 .fp-kb{min-height:64px;gap:4px;color:var(--n)}.fp-k2 .fp-kb svg{color:var(--n)}.fp-root .fp-k2+h5{margin:12px 0 6px;font-size:14px;line-height:20px;font-weight:600;color:var(--ink2)}.fp-oa{display:flex;flex-wrap:wrap;gap:8px}.fp-root .fp-oa .fp-b2{flex:0 0 auto;gap:8px;padding:0 14px 0 8px}.fp-oa i{display:grid;place-items:center;flex:none;min-width:28px;height:28px;padding:0 4px;border-radius:14px;background:var(--n);color:#fff;font-style:normal;font-size:12px;font-weight:700}.fp-oa [aria-pressed=true] i{background:#fff;color:var(--n)}.fp-oa small{font-size:12px;font-weight:400}'+
/* 고객 화면 */
'.fp-cust.fp-cust .fp-fh{padding:0 20px}.fp-lv{break-inside:avoid;page-break-inside:avoid}html.v5.pdfdoc .fp-cust.fp-mf{break-inside:auto;page-break-inside:auto}.fp-cust.fp-mf :is(.fp-lg,.fp-simp){break-before:avoid;break-inside:avoid;page-break-before:avoid}'+   /* PDF: 층 그림 하나씩은 자르지 않고, 층 사이에서만 쪽을 나눔 */
'.fp-cust{padding:16px 0 0}.fp-cust .fp-hint{padding:0 20px 12px;font-size:15px;line-height:22px;color:var(--ink2);text-wrap:pretty}'+
'.fp-lg{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0;padding:12px 20px 0;list-style:none;font-size:13px;line-height:20px;color:var(--ink2)}.fp-lg li{display:flex;align-items:center;gap:6px}.fp-lg .fp-dot,.fp-st .fp-dot{width:20px;height:20px;box-shadow:none}.fp-lg .fp-ok,.fp-st .fp-ok{box-shadow:inset 0 0 0 1.5px var(--ok)}.fp-lg .fp-off{box-shadow:inset 0 0 0 1.5px var(--ink3)}'+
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
'dialog.fp-root .fp-er.sl{padding:1px}.fp-er.sl[aria-pressed=true]:not(.shp)::after{content:"";position:absolute;inset:-8px}'+   /* 고른 1칸 방은 둘레 8px 까지 잡아 끌 수 있음(누르기만 하면 그 자리의 방을 고름) */
'dialog.fp-root .fp-er[aria-pressed=true]{z-index:3;box-shadow:inset 0 0 0 2px var(--bl),0 0 0 1px var(--bl)}.fp-er:focus-visible{z-index:4;outline-offset:1px!important}dialog.fp-root .fp-er.drag{z-index:8;cursor:grabbing;opacity:.92;box-shadow:inset 0 0 0 2px var(--bl),0 14px 26px -6px rgba(11,24,51,.24)}dialog.fp-root .fp-er.no{background:var(--red-bg);color:var(--red);box-shadow:inset 0 0 0 2px var(--red),0 14px 26px -6px rgba(11,24,51,.24)}'+
'dialog.fp-root .fp-er.shp{background:none!important;box-shadow:none!important}.fp-er.shp span{position:absolute;z-index:1;transform:translate(-50%,-50%);padding:0 3px}.fp-er.shp svg,.fp-tg svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.fp-er.shp path{fill:#fff;stroke:var(--n);stroke-width:3px;vector-effect:non-scaling-stroke}.fp-er.shp.wet path{fill:var(--line)}.fp-er.shp[aria-pressed=true] path{stroke:var(--bl);stroke-width:4.5px}.fp-er.shp.no path{fill:var(--red-bg);stroke:var(--red)}.fp-er.shp:focus-visible path{stroke:var(--gold);stroke-width:7px}'+
/* 모양 바꾸기: 다른 방은 흐리게, 더할 수 있는 칸에 + */
'.fp-bd.fp-on .fp-er:not([aria-pressed=true]){opacity:.5}.fp-sh{position:absolute;inset:0;z-index:8;touch-action:none;cursor:pointer;outline-offset:3px}.fp-sh svg{display:block;width:100%;height:100%;overflow:visible}.fp-sh :is(path,rect,circle){fill:none;stroke:var(--bl);vector-effect:non-scaling-stroke}.fp-sh .gr{stroke-width:1px;opacity:.4}.fp-sh .pl{fill:rgba(37,99,235,.1);stroke:none}.fp-sh .ps{stroke-width:2px;stroke-linecap:round}.fp-sh .ad{fill:rgba(37,99,235,.1);stroke-width:2px}.fp-sh .rm{fill:var(--soft);stroke:var(--red);stroke-width:2px;stroke-dasharray:4 3}.fp-sh .tk{fill:rgba(37,99,235,.1);stroke-width:2px;stroke-dasharray:4 3}.fp-sh .cu{stroke:var(--gold);stroke-width:3px}.fp-sh .co{fill:#fff;stroke-width:3px}.fp-sh .co.on{fill:var(--bl)}.fp-sh .co.cu{stroke:var(--gold)}'+
/* 벽 · 문 · 창문 */
'.fp-wv{position:absolute;inset:0;z-index:5;pointer-events:none}.fp-wv svg{display:block;width:100%;height:100%;overflow:visible}.fp-gp{fill:none;stroke:#fff;stroke-width:5}.fp-op{fill:none;stroke:var(--n);stroke-width:1.6;stroke-dasharray:1 5;stroke-linecap:round}dialog.fp-root .fp-wm .fp-er,dialog.fp-root .fp-wm .fp-er[aria-pressed=true]{box-shadow:none}.fp-wm .fp-er.shp path{stroke:none}.fp-wm .fp-sh{cursor:crosshair}'+
'.fp-sh .op{stroke-width:2px;stroke-dasharray:2 5;stroke-linecap:round}.fp-sh .mw{stroke-width:4px}.fp-sh .nw{stroke-width:7px;opacity:.75;stroke-linecap:round}.fp-sh .er{stroke:var(--red);stroke-width:5px;stroke-dasharray:4 3}.fp-sh .on{stroke-width:2px;fill:rgba(37,99,235,.1)}.fp-er.wld span{position:absolute;z-index:1;transform:translate(-50%,-50%);padding:0 3px}'+
'.fp-root .fp-b2.fp-main{background:var(--n);color:#fff}.fp-root .fp-b2.fp-main:active{background:var(--n2)}'+
'.fp-tg.shp{border:0;background:none}.fp-tg path{fill:rgba(37,99,235,.1);stroke:var(--bl);stroke-width:2px;stroke-dasharray:6 4;vector-effect:non-scaling-stroke}.fp-tg.no path{fill:none;stroke:var(--red)}'+
'.fp-tg{position:absolute;z-index:6;pointer-events:none;border:2px dashed var(--bl);background:rgba(37,99,235,.1)}.fp-tg.no{border-color:var(--red);background:none}'+
'.fp-hd4{position:absolute;z-index:7;width:44px;height:44px;touch-action:none}.fp-hd4::before{content:"";position:absolute;left:var(--cx);top:var(--cy);width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#fff;box-shadow:0 0 0 2.5px var(--bl),var(--e1)}.fp-hd4[data-h=nw],.fp-hd4[data-h=se]{cursor:nwse-resize}.fp-hd4[data-h=ne],.fp-hd4[data-h=sw]{cursor:nesw-resize}'+
'dialog.fp-root .fp-em{min-height:40px;margin:12px 0 4px;padding:0 8px;font-size:15px;line-height:20px;color:var(--ink2);text-wrap:pretty}dialog.fp-root .fp-em.bad{color:var(--red);font-weight:600}'+
'.fp-et{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:44px;padding:0 8px}.fp-et+.fp-et{margin-top:8px}.fp-et b{flex:1;min-width:64px;font-size:17px;letter-spacing:-.02em}.fp-et p{flex:1;min-width:150px;font-size:15px;line-height:22px;color:var(--ink2)}dialog.fp-root .fp-et .fp-b2{padding:0 14px}.fp-et .fp-grow{flex:1}dialog.fp-root .fp-e4 .fp-b2{flex:1 1 auto;padding:0 10px}.fp-et.fp-e3 b{flex:1 0 100%}.fp-e3 .fp-b2{flex:1 0 auto}'+
'.fp-names{padding:0 8px}.fp-names h3{display:flex;align-items:center;justify-content:space-between;font-size:16px;line-height:44px;font-weight:700}dialog.fp-root .fp-names p{margin:-6px 0 8px;font-size:14px;line-height:20px;color:var(--ink2)}.fp-names div{display:flex;flex-wrap:wrap;gap:8px}'+
'dialog.fp-root .fp-names div button{min-width:60px;min-height:44px;padding:0 14px;border-radius:12px;background:#fff;box-shadow:var(--fcard);font-size:15px;font-weight:600;transition:transform .14s}.fp-names div button:active{transform:scale(.96)}dialog.fp-root .fp-names div button:disabled{background:none;box-shadow:none;color:var(--ink2);opacity:.6;font-weight:400;cursor:default;transform:none}'+
'.fp-ty{margin-top:12px;padding:4px 8px 0;scroll-margin-top:4px}.fp-ty label{font-size:14px;line-height:20px;color:var(--ink2)}.fp-ty div{display:flex;gap:8px;margin-top:4px}dialog.fp-root .fp-ty input{flex:1;min-width:0;width:auto;height:48px;margin:0;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font-size:16px}dialog.fp-root .fp-ty input:focus{outline:2px solid var(--bl);outline-offset:-1px}dialog.fp-root .fp-ty input[aria-invalid]{border-color:var(--red)}.fp-ty .fp-b2{flex:none;min-width:76px;min-height:48px}dialog.fp-root .fp-ty p{margin-top:6px;font-size:14px;line-height:20px;font-weight:600;color:var(--red);text-wrap:pretty}.fp-ty p:empty{display:none}'+
'.fp-fl{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:12px;margin-top:16px;padding:0 8px}.fp-fl label{font-size:14px;line-height:20px;color:var(--ink2)}dialog.fp-root .fp-fl input{display:block;width:100%;height:48px;margin-top:4px;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font-size:16px}dialog.fp-root .fp-fl input:focus{outline:2px solid var(--bl);outline-offset:-1px}dialog.fp-root .fp-again{margin:16px 8px 0}'+
'.fp-ask{width:min(360px,calc(100vw - 40px));margin:auto;padding:24px 20px 20px;border:0;border-radius:16px;background:#fff;box-shadow:0 2px 6px rgba(11,24,51,.16),0 38px 68px -18px rgba(11,24,51,.48)}.fp-ask::backdrop{background:rgba(14,35,80,.5)}.fp-ask h2{font-size:18px;line-height:26px;font-weight:700;letter-spacing:-.02em}dialog.fp-ask p{margin-top:4px;color:var(--ink2);text-wrap:pretty}dialog.fp-ask .fp-btn{margin-top:20px}dialog.fp-ask .fp-b2{width:100%;min-height:48px;margin-top:8px}'+
'@media (min-width:980px){.fp-eb{padding:32px 40px}.fp-wk{max-width:1040px;display:grid;grid-template-columns:minmax(0,1fr) 336px;gap:0 40px;align-items:start}.fp-ft{grid-area:1/1;padding:0}.fp-bd{grid-area:2/1/span 9;width:min(100%,calc((100dvh - 120px)*1.2))}dialog.fp-root .fp-em{margin-top:0}}'+
'@media (prefers-reduced-motion:reduce){.fp-root *{transition:none!important}}';
var st=document.createElement('style');st.id='fp-css';st.textContent=CSS;(document.head||document.documentElement).appendChild(st);

window.HHCFloor={read:read,rooms:rooms,out:out,bare:bare,roomAt:roomAt,roomFor:roomFor,canon:canon,listed:listed,at:at,pin:pin,levels:levels,multi:multi,storey:storey,floorIn:floorIn,floorEn:floorEn,toks:toks,mirror:mirror,twin:twin,enName:enName,FK:FK,FE:FE,spot:spot,into:into,carry:carry,fits:fits,seat:seat,nameFor:nameFor,fromNames:fromNames,byName:byName,byLoc:byLoc,sameLoc:sameLoc,pinsOf:pinsOf,keep:keep,outsIn:outsIn,outsOf:outsOf,outsEq:outsEq,outsTo:outsTo,outsLib:outsLib,outsJoin:outsJoin,outsName:outsName,outsCopy:outsCopy,outName:outName,outTag:outTag,outPile:outPile,outGroups:outGroups,outPick:outPick,outMove:outMove,outDo:outDo,outShift:outShift,outSpot:outSpot,SHIFT:SHIFT,outLv:outLv,outTap:outTap,outKind:outKind,outBox:outBox,outRoom:outRoom,OUTMAX:OUTMAX,KIND:KIND,KIND0:KIND0,kind:kind,kindOf:kindOf,kinds:kinds,
  condoKey:condoKey,unitKey:unitKey,sameLine:sameLine,home:home,street:street,area:area,josa:josa,WARN:WARN,
  mini:mini,stage:stage,edit:edit,ask:ask,fit:fit,report:report,select:select,_t:{rows:outRows,rim:rim,padOf:padOf,busy:function(){return !!TR||!!(ED&&ED.g);},slim:slim,cand:cand,build:build,PRE:PRE,preRooms:preRooms,enName:enName,split1:split1,house:house,ring:ring,core:core,cells:cells,toRoom:toRoom,plus:plus,minus:minus,fault:fault,corners:corners,trim:trim,meet:meet,abs:abs,cmap:cmap,sides:sides,wallK:wallK,assign:assign,settle:settle,longK:longK,ways:ways,cover:cover,nxt:nxt,calm:calm,inn:inn,dec:dec,enc:enc,swing:swing,moved2:moved2,edge:edge,plan:plan}};
try{window.dispatchEvent(new Event('hhcfloor'));}catch(e){}
})();
