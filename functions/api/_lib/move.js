// _lib/move.js — 🚐 직원 이동 알림 공통 (2026-12-05)
//  · 관리자 앱 알림(출발 · 곧 도착 · 도착) — 직원 링크에서 「🔔 관리자 앱에 전송」을 켠 직원만 (staff[].notify)
//  · 마이페이지 앱 고객 자동 알림(출발 + 위치 링크 · 곧 도착) — 「📲 앱 고객 자동 발송」을 켠 직원만 (staff[].capp)
//  · 같은 일은 한 번만: work_move/{키} 문서로 표시 (출발 버튼 · 위치 앱 자동 감지가 겹쳐도 한 번)
import { getDoc, patchDoc, listAll, batchGet, nn, pn } from './fs.js';
import { sendAdminPush, sendPush } from './push.js';

// 처음이면 true — 표시 문서를 남김 (동시에 두 번 불려도 대개 한 번만 통과)
// 출발 알림용: 「보내기 성공」한 적이 있을 때만 건너뜀. 실패했거나 기록만 남은 키는 다시 시도 (2026-12-05)
// 같은 순간 두 번 눌림은 60초 안이면 건너뜀
const kid = key => String(key).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 140);
export async function claim(env, key){
  const d = await getDoc(env, 'work_move', kid(key)).catch(() => null);
  if (d && d.ok === true) return false;
  if (d && d.try && Date.now() - (+d.try || 0) < 60e3) return false;
  await patchDoc(env, 'work_move', kid(key), { at: new Date().toISOString(), try: Date.now(), ok: false }).catch(() => {});
  return true;
}
export async function done(env, key, ok){
  await patchDoc(env, 'work_move', kid(key), { ok: !!ok, try: 0 }).catch(() => {});
}
export async function once(env, key){
  const id = String(key).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 140);
  if (await getDoc(env, 'work_move', id).catch(() => null)) return false;
  await patchDoc(env, 'work_move', id, { at: new Date().toISOString() }).catch(() => {});
  return true;
}

// 🔎 진단 기록 (2026-12-05) — 알림이 어디서 멈추는지 보려고 마지막 40건만 남김 (개인정보 없음: 단계·직원ID·결과)
export async function trace(env, ev){
  try {
    const d = await getDoc(env, 'work_move', '_trace').catch(() => null);
    const a = Array.isArray(d && d.ev) ? d.ev : [];
    a.push(Object.assign({ at: new Date(Date.now() + 8 * 3600e3).toISOString().slice(11, 19) }, ev));
    await patchDoc(env, 'work_move', '_trace', { ev: a.slice(-40) });
  } catch (e) {}
}
const hm = ms => { const d = new Date(ms + 8 * 3600e3); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
export { hm };

// ── 🔔 관리자 앱 ──
// kind: dep | near | arr | arr_auto · info {place,unit,time_s} · o {min, at(도착 예정 ms), late(분)} · url: 누르면 열 화면
export async function adminMove(env, name, kind, info, o, url){
  const pl = [info && info.place, info && info.unit].filter(Boolean).join(' ');
  const nm = name || '직원';
  let title = '', body = '';
  if (kind === 'dep'){ title = '🚗 ' + nm + ' 출발'; body = (pl || '방문지') + (info && info.time_s ? ' · 예약 ' + info.time_s : '') + (o && o.min ? ' · 약 ' + o.min + '분 (도착 예정 ' + hm(o.at) + ')' : '') + ' — 눌러서 실시간 이동 보기'; }
  else if (kind === 'near'){ title = '⏱ ' + nm + ' 곧 도착'; body = (pl || '방문지') + ' · 약 ' + (o && o.min || 2) + '분 후 도착 — 눌러서 실시간 이동 보기'; }
  else { title = '📍 ' + nm + ' 도착' + (kind === 'arr_auto' ? ' (자동 감지)' : ''); body = (pl || '방문지') + ' · ' + hm(Date.now()) + ' 도착' + (o && typeof o.late === 'number' ? (o.late > 2 ? ' · 예약보다 ' + o.late + '분 늦음' : o.late < -2 ? ' · 예약보다 ' + (-o.late) + '분 일찍' : ' · 예약 시각') : '') + ' — 눌러서 이동 기록 보기'; }
  const r = await sendAdminPush(env, 'request', { title, body, url: url || '/work-admin.html?v=track', tab: 'move' }).catch(e => ({ ok: false, error: String(e && e.message || e).slice(0, 120) }));
  await trace(env, { st: 'admin-' + kind, ok: !!(r && r.ok), sent: r && r.sent, total: r && r.total, err: r && r.error ? String(r.error).slice(0, 120) : undefined });
  return r;
}

// ── 📲 마이페이지 앱 고객 ──
// 일정(예약 bk_… 또는 스케쥴)의 고객 → 그 고객이 알림을 켠 기기들 (cpush.js 와 같은 「내 문서」 규칙의 줄인 판)
export async function custDevsFor(env, job){
  let src = null;
  try {
    if (/^bk_/.test(job)) src = await getDoc(env, 'bookings', job.slice(3));
    else src = await getDoc(env, 'schedules', job);
  } catch (e) {}
  if (!src) return [];
  const name = String(src.customer_name || '').replace(/^✅\s*/, '').trim(), phone = String(src.customer_phone || '');
  if (!name && !phone) return [];
  const subs0 = await listAll(env, 'cust_push').catch(() => []);
  if (!subs0.length) return [];
  let adm = new Set();
  try { adm = new Set((await listAll(env, 'push_subs')).map(r => r.endpoint).filter(Boolean)); } catch (e) {}
  const subs = subs0.filter(s => s.c && (s.explicit === true || !adm.has(s.endpoint)));
  const byC = {}; subs.forEach(s => (byC[s.c] = byC[s.c] || []).push(s));
  const custs = await batchGet(env, 'customers', Object.keys(byC)).catch(() => []);
  const out = [];
  for (const m of custs){
    const MYK = ['m:' + m.__id, 'k:' + nn(m.name) + '#' + pn(m.phone)];
    const has = a => Array.isArray(src[a]) && src[a].some(v => MYK.indexOf(v) >= 0);
    let hit;
    if (has('ca_links')) hit = true;
    else if (src.ca_link) hit = MYK.indexOf(src.ca_link) >= 0;
    else if (has('ca_off')) hit = false;
    else { const keys = [nn(m.name)].concat((m.aliases || []).map(nn)).filter(Boolean), mp = pn(m.phone);
      hit = (mp && pn(phone) === mp) || (!!name && keys.includes(nn(name))); }
    if (hit) (byC[m.__id] || []).forEach(s => out.push(Object.assign({ c: m.__id }, s)));
  }
  return out;
}
const CUST_MSG = {
  dep: { ko: x => ({ title: '🚗 해피홈케어 팀이 출발했습니다', body: (x.min ? '약 ' + x.min + '분 후(' + x.at + ') 도착 예정입니다. ' : '') + '눌러서 실시간 위치와 도착 예정 시간을 확인하세요.' }),
         en: x => ({ title: '🚗 Our team is on the way', body: (x.min ? 'Arriving in about ' + x.min + ' min (' + x.at + '). ' : '') + 'Tap to see the live location and arrival time.' }) },
  near:{ ko: x => ({ title: '⏱ 곧 도착합니다', body: '해피홈케어 팀이 약 ' + (x.min || 2) + '분 후 도착합니다. 눌러서 위치를 확인하세요.' }),
         en: x => ({ title: '⏱ Arriving soon', body: 'Our team will arrive in about ' + (x.min || 2) + ' min. Tap to see the location.' }) },
  // 🏢 도착 (2026-12-05) — 스케쥴 「가드하우스 도착」 안내와 같은 뜻
  arr: { ko: x => ({ title: '🏢 가드하우스에 도착했습니다', body: '해피홈케어 팀이 출입 수속 후 곧 방문드리겠습니다.' }),
         en: x => ({ title: '🏢 We\'ve arrived at the guardhouse', body: 'We\'ll come up right after the entry check-in.' }) },
};
// kind: dep | near · key: 한 번만 보내기 위한 고정 이름 · url: /track?t=…
export async function custMove(env, job, kind, x, url, key){
  const priv = env && env.VAPID_PRIVATE_KEY; if (!priv) return { sent: 0 };
  const devs = await custDevsFor(env, job);
  let sent = 0;
  await Promise.all(devs.map(async s => {
    const k = 'trk-' + key + '-' + s.c;
    if (!(await once(env, k))) return;
    const lang = s.lang === 'en' ? 'en' : 'ko', m = CUST_MSG[kind][lang](x || {});
    const u = /^\/track\?/.test(url || '') ? url + '&lang=' + lang : url;   // 알림과 같은 언어의 화면으로 (2026-12-30)
    try { const st = await sendPush({ endpoint: s.endpoint, keys: s.keys }, { kind: 'cust', title: m.title, body: m.body, url: u, tag: 'hhc-trk-' + key }, priv); if (st >= 200 && st < 300) sent++; } catch (e) {}
  }));
  await trace(env, { st: 'cust-' + kind, devs: devs.length, sent });
  return { sent, devs: devs.length };
}
