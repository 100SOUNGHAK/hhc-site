// ─────────────────────────────────────────────────────────────────
// 🌅 룰렛 이벤트 「예약 전환」 (2026-12-28)
//  draw_events 문서의 next{from,to,title_ko,title_en,theme} = 그 날부터 바뀔 이름·기간·꾸미기 예약.
//  말레이시아 날짜가 next.from 이 되면 0시부터 그 값으로 덮어쓴 이벤트로 다룹니다 (문서는 그대로 → 남은 수량·참여 횟수·보낸 링크 유지).
//  draw_events 를 읽는 서버 코드(draw.js · my.js · drawog.js)는 모두 이 함수를 거칩니다.
//  관리자 화면 draw-admin.html · customer-admin.html 에도 같은 규칙이 들어 있습니다 — 고칠 땐 함께.
// ─────────────────────────────────────────────────────────────────
const isDay = s => { if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const t = new Date(s + 'T00:00:00Z'); return !isNaN(t) && t.toISOString().slice(0, 10) === s; };
const THEMES = ['', 'xmas', 'newyear'];
// 📌 2026 연말 이벤트의 기본 예약 (대표님 확정 2026-12-28: 2027-01-01 전환 · 1월 31일까지) — 관리자가 따로 누르지 않아도 바뀝니다.
//  문서에 next 칸이 아예 없고 종료일이 원래대로(2026-12-31)일 때만. 관리자 화면에서 고치면 그 값, 예약을 취소하면(next:null) 바뀌지 않음
const PRE_ID = '7XkEyV3ZIOS9zu33o1ph';
const PRE = { from: '2027-01-01', to: '2027-01-31', title_ko: '2027 새해맞이 행운의 룰렛 이벤트', title_en: '2027 NEW YEAR LUCKY SPIN', theme: 'newyear' };
const nextOf = ev => ev.next === undefined && ev.__id === PRE_ID && ev.theme === 'xmas' && ev.to === '2026-12-31' ? PRE : ev.next;
export function evNow(ev, today){
  if (!ev) return ev;
  const x = nextOf(ev), { next: _n, ...base } = ev;   // next 는 밖으로 내보내지 않음
  const td = today || new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);   // 말레이시아 날짜
  if (!x || typeof x !== 'object' || !isDay(x.from) || !isDay(x.to) || x.from > x.to || td < x.from) return base;
  const ko = String(x.title_ko || '').trim(), en = String(x.title_en || '').trim();
  return { ...base, from: x.from, to: x.to, theme: THEMES.includes(x.theme) ? x.theme : base.theme,
    title_ko: ko || base.title_ko, title_en: en || ko || base.title_en };
}
