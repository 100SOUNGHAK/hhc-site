// ─────────────────────────────────────────────────────────────────────────────
// /api/team — 관리자 앱 초대 QR · 사용 신청 · 승인 상태 (2026-12-13)
//
//  흐름: 대표가 관리자 앱 「기타 → 앱 사용자」(team-admin.html)에서 초대 QR 을 만든다
//        → 받은 사람이 /join?i=초대코드 를 열고 가입(이메일·비밀번호 또는 Google) + 이름·전화
//        → 이 API 가 staff_access/{이메일} 에 status:'pending' 으로 저장하고 대표 폰에 푸시
//        → 대표가 승인(쓸 메뉴 고르기)하면 status:'on' → 관리자 앱(staffapp)이 바로 열린다
//
//  GET  /api/team?i=초대코드                → {ok, valid, exp, reason}  (join 화면이 먼저 확인)
//  POST /api/team {act:'apply', i, idToken, name, phone}  → {ok, status}
//  POST /api/team {act:'me', idToken}       → {ok, status:'owner'|'on'|'pending'|'off'|'none', tabs, name}
//
//  · idToken = 화면에서 로그인한 Firebase 계정의 토큰. Identity Toolkit accounts:lookup 으로 진짜인지 확인한다.
//  · 저장소: staff_invites/{코드} {tabs, exp(ms), created_at, used_by, used_at, note}
//            staff_access/{이메일 소문자} {email, uid, name, phone, status, tabs, invite, applied_at, approved_at, ...}
//  · 실제 데이터 접근 허용은 firestore.rules 가 staff_access.status === 'on' 을 보고 판단한다.
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, patchDoc, json, fail, rateLimited, originAllowed } from './_lib/fs.js';
import { sendAdminPush } from './_lib/push.js';

const OWNERS = ['kopeco100@gmail.com'];                    // hhc-auth.js ALLOWED · firestore.rules 와 같게
const WEB_KEY = 'AIzaSyAxAaB-CtySH2_ZHJKidwjbhn8ava6rM00';  // 공개 웹 API 키 (관리자 화면 CFG 와 같음)
const CODE_RE = /^[A-Za-z0-9_-]{10,40}$/;

// 로그인 토큰 확인 → {email, uid, verified} 또는 null
async function whoIs(env, idToken){
  if (!idToken || typeof idToken !== 'string' || idToken.length > 4096) return null;
  const url = ((env && env.HHC_IDT_URL) || 'https://identitytoolkit.googleapis.com/v1/accounts:lookup') + '?key=' + WEB_KEY;
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }) });
  if (!r.ok) return null;
  const j = await r.json().catch(() => null);
  const u = j && j.users && j.users[0];
  if (!u || !u.email) return null;
  return { email: String(u.email).toLowerCase(), uid: String(u.localId || ''), verified: !!u.emailVerified };
}

function inviteState(inv, email){
  if (!inv) return 'none';
  if (inv.cancel === true) return 'cancel';
  if (!(Number(inv.exp) > Date.now())) return 'expired';
  if (inv.used_by && inv.used_by !== email) return 'used';
  return 'ok';
}
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

export async function onRequestGet({ request, env }){
  if (rateLimited(request, 'team-g', 30)) return fail('too many requests', 429);
  const i = new URL(request.url).searchParams.get('i') || '';
  if (!CODE_RE.test(i)) return json({ ok: true, valid: false, reason: 'none' });
  const inv = await getDoc(env, 'staff_invites', i).catch(() => null);
  const st = inviteState(inv, '');
  return json({ ok: true, valid: st === 'ok', reason: st, exp: inv ? Number(inv.exp) || 0 : 0 });
}

export async function onRequestPost({ request, env }){
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'team-p', 40)) return fail('too many requests', 429);
  let b; try { b = await request.json(); } catch (e) { return fail('bad json'); }
  const me = await whoIs(env, b && b.idToken).catch(() => null);
  if (!me) return fail('login', 401);
  if (OWNERS.includes(me.email)) return json({ ok: true, status: 'owner', tabs: 'all' });

  const cur = await getDoc(env, 'staff_access', me.email).catch(() => null);

  if (b.act === 'me') {
    if (!cur) return json({ ok: true, status: 'none' });
    return json({ ok: true, status: String(cur.status || 'pending'), tabs: Array.isArray(cur.tabs) ? cur.tabs : 'all', name: String(cur.name || '') });
  }

  if (b.act === 'apply') {
    const name = clean(b.name, 40), phone = clean(b.phone, 24);
    if (!name || !/\d{6,}/.test(phone.replace(/\D/g, ''))) return fail('name/phone');
    // 이미 승인됐거나 중지된 사람은 다시 신청해도 상태를 바꾸지 않는다 (이름·전화만 갱신하지 않음)
    if (cur && (cur.status === 'on' || cur.status === 'off')) return json({ ok: true, status: cur.status });
    const i = String(b.i || '');
    if (!CODE_RE.test(i)) return fail('invite');
    const inv = await getDoc(env, 'staff_invites', i).catch(() => null);
    const st = inviteState(inv, me.email);
    if (st !== 'ok') return json({ ok: false, error: 'invite', reason: st }, 400);
    const now = new Date().toISOString();
    await patchDoc(env, 'staff_access', me.email, {
      email: me.email, uid: me.uid, name, phone, status: 'pending',
      tabs: Array.isArray(inv.tabs) ? inv.tabs : 'all', invite: i, applied_at: now, updated_at: now
    });
    await patchDoc(env, 'staff_invites', i, { used_by: me.email, used_at: now }).catch(() => {});
    const push = await sendAdminPush(env, 'team', { body: name + ' · ' + phone + ' 님이 관리자 앱 사용을 신청했습니다 — 눌러서 승인하세요' }).catch(() => ({ ok: false }));
    return json({ ok: true, status: 'pending', push: !!(push && push.ok) });
  }
  return fail('act');
}
