// ─────────────────────────────────────────────────────────────────────────────
// /api/mincharge — 최저청구금액 안내 「진행 · 취소」 (2026-12-27)
//  의뢰 품목의 실 서비스 이용금액이 최저청구금액(RM 320) 이하일 때, 관리자(의뢰관리 「⚖️ 최저청구 안내 보내기」)가 고객에게 물어보면
//  requests.min_offer = { id, state:'open', amt, min:320, items(보낼 때 품목 사본), at, sent_at, sent_n }
//  고객 화면 /mincharge?r=의뢰ID 에서 「진행」 → state 'agreed' · 「취소」 → 'declined' (+ answered_at). 관리자가 거두면 'off'.
//  「품목 · 수량 추가하기」 → 의뢰접수 화면 고치기 모드(/request?edit=의뢰ID)에서 이 창구로 저장 → 'edited' (새 의뢰를 만들지 않음)
//  바뀐 품목의 금액이 320 을 넘으면 관리자가 「금액 확인 안내」를 보냄 → 새 id · state 'confirmed' (amt = 확정 금액). 고객은 진행/취소를 답하지 않지만(409 not-open) 품목은 open 과 똑같이 고칠 수 있음 → 'edited'
//  의뢰의 status 는 바꾸지 않음 — 취소를 골라도 관리자가 확인한 뒤 정리합니다.
//
//  GET  /api/mincharge?id=의뢰ID → { ok, doc:{condo_name,condo_unit,lang,items}, offer:{id,state,amt,min,answered_at} | null }
//       품목이 안내를 보낸 뒤 바뀌었으면 state 'changed' (고를 수 없음). 전화번호 · 메모 · 추천인은 내보내지 않음.
//       품목을 고칠 수 있을 때(open · confirmed, 예약전환 전)만 edit:true 와 doc.items_struct(배열)를 더함
//  POST /api/mincharge {id, oid, act:'agree'|'decline'} → { ok, state } (409 no-offer | not-open | items-changed)
//  POST /api/mincharge {id, oid, act:'items', items, items_struct} → { ok, state:'edited' } — 원래 의뢰의 품목을 고침 (items · items_struct = /api/request 와 같은 JSON 글자)
//       requests.items · items_struct · prev_items{items,at}(바뀌기 전 품목) + min_offer.state 만 저장. (409 위와 같음 + converted | 400 no-change | bad-items | too-big)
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
// ── 품목 고치기 (act:'items') ──
const MAX = { items: 8000, items_struct: 20000 };   // functions/api/request.js 와 같은 값
const S = (v) => (v == null ? '' : String(v));
function arrOf(s){ let a; try { a = JSON.parse(S(s)); } catch (e) { return null; } return Array.isArray(a) ? a : null; }
// 글은 다듬지 않고 그대로 (고치지 않은 줄이 저장 뒤에도 원래와 같게)
function rawItems(s){ const a = arrOf(s); return a && a.map(x => ({ cat: S(x && x.cat), svc: S(x && x.svc), qty: S(x && x.qty) })); }
// 정해진 칸만 — 그 밖의 칸은 버림
function structOf(a){
  return (Array.isArray(a) ? a : []).map(x => {
    x = x && typeof x === 'object' ? x : {};
    const q = parseInt(x.qty, 10), sq = parseInt(x.sqft, 10);
    const o = { catId: S(x.catId), grpKo: x.grpKo ? S(x.grpKo) : null, svcKo: x.svcKo ? S(x.svcKo) : null, free: !!x.free, text: S(x.text), qty: q > 0 ? q : 1 };
    if (sq > 0) o.sqft = Math.min(sq, 99999);
    return o;
  });
}
const lineKey = (x) => JSON.stringify([x.cat.trim(), x.svc.trim(), x.qty.trim()]);
const listKey = (a) => a.map(lineKey).sort().join('\n');   // 순서만 다른 것은 바뀐 것이 아님
const canEdit = (o) => o.state === 'open' || o.state === 'confirmed';   // 고객이 품목을 고칠 수 있는 안내
const editable = (r, o) => !!(o && canEdit(o) && !r.converted_to_booking && rawItems(r.items) && sameItems(o.items, r.items));
// 고객이 보낸 품목 → {items, items_struct} 또는 {err}
function readEdit(q, r){
  if (typeof q.items !== 'string' || typeof q.items_struct !== 'string') return { err: 'bad-items' };
  if (q.items.length > MAX.items || q.items_struct.length > MAX.items_struct) return { err: 'too-big' };
  const items = rawItems(q.items), st = arrOf(q.items_struct), old = rawItems(r.items) || [];
  if (!items || !items.length || !st || st.length !== items.length) return { err: 'bad-items' };
  const had = new Set(old.map(lineKey));
  const struct = structOf(st);
  for (let i = 0; i < items.length; i++) {
    const x = items[i];
    if (!x.svc.trim() && !x.cat.trim()) return { err: 'bad-items' };
    // 수량은 1~99 — 원래 의뢰에 있던 줄 그대로면 그 글을 지킴 (관리자가 적은 다른 모양의 수량)
    if (!/^[1-9]\d?$/.test(x.qty) && !had.has(lineKey(x))) return { err: 'bad-items' };
    if (/^\d+$/.test(x.qty) && +x.qty > 0) struct[i].qty = +x.qty;   // 글과 구조의 수량이 어긋나지 않게
  }
  if (listKey(items) === listKey(old)) return { err: 'no-change' };
  const out = { items: JSON.stringify(items), items_struct: JSON.stringify(struct) };
  return out.items.length > MAX.items || out.items_struct.length > MAX.items_struct ? { err: 'too-big' } : out;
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
    const state = canEdit(o) && !sameItems(o.items, r.items) ? 'changed' : (o.state || 'open');
    const edit = editable(r, o);
    if (edit) { doc.items = rawItems(r.items); doc.items_struct = structOf(arrOf(r.items_struct)); }
    return json({ ok: true, edit, doc, offer: { id: o.id, state, amt: +o.amt, min: +o.min || 320, answered_at: o.answered_at || '' } });
  } catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
}

export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'mcw', 20)) return fail('too many requests', 429);
  let q; try { q = await request.json(); } catch (e) { return fail('bad request', 400); }
  const id = String((q && q.id) || '').trim(), oid = String((q && q.oid) || ''), act = q && q.act;
  if (!ID_RE.test(id)) return fail('no-id', 400);
  if (act !== 'agree' && act !== 'decline' && act !== 'items') return fail('bad-act', 400);
  try {
    const r = await getDoc(env, 'requests', id);
    if (!r) return fail('not-found', 404);
    const o = offerOf(r);
    if (!o || String(o.id) !== oid) return fail('no-offer', 409);
    if (act === 'items' ? !canEdit(o) : o.state !== 'open') return fail('not-open', 409);
    if (!sameItems(o.items, r.items)) return fail('items-changed', 409);
    if (act === 'items') {
      // 예약으로 넘긴 의뢰는 예약 품목이 따로 있으므로 여기서 고치지 않음 → 왓츠앱 안내
      if (r.converted_to_booking) return fail('converted', 409);
      const e = readEdit(q, r);
      if (e.err) return fail(e.err, 400);
      const at = new Date().toISOString();
      await patchDoc(env, 'requests', id, { items: e.items, items_struct: e.items_struct, prev_items: { items: S(r.items), at }, min_offer: { ...o, state: 'edited', answered_at: at } });
      await sendAdminPush(env, 'min_edit', { od: id }).catch(() => null);
      return json({ ok: true, state: 'edited' });
    }
    const state = act === 'agree' ? 'agreed' : 'declined';
    // 이미 예약으로 넘긴 의뢰의 답도 그대로 기록 (의뢰관리 카드에 보임)
    await patchDoc(env, 'requests', id, { min_offer: { ...o, state, answered_at: new Date().toISOString() } });
    await sendAdminPush(env, act === 'agree' ? 'min_agree' : 'min_decline', { od: id }).catch(() => null);
    return json({ ok: true, state });
  } catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
}
