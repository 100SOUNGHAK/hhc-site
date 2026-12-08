// ─────────────────────────────────────────────────────────────────────────────
// GET /api/invlist?k={직원 링크 열쇠}&from=YYYY-MM-DD&to=YYYY-MM-DD   → 인보이스 내역 앱(invlist.html) 목록  (2026-12-08)
// GET /api/invlist?manifest=1&k={열쇠}                                → 홈 화면 설치용 manifest
//
//  · 열쇠: settings/work_link.staff[] 중 inv === true 로 켠 직원만 (관리자 앱 「직원 일정표 → 🔗 직원 링크」에서 직원마다 켜고 끔)
//          settings/work_link.admin_key(관리자 열쇠)는 항상 허용
//  · 청구액 0원 인보이스: settings/work_link.inv_zero === true 일 때만 직원에게 보냄 (관리자 열쇠는 항상 받음 · zero 표시)
//  · 기간은 최대 400일. 인보이스 날짜(date, YYYY-MM-DD) 기준.
//  · 보내는 것: 인보이스 번호 · 날짜 · 고객명 · 상태 · 금액(청구액·서비스 총액·적립금/상품권/포인트 차감·세금·입금액)만.
//    전화번호 · 주소 · 이메일 · 메모는 보내지 않는다. 자세한 내용은 고객용 인보이스 화면(hhc-invoice?view=)으로 연다.
//  · 속도: 인보이스 전체를 필요한 칸만(mask) 가볍게 받아 서버 인스턴스에 60초 기억.
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, listAll, json, fail, rateLimited } from './_lib/fs.js';

const MASK = ['id', 'date', 'status', 'total', 'paidAmount', 'creditUse', 'voucherAmt', 'pointUse', 'currency',
  'customer.name', '_t.tax', 'cust_hidden'];
let CACHE = null, CACHE_AT = 0;

const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function manifest(k){
  const q = k ? '?k=' + encodeURIComponent(k) : '';
  return new Response(JSON.stringify({
    name: 'HHC Invoice Book', short_name: 'HHC Invoices', id: '/invlist', start_url: '/invlist' + q, scope: '/invlist',
    display: 'standalone', background_color: '#F6F8FC', theme_color: '#0E2350',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }]
  }), { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-store' } });
}

// 인보이스 1건 → 목록 한 줄
export function row(x){
  const total = r2(x.total);
  const credit = r2(x.creditUse), voucher = r2(x.voucherAmt), pts = r2(x.pointUse);
  const st = x.status === 'paid' ? 'paid' : x.status === 'overdue' ? 'overdue' : 'billing';
  const paid = st === 'paid' ? total : Math.min(total, Math.max(0, r2(x.paidAmount)));
  return {
    id: String(x.id || x.__id), doc: x.__id, date: String(x.date || ''), name: String((x.customer && x.customer.name) || ''),
    st, total, gross: r2(total + credit + voucher + pts), credit, voucher: r2(voucher + pts),
    tax: r2(x._t && x._t.tax), paid, due: r2(total - paid), cur: String(x.currency || 'RM'),
    zero: total <= 0.005
  };
}

export async function onRequestGet(context){
  const { request, env } = context;
  const q = new URL(request.url).searchParams;
  const k = String(q.get('k') || '').trim().slice(0, 80);
  if (q.get('manifest')) return manifest(/^[A-Za-z0-9_-]{8,80}$/.test(k) ? k : '');
  if (rateLimited(request, 'invlist', 60)) return fail('too many requests', 429);
  if (!k) return fail('no-key', 403);
  const from = String(q.get('from') || ''), to = String(q.get('to') || '');
  if (!DATE_RE.test(from) || !DATE_RE.test(to) || from > to) return fail('bad-range', 400);
  if ((Date.parse(to) - Date.parse(from)) / 864e5 > 400) return fail('bad-range', 400);
  try{
    const now = Date.now();
    const [st, all] = await Promise.all([
      getDoc(env, 'settings', 'work_link'),
      (CACHE && now - CACHE_AT < 60e3) ? CACHE : listAll(env, 'invoices', 300, MASK)
    ]);
    if (all !== CACHE){ CACHE = all; CACHE_AT = now; }
    if (!st) return fail('bad-key', 403);
    const isAdmin = !!(st.admin_key && st.admin_key === k);
    const staff = isAdmin ? null : (Array.isArray(st.staff) ? st.staff : []).find(x => x && x.key === k && x.off !== true);
    if (!isAdmin && !(staff && staff.inv === true)) return fail('bad-key', 403);
    const showZero = isAdmin || st.inv_zero === true;
    const rows = [];
    for (const x of all){
      const d = String(x.date || '');
      if (!DATE_RE.test(d) || d < from || d > to) continue;
      const r = row(x);
      if (r.zero && !showZero) continue;
      rows.push(r);
    }
    rows.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    return json({ ok: true, staff: isAdmin ? '' : String(staff.name || ''), admin: isAdmin, zero: showZero, zeroSet: st.inv_zero === true, from, to, rows });
  }catch(e){
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}
