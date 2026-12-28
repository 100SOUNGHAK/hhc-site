// ─────────────────────────────────────────────────────────────────
// 🎯 룰렛 이벤트 링크(/draw?e=…) 미리보기 (2026-12-14)
//  왓츠앱·카카오톡이 링크 머리글(og:*)로 만드는 미리보기 카드를 「그 이벤트」에 맞게:
//  연말 테마면 og-draw-xmas.jpg · 새해 테마면 og-draw-ny.jpg(영어 링크 lang=en 은 이름 끝에 -en), 제목 = 이벤트 이름, 설명 = 최고 경품 · 마감일.
//  _middleware.js(링크를 바로 보낼 때)와 r.js(짧은 링크)에서 함께 씁니다.
// ─────────────────────────────────────────────────────────────────
import { getDoc } from './fs.js';
import { evNow } from './evnow.js';
const SITE = 'https://happyhomecare.com.my';
export async function drawMeta(env, t){
  if (!/^\/draw(\.html)?$/i.test(t.pathname)) return null;
  const e = (t.searchParams.get('e') || '').trim();
  if (!e || e.length > 80 || /[\/?#]/.test(e)) return null;
  let ev = null; try { ev = evNow(await getDoc(env, 'draw_events', e)); } catch (_) { ev = null; }
  if (!ev) return null;
  const en = t.searchParams.get('lang') === 'en';
  const used = ev.used || {};
  const left = p => (p.q === null || p.q === undefined || p.q === '') ? 1 : (parseInt(p.q, 10) || 0) - (parseInt(used[p.id], 10) || 0);
  const ps = (ev.prizes || []).filter(p => p && p.id);
  const tp = ps.find(p => p.top === true && left(p) > 0) || ps.find(p => left(p) > 0) || ps[0];
  const top = tp ? (en ? (tp.en || tp.ko) : tp.ko) || '' : '';
  const name = en ? (ev.title_en || ev.title_ko || 'Lucky Spin') : (ev.title_ko || '럭키 룰렛');
  let till = '';
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(ev.to || '');
  if (m) till = en ? `until ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[1] - 1]} ${+m[2]}` : `${+m[1]}월 ${+m[2]}일까지`;
  const title = en ? `🎯 ${name} — every spin wins!` : `🎯 ${name} — 꽝 없는 100% 당첨!`;
  const desc = [top ? (en ? 'Top prize: ' + top : '최고 경품 ' + top) : '', till, en ? 'Spin now' : '지금 룰렛을 돌려 보세요'].filter(Boolean).join(' · ');
  return { title, desc, image: `${SITE}/og-draw${ev.theme === 'xmas' ? '-xmas' : ev.theme === 'newyear' ? '-ny' : ''}${en ? '-en' : ''}.jpg`, w: '1200', h: '630' };
}
