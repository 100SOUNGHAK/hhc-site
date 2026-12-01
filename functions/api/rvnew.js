// ─────────────────────────────────────────────────────────────────────────────
// POST /api/rvnew — ⭐ 새 리뷰 등록 → 관리자 앱 알림 (2026-12-01)
//  홈페이지 리뷰 작성 창에서 리뷰가 저장된 직후(적립 신청이 있으면 그 뒤에) 화면이 이 창구를 부른다.
//
//  · 리뷰가 실제로 있고 방금(30분 이내) 쓴 것인지 확인한 뒤에만 보낸다 — 남이 아무 번호로 알림을 울리는 일 방지.
//  · 같은 리뷰는 한 번만 보낸다 (관리자 전용 review_push/{리뷰 ID} 에 보낸 기록).
//  · 알림 내용: 작성자 이름 · 별점 · 후기 앞부분 · 사진 장수 · 🎁 적립 신청 여부 (연락처는 넣지 않음).
//  · 누르면 관리자 앱 「⭐ 리뷰관리」 화면이 열린다 (sw.js tab:'reviews').
//
//  본문: {rid}
//  응답: {ok:true, push:{…}} · 이미 보낸 리뷰면 {ok:true, dup:true}
// ─────────────────────────────────────────────────────────────────────────────
import { getDoc, patchDoc, json, fail, rateLimited, originAllowed } from './_lib/fs.js';
import { sendAdminPush } from './_lib/push.js';

const ID_RE = /^[A-Za-z0-9]{10,40}$/;
const oneLine = (v, n) => {
  const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n) + '…' : s;
};

export async function onRequestPost(context){
  const { request, env } = context;
  if (!originAllowed(request)) return fail('forbidden', 403);
  if (rateLimited(request, 'rvnew', 6)) return fail('too many requests', 429);
  let b;
  try { b = await request.json(); } catch (e) { return fail('bad-json'); }
  const rid = String((b && b.rid) || '');
  if (!ID_RE.test(rid)) return fail('bad-id');
  try {
    const rv = await getDoc(env, 'reviews', rid);
    if (!rv) return fail('no-review', 404);
    const age = Date.now() - Date.parse(rv.created_at || 0);
    if (!(age > -5 * 60e3 && age < 30 * 60e3)) return fail('too-late', 409);
    const ex = await getDoc(env, 'review_push', rid).catch(() => null);
    if (ex) return json({ ok: true, dup: true });
    // 먼저 기록 — 화면이 두 번 불러도 알림은 한 번만
    await patchDoc(env, 'review_push', rid, { rid, sent_at: new Date().toISOString() });

    const claim = await getDoc(env, 'review_claims', rid).catch(() => null);
    const r = Math.max(0, Math.min(5, Math.round(Number(rv.rating) || 0)));
    const stars = '★'.repeat(r) + '☆'.repeat(5 - r);
    const nPh = Array.isArray(rv.photos) ? rv.photos.length : 0;
    const title = '⭐ 새 리뷰 등록' + (claim ? ' · 🎁 적립 신청' : '');
    const body = oneLine(rv.name, 20) + ' ' + stars + (nPh ? ' · 📷' + nPh : '') +
      '\n「' + oneLine(rv.text, 60) + '」' +
      (claim ? '\n고객관리 「⭐ 리뷰 보상」에서 확인 후 적립해 주세요' : '');
    const push = await sendAdminPush(env, 'review', { title, body }).catch(() => ({ ok: false }));
    await patchDoc(env, 'review_push', rid, { ok: !!(push && push.ok), sent: (push && push.sent) || 0 }).catch(() => {});
    return json({ ok: true, push });
  } catch (e) {
    return fail(e.message === 'env-missing' ? 'server-not-configured' : 'server-error', 500);
  }
}
