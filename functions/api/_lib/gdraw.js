// ─────────────────────────────────────────────────────────────────────────────
// 👑 골드 이상 가입 축하 「황금 카드 뽑기」 — 참여 자격·공개 정보 공용 판정 (2027-01)
//   쓰는 곳: functions/api/golddraw.js(고객 화면 창구) · functions/api/my.js(마이페이지 카드)
//   ⚠️ 관리자 화면 golddraw-admin.html 의 gdWhy() 가 같은 규칙을 화면에서 계산합니다. 규칙을 바꾸면 둘 다 고칩니다.
//
//   gdraw_events/{id}         title_ko·title_en·from·to(계약일 기준 행사 기간)·grace(종료 뒤에도 뽑을 수 있는 일수)
//                             status(live/draft)·renew(갱신 계약 포함)·notes_ko[]·notes_en[]·prizes[]{id,amt,w,q}
//                             used{경품ID: 당첨 수}  ← 서버(추첨)와 관리자 「당첨 취소」만 고침
//   gdraw_wins/{eid}_{key}    key = 공동계약이면 joint_id, 아니면 계약 문서ID → 문서ID 자체가 중복 참여를 막음
//   ⚠️ 연말 룰렛(draw_events·draw_wins)과는 다른 행사입니다. 서로 읽거나 고치지 않습니다.
// ─────────────────────────────────────────────────────────────────────────────
const TIERS = ['gold', 'diamond', 'titanium', 'special'];
const arr = v => Array.isArray(v) ? v.map(x => String(x || '')).filter(x => x.trim()) : [];
const isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

export const myToday = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);   // 말레이시아 날짜
export const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const tierOf = c => String((c && c.package_id) || '').toLowerCase().replace(/-biz$/, '');

// 뽑을 수 있는 마지막 날 = 행사 종료일 + grace(기본 14일)
export function drawTo(ev){
  const g = ev.grace === undefined || ev.grace === null || ev.grace === '' ? 14 : Math.max(0, parseInt(ev.grace, 10) || 0);
  return isDay(ev.to) ? addDays(ev.to, g) : '';
}
// 경품 남은 수량 (q 가 비어 있으면 무제한)
export function leftOf(ev, p){
  if (p.q === null || p.q === undefined || p.q === '') return Infinity;
  return Math.max(0, (parseInt(p.q, 10) || 0) - (parseInt((ev.used || {})[p.id], 10) || 0));
}
export const pool = ev => (Array.isArray(ev.prizes) ? ev.prizes : [])
  .filter(p => p && p.id && (parseFloat(p.amt) || 0) > 0 && (parseFloat(p.w) || 0) > 0 && leftOf(ev, p) > 0);

const openPeriod = (ev, t) => ev && ev.status === 'live' && isDay(ev.from) && isDay(ev.to) && ev.from <= t && ev.to >= t;   // 가입 기간 중
const openDraw = (ev, t) => ev && ev.status === 'live' && isDay(ev.from) && isDay(ev.to) && ev.from <= t && drawTo(ev) >= t;   // 뽑기 기간 중 (grace 포함)
const latest = list => list.sort((a, b) => String(b.from || '').localeCompare(String(a.from || '')))[0] || null;

// 지금 가입하면 참여할 수 있는 행사 (없으면 null)
export const currentEvent = (all, t = myToday()) => latest((all || []).filter(e => openPeriod(e, t)));
// 이 계약의 계약일이 드는 행사 — 뽑기 기간이 남은 것 먼저, 없으면 이미 끝난 공개 행사
export function eventFor(all, ct, t = myToday()){
  const d = String((ct && ct.contract_date) || '').slice(0, 10);
  const inP = (all || []).filter(e => e && e.status === 'live' && isDay(e.from) && isDay(e.to) && isDay(d) && e.from <= d && e.to >= d);
  return latest(inP.filter(e => openDraw(e, t))) || latest(inP.filter(e => e.from <= t));
}

// 당첨 기록의 문서ID 후보 — 첫 번째가 저장할 자리. 공동계약으로 바뀌기 전에 뽑았으면 계약 문서ID 자리에 있을 수 있어 둘 다 봄
export function winKeys(ct){
  const j = String((ct && ct.joint_id) || '').trim(), id = String((ct && ct.__id) || '');
  return (j && !/[/`]/.test(j) ? [j, id] : [id]).filter(Boolean);
}
export const winIds = (eid, ct) => winKeys(ct).map(k => eid + '_' + k);
export const isRep = ct => !(ct && ct.joint_id) || (parseInt(ct.joint_seq, 10) || 1) === 1;

// 이 계약이 이 행사에 참여할 수 있는가 → 안 되면 이유, 되면 ''  (이미 뽑았는지는 여기서 보지 않음)
export function whyNot(ev, ct, t = myToday()){
  if (!TIERS.includes(tierOf(ct))) return 'tier';
  if (ct.contract_kind === 'transfer') return 'transfer';
  if (ct.status === 'ended') return 'ended';
  if (!ev) return 'period';
  const d = String(ct.contract_date || '').slice(0, 10);
  if (ev.status !== 'live' || !isDay(ev.from) || !isDay(ev.to) || !isDay(d) || d < ev.from || d > ev.to || t < ev.from) return 'period';
  if (ct.contract_kind === 'renewal' && ev.renew === false) return 'renew';
  if (!isRep(ct)) return 'joint';
  if (drawTo(ev) < t) return 'late';
  if (!((parseFloat(ct.amount_paid) || 0) > 0)) return 'unpaid';
  if (!pool(ev).length) return 'sold-out';
  return '';
}

// 고객 화면에 내보낼 행사 정보 — 비중(w)·수량(q)·당첨 수(used)는 절대 내보내지 않음
export function pubEvent(ev, t = myToday()){
  if (!ev) return null;
  return {
    id: ev.__id, title_ko: ev.title_ko || '', title_en: ev.title_en || ev.title_ko || '',
    from: ev.from || '', to: ev.to || '', draw_to: drawTo(ev), live: openPeriod(ev, t),
    prizes: (Array.isArray(ev.prizes) ? ev.prizes : []).filter(p => p && p.id && (parseFloat(p.amt) || 0) > 0)
      .map(p => ({ amt: parseFloat(p.amt) || 0, out: leftOf(ev, p) <= 0 })).sort((a, b) => b.amt - a.amt),
    notes_ko: arr(ev.notes_ko), notes_en: arr(ev.notes_en).length ? arr(ev.notes_en) : arr(ev.notes_ko),
  };
}
export const pubWin = w => w && w.void !== true
  ? { amt: parseFloat(w.amt) || 0, code: w.code || '', at: w.at || '', credited: w.credited === true, credited_at: w.credited_at || '' } : null;

// 계약 1건의 지금 상태 → { ev, me }   wins = 이 계약의 당첨 문서들(취소 포함)
export function stateOf(all, ct, wins, t = myToday()){
  const mine = (wins || []).slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  let ev = eventFor(all, ct, t);
  const hit = ev ? mine.find(w => w.eid === ev.__id) : mine[0];
  const base = { name: ct.name || '', tier: tierOf(ct) };
  if (hit && isRep(ct)){   // 이미 뽑음 — 행사가 끝났어도 당첨 내역은 보임 (취소된 당첨이면 win 은 null)
    ev = (all || []).find(e => e.__id === hit.eid) || ev;
    return { ev, win: hit, me: { can: false, why: 'done', ...base, win: pubWin(hit) } };
  }
  const why = whyNot(ev, ct, t);
  return { ev: ev || currentEvent(all, t), win: null, me: { can: !why, why, ...base, win: null } };
}
