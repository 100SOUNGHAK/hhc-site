// ─────────────────────────────────────────────────────────────────────────────
// POST /api/presite — 설치 전 현장점검보고서(presite.html)에서 고객이 고른 설치 방식 저장 (2027-01-02)
//  본문: {id, sys:'single'|'multi', scope:'units'|'full', lang, by:'admin'?}
//  → inspections/{id} 맨 위 칸 presite_choice{sys?,scope,label,lang,at,by?,prev?} + presite_choice_new:true (확인 전)
//    + 관리자 앱 알림(push.js 'presite'). 이메일은 화면(presite.html)이 isNew 일 때만 보냄
//
// · presite 객체 안에 넣지 않음 — 그 칸은 작성 화면(inspect-admin)이 저장할 때마다 통째로 바꿈.
// · 에어컨이 1대면 작업 범위만 받음 (presite.html kinds 와 같은 규칙).
// · 이름 등은 받지 않고 문서에서 읽음. 같은 내용을 또 보내면 저장도 알림도 하지 않음(isNew:false).
// · by:'admin' = 관리자 화면 안이나 관리자 로그인을 한 기기에서 누른 것. 고객이 나중에 같은 내용을 직접 보내면 새 선택으로 봄.
// · by:'edit' = 관리자가 관리자 화면에서 바꿔 기록한 선택(/hhc-pschoice.js 가 직접 씀 — 여기서는 받지 않음). 고객이 같은 내용을 보내면 이미 정해진 것이라 isNew:false,
//   다른 내용을 보내면 새 선택(변경)이고 prev 에 그 기록이 남음.
// · prev = 바로 앞 선택. 관리자 기기에서 보낸 것이 고객 선택을 덮어도 고객 것이 남게 함.
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, patchDoc, json, fail, rateLimited, originAllowed } from './_lib/fs.js';
import { sendAdminPush } from './_lib/push.js';

const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
// presite.html 한국어 선택지 이름(T.ko.o)과 같은 말 — 한쪽을 고치면 같이
const SYS = { single: '싱글 실외기 제품', multi: '멀티 실외기 제품' };
const SCOPE = { units: '에어컨만 교체 설치', full: '냉매배관 포함 전체 신규 설치' };
const same = (a, b) => (a.sys || '') === (b.sys || '') && a.scope === b.scope;

export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'ps', 10)) return fail('too many requests', 429);
  let b; try { b = await request.json(); } catch (e) { return fail('bad request', 400); }
  const id = String((b && b.id) || '').trim();
  if (!id || id.length > 200) return fail('no-id', 400);
  if (!has(SCOPE, b.scope)) return fail('bad-choice', 400);
  try {
    const d = await getDoc(env, 'inspections', id);
    if (!d || d.type !== 'presite') return fail('not-found', 404);
    const n = d.presite && Array.isArray(d.presite.units) ? d.presite.units.length : 0;
    if (!n) return fail('no-units', 400);
    if (n > 1 && !has(SYS, b.sys)) return fail('bad-choice', 400);
    const c = {
      ...(n > 1 ? { sys: b.sys } : {}),
      scope: b.scope,
      label: (n > 1 ? SYS[b.sys] + ' · ' : '') + SCOPE[b.scope],
      lang: b.lang === 'en' ? 'en' : 'ko',
      at: new Date().toISOString(),
      ...(b.by === 'admin' ? { by: 'admin' } : {}),
    };
    const cur = d.presite_choice && typeof d.presite_choice === 'object' && d.presite_choice.scope ? d.presite_choice : null;
    if (cur && same(cur, c) && (cur.by !== 'admin' || c.by === 'admin')) return json({ ok: true, isNew: false, choice: cur });
    if (cur) {
      const p = cur.by === 'admin' && cur.prev ? cur.prev : cur;
      if (!same(p, c)) { c.prev = Object.assign({}, p); delete c.prev.prev; }
    }
    const changed = !!cur && !same(cur, c);
    await patchDoc(env, 'inspections', id, { presite_choice: c, presite_choice_new: true });
    const who = String(d.client || '').trim().slice(0, 60) || '고객 이름 없음';
    const push = await sendAdminPush(env, 'presite', {
      od: id,
      title: '🔍 설치 방식 선택 ' + (changed ? '변경' : '도착') + (c.by ? ' (관리자 기기에서 보냄)' : ''),
      body: who + ' · ' + c.label,
    }).catch(() => ({ ok: false }));
    return json({ ok: true, isNew: true, changed, choice: c, pushed: !!(push && push.ok) });
  } catch (e) { return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500); }
}
