// ─────────────────────────────────────────────────────────────────────────────
// GET /api/acct?k={회계관리 열쇠}&from=YYYY-MM-DD&to=YYYY-MM-DD   → 회계관리 앱(acct.html) 인보이스 목록  (2026-12-08)
// GET /api/acct?manifest=1&k={열쇠}                                → 홈 화면 설치용 manifest
//
//  · 열쇠: settings/acct_link { admin_key, zero, staff:[{id,name,key,off,created_at,updated_at}] }
//          관리자 화면 acct-admin.html 에서 직원을 추가하면 직원마다 열쇠가 생김(직원 일정표 열쇠와 별개).
//          off === true(잠시 멈춤)인 직원은 열리지 않음. admin_key 는 관리자 화면 「내역 보기」 전용.
//  · &t=exp (2026-12-08) → 💰 비용관리: 비용청구 항목(expense_items) {id,date,cat,amount,note,claimed,photos[{url,thumb}]}
//      기간은 항목 날짜(date) 기준. 청구서(expense_claims)·은행 계좌는 보내지 않음.
//  · 청구액 0원 인보이스: settings/acct_link.zero === true 일 때만 직원에게 보냄 (관리자 열쇠는 항상 받음)
//  · 기간은 최대 400일. 인보이스 날짜(date, YYYY-MM-DD) 기준.
//  · 보내는 것: 인보이스 번호 · 날짜 · 고객명 · 상태 · 금액(청구액·서비스 총액·적립금/상품권/포인트 차감·세금·입금액·보증금 상계)·보증금 영수 여부만.
//    전화번호 · 주소 · 이메일 · 메모는 보내지 않는다. 자세한 내용은 고객용 인보이스 화면(hhc-invoice?view=)으로 연다.
//  · 💰 예약보증금 (2026-12-15) — 실제 입금은 한 번만:
//      영수 인보이스(dep_receipt:true) → dr:true · 매출(청구 합계)이 아니라 보증금(선수금) · 받은 날 입금으로 셈
//      서비스 인보이스 payments 의 {kind:'dep', amt, bk} 줄 → off(보증금 상계)로 따로, 입금(paid)에서 뺌
//        단, 그 예약(bk)의 영수 인보이스가 없으면(예전 방식) 그 금액은 그대로 입금으로 둠 → 입금이 빠지지 않게
//      payments 는 서버에서 kind·amt 로만 계산하고, 앱에는 합계(off)만 보냄
//  · ✏️ 상태 바꾸기 (2026-12-20) — POST /api/acct  {k: 관리자 열쇠(admin_key)만, doc: 인보이스 문서ID, st: billing|paid|overdue}
//      인보이스 화면(hhc-invoice)의 상태 바꾸기와 똑같이 status 만 고치고, paid 면 paidDate=오늘(말레이시아)을 함께 넣는다.
//      직원 열쇠로는 바꿀 수 없다(보기만). 없는 문서는 만들지 않는다.
//  · 속도: 인보이스 전체를 필요한 칸만(mask) 가볍게 받아 서버 인스턴스에 60초 기억.
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, listAll, patchDoc, json, fail, rateLimited, originAllowed } from './_lib/fs.js';

const MASK = ['id', 'date', 'status', 'total', 'paidAmount', 'creditUse', 'voucherAmt', 'pointUse', 'currency',
  'customer.name', '_t.tax', 'cust_hidden', 'dep_receipt', 'dep_bk', 'payments'];
let CACHE = null, CACHE_AT = 0;
const EXP_MASK = ['date', 'cat', 'amount', 'note', 'claimed', 'photos'];
let ECACHE = null, ECACHE_AT = 0;
function erow(x){
  const ph = (Array.isArray(x.photos) ? x.photos : []).filter(p => p && /^https:\/\/firebasestorage\.googleapis\.com\//.test(String(p.url || '')))
    .map(p => ({ url: String(p.url), thumb: String(p.thumb || p.url) }));
  return { id: x.__id, date: String(x.date || ''), cat: String(x.cat || '기타'), amount: r2(x.amount), note: String(x.note || ''), claimed: x.claimed === true, photos: ph };
}

const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function manifest(k){
  const q = k ? '?k=' + encodeURIComponent(k) : '';
  return new Response(JSON.stringify({
    name: 'HHC 회계관리', short_name: 'HHC 회계관리', id: '/acct', start_url: '/acct' + q, scope: '/acct',
    display: 'standalone', background_color: '#F6F8FC', theme_color: '#0E2350',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }]
  }), { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-store' } });
}

// 인보이스 1건 → 목록 한 줄
//  depSet: 영수 인보이스가 있는 예약ID 모음 (없으면 상계하지 않음)
export function row(x, depSet){
  const total = r2(x.total);
  const credit = r2(x.creditUse), voucher = r2(x.voucherAmt), pts = r2(x.pointUse);
  const st = x.status === 'paid' ? 'paid' : x.status === 'overdue' ? 'overdue' : 'billing';
  const paidAll = st === 'paid' ? total : Math.min(total, Math.max(0, r2(x.paidAmount)));
  const dr = x.dep_receipt === true;
  let off = 0;
  if (!dr && Array.isArray(x.payments)){
    for (const p of x.payments){
      if (p && p.kind === 'dep' && (!depSet || depSet.has(String(p.bk || '')))) off += Number(p.amt) || 0;
    }
  }
  off = Math.min(r2(off), paidAll);
  return {
    id: String(x.id || x.__id), doc: x.__id, date: String(x.date || ''), name: String((x.customer && x.customer.name) || ''),
    st, total, gross: r2(total + credit + voucher + pts), credit, voucher: r2(voucher + pts),
    tax: r2(x._t && x._t.tax), paid: r2(paidAll - off), off, due: r2(total - paidAll), cur: String(x.currency || 'RM'),
    zero: total <= 0.005, dr
  };
}

export async function onRequestGet(context){
  const { request, env } = context;
  const q = new URL(request.url).searchParams;
  const k = String(q.get('k') || '').trim().slice(0, 80);
  if (q.get('manifest')) return manifest(/^[A-Za-z0-9_-]{8,80}$/.test(k) ? k : '');
  if (rateLimited(request, 'acct', 60)) return fail('too many requests', 429);
  if (!k) return fail('no-key', 403);
  const from = String(q.get('from') || ''), to = String(q.get('to') || '');
  if (!DATE_RE.test(from) || !DATE_RE.test(to) || from > to) return fail('bad-range', 400);
  if ((Date.parse(to) - Date.parse(from)) / 864e5 > 400) return fail('bad-range', 400);
  try{
    const now = Date.now(), exp = q.get('t') === 'exp';
    const [st, all] = await Promise.all([
      getDoc(env, 'settings', 'acct_link'),
      exp ? ((ECACHE && now - ECACHE_AT < 60e3) ? ECACHE : listAll(env, 'expense_items', 300, EXP_MASK))
          : ((CACHE && now - CACHE_AT < 60e3) ? CACHE : listAll(env, 'invoices', 300, MASK))
    ]);
    if (exp){ if (all !== ECACHE){ ECACHE = all; ECACHE_AT = now; } }
    else if (all !== CACHE){ CACHE = all; CACHE_AT = now; }
    if (!st) return fail('bad-key', 403);
    const isAdmin = !!(st.admin_key && st.admin_key === k);
    const staff = isAdmin ? null : (Array.isArray(st.staff) ? st.staff : []).find(x => x && x.key === k && x.off !== true);
    if (!isAdmin && !staff) return fail('bad-key', 403);
    if (exp){
      const rows = all.map(erow).filter(r => DATE_RE.test(r.date) && r.date >= from && r.date <= to)
        .sort((a, b) => b.date.localeCompare(a.date));
      return json({ ok: true, t: 'exp', staff: isAdmin ? '' : String(staff.name || ''), admin: isAdmin, from, to, rows });
    }
    const showZero = isAdmin || st.zero === true;
    const depSet = new Set();
    for (const x of all) if (x.dep_receipt === true && x.dep_bk) depSet.add(String(x.dep_bk));
    const rows = [];
    for (const x of all){
      const d = String(x.date || '');
      if (!DATE_RE.test(d) || d < from || d > to) continue;
      const r = row(x, depSet);
      if (r.zero && !showZero) continue;
      rows.push(r);
    }
    rows.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    return json({ ok: true, staff: isAdmin ? '' : String(staff.name || ''), admin: isAdmin, zero: showZero, zeroSet: st.zero === true, from, to, rows });
  }catch(e){
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}

export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'acct-st', 30)) return fail('too many requests', 429);
  let b; try { b = await request.json(); } catch (e) { return fail('bad request', 400); }
  const k = String((b && b.k) || '').trim().slice(0, 80);
  const doc = String((b && b.doc) || '').trim();
  const st = String((b && b.st) || '');
  if (!k) return fail('no-key', 403);
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(doc)) return fail('bad-id', 400);
  if (!['billing', 'paid', 'overdue'].includes(st)) return fail('bad-status', 400);
  try{
    const set = await getDoc(env, 'settings', 'acct_link');
    if (!set || !set.admin_key || set.admin_key !== k) return fail('bad-key', 403);
    const inv = await getDoc(env, 'invoices', doc);
    if (!inv) return fail('not-found', 404);
    const upd = { status: st };
    if (st === 'paid') upd.paidDate = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);
    await patchDoc(env, 'invoices', doc, upd);
    CACHE = null;
    return json({ ok: true, st, paidDate: upd.paidDate || null });
  }catch(e){
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}
