// ─────────────────────────────────────────────────────────────────────────────
// GET /api/doc?t={종류}&id={문서ID}   → 고객에게 보내는 문서 1건 (2026-11-09)
//
//  t=invoice     인보이스 (inv.html · hhc-invoice.html?view=) — 문서ID 또는 id 필드로 찾음, 발행처·이미지·카탈로그·품목·연결 보고서 포함
//  t=inspection  점검·출장점검·설치·세탁기 보고서 (inspect / install / washer.html)
//  t=contract    계약서·이용내역 (customer.html · admin.html?view=) — 이용내역 인보이스의 점검보고서 목록(inspMap) 포함
//  t=quote       견적서 (quote.html)
//  t=coupon      상품권 (coupon.html)
//  t=memo        수리요청 처리내역 (repair.html) — 내부 메모·발송이력 제거
//  t=booking     예약 (booking.html) — /api/booking 과 같은 내용
//
// 접근 방식은 지금과 같다: 문서ID 를 아는 사람(= 링크를 받은 고객)이 연다. 전체 목록은 어떤 경우에도 돌려주지 않는다.
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, queryEq, queryIn, listAll, json, fail, rateLimited, nn, pn } from './_lib/fs.js';
import { dropCust } from './_lib/custline.js';
import { maskXfer } from './_lib/xfermask.js';

const TYPES = {
  invoice:    { coll: 'invoices' },
  inspection: { coll: 'inspections' },
  contract:   { coll: 'contracts' },
  quote:      { coll: 'quotes' },
  coupon:     { coll: 'coupons' },
  memo:       { coll: 'memos', strip: ['memo', 'sent_log'] },
  booking:    { coll: 'bookings', strip: ['admin_memo'] },   // 🔒 관리자 전용 메모 제외 (2026-11-26)
};

// 커튼·쇼파·매트리스 보고서의 품목(curtain·sofa·mattress) — 안내장 제목을 「커튼 세탁 보고서」처럼 보여 주려고 (2026-12-07)
function fbIt(x){
  if (x.type !== 'fabric') return {};
  const a = (Array.isArray(x.fbItems) && x.fbItems.length ? x.fbItems : [x.fbItem]).filter(k => k === 'curtain' || k === 'sofa' || k === 'mattress');
  return a.length ? { items: a } : {};
}

// 🔒 결제 전 보기 전용 (2026-12-10) — 인보이스의 남은 금액 (감사 안내장 「남은 청구」와 같은 계산)
function invDue(x){
  const num = v => parseFloat(v) || 0;
  const tt = x._t || {}, items = Array.isArray(x.items) ? x.items : [];
  const grand = tt.grand != null ? num(tt.grand) : (x.total != null ? num(x.total) : items.reduce((a, li) => a + num(li && li.price) * (num(li && li.qty) || 1), 0));
  const paid = x.paidAmount != null ? num(x.paidAmount) : (x.payments || []).reduce((a, p) => a + num(p && p.amt), 0);
  return Math.round(Math.max(0, grand - paid) * 100) / 100;
}
// 결제 안 된 인보이스 = 청구중·연체이면서 남은 금액이 있음 (결제완료·적립금 0원은 잠그지 않음)
//   share_ok=true: 관리자가 「결제 전에도 공유·인쇄 허용」을 고른 인보이스 → 잠그지 않음
function invUnpaid(x){ return !!x && x.share_ok !== true && (x.status === 'billing' || x.status === 'overdue') && invDue(x) > 0.005; }

// 📈 지난번과 비교 (2026-12-15) — 에어컨 점검보고서(type inspect) 1건을 열 때, 같은 고객·같은 장소의 「직전」 에어컨 점검 요약만 덧붙임.
//   같은 고객 판단(마이페이지 규칙보다 더 엄격하게 — 확실할 때만):
//     · 두 보고서 중 하나라도 소속 연결(ca_link)이 있으면 → 둘 다 같은 ca_link 일 때만
//     · 연결이 없으면 → 전화번호(숫자 7자리 이상) 「그리고」 고객명이 모두 같을 때만 (my.js 는 둘 중 하나 — 여기서는 둘 다)
//     · 떼어낸 표시(ca_off)가 있는 보고서 · 확정 전(cust_hidden) · 에어컨 점검이 아닌 보고서 · 같은 날이나 이후 보고서는 제외
//     · 두 보고서 모두 주소가 적혀 있는데 다르면 다른 장소로 보고 제외
//   돌려주는 것: 날짜 · 종합 판정 값 · 에어컨별 { 라벨, ΔT, 측정불가 } 뿐 (이름·전화·주소·사진·의견·문서번호 등은 보내지 않음)
//   에어컨은 지금 보고서에 같은 라벨이 있고, 두 보고서 모두 위치(loc)가 적혀 있으면 위치도 같을 때만 짝지음.
const EVS = ['repaired', 'normal', 'preventive', 'repair', 'urgent'];
const isAc = x => !x.type || x.type === 'inspect';
const ymd = x => { const v = String((x && x.date) || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; };
const na_ = s => nn(String(s || '').replace(/[.,·\-\/#()]/g, ''));
const offs = x => Array.isArray(x && x.ca_off) && x.ca_off.length > 0;
function acLocs(x){   // 라벨 → 위치 (coolUnits · 설비 acs)
  const m = {};
  for (const e of (Array.isArray(x.equipments) ? x.equipments : [])) for (const a of (Array.isArray(e && e.acs) ? e.acs : [])) if (a && a.label) m[a.label] = m[a.label] || String(a.loc || '');
  for (const c of (Array.isArray(x.coolUnits) ? x.coolUnits : [])) if (c && c.label && String(c.loc || '').trim()) m[c.label] = String(c.loc);
  return m;
}
const n1 = v => { const n = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isNaN(n) ? null : n; };
function acDt(c){
  const f = c && c.fix && c.fix.on ? c.fix : null;
  if (f && n1(f.a) != null && n1(f.b) != null) return { dt: Math.round((n1(f.a) - n1(f.b)) * 10) / 10 };
  if (c && c.result === 'na') return { na: true };
  if (c && n1(c.a) != null && n1(c.b) != null) return { dt: Math.round((n1(c.a) - n1(c.b)) * 10) / 10 };
  return null;
}
export function pickPrev(d, rows){
  if (!d || !isAc(d) || offs(d)) return null;
  const wd = ymd(d); if (!wd) return null;
  const link = String(d.ca_link || ''), cp = pn(d.phone), cn = nn(d.client), ad = na_(d.addr);
  if (!link && !(cp.length >= 7 && cn)) return null;
  const seen = new Set();
  const c = (rows || []).filter(x => {
    if (!x || !x.__id || seen.has(x.__id) || x.__id === d.__id) return false; seen.add(x.__id);
    if (!isAc(x) || x.cust_hidden === true || offs(x)) return false;
    const xd = ymd(x); if (!xd || xd >= wd) return false;
    if (link || x.ca_link) { if (String(x.ca_link || '') !== link) return false; }
    else if (!(pn(x.phone) === cp && nn(x.client) === cn)) return false;
    const xa = na_(x.addr); if (ad && xa && ad !== xa) return false;
    return true;
  }).sort((a, z) => ymd(z).localeCompare(ymd(a)) || String(z.createdAt || '').localeCompare(String(a.createdAt || '')));
  const p = c[0]; if (!p) return null;
  const cur = acLocs(d), old = acLocs(p), u = [];
  for (const cu of (Array.isArray(p.coolUnits) ? p.coolUnits : [])) {
    const l = cu && String(cu.label || ''); if (!l || !(l in cur) || u.some(x => x.l === l)) continue;
    const a = na_(cur[l]), b = na_(old[l]); if (a && b && a !== b) continue;
    const r = acDt(cu); if (!r) continue;
    u.push(r.na ? { l, na: true } : { l, dt: r.dt });
  }
  const ev = EVS.indexOf(p.eval) >= 0 ? p.eval : '';
  if (!u.length && !ev) return null;
  return { date: ymd(p), ev, u };
}
async function prevInsp(env, d){
  if (!d || !isAc(d) || !ymd(d) || offs(d)) return null;
  const link = String(d.ca_link || '');
  const qs = link ? [queryEq(env, 'inspections', 'ca_link', link, 60)]
    : (pn(d.phone).length >= 7 && nn(d.client) ? [queryEq(env, 'inspections', 'phone', d.phone, 60), queryEq(env, 'inspections', 'client', d.client, 60)] : []);
  if (!qs.length) return null;
  const rows = (await Promise.all(qs.map(q => q.catch(() => [])))).flat();
  return pickPrev(d, rows);
}

export async function loadDoc(env, t, id){
  const T = TYPES[t]; if (!T) return { error: 'bad-type', status: 400 };
  if (!id || id.length > 200) return { error: 'no-id', status: 400 };
  let d = await getDoc(env, T.coll, id);
  if (!d && t === 'invoice') { const rows = await queryEq(env, 'invoices', 'id', id, 1); d = rows[0] || null; }   // inv.html 은 id 필드로 찾았음
  if (!d) return { error: 'not-found', status: 404 };
  if (T.strip) for (const k of T.strip) delete d[k];
  if (t === 'inspection') { delete d.presite_choice_new; delete d.presite_reply; }   // 관리자 확인 표시 · 답장 기록은 고객에게 보내지 않음 (2027-01-02)
  if (t === 'inspection') try { dropCust(d); } catch (e) {}   // 🔒 현장 메모의 고객 말 줄 제외 (2026-12-28)
  const out = { ok: true, doc: d };
  if (t === 'invoice') {
    // 인보이스 화면이 함께 쓰는 것들: 발행처·로고/서명 이미지·품목 카탈로그(공개 자료) + 이 인보이스에 연결된 점검보고서 목록
    const invId = d.id || id;
    const [issuer, images, catalog, services, insps] = await Promise.all([
      getDoc(env, 'settings', 'issuer').catch(() => null),
      getDoc(env, 'settings', 'images').catch(() => null),
      getDoc(env, 'settings', 'catalog').catch(() => null),
      listAll(env, 'services', 300, ['id', 'cat', 'subcat', 'sub2', '_del', 'name', 'name_ko', 'name_en', 'unit']).catch(() => []),   // 고객 보기: 분류 최신화 + 품목 한글/영문 이름·단위 (공개 자료)
      queryEq(env, 'inspections', 'invoice_id', invId, 50).catch(() => []),
    ]);
    out.issuer = issuer || null; out.images = images || null; out.catalog = catalog || null; out.services = services || [];
    out.insp = (insps || []).map(x => ({ _id: x.__id, type: x.type || 'inspect', productType: x.productType || '', client: x.client || '', date: x.date || '', hidden: x.cust_hidden === true, ...fbIt(x) }));
    // 📑 같은 날 작성된 이 고객의 보고서 (2026-12-01) — 작업완료 감사·청구 안내장(/thanks)용.
    //   인보이스에 연결 안 된 보고서 중 작업일(인보이스 날짜)이 같고 전화번호 또는 이름이 같은 것. 다른 인보이스에 연결된 것은 제외.
    //   hidden(확정 전) 표시를 함께 보내 안내장이 열 때마다 「확정」된 것만 보여 줌 → 발송 뒤에 확정해도 보임.
    out.inspDay = [];
    try {
      const wd = String(d.date || '').slice(0, 10), c = d.customer || {};
      const cp = pn(c.phone), cn = nn(c.name);
      if (/^\d{4}-\d{2}-\d{2}$/.test(wd) && (cp || cn)) {
        // 🧺 커튼·쇼파·매트리스(fabric) 보고서는 수거일 → 재설치일처럼 작업이 여러 날에 걸쳐 인보이스 날짜와 어긋나기 쉬움 (2026-12-07)
        //   → fabric 만 인보이스 날짜 앞뒤 FB_DAYS 일 안의 보고서도 찾음. 다른 보고서는 지금처럼 같은 날만.
        const FB_DAYS = 14, base = Date.parse(wd + 'T00:00:00Z'), days = [];
        for (let k = -FB_DAYS; k <= FB_DAYS; k++) days.push(new Date(base + k * 864e5).toISOString().slice(0, 10));
        const rows = await queryIn(env, 'inspections', 'date', days, 300).catch(() => []);
        const linked = new Set((insps || []).map(x => x.__id));
        out.inspDay = rows
          .filter(x => !linked.has(x.__id) && !x.invoice_id)
          .filter(x => (cp && pn(x.phone) === cp) || (cn && nn(x.client) === cn))
          .filter(x => String(x.date || '').slice(0, 10) === wd || x.type === 'fabric')
          .map(x => ({ _id: x.__id, type: x.type || 'inspect', productType: x.productType || '', date: x.date || '', hidden: x.cust_hidden === true, ...fbIt(x) }));
      }
    } catch (e) {}
    // 💳 이 고객의 다른 미결제 청구 (2026-12-09) — 감사 안내장(/thanks)이 「남은 청구」를 함께 안내.
    //   보낸 인보이스가 적립금 0원·결제완료여도 청구중·연체 인보이스가 남아 있으면 그 금액·결제 계좌를 보여 주려고.
    //   같은 고객 = 소속 연결(ca_link)이 같거나, 연결이 없으면 전화번호 또는 이름이 같음. 확정 전(cust_hidden)·작성중은 제외.
    //   고객에게 필요한 값(번호·날짜·기한·품목명·금액)만 보냄.
    out.open = [];
    try {
      const c = d.customer || {}, cp = pn(c.phone), cn = nn(c.name), me = d.__id, myId = String(d.id || '');
      if (cp || cn || d.ca_link) {
        const rows = await queryIn(env, 'invoices', 'status', ['billing', 'overdue'], 500).catch(() => []);
        const num = v => parseFloat(v) || 0;
        out.open = rows
          .filter(x => x.__id !== me && !(myId && String(x.id || '') === myId) && x.cust_hidden !== true)
          .filter(x => {
            if (d.ca_link || x.ca_link) return !!d.ca_link && x.ca_link === d.ca_link;
            const xc = x.customer || {};
            return (cp && pn(xc.phone) === cp) || (cn && nn(xc.name) === cn);
          })
          .map(x => {
            const tt = x._t || {}, items = Array.isArray(x.items) ? x.items : [];
            const grand = tt.grand != null ? num(tt.grand) : (x.total != null ? num(x.total) : items.reduce((a, li) => a + num(li && li.price) * (num(li && li.qty) || 1), 0));
            const paid = x.paidAmount != null ? num(x.paidAmount) : (x.payments || []).reduce((a, p) => a + num(p && p.amt), 0);
            const title = (items.map(li => String((li && li.name) || '').replace(/^[A-Z]{2,}[-]?\d+[A-Za-z0-9-]*[\s:·-]*/, '').replace(/^\[[^\]]*\]\s*/, '').trim()).filter(Boolean)[0] || '').slice(0, 120);   // 품목 코드·[분류] 떼고 첫 품목명
            return { _id: x.__id, id: x.id || '', date: x.date || '', due: x.due || '', status: x.status || 'billing',
              title, more: Math.max(0, items.length - 1), grand: Math.round(grand * 100) / 100, due_amt: Math.round(Math.max(0, grand - paid) * 100) / 100 };
          })
          .filter(x => x.due_amt > 0.005)
          .sort((a, z) => String(a.date).localeCompare(String(z.date)))
          .slice(0, 6);
      }
    } catch (e) {}
  }
  if (t === 'inspection') {
    // 🔒 결제 전 보기 전용 (2026-12-10) — 이 보고서의 인보이스가 아직 결제 전이면 pay.locked=true
    //   보고서 화면(inspect·install·washer·hood·fabric)은 잠겨 있으면 공유·인쇄(PDF 저장)를 막고 「결제 완료 후」 안내만 보여 줌.
    //   인보이스 찾기: ① 보고서에 연결된 인보이스(invoice_id) ② 없으면 같은 고객(전화 또는 이름)·같은 작업일 인보이스
    //   (커튼·쇼파·매트리스는 감사 안내장과 같이 앞뒤 14일). 인보이스가 없으면 잠그지 않음.
    out.pay = { locked: false };
    try {
      let invs = [];
      const iid = String(d.invoice_id || '');
      if (iid) {
        let v = (await queryEq(env, 'invoices', 'id', iid, 1).catch(() => []))[0] || null;
        if (!v) v = await getDoc(env, 'invoices', iid).catch(() => null);
        if (v) invs = [v];
      } else {
        const wd = String(d.date || '').slice(0, 10), cp = pn(d.phone), cn = nn(d.client);
        if (/^\d{4}-\d{2}-\d{2}$/.test(wd) && (cp || cn)) {
          const R = d.type === 'fabric' ? 14 : 0, base = Date.parse(wd + 'T00:00:00Z'), days = [];
          for (let k = -R; k <= R; k++) days.push(new Date(base + k * 864e5).toISOString().slice(0, 10));
          const rows = await queryIn(env, 'invoices', 'date', days, 300).catch(() => []);
          invs = rows.filter(x => { const xc = x.customer || {}; return (cp && pn(xc.phone) === cp) || (cn && nn(xc.name) === cn); });
        }
      }
      const un = invs.filter(invUnpaid);
      // unpaid: 결제 전 워터마크(증빙자료 사용 불가) — 관리자 예외(share_ok)여도 결제 전이면 true
      out.pay = { locked: un.length > 0, unpaid: invs.some(x => invUnpaid({ ...x, share_ok: false })) };
    } catch (e) {}
    try { const pv = await prevInsp(env, d); if (pv) out.prev = pv; } catch (e) {}   // 📈 지난번과 비교 (위 pickPrev 규칙)
  }
  if (t === 'contract') {
    // 계약서 화면: 이용내역의 인보이스에 연결된 점검보고서 → 「점검보고서 보기」 버튼용 (inv_id → [{id,type,date}])
    let hist = []; try { hist = typeof d.usage_history === 'string' ? JSON.parse(d.usage_history || '[]') : (d.usage_history || []); } catch (e) { hist = []; }
    // 🔗 합친 기존 계약의 지난 이용내역도 같은 계약서에서 보이므로 함께 찾음 (2026-12-10)
    try { const mf = typeof d.merged_from === 'string' ? JSON.parse(d.merged_from || '[]') : (d.merged_from || []); (Array.isArray(mf) ? mf : []).forEach(m => { if (Array.isArray(m && m.hist)) hist = hist.concat(m.hist); }); } catch (e) {}
    const ids = [...new Set(hist.map(u => String((u && u.inv_id) || '')).filter(Boolean))].slice(0, 200);
    const map = {};
    try {
      const rows = ids.length ? await queryIn(env, 'inspections', 'invoice_id', ids, 100) : [];
      for (const x of rows) { const k = String(x.invoice_id || ''); (map[k] = map[k] || []).push({ id: x.__id, type: x.type || 'inspect', date: x.date || '' }); }
    } catch (e) {}
    out.inspMap = map;
    out.doc = maskXfer(out.doc);   // 🔒 양도 줄의 새 계약번호·새 계약 ID 는 내보내지 않음 (2026-12-28)
  }
  return out;
}

export async function onRequestGet(context){
  const { request, env } = context;
  if (rateLimited(request, 'doc', 120)) return fail('too many requests', 429);
  const u = new URL(request.url);
  const t = (u.searchParams.get('t') || '').trim(), id = (u.searchParams.get('id') || '').trim();
  try {
    const r = await loadDoc(env, t, id);
    if (r.error) return fail(r.error, r.status);
    return json(r);
  } catch (e) {
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}
