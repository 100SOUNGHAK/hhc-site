// ─────────────────────────────────────────────────────────────────────────────
// /api/golddraw — 👑 골드 이상 가입 축하 「황금 카드 뽑기」 서버 창구 (2027-01)
//
//   GET  /api/golddraw            → { ok, event }        지금 가입하면 참여할 수 있는 행사 (없으면 event:null)
//   GET  /api/golddraw?k=계약ID   → { ok, event, me }    이 계약이 뽑을 수 있는지 · 이미 뽑았으면 당첨 내역
//   POST /api/golddraw {k,lang}   → { ok, win, again }   카드 뽑기 (이미 뽑았으면 같은 당첨을 again:true 로)
//
// ⚠️ 당첨은 「서버」가 정한다. 화면은 결과를 받아 고른 카드를 뒤집을 뿐이다 (어느 카드를 골라도 확률은 같음).
//    트랜잭션 안에서 계약·행사·당첨을 다시 읽어 판정하고, 당첨 문서ID 가 계약(공동계약은 joint_id) 자체라
//    동시에 여러 번 눌러도 한 번만 당첨되고, 여러 고객이 함께 눌러도 수량을 넘지 않는다.
// ⚠️ 여기서는 적립금을 넣지 않는다. 관리자가 golddraw-admin.html 에서 입금을 확인하고 「적립금 넣기」를 눌러 확정한다.
//    계약 문서ID 를 아는 사람만 열 수 있음 = 계약서 링크(/api/doc?t=contract)와 같은 수준. 전화번호는 내보내지 않음.
// 자격 규칙·공개 정보: _lib/gdraw.js
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, listAll, batchGet, getToken, fsBase, toFs, docToObj, json, fail, rateLimited, originAllowed } from './_lib/fs.js';
import { sendAdminPush } from './_lib/push.js';
import { currentEvent, stateOf, whyNot, pool, winIds, pubEvent, pubWin, tierOf, isRep } from './_lib/gdraw.js';

const DOC_PREFIX = 'projects/happywork-packageplan/databases/(default)/documents';
const LET = 'ABCDEFGHJKMNPQRSTUVWXYZ', NUM = '23456789';   // 헷갈리는 글자(0·O·1·I·L) 제외
const PKG = { gold: '골드', diamond: '다이아몬드', titanium: '티타늄', special: '스페셜' };

const pickCh = abc => { const lim = 256 - 256 % abc.length; let b; do { b = crypto.getRandomValues(new Uint8Array(1))[0]; } while (b >= lim); return abc[b % abc.length]; };
// 당첨번호 GD-6자 — 끝 글자는 늘 영문 (계약서 이용내역이 「AB-123456」처럼 숫자로 끝나는 번호를 인보이스 번호로 보고 지우기 때문)
const newCode = () => { let s = ''; while (s.length < 5) s += pickCh(LET + NUM); return 'GD-' + s + pickCh(LET); };
const okId = k => typeof k === 'string' && k.length > 0 && k.length <= 128 && !/[/`]/.test(k) && !/^__.*__$/.test(k);

// ── Firestore 트랜잭션 (REST) — functions/api/draw.js 와 같은 방식 ───────────────
async function fsCall(env, method, url, body){
  const tok = await getToken(env);
  const r = await fetch(url, { method, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, ok: r.ok, json: await r.json().catch(() => null) };
}
class Again extends Error {}   // 동시에 누름 → 처음부터 다시
async function txGet(env, tx, coll, id){
  const r = await fsCall(env, 'GET', fsBase(env) + '/' + coll + '/' + encodeURIComponent(id) + '?transaction=' + encodeURIComponent(tx));
  if (r.status === 404) return null;
  if (r.status === 409) throw new Again();
  if (!r.ok) throw new Error('tx-read-' + r.status);
  return docToObj(r.json);
}
const fields = o => { const f = {}; for (const k in o) if (o[k] !== undefined) f[k] = toFs(o[k]); return f; };
const nameOf = (coll, id) => DOC_PREFIX + '/' + coll + '/' + id;

async function tryDraw(env, tx, eid, k, lang){
  const ct = await txGet(env, tx, 'contracts', k);
  if (!ct) return { err: 'not-found' };
  const ev = await txGet(env, tx, 'gdraw_events', eid);
  const ids = winIds(eid, ct);
  for (const id of ids){   // 이미 뽑았으면 그 당첨 그대로 — 통신이 끊겨 다시 눌러도 안전
    const w = await txGet(env, tx, 'gdraw_wins', id);
    if (w && isRep(ct)) return { win: w, ct, again: true };
  }
  const why = whyNot(ev, ct);
  if (why) return { err: why };

  const P = pool(ev), tot = P.reduce((s, p) => s + parseFloat(p.w), 0);   // 남은 수량이 있는 경품만, 비중대로
  let x = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * tot, pick = P[P.length - 1];
  for (const p of P){ x -= parseFloat(p.w); if (x < 0){ pick = p; break; } }

  const win = {
    eid, ct: k, joint_id: ct.joint_id || '', contract_no: ct.contract_no || '', pkg: ct.package_id || '',
    name: ct.name || '', phone: ct.phone || '', pid: pick.id, amt: parseFloat(pick.amt), code: newCode(),
    at: new Date().toISOString(), lang, ev_ko: ev.title_ko || '', ev_en: ev.title_en || ev.title_ko || '',
    credited: false, credited_at: '', credited_by: '', void: false, sent: {},
  };
  const n = (parseInt((ev.used || {})[pick.id], 10) || 0) + 1;
  const c = await fsCall(env, 'POST', fsBase(env) + ':commit', { transaction: tx, writes: [
    { update: { name: nameOf('gdraw_events', eid), fields: { used: { mapValue: { fields: { [pick.id]: toFs(n) } } } } },
      updateMask: { fieldPaths: ['used.`' + String(pick.id).replace(/[`\\]/g, '') + '`'] }, currentDocument: { exists: true } },
    { update: { name: nameOf('gdraw_wins', ids[0]), fields: fields(win) }, currentDocument: { exists: false } },
  ] });
  if (c.ok) return { win: { ...win, __id: ids[0] }, ct, done: true };
  if (c.status === 409 || c.status === 400) throw new Again();
  throw new Error('tx-commit-' + c.status);
}
async function drawOnce(env, eid, k, lang){
  for (let i = 0; i < 6; i++){
    if (i) await new Promise(r => setTimeout(r, 100 * i + Math.random() * 300));
    const b = await fsCall(env, 'POST', fsBase(env) + ':beginTransaction', { options: { readWrite: {} } });
    if (!b.ok || !b.json || !b.json.transaction) throw new Error('tx-begin');
    const tx = b.json.transaction;
    let r = null;
    try { r = await tryDraw(env, tx, eid, k, lang); } catch (e) { if (!(e instanceof Again)) throw e; }
    if (r && r.done) return r;
    await fsCall(env, 'POST', fsBase(env) + ':rollback', { transaction: tx }).catch(() => {});   // 읽어 둔 문서를 바로 풀어 줌 (다른 고객이 기다리지 않게)
    if (r) return r;
  }
  return { err: 'busy' };
}

// 이 계약의 당첨 문서들 — 문서ID 로 바로 읽음
const winsOf = (env, all, ct) => batchGet(env, 'gdraw_wins', all.flatMap(e => winIds(e.__id, ct)));

export async function onRequestGet(context){
  const { request, env } = context;
  if (rateLimited(request, 'gdraw-g', 60)) return fail('too-many', 429);
  const u = new URL(request.url), k = (u.searchParams.get('k') || '').trim();
  try {
    if (!u.searchParams.has('k')) return json({ ok: true, event: pubEvent(currentEvent(await listAll(env, 'gdraw_events'))) });
    if (!okId(k)) return fail('not-found', 404);
    const [ct, all] = await Promise.all([getDoc(env, 'contracts', k), listAll(env, 'gdraw_events')]);
    if (!ct) return fail('not-found', 404);
    const s = stateOf(all, ct, all.length ? await winsOf(env, all, ct) : []);
    return json({ ok: true, event: pubEvent(s.ev), me: s.me });
  } catch (e) {
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}

export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('origin', 403);
  if (rateLimited(request, 'gdraw-p', 10)) return fail('too-many', 429);
  let b = {}; try { b = (await request.json()) || {}; } catch (e) {}
  const k = String(b.k || '').trim(), lang = b.lang === 'en' ? 'en' : 'ko';
  try {
    if (!okId(k)) return fail('not-found', 404);
    const [ct, all] = await Promise.all([getDoc(env, 'contracts', k), listAll(env, 'gdraw_events')]);
    if (!ct) return fail('not-found', 404);
    const s = stateOf(all, ct, all.length ? await winsOf(env, all, ct) : []);
    if (s.win) return s.me.win ? json({ ok: true, win: s.me.win, again: true }) : json({ ok: false, error: 'done' }, 409);
    if (s.me.why) return json({ ok: false, error: s.me.why }, 409);

    const r = await drawOnce(env, s.ev.__id, k, lang);
    if (r.err) return json({ ok: false, error: r.err }, r.err === 'busy' ? 503 : r.err === 'not-found' ? 404 : 409);
    const win = pubWin(r.win);
    if (!win) return json({ ok: false, error: 'done' }, 409);
    if (!r.again){   // 🔔 관리자 앱 알림 — 눌러서 입금 확인 · 적립금 넣기
      const push = sendAdminPush(env, 'request', {
        title: '👑 골드 가입 추첨 당첨 · RM ' + win.amt.toLocaleString('en-US'),
        body: (r.win.name || '고객') + ' · ' + (PKG[tierOf(r.ct)] || '') + ' · ' + win.code + ' — 입금 확인 뒤 적립금을 넣어 주세요',
        url: '/staffapp#draw',
      }).catch(() => {});
      if (context.waitUntil) context.waitUntil(push);
    }
    return json({ ok: true, win, again: !!r.again });
  } catch (e) {
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}
