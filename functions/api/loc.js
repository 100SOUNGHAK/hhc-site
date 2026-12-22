// /api/loc — 🚐 실시간 차량 위치 · 고객용 「기사님 위치 보기」 (2026-12-04)
//
//  ① 위치 받기 (직원 휴대폰의 무료 앱 「Traccar Client」 → 우리 서버, OsmAnd 방식)
//     · 앱 설정: 서버 주소 = https://happyhomecare.com.my/api/loc , 기기 번호(Device identifier) = 직원별 dev
//     · GET/POST ?id=dev&lat=..&lon=..&timestamp=..&speed=..&bearing=..&accuracy=..&batt=..   (옛 방식)
//     · POST JSON {device_id, location:{timestamp, coords:{latitude,longitude,accuracy,speed,heading}, battery:{level}}} (새 앱)
//     · dev 는 관리자 앱 「직원 일정표 → 🔗 직원 링크 → 📡 위치 앱」에서 만듦 → settings/work_link.staff[].dev
//     · 직원별 마지막 위치 1건만 덮어씀: work_pos/{직원ID} — 같은 직원은 10초에 한 번만 저장(쓰기 횟수 절약)
//     · 모르는 기기 번호도 200 으로 답함 (앱이 같은 자료를 계속 다시 보내지 않게)
//
//  ② 고객 링크 만들기  POST /api/loc?op=trip&k={직원 열쇠|관리자 열쇠}
//     {job,date,sid?,dest:{lat,lng},daddr(좌표 없을 때 주소·콘도명),info:{place,unit,time_s,time_e,items:[{catId,qty}]}}
//     → work_trip/{토큰} — 같은 날·같은 일정·같은 직원의 살아 있는 링크가 있으면 그것을 돌려줌
//     · 직원 열쇠면 그 직원, 관리자 열쇠면 sid(없으면 위치 앱이 연결된 첫 직원)
//     · 3시간 뒤 자동 종료. 도착(방문 위치 150m 이내) 30분 뒤에도 종료
//
//  ③ 고객 화면 자료  GET /api/loc?trip={토큰}   (track.html 이 15초마다 부름)
//     → {ok,status:'wait'|'moving'|'near'|'arrived'|'ended', pos, dest, eta:{min,km,at,poly}, dep, info}
//     · 도착 예정은 구글 Routes(교통 반영)로 계산 — 화면이 열려 있을 때만, 150초에 한 번(또는 300m 넘게 움직였을 때)
//       그 사이에는 지난 계산에서 흐른 시간만큼 빼서 보여 줌
//     · 도착 후·종료 후에는 차량 위치를 내려보내지 않음 (개인정보)
//     · 좌표 없이 이름만으로 찾은 곳이 60km 넘게 멀면 엉뚱한 곳으로 보고 도착 예정·목적지를 내보내지 않음 (2026-12-22)
//       → work_trip.far 에 그 이름을 적어 두고 같은 이름으로는 구글을 다시 부르지 않음. 좌표가 들어오면 정상 계산
//     · near = 도착 예정 2분 이내 (대표님 결정 2026-12-04)
//
//  ④ 관리자 지도 자료  GET /api/loc?pos=1&k={관리자 열쇠}  → {ok, staff:[{id,name,dev,lat,lng,acc,spd,batt,t}]}
//
//  Secrets: GMAPS_SERVER_KEY (Routes) — travel.js 와 같은 키
import { getDoc, patchDoc, queryEq, json, fail, rateLimited, originAllowed } from './_lib/fs.js';
import { once, claim, done, adminMove, custMove, hm, trace } from './_lib/move.js';
import { farGuess } from './_lib/farguess.js';

const ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const TRIP_HOURS = 3;            // 링크 유효 시간
const ARRIVE_M = 150;            // 방문 위치(등록 좌표) 이 거리 안이면 도착 후보
const ARRIVE_ADDR_M = 300;       // 주소·콘도명으로 찾은 도착 지점이면 더 넓게 (2026-12-05)
const ARRIVE_STAY_MS = 60e3;     // 그 안에서 이만큼 머물러야 도착 (지나가는 차 거르기)
const ARRIVE_SLOW = 4;           // 이 속도 이하일 때만 (앱 속도 값 — m/s 또는 노트, 둘 다 서행 범위)
const NEAR_EVERY_MS = 60e3;      // 남은 시간 10분 이하면 1분마다 다시 계산 (2분 전 알림용)
const AFTER_ARRIVE_MIN = 30;     // 도착 뒤 이 시간이 지나면 링크 종료
const ETA_EVERY_MS = 150e3;      // 도착 예정 다시 계산 간격
const ETA_MOVE_M = 300;          // 이만큼 움직이면 간격 전이라도 다시 계산
const NEAR_MIN = 2;              // 「곧 도착」 기준 (분) — 고객 화면 표시 · 관리자/고객 알림 모두 2분 (대표님 결정 2026-12-05)
const STALE_MS = 10 * 60e3;      // 위치가 이보다 오래되면 「위치 확인 중」
const SAVE_EVERY_MS = 10e3;      // 같은 직원 위치 저장 최소 간격

// ── 설정(직원 목록) 1분 기억 ──
let ST = null, ST_AT = 0;
async function settings(env){
  if (ST && Date.now() - ST_AT < 15e3) return ST;   // 스위치를 바꾸면 15초 안에 반영 (2026-12-05: 60초 → 15초)
  ST = (await getDoc(env, 'settings', 'work_link').catch(() => null)) || {};
  ST_AT = Date.now();
  return ST;
}
function staffList(st){ return Array.isArray(st.staff) ? st.staff.filter(x => x && x.off !== true) : []; }
async function whoKey(env, k){
  if (!k) return null;
  const st = await settings(env);
  if (st.admin_key && st.admin_key === k) return { admin: true };
  const s = staffList(st).find(x => x.key === k);
  return s ? { admin: false, staff: s } : null;
}

function dist(a, b){
  const R = 6371000, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dg = (b.lng - a.lng) * r;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dg / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const okLL = (lat, lng) => isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
function tsMs(v){
  if (v === undefined || v === null || v === '') return Date.now();
  if (/^\d+(\.\d+)?$/.test(String(v))) { const n = +v; return n < 1e12 ? n * 1000 : n; }
  const d = Date.parse(String(v)); return isFinite(d) ? d : Date.now();
}
function newToken(){
  const a = new Uint8Array(12); crypto.getRandomValues(a);
  let s = ''; a.forEach(b => s += String.fromCharCode(b));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function ymdMY(ms){ return new Date(ms + 8 * 3600e3).toISOString().slice(0, 10); }
function addDays(ds, n){ const d = new Date(ds + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// ── ① 위치 받기 ──
const LAST_SAVE = new Map();
async function ingest(request, env, q, wait){
  let p = {};
  q.forEach((v, k) => { p[k] = v; });
  if (request.method === 'POST') {
    const ct = request.headers.get('content-type') || '';
    try {
      if (ct.includes('json')) {
        const b = await request.json();
        const loc = b && (b.location || (Array.isArray(b.locations) ? b.locations[b.locations.length - 1] : null));
        if (loc && loc.coords) {
          p.id = p.id || b.device_id || b.deviceid || b.id;
          p.lat = loc.coords.latitude; p.lon = loc.coords.longitude; p.accuracy = loc.coords.accuracy;
          p.speed = loc.coords.speed; p.bearing = loc.coords.heading; p.timestamp = loc.timestamp;
          if (loc.battery && loc.battery.level !== undefined) p.batt = loc.battery.level <= 1 ? Math.round(loc.battery.level * 100) : loc.battery.level;
        } else if (b) { p = Object.assign(p, b); }
      } else if (ct.includes('form')) {
        const f = await request.formData(); f.forEach((v, k) => { p[k] = String(v); });
      }
    } catch (e) {}
  }
  const dev = String(p.id || p.deviceid || p.device_id || '').trim().slice(0, 60);
  const lat = +p.lat, lng = +(p.lon !== undefined ? p.lon : p.lng);
  const ok = new Response('OK', { status: 200, headers: { 'cache-control': 'no-store' } });
  if (!dev || !okLL(lat, lng)) return ok;
  const st = await settings(env);
  const s = staffList(st).find(x => x.dev && x.dev === dev);
  if (!s) return ok;   // 모르는 기기 — 저장 안 함
  const t = Math.min(tsMs(p.timestamp), Date.now() + 60e3);
  const last = LAST_SAVE.get(s.id) || 0;
  if (t - last < SAVE_EVERY_MS && t >= last) return ok;
  LAST_SAVE.set(s.id, t);
  const rec = { lat: +lat.toFixed(6), lng: +lng.toFixed(6), t, at: new Date(t).toISOString(), name: String(s.name || ''), dev };
  if (isFinite(+p.accuracy)) rec.acc = Math.round(+p.accuracy);
  if (isFinite(+p.speed) && +p.speed >= 0) rec.spd = Math.round(+p.speed * 10) / 10;          // m/s (앱마다 다를 수 있음 — 화면 표시용 아님)
  if (isFinite(+p.bearing) && +p.bearing >= 0) rec.hdg = Math.round(+p.bearing);
  if (isFinite(+p.batt)) rec.batt = Math.round(+p.batt);
  await patchDoc(env, 'work_pos', s.id, rec).catch(() => {});
  // 🚐 진행 중인 고객 링크가 있으면 → 도착 예정 · 2분 전 알림 · 도착 자동 감지 (2026-12-05)
  try {
    const token = await activeTrip(env, s.id);
    if (token) {
      const tr = await getDoc(env, 'work_trip', token).catch(() => null);
      const now = Date.now();
      if (!tr || tr.off || tr.arrAt || now > (tr.exp || 0)) ACT.set(s.id, { token: '', at: now });
      else await advance(env, token, tr, { lat: rec.lat, lng: rec.lng, spd: rec.spd, t }, s, wait);
    }
  } catch (e) {}
  return ok;
}
// 직원별 진행 중 링크 — 링크를 만들 때 work_pos/{직원}.trip 에 적어 둠 (이 서버 칸은 1분 기억)
const ACT = new Map();
async function activeTrip(env, sid){
  const c = ACT.get(sid), now = Date.now();
  if (c && now - c.at < 60e3) return c.token;
  const p = await getDoc(env, 'work_pos', sid).catch(() => null);
  const token = p && p.trip && (p.trip_exp || 0) > now ? String(p.trip) : '';
  ACT.set(sid, { token, at: now });
  return token;
}

// ── 🚐 진행 상황 한 번 계산 (위치가 들어올 때 · 고객 화면이 물을 때 같은 규칙) ──
//  · 도착 예정: 처음 · 150초마다 · 300m 넘게 움직였을 때 · 남은 10분 이하면 1분마다 다시 계산
//  · 도착 자동 감지: 등록 좌표 150m(주소로 찾은 지점 300m) 안 + 서행 + 1분 머무름
//  · 2분 전(NEAR_MIN): 관리자 앱(🔔 켠 직원) · 마이페이지 앱 고객(📲 켠 직원) 알림 각각 한 번
async function advance(env, token, tr, pos, s, wait){
  const now = Date.now(), up = {}, info = tr.info || {};
  let dest = tr.dest && okLL(+tr.dest.lat, +tr.dest.lng) ? { lat: +tr.dest.lat, lng: +tr.dest.lng } : null;
  const daddr = String(tr.daddr || '').trim();
  let eta = tr.eta && tr.eta.calc ? tr.eta : null, etaFail = false;
  if (!dest && daddr && tr.far === daddr) { eta = null; etaFail = true; }   // 이미 엉뚱한 곳으로 판정된 이름
  const left0 = eta ? eta.sec - (now - eta.calc) / 1000 : Infinity;
  const moved = eta && eta.from ? dist(pos, eta.from) : Infinity;
  const every = left0 <= 600 ? NEAR_EVERY_MS : ETA_EVERY_MS;
  if ((dest || daddr) && !etaFail && (!eta || now - eta.calc > every || moved > ETA_MOVE_M)) {
    const r = await route(env, pos, dest || { addr: daddr });
    if (r && r.far) {   // 지난 도착 예정도 같은 이름으로 얻은 것이라 함께 지움
      up.far = daddr; if (tr.eta) up.eta = null;
      eta = null; etaFail = true;
    } else if (r) {
      // 🚦 교통 (2026-12-10): sdur = 막히지 않을 때 소요시간, prevAt = 지난 계산의 도착 예정 → 늦어짐 안내
      eta = { calc: now, sec: r.sec, sdur: r.sdur || 0, km: r.km, poly: r.poly, from: { lat: pos.lat, lng: pos.lng }, at: now + r.sec * 1000, prevAt: eta && eta.at ? eta.at : 0 };
      up.eta = eta;
      if (!dest && r.end) { dest = r.end; up.dest = r.end; up.destSrc = 'addr'; }
    } else etaFail = true;
  }
  // 도착 자동 감지
  let arrAt = tr.arrAt || 0;
  if (!arrAt && dest) {
    const R = (tr.destSrc === 'addr' || up.destSrc === 'addr') ? ARRIVE_ADDR_M : ARRIVE_M;
    const slow = pos.spd === undefined || pos.spd === null || !isFinite(pos.spd) || pos.spd <= ARRIVE_SLOW;
    if (dist(pos, dest) <= R && slow) {
      if (!tr.inSince) up.inSince = now;
      else if (now - tr.inSince >= ARRIVE_STAY_MS) { arrAt = now; up.arrAt = now; up.arrBy = 'auto'; }
    } else if (tr.inSince) up.inSince = 0;
  }
  const left = eta ? Math.max(0, eta.sec - (now - eta.calc) / 1000) : null;
  const near = !arrAt && left !== null && left <= NEAR_MIN * 60 && !tr.nearAt;
  if (near) up.nearAt = now;
  if (Object.keys(up).length) await patchDoc(env, 'work_trip', token, up).catch(() => {});
  // 알림 (응답을 늦추지 않게 뒤에서)
  const jobs = [];
  const turl = '/track?t=' + token;
  if (near && s) {
    const mn = Math.max(1, Math.round(left / 60));
    if (s.notify === true && await once(env, 'near-' + token)) jobs.push(adminMove(env, s.name, 'near', info, { min: mn }, turl));
    if (s.capp === true) jobs.push(custMove(env, tr.job, 'near', { min: mn }, turl, 'near-' + token));
  }
  if (up.arrAt && s && s.notify === true && await once(env, 'arr-' + tr.jk)) {
    jobs.push(adminMove(env, s.name, 'arr_auto', info, { late: lateMin(tr, now) }, '/work-admin.html?v=track&d=' + tr.date));
  }
  if (up.arrAt && s && s.capp === true) jobs.push(custMove(env, tr.job, 'arr', {}, turl, 'arr-' + tr.jk));   // 🏢 앱 고객에게 가드하우스 도착 (2026-12-05)
  if (jobs.length) { const pAll = Promise.all(jobs).catch(() => {}); if (wait) wait(pAll); else await pAll; }
  return { eta, dest, arrAt, etaFail };
}
function lateMin(tr, at){   // 예약 시각 대비 몇 분 늦게 도착 (+ 늦음, − 일찍)
  const m = /^(\d{1,2}):(\d{2})/.exec(String(tr.info && tr.info.time_s || ''));
  if (!m) return null;
  const bt = Date.parse(tr.date + 'T' + String(m[1]).padStart(2, '0') + ':' + m[2] + ':00+08:00');
  return isFinite(bt) ? Math.round((at - bt) / 60000) : null;
}

// ── 구글 Routes: 소요시간 + 경로 선 ──
async function route(env, from, to){   // to = {lat,lng} 또는 {addr:'주소·콘도명'} (좌표가 없을 때 — 2026-12-04) · 이름만으로 너무 먼 곳이 잡히면 {far:true}
  if (!env.GMAPS_SERVER_KEY) return null;
  const dst = to.addr ? { address: String(to.addr).slice(0, 200) + ', Malaysia' } : { location: { latLng: { latitude: to.lat, longitude: to.lng } } };
  try {
    const r = await fetch(ROUTES_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': env.GMAPS_SERVER_KEY,
        'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration,routes.staticDuration,routes.polyline.encodedPolyline,routes.legs.endLocation' },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: from.lat, longitude: from.lng } } },
        destination: dst,
        travelMode: 'DRIVE', routingPreference: 'TRAFFIC_AWARE', regionCode: 'MY', units: 'METRIC'
      })
    });
    if (!r.ok) return null;
    const d = await r.json().catch(() => ({}));
    const b = (d.routes || [])[0];
    if (!b || !b.duration) return null;
    if (to.addr && farGuess(to.addr, b.distanceMeters)) return { far: true };
    const el = b.legs && b.legs[0] && b.legs[0].endLocation && b.legs[0].endLocation.latLng;
    return { sec: parseInt(String(b.duration), 10) || 0, sdur: parseInt(String(b.staticDuration || ''), 10) || 0, km: Math.round((b.distanceMeters || 0) / 100) / 10,
      poly: (b.polyline && b.polyline.encodedPolyline) || '', end: el && okLL(+el.latitude, +el.longitude) ? { lat: +el.latitude, lng: +el.longitude } : null };
  } catch (e) { return null; }
}

// ── ③ 고객 화면 자료 ──
async function tripView(env, token, wait){
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(token)) return fail('none', 404);
  const tr = await getDoc(env, 'work_trip', token).catch(() => null);
  if (!tr || !tr.job) return fail('none', 404);
  const now = Date.now();
  const info = tr.info || {};
  const dest = tr.dest && okLL(+tr.dest.lat, +tr.dest.lng) ? { lat: +tr.dest.lat, lng: +tr.dest.lng } : null;
  const daddr = String(tr.daddr || '').trim();
  const base = { ok: true, date: tr.date, info, dest, dep: tr.created || 0, exp: tr.exp || 0, noDest: !dest && !daddr };
  if (tr.arrAt && now - tr.arrAt > AFTER_ARRIVE_MIN * 60e3) return json(Object.assign(base, { status: 'ended', arrAt: tr.arrAt }));
  if (tr.arrAt) return json(Object.assign(base, { status: 'arrived', arrAt: tr.arrAt, eta: tr.eta ? { at: tr.eta.at } : null }));
  if (now > (tr.exp || 0) || tr.off) return json(Object.assign(base, { status: 'ended' }));
  const ps = tr.sid ? await getDoc(env, 'work_pos', tr.sid).catch(() => null) : null;
  if (!ps || !okLL(+ps.lat, +ps.lng) || now - (+ps.t || 0) > STALE_MS) return json(Object.assign(base, { status: 'wait' }));
  const pos = { lat: +ps.lat, lng: +ps.lng, hdg: ps.hdg === undefined ? null : +ps.hdg, t: +ps.t, spd: ps.spd };
  const st = await settings(env), s = staffList(st).find(x => x.id === tr.sid) || null;
  const r = await advance(env, token, tr, pos, s, wait);
  if (r.dest) base.dest = r.dest;
  if (r.arrAt) return json(Object.assign(base, { status: 'arrived', arrAt: r.arrAt, eta: r.eta ? { at: r.eta.at } : null }));
  if (r.etaFail) base.etaFail = true;
  let out = null;
  if (r.eta) {   // 지난 계산 뒤 흐른 시간만큼 줄임
    const left = Math.max(0, r.eta.sec - (now - r.eta.calc) / 1000);
    out = { min: Math.max(1, Math.round(left / 60)), km: r.eta.km, at: now + left * 1000, poly: r.eta.poly };
    // 🚦 교통 상태: 지금 교통 소요시간 ÷ 막히지 않을 때 — 1.15 이하 원활 · 1.4 이하 일부 정체 · 그 위 정체 (2026-12-10)
    if (r.eta.sdur > 0 && r.eta.sec > 0) {
      const k = r.eta.sec / r.eta.sdur, dly = Math.max(0, Math.round((r.eta.sec - r.eta.sdur) / 60));
      out.trf = { lv: k <= 1.15 ? 'ok' : k <= 1.4 ? 'slow' : 'jam', dly };
    }
    // ⏱ 늦어짐: 다시 계산한 도착 예정이 지난 예정보다 3분 넘게 늦으면 5분 동안 알림
    const late = r.eta.prevAt ? Math.round((r.eta.at - r.eta.prevAt) / 60000) : 0;
    if (late >= 3 && now - r.eta.calc < 5 * 60e3) out.late = late;
  }
  const status = out && out.min <= NEAR_MIN ? 'near' : 'moving';
  delete pos.spd;
  return json(Object.assign(base, { status, pos, eta: out }));
}

// ── ② 고객 링크 만들기 ──
async function makeTrip(request, env, q, wait){
  if (!originAllowed(request)) { await trace(env, { st: 'trip-origin' }); return fail('forbidden', 403); }
  if (rateLimited(request, 'loc-trip', 30)) return fail('too many requests', 429);
  const who = await whoKey(env, q.get('k'));
  if (!who) return fail('forbidden', 403);
  let b = null; try { b = await request.json(); } catch (e) {}
  if (!b) return fail('bad-input');
  const job = String(b.job || '').slice(0, 80), date = String(b.date || '');
  if (!/^[A-Za-z0-9_-]+$/.test(job) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('bad-input');
  const tdy = ymdMY(Date.now());
  if (date < addDays(tdy, -1) || date > addDays(tdy, 1)) return fail('bad-date');
  const st = await settings(env), L = staffList(st);
  let s = who.admin ? (L.find(x => x.id === b.sid) || L.find(x => x.dev)) : who.staff;
  if (!s) return fail('no-staff');
  // 같은 일정의 살아 있는 링크가 있으면 그대로
  const now = Date.now();
  const ex = await queryEq(env, 'work_trip', 'jk', date + '|' + job, 20).catch(() => []);
  const live = ex.find(t => t.sid === s.id && !t.off && (t.exp || 0) > now && !(t.arrAt && now - t.arrAt > AFTER_ARRIVE_MIN * 60e3));
  const d = b.dest || {}, inf = b.info || {};
  const daddr = String(b.daddr || '').trim().slice(0, 200);
  if (live) {   // 예전 링크에 방문 위치가 없으면 이번에 받은 위치·주소로 채움
    const fix = {};
    if (!live.dest && okLL(+d.lat, +d.lng)) fix.dest = { lat: +(+d.lat).toFixed(6), lng: +(+d.lng).toFixed(6) };
    if (!live.daddr && daddr) fix.daddr = daddr;
    if (Object.keys(fix).length) await patchDoc(env, 'work_trip', live.__id, fix).catch(() => {});
    // 스위치를 켜기 전에 한 번 눌렀던 일정도 다시 「출발」하면 출발 알림이 가게 (한 번만 — once)
    if (!who.admin) { await patchDoc(env, 'work_pos', s.id, { trip: live.__id, trip_exp: live.exp }).catch(() => {}); ACT.set(s.id, { token: live.__id, at: now });
      wait(departPush(env, live.__id, Object.assign({}, live, fix), s).catch(() => {})); }
    return json({ ok: true, token: live.__id, reused: true, sid: s.id, dev: !!s.dev });
  }
  const clip = (v, n) => String(v || '').slice(0, n);
  const items = (Array.isArray(inf.items) ? inf.items : []).slice(0, 12).map(x => ({ catId: clip(x && x.catId, 20), qty: Math.max(1, Math.min(99, +(x && x.qty) || 1)) }));
  const token = newToken();
  const rec = {
    date, job, jk: date + '|' + job, sid: s.id, sname: String(s.name || ''), created: now, exp: now + TRIP_HOURS * 3600e3,
    by: who.admin ? 'admin' : 'staff', del: addDays(tdy, 30),
    info: { place: clip(inf.place, 80), unit: clip(inf.unit, 30), time_s: clip(inf.time_s, 8), time_e: clip(inf.time_e, 8), items }
  };
  if (okLL(+d.lat, +d.lng)) rec.dest = { lat: +(+d.lat).toFixed(6), lng: +(+d.lng).toFixed(6) };
  if (daddr) rec.daddr = daddr;   // 좌표가 없을 때 길찾기에 쓸 주소·콘도명
  await patchDoc(env, 'work_trip', token, rec);
  // 🚐 이 직원의 진행 중 링크로 표시 → 위치가 들어올 때마다 2분 전 알림 · 도착 자동 감지 (2026-12-05)
  await patchDoc(env, 'work_pos', s.id, { trip: token, trip_exp: rec.exp }).catch(() => {});
  ACT.set(s.id, { token, at: now });
  // 출발 알림 — 직원이 「출발」을 눌러 만든 링크일 때만 (관리자가 만든 링크는 관리자가 직접 보냄)
  if (!who.admin) wait(departPush(env, token, rec, s).catch(() => {}));
  return json({ ok: true, token, sid: s.id, dev: !!s.dev });
}
// 🔔 관리자 앱 「출발」 · 📲 마이페이지 앱 고객 「출발 + 위치 링크」 — 도착 예정을 먼저 한 번 계산해서 함께
async function departPush(env, token, tr, s){
  await trace(env, { st: 'dep-start', sid: s.id, notify: s.notify === true, capp: s.capp === true, dev: !!s.dev, job: String(tr.job || '').slice(0, 12) });
  if (s.notify !== true && s.capp !== true) return;
  if (!(await claim(env, 'dep-' + tr.jk))) { await trace(env, { st: 'dep-already', sid: s.id }); return; }
  let o = null;
  const ps = await getDoc(env, 'work_pos', s.id).catch(() => null);
  if (s.dev && ps && okLL(+ps.lat, +ps.lng) && Date.now() - (+ps.t || 0) < STALE_MS && (tr.dest || (tr.daddr && tr.far !== tr.daddr))) {
    const r = await route(env, { lat: +ps.lat, lng: +ps.lng }, tr.dest || { addr: tr.daddr });
    if (r && r.far) await patchDoc(env, 'work_trip', token, { far: tr.daddr }).catch(() => {});   // 도착 예정 없이 알림만
    else if (r) {
      const now = Date.now(), eta = { calc: now, sec: r.sec, km: r.km, poly: r.poly, from: { lat: +ps.lat, lng: +ps.lng }, at: now + r.sec * 1000 };
      const up = { eta }; if (!tr.dest && r.end) { up.dest = r.end; up.destSrc = 'addr'; }
      await patchDoc(env, 'work_trip', token, up).catch(() => {});
      o = { min: Math.max(1, Math.round(r.sec / 60)), at: eta.at };
    }
  }
  const turl = '/track?t=' + token;
  const jobs = [];
  if (s.notify === true) jobs.push(adminMove(env, s.name, 'dep', tr.info, o, s.dev ? turl : '/work-admin.html?v=track&d=' + tr.date));
  if (s.capp === true && s.dev) jobs.push(custMove(env, tr.job, 'dep', o ? { min: o.min, at: hm(o.at) } : {}, turl, 'dep-' + token));
  const rs = await Promise.all(jobs.map(p => p.catch(() => null)));
  const ok = rs.some(r => r && (r.ok || r.sent > 0));
  await done(env, 'dep-' + tr.jk, ok);
  await trace(env, { st: 'dep-done', sid: s.id, ok });
}

// ── 📍 직원이 「도착」을 눌렀을 때 (2026-12-05) — 링크를 도착으로 · 관리자 앱 알림(🔔 켠 직원) ──
async function arrTap(request, env, q, wait){
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'loc-arr', 30)) return fail('too many requests', 429);
  const who = await whoKey(env, q.get('k'));
  if (!who || who.admin) return fail('forbidden', 403);
  let b = null; try { b = await request.json(); } catch (e) {}
  const job = String(b && b.job || '').slice(0, 80), date = String(b && b.date || '');
  if (!/^[A-Za-z0-9_-]+$/.test(job) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('bad-input');
  const s = who.staff, now = Date.now(), jk = date + '|' + job;
  const ex = await queryEq(env, 'work_trip', 'jk', jk, 20).catch(() => []);
  const tr = ex.find(t => t.sid === s.id && !t.off) || null;
  if (tr && !tr.arrAt) await patchDoc(env, 'work_trip', tr.__id, { arrAt: now, arrBy: 'tap' }).catch(() => {});
  if (s.notify === true && await once(env, 'arr-' + jk)) {
    const ti = (tr && tr.info) || {};
    const inf = { place: ti.place || String(b.place || '').slice(0, 80), unit: ti.unit || String(b.unit || '').slice(0, 30), time_s: ti.time_s || String(b.time_s || '').slice(0, 8) };
    wait(adminMove(env, s.name, 'arr', inf, { late: lateMin({ date, info: inf }, now) }, '/work-admin.html?v=track&d=' + date));
  }
  if (s.capp === true) wait(custMove(env, job, 'arr', {}, tr ? '/track?t=' + tr.__id : '/my.html', 'arr-' + jk).catch(() => {}));   // 🏢 앱 고객에게 가드하우스 도착 (2026-12-05)
  return json({ ok: true });
}

// ── ⑤ 직원 설정 페이지 연결 확인 (2026-12-07) — GET /api/loc?chk={기기 번호}
//   loc-setup.html 이 10초마다 물음. 기기 번호를 아는 사람(그 직원)에게만 이름(앞 단어)·마지막 위치 시각·배터리만 알려 줌. 좌표는 안 줌.
async function devCheck(env, dev){
  dev = String(dev || '').trim().slice(0, 60);
  ST_AT = 0;   // 방금 연결한 기기도 바로 찾도록
  const s = dev ? staffList(await settings(env)).find(x => x.dev && x.dev === dev) : null;
  if (!s) return json({ ok: false, error: 'unknown' });
  const p = await getDoc(env, 'work_pos', s.id).catch(() => null);
  const t = p && p.dev === dev ? (+p.t || 0) : 0;
  return json({ ok: true, name: String(s.name || '').split(/[\s(]/)[0].slice(0, 20), t, batt: t && p.batt !== undefined ? p.batt : null, now: Date.now() });
}

// ── ④ 관리자 지도 ──
async function adminPos(env, q){
  const who = await whoKey(env, q.get('k'));
  if (!who || !who.admin) return fail('forbidden', 403);
  ST_AT = 0;   // 관리자는 늘 최신 직원 목록
  const L = staffList(await settings(env));
  const out = await Promise.all(L.map(async s => {
    const p = await getDoc(env, 'work_pos', s.id).catch(() => null);
    return { id: s.id, name: String(s.name || ''), dev: !!s.dev,
      ...(p && okLL(+p.lat, +p.lng) ? { lat: +p.lat, lng: +p.lng, acc: p.acc || 0, batt: p.batt === undefined ? null : p.batt, t: +p.t || 0 } : {}) };
  }));
  return json({ ok: true, now: Date.now(), staff: out });
}

export async function onRequest(context){
  const { request, env } = context;
  const q = new URL(request.url).searchParams;
  const wait = p => { try { context.waitUntil(p); } catch (e) {} };   // 알림은 응답 뒤에서
  try {
    if (q.get('trip')) {
      if (rateLimited(request, 'loc-view', 40)) return fail('too many requests', 429);
      return await tripView(env, q.get('trip'), wait);
    }
    if (q.get('pos')) return await adminPos(env, q);
    if (q.get('chk')) {
      if (rateLimited(request, 'loc-chk', 30)) return fail('too many requests', 429);
      return await devCheck(env, q.get('chk'));
    }
    if (q.get('dbg') === 'move') {   // 🔎 진단 기록 보기 (단계·결과만)
      const d = await getDoc(env, 'work_move', '_trace').catch(() => null);
      return json({ ok: true, ev: (d && d.ev) || [] });
    }
    if (q.get('op') === 'trip' && request.method === 'POST') return await makeTrip(request, env, q, wait);
    if (q.get('op') === 'arr' && request.method === 'POST') return await arrTap(request, env, q, wait);
    if (rateLimited(request, 'loc-in', 120)) return new Response('OK', { status: 200 });
    return await ingest(request, env, q, wait);
  } catch (e) {
    await trace(env, { st: 'error', op: q.get('op') || (q.get('trip') ? 'view' : 'in'), err: String(e && e.message || e).slice(0, 160) });
    return fail('server-error', 500);
  }
}
