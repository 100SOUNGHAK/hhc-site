/* ═══════════════════════════════════════════════════════════════════════
   hhc-sendmsg.js — 고객 발송 문구 공통 원본 (한 곳에서 고치면 모두 바뀝니다)
   ───────────────────────────────────────────────────────────────────────
   쓰는 곳
     · customer-admin.html  총괄 고객관리 「📱 마이페이지 발송」 → 의뢰 접수 안내(rq) · 예약 확정 안내(bkc)
     · request-admin.html   의뢰관리 「✓ 접수완료」 발송 메시지          → HHCMsg.rq()
     · booking-admin.html   예약관리 「예약 확정」 발송 메시지           → HHCMsg.bkc()
     · request-admin.html   의뢰관리 「⚖️ 최저청구 안내 보내기」          → HHCMsg.mcAsk() (2026-12-27)
     · booking-admin.html   예약관리 「📥 의뢰접수로 되돌리기」 사과 안내  → HHCMsg.sry() (2026-12-28)
     · customer-admin.html · inspect-admin.html  설치 전 점검 「고객에게 답장」 → HHCMsg.psr() (2027-01-02, 창은 hhc-pschoice.js)
   ⚠️ 의뢰 접수 · 예약 확정 문구를 바꿀 때는 이 파일만 고치면 세 화면에 함께 반영됩니다.
      품목명 영문 사전(ITEM_EN) · 문장 영문 사전(RP_EN) · 품목 아이콘(RQ_ICON_KW)도 여기 한 곳입니다.
   ═══════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
var BASE='https://happyhomecare.com.my';

// ══ 품목명 KO→EN 사전 · 문장 영문 변환 ══
var ITEM_EN={"기타 (직접 입력)":"Other (Custom)","천정형 (카세트)":"Ceiling Cassette","FCU · 덕트형":"FCU / Duct","기타(직접 입력)":"Other (Custom)","에어컨(가정용)":"AC (Home)","매립형 (덕트)":"Ducted (Concealed)","공기청정기 청소":"Air Purifier Clean","에어컨(매장용)":"AC (Commercial)","스팀살균세척":"Steam Sterilize Clean","전체분해세척":"Full Disassembly Clean","스팀그릴세척":"Steam Grill Clean","통돌이세탁기":"Top Load","습식살균방식":"Wet Sterilize Method","완전분해세척":"Full Disassembly Clean","카페트 세탁":"Carpet Clean","콘센트 교체":"Socket/Outlet Replacement","드럼세탁기":"Front Load (Drum)","공기청정기":"Air Purifier","기타서비스":"Other Services","벽걸이형":"Wall-mounted","기본세척":"Basic Clean","약품세척":"Chemical Clean","분해세척":"Disassembly Clean","매트리스":"Mattress","건식방식":"Dry Method","현장세탁":"On-site Wash","수거세탁":"Take-away Wash","주방후드":"Kitchen Hood","간이청소":"Quick Clean","분해청소":"Disassembly Clean","식탁의자":"Dining Chair","스팀세탁":"Steam Clean","전등교체":"Light Replacement","화학세척":"Chemical Clean","실외기":"Outdoor Unit","세탁기":"Washing Machine","I 형":"I-Shape","L 형":"L-Shape","건조기":"Dryer","냉장고":"Refrigerator","단문형":"Single Door","양문형":"Double Door","실링팬":"Ceiling Fan","카페트":"Carpet","서비스":"Service","쇼파":"Sofa","커튼":"Curtain","약식 스팀 살균":"Light Steam Sanitizing","에어컨 재설치":"Air-Cond Reinstallation","에어컨 이전설치":"Air-Cond Relocation","에어컨 설치":"Air-Cond Installation","재설치":"Reinstallation","이전설치":"Relocation","에어컨":"Air-Cond","설치":"Installation","철거":"Dismantling","수리":"Repair","점검":"Inspection","청소":"Cleaning","세척":"Cleaning","교체":"Replacement","일반 청소":"General Cleaning","일반청소":"General Cleaning","정기 청소":"Regular Cleaning","정기청소":"Regular Cleaning","입주 청소":"Move-in Cleaning","입주청소":"Move-in Cleaning","이사 청소":"Move-out Cleaning","이사청소":"Move-out Cleaning","대청소":"Deep Cleaning","기본청소":"Basic Cleaning","기본 청소":"Basic Cleaning","화학청소":"Chemical Cleaning","스팀청소":"Steam Cleaning","방충망 교체":"Insect Screen Replacement","방충망":"Insect Screen","전기 수리":"Electrical Repair","전기수리":"Electrical Repair","전기":"Electrical","배관 수리":"Piping Repair","배관":"Piping","누수":"Water Leak","타일 줄눈 시공":"Tile Grouting","줄눈 시공":"Grouting","줄눈":"Grout","타일":"Tile","실리콘 시공":"Silicone Sealing","실리콘":"Silicone","도배":"Wallpapering","페인트":"Painting","도색":"Painting","방수":"Waterproofing","시공":"Work","가구 조립":"Furniture Assembly","조립":"Assembly","기타 서비스":"Other Service","기본":"Basic","화학":"Chemical","스팀":"Steam"};
var _IEK=Object.keys(ITEM_EN).sort(function(a,b){return b.length-a.length;});
// ═══ 📝 메모장 문장 영문 변환 ═══
// 관리자가 영문(증상 English)을 적지 않은 메모라도 영문 발송 시 한국어가 그대로 나가지 않도록,
// 메모장(memo-admin) · 고객 마이페이지(my.html)와 똑같은 사전으로 변환합니다.
const RP_EN={"에어컨 냉방이 안됨":"air-con is not cooling","냉방이 안됨":"not cooling","냉방 안됨":"not cooling","바람이 안나옴":"no air coming out","바람이 약함":"weak airflow","풍량이 약함":"weak airflow","물이 샘":"water leaking","물 샘":"water leaking","물이 떨어짐":"water dripping","물떨어짐":"water dripping","누수":"water leak","소음이 남":"making noise","소음":"noise","시끄러움":"noisy","냄새가 남":"bad smell","냄새":"smell","곰팡이":"mould","얼음이 얼음":"icing up","결빙":"icing up","리모컨":"remote control","작동 안함":"not working","작동안함":"not working","작동이 안됨":"not working","전원이 안들어옴":"no power","전원":"power","실외기":"outdoor unit","실내기":"indoor unit","에어컨":"air-con","세탁기":"washing machine","건조기":"dryer","냉장고":"refrigerator","공기청정기":"air purifier","실링팬":"ceiling fan","주방후드":"kitchen hood","필터":"filter","청소":"cleaning","세척":"cleaning","점검":"inspection","수리":"repair","교체 완료":"replaced","교체":"replacement","냉매 보충":"refrigerant top-up","냉매":"refrigerant","가스 충전":"gas charging","가스":"gas","충전":"charging","보충":"top-up","누설":"leak","배관":"piping","드레인 배관":"drain piping","드레인":"drain","배수":"drainage","급수":"water supply","탈수":"spin","팬모터":"fan motor","컴프레서":"compressor","콘덴서":"condenser","기판":"PCB","캐패시터":"capacitor","센서":"sensor","온도":"temperature","습도":"humidity","진동":"vibration","떨림":"shaking","차단기":"breaker","누전":"electrical leakage","배선":"wiring","콘센트":"socket","전등":"light","타공":"drilling","거치대":"bracket","부품 주문":"part ordered","부품":"part","재방문":"revisit","방문":"visit","정상 작동":"working normally","정상":"normal","이상 없음":"no issue found","이상없음":"no issue found","완료":"completed","확인":"checked","조치":"action taken","처리":"handled","설치":"installation","철거":"removal","이전":"relocation","재설치":"reinstallation","분해":"disassembly","조립":"reassembly","약품":"chemical","스팀":"steam","고압":"high-pressure","벽걸이형":"wall-mounted","천정형":"ceiling cassette","매립형":"ducted","및":"and","또는":"or","후":"after","전":"before","필요":"needed","예정":"scheduled","요청":"request","고객":"customer","대기":"pending","완료됨":"completed","거실":"living room","안방":"master bedroom","침실":"bedroom","작은방":"small room","방":"room","주방":"kitchen","화장실":"bathroom","욕실":"bathroom","베란다":"balcony","사무실":"office","매장":"shop","위층":"upstairs","아래층":"downstairs","전체":"all","일부":"some","심함":"severe","약간":"slight","가끔":"intermittent","계속":"continuous","간헐적":"intermittent","발생":"occurring","되지 않음":"not working","안 됨":"not working","안됨":"not working","재발":"recurring","임시":"temporary","영구":"permanent","견적":"quotation","추가":"additional","물 떨어짐":"water dripping","물샘":"water leak","펌프":"pump","모터":"motor","교체수리":"replacement & repair","전기":"electrical","전선":"cable","전구":"bulb","전자레인지":"microwave","방충망":"insect screen","방수":"waterproofing","후드":"hood","타일":"tile","줄눈":"grout","시공":"work","실리콘":"silicone","도배":"wallpapering","페인트":"painting","도색":"painting","일반":"general","정기":"regular","입주":"move-in","이사":"move-out","대청소":"deep cleaning","기본":"basic","화학":"chemical"};
const _RPK=Object.keys(RP_EN).sort(function(a,b){return b.length-a.length;});
function _rpRep(t,k,v){if(k.length>1)return t.split(k).join(v);return t.replace(new RegExp('(^|[^\uAC00-\uD7A3])'+k+'(?=$|[^\uAC00-\uD7A3]|(?:에서|에|은|는|이|가|을|를|도|의|으로|로)(?![\uAC00-\uD7A3]))','g'),function(m,p){return p+v;});}   // 2026-12-19
function _toEnRaw(t){
  t=String(t||'');
  if(!/[\uAC00-\uD7A3]/.test(t))return t;      // 이미 영문이면 그대로
  for(var i=0;i<_RPK.length;i++){if(t.indexOf(_RPK[i])>=0)t=_rpRep(t,_RPK[i],RP_EN[_RPK[i]]);}
  t=t.replace(/(\d+)\s*\uB300(?![\uAC00-\uD7A3])/g,function(m,q){return q+(q==='1'?' unit':' units');});
  t=t.replace(/(\d+)\s*\uAC1C(?![\uAC00-\uD7A3])/g,function(m,q){return q+(q==='1'?' item':' items');});
  return t;
}
function _toEnTidy(t){
  // 남은 한국어 조사·어미를 정리합니다
  t=t.replace(/[\uAC00-\uD7A3]+/g,' ')
     .replace(/\s{2,}/g,' ')
     .replace(/\s+([,.])/g,'$1')
     .replace(/\s*·\s*/g,' · ')
     .replace(/^[\s·,]+|[\s·,]+$/g,'')
     .trim();
  return t;
}
function toEn(t){t=String(t||'');if(!/[\uAC00-\uD7A3]/.test(t))return t;return _toEnTidy(_toEnRaw(t));}
function trItemsEn(s){
  if(s==null)return s;
  s=String(s);
  if(!/[\uAC00-\uD7A3]/.test(s))return s;
  for(var i=0;i<_IEK.length;i++){if(s.indexOf(_IEK[i])>=0)s=s.split(_IEK[i]).join(ITEM_EN[_IEK[i]]);}
  s=s.replace(/(\d+)\s*\uB300(?![\uAC00-\uD7A3])/g,function(m,n){return n+(n==='1'?' unit':' units');});
  s=s.replace(/(\d+)\s*\uAC1C(?![\uAC00-\uD7A3])/g,function(m,n){return n+(n==='1'?' item':' items');});
  return s;
}

// 영문 발송 품목명 — 사전(trItemsEn)에 없는 말이 남으면 문장 사전(toEn)으로 한 번 더 바꿔
// 영문 문구에 한글이 섞여 나가지 않게 합니다.
// 2026-12-19 : 품목을 하나씩(쉼표·줄바꿈·· 로 나눠) 바꾸고, 사전에 없는 한글이 남으면 그 품목은
//   뜻이 틀린 영어 대신 원래 한글 이름을 그대로 둡니다 (예: 전기 수리 → before repair 같은 오역 방지)
function _sEnOne(o){var t=trItemsEn(o);if(!/[가-힣]/.test(t))return t;var c=_toEnRaw(t);return /[가-힣]/.test(c)?o:_toEnTidy(c);}
function sEnIt(x){return String(x==null?'':x).split(/(\s*(?:[,\n·]|\s\/\s)\s*)/).map(function(seg,i){return (i%2||!seg.trim())?seg:_sEnOne(seg);}).join('');}

// ══ 품목 아이콘 ══
const RQ_ICON_KW=[
  ['건조기','♨️'],['세탁','🧺'],['냉장','🧊'],['냉동','🧊'],['후드','🍳'],['오븐','🍳'],
  ['가스레인지','🔥'],['인덕션','🔥'],['전자레인지','🔥'],['공기청정','💨'],['제습','💧'],['가습','💧'],
  ['정수기','🚰'],['실링팬','🌀'],['선풍기','🌀'],['환풍','🌀'],['식탁','🍽️'],['의자','🪑'],
  ['소파','🛋️'],['쇼파','🛋️'],['침대','🛏️'],['매트리스','🛏️'],['이불','🛏️'],
  ['카페트','🧶'],['카펫','🧶'],['러그','🧶'],['커튼','🪟'],['블라인드','🪟'],
  ['실외기','🌬️'],['냉매','❄️'],['에어컨','❄️'],['필터','🧽'],['곰팡이','🧼'],['배수','🚿'],
  ['철거','🔨'],['타공','🪛'],['복원','🛠️'],['도색','🎨'],['배관','🚰'],['누수','🚰'],['전기','⚡'],
  ['세척','🧼'],['청소','🧹'],['설치','🔩'],['수리','🔧'],['교체','🔧'],['점검','🔍'],
  ['자재','🧰'],['부품','🧰'],['인건','👷'],['운반','🚚'],['출장','🚗']
];
function rqIcon(nm2){
  const u=String(nm2||'');
  for(let i=0;i<RQ_ICON_KW.length;i++){if(u.indexOf(RQ_ICON_KW[i][0])>=0)return RQ_ICON_KW[i][1];}
  return '🧾';
}

// ══ 의뢰 품목 줄 — 「❄️ 에어컨(가정용) · 벽걸이형 · 약품세척 × 2대」 ══
function rqItemLines2(x,en){
  let a=[];
  try{a=JSON.parse(String((x&&x.items)||'[]'));}catch(_){a=[];}
  if(!Array.isArray(a))a=[];
  return a.map(it=>{
    const sv=String((it&&it.svc)||'').trim();
    if(!sv)return '';
    // 품목명(에어컨(가정용)·세탁기·냉장고 등)을 앞에 붙입니다 — 이미 들어 있으면 그대로
    const ct=String((it&&it.cat)||'').trim();
    const ko2=(ct&&sv.indexOf(ct)<0)?(ct+' · '+sv):sv;
    const ic2=rqIcon(ko2);            // 아이콘은 한글 원본 기준으로 판단 (품목명 포함)
    const nm2=en?trItemsEn(ko2):ko2;
    const q=(it&&it.qty)?String(it.qty).trim():'';
    const qt=(!q||q==='0')?'-':(/^\d+$/.test(q)?(q+(en?(q==='1'?' unit':' units'):'대')):q);
    return ic2+' '+nm2+' × '+qt;
  }).filter(t=>t).join('\n');
}

// ══ 예약 확정 방문일시 ══
var CS_MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var CS_DOW=[['일','Sun'],['월','Mon'],['화','Tue'],['수','Wed'],['목','Thu'],['금','Fri'],['토','Sat']];
function bkcWhen(x,en){
  if(!x)return '';
  const d=String(x.booking_date||'');
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  let out='';
  if(m){
    const w=CS_DOW[new Date(+m[1],+m[2]-1,+m[3]).getDay()];
    // 연도는 생략합니다 — 요일이 함께 있어 헷갈리지 않고, 한 줄이 짧아져 한눈에 읽힙니다 (2026-11 발송 문구 개편)
    out=en?(w[1]+', '+parseInt(m[3],10)+' '+CS_MN[parseInt(m[2],10)-1])
          :(parseInt(m[2],10)+'월 '+parseInt(m[3],10)+'일('+w[0]+')');
  }else out=d;
  if(!out)return '';
  // 방문시간 — 「11:30」·「오전 11:30」·「09:00|11:00」 모두 처리
  let t=String(x.booking_time||'').trim();
  if(t.indexOf('|')>=0)t=(t.split('|')[0]||t).trim();
  if(t){
    const tm=/(\d{1,2})\s*[:시]\s*(\d{1,2})?/.exec(t);
    if(tm){
      let hh=parseInt(tm[1],10)||0;
      const mi=(tm[2]||'00').padStart(2,'0');
      if(/오후|저녁|p\.?m\.?/i.test(t)&&hh<12)hh+=12;
      if(/오전|아침|a\.?m\.?/i.test(t)&&hh===12)hh=0;
      const h12=(hh%12)||12;
      out+=en?(', around '+h12+':'+mi+' '+(hh<12?'AM':'PM'))
             :(' '+(hh<12?'오전':'오후')+' '+h12+':'+mi+' 전후');
    }else out+=' '+t;
  }
  return out;
}

// ══ 공통 인사 · 서명 ══
var SIG='📞 +60 17-247 2774 · Happy Home Care';
function sHi(en,nm){return en?('Hello, '+nm+' 😊'):('안녕하세요, '+nm+' 고객님 😊');}

// ══ 🪪 작업방문등록 안내장 주소 — 확정 예약이 있으면 표지 위에 예약 확정 카드를 함께 보여 줍니다 ══
// 주소 값 인코딩 — 괄호 ( ) 도 %28 %29 로 바꿔 메시지 속 주소가 중간에 끊기지 않게 합니다
function wpEnc(v){return encodeURIComponent(v).replace(/[()'!*]/g,function(c){return '%'+c.charCodeAt(0).toString(16).toUpperCase();});}
function wpLink(x,nm,en){
  var q=[];
  if(x){
    q.push('bk=1');
    if(x.booking_date)q.push('d='+wpEnc(x.booking_date));
    var t=String(x.booking_time||'').trim();
    if(t.indexOf('|')>=0)t=String((en?t.split('|')[1]:t.split('|')[0])||t.split('|')[0]).trim();
    if(t)q.push('t='+wpEnc(t));
    if(nm)q.push('nm='+wpEnc(nm));
    var it=String(x.booking_items||'').trim();
    if(en&&it)it=trItemsEn(it);
    if(it)q.push('it='+wpEnc(it));
  }
  if(en)q.push('lang=en');
  return BASE+'/workpermit.html'+(q.length?'?'+q.join('&'):'');
}

// ══ 고객 마이페이지 주소 (customers 문서 ID) — f: 열자마자 강조할 카드 (rq · bk) ══
function myLink(cid,en,f){
  return BASE+(en?'/my-en.html?c=':'/my.html?c=')+encodeURIComponent(cid)+'&v=iv,ip,ct,cp&lang='+(en?'en':'ko')+(f?'&f='+f:'');
}

// ══════════════ 발송 문구 ══════════════
// 📐 공통 모양 (2026-11 개편 — 고객이 한눈에 이해하도록 모든 발송 문구를 같은 순서로)
//    인사
//    (빈 줄)
//    아이콘 *제목 한 줄*            ← 무슨 일인지 (왓츠앱은 *…* 가 굵은 글씨)
//    핵심 정보 한 줄에 하나          ← 날짜 · 금액 · 품목
//    👉 고객이 할 일 한 줄            ← 없으면 「따로 하실 일은 없습니다」
//    「이름 👉 주소」 링크 줄         ← 무엇이 열리는지 이름을 붙임 (카카오는 이 줄이 버튼으로 바뀜)
//    서명
// 카카오톡은 굵은 글씨를 지원하지 않으므로 보낼 때 noBold() 로 별표를 뗍니다.
function noBold(t){return String(t==null?'':t).replace(/\*([^*\n]+)\*/g,'$1');}
// 방문 일시 — 「11월 20일(금) 오전 11:00 전후」 / 「Fri, 20 Nov, around 11:00 AM」
function whenOf(d,t,en){return bkcWhen({booking_date:d,booking_time:t},en);}
// 링크 줄 — 「📄 보고서 보기 👉 https://…」
function lk(label,url){return label+' 👉 '+url;}

// 📥 의뢰 접수 안내
//   o.name : 고객명 · o.req : requests 문서({items,...}) · o.en : 영문 여부 · o.link : 마이페이지 주소(짧은 주소) · o.lb : 링크 이름(없으면 「📱 마이페이지」, 2026-11-25 진행 안내)
function rq(o){
  var en=!!o.en,nm=o.name||'',r=o.req||{};
  var ri=rqItemLines2(r,en);                  // 품목 한 줄에 하나 (앞에 품목 아이콘)
  var items=String(ri||'').split('\n').filter(Boolean).map(function(x){return en?sEnIt(x):x;});
  var il=items.length?(items.join('\n')+'\n'):'';
  return en
    ?(sHi(en,nm)+'\n\n📥 *Your request has been received*\n'+il+
      '\n👉 Our staff will check and let you know the available dates.\n      (Nothing else needed from you)\n\n'+lk(o.lb||'📱 My Page',o.link)+'\n'+SIG)
    :(sHi(en,nm)+'\n\n📥 *의뢰가 접수되었습니다*\n'+il+
      '\n👉 담당 직원이 확인 후 가능 일정을 안내드리겠습니다.\n      (따로 하실 일은 없습니다)\n\n'+lk(o.lb||'📱 마이페이지',o.link)+'\n'+SIG);
}
// ✅ 예약 확정 안내 — 방문일시를 본문에 넣고, 상세는 마이페이지에서 확인하도록 짧게 유지
//   o.name · o.en · o.link(마이페이지 주소)
//   o.booking   : 방문일시를 적을 예약 (bookings 문서)
//   o.wpBooking : 작업방문등록 안내장 표지에 보여 줄 예약 (생략하면 o.booking · null 이면 표지 카드 없음)
// vi=bc : 예약 확정 표시 — 왓츠앱은 첫 링크로 미리보기를 만들므로, 작업방문등록 링크에 「예약 확정 + 날짜」 그림이 붙게 합니다 (2026-11-21)
function bcMark(u){return u+(u.indexOf('?')>=0?'&':'?')+'vi=bc';}
function bkc(o){
  var en=!!o.en,nm=o.name||'';
  var wb=('wpBooking' in o)?o.wpBooking:o.booking;
  var bkcW=bkcWhen(o.booking,en);
  // 📍 방문 위치 (2026-11-16) — 예약에 위치(customer_loc)가 있을 때만. 고객이 잘못 찍은 위치를 방문 전에 바로잡도록
  var lc=o.booking&&o.booking.customer_loc,lcN=lc&&isFinite(lc.lat)?String(lc.name||'').trim():'';
  var bkcL=lcN?('📍 '+lcN+'\n      '+(en?'(let us know if this is not correct)':'(위치가 다르면 알려 주세요)')+'\n'):'';
  return en
    ?(sHi(en,nm)+'\n\n✅ *Booking confirmed*\n'+(bkcW?'📅 '+bkcW+'\n':'')+bkcL+
      '\n📌 *Work Permit registration required*\nPlease register our visit with management before we arrive.\n'+
      lk('🪪 Registration details',bcMark(wpLink(wb,nm,true)))+'\n\n'+lk(o.lb||'📱 Booking details',o.link)+'\n'+SIG)
    :(sHi(en,nm)+'\n\n✅ *예약이 확정되었습니다*\n'+(bkcW?'📅 '+bkcW+'\n':'')+bkcL+
      '\n📌 *작업방문등록 필수 요망*\n방문 전 매니지먼트에 작업방문등록(Work Permit)을 꼭 완료해 주세요.\n'+
      lk('🪪 등록에 필요한 정보',bcMark(wpLink(wb,nm,false)))+'\n\n'+lk(o.lb||'📱 예약 상세',o.link)+'\n'+SIG);
}

// 💛 예약 확정 카카오 카드 전용 짧은 문구 (2026-11-23) — 왓츠앱·복사 문구는 그대로, 카톡 카드만
//    제목 「예약이 확정되었습니다」 / 본문 「11월 25일(수) 오후 8:00 전후」 + 「작업방문등록 필수 요망.」 (위치 확인 문구는 뺌)
function bkcKk(b,en){
  var w=bkcWhen(b,en);
  return {t:en?'Booking confirmed':'예약이 확정되었습니다',
          d:(w?w+'\n':'')+(en?'Work Permit registration required.':'작업방문등록 필수 요망.')};
}
// 💛 의뢰 접수 카카오 카드 전용 본문 (2026-11-23) — 품목 목록 대신 한 줄. 왓츠앱·복사 문구는 그대로
// 📅 예약 신청(날짜 고르기) 카카오 카드 전용 본문 (2026-11-23) — 품목 목록 대신
function bkqKk(en){return en?'Please tap the link below to confirm your date.':'아래 링크 클릭 후 일정 확정 부탁드립니다.';}
function rqKk(en){return en?'Our staff will check and get back to you.':'담당자가 확인 후 안내드리겠습니다.';}
// ══ 🔔 방문 안내 8종 (2026-11-25) — 문구 원본은 여기 한 곳 ══════════════════════════
//   날짜 안내 : pre(사전) · tomorrow(내일) · today(당일)   → visitMsg(k,name,lang,dateStr,timeS)
//   현장 안내 : move(이동 중) · early(이른 방문) · arrive(가드하우스 도착) · wait(가드하우스 대기) · delayT(지연·교통) · delayW(지연·작업)
//               → visitMsg(k,name,lang,null,null,{area,mins})
//   쓰는 곳 : schedule.html 방문 안내 창 · customer-admin.html 「🔔 방문 안내 보낼 고객」 · msg-center.html
//   (예전 schedule.html getVisitReminderMsg · getMovingMsg · getEarlyMsg · getDelayMsg · getArrivedMsg 와 글자 하나까지 같음)
function vDT(dateStr,timeS){
  var dKo='',dEn='';
  if(dateStr){
    var p=String(dateStr).split('-');
    if(p.length===3){
      var mn=parseInt(p[1],10),dy=parseInt(p[2],10);
      var monEn=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][mn-1]||'';
      var d=new Date(dateStr+'T00:00:00');
      var wk='',wkEn='';
      if(!isNaN(d)){
        wk=['일','월','화','수','목','금','토'][d.getDay()];
        wkEn=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
      }
      dKo=mn+'월 '+dy+'일'+(wk?'('+wk+')':'');
      dEn=monEn+' '+dy+(wkEn?' ('+wkEn+')':'');
    }
  }
  var tKo='',tEn='';
  if(timeS){
    var tm=String(timeS).match(/^(\d{1,2}):(\d{2})/);
    if(tm){
      var h=parseInt(tm[1],10),mi=parseInt(tm[2],10);
      var h12=h%12;if(h12===0)h12=12;
      tKo=(h<12?'오전 ':'오후 ')+h12+'시'+(mi?' '+mi+'분':'')+' 전후';
      tEn='around '+h12+(mi?':'+String(mi).padStart(2,'0'):'')+(h<12?' AM':' PM');
    }
  }
  return {dKo:dKo,dEn:dEn,tKo:tKo,tEn:tEn};
}
// 🔔 방문 안내 — 메시지 관리실에서 고친 문구가 있으면 그것으로 (열쇠 'v:종류') (2026-12-05)
function visitMsg(k,name,lang,dateStr,timeS,x){
  return applyEdits('v:'+(k||'pre'),lang==='en',visitMsg0(k,name,lang,dateStr,timeS,x),name);
}
// ↩️ 빈칸으로 들여 쓴 이어지는 줄을 앞 줄에 붙임 (2026-12-28) — 휴대폰 폭에서 줄이 어색하게 끊기지 않게
//    원본 문구의 줄 나눔은 그대로 둡니다 : 메시지 관리실에서 고친 문구가 「원래 줄」로 찾아지기 때문입니다
//    applyEdits 가 마지막에 부르므로 모든 안내에 적용됩니다. 글머리 기호(· • -)로 시작하는 목록 줄은 그대로 둡니다
function joinWrap(t){return String(t==null?'':t).replace(/([^\s])[ \t]*\n {3,}(?=[^\s·•▪*-])/g,'$1 ').replace(/^ {3,}(?=[^\s·•▪*-])/gm,'');}
function visitMsg0(k,name,lang,dateStr,timeS,x){
  var en=(lang==='en');x=x||{};
  var M=(x.mins!=null&&x.mins!=='')?x.mins:'00';
  if(k==='move'){
    var A=x.area||'000';
    if(en)return 'Hello, '+name+' 😊\n\n🚗 *We\'re on our way*\n📍 Departed from '+A+'.\n⏱ Expected to arrive in about '+M+' min.\n\n👉 See you very soon!';
    return '안녕하세요, '+name+' 고객님 😊\n\n🚗 *이동 중입니다*\n📍 '+A+'에서 출발.\n⏱ '+M+'분 후 도착 예상입니다.\n\n👉 곧 방문드릴게요.';
  }
  if(k==='delayW'){
    if(en)return 'Hello, '+name+' 😊\n\n🛠 *Visit delay notice*\nOur current job is running late, so we will arrive later than the scheduled visit time.\n⏱ We expect to arrive in about '+M+' min.\n\n🙏 We sincerely apologize.';
    return '안녕하세요, '+name+' 고객님 😊\n\n🛠 *방문 지연 안내*\n현재 작업이 지연되고 있어 약속드린 방문 시간보다 늦어질 것 같습니다.\n⏱ 약 '+M+'분 후 도착 예상됩니다.\n\n🙏 죄송합니다.';
  }
  if(k==='delayT'){
    if(en)return 'Hello, '+name+' 😊\n\n🚗 *Arrival delay notice*\nWe are on our way, but heavy traffic is delaying our arrival.\n⏱ We expect to arrive in about '+M+' min.\n\n🙏 We sincerely apologize.';
    return '안녕하세요, '+name+' 고객님 😊\n\n🚗 *도착 지연 안내*\n현재 이동 중이나 교통체증으로 도착이 지연되고 있습니다.\n⏱ 약 '+M+'분 후 도착 예정입니다.\n\n🙏 죄송합니다.';
  }
  if(k==='early'){
    if(en)return 'Hello, '+name+' 😊\n\n⏰ *Early visit request*\nWould it be okay if we visit a little earlier than your scheduled time?\n⏱ We can arrive in about '+M+' min.\n\n🙏 Please let us know.';
    return '안녕하세요, '+name+' 고객님 😊\n\n⏰ *이른 방문 문의*\n혹시 예약된 방문 시간보다 조금 일찍 방문드려도 괜찮으실까요?\n⏱ 현재 약 '+M+'분 후 도착 가능합니다.\n\n🙏 편하실 때 답장 부탁드립니다.';
  }
  // ⏰ 이른 방문 (지정) (2026-12-01) — 원래 예약 시간보다 이른 「지정 시간」에 가도 되는지 묻는 문구 · x.at = 'HH:MM'
  //    어려우면 원래 시간에 맞춰 간다는 말을 함께 넣어 고객이 부담 없이 답하게 합니다
  if(k==='earlyAt'){
    var D0=vDT(dateStr,timeS),D1=vDT(dateStr,x.at||'');
    var td=new Date(Date.now()+8*36e5).toISOString().slice(0,10),isT=String(dateStr||'')===td;
    var o=en?D0.tEn:D0.tKo,nw=(en?D1.tEn:D1.tKo)||(en?'around 00:00':'00시 00분 전후');
    var dy=isT?(en?'today':'오늘'):(en?D0.dEn:D0.dKo);
    if(en)return 'Hello, '+name+' 😊\n\n⏰ *Early visit request*\nYour visit is booked for '+[dy,o].filter(Boolean).join(' ')+'.\nWould it be okay if we come a little earlier,\n*'+nw+'*?\n\n👉 Just reply to let us know.\n      If it doesn\'t suit you, we\'ll come at your original time. 🙏';
    return '안녕하세요, '+name+' 고객님 😊\n\n⏰ *이른 방문 문의*\n'+[dy,o].filter(Boolean).join(' ')+' 예약보다 조금 이른\n*'+nw+'*에 방문드려도 괜찮으실까요?\n\n👉 가능하시면 답장 한 번만 부탁드립니다.\n      어려우시면 원래 예약 시간에 맞춰 방문드리겠습니다. 🙏';
  }
  // 📝 x.at = 'HH:MM' (2026-12-15) — 가드하우스에서 정해진 시각에만 출입 수속이 될 때 「9시 출입 수속 후 방문드리겠습니다」
  //    시간을 안 넣으면 예전 문구 그대로
  if(k==='arrive'&&x.at&&/^\d{1,2}:\d{2}/.test(x.at)){
    var am=String(x.at).match(/^(\d{1,2}):(\d{2})/),ah=parseInt(am[1],10),ami=parseInt(am[2],10),ah12=ah%12||12;
    var aKo=ah12+'시'+(ami?' '+ami+'분':''),aEn=ah12+':'+String(ami).padStart(2,'0')+(ah<12?' AM':' PM');
    if(en)return 'Hello, '+name+' 😊\n\n🏢 *We\'ve arrived at the guardhouse*\n📝 We\'ll come up after the '+aEn+' entry check-in.\n\n🙏 Thank you for waiting a moment.';
    return '안녕하세요, '+name+' 고객님 😊\n\n🏢 *가드하우스에 도착했습니다*\n📝 '+aKo+' 출입 수속 후 방문드리겠습니다.\n\n🙏 잠시만 기다려 주세요.';
  }
  if(k==='arrive'){
    if(en)return 'Hello, '+name+' 😊\n\n🏢 *We\'ve arrived at the guardhouse*\n📝 We\'ll come up right after the entry check-in.\n\n🙏 Thank you for waiting a moment.';
    return '안녕하세요, '+name+' 고객님 😊\n\n🏢 *가드하우스에 도착했습니다*\n📝 출입 수속 후 곧 방문드리겠습니다.\n\n🙏 잠시만 기다려 주세요.';
  }
  // ⏳ 가드하우스 도착 · 대기 (2026-12-07) — 도착했는데 고객이 댁에 안 계실 때 「도착하시면 연락 주세요 · 바로 방문」
  //    머리 줄은 고객 위치보기(track.html) 도착 문구(대표님 결정)와 같은 「해피홈케어팀이 가드하우스에 도착했습니다」
  if(k==='wait'){
    if(en)return 'Hello, '+name+' 😊\n\n🏢 *The Happy Home Care team has arrived at the guardhouse*\n⏳ We\'re waiting here — please let us know when you arrive.\n👉 We\'ll come up right away.';   // 대표님 B안 (2026-12-07)
    return '안녕하세요, '+name+' 고객님 😊\n\n🏢 *해피홈케어팀이 가드하우스에 도착했습니다*\n⏳ 대기 중이니 도착하시면 연락 주세요.\n👉 바로 방문드리겠습니다.';
  }
  // 날짜 안내 (pre · tomorrow · today)
  var tpl=k||'pre';
  var D=vDT(dateStr,timeS);
  var when=(tpl==='today')?(en?D.tEn:D.tKo):[en?D.dEn:D.dKo,en?D.tEn:D.tKo].filter(Boolean).join(' ');
  if(en){
    var tEN={tomorrow:'🔔 *We\'re visiting tomorrow*',today:'🔔 *We\'re visiting today*'}[tpl]||'📅 *Your scheduled visit*';
    var aEN={tomorrow:'👉 If you haven\'t registered our visit (Work Permit) yet,\n      please do it with your management office today.',
             today:'👉 If you haven\'t registered our visit (Work Permit) yet,\n      please do it right away. See you shortly!'}[tpl]
             ||'👉 If you haven\'t registered our visit (Work Permit) yet,\n      please do it with your management office before we arrive.';
    return 'Hello, '+name+' 😊\n\n'+tEN+(when?'\n'+(tpl==='today'?'⏰ ':'📅 ')+when:'')+'\n\n'+aEN;
  }
  var tKO={tomorrow:'🔔 *내일 방문합니다*',today:'🔔 *오늘 방문합니다*'}[tpl]||'📅 *예약 방문 안내*';
  var aKO={tomorrow:'👉 작업방문등록(Work Permit)을 아직 안 하셨다면\n      오늘 중으로 매니지먼트에 등록 부탁드립니다.',
           today:'👉 작업방문등록(Work Permit)을 아직 안 하셨다면\n      지금 바로 부탁드립니다. 잠시 후 뵙겠습니다.'}[tpl]
           ||'👉 작업방문등록(Work Permit)을 아직 안 하셨다면\n      방문 전까지 매니지먼트에 등록 부탁드립니다.';
  return '안녕하세요, '+name+' 고객님 😊\n\n'+tKO+(when?'\n'+(tpl==='today'?'⏰ ':'📅 ')+when:'')+'\n\n'+aKO;
}
// 방문 안내 링크 줄 — 진행 안내장(/go)이면 「📍 진행 안내」, 그 밖(예전 마이페이지 · 수리)은 넘겨받은 이름
function visitTail(url,en,lb){
  if(!url||/\/home(\?|$)/.test(url))return '\n\n'+SIG;
  return '\n\n'+(lb||(en?'📍 Progress':'📍 진행 안내'))+' 👉 '+url+'\n'+SIG;
}
// 진행 안내장 주소 — 예약 ID 가 열쇠 · vi= 는 링크 미리보기 그림 (functions/api/_lib/vimg.js)
//   k → vi : pre=pd(+vd) · tomorrow=tm · today=td · move/early=mv(+mn) · delayT=dt(+mn) · delayW=dw(+mn) · arrive=ar · wait=aw
var VISIT_VI={pre:'pd',tomorrow:'tm',today:'td',move:'mv',early:'mv',earlyAt:'ea',delayT:'dt',delayW:'dw',arrive:'ar',wait:'aw'};
function visitGoUrl(bkId,cid,en,k,dateStr,mins){
  var vi=VISIT_VI[k]||'1',u=BASE+'/go?j=b:'+encodeURIComponent(bkId)+(cid?'&c='+encodeURIComponent(cid):'')+(en?'&lang=en':'')+'&vi='+vi;
  var md=(/^\d{4}-(\d{2})-(\d{2})/.exec(String(dateStr||''))||[]).slice(1).join('');
  if(vi==='pd'&&md)u+='&vd='+md;
  var n=parseInt(mins,10);if((vi==='mv'||vi==='dt'||vi==='dw')&&n>=1&&n<=180)u+='&mn='+n;
  return u;
}
// 카톡 카드 · 앱 알림용 짧은 제목/본문 (날짜 안내)
function visitKk(k,en,dateStr,timeS){
  var D=vDT(dateStr,timeS),w=[en?D.dEn:D.dKo,en?D.tEn:D.tKo].filter(Boolean).join(' ');
  if(k==='tomorrow')return {t:en?'We\'re visiting tomorrow':'내일 방문합니다',d:(w?w+'\n':'')+(en?'Please register our visit (Work Permit) today.':'작업방문등록 오늘 중 부탁드립니다.')};
  if(k==='today')return {t:en?'We\'re visiting today':'오늘 방문합니다',d:((en?D.tEn:D.tKo)?(en?D.tEn:D.tKo)+'\n':'')+(en?'See you shortly!':'잠시 후 뵙겠습니다.')};
  return {t:en?'Your scheduled visit':'예약 방문 안내',d:(w?w+'\n':'')+(en?'Please register our visit (Work Permit) in advance.':'작업방문등록 미리 부탁드립니다.')};
}
// 🧾 의뢰 품목 · 수량 변경 완료 안내 (2026-11-30) — 예약관리 · 의뢰관리 저장 직후 · 고객관리 발송 「🧾 품목 · 수량 변경 안내」 공통
//   o.name · o.en · o.lines(바뀐 뒤 품목 줄 — 아이콘 포함, 영어 발송이면 영어) · o.link(/items 안내장 짧은 주소)
function itm(o){
  var en=!!o.en,nm=o.name||'',il=String(o.lines||'').trim();
  return en
    ?(sHi(en,nm)+'\n\n🧾 *Service items updated*\nAs you requested, we have updated your items & quantities.'+(il?'\n'+il:'')+
      '\n\n👉 Please open the link to see what changed.\n\n'+lk('🧾 View changes',o.link)+'\n'+SIG)
    :(sHi(en,nm)+'\n\n🧾 *의뢰 품목 · 수량 변경 완료*\n요청하신 대로 품목 · 수량을 변경했습니다.'+(il?'\n'+il:'')+
      '\n\n👉 링크에서 바뀐 내용을 확인해 주세요.\n\n'+lk('🧾 변경 내용 보기',o.link)+'\n'+SIG);
}
function itmKk(en){return {t:en?'Service items updated':'의뢰 품목 · 수량 변경 완료',d:en?'As you requested, we have updated your items & quantities.':'요청하신 대로 품목 · 수량을 변경했습니다.'};}

// ═══ ✏️ 메시지 관리실에서 고친 문구 (2026-12-05) ═══
//  · 원본 문구는 이 파일과 총괄 고객관리 발송 창 코드 그대로 두고, 「고친 줄」만 Firestore settings/msg_edits 에 적어 둡니다.
//    rules['종류|ko'] = [{o:'원래 줄', n:'바꾼 줄(줄바꿈으로 여러 줄 · null 이면 지움)'}]
//  · 실제로 나가기 직전에 줄 단위로 바꿔 끼웁니다 → 발송 창 · 메시지 관리실 · 예약관리 · 의뢰관리 · 스케줄 · 직원 앱이 모두 같은 문구
//  · 고객 이름은 {이름} 으로 적어 두어 모든 고객에게 맞게 들어갑니다
//  · 날짜 · 시간 · 금액 · 링크가 든 줄은 고객마다 달라 고치지 않습니다(관리실에서 잠금)
// ══ 🗂 접수 정리 안내 (2026-12-07) — 의뢰 접수 · 날짜 고르기 안내 후 답이 없어 관리자가 지울 때 ══
//   고객 화면 /closed (closed.html) · 쓰는 곳: request-admin.html 의뢰 삭제 · booking-admin.html 응답 대기 예약 삭제
//   o.kind : 'r'(의뢰) | 'b'(예약 날짜 고르기) · o.rd : 접수일 YYYY-MM-DD · o.items : 품목 줄 배열 · o.link : 안내장 주소
//   o.full : (2026-12-08) 예약 — 날짜 선택이 끝나지 않는 사이 가능 일정이 다른 예약으로 마감되어 신청을 삭제 · 연락 주시면 다시 일정 안내
//   o.why  : (2026-12-21) 'c' = 고객 요청으로 취소 (의뢰 · 예약 취소 안내 · o.full 보다 먼저) · 없으면 답변 없음(접수 정리) 또는 o.full
function clsD(d,en){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(d||''));if(!m)return '';
  return en?(+m[3])+' '+CS_MN[+m[2]-1]:(+m[2])+'월 '+(+m[3])+'일';}
function cls(o){
  var en=!!o.en,nm=o.name||'',b=o.kind==='b',d=clsD(o.rd,en);
  var il=(o.items||[]).filter(Boolean).join('\n');il=il?il+'\n':'';
  if(o.why==='c')return en
    ?(sHi(en,nm)+'\n\n🙏 *'+(b?'Booking cancelled':'Request cancelled')+'*\n'+
      'As you asked, we have cancelled your '+(b?'booking request':'request')+(d?' from '+d:'')+'.\n'+il+
      '\n👉 Whenever you need us again, just send a new request.\n\n'+lk('📄 View notice',o.link)+'\n'+SIG)
    :(sHi(en,nm)+'\n\n🙏 *'+(b?'예약 취소 안내':'의뢰 취소 안내')+'*\n'+
      (d?d+(b?' 신청하신 예약을':' 접수하신 의뢰를'):(b?'예약 신청을':'접수하신 의뢰를'))+' 요청하신 대로 취소했습니다.\n'+il+
      '\n👉 다시 필요하시면 언제든 새로 신청해 주세요.\n\n'+lk('📄 안내 보기',o.link)+'\n'+SIG);
  if(b&&o.full)return en
    ?(sHi(en,nm)+'\n\n📅 *Available dates closed*\n'+
      'Your booking'+(d?' (requested '+d+')':'')+' was not completed, and in the meantime the dates we offered have all been booked, so we have cancelled this booking request.\n'+il+
      '\n👉 Just message us and we will send you new available dates.\n\n'+lk('📄 View notice',o.link)+'\n'+SIG)
    :(sHi(en,nm)+'\n\n📅 *가능 일정 마감 안내*\n'+
      (d?d+' 신청하신 ':'')+'예약의 날짜 선택이 완료되지 않는 사이 안내드린 가능 일정이 모두 마감되어, 예약 신청을 삭제했습니다.\n'+il+
      '\n👉 연락 주시면 새로 가능한 일정을 다시 안내해 드리겠습니다.\n\n'+lk('📄 안내 보기',o.link)+'\n'+SIG);
  return en
    ?(sHi(en,nm)+'\n\n🗂 *Request closed*\n'+
      (b?'We sent you a link to choose your booking date'+(d?' ('+d+' request)':'')+', but no date was chosen, so we have closed it.'
        :'We did not hear back about your request'+(d?' from '+d:'')+', so we have closed it.')+'\n'+il+
      '\n👉 Whenever you need us again, just send a new request.\n\n'+lk('📄 View notice',o.link)+'\n'+SIG)
    :(sHi(en,nm)+'\n\n🗂 *접수 정리 안내*\n'+
      (b?(d?d+' 신청하신 ':'')+'예약의 날짜 고르기 안내를 드렸으나 선택이 없어 예약 신청을 정리했습니다.'
        :(d?d+' 접수하신 ':'')+'의뢰에 답변이 없어 접수를 정리했습니다.')+'\n'+il+
      '\n👉 다시 필요하시면 언제든 새로 신청해 주세요.\n\n'+lk('📄 안내 보기',o.link)+'\n'+SIG);
}
function clsKk(en,full,why,b){
  if(why==='c')return {t:en?(b?'Booking cancelled':'Request cancelled'):(b?'예약 취소 안내':'의뢰 취소 안내'),d:en?'Cancelled as you asked · send a new request anytime.':'요청하신 대로 취소했습니다 · 다시 필요하시면 언제든 신청해 주세요.'};
  if(full)return {t:en?'Available dates closed':'가능 일정 마감 안내',d:en?'Message us and we will send new available dates.':'연락 주시면 새 가능 일정을 다시 안내해 드립니다.'};
  return {t:en?'Request closed':'접수 정리 안내',d:en?'Whenever you need us again, just send a new request.':'다시 필요하시면 언제든 새로 신청해 주세요.'};}
// 안내장 주소 — o.kind · o.rd · o.sd(안내 보낸 날) · o.items · o.itemsEn · o.cid · o.en
function clsUrl(o){
  var x=new Date(Date.now()+8*3600e3).toISOString().slice(0,10);
  var q='t='+(o.kind==='b'?'b':'r')+(o.why==='c'?'&w=c':o.kind==='b'&&o.full?'&w=f':'')+(o.rd?'&d='+String(o.rd).slice(0,10):'')+(o.sd?'&s='+String(o.sd).slice(0,10):'')+'&x='+x;
  var it=(o.items||[]).filter(Boolean).slice(0,8),ie=(o.itemsEn||[]).filter(Boolean).slice(0,8);
  if(it.length)q+='&i='+encodeURIComponent(it.join('\n'));
  if(ie.length)q+='&ie='+encodeURIComponent(ie.join('\n'));
  if(o.cid)q+='&c='+encodeURIComponent(o.cid);
  if(o.place)q+='&n='+encodeURIComponent(String(o.place).slice(0,80));   // 🏠 콘도명·동호수 — 고객이 왓츠앱 문의할 때 함께 (2026-12-09)
  if(o.en)q+='&lang=en';
  return BASE+'/closed?'+q;
}
// 📤 발송 창 (공통) — 총괄 고객관리 「📤 마이페이지 발송」과 같은 방식 (2026-12-07)
//   💬 WhatsApp = 고객 번호 대화창 바로 연결 · 💛 카카오톡 = 문구 복사(+그림 카드) · 🔔 앱 알림 · 📋 복사 · 👁 고객화면 · 🔗 주소 복사
//   o.curLb(보낼 안내 이름) · o.kk(en) → {title,desc,img,btn} · o.hint(html) · o.extra(en) → html · o.bind(box,redraw)
//   o.ch : {get:()=>Promise<{ok,v}>, set:(v)=>Promise} — 제목 옆 연락 경로 표시(W·K·O), 눌러서 바꾸면 고객관리 customers.ca_ch 저장
//   o.closeLb · o.closeNote : 닫기 단추 글 · 그 아래 작은 안내 (o.del 없을 때)
//   o.del 이 있으면 「삭제 안 함 · 안내 없이 삭제만」, 없으면 「닫기」 · o.onSent(via) → 보낸 뒤 할 일 (기록 · 삭제)
//   o.title · o.sub · o.noun('의뢰'|'예약') · o.en(고객 언어) · o.phone(고객 전화 — 왓츠앱은 이 번호 대화창으로)
//   o.build(en) → Promise<{msg, link(짧은 주소), long(긴 주소)}> · o.del() → Promise · o.toast(문구)
//   o.push : {count:()=>Promise<기기 수>, send:(title,body,url)=>Promise<{ok,sent}>} — 앱 알림 (없으면 버튼 흐림)
//   WhatsApp · 카카오톡을 누르면 앱 알림을 켠 고객에게는 같은 안내가 알림으로도 함께 나갑니다 (마이페이지 발송과 같음)
function clsWaNum(raw){var s=String(raw==null?'':raw).trim(),d=s.replace(/[^0-9]/g,'');if(!d)return '';if(/^\+/.test(s))return d.length>=8?d:'';if(/^00/.test(d)){d=d.replace(/^00/,'');return d.length>=8?d:'';}if(/^010\d{8}$/.test(d))return '82'+d.slice(1);if(/^8210\d{8}$/.test(d))return d;if(d.indexOf('60')===0)return d.length>=8?d:'';d=d.replace(/^0+/,'');return d.length>=6?'60'+d:'';}
function sendSheet(o){
  var old=document.getElementById('cls-ov');if(old)old.remove();
  var en=!!o.en,ov=document.createElement('div');ov.id='cls-ov';
  ov.innerHTML='<style>#cls-ov{position:fixed;inset:0;z-index:9000;background:rgba(11,22,51,.5);display:flex;align-items:flex-end;justify-content:center;font-family:inherit;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}'+
    '#cls-ov .ci{width:100%;max-width:520px;max-height:94vh;display:flex;flex-direction:column;background:#fff;border-radius:18px 18px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.25);overflow:hidden}'+
    '@media(min-width:700px){#cls-ov{align-items:center}#cls-ov .ci{border-radius:18px}}'+
    '#cls-ov .cb{overflow:auto;padding:16px 16px 6px}'+
    '#cls-ov h3{font-size:16px;font-weight:900;margin:0 0 2px;color:#14192A;letter-spacing:-.02em}#cls-ov .cs{font-size:12px;color:#64748b;margin:0 0 10px;font-weight:600}'+
    '#cls-ov .sec{border:1px solid #E4E9F2;border-radius:13px;padding:11px 12px;margin-bottom:10px;background:#fff}'+
    '#cls-ov .sh{font-size:11px;font-weight:900;color:#5A6478;margin-bottom:8px;display:flex;align-items:center;gap:6px}'+
    '#cls-ov .sh i{font-style:normal;width:16px;height:16px;border-radius:50%;background:#0B1833;color:#fff;font-size:9.5px;font-weight:900;display:flex;align-items:center;justify-content:center}'+
    '#cls-ov .bub{background:#E8F3EC;border:1px solid #cfe3d6;border-radius:14px;padding:8px}'+
    '#cls-ov .bub>div{background:#fff;border-radius:12px;border-bottom-left-radius:4px;padding:12px 13px;font-size:13px;line-height:1.6;color:#14192A;white-space:pre-wrap;overflow-wrap:anywhere;max-height:300px;overflow:auto;min-height:110px}'+
    '#cls-ov .bub a{color:#2563EB}'+
    '#cls-ov .lkr{display:flex;align-items:center;gap:6px;margin-top:8px}#cls-ov .lk{flex:1;min-width:0;font-family:ui-monospace,monospace;font-size:10.5px;color:#5b6684;background:#F6F8FC;border-radius:8px;padding:7px 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
    '#cls-ov .mini{font:inherit;font-size:10.5px;font-weight:800;border:1px solid #E4E9F2;background:#fff;color:#5A6478;border-radius:8px;padding:7px 10px;cursor:pointer;white-space:nowrap}'+
    '#cls-ov .ht{font-size:11.5px;color:#92400e;background:#fffbeb;border-radius:10px;padding:9px 11px;line-height:1.5;font-weight:600}'+
    '#cls-ov .bar{border-top:1px solid #E4E9F2;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:rgba(255,255,255,.97)}'+
    '#cls-ov .cur{display:flex;align-items:center;gap:8px;margin-bottom:9px;min-width:0}#cls-ov .cur .k{font-size:10.5px;font-weight:800;color:#98A1B4;flex:none}'+
    '#cls-ov .cur b{font-size:13.5px;font-weight:900;color:#14192A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'+
    '#cls-ov .lg{margin-left:auto;flex:none;display:flex;background:#F6F8FC;border-radius:9px;padding:2px;gap:2px}#cls-ov .lg span{cursor:pointer;font-size:11.5px;font-weight:800;border-radius:7px;padding:6px 11px;color:#98A1B4}'+
    '#cls-ov .lg span.on{background:#0E2350;color:#fff}'+
    '#cls-ov .lgx{display:flex;align-items:center;gap:8px;border:1.5px solid #E4E9F2;border-radius:13px;padding:7px 8px 7px 12px;margin-bottom:10px}'+   /* 🌐 보낼 언어 (2026-12-19) */
    '#cls-ov .lgx .k{font-size:12px;font-weight:900;color:#0E2350;white-space:nowrap}#cls-ov .lgx .lg{background:#EEF1F7;border-radius:11px;padding:3px;gap:4px}'+
    '#cls-ov .lgx .lg span{font-size:12px;font-weight:900;border-radius:9px;padding:8px 12px;white-space:nowrap}'+
    '#cls-ov .rsx{flex-wrap:wrap}#cls-ov .rg{margin-left:auto;display:flex;background:#EEF1F7;border-radius:11px;padding:3px;gap:4px}'+   /* 📝 삭제 이유 (2026-12-21) */
    '#cls-ov .rg span{cursor:pointer;font-size:12px;font-weight:900;border-radius:9px;padding:8px 10px;white-space:nowrap;color:#98A1B4}#cls-ov .rg span.on{background:#0E2350;color:#fff}'+
    '#cls-ov .bt{display:grid;grid-template-columns:1.3fr 1.3fr 1fr 1fr 1fr;gap:7px}'+
    '#cls-ov .bt button{display:flex;align-items:center;justify-content:center;gap:5px;padding:12px 6px;font:inherit;font-size:12.5px;font-weight:900;border-radius:12px;white-space:nowrap;border:1px solid #E4E9F2;background:#fff;color:#14192A;cursor:pointer}'+
    '#cls-ov .bt .wa{background:#22c55e;border-color:#22c55e;color:#fff}#cls-ov .bt .kk{background:#FEE500;border-color:#FEE500;color:#3C1E1E}#cls-ov .bt .pn{background:#0E2350;border-color:#0E2350;color:#fff}'+
    '#cls-ov .bt .pv{background:#EEF3FF;border-color:#2563EB;color:#2563EB}'+
    '#cls-ov .chb{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;margin-left:8px;border-radius:6px;border:1.5px solid transparent;font-size:11.5px;font-weight:900;line-height:1;cursor:pointer;vertical-align:middle;padding:0;font-family:inherit}'+'#cls-ov .chb.w{background:#22c55e;border-color:#22c55e;color:#fff}#cls-ov .chb.k{background:#FEE500;border-color:#F5DC00;color:#3C1E1E}#cls-ov .chb.o{background:#64748b;border-color:#64748b;color:#fff}'+'#cls-ov .chb.n{background:#fff;border-color:#cbd5e1;border-style:dashed;color:#94a3b8}'+'#cls-ov .chm{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px;padding:8px;border-radius:11px;background:#F6F8FC}#cls-ov .chm b{width:100%;font-size:10.5px;color:#98A1B4}'+'#cls-ov .chm button{font:inherit;font-size:12px;font-weight:800;border:1px solid #E4E9F2;background:#fff;border-radius:8px;padding:6px 10px;cursor:pointer}#cls-ov .chm button.on{border-color:#0E2350;background:#0E2350;color:#fff}'+'#cls-ov .bt button.rec{box-shadow:0 0 0 2.5px #fff,0 0 0 4.5px #0E2350}'+'#cls-ov .bt button:disabled{opacity:.45;cursor:default}'+
    '#cls-ov .ex{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:7px}#cls-ov .ex button{min-height:40px;border-radius:11px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}'+
    '#cls-ov .ex .x{border:0;background:#EEF1F6;color:#5A6478}#cls-ov .ex .nd{border:1.5px solid #fecaca;background:#fff;color:#b91c1c}'+
    '@media(max-width:520px){#cls-ov .bt{grid-template-columns:1fr 1fr 52px 52px 52px}#cls-ov .bt .t{display:none}#cls-ov .bt button{padding:13px 4px;font-size:13px}}'+
    '@media(max-width:400px){#cls-ov .bar{padding-left:10px;padding-right:10px}#cls-ov .bt{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 42px 42px 42px;gap:5px}#cls-ov .bt button{padding:13px 2px;font-size:12px;gap:3px;min-width:0}}'+   /* 📱 360px 폭에서 👁 단추 잘림 (2026-12-21) */
    '</style><div class="ci"></div>';
  document.body.appendChild(ov);
  var box=ov.querySelector('.ci'),R=null,seq=0,busy=false,pnN=0,pnDone=false;
  var CH=null,chOk=false,chMenu=false,CHL={W:'💬 WhatsApp',K:'💛 카카오톡',O:'🌐 기타'};   // 📞 연락 경로 표시(W·K·O) — 총괄 고객관리 customers.ca_ch 와 같은 값
  var closed=false;
  // o.kkName : 카카오톡 단추가 복사할 고객명 (글자 또는 고객관리 이름을 돌려주는 함수) — 미리 받아 둬야 누를 때 바로 복사됩니다
  var KN=typeof o.kkName==='string'?o.kkName:'';
  if(typeof o.kkName==='function')Promise.resolve(o.kkName()).then(function(v){if(v)KN=String(v);}).catch(function(){});
  function close(){if(closed)return;closed=true;ov.remove();if(o.onClose)try{o.onClose();}catch(_){}}   // o.onClose : 창이 닫힐 때(보낸 뒤 포함) 할 일
  ov.addEventListener('click',function(e){if(e.target===ov&&!busy)close();});
  function esc(t){return String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function toast(t){if(o.toast)o.toast(t);}
  var waN=clsWaNum(o.phone);
  // 🔔 알림 내용 — 인사 · 주소 · 연락처 줄을 빼고 핵심 두 줄 (마이페이지 발송과 같은 규칙)
  function pnBody(){var ls=String(R&&R.msg||'').split('\n').map(function(x){return x.trim();}).filter(Boolean).filter(function(x){return !/https?:\/\//.test(x)&&!/^(👉|📞|☎)/.test(x);});
    if(ls.length>1)ls.shift();return Array.from(ls.slice(0,2).join(' ').replace(/\*/g,'')).slice(0,170).join('');}
  function pnUrl(){var u=String(R&&R.long||'');var b=BASE;return u.indexOf(b)===0?u.slice(b.length):u;}
  function pnSend(auto){
    if(!o.push||!pnN||!R)return Promise.resolve(null);
    if(auto&&pnDone)return Promise.resolve(null);pnDone=true;
    return Promise.resolve(o.push.send(en?'Happy Home Care':'해피홈케어',pnBody(),pnUrl())).then(function(r){
      if(r&&r.ok&&r.sent)setTimeout(function(){toast('🔔 앱 알림'+(auto?'도 함께':'을')+' 보냈습니다 ('+r.sent+'대)');},auto?1800:0);
      else{pnDone=false;if(!auto)toast('⚠️ 앱 알림을 보내지 못했습니다');}
      return r;}).catch(function(){pnDone=false;if(!auto)toast('⚠️ 앱 알림을 보내지 못했습니다');});
  }
  function after(via){busy=true;close();return Promise.resolve(o.onSent?o.onSent(via):null);}
  function draw(){
    if(o.read)try{o.read();}catch(_){}   // 입력 칸에 적던 값 살리기
    var cv=CH&&CHL[CH]?CH:'',chB=o.ch?'<button type="button" class="chb '+(cv?cv.toLowerCase():'n')+'" id="cls-chb" title="'+(cv?'연락 경로 : '+CHL[cv]+' (눌러서 변경)':'연락 경로 표시 (눌러서 선택)')+'">'+(cv||'＋')+'</button>':'';
    box.innerHTML='<div class="cb"><h3>'+esc(o.title)+chB+'</h3><p class="cs">'+esc(o.sub||'')+'</p>'+
      (o.top?o.top(en):'')+'<div class="lgx"><span class="k">🌐 보낼 언어</span><span class="lg"><span data-l="ko" class="'+(en?'':'on')+'">🇰🇷 한국어</span><span data-l="en" class="'+(en?'on':'')+'">🇬🇧 English</span></span></div>'+
      (chMenu?'<div class="chm"><b>📞 연락 경로 표시 — 고객관리에도 같이 저장됩니다</b>'+['W','K','O',''].map(function(k){return '<button type="button" data-ch="'+k+'" class="'+(cv===k?'on':'')+'">'+(k?k+' '+CHL[k]:'– 표시 없음')+'</button>';}).join('')+'</div>':'')+
      '<div class="sec"><div class="sh"><i>1</i>이대로 발송됩니다</div><div class="bub"><div id="cls-pv">메시지 만드는 중…</div></div>'+
        '<div class="lkr"><span class="lk" id="cls-lk"></span><button type="button" class="mini" id="cls-cl">🔗 주소 복사</button></div></div>'+
      (o.extra?o.extra(en):'')+(o.hint?'<div class="ht">'+o.hint+'</div>':'')+'</div>'+
      '<div class="bar"><div class="cur"><span class="k">보낼 안내</span><b>'+esc(o.curLb||'')+'</b>'+
        '<span class="k" style="margin-left:auto">'+(en?'🇬🇧 English':'🇰🇷 한국어')+'</span></div>'+
      '<div class="bt"><button type="button" class="wa" id="cls-wa" disabled>💬 WhatsApp</button><button type="button" class="kk" id="cls-kk" disabled>💛 카카오톡</button>'+
        '<button type="button" class="pn" id="cls-pn" disabled title="고객 휴대폰 앱 알림">🔔<span class="t">앱 알림</span></button>'+
        '<button type="button" id="cls-cp" disabled title="메시지 복사">📋<span class="t">복사</span></button>'+
        '<button type="button" class="pv" id="cls-sc" disabled title="고객화면 미리보기">👁<span class="t">고객화면</span></button></div>'+
      (o.del?'<div class="ex"><button type="button" class="x" id="cls-x">삭제 안 함</button><button type="button" class="nd" id="cls-nd">🗑 안내 없이 삭제만</button></div>'
            :'<div class="ex" style="grid-template-columns:1fr"><button type="button" class="x" id="cls-x">'+esc(o.closeLb||'닫기')+'</button></div>'+(o.closeNote?'<div style="font-size:11px;color:#98A1B4;text-align:center;margin-top:7px;line-height:1.5">'+esc(o.closeNote)+'</div>':''))+'</div>';
    [].forEach.call(box.querySelectorAll('.lg span'),function(b){b.onclick=function(){if(busy)return;en=b.getAttribute('data-l')==='en';pnDone=false;draw();};});
    var $=function(id){return box.querySelector('#'+id);};
    $('cls-x').onclick=function(){if(!busy)close();};
    var cb=$('cls-chb');if(cb)cb.onclick=function(){if(!chOk){toast('고객관리에 등록된 고객을 찾지 못해 연락 경로를 표시할 수 없습니다');return;}chMenu=!chMenu;draw();};
    [].forEach.call(box.querySelectorAll('.chm button'),function(b){b.onclick=function(){var v=b.getAttribute('data-ch'),prev=CH;CH=v;chMenu=false;draw();
      Promise.resolve(o.ch.set(v)).then(function(){toast(v?'📞 연락 경로 '+CHL[v]+' 로 표시됩니다':'📞 연락 경로 표시를 지웠습니다');},function(e){CH=prev;draw();toast('저장 실패: '+(e&&e.message||e));});};});
    // 연락 경로에 맞는 보내기 단추를 테두리로 강조
    if(CH==='W'){var wb=$('cls-wa');if(wb)wb.classList.add('rec');}else if(CH==='K'){var kb=$('cls-kk');if(kb)kb.classList.add('rec');}
    if(o.del)$('cls-nd').onclick=function(){if(busy)return;if(!confirm('안내 없이 이 '+o.noun+'만 삭제할까요?'))return;busy=true;close();o.del();};
    if(o.bind)o.bind(box,function(){pnDone=false;draw();});
    $('cls-cl').onclick=function(){if(!R)return;try{navigator.clipboard.writeText(R.link).then(function(){toast('🔗 주소 복사됨');});}catch(e){prompt('주소',R.link);}};
    $('cls-sc').onclick=function(){if(R)window.open(R.long,'_blank');};
    // 💬 WhatsApp — 고객 번호 대화창으로 바로 (번호가 없으면 받는 사람 고르기)
    $('cls-wa').onclick=function(){if(busy||!R)return;
      var u='https://api.whatsapp.com/send?'+(waN?'phone='+waN+'&':'')+'text='+encodeURIComponent(R.msg);
      var w=window.open(u,'_blank');pnSend(true);
      // 새 창이 안 열려 이 화면에서 WhatsApp 으로 넘어가야 할 때는, 보낸 뒤 할 일(예약 취소·삭제 · 기록)을 다 끝낸 다음 넘어갑니다 (2026-12-14)
      //  — 먼저 넘어가 버리면 화면이 닫히면서 삭제가 중간에 끊겨, 안내는 나갔는데 예약은 「확정」으로 남았습니다
      var p=after('wa');if(!w){var go=function(){location.href=u;};p.then(go,go);}};
    // 💛 카카오톡 — 마이페이지 발송과 같게: 「고객명」을 복사해 두고(공유창 검색칸에 붙여넣기용) 그림 카드 공유창을 엽니다 (2026-12-07)
    //    고객명이 없거나 카카오 키가 없어 공유창이 안 열리면 → 전체 메시지를 복사 (손으로 붙여 보내기)
    $('cls-kk').onclick=function(){if(busy||!R)return;busy=true;
      var K=o.kk?o.kk(en):{},nm=String(KN||'').trim(),msg=noBold(R.msg);
      var cpMsg=function(){try{return navigator.clipboard.writeText(msg).then(function(){return true;},function(){return false;});}catch(e){return Promise.resolve(false);}};
      var go=function(ok){
        if(ok){toast(nm?'💛 「'+nm+'」 이름이 복사되었습니다 · 공유창 검색칸에 붙여넣으세요':'✓ 카카오톡 카드 · 메시지도 복사됨');pnSend(true);after('kk');return;}
        cpMsg().then(function(c){if(!c){busy=false;prompt('아래 문구를 복사해 주세요',msg);return;}
          toast('✓ 메시지 복사됨 · 카카오톡에 붙여넣기 하세요');pnSend(true);after('kk');});};
      if(nm){try{navigator.clipboard.writeText(nm).catch(function(){});}catch(_){}}
      if(typeof window.hhcKkCard==='function'){
        Promise.resolve(window.hhcKkCard({msg:R.msg,url:R.link,title:K.title,desc:K.desc,img:K.img,btn:K.btn,btn2:false,en:en,copy:!nm})).then(go,function(){go(false);});
      }else go(false);
    };
    $('cls-pn').onclick=function(){if(busy||!R||!pnN)return;
      if(!confirm('🔔 앱 알림으로 보낼까요? (휴대폰 '+pnN+'대)\n\n'+(en?'Happy Home Care':'해피홈케어')+'\n'+pnBody()))return;
      busy=true;pnSend(false).then(function(r){if(r&&r.ok&&r.sent)after('pn');else busy=false;});};
    $('cls-cp').onclick=function(){if(busy||!R)return;busy=true;
      try{navigator.clipboard.writeText(R.msg).then(function(){toast('✓ 메시지 복사됨 · 붙여넣기 하세요');after('cp');},function(){busy=false;prompt('복사가 안 됩니다. 아래 문구를 직접 복사해 주세요.',R.msg);});}
      catch(e){busy=false;prompt('복사가 안 됩니다. 아래 문구를 직접 복사해 주세요.',R.msg);}};
    var my=++seq;R=null;
    Promise.resolve(o.build(en)).then(function(r){if(my!==seq||!r||!r.msg)return;R=r;
      var pv=$('cls-pv');if(pv)pv.innerHTML=esc(r.msg).replace(/\*([^*\n]+)\*/g,'<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g,'<a>$1</a>');
      var lk=$('cls-lk');if(lk)lk.textContent=r.link;
      ['cls-wa','cls-kk','cls-cp','cls-sc'].forEach(function(i){var b=$(i);if(b)b.disabled=false;});
      var pb=$('cls-pn');if(pb){pb.disabled=!pnN;pb.title=pnN?'앱 알림 보내기 · 등록된 휴대폰 '+pnN+'대':'이 고객은 아직 마이페이지에서 앱 알림을 켜지 않았습니다';}
    }).catch(function(e){var pv=$('cls-pv');if(pv)pv.textContent='⚠️ 메시지를 만들지 못했습니다: '+(e&&e.message||e);});
  }
  draw();
  if(o.ch&&o.ch.get)Promise.resolve(o.ch.get()).then(function(r){chOk=!!(r&&r.ok);CH=r&&r.v||'';if(!busy&&document.getElementById('cls-ov'))draw();}).catch(function(){});
  if(o.push&&o.push.count)Promise.resolve(o.push.count()).then(function(n){pnN=+n||0;var pb=document.getElementById('cls-pn');if(pb&&R){pb.disabled=!pnN;pb.title=pnN?'앱 알림 보내기 · 등록된 휴대폰 '+pnN+'대':'이 고객은 아직 마이페이지에서 앱 알림을 켜지 않았습니다';}}).catch(function(){});
}
// 🗑 접수 정리 안내 창 — 보내기(WhatsApp · 카카오톡 · 앱 알림 · 복사) 하나를 누르면 그 건이 자동 삭제됩니다.
//   o.title · o.sub · o.noun('의뢰'|'예약') · o.en · o.phone · o.build(en) → {msg,link,long} · o.del() · o.push · o.toast
function clsSheet(o){
  var x={};for(var k in o)x[k]=o[k];
  //   o.cancel : (2026-12-21) 「삭제 이유」 고르기 칸 — 🗂 답변 없음(접수 정리) / 🙏 고객 요청 취소 · o.build(en,why) · o.del(via,why) 로 고른 값이 갑니다
  //   o.why : 'c' 면 처음부터 「🙏 고객 요청 취소」가 골라진 채로 열림 (⚖️ 최저청구 안내에 고객이 「취소」로 답한 의뢰 · 2026-12-27)
  var why=o.cancel&&o.why==='c'?'c':'',bk=o.noun==='예약';
  function lb(){return why==='c'?'🙏 '+o.noun+' 취소 안내':o.full?'📅 가능 일정 마감 안내':'🗂 접수 정리 안내';}
  function ht(){return '🗑 아래에서 보내기(WhatsApp · 카카오톡 · 앱 알림 · 복사)를 누르면 '+(why==='c'?'취소 안내':o.full?'마감 안내':'정리 안내')+'가 나가고 <b>이 '+o.noun+(o.noun==='의뢰'?'가':'이')+' 자동으로 삭제</b>됩니다. 삭제 후에도 고객 안내장은 열립니다.';}
  x.curLb=lb();x.hint=ht();
  x.kk=function(en){var K=clsKk(en,o.full,why,bk);return {title:K.t,desc:K.d,img:'og-closed'+(en?'-en':'')+'.jpg',btn:en?'View notice':'안내 보기'};};
  x.build=function(en){return o.build(en,why);};
  x.del=function(via){return o.del(via,why);};
  x.onSent=function(via){return o.del(via||'sent',why);};   // via = 보낸 방법 (안내 없이 삭제만 → 인자 없음)
  if(o.cancel){
    x.top=function(){return '<div class="lgx rsx"><span class="k">📝 삭제 이유</span><span class="rg">'+
      '<span data-why="" class="'+(why?'':'on')+'">'+(o.full?'📅 일정 마감':'🗂 답변 없음')+'</span><span data-why="c" class="'+(why==='c'?'on':'')+'">🙏 고객 요청 취소</span></span></div>';};
    x.bind=function(box,redraw){[].forEach.call(box.querySelectorAll('[data-why]'),function(b){b.onclick=function(){var v=b.getAttribute('data-why');if(v===why)return;why=v;x.curLb=lb();x.hint=ht();redraw();};});};
  }
  return sendSheet(x);
}
// ══ 📅 날짜 고르기 다시 안내 (2026-12-07) — 날짜 고르기 안내를 보냈는데 고르지 않은 고객에게 한 번 더 ══
//   o.name · o.en · o.items(줄 배열) · o.sd(처음 보낸 날 YYYY-MM-DD, 없으면 날짜 없이) · o.dl(마감일, 없으면 줄 없음) · o.link
function bkr(o){
  var en=!!o.en,nm=o.name||'',sd=clsD(o.sd,en);
  var il=(o.items||[]).filter(Boolean).join('\n');il=il?il+'\n':'';
  var dl='';
  if(o.dl){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(o.dl);if(m){var t=new Date(+m[1],+m[2]-1,+m[3]),w=CS_DOW[t.getDay()];
    dl=en?'⏰ Please choose by '+w[1]+', '+(+m[3])+' '+CS_MN[+m[2]-1]+'. After that, your request may be closed.\n'
          :'⏰ '+(+m[2])+'월 '+(+m[3])+'일('+w[0]+')까지 골라 주세요. 이후에는 접수가 정리될 수 있습니다.\n';}}
  return en
    ?(sHi(en,nm)+'\n\n📅 *A reminder to choose your visit date*\n'+(sd?'We are resending the date link we sent on '+sd+'.':'We are resending your date link.')+'\n'+il+
      '\n👉 Tap a date & time at the link — it only takes a minute.\n      If none of the dates work, just reply and we will find another.\n'+dl+'\n'+lk('📅 Choose a date',o.link)+'\n'+SIG)
    :(sHi(en,nm)+'\n\n📅 *방문 날짜를 아직 고르지 않으셨어요*\n'+(sd?sd+' 보내 드린 날짜 고르기 안내를 다시 보내 드립니다.':'날짜 고르기 안내를 다시 보내 드립니다.')+'\n'+il+
      '\n👉 링크에서 편하신 날짜·시간을 누르면 예약 신청이 끝납니다. (1분이면 충분해요)\n      맞는 날짜가 없으면 편하게 답장 주세요. 다른 날짜를 찾아 드릴게요.\n'+dl+'\n'+lk('📅 날짜 고르기',o.link)+'\n'+SIG);
}
function bkrKk(en){return {t:en?'Please choose your visit date':'방문 날짜를 골라 주세요',d:en?'You have not chosen a date yet. Tap below to pick one that suits you.':'아직 날짜를 고르지 않으셨어요. 아래 링크에서 편하신 날짜를 골라 주세요.'};}
var EDITS={},DRAFT=null,RAWN=0;
try{EDITS=JSON.parse(localStorage.getItem('hhc_msg_edits')||'{}')||{};}catch(_){EDITS={};}
function setEdits(d){EDITS=(d&&d.rules&&typeof d.rules==='object')?d.rules:{};try{localStorage.setItem('hhc_msg_edits',JSON.stringify(EDITS));}catch(_){}}
function getEdits(){return EDITS;}
function editKey(t,en){return String(t)+'|'+(en?'en':'ko');}
function nameTok(s,name){var nm=String(name||'').trim();return (nm.length>=2)?String(s).split(nm).join('{이름}'):String(s);}
function applyEdits(t,en,text,name){
  if(RAWN>0||text==null)return text;
  var k=editKey(t,en),rs=(DRAFT&&DRAFT.k===k)?DRAFT.rs:EDITS[k];
  if(!rs||!rs.length)return joinWrap(text);
  var map={},nm=String(name||'').trim();
  rs.forEach(function(r){if(r&&typeof r.o==='string')map[r.o]=r.n;});
  var out=[];
  String(text).split('\n').forEach(function(L){
    var T=nameTok(L,name);
    if(Object.prototype.hasOwnProperty.call(map,T)){var n=map[T];if(n==null)return;out.push(String(n).split('{이름}').join(nm));}
    else out.push(L);
  });
  return joinWrap(out.join('\n'));
}
// ══ 📆 일정 변경 안내 4종 (2026-12-21) — 예약관리(booking-admin)가 보내고, 메시지 관리실이 미리보기·문구 수정
//  mv  = 일정 변경 동의 요청 · mva = 고객 동의 → 변경 완료 · mvk = 고객 「기존 일정 유지」 답장 · mvo = 거둔 변경 요청 안내
//  날짜 d='YYYY-MM-DD' · 시간 t='15:30 전후|Around 15:30' (예약 칸 그대로) · link = 이미 짧게 만든 주소 · wp = 작업방문등록 주소(없으면 '')
function mvMd(d,en){var x=new Date(String(d||'')+'T00:00:00');if(isNaN(x))return String(d||'');
  return en?['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][x.getDay()]+', '+x.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][x.getMonth()]
    :(x.getMonth()+1)+'월 '+x.getDate()+'일('+'일월화수목금토'[x.getDay()]+')';}
function mvTm(t,en){var p=String(t||'').split('|');return en?(p[1]||p[0]||'').trim():(p[0]||'').trim();}
function mvDt(d,t,en){return mvMd(d,en)+(en?', ':' ')+mvTm(t,en);}
function mvWp(wp,en){return wp?'\n'+(en?'🪪 Work permit details':'🪪 작업방문등록 정보')+' 👉 '+wp:'';}
function mvNm(o){return o.name||(o.en?'Customer':'고객');}
function mvAsk(o){
  var en=!!o.en,nm=mvNm(o),S=o.slots||[],N='①②③④⑤⑥',one=S.length===1,link=o.link||'';
  var now=mvDt(o.now&&o.now.d,o.now&&o.now.t,en);
  var li=S.map(function(s,i){return (S.length>1?(N[i]||'•')+' ':'')+mvDt(s.d,s.t,en);}).join('\n');
  var msg=en
    ?'Hello, '+nm+' 😊\n\n📆 *Could we move your visit?*\nDue to our schedule, we would like to ask if your visit could be moved. We are sorry for the sudden request 🙏\n\nCurrent booking: '+now+'\n👉 *'+(one?'New date we can offer':'Dates we can offer')+'*\n'+li+'\n\nOpen the link, '+(one?'check the new date':'pick the date that suits you')+' and tap 「Agree to this date」 — your booking will be changed right away.\nIf it does not suit you, just tap 「Keep my current date」. If we do not hear from you, we will visit as originally booked.\n\n📆 '+(one?'Agree to the new date':'Pick a date & agree')+' 👉 '+link+'\n'+SIG
    :'안녕하세요, '+nm+' 고객님 😊\n\n📆 *방문 일정 변경을 여쭤봅니다*\n저희 사정으로 방문 일정을 옮겨도 괜찮으실지 여쭤봅니다. 갑작스럽게 부탁드려 죄송합니다 🙏\n\n지금 예약: '+now+'\n👉 *'+(one?'옮길 수 있는 일정':'옮길 수 있는 일정 (하나 골라 주세요)')+'*\n'+li+'\n\n링크에서 '+(one?'새 일정을 확인하고':'편하신 일정을 고르고')+' 「이 일정으로 변경에 동의」를 눌러 주시면 바로 변경됩니다.\n어려우시면 「기존 일정 유지할게요」를 눌러 주세요. 답이 없으셔도 기존 일정대로 방문드립니다.\n\n📆 '+(one?'새 일정 동의하기':'일정 고르기 · 동의')+' 👉 '+link+'\n'+SIG;
  return applyEdits('mv',en,msg,nm);
}
function mvDone(o){
  var en=!!o.en,nm=mvNm(o),f=o.from||{},to=o.to||{},link=o.link||'',wp=mvWp(o.wp,en),co=o.sorry!==false,dep=!!o.dep;
  var msg=en
    ?'Hello, '+nm+' 😊\n\n✅ *Your visit has been rescheduled*\nThank you for agreeing to the change. Your booking has been moved as below.\n'+(f.d?'Before: '+mvMd(f.d,true)+(f.t?', '+mvTm(f.t,true):'')+'\n':'')+'👉 *New visit: '+mvDt(to.d,to.t,true)+'*'+
      (co?'\n\nWe are sorry for the trouble of moving your visit at our request, and thank you for understanding 🙏':'')+(dep?'\n💰 Your booking deposit carries over to the new date — please see the notice.':'')+
      '\n\nWe look forward to seeing you on the new date.\n\n📄 View notice 👉 '+link+wp+'\n'+SIG
    :'안녕하세요, '+nm+' 고객님 😊\n\n✅ *방문 일정 변경 완료*\n일정 변경에 동의해 주셔서 감사합니다. 아래와 같이 방문 일정을 옮겼습니다.\n'+(f.d?'기존 일정: '+mvMd(f.d)+(mvTm(f.t)?' '+mvTm(f.t):'')+'\n':'')+'👉 *새 방문 일정: '+mvDt(to.d,to.t)+'*'+
      (co?'\n\n저희 사정으로 일정을 옮기게 되어 번거롭게 해 드려 죄송합니다. 너그럽게 이해해 주셔서 감사합니다 🙏':'')+(dep?'\n💰 예약보증금은 새 일정에 그대로 적용됩니다 — 안내에서 확인해 주세요.':'')+
      '\n\n새 일정에 맞춰 찾아뵙겠습니다.\n\n📄 안내 보기 👉 '+link+wp+'\n'+SIG;
  return applyEdits('mva',en,msg,nm);
}
function mvKept(o){
  var en=!!o.en,nm=mvNm(o),w=o.when||{},when=mvDt(w.d,w.t,en),link=o.link||'',wp=mvWp(o.wp,en);
  var msg=en
    ?'Hello, '+nm+' 😊\n\n✅ *Your visit stays as booked*\nThank you for your reply. As you asked, we have kept your original booking — nothing has changed.\n👉 *Visit: '+when+'*\n\nSorry for the trouble of asking about a change, and thank you for understanding 🙏\n\nWe will see you as planned.\n\n📄 View booking 👉 '+link+wp+'\n'+SIG
    :'안녕하세요, '+nm+' 고객님 😊\n\n✅ *기존 일정대로 방문드립니다*\n답변 주셔서 감사합니다. 말씀해 주신 대로 일정은 바꾸지 않고 그대로 두었습니다.\n👉 *방문 일정: '+when+'*\n\n일정 변경을 여쭤 번거롭게 해 드려 죄송합니다. 이해해 주셔서 감사합니다 🙏\n\n예정대로 찾아뵙겠습니다.\n\n📄 예약 보기 👉 '+link+wp+'\n'+SIG;
  return applyEdits('mvk',en,msg,nm);
}
function mvOff(o){
  var en=!!o.en,nm=mvNm(o),w=o.when||{},when=mvDt(w.d,w.t,en),link=o.link||'',wp=mvWp(o.wp,en);
  var msg=en
    ?'Hello, '+nm+' 😊\n\n✅ *Your visit stays as booked*\nWe have withdrawn our earlier request to move your visit. Your booking stays on the original date — there is no need to reply.\n👉 *Visit: '+when+'*\n\nSorry for the trouble of the sudden request, and thank you for your patience 🙏\n\nWe will see you as planned.\n\n📄 View booking 👉 '+link+wp+'\n'+SIG
    :'안녕하세요, '+nm+' 고객님 😊\n\n✅ *방문 일정은 그대로입니다*\n앞서 여쭤본 일정 변경 요청은 거둬들였습니다. 예약은 처음 일정 그대로이며, 따로 답하지 않으셔도 됩니다.\n👉 *방문 일정: '+when+'*\n\n갑작스럽게 여쭤 번거롭게 해 드려 죄송합니다. 기다려 주셔서 감사합니다 🙏\n\n예정대로 찾아뵙겠습니다.\n\n📄 예약 보기 👉 '+link+wp+'\n'+SIG;
  return applyEdits('mvo',en,msg,nm);
}
// 카카오 카드 제목 · 설명 (메시지 관리실 미리보기와 예약관리 발송 창이 같이 씀)
function mvKk(k,en,d,t){var w=mvDt(d,t,en);
  if(k==='mv')return {t:en?'Could we move your visit?':'방문 일정 변경 동의 요청',d:en?'Please open the link and pick a date, or keep your current one.':'링크에서 새 일정에 동의하거나 기존 일정 유지를 골라 주세요.',btn:en?'Pick a date':'일정 고르기'};
  if(k==='mva')return {t:en?'Your new visit date is set':'방문 일정 변경 완료',d:(en?'Thank you for agreeing. ':'동의해 주셔서 감사합니다. ')+w,btn:en?'View notice':'안내 보기'};
  if(k==='mvo')return {t:en?'Your visit stays as booked':'방문 일정은 그대로입니다',d:(en?'Change request withdrawn. ':'변경 요청을 거둬들였습니다. ')+w,btn:en?'Booking details':'예약 확인'};
  return {t:en?'Your visit stays as booked':'기존 일정대로 방문드립니다',d:(en?'Thank you for your reply. ':'답변 감사합니다. ')+w,btn:en?'Booking details':'예약 확인'};}
// ══ ⚖️ 최저청구금액 안내 (2026-12-27) — 의뢰관리(request-admin mc*)가 보내고, 고객은 /mincharge?r=의뢰ID 에서 「진행」·「취소」를 고름
//  o.name · o.en · o.amt(실 서비스 이용금액) · o.min(최저청구금액, 없으면 320) · o.items(품목 줄 배열) · o.link(짧은 주소) · 고친 줄 저장 키 'mc'
function mcRM(v){v=+v||0;return 'RM '+(Number.isInteger(v)?v.toLocaleString('en-US'):v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}));}
function mcAsk(o){
  var en=!!o.en,nm=mvNm(o),a=mcRM(o.amt),m=mcRM(o.min||320),il=(o.items||[]).filter(Boolean).join('\n'),link=o.link||'';
  var msg=en
    ?sHi(true,nm)+'\n\n⚖️ *Minimum charge notice*\nThe service amount for your request does not exceed our minimum charge, so we would like to check with you first.\n'+(il?il+'\n':'')+
      '\nActual service amount: '+a+'\n👉 *The minimum charge of '+m+' will be billed*\n\nWould you still like to go ahead? Please open the link and choose 「Proceed」 or 「Cancel」.\nOnce we have your answer, we will arrange your visit date.\n\n➕ *You are welcome to add more items or units*\nIf the total goes above '+m+', you will be billed the actual service amount. To add, open the link and tap 「Add items or units」.\n\n'+lk('⚖️ Proceed or cancel',link)+'\n'+SIG
    :sHi(false,nm)+'\n\n⚖️ *최저청구금액 안내*\n의뢰하신 품목의 이용금액이 최저청구금액 이하여서 미리 여쭤봅니다.\n'+(il?il+'\n':'')+
      '\n실 서비스 이용금액: '+a+'\n👉 *최저청구금액 '+m+'이 청구됩니다*\n\n그래도 의뢰를 진행하실까요? 링크에서 「진행」 또는 「취소」를 골라 주세요.\n답을 주시면 방문 일정을 잡아 드립니다.\n\n➕ *의뢰 품목 · 수량을 더 추가하셔도 됩니다*\n합계가 '+m+'을 넘으면 실제 이용금액으로 청구됩니다. 추가를 원하시면 링크에서 「품목 · 수량 추가하기」를 눌러 주세요.\n\n'+lk('⚖️ 진행 · 취소 고르기',link)+'\n'+SIG;
  return applyEdits('mc',en,msg,nm);
}
// 카카오 카드 제목 · 설명
function mcKk(en,amt,min){var a=mcRM(amt),m=mcRM(min||320);
  return {t:en?'Minimum charge notice':'최저청구금액 안내',d:en?'Service amount '+a+' · minimum charge '+m+' applies.\nPlease choose to proceed or cancel. You may also add more items or units.':'이용금액 '+a+' · 최저청구금액 '+m+' 청구\n진행하실지 취소하실지 골라 주세요. 품목 · 수량을 더 추가하셔도 됩니다.',btn:en?'Proceed or cancel':'진행 · 취소 고르기'};}
// ══ 🙏 회사 사정 방문 취소 · 사과 안내 (2026-12-28) — 예약관리 「📥 의뢰접수로 되돌리기 (회사 사정)」 뒤에 보냄 · 메시지 관리실 '일정 변경 안내' 묶음
//  새 날짜를 아직 모를 때 보내는 안내 — 날짜를 고르라는 말은 넣지 않음. 고객 화면은 /change?…&k=h
//  o.name · o.en · o.from{d,t}(취소된 일정, 없으면 줄 뺌) · o.dep(납부완료 보증금이 있으면 true) · o.link(짧은 주소) · 고친 줄 저장 키 'sry'
function sry(o){
  var en=!!o.en,nm=mvNm(o),f=o.from||{},link=o.link||'',w=f.d?mvMd(f.d,en)+(mvTm(f.t,en)?(en?', ':' ')+mvTm(f.t,en):''):'';
  var msg=en
    ?'Hello, '+nm+'\n\n🙏 *Visit cancelled · our apologies*\nDue to circumstances on our side, we are unable to visit on the date we promised. We sincerely apologise, and thank you for waiting for us.\n\n'+(w?'Cancelled visit: '+w+'\n\n':'')+
      '👉 *Your request is still with us*\nWe will let you know as soon as a new date is ready. There is no need to send a new request.\n'+(o.dep?'💰 Your booking deposit will be applied in full to the new date.\n':'')+
      '\n📄 View notice 👉 '+link+'\n'+SIG
    :'안녕하세요, '+nm+' 고객님\n\n🙏 *방문 일정 취소 · 사과 안내*\n저희 회사 사정으로 약속드린 날짜에 방문드리지 못하게 되었습니다. 기다려 주신 고객님께 진심으로 사과드립니다.\n\n'+(w?'취소된 일정: '+w+'\n\n':'')+
      '👉 *의뢰하신 내용은 그대로 접수되어 있습니다*\n새로 가능한 날짜가 정해지는 대로 안내드리겠습니다. 다시 신청하지 않으셔도 됩니다.\n'+(o.dep?'💰 예약보증금은 새 일정에 그대로 적용됩니다.\n':'')+
      '\n📄 안내 보기 👉 '+link+'\n'+SIG;
  return applyEdits('sry',en,msg,nm);
}
// 카카오 카드 제목 · 설명 (메시지 관리실 미리보기와 예약관리 발송 창이 같이 씀)
function sryKk(en){
  return {t:en?'Visit cancelled · our apologies':'방문 일정 취소 · 사과 안내',d:en?'Sorry, we cannot visit as planned.\nWe will send you a new date soon.':'회사 사정으로 방문드리지 못해 죄송합니다.\n새 날짜가 정해지면 안내드리겠습니다.',btn:en?'View notice':'안내 보기'};}
// ══ ✅ 설치 전 점검 · 고객 선택 확인 답장 (2027-01-02) — 고객 상세 · 점검보고서의 「확인」 · 「고객에게 답장」(hhc-pschoice.js reply)이 보냄
//  o.name · o.en · o.items(['· 작업 범위: …'] 선택 줄) · o.by('admin' · 'edit' = 고객이 직접 보낸 것이 아님 → 「보내 주신」 이라고 쓰지 않음) · o.link(보고서 짧은 주소) · 고친 줄 저장 키 'psr'
//  견적 날짜 · 금액은 약속하지 않음
function psr(o){
  var en=!!o.en,nm=mvNm(o),il=(o.items||[]).filter(Boolean).join('\n'),link=o.link||'';
  var msg=en
    ?sHi(true,nm)+'\n\n✅ *Installation method confirmed*\n'+(o.by?'We have confirmed the installation method below.':'We have confirmed the installation method you chose.')+'\n'+(il?il+'\n':'')+
      '\nWe will prepare your quotation and get back to you. Thank you.\n\n📄 View report 👉 '+link+'\n'+SIG
    :sHi(false,nm)+'\n\n✅ *설치 방식 확인 안내*\n'+(o.by?'설치 방식을 아래와 같이 확인했습니다.':'보내 주신 설치 방식 선택을 확인했습니다.')+'\n'+(il?il+'\n':'')+
      '\n견적서를 작성한 뒤 안내드리겠습니다.\n감사합니다.\n\n📄 보고서 보기 👉 '+link+'\n'+SIG;
  return applyEdits('psr',en,msg,nm);
}
// 카카오 카드 제목 · 설명 (메시지 관리실 미리보기와 발송 창이 같이 씀)
function psrKk(en){
  return {t:en?'Installation method confirmed':'설치 방식을 확인했습니다',d:en?'We will prepare your quotation and get back to you. Thank you.':'견적서를 작성한 뒤 안내드리겠습니다.\n감사합니다.',btn:en?'View report':'보고서 보기'};}
// 고치기 전 원래 문구 읽기 · 저장 전 미리보기
function raw(fn){RAWN++;try{return fn();}finally{RAWN--;}}
function setDraft(t,en,rs){DRAFT=rs?{k:editKey(t,en),rs:rs}:null;}
window.HHCMsg={
  BASE:BASE,SIG:SIG,ITEM_EN:ITEM_EN,
  toEn:toEn,trItemsEn:trItemsEn,sEnIt:sEnIt,rqIcon:rqIcon,rqItemLines2:rqItemLines2,
  bkcWhen:bkcWhen,sHi:sHi,wpLink:wpLink,myLink:myLink,
  noBold:noBold,whenOf:whenOf,lk:lk,
  rq:rq,rqKk:rqKk,bkqKk:bkqKk,bkc:bkc,bkcKk:bkcKk,itm:itm,itmKk:itmKk,cls:cls,clsKk:clsKk,clsUrl:clsUrl,clsSheet:clsSheet,sendSheet:sendSheet,bkr:bkr,bkrKk:bkrKk,
  vDT:vDT,visitMsg:visitMsg,visitMsg0:visitMsg0,
  mvMd:mvMd,mvTm:mvTm,mvDt:mvDt,mvAsk:mvAsk,mvDone:mvDone,mvKept:mvKept,mvOff:mvOff,mvKk:mvKk,
  mcRM:mcRM,mcAsk:mcAsk,mcKk:mcKk,
  sry:sry,sryKk:sryKk,
  psr:psr,psrKk:psrKk,waNum:clsWaNum,
  applyEdits:applyEdits,setEdits:setEdits,getEdits:getEdits,editKey:editKey,nameTok:nameTok,raw:raw,setDraft:setDraft,visitTail:visitTail,visitGoUrl:visitGoUrl,visitKk:visitKk,VISIT_VI:VISIT_VI
};
})();
