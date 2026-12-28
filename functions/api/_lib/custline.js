// ─────────────────────────────────────────────────────────────────────────────
// functions/api/_lib/custline.js — 점검보고서 memoParts 에서 고객 말을 적은 줄 빼기 (2026-12-28)
//
// 옛 보고서에는 현장 메모의 「고객: …」 줄이 memoParts 에 섞여 저장된 것이 있다(시각이 붙었거나 「고객 요청: …」처럼 적은 줄).
// 저장된 자료는 고치지 않고, 고객에게 내보낼 때만 뺀다.
//   · 고객 화면(inspect.html)에서 어느 에어컨에도 붙지 않아 지금 보이지 않는 줄만 뺀다 → 이미 보낸 보고서의 상태 · 글은 그대로
//   · 보일 수 있는 줄(「고객 거실2: …」 등)은 넉넉하게 잡아 남겨 둔다 — 그 보고서를 다시 저장하면 빠진다
// timeM · custM 은 inspect-admin.html 과 글자까지 같다. 한쪽을 고치면 양쪽.
// ─────────────────────────────────────────────────────────────────────────────
function timeM(s){
  s=String(s==null?'':s).replace(/^(?:\s*\[\s*\d{1,2}\s*[:：]\s*\d{2}\s*\])*\s*고객\s*\[\s*\d{1,2}\s*[:：]\s*\d{2}\s*\]\s*[:：]?\s*/,'고객: ').replace(/\[\s*\d{1,2}\s*[:：]\s*\d{2}\s*\]\s*/g,'');
  for(var p;p!==s;){p=s;s=s.replace(/^\s*\(?\s*(?:(?:오전|오후|am|pm)\s*)?(?:[01]?\d|2[0-3])[:：][0-5]\d(?![\d.]|[:：]\d|\s*(?:도|℃|°|%|psi|bar))\s*(?:(?:am|pm)\b)?\s*\)?\s*(?:[\-–—~,·:：]\s*)?/i,'');}
  return s.replace(/^\s*고객\s+\(?(?:(?:오전|오후)\s*)?\d{1,2}[:：]\d{2}(?!\d)\)?\s*[:：]?\s*/,'고객: ');}
function custM(s){
  function bare(x){return x.replace(/^[^0-9A-Za-z가-힣]+/,'').replace(/^\d{1,2}[.)]\s*(?=[^\d\s])/,'');}
  s=bare(timeM(bare(timeM(s))));
  if(/^(?:customer|client)s?(?:'s)?(?:\s+[a-z]+){0,2}\s*[:：]/i.test(s))return true;
  var m=/^(?:고객|손님)(?:(?:님|측|분)들?|사(?!무))?/.exec(s);if(!m)return false;
  var r=s.slice(m[0].length),h=s.split(/[.。\n]/)[0],
    said=/(?:[다라자냐]고|[다라]며)\s*(?:함|하|했|말|얘기|이야기|요청|요구|연락|전화|문의|불만)/.test(h),   /* 「소음 난다고 함」 */
    did=/(?:교체|수리|정비|조치|보충|세척|청소|설치|작업|조정)\s*(?:완료|후|했|함|하였|하고|및|진행)/.test(h);
  if(/^(?:이|의|께서|과|와|께|에게|한테)?\s*(?:[가-힣]{2,4}\s+)?(?:(?:요청|요구|동의|승인|승낙|허락|의뢰|문의|신고|연락|접수|협의|합의|상의|확인|안내|입회|참관|부재|지시|결정|희망)\s*(?:사항\s*)?(?:으로(?=\s)|로(?=\s)|에\s*(?:따라|의해|의한|따른)|하에|아래|받고|받아|받은|받음|후(?=[\s,]|에)|뒤|하여|해서|하셔서|대로|없이)|(?:동의|승인|협의|합의|확인|안내)\s*(?:완료|됨|중(?=\s)))/.test(r))return said&&!did;   /* 고객 요청으로 교체 · 고객 동의 후 교체 = 작업 */
  if(said)return true;
  if(/^(?:에게|께|한테|과|와)\s.*(?:안내|설명|권장|권유|고지|협의|상의|합의)/.test(r))return false;   /* 우리가 고객에게 말한 것 */
  if((m[0]==='고객'||m[0]==='손님')&&/^\s*(?:용|전용|대기|화장실|라운지|휴게|상담실|센터|사무실|룸|주차|침실|접견|응접|실(?!외|내))/.test(r)||m[0]==='손님'&&/^\s*방/.test(r))return false;   /* 고객 대기실 · 손님방 = 장소 */
  return !r||/^[^:：]{0,12}[:：]/.test(r)||/^[^0-9A-Za-z가-힣]/.test(r)||/^(?:이|가|은|는|의|께|도|한테|에게|말|요청|요구|문의|신고|불만|불편|의견|의뢰|전달|설명|통화|희망|컴플|클레임|연락|부탁)/.test(r);}

const arr = x => (Array.isArray(x) ? x : []);
const flat = s => String(s == null ? '' : s).normalize('NFC').toLowerCase().replace(/\s+/g, '');

// 이 글이 에어컨 이름을 말하는가 — 고객 화면(locToks · locHit)보다 넓게 잡음
function namer(d){
  const T = new Set(), add = (label, locs) => {
    [label].concat(...locs.map(l => [l].concat(String(l || '').split(/[·,\/()\s\-]+/)))).map(flat).forEach(t => { if (t.length >= 2) T.add(t); });
  };
  const cu = arr(d.coolUnits).filter(Boolean); let n = cu.length;
  cu.forEach(c => add(c.label, [c.loc, c.loc_en]));
  let m = 0; arr(d.equipments).forEach(e => arr(e && e.acs).forEach(a => { if (a && a.label) { m++; add(a.label, [a.loc, a.loc_en]); } }));
  if (!n) n = m;
  const toks = [...T];
  return { n, hit: s => { const z = flat(s); return toks.some(t => z.indexOf(t) >= 0) || (!!d.floorplan && /층|지하|다락/.test(z)); } };
}

export function dropCust(d){
  const L = d && d.memoParts; if (!Array.isArray(L) || !L.length) return d;
  const N = namer(d);
  const K = L.filter(x => {
    if (!x || typeof x !== 'object') return true;
    const l = String(x.loc || '').trim(), t = String(x.t || '').trim(); if (!l && !t) return true;
    // 시각의 「:」에서 잘려 저장된 옛 모양: loc 「[14」 · t 「30] 고객: …」 / loc 「고객 [14」 / loc 「14」 · t 「30 고객: …」
    const cut = /(?:^|[\s\[(])\d{1,2}$/.test(l) && /^\d{2}(?!\d)/.test(t), r = cut ? timeM(l + ':' + t).trim() : '';
    if (!(custM(l ? l + ': ' + t : t) || (cut && custM(r)))) return true;
    if (/\[\s*\d{1,2}$/.test(l) && /^\d{2}\s*\]/.test(t)) {   // inspect.html partM 과 같은 순서
      if (/^\[/.test(l) || /^고객(?![가-힣])/.test(r)) return false;
      return N.n === 1 || N.hit(r);
    }
    return l ? N.hit(l) : (N.n === 1 || N.hit(t));
  });
  if (K.length !== L.length) d.memoParts = K;
  return d;
}
