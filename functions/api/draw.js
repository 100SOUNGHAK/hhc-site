// ─────────────────────────────────────────────────────────────────────────────
// /api/draw — 🎯 이벤트 추첨 (룰렛) 서버 창구 (2026-12-13)
//
//   GET  /api/draw?e={이벤트ID}&c={고객ID}   → 이벤트 정보(공개용) + 이 고객의 남은 기회·이번 이벤트 당첨 내역
//        (e 를 비우면 지금 진행 중인 이벤트 중 가장 최근 것)
//   GET  /api/draw?w={당첨ID}                → 당첨 1건 상세 (당첨 안내 링크 · 마이페이지에서 열기)
//   POST /api/draw {e, c, lang}              → 마이페이지 고객 참여 (머리글 X-HHC-My = 마이페이지 열쇠)
//   POST /api/draw {e, name, phone, ch, lang}→ 링크로 들어온 고객 참여 (이름 + 전화번호)
//
// ⚠️ 당첨은 「서버」가 정한다. 화면은 결과를 받아 룰렛을 그 칸에 멈출 뿐이다.
//    Firestore 트랜잭션으로 ① 참여 횟수 ② 상품 남은 수량 ③ 당첨 기록을 한꺼번에 처리 →
//    동시에 여러 명이 눌러도 수량을 넘겨 당첨되거나 같은 사람이 두 번 참여할 수 없다.
//
// 컬렉션 (관리자 화면 draw-admin.html 이 만들고 고친다 · 보안 규칙은 기본값 「관리자만」 그대로)
//   draw_events/{id}   title_ko·title_en·from·to(YYYY-MM-DD)·status(live/draft)·mode(my/link/both)·theme(''/xmas/newyear)·per·valid_days
//                      notes_ko[]·notes_en[]·prizes[]{id,e,ko,en,sk,se,sn,sne,w,q,bk,be,ck[],ce[],nk[],ne[]}
//                      next{from,to,title_ko,title_en,theme}  ← 그 날(말레이시아 0시)부터 바뀔 이름·기간·꾸미기 예약 (_lib/evnow.js)
//                      used{상품ID: 당첨 수}  ← 이 서버만 고친다 (관리자는 q=총수량만 정함)
//   draw_entries/{이벤트ID}_{p전화|c고객ID|k고객ID|d기기ID}  n(참여 횟수)·wins[]  ← 같은 사람 중복 참여 막기
//                      (전화·고객·기기 중 하나라도 횟수를 다 쓰면 참여 불가 — 2026-12-16)
//   draw_wins/{무작위ID}  eid·pid·code·at·exp·cid·name·phone·phone_n·ch·via·lang·used·sent{}
//                         + 당첨 당시 상품·유의사항 사본(prize·notes_ko·notes_en·ev_ko·ev_en)
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, listAll, getToken, fsBase, toFs, docToObj, json, fail, rateLimited, originAllowed, pn } from './_lib/fs.js';
import { gateMy, maskPin } from './_lib/myauth.js';
import { sendAdminPush } from './_lib/push.js';
import { evNow } from './_lib/evnow.js';   // 🌅 예약 전환 — draw_events 를 읽으면 반드시 거침 (2026-12-28)

const DOC_PREFIX = 'projects/happywork-packageplan/databases/(default)/documents';
const SITE = 'https://happyhomecare.com.my';

// 말레이시아 날짜 (YYYY-MM-DD)
const myToday = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const rnd = (n, abc) => { const a = crypto.getRandomValues(new Uint8Array(n)); let s = ''; for (let i = 0; i < n; i++) s += abc[a[i] % abc.length]; return s; };
const ID_ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // 헷갈리는 글자(0·O·1·I·L) 제외
const arr = v => Array.isArray(v) ? v.map(x => String(x || '')).filter(x => x.trim()) : [];

// 상품 남은 수량 (q 가 비어 있으면 무제한)
const leftOf = (ev, p) => {
  const q = p.q === null || p.q === undefined || p.q === '' ? null : (parseInt(p.q, 10) || 0);
  if (q === null) return Infinity;
  return Math.max(0, q - (parseInt((ev.used || {})[p.id], 10) || 0));
};
const isLive = ev => ev && ev.status === 'live' && (!ev.from || ev.from <= myToday()) && (!ev.to || ev.to >= myToday());

// 고객 화면에 내보낼 이벤트 정보 — 비중(w)·총수량(q)·당첨 수(used)는 숨기고 「남아 있음」만 알린다
function pubEvent(ev){
  return {
    id: ev.__id, title_ko: ev.title_ko || '', title_en: ev.title_en || ev.title_ko || '',
    from: ev.from || '', to: ev.to || '', live: isLive(ev), status: ev.status || 'draft',
    ended: !!(ev.to && ev.to < myToday()), soon: !!(ev.from && ev.from > myToday()),
    mode: ev.mode || 'both', theme: ev.theme || '', per: parseInt(ev.per, 10) || 1, valid_days: parseInt(ev.valid_days, 10) || 60,
    notes_ko: arr(ev.notes_ko), notes_en: arr(ev.notes_en),
    prizes: (ev.prizes || []).map(p => ({
      id: p.id, e: p.e || '🎁', ko: p.ko || '', en: p.en || p.ko || '', sk: p.sk || '', se: p.se || p.sk || '', sn: p.sn || '', sne: p.sne || p.sn || '',
      bk: p.bk || '', be: p.be || p.bk || '', ck: arr(p.ck), ce: arr(p.ce).length ? arr(p.ce) : arr(p.ck), nk: arr(p.nk), ne: arr(p.ne).length ? arr(p.ne) : arr(p.nk),
      out: leftOf(ev, p) <= 0, top: p.top === true,
    })),
  };
}
// 고객 화면에 내보낼 당첨 1건 — 전화번호는 가림
function pubWin(w){
  const ph = String(w.phone || '').replace(/[^0-9]/g, '');
  return {
    id: w.__id, eid: w.eid || '', pid: w.pid || '', code: w.code || '', at: w.at || '', exp: w.exp || '',
    name: w.name || '', phone: ph.length >= 4 ? '•••' + ph.slice(-4) : '', via: w.via || '', ch: w.ch || '',
    used: w.used === true, used_at: w.used_at || '', void: w.void === true,
    ev_ko: w.ev_ko || '', ev_en: w.ev_en || w.ev_ko || '',
    prize: w.prize || {}, notes_ko: arr(w.notes_ko), notes_en: arr(w.notes_en),
  };
}

// ── Firestore 트랜잭션 (REST) ─────────────────────────────────────────────────
async function fsCall(env, method, url, body){
  const tok = await getToken(env);
  const r = await fetch(url, { method, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => null);
  return { status: r.status, ok: r.ok, json: j };
}
async function txGet(env, tx, coll, id){
  const r = await fsCall(env, 'GET', fsBase(env) + '/' + coll + '/' + encodeURIComponent(id) + '?transaction=' + encodeURIComponent(tx));
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('tx-read-' + r.status);
  return docToObj(r.json);
}
const fields = o => { const f = {}; for (const k in o) if (o[k] !== undefined) f[k] = toFs(o[k]); return f; };
const nameOf = (coll, id) => DOC_PREFIX + '/' + coll + '/' + id;

// 실제 추첨 — 충돌(동시에 누름)이면 처음부터 다시 (최대 5번)
async function drawOnce(env, eid, who){
  for (let attempt = 0; attempt < 5; attempt++){
    const b = await fsCall(env, 'POST', fsBase(env) + ':beginTransaction', { options: { readWrite: {} } });
    if (!b.ok || !b.json || !b.json.transaction) throw new Error('tx-begin');
    const tx = b.json.transaction;
    const ev = evNow(await txGet(env, tx, 'draw_events', eid));
    if (!ev) return { err: 'no-event' };
    if (!isLive(ev)) return { err: ev.to && ev.to < myToday() ? 'ended' : 'not-live' };
    const mode = ev.mode || 'both';
    if (who.via === 'my' && mode === 'link') return { err: 'mode' };
    if (who.via === 'link' && mode === 'my') return { err: 'mode' };

    // 참여 횟수는 「전화번호」 + 「고객(k)」 + 「기기(d)」 중 하나라도 다 쓰면 막는다 (2026-12-16)
    //  → 링크 참여에서 전화번호만 바꿔 다시 돌리는 것 방지
    const per = parseInt(ev.per, 10) || 1;
    const keys = [who.key].concat(who.extra || []).filter((k, i, a) => k && a.indexOf(k) === i);
    const ents = [];
    for (const k of keys){ const e = await txGet(env, tx, 'draw_entries', eid + '_' + k); ents.push({ k, e, n: e ? (parseInt(e.n, 10) || 0) : 0 }); }
    const ent = ents[0].e, n = Math.max(...ents.map(x => x.n));
    if (n >= per) return { err: 'limit', wins: ent ? arr(ent.wins) : [] };

    // 가중치 추첨 — 남은 수량이 있는 상품만
    const pool = (ev.prizes || []).filter(p => p && p.id && leftOf(ev, p) > 0 && (parseFloat(p.w) || 0) > 0);
    if (!pool.length) return { err: 'sold-out' };
    const tot = pool.reduce((s, p) => s + (parseFloat(p.w) || 0), 0);
    const r32 = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    let x = r32 * tot, pick = pool[pool.length - 1];
    for (const p of pool){ x -= (parseFloat(p.w) || 0); if (x < 0){ pick = p; break; } }

    const now = new Date().toISOString(), today = myToday();
    const wid = rnd(20, ID_ABC);
    const win = {
      eid, pid: pick.id, code: 'HHC-' + rnd(6, CODE_ABC), at: now,
      exp: addDays(today, parseInt(ev.valid_days, 10) || 60),
      cid: who.cid || '', name: who.name || '', phone: who.phone || '', phone_n: pn(who.phone || ''),
      ch: who.ch || '', via: who.via, lang: who.lang === 'en' ? 'en' : 'ko', used: false, sent: {},
      ev_ko: ev.title_ko || '', ev_en: ev.title_en || ev.title_ko || '',
      prize: { e: pick.e || '🎁', ko: pick.ko || '', en: pick.en || pick.ko || '', bk: pick.bk || '', be: pick.be || '',
               ck: arr(pick.ck), ce: arr(pick.ce), nk: arr(pick.nk), ne: arr(pick.ne) },
      notes_ko: arr(ev.notes_ko), notes_en: arr(ev.notes_en),
    };
    const usedN = (parseInt((ev.used || {})[pick.id], 10) || 0) + 1;
    const writes = [
      // 이벤트: 이 상품 당첨 수 +1 (그 사이 이벤트가 바뀌었으면 트랜잭션이 실패하고 다시 시도)
      { update: { name: nameOf('draw_events', eid), fields: { used: { mapValue: { fields: { [pick.id]: toFs(usedN) } } } } },
        updateMask: { fieldPaths: ['used.`' + String(pick.id).replace(/`/g, '') + '`'] }, currentDocument: { exists: true } },
      ...ents.map(x => ({ update: { name: nameOf('draw_entries', eid + '_' + x.k), fields: fields({ eid, key: x.k, n: x.n + 1, wins: (x.e ? arr(x.e.wins) : []).concat(wid), last_at: now }) } })),
      { update: { name: nameOf('draw_wins', wid), fields: fields(win) }, currentDocument: { exists: false } },
    ];
    const c = await fsCall(env, 'POST', fsBase(env) + ':commit', { writes, transaction: tx });
    if (c.ok){ win.__id = wid; return { win, ev, idx: (ev.prizes || []).findIndex(p => p.id === pick.id), left: per - n - 1 }; }
    if (c.status !== 409 && c.status !== 400) throw new Error('tx-commit-' + c.status);   // 409 ABORTED = 동시에 누름 → 다시
    await new Promise(r => setTimeout(r, 120 + Math.random() * 250));
  }
  return { err: 'busy' };
}

async function currentEvent(env){
  const all = (await listAll(env, 'draw_events')).map(e => evNow(e));
  const live = all.filter(isLive).sort((a, b) => String(b.from || '').localeCompare(String(a.from || '')));
  return live[0] || null;
}

// ── GET ──────────────────────────────────────────────────────────────────────
export async function onRequestGet(context){
  const { request, env } = context;
  if (rateLimited(request, 'draw-g', 60)) return fail('too many requests', 429);
  const u = new URL(request.url);
  try {
    const W = (u.searchParams.get('w') || '').trim();
    if (W){
      if (!/^[A-Za-z0-9]{12,40}$/.test(W)) return fail('not-found', 404);
      const w = await getDoc(env, 'draw_wins', W);
      if (!w || w.void === true) return fail('not-found', 404);
      return json({ ok: true, win: pubWin(w) });
    }
    const E = (u.searchParams.get('e') || '').trim();
    const ev = E ? evNow(await getDoc(env, 'draw_events', E)) : await currentEvent(env);
    if (!ev || ev.status === 'draft') return json({ ok: true, event: null });
    const out = { ok: true, event: pubEvent(ev) };

    // 마이페이지 고객이면 남은 기회와 이번 이벤트 당첨 내역
    const C = (u.searchParams.get('c') || '').trim();
    if (C && C.length <= 128){
      const m = await getDoc(env, 'customers', C);
      if (m){
        const gate = await gateMy(env, request, C, m);
        // 고객상세에서 보낸 링크(c=) → 고객관리 이름·전화로 바로 참여할 수 있게 정보를 함께 보냄 (2026-12-16)
        //  마이페이지 확인 전이든 후든, 이벤트가 「링크 참여」 방식이든 같게. 전화번호는 가려서만 보냄 (뒷자리 4개도 가림)
        let linkInfo = null;
        { const mp = pn(m.phone);
          if (!m.deleted && mp.length >= 7 && (ev.mode || 'both') !== 'my'){
            const e1 = await getDoc(env, 'draw_entries', ev.__id + '_p' + mp).catch(() => null), e2 = await getDoc(env, 'draw_entries', ev.__id + '_k' + C).catch(() => null);
            const per = parseInt(ev.per, 10) || 1, n = Math.max(e1 ? (parseInt(e1.n, 10) || 0) : 0, e2 ? (parseInt(e2.n, 10) || 0) : 0);
            linkInfo = { name: m.name || '', ph: maskPin(m.phone), left: Math.max(0, per - n) };
          } }
        if (!gate.ok){
          out.me = { auth: false };
          if (linkInfo) out.me.link = linkInfo;
        }
        else {
          const key = pn(m.phone) ? 'p' + pn(m.phone) : 'c' + C;
          // 전화번호 기준 + 고객 기준(k, 보낸 링크로 참여한 것) 둘 다 보고 남은 기회를 셈 (2026-12-16)
          const e1 = await getDoc(env, 'draw_entries', ev.__id + '_' + key), e2 = await getDoc(env, 'draw_entries', ev.__id + '_k' + C).catch(() => null);
          const per = parseInt(ev.per, 10) || 1, n = Math.max(e1 ? (parseInt(e1.n, 10) || 0) : 0, e2 ? (parseInt(e2.n, 10) || 0) : 0);
          const ws = [], ids = [...new Set((e1 ? arr(e1.wins) : []).concat(e2 ? arr(e2.wins) : []))];
          for (const id of ids.slice(-10)){ const w = await getDoc(env, 'draw_wins', id); if (w && w.void !== true) ws.push(pubWin(w)); }
          out.me = { auth: true, admin: gate.mode === 'admin', name: m.name || '', left: Math.max(0, per - n), wins: ws };
          if (linkInfo && gate.mode !== 'admin') out.me.link = linkInfo;
        }
      }
    }
    return json(out);
  } catch (e) {
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}

// ── POST (참여) ──────────────────────────────────────────────────────────────
export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('origin', 403);
  if (rateLimited(request, 'draw-p', 10)) return fail('too-many', 429);
  let b = {}; try { b = await request.json(); } catch (e) {}
  const lang = b.lang === 'en' ? 'en' : 'ko';
  let eid = String(b.e || '').trim();
  try {
    if (!eid){ const ev = await currentEvent(env); if (!ev) return fail('no-event', 404); eid = ev.__id; }
    if (eid.length > 80 || eid.includes('/')) return fail('no-event', 404);

    let who;
    const C = String(b.c || '').trim();
    if (C){
      // ① 마이페이지 고객 — 마이페이지 열쇠로 본인 확인
      if (C.length > 128) return fail('no-id', 400);
      const m = await getDoc(env, 'customers', C);
      if (!m) return fail('not-found', 404);
      const gate = await gateMy(env, request, C, m);
      if (!gate.ok) return json({ ok: false, error: 'auth' }, 401);
      if (gate.mode === 'admin') return fail('admin-preview', 403);   // 관리자 미리보기로는 참여하지 않음
      const p = pn(m.phone);
      who = { via: 'my', key: p ? 'p' + p : 'c' + C, extra: ['k' + C], cid: C, name: m.name || '', phone: m.phone || '', ch: '', lang };
    } else {
      // ② 링크로 들어온 고객 — 이름 + 전화번호
      let name = String(b.name || '').trim().slice(0, 60);
      let phone = String(b.phone || '').trim().slice(0, 30);
      // 관리자 앱 고객 상세에서 보낸 링크(c=고객)로 들어와 이름·전화로 참여한 경우 → 그 고객에게 당첨을 붙임 (2026-12-14)
      //  고객관리 번호와 입력한 번호가 달라도 마이페이지·고객 상세에 보이게. 참여 횟수는 그대로 전화번호 기준
      let cid = '';
      const K = String(b.k || '').trim();
      if (K && K.length <= 128 && !K.includes('/')){
        const m = await getDoc(env, 'customers', K).catch(() => null);
        if (m && !m.deleted){
          cid = K;
          // 이름·전화를 비워 보냄 = 「고객관리 정보로 참여」 (2026-12-16) → 서버가 고객관리 이름·전화를 씀
          if (b.auto === true && !name && !phone){ name = String(m.name || '').trim().slice(0, 60) || '고객'; phone = String(m.phone || '').trim().slice(0, 30); }
        }
      }
      const p = pn(phone);
      if (!name) return fail('need-name', 400);
      if (p.length < 7 || p.length > 13) return fail('need-phone', 400);
      // 같은 고객(k) · 같은 기기(d) 로는 전화번호를 바꿔도 다시 참여할 수 없게 (2026-12-16)
      const D = String(b.d || '').trim();
      const extra = [];
      if (cid) extra.push('k' + cid);
      if (/^[A-Za-z0-9]{16,40}$/.test(D)) extra.push('d' + D);
      who = { via: 'link', key: 'p' + p, extra, cid, name, phone, ch: b.ch === 'kk' ? 'kk' : 'wa', lang };
    }

    const r = await drawOnce(env, eid, who);
    if (r.err){
      const extra = {};
      // 이미 참여 → 마이페이지로 본인 확인된 고객에게만 당첨 내역을 돌려줌 (링크 참여는 남의 번호를 넣어 볼 수 있으므로 알려 주지 않음)
      if (r.err === 'limit' && who.via === 'my' && r.wins && r.wins.length){
        const ws = [];
        for (const id of r.wins.slice(-5)){ const w = await getDoc(env, 'draw_wins', id).catch(() => null); if (w && w.void !== true) ws.push(pubWin(w)); }
        extra.wins = ws;
      }
      return json({ ok: false, error: r.err, ...extra }, r.err === 'busy' ? 503 : 409);
    }

    // 🔔 관리자 앱에 알림 — 눌러서 왓츠앱·카톡 발송
    const pz = r.win.prize || {};
    const push = sendAdminPush(env, 'request', {
      title: '🎉 이벤트 당첨 · ' + (pz.ko || ''),
      body: (who.name || '고객') + ' · ' + r.win.code + (who.via === 'link' ? (who.ch === 'kk' ? ' · 카톡 안내 희망' : ' · 왓츠앱 안내 희망') : ' · 마이페이지') + ' — 눌러서 당첨 안내 보내기',
      url: '/staffapp#draw',
    }).catch(() => {});
    if (context.waitUntil) context.waitUntil(push);

    return json({ ok: true, win: pubWin(r.win), idx: r.idx, left: r.left, link: SITE + '/draw?w=' + r.win.__id + (lang === 'en' ? '&lang=en' : '') });
  } catch (e) {
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}
