// _lib/farguess.js — 📍 「이름만 있는 목적지」의 엉뚱한 길찾기 결과 거르기 (2026-12-22)
//  · 등록 좌표·주소 없이 콘도명(예: "AGILE")만 구글 Routes 에 보내면 이름이 같은 먼 곳으로 잡힐 수 있음
//    (KL 시내 콘도가 167km·134분으로 계산되어 고객 문구에 들어간 일)
//  · 이름뿐(쉼표도 5자리 우편번호도 없음) + FAR_KM 초과일 때만 true → 결과를 쓰지 않고 위치 등록을 요청
//  · 좌표가 있거나 제대로 된 주소면 먼 곳(Johor 등)도 그대로 — 좌표로 계산한 때는 부르지 않음
//  · travel.js(eta) · loc.js(route) 가 함께 씀
export const FAR_KM = 60;
export function farGuess(daddr, meters){
  const s = String(daddr || '').trim();
  if (!s || /[,，]/.test(s) || /(^|\D)\d{5}(?!\d)/.test(s)) return false;
  return (+meters || 0) > FAR_KM * 1000;
}
