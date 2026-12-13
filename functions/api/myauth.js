// ─────────────────────────────────────────────────────────────────────────────
// POST /api/myauth — 고객 마이페이지 본인 확인 (2026-11-19)
//   {op:'send',  c, lang}   → 고객상세 전화번호로 인증코드 문자 (Twilio Verify)  → {ok, mask}
//   {op:'check', c, code}   → 코드 확인 → {ok, tok}  (tok = 이 휴대폰의 「마이페이지 열쇠」)
//   {op:'pin',   c, d}      → (2026-12-13) 고객상세 전화번호 뒷자리 4개 확인 → {ok, tok, hk}
//                              틀리면 {error:'wrong', left}, 5번 틀리면 15분 잠금(3번째 잠금부터 24시간) {error:'locked', min}
//   {op:'inst',  c, tok}    → (2026-12-13) 홈 화면 앱 설치됨 기록(customers.my_inst_at)
//   {op:'hk',    c, hk}     → (2026-12-13) 아이폰 홈 화면 앱이 처음 열릴 때 설치 연결표를 열쇠로 바꿈 → {ok, tok}
// 전화번호는 화면에서 받지 않는다 — 항상 고객상세(customers/{c}.phone)의 번호로만 보낸다.
// 자세한 구조는 _lib/myauth.js 머리말.
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, patchDoc, json, fail, rateLimited, originAllowed, pn } from './_lib/fs.js';
import { authOn, smsOn, e164, maskPhone, makeTok, makeHk, checkHk, checkTok, last4, twilio } from './_lib/myauth.js';

const PIN_TRIES = 5, LOCK_MIN = 15, LOCK_LONG_MIN = 24 * 60;
const same4 = (a, b) => { a = String(a); b = String(b); if (a.length !== 4 || b.length !== 4) return false; let r = 0; for (let i = 0; i < 4; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };

export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('origin', 403);
  if (rateLimited(request, 'myauth', 12)) return fail('too-many', 429);
  if (!authOn(env)) return fail('auth-off', 400);
  let b = {}; try { b = await request.json(); } catch (e) {}
  const CID = String(b.c || '').trim();
  if (!CID || CID.length > 128) return fail('no-id', 400);

  let m;
  try { m = await getDoc(env, 'customers', CID); } catch (e) { return fail('server-error', 500); }
  if (!m) return fail('not-found', 404);
  const to = e164(m.phone);
  if (!to || pn(m.phone).length < 7) return fail('no-phone', 400);

  const rec = data => { const p = patchDoc(env, 'customers', CID, data).catch(() => {}); if (context.waitUntil) context.waitUntil(p); return p; };
  const okRec = () => rec({ my_auth_at: new Date().toISOString(), my_auth_n: (parseInt(m.my_auth_n, 10) || 0) + 1, my_pin_fail: 0 });

  try {
    if (b.op === 'pin') {
      const lockAt = Date.parse(m.my_pin_lock || '') || 0;
      if (lockAt > Date.now()) return json({ ok: false, error: 'locked', min: Math.ceil((lockAt - Date.now()) / 60e3) }, 429);
      const d = String(b.d || '').replace(/[^0-9]/g, '');
      if (d.length !== 4) return fail('wrong', 400);
      if (same4(d, last4(m.phone))) {
        await okRec();
        return json({ ok: true, tok: await makeTok(env, CID, m), hk: await makeHk(env, CID, m) });
      }
      const n = (lockAt && lockAt <= Date.now() ? 0 : (parseInt(m.my_pin_fail, 10) || 0)) + 1;
      if (n >= PIN_TRIES) {
        const locks = (parseInt(m.my_pin_locks, 10) || 0) + 1;
        const min = locks >= 3 ? LOCK_LONG_MIN : LOCK_MIN;
        await rec({ my_pin_fail: 0, my_pin_locks: locks, my_pin_lock: new Date(Date.now() + min * 60e3).toISOString() });
        return json({ ok: false, error: 'locked', min }, 429);
      }
      await rec({ my_pin_fail: n });
      return json({ ok: false, error: 'wrong', left: PIN_TRIES - n }, 400);
    }
    if (b.op === 'hk') {
      if (!(await checkHk(env, b.hk, CID, m))) return fail('hk-bad', 400);
      return json({ ok: true, tok: await makeTok(env, CID, m) });
    }
    if (b.op === 'inst') {   // 📲 홈 화면 앱 설치·첫 실행 기록 (열쇠가 맞을 때만) → 관리자·직원 앱에 「설치됨」 (2026-12-13)
      if (!(await checkTok(env, b.tok, CID, m))) return fail('auth', 401);
      if (!m.my_inst_at) await rec({ my_inst_at: new Date().toISOString() });
      return json({ ok: true });
    }
    if ((b.op === 'send' || b.op === 'check') && !smsOn(env)) return fail('auth-off', 400);
    if (b.op === 'send') {
      if (rateLimited(request, 'myauth-send', 4)) return fail('too-many', 429);
      const r = await twilio(env, '/Verifications', { To: to, Channel: 'sms', Locale: b.lang === 'en' ? 'en' : 'ko' });
      const code = r.j && r.j.code;
      if (r.status === 201 || r.status === 200) return json({ ok: true, mask: maskPhone(to) });
      if (r.status === 429 || code === 60203) return fail('too-many', 429);
      if (code === 60200 || code === 60205 || code === 21211 || code === 21614) return fail('bad-number', 400);
      return fail('send-failed', 502);
    }
    if (b.op === 'check') {
      const code = String(b.code || '').replace(/[^0-9]/g, '');
      if (code.length < 4 || code.length > 10) return fail('wrong', 400);
      const r = await twilio(env, '/VerificationCheck', { To: to, Code: code });
      if (r.status === 404 || (r.j && r.j.code === 20404)) return fail('expired', 400);
      if (r.status === 429 || (r.j && r.j.code === 60202)) return fail('too-many', 429);
      if (r.status === 200 && r.j && r.j.status === 'approved') {
        // 기록: 마지막 본인 확인 시각 · 횟수 (고객상세에서 볼 수 있게)
        okRec();
        return json({ ok: true, tok: await makeTok(env, CID, m), hk: await makeHk(env, CID, m) });
      }
      if (r.status === 200) return fail('wrong', 400);
      return fail('check-failed', 502);
    }
    return fail('bad-op', 400);
  } catch (e) {
    return fail('server-error', 500);
  }
}
