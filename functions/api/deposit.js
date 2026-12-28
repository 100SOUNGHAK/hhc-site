// ─────────────────────────────────────────────────────────────────────────────
// /api/deposit — 💰 예약보증금 안내장 (2026-12-15)
//  관리자(예약관리 ⋮ 「💰 예약보증금 안내」 · 고객 상세 의뢰·예약 칸)가 예약에 보증금을 걸면
//  bookings.deposit = { amt, due, why:'far'|'repeat'|'etc', note, state, at, sent_at, sent_n,
//                       paid_at, paid_amt, said_at, inv, applied_amt, applied_at }
//  bookings.dep_state = deposit.state 와 같은 값 (인보이스 화면이 「납부완료」 보증금을 찾을 때 씀)
//    state : draft(저장만) · sent(안내함 · 미납) · paid(납부완료 · 상계 전) · applied(인보이스에서 상계됨)
//            waived(면제) · kept(취소로 환불 불가 처리) · refund(돌려드림) · off(안내 거둠)
//  예약 없이 보낸 보증금(2026-12-28)도 bookings 문서 — status:'deposit' · booking_date:'' (예약 아님). 여기서는 예약과 똑같이 처리
//  고객 화면 /deposit?b=예약ID 에서 금액 · 계좌 · 기한 · 규정 · 상계 방법을 보고 「송금했어요」 알림을 보낼 수 있음
//
//  GET  /api/deposit?id=예약ID → { ok, doc:{고객에게 보여 줄 칸만}, dep:{…} }
//  POST /api/deposit {id, act:'said'} → deposit.said_at 기록 + 관리자 푸시 (dep_said). 이미 납부완료면 그대로 ok
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, patchDoc, json, fail, rateLimited, originAllowed } from './_lib/fs.js';
import { sendAdminPush } from './_lib/push.js';

const pub = b => ({
  customer_name: b.customer_name || '', customer_address: b.customer_address || '', customer_lang: b.customer_lang || 'ko',
  booking_items: b.booking_items || '', booking_date: b.booking_date || '', booking_time: b.booking_time || '', status: b.status || '',
});
const depOf = b => {
  const d = b && b.deposit;
  if (!d || typeof d !== 'object') return null;
  return {
    amt: +d.amt || 0, due: String(d.due || ''), why: String(d.why || ''), state: String(d.state || ''),
    sent_at: d.sent_at || '', paid_at: d.paid_at || '', paid_amt: +d.paid_amt || 0, said_at: d.said_at || '',
    inv: d.inv || '', applied_amt: +d.applied_amt || 0, applied_at: d.applied_at || '',
  };
};

export async function onRequestGet(context){
  const { request, env } = context;
  if (rateLimited(request, 'dep', 120)) return fail('too many requests', 429);
  const id = (new URL(request.url).searchParams.get('id') || '').trim();
  if (!id || id.length > 200) return fail('no-id', 400);
  try {
    const b = await getDoc(env, 'bookings', id);
    if (!b) return fail('not-found', 404);
    return json({ ok: true, doc: pub(b), dep: depOf(b) });
  } catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
}

export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'depw', 10)) return fail('too many requests', 429);
  let q; try { q = await request.json(); } catch (e) { return fail('bad request', 400); }
  const id = String((q && q.id) || '').trim();
  if (!id || id.length > 200) return fail('no-id', 400);
  if (!q || q.act !== 'said') return fail('bad-act', 400);
  try {
    const b = await getDoc(env, 'bookings', id);
    if (!b) return fail('not-found', 404);
    const d = b.deposit;
    if (!d || typeof d !== 'object') return fail('no-deposit', 409);
    if (d.state !== 'sent' && d.state !== 'draft') return json({ ok: true, state: d.state });
    const now = new Date().toISOString();
    await patchDoc(env, 'bookings', id, { deposit: { ...d, said_at: now } });
    await sendAdminPush(env, 'dep_said', { od: id }).catch(() => null);
    return json({ ok: true, state: d.state, said_at: now });
  } catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
}
