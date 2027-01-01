// ─────────────────────────────────────────────────────────────────────────────
// GET /api/my?c={고객문서ID}&v=iv,ip,ct,cp   → 고객 마이페이지(my.html) 자료 (2026-11-09)
//
// 예전에는 my.html 이 invoices·inspections·contracts… 컬렉션 「전체」를 내려받아 브라우저에서 내 것만 걸렀다.
// 이제는 서버가 같은 규칙으로 거른 뒤 「이 고객 것」만 돌려준다. 거르는 규칙은 my.html 의 load() 와 같다:
//   · 관리자가 추가 연결(ca_links)한 문서 → 포함
//   · 소속을 옮긴 문서(ca_link) → 그 값이 이 고객을 가리킬 때만 포함
//   · 이 고객에서 떼어낸 문서(ca_off) → 제외
//   · 그 외 → 전화번호 일치 또는 이름/별칭 일치
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, listAll, batchGet, queryEq, json, fail, rateLimited, nn, pn } from './_lib/fs.js';
import { refCfg, ensureRefCode, maskName } from './_lib/ref.js';
import { gateMy, makeHk } from './_lib/myauth.js';
import { maskXfer } from './_lib/xfermask.js';
import { evNow } from './_lib/evnow.js';   // 🌅 룰렛 이벤트 예약 전환 (2026-12-28)

const PICK = {   // 각 문서에서 고객명·전화를 읽는 자리
  invoices:    x => [x.customer && x.customer.name, x.customer && x.customer.phone],
  inspections: x => [x.client, x.phone],
  contracts:   x => [x.name, x.phone],
  bookings:    x => [x.customer_name, x.customer_phone],
  quotes:      x => [x.client, x.phone],
  memos:       x => [x.name, x.phone],
};
// 의뢰서(requests)의 고객명 — 관리자 화면 reqName() 과 같은 규칙 (콘도명 + 호수)
const reqNames = x => {
  const n = String((x && x.condo_name) || '').trim(), u = String((x && x.condo_unit) || '').trim();
  const c = String((x && x.condo) || '').trim().replace(/\s*\(\s*(.+?)\s*\)\s*$/, ' $1').trim();
  const out = [];
  if (n && u) { if (nn(n).indexOf(nn(u)) >= 0) out.push(n); else out.push(n + ' ' + u, u + ' ' + n); }
  else if (n) out.push(n);
  if (c) out.push(c);
  return out;
};
// 1차로 가볍게 훑을 때 받는 필드 (매칭에 필요한 것만 — 전체 컬렉션을 통째로 변환하면 무료 플랜 CPU 한도(10ms)를 넘김)
const LINK = ['ca_link', 'ca_links', 'ca_off'];
// 🤝 내가 추천한 분의 진행 단계 (2027-01-01) — bk = 그 의뢰를 예약으로 넘긴 문서(converted_booking_id). 없으면 null
//   예약 상태값: waiting 고객 응답 대기 · booked 고객이 날짜를 고름(아직 확정 아님) · confirmed 확정 · deposit 보증금 기록(예약 아님)
//   「작업 완료」는 따로 저장하지 않고 확정 + 방문일이 지난 것 (booking-admin isDoneBooking 과 같은 기준) · done 은 예전 값
//   의뢰접수로 되돌린 예약(waiting + req_back)·확정 취소·삭제된 예약 → 접수 단계로만 보임
const REF_STEP = { requested: 0, booked: 1, done: 2 };
export function refStep(x, bk, today){
  if (x && x.ref_status === 'paid') return 'done';
  if (!bk) return 'requested';
  if (bk.status === 'done') return 'done';
  if (bk.status !== 'confirmed') return 'requested';
  const d = String(bk.booking_date || '').slice(0, 10);
  return d && d < today ? 'done' : 'booked';
}
// 추천 신청 목록 → 추천인에게 보일 줄 (가린 이름 · 연락처 끝 4자리 · 날짜 · 단계 · 적립만. 품목·금액·주소·문서 ID 는 넣지 않음)
export function refRows(rr, bkById, today){
  const rows = (rr || []).filter(x => x.ref_new !== 'self').map(x => ({
    k: pn(x.phone) || String(x.submitted_at || ''),   // 같은 분 판정 — 번호 전체로 (끝 4자리만 보면 다른 분이 한 줄로 합쳐짐). 내보내지 않음
    r: {
      date: x.submitted_at || '',
      name: maskName(x.ref_cust_name || ''),
      tail: String(pn(x.phone)).slice(-4),
      step: refStep(x, bkById[String(x.converted_booking_id || '')] || null, today),
      st:   x.ref_status === 'paid' ? 'paid' : (x.ref_status === 'excluded' || (x.ref_status !== 'approved' && (x.ref_new === 'existing' || x.ref_new === 'self'))) ? 'excluded' : 'pending',
      pts:  x.ref_status === 'paid' ? (parseFloat(x.ref_paid_pts) || 0) : 0,
      paid_at: x.ref_paid_at || '',
    },
  }));
  // 같은 분이 여러 번 신청했으면 한 줄만 (지급 → 대기 → 제외, 그다음 더 진행된 건, 그다음 최근 순으로 남김), 마지막에 최근순
  const RK = { paid: 0, pending: 1, excluded: 2 };
  rows.sort((a, b) => (RK[a.r.st] - RK[b.r.st]) || (REF_STEP[b.r.step] - REF_STEP[a.r.step]) || String(b.r.date).localeCompare(String(a.r.date)));
  const seen = {}, out = [];
  for (const { k, r } of rows) {
    if (!seen[k]) { seen[k] = r; out.push(r); }
    else if (REF_STEP[r.step] > REF_STEP[seen[k].step]) seen[k].step = r.step;   // 접히는 줄이 더 진행됐으면 단계만 이어받음
  }
  return out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
const MASK = {
  invoices:    ['customer.name', 'customer.phone', 'cust_hidden', 'status', ...LINK],
  inspections: ['client', 'phone', 'cust_hidden', ...LINK],
  contracts:   ['name', 'phone', ...LINK],
  bookings:    ['customer_name', 'customer_phone', 'status', 'booking_date', ...LINK],   // booking_date = 추천 진행 단계 판정용 (2027-01-01)
  quotes:      ['client', 'phone', 'cust_hidden', ...LINK],
  memos:       ['name', 'phone', ...LINK],
  coupons:     ['name', 'receiver', ...LINK],
  requests:    ['condo_name', 'condo_unit', 'condo', 'phone', 'submitted_at', ...LINK],
};

export async function onRequestGet(context){
  const { request, env } = context;
  if (rateLimited(request, 'my', 60)) return fail('too many requests', 429);
  const u = new URL(request.url);
  const CID = (u.searchParams.get('c') || '').trim();
  if (!CID || CID.length > 128) return fail('no-id', 400);
  const VIS = (u.searchParams.get('v') || 'iv,ip,ct,cp').split(',');

  let m;
  try { m = await getDoc(env, 'customers', CID); }
  catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
  if (!m) return fail('not-found', 404);

  // 🔐 본인 확인 (2026-11-19) — 인증이 켜져 있고 번호가 등록된 고객은 「마이페이지 열쇠」가 있어야 자료를 내줌
  let gate;
  try { gate = await gateMy(env, request, CID, m); } catch (e) { return fail('server-error', 500); }
  if (!gate.ok) return json({ ok: false, error: 'auth', how: gate.how, mask: gate.mask }, 401);
  // 🍎 아이폰 홈 화면 설치용 연결표 (본인 확인으로 연 경우만, 1시간 유효 — _lib/myauth.js makeHk)
  let hk = '';
  if (gate.mode === 'tok') { try { hk = await makeHk(env, CID, m); } catch (e) {} }
  for (const k of ['my_auth_at', 'my_auth_n', 'my_dev_v', 'my_pin_fail', 'my_pin_lock', 'my_pin_locks', 'my_reset_at', 'my_inst_at']) delete m[k];

  const keys = [nn(m.name)].concat((m.aliases || []).map(nn)).filter(Boolean);
  const mp = pn(m.phone);
  const MYK = ['m:' + CID, 'k:' + nn(m.name) + '#' + pn(m.phone)];
  const linked   = x => MYK.indexOf(x && x.ca_link) >= 0;
  const inLinks  = x => { const ls = (x && Array.isArray(x.ca_links)) ? x.ca_links : []; return ls.some(v => MYK.indexOf(v) >= 0); };
  const offMine  = x => { const ls = (x && Array.isArray(x.ca_off)) ? x.ca_off : []; return ls.some(v => MYK.indexOf(v) >= 0); };
  const hit = (name, phone, x) => {
    if (inLinks(x)) return true;
    if (x && x.ca_link) return linked(x);
    if (offMine(x)) return false;
    return (mp && pn(phone) === mp) || (!!name && keys.includes(nn(name)));
  };

  const want = { invoices: VIS.includes('iv'), inspections: VIS.includes('ip'), contracts: VIS.includes('ct') };
  // 1차: 매칭 필드만 가볍게 훑어 「내 문서」 ID 를 고른다 → 2차: 그 문서들만 전체 내용으로 받는다
  let BK_ALL = [];   // 예약 가벼운 목록 — 추천 진행 단계 판정에 함께 씀 (추천한 분의 예약은 이 고객 것이 아니라 pick 에서 걸러짐)
  const pick = async (coll, filter) => {
    const light = await listAll(env, coll, 300, MASK[coll]);
    if (coll === 'bookings') BK_ALL = light;
    const ids = light.filter(filter).map(x => x.__id);
    return ids.length ? batchGet(env, coll, ids) : [];
  };
  try {
    // 서비스 의뢰서 — 최근 30일 안에 접수된 것만 (마이페이지 「지금 확인하실 일」의 「의뢰 접수 완료」 카드용)
    const rqFrom = new Date(Date.now() - 30 * 86400000).toISOString();
    // 내 계약서 — 계약서 화면에 보이는 인보이스를 인보이스 목록에도 넣으려고 인보이스보다 먼저 시작 (2026-12-14)
    const ctP = (want.contracts || want.invoices) ? pick('contracts', x => { const [n, p] = PICK.contracts(x); return hit(n, p, x); }) : Promise.resolve([]);
    // 🔗 인보이스: 이름·전화 일치 + 「내 계약서에 연결된 인보이스」(invoice.contract_id · 계약서 이용내역 inv_id)
    //    인보이스에 적힌 고객명·전화가 고객관리와 달라도(콘도·동호수 이름, 다른 번호) 계약서 이용내역에서 열리는 인보이스는 목록에도 보이게
    const invP = want.invoices ? (async () => {
      const [light, myCts] = await Promise.all([listAll(env, 'invoices', 300, MASK.invoices.concat(['id', 'contract_id'])), ctP]);
      const ctIds = new Set(myCts.map(c => c.__id)), nos = new Set();
      const js = v => { try { return typeof v === 'string' ? JSON.parse(v || '[]') : (v || []); } catch (e) { return []; } };
      for (const c of myCts) {
        let h = js(c.usage_history); if (!Array.isArray(h)) h = [];
        const mf = js(c.merged_from); (Array.isArray(mf) ? mf : []).forEach(m => { if (Array.isArray(m && m.hist)) h = h.concat(m.hist); });
        h.forEach(u => { const k = String((u && u.inv_id) || '').trim(); if (k) nos.add(k); });
      }
      const ids = light.filter(x => {
        // 🔒 확정 전(cust_hidden) 인보이스는 마이페이지에 내보내지 않음 — 관리자 고객 상세에서 「확정」 후 공개 (2026-11-23)
        //    단 결제완료 인보이스는 확정 전이어도 보임 (2026-12-14 대표님 지정 — 옛 인보이스를 다시 저장하며 숨겨진 경우 등)
        if (x.cust_hidden === true && x.status !== 'paid') return false;
        const [n, p] = PICK.invoices(x);
        if (hit(n, p, x)) return true;
        if (offMine(x) || (x.ca_link && !linked(x))) return false;
        return (!!x.contract_id && ctIds.has(x.contract_id)) || nos.has(String(x.id || '')) || nos.has(String(x.__id || ''));
      }).map(x => x.__id);
      return ids.length ? batchGet(env, 'invoices', ids) : [];
    })() : Promise.resolve([]);
    const [ps, invs, insps, cts0, cps, bks, qts, mms, prs, rqs] = await Promise.all([
      getDoc(env, 'settings', 'points').catch(() => null),
      invP,
      want.inspections ? pick('inspections', x => { if (x.cust_hidden === true) return false; const [n, p] = PICK.inspections(x); return hit(n, p, x); }) : [],
      ctP,
      pick('coupons',  x => inLinks(x) || (x.ca_link ? linked(x) : (!offMine(x) && (keys.includes(nn(x.name)) || keys.includes(nn(x.receiver)))))),
      pick('bookings', x => { const [n, p] = PICK.bookings(x); return ['waiting', 'booked', 'confirmed'].indexOf(x.status) >= 0 && hit(n, p, x); }),
      // 🔒 확정 전(cust_hidden) 견적서도 내보내지 않음 — 견적관리·고객 상세에서 「확정」 후 공개. 필드가 없는 예전 견적서는 그대로 보임 (2026-12-28)
      pick('quotes',   x => { if (x.cust_hidden === true) return false; const [n, p] = PICK.quotes(x); return hit(n, p, x); }),
      pick('memos',    x => { const [n, p] = PICK.memos(x);    return hit(n, p, x); }),
      listAll(env, 'promos'),
      pick('requests', x => String(x.submitted_at || '') >= rqFrom && (inLinks(x) || (x.ca_link ? linked(x) : (!offMine(x) &&
        ((mp && pn(x.phone) === mp) || reqNames(x).some(v => keys.includes(nn(v)))))))).catch(() => []),
    ]);
    // 🤝 지인 추천 (2026-11-12) — 설정 · 내 추천 코드(없으면 만듦) · 내가 추천한 신청 목록
    const rc = refCfg(ps);
    let refCode = '', refs = [];
    if (rc.on) {
      refCode = await ensureRefCode(env, m).catch(() => '');
      const rr = await queryEq(env, 'requests', 'ref_by', m.__id, 200).catch(() => []);
      // 예약 목록은 위에서 이미 가볍게 훑었으므로(BK_ALL) 다시 읽지 않음
      const bkById = {}; BK_ALL.forEach(b => { bkById[b.__id] = b; });
      refs = refRows(rr, bkById, new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10));
    }
    delete m.ref_code;
    // 🎯 이벤트 추첨 (2026-12-13) — 이 고객의 당첨 내역 + 지금 참여할 수 있는 이벤트. 실패해도 마이페이지는 그대로 열림
    const dr = await drawsFor(env, CID, mp).catch(() => ({ wins: [], ev: null }));
    const out = {
      ok: true,
      auth: gate.mode,
      hk,
      m,
      ref: { on: rc.on, pts: rc.pts, newOn: rc.newOn && rc.newPts > 0, newPts: rc.newPts, code: refCode, list: refs },
      ptStart: String((ps && ps.pt_start) || ''),
      invoices:    invs.sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
      // 🔒 현장 메모 조각(memoParts)은 보고서 화면만 씀 — 마이페이지에는 보내지 않음 (2026-12-28)
      inspections: insps.map(x => { delete x.memoParts; return x; }).sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
      contracts:   want.contracts ? cts0.map(maskXfer) : [],   // 🔒 양도 줄의 새 계약번호·새 계약 ID 는 내보내지 않음 (2026-12-28)
      coupons:     cps,
      bookings:    bks.map(x => { delete x.admin_memo; return x; }).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))),
      quotes:      qts.sort((a, b) => String(b.issueDate || '').localeCompare(String(a.issueDate || ''))),
      // 수리요청: 내부 메모(memo)·발송이력(sent_log)은 고객에게 보내지 않음
      memos:       mms.map(x => { const y = { ...x }; delete y.memo; delete y.sent_log; return y; })
                     .sort((a, b) => String(b.req_date || '').localeCompare(String(a.req_date || ''))),
      promos:      prs,
      // 의뢰서: 카드에 필요한 필드만 (요청사항·연락처 등은 보내지 않음)
      requests:    rqs.map(x => ({ __id: x.__id, status: x.status || 'pending', submitted_at: x.submitted_at || '', items: x.items || '', lang: x.lang || '' }))
                     .sort((a, b) => String(b.submitted_at).localeCompare(String(a.submitted_at))),
      draws:       dr.wins,
      drawEv:      dr.ev,
    };
    return json(out);
  } catch (e) {
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}

// 🎯 이벤트 추첨 — 당첨 내역(고객번호 또는 전화번호 일치 · 취소 제외)과 참여 가능한 이벤트 (functions/api/draw.js 와 같은 규칙)
async function drawsFor(env, CID, mp){
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  // 전화번호는 끝 8자리로 비교 (2026-12-14) — 링크로 참여할 때 「010-…」「+82 10-…」「+60 12-…」처럼
  //  나라번호·0 을 다르게 적으면 phone_n 이 달라져 마이페이지에 당첨이 안 보이던 문제. 당첨 기록은 많지 않아 전체를 읽어 고름
  const t8 = v => String(v || '').replace(/[^0-9]/g, '').slice(-8);
  const mt = t8(mp);
  const [all, evs] = await Promise.all([
    listAll(env, 'draw_wins').catch(() => []),
    listAll(env, 'draw_events').catch(() => []),
  ]);
  const seen = {}, wins = [];
  for (const w of all.filter(x => x && (x.cid === CID || (mt.length === 8 && (t8(x.phone_n) === mt || t8(x.phone) === mt))))){
    if (!w || seen[w.__id] || w.void === true) continue; seen[w.__id] = 1;
    const p = w.prize || {};
    wins.push({ id: w.__id, eid: w.eid || '', code: w.code || '', at: w.at || '', exp: w.exp || '', used: w.used === true,
      ev_ko: w.ev_ko || '', ev_en: w.ev_en || w.ev_ko || '', e: p.e || '🎁', ko: p.ko || '', en: p.en || p.ko || '' });
  }
  wins.sort((x, y) => String(y.at).localeCompare(String(x.at)));
  // 마이페이지에서 참여할 수 있는 공개 이벤트 (가장 최근 시작) + 남은 기회
  const live = evs.map(e => evNow(e, today)).filter(e => e.status === 'live' && (e.mode || 'both') !== 'link' && (!e.from || e.from <= today) && (!e.to || e.to >= today))
                  .sort((x, y) => String(y.from || '').localeCompare(String(x.from || '')))[0];
  let ev = null;
  if (live){
    const key = mp ? 'p' + mp : 'c' + CID;
    const ent = await getDoc(env, 'draw_entries', live.__id + '_' + key).catch(() => null);
    const ent2 = await getDoc(env, 'draw_entries', live.__id + '_k' + CID).catch(() => null);   // 보낸 링크로 참여한 것 (2026-12-16)
    const per = parseInt(live.per, 10) || 1, n = Math.max(ent ? (parseInt(ent.n, 10) || 0) : 0, ent2 ? (parseInt(ent2.n, 10) || 0) : 0);
    ev = { id: live.__id, ko: live.title_ko || '', en: live.title_en || live.title_ko || '', to: live.to || '', left: Math.max(0, per - n), theme: live.theme || '' };
    // 대표 경품 = 상품 목록 첫 번째 중 남아 있는 것 (관리자가 순서로 정함) — 참여 카드에 「최고 경품」으로 표시
    const used = live.used || {}, hasLeft = p => { const q = p.q === null || p.q === undefined || p.q === '' ? null : (parseInt(p.q, 10) || 0); return q === null || q > (parseInt(used[p.id], 10) || 0); }, ps = live.prizes || [], tp = ps.find(p => p.top === true && hasLeft(p)) || ps.find(hasLeft);   // ⭐ 관리자가 고른 최고 경품 먼저 (2026-12-14)
    if (tp) { ev.top_ko = tp.ko || ''; ev.top_en = tp.en || tp.ko || ''; }
  }
  return { wins: wins.slice(0, 30), ev };
}
