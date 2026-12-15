// ============================================================
// HHC Calendar Sync Worker
// ① 구글 캘린더(primary) + Google Tasks -> Firestore(schedules 컬렉션) 자동 동기화  (기존 그대로)
// ② [2026-12-15 추가] Firestore(schedules 컬렉션) 예약 -> 구글 캘린더 「HHC 예약」 전용 캘린더로 내보내기
//    - 폰 홈 화면 위젯(Claude 앱)이 이 전용 캘린더를 읽어 예약 일정을 보여줌
//    - 전용 캘린더는 primary 가 아니므로 ①이 다시 Firestore 로 가져오지 않음 (무한 반복 없음)
// ============================================================

// [변경] calendar.app.created 추가 — 이 앱이 만든 캘린더(「HHC 예약」)만 쓰기 가능. primary 는 계속 읽기 전용.
const SCOPES = 'https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/tasks.readonly https://www.googleapis.com/auth/calendar.app.created';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SITE = 'https://happyhomecare.com.my';
const AM8_CRON = '0 0 * * *';         // UTC 00:00 = 말레이시아 08:00 — 🔔 방문 안내(내일 · 오늘) 관리자 알림 + 고객 자동 앱 알림 (2026-11-25)
const PM5_CRON = '0 9 * * *';         // UTC 09:00 = 말레이시아 17:00 — 🔔 방문 안내(7일 전 · 4일 전) 관리자 알림 + 고객 자동 앱 알림
const CUST_CRON = '0 1 * * *';        // UTC 01:00 = 말레이시아 09:00 — 고객 자동 앱 알림 (wrangler.toml crons 와 같은 글자여야 함)

// [추가] 「HHC 예약」 캘린더 설정
const PUSH_CAL_NAME = 'HHC 예약';
const PUSH_TZ = 'Asia/Kuala_Lumpur';
const PUSH_PAST_DAYS = 7;      // 지난 7일
const PUSH_FUTURE_DAYS = 60;   // 앞으로 60일
const PUSH_DEFAULT_MIN = 90;   // 끝나는 시간이 없을 때 기본 1시간 30분 (일정 화면과 같음)

function b64url(bytes) {
  let bin = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlFromStr(str) {
  return b64url(new TextEncoder().encode(str));
}
function pemToBinary(pem) {
  const clean = pem
    .replace(/\\n/g, '\n')
    .replace('-----BEGIN PRIVATE KEY-----', '')
    .replace('-----END PRIVATE KEY-----', '')
    .replace(/\s/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

async function getServiceAccountKey(env) {
  const keyData = pemToBinary(env.FIREBASE_PRIVATE_KEY);
  return crypto.subtle.importKey(
    'pkcs8', keyData,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false, ['sign']
  );
}

// 서버(서비스 계정) 인증 -> Firestore 쓰기용 access token
async function getFirestoreAccessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: env.FIREBASE_CLIENT_EMAIL,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: TOKEN_URL,
    exp: now + 3600,
    iat: now
  };
  const unsigned = b64urlFromStr(JSON.stringify(header)) + '.' + b64urlFromStr(JSON.stringify(payload));
  const key = await getServiceAccountKey(env);
  const sig = await crypto.subtle.sign(
    { name: 'RSASSA-PKCS1-v1_5' }, key, new TextEncoder().encode(unsigned)
  );
  const jwt = unsigned + '.' + b64url(sig);

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt
    })
  });
  const data = await res.json();
  if (!data.access_token) throw new Error('Firestore 인증 실패: ' + JSON.stringify(data));
  return data.access_token;
}

// 사용자(구글 로그인) refresh_token -> Calendar/Tasks 읽기용 access token
async function getUserAccessToken(env) {
  const refreshToken = await env.HHC_KV.get('google_refresh_token');
  if (!refreshToken) throw new Error('구글 로그인이 아직 안 되어 있습니다. /auth 로 먼저 로그인하세요.');
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });
  const data = await res.json();
  if (!data.access_token) throw new Error('구글 토큰 갱신 실패: ' + JSON.stringify(data));
  return data.access_token;
}

// ---- Google Calendar ----
async function fetchCalendarEvents(accessToken, timeMin, timeMax) {
  let events = [];
  let pageToken = '';
  do {
    const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events');
    url.searchParams.set('timeMin', timeMin);
    url.searchParams.set('timeMax', timeMax);
    url.searchParams.set('singleEvents', 'true');
    url.searchParams.set('orderBy', 'startTime');
    url.searchParams.set('maxResults', '250');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + accessToken } });
    const data = await res.json();
    if (data.error) throw new Error('Calendar API 오류: ' + JSON.stringify(data.error));
    events = events.concat(data.items || []);
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return events;
}

// ---- Google Tasks ----
async function fetchAllTasks(accessToken) {
  const listsRes = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
    headers: { Authorization: 'Bearer ' + accessToken }
  });
  const listsData = await listsRes.json();
  if (listsData.error) throw new Error('Tasks API 오류: ' + JSON.stringify(listsData.error));
  let allTasks = [];
  for (const list of (listsData.items || [])) {
    let pageToken = '';
    do {
      const url = new URL(`https://tasks.googleapis.com/tasks/v1/lists/${list.id}/tasks`);
      url.searchParams.set('showCompleted', 'true');
      url.searchParams.set('showHidden', 'true');
      url.searchParams.set('maxResults', '100');
      if (pageToken) url.searchParams.set('pageToken', pageToken);
      const res = await fetch(url, { headers: { Authorization: 'Bearer ' + accessToken } });
      const data = await res.json();
      if (data.error) throw new Error('Tasks API 오류: ' + JSON.stringify(data.error));
      (data.items || []).forEach(t => allTasks.push(t));
      pageToken = data.nextPageToken || '';
    } while (pageToken);
  }
  return allTasks;
}

// ---- Firestore REST 쓰기 ----
function toFirestoreValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return { doubleValue: v };
  return { stringValue: String(v) };
}
function toFirestoreFields(obj) {
  const fields = {};
  Object.keys(obj).forEach(k => { fields[k] = toFirestoreValue(obj[k]); });
  return fields;
}
function firestoreProjectId(env) {
  return env.FIREBASE_CLIENT_EMAIL.split('@')[1].split('.iam.gserviceaccount.com')[0];
}
async function upsertFirestoreDoc(env, firestoreToken, docId, data) {
  const projectId = firestoreProjectId(env);
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/schedules/${docId}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: 'Bearer ' + firestoreToken,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ fields: toFirestoreFields(data) })
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error('Firestore 쓰기 실패 (' + docId + '): ' + t);
  }
}

function ymd(dateObj) {
  return dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
}
function hm(dateObj) {
  return String(dateObj.getHours()).padStart(2, '0') + ':' + String(dateObj.getMinutes()).padStart(2, '0');
}

// ---- 메인 동기화 로직 (① 구글 -> Firestore, 기존 그대로) ----
async function runSync(env, { pastDays = 7, futureDays = 180 } = {}) {
  const userToken = await getUserAccessToken(env);
  const firestoreToken = await getFirestoreAccessToken(env);

  const now = new Date();
  const timeMin = new Date(now.getTime() - pastDays * 86400000).toISOString();
  const timeMax = new Date(now.getTime() + futureDays * 86400000).toISOString();

  const events = await fetchCalendarEvents(userToken, timeMin, timeMax);
  let count = 0;
  for (const ev of events) {
    if (ev.status === 'cancelled') continue;
    const startRaw = ev.start && (ev.start.dateTime || ev.start.date);
    if (!startRaw) continue;
    const isAllDay = !!(ev.start && ev.start.date && !ev.start.dateTime);
    const startDt = new Date(startRaw);
    const endDt = ev.end && (ev.end.dateTime || ev.end.date) ? new Date(ev.end.dateTime || ev.end.date) : null;
    await upsertFirestoreDoc(env, firestoreToken, 'gcal_' + ev.id, {
      date: ymd(startDt),
      time_s: isAllDay ? '' : hm(startDt),
      time_e: (!isAllDay && endDt) ? hm(endDt) : '',
      title: ev.summary || '(제목 없음)',
      type: 'google',
      memo: [ev.location ? '📍 ' + ev.location : '', ev.description || ''].filter(Boolean).join('\n'),
      source: 'google_calendar'
    });
    count++;
  }

  const tasks = await fetchAllTasks(userToken);
  for (const t of tasks) {
    if (!t.due) continue; // 날짜 없는 태스크는 캘린더에 표시할 수 없으므로 skip
    const dueDt = new Date(t.due);
    await upsertFirestoreDoc(env, firestoreToken, 'gtask_' + t.id, {
      date: ymd(dueDt),
      time_s: '',
      time_e: '',
      title: (t.completed ? '✅ ' : '') + (t.title || '(제목 없음)'),
      type: 'google',
      memo: t.notes || '',
      source: 'google_tasks'
    });
    count++;
  }

  return { events: events.length, tasks: tasks.length, written: count };
}

// ============================================================
// ② [추가] Firestore 예약 -> 구글 캘린더 「HHC 예약」
//    보내는 일정 = 일정 화면(schedule.html)과 같은 규칙
//      · 확정 예약 bookings (status = confirmed)            -> 「예약」
//      · 직접 만든 일정 schedules (예약 미러 booking_id 제외,
//        휴일 holiday · 구글에서 가져온 google 제외)          -> type reserve 「예약」 / repair 「수리」 / 그 밖 「내부」
//    고객 전화번호와 금액은 캘린더에 넣지 않음
// ============================================================

// Firestore 값 -> 일반 JS 값
function fromFirestoreValue(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFirestoreValue);
  if ('mapValue' in v) {
    const o = {};
    Object.entries(v.mapValue.fields || {}).forEach(([k, x]) => { o[k] = fromFirestoreValue(x); });
    return o;
  }
  return null;
}

// 한 컬렉션에서 날짜 필드가 범위 안인 문서 읽기 (날짜는 'YYYY-MM-DD' 글자)
async function fetchRange(env, firestoreToken, collectionId, field, fromYmd, toYmd) {
  const projectId = firestoreProjectId(env);
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`;
  const body = {
    structuredQuery: {
      from: [{ collectionId }],
      where: {
        compositeFilter: {
          op: 'AND',
          filters: [
            { fieldFilter: { field: { fieldPath: field }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: fromYmd } } },
            { fieldFilter: { field: { fieldPath: field }, op: 'LESS_THAN_OR_EQUAL', value: { stringValue: toYmd + '' } } }
          ]
        }
      },
      limit: 1000
    }
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + firestoreToken, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error('Firestore 읽기 실패(' + collectionId + '): ' + await res.text());
  const rows = await res.json();
  const docs = [];
  for (const r of rows) {
    if (!r.document) continue;
    const id = r.document.name.split('/').pop();
    const f = {};
    Object.entries(r.document.fields || {}).forEach(([k, v]) => { f[k] = fromFirestoreValue(v); });
    docs.push({ id, f });
  }
  return docs;
}

// 예약 시간 "14:00 전후|Around 14:00" -> "14:00" (functions/api/work.js bkTime 과 같음)
function bkTime(v) {
  let t = String(v || '').trim(); if (!t) return '';
  if (t.indexOf('|') >= 0) { const a = t.split('|'); t = String(a[1] || a[0] || '').trim(); }
  const m = /(\d{1,2}):(\d{2})/.exec(t);
  return m ? String(m[1]).padStart(2, '0') + ':' + m[2] : '';
}
function hhmm(v) {
  const m = /(\d{1,2}):(\d{2})/.exec(String(v || ''));
  return m ? String(m[1]).padStart(2, '0') + ':' + m[2] : '';
}
// 전화번호 · 금액 줄은 캘린더에 넣지 않음 (functions/api/work.js 와 같은 규칙)
const PHONE_RE = /(\+?6?0\s?1\d[\d\s-]{6,})/;
const PRICE_RE = /(RM\s?\d|\d+\s?링깃|ringgit)/i;
function safeLines(text) {
  return String(text || '').split('\n').map(s => s.trim()).filter(Boolean)
    .filter(l => !PHONE_RE.test(l) && !PRICE_RE.test(l));
}

// 예약 · 일정 -> 캘린더에 넣을 한 건 { key, date, time_s, time_e, title, kind, lines }
function itemFromBooking(d) {
  const b = d.f;
  return {
    key: 'bk_' + d.id,
    date: String(b.booking_date || '').slice(0, 10),
    time_s: bkTime(b.booking_time) || hhmm(b.time_s),
    time_e: hhmm(b.time_e),
    title: String(b.customer_name || b.customer_address || '예약').trim(),
    kind: 'bk',
    lines: safeLines([
      b.booking_items ? '🔧 ' + b.booking_items : '',
      b.booking_memo ? '📝 ' + b.booking_memo : '',
      b.customer_address ? '📍 ' + b.customer_address : ''
    ].filter(Boolean).join('\n'))
  };
}
function itemFromSchedule(d) {
  const s = d.f;
  return {
    key: 'sc_' + d.id,
    date: String(s.date || '').slice(0, 10),
    time_s: hhmm(s.time_s),
    time_e: hhmm(s.time_e),
    title: String(s.title || s.customer_name || '(제목 없음)').trim(),
    kind: s.type === 'reserve' ? 'bk' : s.type === 'repair' ? 'rp' : 'in',
    lines: safeLines(s.memo)
  };
}

// 구글 이벤트 id 는 a-v, 0-9 만 허용 -> 키를 16진수로 바꿔서 사용 (항상 같은 id = 중복 없음)
function eventIdFor(key) {
  const bytes = new TextEncoder().encode(key);
  let hex = '';
  for (const b of bytes) hex += b.toString(16).padStart(2, '0');
  return 'hhc' + hex;
}

function addMinutes(dateStr, timeStr, minutes) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, mi] = timeStr.split(':').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, h, mi) + minutes * 60000).toISOString();
  return t.slice(0, 10) + 'T' + t.slice(11, 16) + ':00';
}
function nextDay(dateStr) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, d + 1)).toISOString().slice(0, 10);
}

// 종류 -> 구글 캘린더 색 (예약 = 청록 · 수리 = 주황 · 내부 = 보라)
const KIND_COLOR = { bk: '7', rp: '6', in: '3' };
const KIND_LABEL = { bk: '예약', rp: '수리', in: '내부' };

// 한 건 -> 구글 이벤트 본문
function eventBodyFor(it) {
  const body = {
    id: eventIdFor(it.key),
    summary: it.title,
    description: ['종류: ' + KIND_LABEL[it.kind]].concat(it.lines).join('\n'),
    colorId: KIND_COLOR[it.kind],
    status: 'confirmed',
    extendedProperties: { private: { hhc: '1', hhcKey: it.key, hhcKind: it.kind } }
  };
  if (it.time_s) {
    body.start = { dateTime: it.date + 'T' + it.time_s + ':00', timeZone: PUSH_TZ };
    body.end = { dateTime: it.time_e && it.time_e > it.time_s ? it.date + 'T' + it.time_e + ':00' : addMinutes(it.date, it.time_s, PUSH_DEFAULT_MIN), timeZone: PUSH_TZ };
  } else {
    body.start = { date: it.date };
    body.end = { date: nextDay(it.date) };
  }
  return body;
}

// 「HHC 예약」 캘린더 id (없으면 만들고 KV 에 저장)
async function getPushCalendarId(env, userToken) {
  const id = await env.HHC_KV.get('push_calendar_id');
  if (id) {
    const chk = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(id)}`, { headers: { Authorization: 'Bearer ' + userToken } });
    if (chk.ok) return id;
  }
  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + userToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ summary: PUSH_CAL_NAME, timeZone: PUSH_TZ, description: '해피홈케어 예약 일정 (자동 동기화 — 여기서 고치지 말고 일정 화면에서 고치세요)' })
  });
  const data = await res.json();
  if (!data.id) throw new Error('「HHC 예약」 캘린더 만들기 실패: ' + JSON.stringify(data));
  await env.HHC_KV.put('push_calendar_id', data.id);
  return data.id;
}

// 전용 캘린더에 이미 있는 이벤트 (이 Worker 가 넣은 것만)
async function listPushedEvents(userToken, calId, timeMin, timeMax) {
  let out = [];
  let pageToken = '';
  do {
    const url = new URL(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events`);
    url.searchParams.set('timeMin', timeMin);
    url.searchParams.set('timeMax', timeMax);
    url.searchParams.set('singleEvents', 'true');
    url.searchParams.set('maxResults', '250');
    url.searchParams.set('privateExtendedProperty', 'hhc=1');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + userToken } });
    const data = await res.json();
    if (data.error) throw new Error('HHC 캘린더 읽기 오류: ' + JSON.stringify(data.error));
    out = out.concat(data.items || []);
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return out;
}

// 바뀐 내용이 있을 때만 다시 쓰기 (구글 API 호출 줄이기)
function normalizeDt(x) { return x ? String(x).slice(0, 16) : ''; }
function sameEvent(have, want) {
  return (have.summary || '') === want.summary &&
    (have.description || '') === want.description &&
    (have.colorId || '') === want.colorId &&
    normalizeDt(have.start && (have.start.dateTime || have.start.date)) === normalizeDt(want.start.dateTime || want.start.date) &&
    normalizeDt(have.end && (have.end.dateTime || have.end.date)) === normalizeDt(want.end.dateTime || want.end.date);
}

function ymdMY(ms) {   // 말레이시아 날짜
  return new Date(ms + 8 * 3600000).toISOString().slice(0, 10);
}

async function pushBookings(env) {
  const userToken = await getUserAccessToken(env);
  const firestoreToken = await getFirestoreAccessToken(env);
  const calId = await getPushCalendarId(env, userToken);

  const now = Date.now();
  const fromYmd = ymdMY(now - PUSH_PAST_DAYS * 86400000);
  const toYmd = ymdMY(now + PUSH_FUTURE_DAYS * 86400000);

  const [bks, schs] = await Promise.all([
    fetchRange(env, firestoreToken, 'bookings', 'booking_date', fromYmd, toYmd),
    fetchRange(env, firestoreToken, 'schedules', 'date', fromYmd, toYmd)
  ]);
  const items = [];
  for (const d of bks) {
    if (d.f.status !== 'confirmed') continue;
    items.push(itemFromBooking(d));
  }
  for (const d of schs) {
    const s = d.f;
    if (s.booking_id) continue;                                   // 예약 미러 -> 예약 쪽으로 이미 들어감
    if (s.type === 'holiday' || s.type === 'google') continue;    // 휴일 표시 · 구글에서 가져온 일정 제외
    if (String(s.source || '').startsWith('google_') || /^g(cal|task)_/.test(d.id)) continue;
    items.push(itemFromSchedule(d));
  }
  const valid = items.filter(it => /^\d{4}-\d{2}-\d{2}$/.test(it.date) && it.date >= fromYmd && it.date <= toYmd);

  const have = await listPushedEvents(userToken, calId,
    new Date(Date.parse(fromYmd + 'T00:00:00+08:00') - 86400000).toISOString(),
    new Date(Date.parse(toYmd + 'T00:00:00+08:00') + 2 * 86400000).toISOString());
  const haveById = new Map(have.map(e => [e.id, e]));
  const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events`;
  const auth = { Authorization: 'Bearer ' + userToken, 'Content-Type': 'application/json' };

  let added = 0, updated = 0, removed = 0, kept = 0, failed = 0;
  const wanted = new Set();
  for (const it of valid) {
    const body = eventBodyFor(it);
    wanted.add(body.id);
    const cur = haveById.get(body.id);
    if (cur && sameEvent(cur, body)) { kept++; continue; }
    // 있으면 고치고, 없으면 새로 넣기 (예전에 지운 같은 id 는 PUT 으로 되살아남)
    let res = await fetch(base + '/' + body.id, { method: 'PUT', headers: auth, body: JSON.stringify(body) });
    if (res.status === 404) {
      res = await fetch(base, { method: 'POST', headers: auth, body: JSON.stringify(body) });
      if (res.ok) added++;
    } else if (res.ok) {
      if (cur) updated++; else added++;
    }
    if (!res.ok) { failed++; console.log('HHC 캘린더 쓰기 실패 ' + it.key + ': ' + res.status + ' ' + await res.text()); }
  }
  // 취소·삭제된 예약 -> 캘린더에서도 지움
  for (const e of have) {
    if (wanted.has(e.id)) continue;
    const res = await fetch(base + '/' + e.id, { method: 'DELETE', headers: auth });
    if (res.ok || res.status === 410) removed++;
  }
  await env.HHC_KV.put('push_last_done', String(Date.now()));
  return { range: fromYmd + '~' + toYmd, items: valid.length, added, updated, removed, kept, failed };
}

// [추가] 저장 즉시 알림(/push-now) — 우리 사이트에서 온 요청만 · 몰려와도 10초에 한 번만 실제로 돌림
const PUSH_ORIGINS = ['https://happyhomecare.com.my', 'https://www.happyhomecare.com.my', 'https://hhc-3p8.pages.dev'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function pushSoon(env) {
  const stamp = String(Date.now());
  await env.HHC_KV.put('push_req', stamp);
  const last = Number(await env.HHC_KV.get('push_last_run') || 0);
  const wait = Math.max(0, last + 10000 - Date.now());
  if (wait) await sleep(wait);
  // 기다리는 동안 더 늦은 요청이 왔으면 그쪽이 돌리게 양보
  if ((await env.HHC_KV.get('push_req')) !== stamp) return { skipped: true };
  await env.HHC_KV.put('push_last_run', String(Date.now()));
  return pushBookings(env);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/auth') {
      const redirectUri = url.origin + '/oauth-callback';
      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', SCOPES);
      authUrl.searchParams.set('access_type', 'offline');
      authUrl.searchParams.set('prompt', 'consent');
      return Response.redirect(authUrl.toString(), 302);
    }

    if (url.pathname === '/oauth-callback') {
      const code = url.searchParams.get('code');
      if (!code) return new Response('인증 코드가 없습니다.', { status: 400 });
      const redirectUri = url.origin + '/oauth-callback';
      const tokenRes = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        })
      });
      const tokenData = await tokenRes.json();
      if (!tokenData.refresh_token) {
        return new Response(
          '로그인은 됐지만 refresh_token을 못 받았습니다. 이미 한 번 인증한 적이 있다면, ' +
          'Google 계정 설정 > 보안 > 타사 액세스 권한에서 이 앱 연결을 해제한 뒤 /auth 를 다시 시도해주세요.\n\n' +
          JSON.stringify(tokenData), { status: 400 }
        );
      }
      await env.HHC_KV.put('google_refresh_token', tokenData.refresh_token);

      let result, pushed;
      try {
        result = await runSync(env, { pastDays: 730, futureDays: 365 }); // 최초 1회: 과거 2년 ~ 미래 1년 백필
      } catch (e) {
        return new Response('로그인은 완료됐지만 최초 동기화 중 오류: ' + e.message, { status: 500 });
      }
      try { pushed = await pushBookings(env); } catch (e) { pushed = { error: e.message }; }
      return new Response(
        `구글 캘린더 연동 완료!\n\n가져온 일정: ${result.events}개\n가져온 Tasks: ${result.tasks}개\nFirestore에 저장됨: ${result.written}개\n\n「HHC 예약」 캘린더로 내보내기: ${JSON.stringify(pushed)}\n\n이 창은 닫으셔도 됩니다.`,
        { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
      );
    }

    if (url.pathname === '/backfill') {
      try {
        const result = await runSync(env, { pastDays: 1095, futureDays: 365 });
        return new Response('백필 완료: ' + JSON.stringify(result), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      } catch (e) {
        return new Response('백필 오류: ' + e.message, { status: 500 });
      }
    }

    if (url.pathname === '/sync-now') {
      try {
        const result = await runSync(env, { pastDays: 7, futureDays: 180 });
        let pushed;
        try { pushed = await pushBookings(env); } catch (e) { pushed = { error: e.message }; }
        return new Response('동기화 완료: ' + JSON.stringify(result) + '\n「HHC 예약」 내보내기: ' + JSON.stringify(pushed), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      } catch (e) {
        return new Response('동기화 오류: ' + e.message, { status: 500 });
      }
    }

    // [추가] 예약 -> 「HHC 예약」 캘린더만 바로 내보내기
    //   POST = 일정·예약 화면이 저장할 때 자동으로 보냄(hhc-calpush.js) — 우리 사이트 출처만, 응답은 바로 하고 뒤에서 처리
    //   GET  = 주소창에서 직접 열어 결과 확인
    if (url.pathname === '/push-now') {
      if (request.method === 'POST') {
        const origin = request.headers.get('Origin') || '';
        if (!PUSH_ORIGINS.includes(origin)) return new Response('forbidden', { status: 403 });
        ctx.waitUntil(pushSoon(env).then(r => console.log('즉시 내보내기: ' + JSON.stringify(r))).catch(e => console.log('즉시 내보내기 오류: ' + e.message)));
        return new Response('ok', { status: 202, headers: { 'Access-Control-Allow-Origin': origin } });
      }
      try {
        const pushed = await pushSoon(env);
        return new Response('「HHC 예약」 내보내기 완료: ' + JSON.stringify(pushed), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      } catch (e) {
        return new Response('「HHC 예약」 내보내기 오류: ' + e.message, { status: 500 });
      }
    }

    return new Response('HHC Calendar Sync Worker\n\n/auth 로 구글 로그인\n/sync-now 로 수동 동기화\n/push-now 로 예약 -> 「HHC 예약」 캘린더 내보내기\n/backfill 로 과거 기록 재수집', { status: 200 });
  },

  async scheduled(event, env, ctx) {
    // 🔔 방문 안내 (2026-11-25) — 오전 8시: 내일 · 오늘 / 오후 5시: 7일 전 · 4일 전
    //   ① 고객 자동 앱 알림(/api/cpush op:auto slot) ② 관리자 「보낼 차례」 알림(/api/notify type:visit)
    //   (예전 밤 11시 「내일 일정 단체방」 알림은 2026-11-25 대표님 요청으로 없앰)
    if (event.cron === AM8_CRON || event.cron === PM5_CRON) {
      const am = event.cron === AM8_CRON;
      ctx.waitUntil((async () => {
        try { await runSync(env, { pastDays: 1, futureDays: 8 }); } catch (e) { console.log('pre-sync 오류: ' + e.message); }
        try { console.log('「HHC 예약」 내보내기: ' + JSON.stringify(await pushBookings(env))); } catch (e) { console.log('push 오류: ' + e.message); }
        const post = (path, body) => fetch(SITE + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Origin': SITE }, body: JSON.stringify(body) })
          .then(async r => r.status + ' ' + (await r.text())).catch(e => 'ERR ' + e.message);
        console.log('고객 자동 알림(' + (am ? 'am8' : 'pm5') + '): ' + await post('/api/cpush', { op: 'auto', slot: am ? 'am8' : 'pm5' }));
        console.log('방문 안내 관리자 알림: ' + await post('/api/notify', { type: 'visit', slot: am ? 'am' : 'pm' }));
      })());
      return;
    }
    // 매일 오전 9시(말레이시아) = UTC 01:00 → 알림을 켠 고객에게 자동 앱 알림 (2026-11-16)
    //   방문 전날(확정 예약) · 결제 기한 하루 전 · 기한 지남 — 대상 고르기·발송·중복 방지는 홈페이지 서버(/api/cpush, op:auto)가 한다.
    if (event.cron === CUST_CRON) {
      ctx.waitUntil((async () => {
        const r = await fetch(SITE + '/api/cpush', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Origin': SITE },
          body: JSON.stringify({ op: 'auto', slot: 'am9' })   // 오전 9시 = 결제 기한 알림 (방문 알림은 오전 8시로 옮김)
        });
        console.log('고객 자동 알림: ' + r.status + ' ' + (await r.text()));
      })());
      return;
    }
    // [변경] 평소 주기 동기화: ① 구글 -> Firestore 다음에 ② 예약 -> 「HHC 예약」
    ctx.waitUntil((async () => {
      try { await runSync(env, { pastDays: 7, futureDays: 180 }); } catch (e) { console.log('sync 오류: ' + e.message); }
      try { console.log('「HHC 예약」 내보내기: ' + JSON.stringify(await pushBookings(env))); } catch (e) { console.log('push 오류: ' + e.message); }
    })());
  }
};
