// ─────────────────────────────────────────────────────────────────────────────
// functions/api/_lib/xfermask.js — 양도자가 보는 계약서·이용내역에서 「새 계약번호」 가리기 (2026-12-28 대표님 결정)
//
// 저장된 자료와 관리자 화면은 그대로 두고, 고객에게 내보낼 때만(doc.js t=contract · my.js contracts) 뺀다.
//   · 받는 분 이름은 남기고 계약번호만 뺌:  「잔액 상계 — 양도 (양수인 홍길동 · HHC-…)」 → 「… (양수인 홍길동)」
//   · 새 계약의 문서 ID(link_to · to_id · transferred_to)로는 받는 분 계약서가 열리므로 뜻 없는 짝 값(x1, x2 …)으로 바꿈
//     — 그냥 지우면 my.html ctEndInfo 가 이용내역 줄과 offset_log 줄을 짝짓지 못해 양도 합계를 두 번 셀 수 있음
//   · 갱신(renewal) · 합침(merge) 줄은 본인 계약번호라 건드리지 않음
// ─────────────────────────────────────────────────────────────────────────────
const KO = /^\s*(?:잔액 상계\s*[—–-]\s*(?:일부 )?양도(?=\s*\(|\s*$)|양수인에게 잔액 양도)/;
const EN = /^\s*Balance offset\s*[—–-]\s*(?:partial )?transfer\b/i;
const NO = '(?:[A-Za-z]{2,}[-_][\\w-]+|[A-Za-z]{2,}\\d{4,}|\\d[\\d-]{5,})';   // HHC-2026-1220-01 · HHC-AB12CD34 등
const cut = (s, a, b) => s.split(a).join(b);

// 문자열이든 배열이든 배열로 (깨졌거나 배열이 아니면 null) · 돌려줄 때는 원래 형식으로
function arr(v){ try { const x = typeof v === 'string' ? JSON.parse(v) : v; return Array.isArray(x) ? x : null; } catch (e) { return null; } }
const back = (v, a) => (typeof v === 'string' ? JSON.stringify(a) : a);

function line(s, nos){
  if (typeof s !== 'string' || !s) return s;
  let z = s, hit = false;
  // ① 상계 기록에 적힌 번호를 정확히 뺌 (이름에 「·」나 괄호가 있어도 이름은 그대로)
  for (const n of nos) if (z.includes(n)) { hit = true; z = cut(cut(z, ' · ' + n + ')', ')'), ' (' + n + ')', ''); if (n.length >= 6) z = cut(z, n, ''); }
  // ② 상계 기록이 없는 예전 줄 — 맨 끝 번호 하나만
  if (!hit) {
    const a = z.replace(new RegExp('\\s*·\\s*' + NO + '\\s*\\)(?!.*\\))'), ')');
    z = a !== z ? a : z.replace(new RegExp('\\s*\\(\\s*' + NO + '\\s*\\)(?!.*\\))'), '');
  }
  // ③ 이름이 비어 있던 줄은 괄호 · to 까지 뺌
  z = z.replace(/\s*\(\s*(?:양수인)?\s*·?\s*\)/g, '').replace(/^(\s*Balance offset\s*[—–-]\s*(?:partial )?transfer)\s+to\s*$/i, '$1');
  return z === s ? s : z.trimEnd();
}

function mask(c){
  const log = arr(c.offset_log), xs = (log || []).filter(o => o && typeof o === 'object' && o.kind === 'transfer');
  const ids = new Map(), tok = v => { const k = String(v); if (!ids.has(k)) ids.set(k, 'x' + (ids.size + 1)); return ids.get(k); };
  xs.forEach(o => { if (o.to_id) tok(o.to_id); }); if (c.transferred_to) tok(c.transferred_to);
  const nos = [...new Set(xs.map(o => String(o.to_no || '').trim()).filter(Boolean))].sort((a, b) => b.length - a.length);

  const hist = v => {
    const h = arr(v); if (!h) return v;
    let ch = false;
    const r = h.map(u => {
      if (!u || typeof u !== 'object' || u.merge) return u;
      const mv = u.link_move === 'out' || !u.link_move, to = u.link_to ? String(u.link_to) : '';
      if (!mv || !(KO.test(String(u.desc || '')) || EN.test(String(u.desc_en || '')) || (u.link_move === 'out' && to && ids.has(to)))) return u;
      const y = { ...u, desc: line(u.desc, nos), desc_en: line(u.desc_en, nos) };
      for (const k of ['desc', 'desc_en']) if (!(k in u)) delete y[k];
      if (to) y.link_to = tok(to);
      ch = true; return y;
    });
    return ch ? back(v, r) : v;
  };

  const o = { ...c };
  if (c.usage_history) o.usage_history = hist(c.usage_history);
  const mf = c.merged_from ? arr(c.merged_from) : null;
  if (mf) o.merged_from = back(c.merged_from, mf.map(m => (m && typeof m === 'object' && m.hist ? { ...m, hist: hist(m.hist) } : m)));
  if (xs.length) o.offset_log = back(c.offset_log, log.map(x => {
    if (!xs.includes(x)) return x;
    const y = { ...x }; delete y.to_no; delete y.by; if (y.to_id) y.to_id = tok(y.to_id); return y;
  }));
  if (c.transferred_to) o.transferred_to = tok(c.transferred_to);
  return o;
}

export function maskXfer(c){
  if (!c || typeof c !== 'object') return c;
  try { return mask(c); } catch (e) { console.error('xfermask', e && e.message); return c; }
}
