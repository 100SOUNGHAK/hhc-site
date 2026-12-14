// ─────────────────────────────────────────────────────────────────────────────
// functions/api/_lib/slot.js — 예약 시간 마감 계산 (booking.js 에서 분리, 2026-12-15)
//  쓰는 곳: /api/booking (고객 예약서) · /api/move (확정 예약 일정 변경 동의)
// ─────────────────────────────────────────────────────────────────────────────
import { queryIn } from './fs.js';

// 시간 글자 → 분 (예약관리 bkTimeMin 과 같은 규칙). 읽을 수 없으면 null
export function tMin(v){
  const s=String(v==null?'':v).split('|')[0].trim();
  if(!s) return null;
  const pm=/오후|저녁|p\.?m\.?/i.test(s), am=/오전|아침|a\.?m\.?/i.test(s);
  let m=s.match(/(\d{1,2})\s*[:시]\s*(\d{1,2})?/);
  if(!m){ const d=s.match(/(\d{1,2})/); if(!d) return null; m=[null,d[1],null]; }
  let h=parseInt(m[1],10)||0; const mi=parseInt(m[2]||'0',10)||0;
  if(pm&&h<12) h+=12; if(am&&h===12) h=0;
  return h*60+mi;
}
const HOLD = { booked: 1, confirmed: 1 };   // 이 상태의 다른 예약이 시간을 차지함
const GAP = 60;                              // 전후 1시간 (다른 고객 신청·확정 예약)
const SGAP = 30;                             // 캘린더 수기 일정: 시작 30분 전 ~ 끝 30분 뒤 (2026-12-09)
// 다른 예약이 차지한 시간: { 날짜: [{m:시작분, e:끝분, id}, …] }
// (2026-12-09) 캘린더 수기 일정(schedules · 예약 미러 아닌 것)도 그 시간을 차지함 — 시작 30분 전 ~ 끝(없으면 시작) 30분 뒤까지 막음
//   id 는 'sch_' + 일정 문서 ID (관리자 「그래도 넣기」 schedule_force 에도 같은 모양으로 남음)
export async function busyMap(env, selfId, dates){
  const ds=[...new Set((dates||[]).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)))].slice(0,60);
  const out={}; if(!ds.length) return out;
  const rows=await queryIn(env,'bookings','booking_date',ds,300);
  for(const r of rows){
    if(!r||r.__id===selfId||!HOLD[r.status]) continue;
    const m=tMin(r.booking_time); if(m==null) continue;
    (out[r.booking_date]=out[r.booking_date]||[]).push({a:m-GAP, b:m+GAP, id:r.__id});
  }
  let sch=[]; try { sch=await queryIn(env,'schedules','date',ds,300); } catch(e){ sch=[]; }
  for(const s of sch){
    if(!s||s.booking_id) continue;                                 // 확정 예약 미러는 위 bookings 로 이미 셈
    const m=tMin(s.time_s); if(m==null) continue;                   // 시간 없는(종일) 일정은 막지 않음
    const e=tMin(s.time_e); const en=(e!=null&&e>m)?e:m;
    (out[s.date]=out[s.date]||[]).push({a:m-SGAP, b:en+SGAP, id:'sch_'+s.__id});
  }
  return out;
}
// force = 관리자가 「그래도 넣기」한 후보 시간 {날짜:{시간:[그때 겹친 예약ID…]}} (2026-12-09) — 그 예약들과는 겹쳐도 마감 아님
export const clash=(busy,date,time,force)=>{ const m=tMin(time); if(m==null) return false;
  const ok=(force&&force[date]&&Array.isArray(force[date][time]))?force[date][time]:[];
  return (busy[date]||[]).some(x=>m>=x.a&&m<=x.b&&ok.indexOf(x.id)<0); };
export function parseJ(s,d){ try{ const v=JSON.parse(s||''); return v&&typeof v==='object'?v:d; }catch(e){ return d; } }

