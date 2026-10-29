import { secrets } from 'base44:runtime';
import { CALLER_ID, JERUSALEM_TZ } from './tzintuk.ts';

// ===== מודול תזמון משימות בימות המשיח =====
// תיעוד רשמי: https://f2.freeivr.co.il/topic/55 (מערכת תזמון משימות)
// GetTasks | GetTasksData | GetTasksLogs | CreateTask | UpdateTask | DeleteTask
// אין תקרה קשיחה של משימות פעילות: בבדיקה ישירה מול הספק אושרו 11 משימות מתוזמנות במקביל.
// אם הספק דוחה תזמון (מכסה/מגבלה) — מוצגת הודעה מפורשת והתזכורת נשארת חסומה, בלי מעבר אוטומטי למסלול שעלול לשלוח כפול.
// כל פעולה מוחזרת בתוצאה מובנית: { ok, inconclusive, error, data }.
// inconclusive=true ⇒ timeout/רשת — לא ידוע אם הפעולה בוצעה בספק; אסור ליצור שוב משימה עיוור אחרי timeout.

export const YEMOT_API_BASE = 'https://www.call2all.co.il/ym/api';
export const TASK_DESCRIPTION_PREFIX = 'Tzrem:';

// פנייה כללית ל-API ימות — טוקן מועבר בכותרת בלבד, לעולם לא בלוגים או בתשובה
export async function yemotApiCall(cmd, params, timeoutMs = 15000) {
  const apiKey = secrets.get('YEMOT_API_KEY');
  if (!apiKey) return { ok: false, inconclusive: false, error: 'YEMOT_API_KEY חסר', data: null };
  try {
    const res = await fetch(`${YEMOT_API_BASE}/${cmd}`, {
      method: 'POST',
      headers: { Authorization: apiKey, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params).toString(),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status >= 500) return { ok: false, inconclusive: true, error: `HTTP ${res.status}`, data: null };
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch { data = { raw: String(text).slice(0, 200) }; }
    const ok = String(data.responseStatus) === 'OK';
    return {
      ok,
      inconclusive: false,
      error: ok ? null : String(data.message || data.responseStatus || 'unknown').slice(0, 300),
      data,
    };
  } catch (e) {
    return { ok: false, inconclusive: true, error: e.message, data: null };
  }
}

// חלקי זמן לפי Asia/Jerusalem — שעון קיץ מטופל דרך אזור הזמן ולא בהיסט קבוע
export function jerusalemParts(iso) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: JERUSALEM_TZ, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(iso));
  const get = (t) => (parts.find((p) => p.type === t) || {}).value;
  return {
    year: Number(get('year')), month: Number(get('month')), day: Number(get('day')),
    hour: Number(get('hour')), minute: Number(get('minute')),
  };
}

export function taskTimeParams(iso) {
  const p = jerusalemParts(iso);
  return { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute };
}

export function timeMatches(taskData, sendAtISO) {
  const p = jerusalemParts(sendAtISO);
  return Number(taskData.year) === p.year && Number(taskData.month) === p.month &&
    Number(taskData.day) === p.day && Number(taskData.hour) === p.hour &&
    Number(taskData.minute) === p.minute;
}

// נתוני משימה מפורטים (השדות מגיעים ברמת השורש של התשובה)
export async function getTaskData(taskId) {
  const res = await yemotApiCall('GetTasksData', { TaskId: String(taskId) });
  if (res.ok && res.data && res.data.id !== undefined) {
    return { ok: true, data: res.data, inconclusive: false, error: null };
  }
  if (res.ok) return { ok: false, data: null, inconclusive: false, error: 'תשובת GetTasksData לא כוללת משימה' };
  return { ok: false, data: null, notFound: !res.inconclusive && /task not found/i.test(String(res.error || '')), inconclusive: res.inconclusive, error: res.error };
}

// יומן ההפעלות של המשימה — ההוכחה היחידה לכך שהספק הריץ אותה בפועל.
// resolved=true פירושו שהקריאה הצליחה; מערך ריק פירושו שהמשימה לא רצה.
export async function getTaskLogs(taskId) {
  const res = await yemotApiCall('GetTasksLogs', { TaskId: String(taskId) });
  if (res.ok) return { resolved: true, logs: res.data?.logs || [], inconclusive: false, error: null };
  return { resolved: false, logs: [], inconclusive: res.inconclusive, error: res.error };
}

// חיפוש משימה לפי התיאור הייחודי.
// resolved=true פירושו שרשימת המשימות נקראה בפועל, ולכן היעדר משימה הוא הוכחה ולא השערה.
// resolved=false (timeout/שגיאה) אסור להסיק ממנו שאין משימה.
export async function findTaskByDescription(description) {
  const res = await yemotApiCall('GetTasks', { limit: '1000' });
  if (!res.ok) return { ok: false, taskId: null, resolved: false };
  const tasks = res.data?.tasks || [];
  const hit = tasks.find((t) => String(t.description) === description && Number(t.active) === 1);
  return { ok: !!hit, taskId: hit ? Number(hit.id) : null, resolved: !!hit || tasks.length < 100 };
}

// יצירת משימת RunTzintuk חד-פעמית לרשימת tzl חינמית:
// שנה, חודש, יום, שעה ודקה מצוינים — פרמטרים שלא נשלחים נחשבים null, כלומר ללא חזרה.
// checkIsKodesh=1 — ימות מונעת ריצה בשבתות ובחגים בזמן אמת.
export async function createRunTzintukTask({ description, sendAtISO, list }) {
  const res = await yemotApiCall('CreateTask', {
    description,
    ...taskTimeParams(sendAtISO),
    active: '1', ifAnyDay:'1', taskType: 'RunTzintuk',
    callerId: CALLER_ID, toList: String(list), typeList: 'tzl',
    checkIsKodesh: '1', mailInEnd: '0', mailInError: '0',
  });
  if (res.ok) {
    const taskId = Number(res.data?.jobId ?? res.data?.id);
    if (isFinite(taskId) && taskId > 0) return { ok: true, taskId, inconclusive: false, error: null };
    // תשובה תקינה בלי מזהה — אימות מול GetTasks לפי תיאור ייחודי
    const found = await findTaskByDescription(description);
    if (found.ok) return { ok: true, taskId: found.taskId, inconclusive: false, error: null };
    return { ok: false, taskId: null, inconclusive: true, error: 'CreateTask אושר אך לא אומת ב-GetTasks' };
  }
  if (res.inconclusive) {
    // timeout — לפני ניסיון חוזר: בדיקה אם המשימה נוצרה (מניעת כפילות)
    const found = await findTaskByDescription(description);
    if (found.ok) return { ok: true, taskId: found.taskId, inconclusive: false, error: null };
    return { ok: false, taskId: null, inconclusive: true, error: `timeout: ${res.error}` };
  }
  return { ok: false, taskId: null, inconclusive: false, error: res.error };
}

// עדכון זמן ריצה של משימה קיימת (לא ניתן לשנות סוג או יעד של משימה)
export async function updateRunTzintukTaskTime(taskId, sendAtISO) {
  const res = await yemotApiCall('UpdateTask', { TaskId: String(taskId), ...taskTimeParams(sendAtISO),active:'1',ifAnyDay:'1' });
  if (res.ok) {
    const check = await getTaskData(taskId);
    if (check.ok && timeMatches(check.data, sendAtISO)) return { ok: true, inconclusive: false, error: null };
    if (check.inconclusive) return { ok: false, inconclusive: true, error: `עודכן אך לא אומת: ${check.error}` };
    return { ok: false, inconclusive: false, error: `עדכון לא אומת: ${check.error || 'פער בזמן שהוגדר'}` };
  }
  return { ok: false, inconclusive: res.inconclusive, error: res.error };
}

// השבתת משימה: UpdateTask עם פרטי התזמון המקוריים + active=0, ואימות ב-GetTasksData.
// בבדיקה מול הספק, UpdateTask עם TaskId ו-active=0 בלבד נדחה —
// העברת פרטי התזמון המקוריים יחד עם active=0 היא שמאשרת את ההשבתה.
export async function disableRunTzintukTask(taskId) {
  const cur = await getTaskData(taskId);
  if (cur.inconclusive) return { ok: false, inconclusive: true, error: cur.error };
  if (cur.notFound) return { ok: true, inconclusive: false, error: null };
  if (!cur.ok) return {ok:false,inconclusive:cur.inconclusive,error:cur.error}; // המשימה אינה קיימת — אין מה להשבית
  if (Number(cur.data.active) === 0) return { ok: true, inconclusive: false, error: null };
  const original = {};
  ['year', 'month', 'day', 'hour', 'minute', 'ifAnyDay', 'days', 'description'].forEach((k) => {
    if (cur.data[k] !== undefined && cur.data[k] !== null) original[k] = typeof cur.data[k] === 'object' ? JSON.stringify(cur.data[k]) : cur.data[k];
  });
  const res = await yemotApiCall('UpdateTask', { TaskId: String(taskId), ...original, active: '0' });
  if (!res.ok) return { ok: false, inconclusive: res.inconclusive, error: res.error };
  const check = await getTaskData(taskId);
  if (check.inconclusive) return { ok: false, inconclusive: true, error: check.error };
  if (check.notFound) return { ok: true, inconclusive: false, error: null };
  if (!check.ok) return {ok:false,inconclusive:check.inconclusive,error:check.error}; // נמחקה במקביל
  if (Number(check.data.active) === 0) return { ok: true, inconclusive: false, error: null };
  return { ok: false, inconclusive: false, error: 'השבתה לא אומתה' };
}

// מחיקת משימה + אימות שאינה קיימת עוד
export async function deleteRunTzintukTask(taskId) {
  const res = await yemotApiCall('DeleteTask', { TaskId: String(taskId) });
  if (res.ok) {
    const check = await getTaskData(taskId);
    if (check.inconclusive) return { ok: false, inconclusive: true, error: check.error };
    if (check.notFound) return { ok: true, inconclusive: false, error: null };
  if (!check.ok) return {ok:false,inconclusive:check.inconclusive,error:check.error};
    return { ok: false, inconclusive: false, error: 'המשימה קיימת גם אחרי מחיקה' };
  }
  return { ok: false, inconclusive: res.inconclusive, error: res.error };
}

// הסרת משימה מוחלטת: מחיקה, ואם לא הוכרע — השבתה. משימה שכבר אינה קיימת נחשבת מוסרת.
export async function removeYemotTask(taskId) {
  const del = await deleteRunTzintukTask(taskId);
  if (del.ok) return { ok: true, error: null };
  const off = await disableRunTzintukTask(taskId);
  if (off.ok) return { ok: true, error: null };
  const exists = await getTaskData(taskId);
  if (exists.notFound) return { ok: true, error: null }; // הוכח שאין משימה
  return { ok: false, error: off.error || del.error };
}

// השבתת כל המשימות שכבר נמסרו לימות — למשתמש אחד או לכל המערכת
// (כיבוי שירות / שינוי טלפון או רשימה / מתג עצירה גלובלי: שינוי מקומי לבדו אינו עוצר משימות בספק)
export async function disablePendingYemotTasks(service, userId = null) {
  const rem = await service.entities.TzintukReminder.filter(
    { ...(userId ? { user_id: userId } : {}), status: 'pending', yemot_task_id: { $exists: true, $ne: null } },
    { limit: 500 }
  );
  const results = [];
  for (const r of rem.items || []) {
    const d = await disableRunTzintukTask(r.yemot_task_id);
    if (d.ok) {
      await service.entities.TzintukReminder.update(r.id, { yemot_sync_status: 'disabled', yemot_sync_error: null });
    } else {
      await service.entities.TzintukReminder.update(r.id, {
        yemot_sync_status: 'unknown', yemot_sync_error: `השבתת משימה בימות: ${d.error}`,
      });
    }
    results.push({ reminder_id: r.id, task_id: r.yemot_task_id, disabled: d.ok, error: d.error });
  }
  return results;
}