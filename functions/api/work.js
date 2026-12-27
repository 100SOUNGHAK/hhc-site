// ─────────────────────────────────────────────────────────────────────────────
// GET /api/work?k={직원 링크 열쇠}            → 직원용 작업일정 (work.html)  (2026-11-13)
// GET /api/work?manifest=1&k={열쇠}           → 홈 화면 설치용 manifest (열쇠가 붙은 주소로 열리게)
//
//  · 열쇠: settings/work_link.staff[] 의 직원별 key 중 하나 (관리자 앱 「직원 일정표」 탭에서 직원마다 만들고 바꿈)
//          settings/work_link.admin_key = 관리자 탭 전용 열쇠 → &d=YYYY-MM-DD(날짜 지정) · &raw=1(원본+편집 따로) 허용
//  · 관리자 편집(직원 화면 전용 덧씌우기): work_edits/{YYYY-MM-DD}
//      { edits:{작업ID:{hidden:true} | {time_s,time_e,place,unit,addr,items,lines}}, added:[{id,...}] }
//      → 원래 예약·스케줄·구글 캘린더는 건드리지 않음. 캘린더 동기화가 덮어써도 편집이 유지됨.
//  · 보여 주는 날짜 (말레이시아 시간):
//      20:00 ~ 다음 날 19:59  → 다음 날 일정  (자정 이후에는 「오늘」이 그날이 됨)
//      (2026-11-29 「준비 중(soon)」 없앰 — 내일 일정은 언제든 바로 보임 · 2026-11-29 넘어가는 시각 저녁 8시로 변경)
//  · 일정 규칙은 예전 「내일 일정 단체방 보내기」(sched-send.html, 2026-11-25 삭제)와 같다:
//      확정 예약(bookings, status=confirmed) + 일정(schedules, 예약 미러·휴일·✅완료 제외)
//  · 고객 전화번호 · 가격 · 내부 메모는 내려보내지 않는다. 시간 · 장소 · 동호수 · 품목 · 수량 · 주소 · 위치만.
//  · 📍 방문 위치 loc {lat,lng,name,addr,pid,src} (2026-11-16) — 직원 화면에서 누르면 구글맵 길 안내
//      우선순위: ① work_edits.locs[작업ID] (관리자가 이 일정에 직접 등록 · {off:true} = 이 일정은 위치 안 씀)
//               ② 예약에 저장된 위치 (bookings.customer_loc — 예약전환 때 고객 확정 위치가 담기거나 예약관리에서 등록)
//                  · 예전에 전환된 예약은 requests.loc 를 converted_booking_id 로 찾아 씀
//               ③ 고객관리에 등록한 고객 위치 (customers.loc — 연락처, 없으면 이름·별칭으로 찾음) (2026-11-16)
//               ④ settings/work_places.map[콘도명 키] (관리자가 「같은 콘도명이면 다음에도」로 저장한 위치)
//               (2026-12-23) 메모장 수리·커튼 재설치 일정도 예약형 일정처럼 ②③ 고객 위치를 씀 · ④는 제목 앞 「🛠」「🧺 커튼 재설치 ·」를 뗀 콘도명으로도 찾음
//  · 📎 첨부 사진 (2026-11-17) — work_edits/{날짜}.photos[작업ID] = [{id,url,t,w,h,name,path,tpath}]
//      워크퍼밋 등. 직원 화면에는 url(원본) · t(작은 그림) · w · h · name 만 보냄. Storage 주소만 허용.
//  · 📷 직원 현장 사진 (2026-11-24) — 직원이 일정마다 온도측정 · 세척 전 · 세척 후 사진을 올림(여러 직원 가능)
//      POST /api/work?k={열쇠}&op=up&job={작업ID}&date={날짜}&cat=temp|before|after|etc  (FormData f=사진 · t=작은 그림 · w · h · taken)
//      POST /api/work?k={열쇠}&op=cat&id={사진ID}&cat=…  — 본인 사진 구분 바꾸기 (가져가기 전만, 2026-11-26)
//      · etc = 🧾 기타 사진 (2026-11-25) — 점검·출장진단/수리·설치·세탁기/건조기·주방후드 보고서의 기타 사진 칸으로 가져감
//      POST /api/work?k={열쇠}&op=del&id={사진ID}   → 자기가 올린 사진만(관리자 열쇠는 전부)
//      GET  /api/work?k={관리자 열쇠}&img={사진ID}   → 사진 받기(관리자 보고서 화면이 가져오기에 씀 · 같은 주소라 막힘 없음)
//      자료: site_photos/{자동ID} {date,job,cat,url,path,t,tpath,w,h,by,bk,at,taken,del,cname,cphone,place,unit}
//      Storage: site_photos/{날짜}/{작업ID}/… — 올린 날부터 30일 뒤(del 날짜) 자동으로 지움(요청이 올 때 6시간에 한 번 정리)
//      직원 화면에는 url · t · cat · mine(내가 올린 것)만. 고객 연락처(cphone)는 관리자 화면에서 고객을 찾을 때만 씀.
//  · 👁 직원별 사진 보기 (2026-12-22) — settings/work_link.staff[].phown === true 인 직원은 본인이 올린 사진만
//      · 다른 직원 사진은 주소까지 아예 내려보내지 않고(장수만 siteo:{구분:장수}), 옮기기·지우기도 막음(not-yours)
//      · staff[].phby === true 인 직원은 전체 사진을 올린 직원 이름별로 묶어서 봄 → 사진마다 by(이름)를 함께 보냄 (phown 이 먼저)
//      · 값이 없으면 전체 보기(예전 그대로). 본인 = 같은 열쇠(bk) 또는 같은 직원 ID(sid, 열쇠를 바꿔도 이어짐)
//  · 📅 날짜 고르기 (2026-11-25): &day=-1|0|1 → 오늘(말레이시아) 기준 어제 · 오늘 · 내일 (직원 열쇠도 가능)
//      내일은 언제든 바로 보임(2026-11-29 준비 중 없앰). 응답에 today(오늘 날짜) · auto(자동으로 보여 주는 날짜)를 함께 보냄.
//  · 📍 출발·도착 위치 기록 (2026-11-28) — 직원이 「출발」·「도착」을 누른 순간의 위치와 시각
//      POST /api/work?k={열쇠}&op=track  (JSON {job,date,kind:'dep'|'arr',lat,lng,acc,dist})
//      · 버튼을 누를 때만 한 번 기록(계속 따라다니지 않음). 직원이 위치 허용을 안 하면 기록 없음(왓츠앱은 그대로)
//      · dist = 직원 휴대폰이 계산한 「방문 위치까지 거리(m)」 (방문 위치가 없으면 -1)
//      · kind='eta' (2026-12-01): 직원이 왓츠앱으로 보낸 도착 예정 {eta(ms),min,km} → 관리자 일정표에 「도착 예정 · N분 남음」
//      · t = 누른 시각(ms) · lag = 누른 뒤 몇 초 뒤의 위치인지 (2026-11-30: 왓츠앱에서 돌아온 뒤 보내는 경우)
//      자료: work_track/{자동ID} {date,job,kind,lat,lng,acc,dist,by,bk,at,del} — 90일 뒤 자동 삭제
//      관리자 &raw=1 응답에 track:{작업ID:[{kind,lat,lng,acc,dist,by,at}]} 로 내려감 (직원 화면에는 안 보냄)
//  · 속도 (2026-11-17): 열쇠 확인과 그날 일정 조회를 동시에, 의뢰 위치·고객 위치 조회도 동시에.
//      고객 위치 목록은 서버 인스턴스에 10분간 기억(고객 전체를 매번 훑지 않음).
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, queryEq, queryIn, listAll, createDoc, deleteDoc, patchDoc, json, fail, rateLimited, originAllowed, nn, pn } from './_lib/fs.js';
import { stgPut, stgGet, stgDel } from './_lib/stg.js';
import { sendAdminPush } from './_lib/push.js';   // 2026-12-12 📷 사진 다 올림 → 관리자 앱 알림

const MY_OFFSET = 8 * 60;   // UTC+8

function myNow(){ const n = new Date(); return new Date(n.getTime() + MY_OFFSET * 60000); }   // UTC 필드에 말레이시아 시각
function ymd(d){ return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }
function addDays(ds, n){ const d = new Date(ds + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return ymd(d); }

// 지금 보여 줄 날짜와 상태
function pickDay(){
  const now = myNow(), h = now.getUTCHours(), today = ymd(now);
  if (h >= 20) return { date: addDays(today, 1), mode: 'tomorrow' };
  return { date: today, mode: 'today' };
}
// 📅 어제 · 오늘 · 내일 고르기 (2026-11-25)
function pickOff(n){
  const now = myNow(), h = now.getUTCHours(), today = ymd(now);
  if (n === 1) return { date: addDays(today, 1), mode: 'tomorrow', sel: 1 };
  if (n === -1) return { date: addDays(today, -1), mode: 'yesterday', sel: -1 };
  return { date: today, mode: 'today', sel: 0 };
}

// 예약 시간 "14:00 전후|Around 14:00" → "14:00"
function bkTime(v){
  let t = String(v || '').trim(); if (!t) return '';
  if (t.indexOf('|') >= 0){ const a = t.split('|'); t = String(a[1] || a[0] || '').trim(); }
  const m = /(\d{1,2}):(\d{2})/.exec(t);
  return m ? String(m[1]).padStart(2, '0') + ':' + m[2] : '';
}

// ── 동호수 · 콘도명 ──
// "Arcoris A-23-05", "Verve Suites B-15-03", "#12-02", "Unit 23A-05" 등에서 동호수만 뽑는다
const UNIT_RE = /(?:#|unit\s*|no\.?\s*)?\b([A-Z]{1,2}\d{0,2}[A-Z]?-\d{1,3}[A-Z]?(?:-\d{1,3}[A-Z]?)?|\d{1,3}[A-Z]?-\d{1,3}[A-Z]?(?:-\d{1,3}[A-Z]?)?)\b/i;
function splitUnit(s){
  const str = String(s || '').trim(); if (!str) return { place: '', unit: '' };
  const m = UNIT_RE.exec(str);
  if (!m) return { place: str, unit: '' };
  const place = (str.slice(0, m.index) + ' ' + str.slice(m.index + m[0].length))
    .replace(/[,\s·—–-]+$/, '').replace(/^[,\s·—–-]+/, '').replace(/\s{2,}/g, ' ').trim();
  return { place, unit: m[1].toUpperCase() };
}
// 전화번호 · 금액이 든 줄은 직원 화면에 보내지 않는다
const PHONE_RE = /(\+?6?0\s?1\d[\d\s-]{6,})/;
const PRICE_RE = /(RM\s?\d|\d+\s?링깃|ringgit)/i;
function cleanLines(text){
  return String(text || '').split('\n').map(s => s.trim()).filter(Boolean)
    .filter(l => !PHONE_RE.test(l) && !PRICE_RE.test(l))
    .map(l => l.replace(/^[📍🏠🔧📝]\s*/u, ''));
}

// ── 품목 ──
// 예약관리(booking-admin PK_CATS)와 같은 분류. 구조 데이터가 없으면 표시 문자열을 거꾸로 읽는다.
const CAT_BY_KO = { '에어컨(가정용)':'ac_home','에어컨(매장용)':'ac_shop','세탁기':'washer','매트리스':'mattress','쇼파':'sofa','커튼':'curtain',
  '건조기':'dryer','주방후드':'hood','냉장고':'fridge','공기청정기':'purifier','실링팬':'fan','식탁의자':'chair','카페트':'carpet','기타서비스':'etc' };
function parseStruct(raw){
  if (!raw) return null;
  try{
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(arr) || !arr.length) return null;
    const out = arr.map(it => ({ catId: String(it.catId || 'etc'), grpKo: it.grpKo || null, svcKo: it.svcKo || null,
      free: !!it.free, text: it.free ? String(it.text || '') : '', qty: Math.max(1, parseInt(it.qty, 10) || 1) }))
      .filter(it => it.free ? it.text : (it.svcKo || it.grpKo));
    return out.length ? out : null;
  }catch(e){ return null; }
}
// "에어컨(가정용)(2대/벽걸이형 · 기본세척), 세탁기(1대/드럼세탁기)"
function parseText(s){
  const out = []; if (!s) return out;
  const re = /(.+?)\((\d+)\s*(?:대|units?\(s\)|units?)\s*\/\s*([^)]*)\)(?:\s*,\s*|\s*$)/g; let m;
  while ((m = re.exec(s)) !== null){
    const name = m[1].trim(), qty = parseInt(m[2], 10) || 1, svcPart = m[3].trim();
    const cat = CAT_BY_KO[name];
    if (!cat || cat === 'etc' || svcPart === '기타서비스'){ out.push({ catId: 'etc', free: true, text: name, qty }); continue; }
    const sep = svcPart.indexOf(' · ');
    out.push({ catId: cat, grpKo: sep >= 0 ? svcPart.slice(0, sep) : null, svcKo: sep >= 0 ? svcPart.slice(sep + 3) : svcPart, free: false, text: '', qty });
  }
  if (!out.length && String(s).trim()) out.push({ catId: 'etc', free: true, text: String(s).trim(), qty: 1 });
  return out;
}
function itemsOf(o){ return parseStruct(o.booking_items_struct) || parseStruct(o.prefill_items_struct) || parseText(o.booking_items || ''); }

// 예약 · 예약형 일정 → 직원 화면 한 줄
function fromBooking(id, b){
  const nameSp = splitUnit(b.customer_name || ''), addrSp = splitUnit(b.customer_address || '');
  const place = nameSp.place || addrSp.place.split(',')[0].trim() || '—';
  return { id, time_s: bkTime(b.booking_time) || String(b.time_s || ''), time_e: String(b.time_e || ''),
    place, unit: nameSp.unit || addrSp.unit, addr: String(b.customer_address || '').trim(), items: itemsOf(b), lines: [] };
}
// 구글 캘린더에서 넘어온 일정 · 직접 적은 일정 → 제목이 장소, 메모는 그대로(전화·금액 줄 제외)
function fromSchedule(id, s){
  let title = String(s.title || '').replace(/^✅\s*/, '').trim();
  { // 「콘도명 (콘도명)」 중복 제목은 한 번만
    const m = title.match(/^(.*?)\s*\(([^()]+)\)\s*$/), n = x => x.toLowerCase().replace(/\s+/g, ' ').trim();
    if (m && n(m[1]).endsWith(n(m[2]))) title = m[1].trim();
  }
  const raw = String(s.memo || '').split('\n').map(x => x.trim());
  const pin = raw.find(l => l.indexOf('📍') === 0);
  const addr = String(s.address || (pin ? pin.replace('📍', '').trim() : '')).trim();
  const sp = splitUnit(title), asp = splitUnit(addr);
  const lines = cleanLines(raw.filter(l => l !== pin).join('\n'));
  return { id, time_s: String(s.time_s || ''), time_e: String(s.time_e || ''), place: sp.place || title || '—', unit: sp.unit || asp.unit,
    addr, items: [], lines, done: /^✅/.test(String(s.title || '')) };
}

// 관리자가 고친 값 → 직원 화면에 보낼 모양만 남김
function clean(j){
  const items = Array.isArray(j.items) ? j.items.map(it => ({ catId: String(it.catId || 'etc'), grpKo: it.grpKo || null, svcKo: it.svcKo || null,
    free: !!it.free, text: it.free ? String(it.text || '') : '', qty: Math.max(1, parseInt(it.qty, 10) || 1) })) : [];
  const lines = cleanLines(Array.isArray(j.lines) ? j.lines.map(String).join('\n') : (j.lines || ''));   // 관리자가 적은 메모도 전화번호·금액 줄은 빼기
  return { id: String(j.id), time_s: String(j.time_s || ''), time_e: String(j.time_e || ''), place: String(j.place || '—'),
    unit: String(j.unit || ''), addr: String(j.addr || ''), items, lines, done: !!j.done };
}

// ── 📍 방문 위치 ──
// 콘도명 → 저장 위치 키 (work-admin.html placeKey 와 같은 규칙)
function placeKey(s){ return String(s || '').toUpperCase().replace(/[^A-Z0-9가-힣]/g, '').slice(0, 60); }
// 메모장 일정 제목의 앞머리 표시(「🛠」·「🧺 커튼 재설치 ·」)를 뗀 콘도명 (2026-12-23)
//   ⚠ 같은 규칙 4곳: functions/api/work.js · customer-admin.html(lmBare) · work-admin.html · work.html — 고치면 함께 고칠 것
function barePlace(s){ return String(s || '').replace(/^\s*(?:🛠\uFE0F?|🧺\s*커튼 재설치)\s*(?:·\s*)?/u, '').trim(); }
// 고객이 연결된 일정(예약 미러 제외): 예약형 · 메모장 수리·커튼 재설치 → 고객 위치를 씀 (schedule.html sxLoc 과 같은 규칙)
function custJob(s){ return !!(s && !s.booking_id && (s.type === 'reserve' || s.type === 'repair' || s.memo_id)); }
// 🧺 같은 고객 · 같은 시간의 「수리·커튼 재설치」와 「예약」은 직원 화면에서 한 건으로 (2026-12-27) → {수리 일정ID: 예약 작업ID}
//   원본은 그대로. 관리자가 수리 일정을 따로 고쳤거나(edits) 예약을 숨겼으면 묶지 않고 따로 보임 (work-admin.html foldOn 과 같은 규칙)
//   ⚠ 같은 규칙 4곳: schedule.html(sxFold) · schedule-widget.html · schedule-list-widget.html · functions/api/work.js — 고치면 함께 고칠 것 (구글 캘린더 worker.js 는 묶지 않고 따로 넣음)
function sameCust(a, b){
  const ph = p => { const d = pn(p).replace(/^82/, '').replace(/^0+/, ''); return d.length >= 7 ? d : ''; };
  const nm = x => String(x.customer_name || (x.type === 'reserve' ? String(x.title || '').split(' — ')[0] : '')).toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  const pa = ph(a.customer_phone), pb = ph(b.customer_phone); if (pa && pa === pb) return true;
  const na = nm(a), nb = nm(b); if (!na || na !== nb) return false;
  return !(pa && pb) || /\d/.test(na);
}
function foldMap(bRows, sRows){
  const live = (sRows || []).filter(s => s && !s.booking_id && !/^✅/.test(String(s.title || '')));
  const hosts = (bRows || []).filter(b => b && b.status === 'confirmed').map(b => ({ id: 'bk_' + b.__id, tm: bkTime(b.booking_time) || bkTime(b.time_s), o: b }))
    .concat(live.filter(s => s.type === 'reserve').map(s => ({ id: s.__id, tm: bkTime(s.booking_time) || bkTime(s.time_s), o: s })));
  const m = {};
  for (const r of live){ if (r.type !== 'repair') continue; const tm = bkTime(r.time_s); if (!tm) continue;
    const h = hosts.find(x => x.tm === tm && sameCust(x.o, r)); if (h) m[r.__id] = h.id; }
  return m;
}
function cleanLoc(l, src){
  if (!l || typeof l !== 'object') return null;
  const lat = Number(l.lat), lng = Number(l.lng);
  if (!isFinite(lat) || !isFinite(lng) || lat < 0.8 || lat > 7.6 || lng < 99.5 || lng > 119.5) return null;
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6, name: String(l.name || '').slice(0, 120),
    addr: String(l.addr || '').slice(0, 300), pid: String(l.pid || '').slice(0, 300), src };
}

// ── 📎 첨부 사진 (워크퍼밋 등) ── Firebase Storage 다운로드 주소만 통과
const PHOTO_OK = /^https:\/\/firebasestorage\.googleapis\.com\//;
function cleanPhotos(a){
  if (!Array.isArray(a)) return [];
  return a.filter(p => p && PHOTO_OK.test(String(p.url || ''))).slice(0, 12).map(p => ({
    id: String(p.id || '').slice(0, 40), url: String(p.url), t: PHOTO_OK.test(String(p.t || '')) ? String(p.t) : String(p.url),
    w: Math.max(0, parseInt(p.w, 10) || 0), h: Math.max(0, parseInt(p.h, 10) || 0), name: String(p.name || '').slice(0, 60) }));
}

// ── 고객 위치 목록 (연락처 · 이름/별칭 → 위치) — 인스턴스에 10분 기억 ──
let _cidx = null, _cidxAt = 0, _cidxP = null;
// 📨 고객 안내 직접 보내기 (2026-12-04) — 「고객 안내」를 켠 직원 링크(공용 링크·Alex)에만 고객 이름·연락처·언어·연락 경로를 내려줌
//   · 다른 직원 링크에는 지금처럼 고객 연락처를 내려보내지 않음
//   · 연락 경로(ch: K=카카오톡, W=왓츠앱)는 고객관리 customers.ch, 언어는 예약 customer_lang
let _chIdx = null, _chIdxAt = 0;
async function custChIndex(env){   // 고객관리 연락 경로 = customers.ca_ch (W 왓츠앱 · K 카카오톡 · O 기타) — 2026-12-04 고침(예전에 ch 를 읽어 반영 안 됨)
  if (_chIdx && Date.now() - _chIdxAt < 2 * 60e3) return _chIdx;   // 고객관리에서 바꾸면 최대 2분 뒤 반영
  const cs = await listAll(env, 'customers', 300, ['phone', 'name', 'aliases', 'ca_ch', 'my_auth_at', 'my_inst_at']).catch(() => []);
  const byP = {}, byN = {};
  for (const c of cs){
    const v = String(c && c.ca_ch || '').toUpperCase(), o = { ch: (v === 'K' || v === 'W') ? v : '', phone: String(c && c.phone || ''), name: String(c && c.name || '').trim(),
      id: String(c && c.__id || ''), ma: !!(c && c.my_auth_at), mi: !!(c && c.my_inst_at) };   // 📲 마이페이지 설치 도와주기용 (2026-12-13)
    const p = pn(o.phone); if (p.length >= 6 && !byP[p]) byP[p] = o;
    [c && c.name].concat(Array.isArray(c && c.aliases) ? c.aliases : []).forEach(a => { const k = nn(a); if (k && !byN[k]) byN[k] = o; });
  }
  _chIdx = { byP, byN }; _chIdxAt = Date.now(); return _chIdx;
}
function waNum(raw){   // customer-admin.html hhcWaNum 과 같은 규칙 (말레이시아 기본 · 한국 010 · +국가번호)
  const s0 = String(raw == null ? '' : raw).trim(); let d = s0.replace(/[^0-9]/g, '');
  if (!d) return '';
  if (/^\+/.test(s0)) return d.length >= 8 ? d : '';
  if (/^00/.test(d)){ d = d.replace(/^00/, ''); return d.length >= 8 ? d : ''; }
  if (/^010\d{8}$/.test(d)) return '82' + d.slice(1);
  if (/^8210\d{8}$/.test(d)) return d;
  if (d.indexOf('60') === 0) return d.length >= 8 ? d : '';
  d = d.replace(/^0+/, ''); return d.length >= 6 ? '60' + d : '';
}
async function custLocIndex(env){
  if (_cidx && Date.now() - _cidxAt < 10 * 60e3) return _cidx;
  if (_cidxP) return _cidxP;
  _cidxP = (async () => {
    const cs = await listAll(env, 'customers', 300, ['phone', 'name', 'aliases', 'loc']);
    const byP = {}, byN = {};
    for (const c of cs){
      const l = cleanLoc(c && c.loc, 'cust'); if (!l) continue;
      const p = pn(c.phone); if (p.length >= 6 && !byP[p]) byP[p] = l;
      [c.name].concat(Array.isArray(c.aliases) ? c.aliases : []).forEach(a => { const k = nn(a); if (k && !byN[k]) byN[k] = l; });
    }
    _cidx = { byP, byN }; _cidxAt = Date.now(); return _cidx;
  })();
  try{ return await _cidxP; } finally { _cidxP = null; }
}

// ── 📷 직원 현장 사진 ──
const SITE_CATS = ['temp', 'before', 'after', 'etc'];   // etc = 🧾 기타 사진 (2026-11-25)
const KEEP_DAYS = 30;
const TRACK_DAYS = 90;   // 📍 출발·도착 위치 기록 보관 기간 (2026-11-28)
async function keyHash(k){ const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hhc-site|' + k)); return Array.from(new Uint8Array(d)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join(''); }
function isMine(p, bk, sid){ return !!((bk && p.bk === bk) || (sid && p.sid === sid)); }
function siteOut(p, bk, sid){ return { id: p.__id, cat: String(p.cat || ''), url: String(p.url || ''), t: String(p.t || p.url || ''), by: String(p.by || ''), at: String(p.at || ''), mine: isMine(p, bk, sid) }; }
function siteByJob(rows, bk, sid){
  const m = {};
  for (const p of (rows || [])){ if (!p || !p.job || !PHOTO_OK.test(String(p.url || ''))) continue; (m[p.job] = m[p.job] || []).push(siteOut(p, bk, sid)); }
  for (const k in m) m[k].sort((a, b) => a.at.localeCompare(b.at));
  return m;
}
// 30일 지난 사진 정리 — 인스턴스마다 6시간에 한 번, 최근 10일치 「지울 날」만 훑음
let _cleanAt = 0;
async function cleanup(env){
  if (Date.now() - _cleanAt < 6 * 3600e3) return; _cleanAt = Date.now();
  const today = ymd(myNow());
  for (let i = 0; i <= 10; i++){
    const rows = await queryEq(env, 'site_photos', 'del', addDays(today, -i), 200).catch(() => []);
    for (const p of rows){
      await Promise.all([stgDel(env, p.path), stgDel(env, p.tpath)]).catch(() => {});
      await deleteDoc(env, 'site_photos', p.__id).catch(() => {});
    }
    const tr = await queryEq(env, 'work_track', 'del', addDays(today, -i), 200).catch(() => []);
    for (const t of tr) await deleteDoc(env, 'work_track', t.__id).catch(() => {});
  }
}
function trackByJob(rows){
  const m = {};
  for (const t of (rows || [])){
    if (!t || !t.job || (t.kind !== 'dep' && t.kind !== 'arr' && t.kind !== 'eta')) continue;
    const o = { kind: t.kind, lat: +t.lat, lng: +t.lng, acc: +t.acc || 0, dist: (t.dist === undefined || t.dist === null) ? -1 : +t.dist, lag: +t.lag || 0, by: String(t.by || ''), at: String(t.at || '') };
    if (t.kind === 'eta'){ o.eta = String(t.eta || ''); o.min = +t.min || 0; o.km = +t.km || 0; }   // ⏱ 도착 예정 (2026-12-01)
    (m[t.job] = m[t.job] || []).push(o);
  }
  for (const k in m) m[k].sort((a, b) => a.at.localeCompare(b.at));
  return m;
}
// 사진을 올린 일정의 고객 · 장소 (관리자 보고서 화면에서 고객을 찾는 데 씀)
async function jobInfo(env, date, job){
  if (job.indexOf('bk_') === 0){
    const b = await getDoc(env, 'bookings', job.slice(3));
    if (!b || b.status !== 'confirmed' || b.booking_date !== date) return null;
    const j = fromBooking(job, b);
    return { cname: String(b.customer_name || ''), cphone: String(b.customer_phone || ''), place: j.place, unit: j.unit };
  }
  const s = await getDoc(env, 'schedules', job).catch(() => null);
  if (s && s.date === date){
    const j = s.type === 'reserve' ? fromBooking(job, s) : fromSchedule(job, s);
    return { cname: String(s.customer_name || s.title || '').replace(/^✅\s*/, ''), cphone: String(s.customer_phone || ''), place: j.place, unit: j.unit };
  }
  const ed = await getDoc(env, 'work_edits', date);
  const a = ed && Array.isArray(ed.added) ? ed.added.find(x => x && String(x.id) === job) : null;
  if (a) return { cname: String(a.place || ''), cphone: '', place: String(a.place || ''), unit: String(a.unit || '') };
  return null;
}
async function staffOf(env, k){
  const st = await getDoc(env, 'settings', 'work_link');
  if (!st) return null;
  if (st.admin_key && st.admin_key === k) return { admin: true, name: '관리자' };
  const s = (Array.isArray(st.staff) ? st.staff : []).find(x => x && x.key === k && x.off !== true);
  return s ? { admin: false, name: String(s.name || ''), sid: String(s.id || ''), own: s.phown === true } : null;
}
const IMG_OK = /^image\/(jpeg|png|webp)$/;

export async function onRequestPost(context){
  const { request, env } = context;
  const q = new URL(request.url).searchParams;
  const k = String(q.get('k') || '').trim().slice(0, 80), op = q.get('op');
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'work-up', 90)) return fail('too many requests', 429);
  if (!k) return fail('no-key', 403);
  try{
    const who = await staffOf(env, k);
    if (!who) return fail('bad-key', 403);
    const bk = await keyHash(k);
    if (op === 'del'){
      const id = String(q.get('id') || '').slice(0, 60);
      const p = await getDoc(env, 'site_photos', id);
      if (!p) return json({ ok: true, gone: true });
      // 2026-11-30: 다른 직원이 올린 사진도 지울 수 있게 (예전: 본인 사진만) · 2026-12-22: 「본인 사진만」 직원은 본인 것만
      if (who.own && !isMine(p, bk, who.sid)) return fail('not-yours', 403);
      await Promise.all([stgDel(env, p.path), stgDel(env, p.tpath)]).catch(() => {});
      await deleteDoc(env, 'site_photos', id);
      return json({ ok: true });
    }
    if (op === 'cat'){                                   // 📷 구분 바꾸기 — 2026-11-30부터 같은 일정의 모든 직원 사진
      const id = String(q.get('id') || '').slice(0, 60), cat = String(q.get('cat') || '');
      if (SITE_CATS.indexOf(cat) < 0) return fail('bad-input');
      const p = await getDoc(env, 'site_photos', id);
      if (!p) return fail('gone', 404);
      // 2026-11-30: 다른 직원이 올린 사진도 옮길 수 있게 (예전: 본인 사진만) · 2026-12-22: 「본인 사진만」 직원은 본인 것만
      if (who.own && !isMine(p, bk, who.sid)) return fail('not-yours', 403);
      if (p.imported_at) return fail('imported', 409);   // 이미 보고서에 가져간 사진은 그대로
      await patchDoc(env, 'site_photos', id, { cat, cat_by: who.name, cat_at: new Date().toISOString() });
      return json({ ok: true, cat });
    }
    if (op === 'track'){                                 // 📍 출발·도착 위치 한 번 기록 (2026-11-28)
      let b = null; try{ b = await request.json(); }catch(e){}
      if (!b) return fail('bad-input');
      const job = String(b.job || '').slice(0, 80), date = String(b.date || ''), kind = String(b.kind || '');
      const lat = +b.lat, lng = +b.lng;
      if (!job || !/^[A-Za-z0-9_-]+$/.test(job) || (kind !== 'dep' && kind !== 'arr' && kind !== 'eta') || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('bad-input');
      if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return fail('bad-loc');
      const tdy = ymd(myNow());
      if (!who.admin && date !== tdy && date !== addDays(tdy, -1) && date !== addDays(tdy, 1)) return fail('bad-date', 403);
      const dist = isFinite(+b.dist) && +b.dist >= 0 ? Math.round(+b.dist) : -1;
      // 2026-11-30: 누른 시각(t)을 따로 받음 — 왓츠앱에서 돌아온 뒤에 보내도 누른 시각으로 기록. lag = 누른 뒤 몇 초 뒤 위치인지
      const nowMs = Date.now(), tc = +b.t;
      const atMs = isFinite(tc) && tc > nowMs - 26 * 3600e3 && tc < nowMs + 5 * 60e3 ? tc : nowMs;
      const lag = isFinite(+b.lag) && +b.lag > 0 ? Math.min(86400, Math.round(+b.lag)) : 0;
      const rec = { date, job, kind, lat: +lat.toFixed(6), lng: +lng.toFixed(6), acc: Math.max(0, Math.round(+b.acc || 0)), dist, lag,
        by: who.name, bk, at: new Date(atMs).toISOString(), sent: new Date(nowMs).toISOString(), del: addDays(tdy, TRACK_DAYS) };
      if (kind === 'eta'){   // ⏱ 직원이 보낸 도착 예정 (출발 알림·도착예상 버튼) — 2026-12-01
        const em = +b.eta, mn = Math.round(+b.min || 0);
        if (!isFinite(em) || em < nowMs - 6 * 3600e3 || em > nowMs + 12 * 3600e3 || mn <= 0 || mn > 600) return fail('bad-eta');
        rec.eta = new Date(em).toISOString(); rec.min = mn; rec.km = Math.max(0, Math.round((+b.km || 0) * 10) / 10);
      }
      await createDoc(env, 'work_track', rec);
      return json({ ok: true });
    }
    if (op === 'phdone'){                                // 📷 직원 「사진 다 올렸어요」 → 관리자 앱 알림 · 누르면 그 일정 보고서 작성 (2026-12-12)
      const job = String(q.get('job') || '').slice(0, 80), date = String(q.get('date') || '');
      if (!job || !/^[A-Za-z0-9_-]+$/.test(job) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('bad-input');
      const ph = ((await queryEq(env, 'site_photos', 'job', job, 300).catch(() => [])) || []).filter(p => p && p.date === date && PHOTO_OK.test(String(p.url || '')));
      if (!ph.length) return fail('no-photos', 404);
      const mid = 'phdone-' + date + '-' + job;                 // 같은 일정은 10분에 한 번만
      const prev = await getDoc(env, 'work_move', mid).catch(() => null);
      if (prev && Date.now() - (Date.parse(prev.at || '') || 0) < 10 * 60e3) return json({ ok: true, again: true });
      await patchDoc(env, 'work_move', mid, { at: new Date().toISOString(), by: who.name }).catch(() => {});
      const c = { temp: 0, before: 0, after: 0, etc: 0 }; ph.forEach(p => { if (c[p.cat] != null) c[p.cat]++; });
      const p0 = ph[0], where = (String(p0.place || '') + (p0.unit ? ' ' + p0.unit : '')).trim() || String(p0.cname || '');
      const title = '📷 ' + (who.name || '직원') + ' — 현장 사진 다 올림';
      const body = (where ? where + ' · ' : '') + '온도 ' + c.temp + ' · 세척 전 ' + c.before + ' · 후 ' + c.after + ' · 작업과정 ' + c.etc + ' — 눌러서 보고서 쓰기';
      const url = '/inspect-admin.html?rjob=' + encodeURIComponent(job) + '&rdate=' + date + '&rname=' + encodeURIComponent(String(p0.cname || '').slice(0, 80)) + '&rphone=' + encodeURIComponent(String(p0.cphone || '').slice(0, 30));
      const r = await sendAdminPush(env, 'request', { title, body, url, tab: 'move' }).catch(() => ({ ok: false }));
      if (!(r && r.ok)) await patchDoc(env, 'work_move', mid, { at: '' }).catch(() => {});   // 못 보냈으면 다시 누를 수 있게
      return json({ ok: !!(r && r.ok), sent: r && r.sent, n: ph.length });
    }
    if (op !== 'up') return fail('bad-op');
    const job = String(q.get('job') || '').slice(0, 80), date = String(q.get('date') || ''), cat = String(q.get('cat') || '');
    if (!job || !/^[A-Za-z0-9_-]+$/.test(job) || SITE_CATS.indexOf(cat) < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('bad-input');
    // 직원은 지금 화면에 보이는 날 또는 그 전날 · 📅 어제~내일 (2026-11-25: 날짜 고르기와 같은 범위)
    const auto = pickDay(), tdy = ymd(myNow());
    // 2026-11-30: 인터넷이 안 돼 휴대폰에 보관했다가 늦게 올라오는 사진 — 3일 전 일정까지 받음
    if (!who.admin && date !== auto.date && date !== addDays(auto.date, -1) && !(date >= addDays(tdy, -3) && date <= addDays(tdy, 1))) return fail('bad-date', 403);
    // 같은 사진 두 번 저장 막기 — 올라갔는데 답을 못 받아 휴대폰이 다시 보낸 경우 (휴대폰이 붙인 사진 번호 cid)
    const cid = /^u[a-z0-9]{4,24}$/.test(String(q.get('cid') || '')) ? String(q.get('cid')) : '';
    if (cid){
      const hit = await queryEq(env, 'site_photos', 'cid', cid, 1).catch(() => []);
      if (hit && hit[0] && hit[0].job === job) return json({ ok: true, again: true, photo: siteOut(hit[0], bk, who.sid) });
    }
    const fd = await request.formData();
    const f = fd.get('f'), t = fd.get('t');
    if (!f || typeof f === 'string' || !IMG_OK.test(f.type || '') || f.size > 6 * 1048576) return fail('bad-photo');
    const info = await jobInfo(env, date, job);
    if (!info) return fail('no-job', 404);
    const stamp = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const dir = 'site_photos/' + date + '/' + job + '/' + cat + '-' + stamp;
    const url = await stgPut(env, dir + '.jpg', await f.arrayBuffer(), f.type);
    let turl = '', tpath = '';
    if (t && typeof t !== 'string' && IMG_OK.test(t.type || '') && t.size < 600 * 1024){
      tpath = dir + '-t.jpg'; turl = await stgPut(env, tpath, await t.arrayBuffer(), t.type).catch(() => { tpath = ''; return ''; });
    }
    const taken = parseInt(fd.get('taken'), 10) || 0;
    const rec = { date, job, cat, url, path: dir + '.jpg', t: turl, tpath, w: Math.max(0, parseInt(fd.get('w'), 10) || 0), h: Math.max(0, parseInt(fd.get('h'), 10) || 0),
      by: who.name, bk, sid: who.sid || '', cid, at: new Date().toISOString(), taken: taken > 0 ? new Date(taken).toISOString() : '', del: addDays(ymd(myNow()), KEEP_DAYS),
      cname: info.cname.slice(0, 120), cphone: info.cphone.slice(0, 40), place: info.place.slice(0, 120), unit: info.unit.slice(0, 40) };
    const d = await createDoc(env, 'site_photos', rec);
    if (context.waitUntil) context.waitUntil(cleanup(env).catch(() => {}));
    return json({ ok: true, photo: siteOut(Object.assign({}, rec, { __id: d && d.__id }), bk, who.sid) });
  }catch(e){
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}

// 설치용 manifest
function manifest(k){
  const q = k ? '?k=' + encodeURIComponent(k) : '';
  return new Response(JSON.stringify({
    name: 'HHC Work Schedule', short_name: 'HHC Jobs', id: '/work', start_url: '/work' + q, scope: '/work',
    display: 'standalone', background_color: '#F6F8FC', theme_color: '#0E2350',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }]
  }), { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-store' } });
}

export async function onRequestGet(context){
  const { request, env } = context;
  const q = new URL(request.url).searchParams;
  const k = String(q.get('k') || '').trim().slice(0, 80);
  if (q.get('manifest')) return manifest(/^[A-Za-z0-9_-]{8,80}$/.test(k) ? k : '');
  if (rateLimited(request, 'work', 60)) return fail('too many requests', 429);
  if (!k) return fail('no-key', 403);
  if (q.get('img')){ // 📷 현장 사진 받기 — 관리자 열쇠만
    try{
      const who = await staffOf(env, k);
      if (!who || !who.admin) return fail('bad-key', 403);
      const p = await getDoc(env, 'site_photos', String(q.get('img')).slice(0, 60));
      if (!p) return fail('gone', 404);
      const r = await stgGet(env, q.get('t') && p.tpath ? p.tpath : p.path);
      return new Response(r.body, { headers: { 'content-type': r.headers.get('content-type') || 'image/jpeg', 'cache-control': 'private, max-age=3600' } });
    }catch(e){ return fail('server-error', 500); }
  }
  try{
    // 열쇠 확인(settings/work_link)과 그날 일정 조회를 한꺼번에 시작 — 왕복 한 번을 줄임
    const dq = String(q.get('d') || '');
    const pick = /^\d{4}-\d{2}-\d{2}$/.test(dq) ? { date: dq, mode: 'pick' } : null;
    const dn = String(q.get('day') || '');
    const auto0 = pickDay();
    const auto = /^(-1|0|1)$/.test(dn) ? pickOff(parseInt(dn, 10)) : auto0;
    const ext = { today: ymd(myNow()), auto: auto0.date };
    const wantRaw = !!q.get('raw');
    const fetchDay = date => Promise.all([
      queryEq(env, 'schedules', 'date', date, 200),
      queryEq(env, 'bookings', 'booking_date', date, 200),
      getDoc(env, 'work_edits', date),
      getDoc(env, 'settings', 'work_places').catch(() => null),
      queryEq(env, 'site_photos', 'date', date, 400).catch(() => []),
      wantRaw ? queryEq(env, 'work_track', 'date', date, 400).catch(() => []) : []   // 📍 관리자 화면에서만
    ]);
    const first = pick || auto;
    const dayP = first.mode === 'soon' ? null : fetchDay(first.date);
    if (dayP) dayP.catch(() => {});                     // 열쇠가 틀려 버려지는 경우의 경고 방지
    const st = await getDoc(env, 'settings', 'work_link');
    if (!st) return fail('bad-key', 403);
    const isAdmin = !!(st.admin_key && st.admin_key === k);
    const staff = isAdmin ? null : (Array.isArray(st.staff) ? st.staff : []).find(x => x && x.key === k && x.off !== true);
    if (!isAdmin && !staff) return fail('bad-key', 403);
    const who = staff ? String(staff.name || '') : '';
    const custOn = !!(staff && staff.cust === true);   // 📨 고객 안내 직접 보내기 켠 링크
    const phOwn = !!(staff && staff.phown === true);   // 👁 본인이 올린 현장 사진만 보이는 직원 (2026-12-22)
    const phBy = !!(staff && staff.phby === true && !phOwn);   // 👥 올린 직원별로 묶어서 보는 직원 (2026-12-22)
    const mpiOn = !!(staff && staff.mpi === true);     // 📲 고객 폰에 마이페이지 설치 QR — 관리자가 고른 직원만 (2026-12-13)

    const day = (isAdmin && pick) ? pick : auto;          // 날짜 지정(&d=)은 관리자 열쇠만
    if (day.mode === 'soon') return json(Object.assign({ ok: true, date: day.date, mode: 'soon', at: Date.now(), staff: who, jobs: [] }, ext));

    const [sRows, bRows, ed, wp, sp, tk] = await ((day === first && dayP) ? dayP : fetchDay(day.date));
    // 고객이 의뢰신청서에서 확정한 위치 — 이 날 확정 예약으로 전환된 의뢰만
    const bkIds = bRows.filter(b => b && b.status === 'confirmed').map(b => b.__id);
    const reqLoc = {};
    for (const b of bRows){ const l = b && b.status === 'confirmed' && cleanLoc(b.customer_loc, b.customer_loc && b.customer_loc.from === 'request' ? 'req' : 'bk'); if (l) reqLoc['bk_' + b.__id] = l; }
    for (const s of sRows){ const l = custJob(s) && cleanLoc(s.customer_loc, 'bk'); if (l) reqLoc[s.__id] = l; }
    // ② 예전 전환 예약의 의뢰 위치 · ③ 고객관리 고객 위치 — 두 조회를 동시에
    const missBk = bkIds.filter(id => !reqLoc['bk_' + id]);
    const needC = [];
    for (const b of bRows){ if (b && b.status === 'confirmed' && !reqLoc['bk_' + b.__id]) needC.push(['bk_' + b.__id, b]); }
    for (const s of sRows){ if (custJob(s) && !reqLoc[s.__id]) needC.push([s.__id, s]); }
    const [rq, cidx] = await Promise.all([
      missBk.length ? queryIn(env, 'requests', 'converted_booking_id', missBk, 50).catch(() => []) : [],
      needC.length ? custLocIndex(env).catch(() => null) : null
    ]);
    for (const r of rq){ const l = cleanLoc(r && r.loc, 'req'); if (l && !reqLoc['bk_' + r.converted_booking_id]) reqLoc['bk_' + r.converted_booking_id] = l; }
    // ③ 고객관리 고객 위치 — 예약에 위치가 없는 일정만, 연락처 → 이름·별칭 순으로 찾음
    if (cidx){
      for (const [id, o] of needC){
        if (reqLoc[id]) continue;
        const p = pn(o.customer_phone);
        const l = (p.length >= 6 && cidx.byP[p]) || cidx.byN[nn(o.customer_name)];
        if (l) reqLoc[id] = l;
      }
    }
    const base = [];
    for (const b of bRows){ if (b && b.status === 'confirmed') base.push(fromBooking('bk_' + b.__id, b)); }
    for (const s of sRows){
      if (!s || s.booking_id) continue;                 // 예약 미러 일정은 예약 쪽으로 이미 들어감
      if (s.type === 'holiday') continue;               // 휴일 표시는 작업이 아님
      if (/^✅/.test(String(s.title || ''))) continue;   // 완료 표시한 할 일(개인 할 일 포함)은 빼기
      base.push(s.type === 'reserve' ? fromBooking(s.__id, s) : fromSchedule(s.__id, s));
    }
    const edits = (ed && ed.edits && typeof ed.edits === 'object') ? ed.edits : {};
    const added = (ed && Array.isArray(ed.added)) ? ed.added.filter(x => x && x.id) : [];
    const locs = (ed && ed.locs && typeof ed.locs === 'object') ? ed.locs : {};
    const places = (wp && wp.map && typeof wp.map === 'object') ? wp.map : {};
    const photos = (ed && ed.photos && typeof ed.photos === 'object') ? ed.photos : {};
    const bySort = (x, y) => (x.time_s || '99').localeCompare(y.time_s || '99');
    base.sort(bySort);
    const bk = await keyHash(k);
    const site = siteByJob(sp, bk, staff ? String(staff.id || '') : '');
    if (context.waitUntil) context.waitUntil(cleanup(env).catch(() => {}));
    if (phBy){   // 올린 사람 이름 = 지금 직원 목록의 이름 (이름을 바꿔도 한 사람으로 묶임) · 목록에 없으면 올릴 때 이름
      const nm = {};
      for (const s of st.staff){ if (!s || !s.key) continue; const n = String(s.name || ''); if (s.id) nm['s' + s.id] = n; nm['k' + await keyHash(String(s.key))] = n; }
      const byId = {}; for (const p of (sp || [])) if (p) byId[p.__id] = nm['s' + p.sid] || nm['k' + p.bk] || String(p.by || '');
      for (const id in site) site[id].forEach(x => { x.by = byId[x.id]; });
    }
    const fold = foldMap(bRows, sRows), withOf = {}, folded = new Set();
    for (const j of base){ const h = fold[j.id]; if (!h || edits[j.id] || (edits[h] && edits[h].hidden)) continue; (withOf[h] = withOf[h] || []).push(j); folded.add(j.id); }
    if (isAdmin && q.get('raw')){
      base.forEach(j => { if (reqLoc[j.id]) j.rloc = reqLoc[j.id]; });
      return json({ ok: true, date: day.date, mode: day.mode, at: Date.now(), base, edits, added, locs, places, photos, site, fold, track: trackByJob(tk) });
    }
    const locOf = j => {
      const own = locs[j.id];
      if (own && own.off) return null;
      return cleanLoc(own, 'job') || reqLoc[j.id] || cleanLoc(places[placeKey(j.place)], 'place') || cleanLoc(places[placeKey(barePlace(j.place))], 'place') || null;
    };
    const jobs = [];
    for (const j of base){
      const e = edits[j.id];
      if ((e && e.hidden) || folded.has(j.id)) continue;   // folded = 같은 시간 예약에 묶인 수리 일정
      jobs.push(e ? clean(Object.assign({}, j, e, { id: j.id })) : j);
    }
    for (const x of added) jobs.push(clean(x));
    jobs.forEach(j => { const ws = withOf[j.id] || [], ids = [j.id].concat(ws.map(w => w.id));
      if (ws.length) j.with = ws.map(w => ({ ct: /🧺|커튼 재설치/u.test(w.place), lines: w.lines.filter(x => !/^※/.test(x)) }));
      const off = locs[j.id] && locs[j.id].off, l = locOf(j) || (off ? null : ws.map(locOf).find(Boolean)); if (l) j.loc = l;
      const ph = ids.flatMap(id => cleanPhotos(photos[id])); if (ph.length) j.photos = ph;
      const all = ids.flatMap(id => site[id] || []); if (!all.length) return;
      const see = phOwn ? all.filter(x => x.mine) : all;
      if (see.length) j.site = see.map(x => Object.assign({ id: x.id, cat: x.cat, url: x.url, t: x.t, mine: x.mine }, phBy ? { by: x.by } : {}));
      if (see.length < all.length){ j.siteo = {}; all.forEach(x => { if (!x.mine) j.siteo[x.cat] = (j.siteo[x.cat] || 0) + 1; }); } });   // 가려진 사진은 장수만
    jobs.sort(bySort);
    if (custOn || mpiOn){   // 📨 고객 이름·연락처·언어·연락 경로 (고객 안내 켠 링크에만) · 📲 마이페이지 설치 QR (고른 직원만)
      const src = {};
      for (const b of bRows){ if (b && b.status === 'confirmed') src['bk_' + b.__id] = b; }
      for (const s2 of sRows){ if (s2 && !s2.booking_id) src[s2.__id] = s2; }
      const chI = await custChIndex(env).catch(() => ({ byP: {}, byN: {} }));
      jobs.forEach(j => {
        const o = src[j.id]; if (!o) return;
        let ph = String(o.customer_phone || '');
        const nm = String(o.customer_name || o.title || '').replace(/^✅\s*/, '').trim();
        if (!ph && !nm) return;
        // 고객관리에서 찾기: 연락처 → 이름·별칭 (일정에 전화번호가 없으면 고객관리 번호를 씀)
        const c = (pn(ph).length >= 6 && chI.byP[pn(ph)]) || chI.byN[nn(nm)] || null;
        if (!ph && c) ph = c.phone;
        const lg = String(o.customer_lang || '') === 'en' ? 'en' : 'ko';
        if (custOn) j.cust = { n: nm.slice(0, 80), p: waNum(ph), l: lg, ch: c ? c.ch : '', kn: (c && c.name || nm).slice(0, 80) };   // kn = 고객관리 고객명(카톡 대화방 이름) — 카톡 공유창 검색칸 붙여넣기용 (2026-12-08)
        // 📲 고객 폰에 마이페이지 설치 (QR) — 고객번호·확인/설치 여부. 관리자 앱에서 고른 직원 링크에만 (2026-12-13)
        if (mpiOn && c && c.id) j.mp = { id: c.id, ma: c.ma, mi: c.mi, l: lg, kn: (c.name || nm).slice(0, 80) };
      });
      // ✏️ 메시지 관리실에서 고친 방문 안내 문구 (settings/msg_edits 중 'v:' 종류만) (2026-12-05)
      const me = await getDoc(env, 'settings', 'msg_edits').catch(() => null);
      const R = (me && me.rules && typeof me.rules === 'object') ? me.rules : {}, ve = {};
      for (const key of Object.keys(R)) if (/^v:/.test(key) && Array.isArray(R[key])) ve[key] = R[key];
      if (Object.keys(ve).length) ext.me = ve;
    }
    return json(Object.assign({ ok: true, date: day.date, mode: day.mode, at: Date.now(), staff: who, cust: custOn, phown: phOwn, phby: phBy, jobs }, ext));
  }catch(e){
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}
