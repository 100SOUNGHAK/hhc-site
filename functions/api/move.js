// ─────────────────────────────────────────────────────────────────────────────
// /api/move — 확정 예약 「일정 변경 동의」 (2026-12-15)
//  관리자(예약관리 ⋮ 「📆 일정 변경 동의 요청」)가 확정 예약에 새 후보 일정을 1개 이상 골라 보내면
//  bookings.move_offer = { id, from:{date,time}, slots:[{d,t}], force:{날짜:{시간:[예약ID…]}}, state:'open', at }
//  고객 화면 /move?b=예약ID 에서 하나를 골라 「동의」 → 이 API 가 예약 날짜·시간과 캘린더 자동 일정(미러)을 바꿈.
//  「기존 일정 유지」 → state 'kept' (예약은 그대로). 답이 없으면 그대로 open → 기존 확정 일정 유지.
//
//  GET  /api/move?id=예약ID → { ok, doc:{고객에게 보여 줄 칸만}, offer:{id,state,from,slots:[{d,t,st:'ok'|'taken'|'past'}],picked,answered_at} }
//  POST /api/move {id, oid, act:'agree', d, t}  → 예약 일정 변경 (409 slot-taken | slot-past | not-open | not-confirmed)
//       /api/move {id, oid, act:'keep'}         → 기존 일정 유지 기록
//  마감 기준은 고객 예약서와 같음(_lib/slot.js) — 그사이 다른 예약·캘린더 일정이 들어오면 그 후보는 「마감」
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, patchDoc, queryEq, createDoc, deleteDoc, json, fail, rateLimited, originAllowed } from './_lib/fs.js';
import { sendAdminPush } from './_lib/push.js';
import { tMin, busyMap, clash } from './_lib/slot.js';

const myNow = () => new Date(Date.now() + 8 * 3600e3);   // 말레이시아 시각
function isPast(d, t){
  const n = myNow(), T0 = n.toISOString().slice(0, 10);
  if (d < T0) return true;
  if (d > T0) return false;
  const m = tMin(t); return m != null && m <= n.getUTCHours() * 60 + n.getUTCMinutes();
}
function offerOf(b){
  const o = b && b.move_offer;
  if (!o || typeof o !== 'object' || !Array.isArray(o.slots)) return null;
  const slots = o.slots.filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(String(x.d || ''))).map(x => ({ d: String(x.d), t: String(x.t || '') }));
  return { ...o, slots };
}
const pub = b => ({
  customer_name: b.customer_name || '', customer_address: b.customer_address || '', customer_lang: b.customer_lang || 'ko',
  booking_items: b.booking_items || '', booking_date: b.booking_date || '', booking_time: b.booking_time || '', status: b.status || '',
});

export async function onRequestGet(context){
  const { request, env } = context;
  if (rateLimited(request, 'mv', 120)) return fail('too many requests', 429);
  const id = (new URL(request.url).searchParams.get('id') || '').trim();
  if (!id || id.length > 200) return fail('no-id', 400);
  try {
    const b = await getDoc(env, 'bookings', id);
    if (!b) return fail('not-found', 404);
    const o = offerOf(b);
    if (!o) return json({ ok: true, doc: pub(b), offer: null });
    let busy = {};
    if (o.state === 'open') { try { busy = await busyMap(env, id, o.slots.map(x => x.d)); } catch (e) { busy = {}; } }
    const slots = o.slots.map(x => ({ d: x.d, t: x.t,
      st: o.state !== 'open' ? 'ok' : isPast(x.d, x.t) ? 'past' : clash(busy, x.d, x.t, o.force || {}) ? 'taken' : 'ok' }));
    return json({ ok: true, doc: pub(b), offer: { id: o.id || '', state: o.state || 'open', from: o.from || null, slots, picked: o.picked || null, answered_at: o.answered_at || '', at: o.at || '' } });
  } catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
}

// 캘린더 자동 일정(미러 · schedules.booking_id) — 날짜·시간만 바꿈. 없으면 예약관리 syncBookingMirror 와 같은 모양으로 새로 만듦
async function moveMirror(env, id, b, d, t){
  const rows = await queryEq(env, 'schedules', 'booking_id', id, 20).catch(() => []);
  const ts = String(t || '').split('|')[0].replace(/[^0-9:]/g, '').slice(0, 5);
  if (rows.length) {
    await patchDoc(env, 'schedules', rows[0].__id, { date: d, time_s: ts, moved_at: new Date().toISOString() });
    for (const r of rows.slice(1)) await deleteDoc(env, 'schedules', r.__id).catch(() => {});
    return;
  }
  await createDoc(env, 'schedules', {
    date: d, title: (b.customer_name || '고객') + (b.booking_items ? ' — ' + b.booking_items : ''), time_s: ts, time_e: '', type: 'booking',
    customer_name: b.customer_name || '', items: b.booking_items || '',
    memo: [b.customer_address ? '📍 ' + b.customer_address : '', b.customer_phone ? '📞 ' + b.customer_phone : '', b.booking_items ? '🔧 ' + b.booking_items : '', b.booking_memo ? '📝 ' + b.booking_memo : ''].filter(Boolean).join(' · '),
    booking_id: id, created_at: new Date().toISOString(),
  });
}

export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'mvw', 20)) return fail('too many requests', 429);
  let q; try { q = await request.json(); } catch (e) { return fail('bad request', 400); }
  const id = String((q && q.id) || '').trim(), oid = String((q && q.oid) || ''), act = q && q.act;
  if (!id || id.length > 200) return fail('no-id', 400);
  if (act !== 'agree' && act !== 'keep') return fail('bad-act', 400);
  try {
    const b = await getDoc(env, 'bookings', id);
    if (!b) return fail('not-found', 404);
    const o = offerOf(b);
    if (!o || (o.id || '') !== oid) return fail('no-offer', 409);
    if (o.state !== 'open') return fail('not-open', 409);
    if (b.status !== 'confirmed') return fail('not-confirmed', 409);
    const now = new Date().toISOString();
    if (act === 'keep') {
      await patchDoc(env, 'bookings', id, { move_offer: { ...o, state: 'kept', answered_at: now } });
      await sendAdminPush(env, 'booking_keep', { od: id }).catch(() => null);
      return json({ ok: true, state: 'kept' });
    }
    const d = String(q.d || ''), t = String(q.t || '');
    const s = o.slots.find(x => x.d === d && x.t === t);
    if (!s) return fail('bad-slot', 400);
    if (isPast(d, t)) return fail('slot-past', 409);
    const busy = await busyMap(env, id, [d]);
    if (clash(busy, d, t, o.force || {})) return fail('slot-taken', 409);
    const from = { date: b.booking_date || '', time: b.booking_time || '', at: now };
    await patchDoc(env, 'bookings', id, {
      booking_date: d, booking_time: t, prev_slot: from, moved_at: now,
      move_offer: { ...o, state: 'agreed', picked: { d, t }, answered_at: now },
    });
    let mirror = true;
    try { await moveMirror(env, id, b, d, t); } catch (e) { mirror = false; }   // 예약은 이미 바뀜 — 캘린더는 관리 화면에서 다시 맞출 수 있음
    await sendAdminPush(env, 'booking_move', { od: id }).catch(() => null);
    return json({ ok: true, state: 'agreed', booking_date: d, booking_time: t, mirror });
  } catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
}
