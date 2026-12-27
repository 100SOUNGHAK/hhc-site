// ─────────────────────────────────────────────────────────────────────────────
// /api/mincharge — 최저청구금액 안내 「진행 · 취소」 (2026-12-27)
//  의뢰 품목의 실 서비스 이용금액이 최저청구금액(RM 320) 이하일 때, 관리자(의뢰관리 「⚖️ 최저청구 안내 보내기」)가 고객에게 물어보면
//  requests.min_offer = { id, state:'open', amt, min:320, items(보낼 때 품목 사본), at, sent_at, sent_n }
//  고객 화면 /mincharge?r=의뢰ID 에서 「진행」 → state 'agreed' · 「취소」 → 'declined' (+ answered_at). 관리자가 거두면 'off'.
//  의뢰의 status 는 바꾸지 않음 — 취소를 골라도 관리자가 확인한 뒤 정리합니다.
//
//  GET  /api/mincharge?id=의뢰ID → { ok, doc:{condo_name,condo_unit,lang,items}, offer:{id,state,amt,min,answered_at} | null }
//       품목이 안내를 보낸 뒤 바뀌었으면 state 'changed' (고를 수 없음). 전화번호 · 메모 · 추천인은 내보내지 않음.
//  POST /api/mincharge {id, oid, act:'agree'|'decline'} → { ok, state } (409 no-offer | not-open | items-changed)
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, patchDoc, json, fail, rateLimited, originAllowed } from './_lib/fs.js';
import { sendAdminPush } from './_lib/push.js';

const ID_RE = /^[A-Za-z0-9_-]{4,80}$/;   // 고객 화면(mincharge.html)과 같은 규칙
function itemsOf(s){
  let a; try { a = JSON.parse(String(s || '[]')); } catch (e) { return null; }
  return Array.isArray(a) ? a.map(x => ({ cat: String((x && x.cat) || '').trim(), svc: String((x && x.svc) || '').trim(), qty: String((x && x.qty) || '').trim() })) : null;
}
// 품목 · 수량이 같은지 — 저장 모양(칸 순서 · 숫자/글자)만 다른 것은 같은 것으로 봄. request-admin.html mcSame 과 같은 규칙
function sameItems(a, b){
  if (String(a || '') === String(b || '')) return true;
  const x = itemsOf(a), y = itemsOf(b);
  return !!x && !!y && JSON.stringify(x) === JSON.stringify(y);
}
function offerOf(r){
  const o = r && r.min_offer;
  return o && typeof o === 'object' && !Array.isArray(o) && o.id && +o.amt > 0 ? o : null;
}

export async function onRequestGet(context){
  const { request, env } = context;
  if (rateLimited(request, 'mc', 120)) return fail('too many requests', 429);
  const id = (new URL(request.url).searchParams.get('id') || '').trim();
  if (!ID_RE.test(id)) return fail('no-id', 400);
  try {
    const r = await getDoc(env, 'requests', id);
    if (!r) return fail('not-found', 404);
    const o = offerOf(r);
    const doc = { condo_name: r.condo_name || r.condo || '', condo_unit: r.condo_unit || '', lang: r.lang === 'en' ? 'en' : 'ko', items: itemsOf(r.items) || [] };
    if (!o) return json({ ok: true, doc, offer: null });
    const state = o.state === 'open' && !sameItems(o.items, r.items) ? 'changed' : (o.state || 'open');
    return json({ ok: true, doc, offer: { id: o.id, state, amt: +o.amt, min: +o.min || 320, answered_at: o.answered_at || '' } });
  } catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
}

export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'mcw', 20)) return fail('too many requests', 429);
  let q; try { q = await request.json(); } catch (e) { return fail('bad request', 400); }
  const id = String((q && q.id) || '').trim(), oid = String((q && q.oid) || ''), act = q && q.act;
  if (!ID_RE.test(id)) return fail('no-id', 400);
  if (act !== 'agree' && act !== 'decline') return fail('bad-act', 400);
  try {
    const r = await getDoc(env, 'requests', id);
    if (!r) return fail('not-found', 404);
    const o = offerOf(r);
    if (!o || String(o.id) !== oid) return fail('no-offer', 409);
    if (o.state !== 'open') return fail('not-open', 409);
    if (!sameItems(o.items, r.items)) return fail('items-changed', 409);
    const state = act === 'agree' ? 'agreed' : 'declined';
    // 이미 예약으로 넘긴 의뢰의 답도 그대로 기록 (의뢰관리 카드에 보임)
    await patchDoc(env, 'requests', id, { min_offer: { ...o, state, answered_at: new Date().toISOString() } });
    await sendAdminPush(env, act === 'agree' ? 'min_agree' : 'min_decline', { od: id }).catch(() => null);
    return json({ ok: true, state });
  } catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
}
