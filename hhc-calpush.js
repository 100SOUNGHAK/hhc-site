/* ============================================================
   hhc-calpush.js — 예약·일정이 바뀌면 「HHC 예약」 구글 캘린더로 바로 내보내기 (2026-12-15)
   · 일정 화면(schedule.html) · 예약관리(booking-admin.html)의 실시간 구독(onSnapshot)에서
     hhcCalPush('이름', snap) 을 부른다. 처음 한 번(화면을 연 순간)은 건너뛰고, 그 뒤에 바뀐 것이 있으면
     4초 기다렸다가 Worker(hhc-site) 의 /push-now 에 한 번만 알린다.
   · 다른 화면(수리요청·의뢰 등)에서 바꾼 것도 이 두 화면 중 하나가 열려 있으면 같이 잡힌다.
     둘 다 닫혀 있으면 Worker 가 15분마다 하는 동기화로 반영된다.
   · 보내는 것은 「바뀌었다」는 신호뿐 — 예약 내용·고객 정보는 보내지 않는다.
   ============================================================ */
(function () {
  // ⬇ hhc-site Worker 주소 (Cloudflare → Workers → hhc-site 화면의 workers.dev 주소). 비어 있으면 아무 일도 안 함
  var WORKER = 'https://hhc-site.kopeco100.workers.dev';

  var seen = {}, timer = null;
  function send() {
    timer = null;
    if (!WORKER) return;
    var url = WORKER.replace(/\/+$/, '') + '/push-now';
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(url, '')) return;
    } catch (e) {}
    try { fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true }).catch(function () {}); } catch (e) {}
  }
  window.hhcCalPush = function (name, snap) {
    try {
      if (!seen[name]) { seen[name] = true; return; }               // 화면을 처음 열 때 받은 전체 목록은 건너뜀
      if (snap && snap.metadata && snap.metadata.fromCache && !snap.metadata.hasPendingWrites) return;
      if (snap && typeof snap.docChanges === 'function' && !snap.docChanges().length) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(send, 4000);                                 // 여러 건을 연달아 고치면 한 번만
    } catch (e) {}
  };
})();
