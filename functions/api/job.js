// ─────────────────────────────────────────────────────────────────────────────
// GET /api/job?j=r:{의뢰ID} | b:{예약ID} | m:{메모ID}   — 고객 「진행 안내장」(go.html) 용 (2026-11-25)
//   의뢰서와 그 의뢰에서 만든 예약을 하나로 묶어 돌려준다.
//   · r:의뢰ID → 의뢰서 + (예약으로 넘겼으면) converted_booking_id
//   · b:예약ID → 그 예약을 만든 의뢰서(있으면) + 예약 ID
//   예약 문서 자체(후보 날짜 · 마감 시간)는 기존 창구 GET /api/booking?id= 를 그대로 쓴다.
//   의뢰서는 화면에 필요한 칸만 보낸다 — 전화번호 · 위치 좌표 · 관리자 메모는 보내지 않는다.
//   문서 ID 가 열쇠(예측 불가)라 /api/booking · /api/doc 와 같은 방식.
//   · m:메모ID → 메모장(수리요청 · 커튼세탁) 건 (2026-12-18) — 예약 없이 관리자가 정한 방문일로 진행
//     req.memo = {k:종류, st:상태, vd:방문일, vt:방문시각, wd:세탁완료 예정일, cf:방문 확정 안내를 보냈는지}
//     증상 · 주소만 보내고 전화번호 · 관리자 메모 · 진단 결과는 보내지 않는다.
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, queryEq, json, fail, rateLimited } from './_lib/fs.js';

const ID_RE = /^[A-Za-z0-9_-]{4,80}$/;
function safeReq(r){
  if (!r) return null;
  return {
    id: r.__id, status: r.status || 'pending',
    submitted_at: r.submitted_at || r.created_at || '',
    condo: r.condo || '', condo_name: r.condo_name || '', condo_unit: r.condo_unit || '',
    lang: r.lang === 'en' ? 'en' : 'ko',
    items: typeof r.items === 'string' ? r.items.slice(0, 8000) : '[]',
    remarks: typeof r.remarks === 'string' ? r.remarks.slice(0, 1000) : '',
    converted: r.converted_to_booking === true,
    notes: Array.isArray(r.cust_notes) ? r.cust_notes.slice(-20) : [],   // ✏️ 고객이 남긴 요청 사항 (2026-11-25)
    // 🧾 관리자가 품목을 바꾸기 전 품목 — 품목 · 수량 변경 안내장(/items) 비교용 (2026-11-30)
    prev_items: (r.prev_items && typeof r.prev_items.items === 'string') ? { items: r.prev_items.items.slice(0, 8000), at: String(r.prev_items.at || '') } : null,
  };
}

// 📝 메모장 건 → 진행 안내장 모양 (2026-12-18)
function safeMemo(m){
  const ct = m.kind === 'curtain';
  const sym = String(m.symptom || '').trim().split('\n')[0].slice(0, 80);
  const symEn = String(m.symptom_en || '').trim().split('\n')[0].slice(0, 80);
  const log = Array.isArray(m.sent_log) ? m.sent_log : [];
  // 방문 확정 = 「작업방문등록 안내」(수리 ③ · 커튼 ③④)를 보낸 뒤
  const cf = !!m.visit_date && log.some(x => x && (x.tpl === 3 || (ct && x.tpl === 4)));
  const d = /^\d{4}-\d{2}-\d{2}$/;
  return {
    id: m.__id, status: m.status || 'pending',
    submitted_at: m.created_at || (m.req_date ? m.req_date + 'T00:00:00+08:00' : ''),
    condo: String(m.condo || m.name || '').slice(0, 120), condo_name: '', condo_unit: '',
    name: String(m.name || '').slice(0, 60),
    lang: 'ko', items: '[]', remarks: '', converted: false,
    notes: Array.isArray(m.cust_notes) ? m.cust_notes.slice(-20) : [],
    prev_items: null,
    memo: {
      k: ct ? 'curtain' : 'repair', st: String(m.status || 'pending'),
      sym: ct ? '' : sym, sym_en: ct ? '' : symEn,
      vd: d.test(m.visit_date || '') ? m.visit_date : '', vt: /^\d{2}:\d{2}/.test(m.visit_time || '') ? String(m.visit_time).slice(0, 5) : '',
      wd: d.test(m.wash_date || '') ? m.wash_date : '', cf,
    },
  };
}

export async function onRequestGet(context){
  const { request, env } = context;
  if (rateLimited(request, 'job', 120)) return fail('too many requests', 429);
  const j = (new URL(request.url).searchParams.get('j') || '').trim();
  const m = /^([rbm]):(.+)$/.exec(j);
  if (!m || !ID_RE.test(m[2])) return fail('bad-id', 400);
  try {
    let req = null, bkId = '';
    if (m[1] === 'm') {
      const mm = await getDoc(env, 'memos', m[2]);
      if (!mm) return fail('not-found', 404);
      return json({ ok: true, req: safeMemo(mm), bk_id: '' });
    }
    if (m[1] === 'r') {
      req = await getDoc(env, 'requests', m[2]);
      if (!req) return fail('not-found', 404);
      const cb = String(req.converted_booking_id || '');
      if (ID_RE.test(cb)) bkId = cb;
    } else {
      const bk = await getDoc(env, 'bookings', m[2]);
      if (!bk) return fail('not-found', 404);
      bkId = m[2];
      const rows = await queryEq(env, 'requests', 'converted_booking_id', m[2], 1).catch(() => []);
      req = rows && rows[0] || null;
    }
    return json({ ok: true, req: safeReq(req), bk_id: bkId });
  } catch (e) {
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}
