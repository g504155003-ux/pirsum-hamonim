import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { secrets } from 'base44:runtime';
import {
  CALLER_ID, SETTING_KEYS, DISPATCH_BATCH, DAILY_TZINTUK_CAP,
  isInQuietHours, isWithinWindow, TEST_PHONES, WINDOWS_MAX_AGE_MS, normalizePhoneIL,
} from '../../shared/tzintuk.ts';

async function getSetting(service, key) {
  const res = await service.entities.SystemSetting.filter({ key }, { limit: 1 });
  return (res.items || [])[0] || null;
}

async function setSettingEnabled(service, key, value) {
  const existing = await getSetting(service, key);
  if (existing) return service.entities.SystemSetting.update(existing.id, { is_enabled: value });
  return service.entities.SystemSetting.create({ key, is_enabled: value });
}

// בדיקת תוקף נתוני החסימה (שבת/חג) — נדרשת לשליחת אמת בלבד
async function checkWindowsFreshness(service) {
  const syncAt = await getSetting(service, SETTING_KEYS.WINDOWS_SYNCED_AT);
  if (!syncAt || !syncAt.value) return { ok: false, reason: 'אין סנכרון חלונות שבת/חגים' };
  const t = new Date(syncAt.value).getTime();
  if (!isFinite(t) || Date.now() - t > WINDOWS_MAX_AGE_MS) return { ok: false, reason: 'נתוני חסימת שבת/חגים פגי תוקף' };
  const comp = await getSetting(service, SETTING_KEYS.WINDOWS_COMPLETE);
  if (!comp || comp.is_enabled !== true) return { ok: false, reason: 'סנכרון חסימת שבת/חגים חלקי — אין להחליף נתונים תקפים בחלקיים' };
  return { ok: true, reason: null };
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const service = base44.asServiceRole;
    const now = new Date();
    const nowISO = now.toISOString();

    // מתגי עצירה כלליים למנהל
    const stopSetting = await getSetting(service, SETTING_KEYS.GLOBAL_STOP);
    if (stopSetting && stopSetting.is_enabled) return Response.json({ ok: true, skipped: 'global_stop', processed: 0 });
    const billingStop = await getSetting(service, SETTING_KEYS.BILLING_STOP);
    if (billingStop && billingStop.is_enabled) return Response.json({ ok: true, skipped: 'billing_stop', processed: 0 });

    // תזכורות במסלול ימות המשיח אינן נשלחות מכאן — המשימה מתוזמנת אצל הספק עצמו.
    // גם תזמון ש"לא הוכרע" מול הספק (yemot_sync_status=unknown) חסום כאן: ייתכן שקיימת משימה
    // פעילה בימות, ושליחה מהמערכת בנוסף אליה היא צינתוק כפול.
    const due = await service.entities.TzintukReminder.filter(
      {
        owner_selected:{$ne:false}, status: 'pending', send_at: { $lte: nowISO }, recipient_phone:{$in:[null,'']},
        scheduling_path: { $ne: 'yemot' }, yemot_sync_status: { $ne: 'unknown' },
      },
      { limit: DISPATCH_BATCH, sort: 'send_at' }
    );
    const reminders = due.items || [];
    if (!reminders.length) return Response.json({ ok: true, processed: 0 });

    // ברירת מחדל בפיילוט: הדמיה בלבד (ללא קריאה ל-RunTzintuk)
    const simSetting = await getSetting(service, SETTING_KEYS.SIMULATION);
    const simulation = !simSetting || simSetting.is_enabled !== false;

    // חלונות חסומים (שבת/חגים/ידני) לשבוע הקרוב
    const horizonISO = new Date(now.getTime() + 8 * 86400000).toISOString();
    const winRes = await service.entities.TzintukBlockedWindow.filter({ starts_at: { $lte: horizonISO } }, { limit: 100 });
    const windows = winRes.items || [];
    const isBlockedNow = (iso) => windows.some((w) => isWithinWindow(iso, w.starts_at, w.ends_at));

    // תוקף חלונות נדרש לשליחת אמת בלבד
    const windowsState = simulation ? { ok: true, reason: null } : await checkWindowsFreshness(service);
    let windowsAlerted = false;

    const dayStartISO = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
    const summary = [];

    for (const r of reminders) {
      // בדיקת מתגי עצירה בכל איטרציה — חיוב שאינו אפס עוצר מיד גם את יתר התזורות בהרצה
      const gStop = await getSetting(service, SETTING_KEYS.GLOBAL_STOP);
      if (gStop && gStop.is_enabled) break;
      const bStop = await getSetting(service, SETTING_KEYS.BILLING_STOP);
      if (bStop && bStop.is_enabled) break;

      // דרישה אטומית: טוקן ריצה ייחודי נשמר בעדכון מותנה מ-pending ל-claimed.
      // רק הריצה שהטוקן שלה שמור ברשומה רשאית להמשיך — לא מספיקים status=claimed או חותמת זמן בלבד.
      const claimToken = crypto.randomUUID();
      await service.entities.TzintukReminder.updateMany(
        { id: r.id, status: 'pending' },
        { $set: { status: 'claimed', claim_token: claimToken, claimed_at: nowISO } }
      );
      const cur = await service.entities.TzintukReminder.get(r.id);
      if (!cur || cur.status !== 'claimed' || cur.claim_token !== claimToken) {
        summary.push({ id: r.id, outcome: 'claim_lost' });
        continue;
      }

      const finish = async (status, outcome, extra, logExtra) => {
        await service.entities.TzintukReminder.update(r.id, { status, ...(extra || {}) });
        await service.entities.TzintukLog.create({
          reminder_id: r.id, user_id: r.user_id, attempt_at: nowISO, outcome,
          simulated: !!(logExtra && logExtra.simulated),
          // במצב הדמיה כל יומן הרצה הוא נתוני בדיקה — אינו נספר בסטטיסטיקה
          is_test_data: simulation,
          calls_count: (logExtra && logExtra.calls_count) ?? null,
          billing: (logExtra && logExtra.billing) ?? null,
          error_message: (logExtra && logExtra.error_message) ?? null,
        });
      };

      // חסימה כפולה (גם אם השאילתה שונתה): מצב לא מוכרע מול ימות עלול לרוץ אצל הספק
      if (cur.yemot_sync_status === 'unknown' || cur.scheduling_path === 'yemot') {
        await finish('pending', 'yemot_unresolved', {}, { simulated: true, error_message: 'התזמון מול ימות המשיח לא הוכרע — ממתין לבירור אמין' });
        summary.push({ id: r.id, outcome: 'yemot_unresolved' });
        continue;
      }

      // לא לשלוח תזכורת שמועד הפגישה שלה עבר
      if (new Date(cur.event_start).getTime() <= Date.now()) {
        await finish('skipped_past', 'skipped_past', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'skipped_past' });
        continue;
      }

      // שבת/חג/חלון ידני — נבדק גם במועד התזכורת וגם בזמן העיבוד בפועל
      if (isBlockedNow(cur.send_at) || isBlockedNow(nowISO)) {
        await finish('skipped_blocked', 'skipped_blocked', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'skipped_blocked' });
        continue;
      }

      const stRes = await service.entities.TzintukSettings.filter({ user_id: cur.user_id }, { limit: 1 });
      const settings = (stRes.items || [])[0] || null;
      if (!settings || settings.service_enabled === false) {
        await finish('skipped_disabled', 'service_disabled', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'service_disabled' });
        continue;
      }

      // שעות שקט אישיות לפי Asia/Jerusalem
      if (isInQuietHours(cur.send_at, settings.quiet_start, settings.quiet_end)) {
        await finish('skipped_blocked', 'skipped_quiet', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'skipped_quiet' });
        continue;
      }

      const asRes = await service.entities.TzintukListAssignment.filter({ user_id: cur.user_id }, { limit: 1 });
      const assignment = (asRes.items || [])[0] || null;
      if (!assignment || !assignment.yemot_list) {
        await finish('skipped_disabled', 'no_assignment', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'no_assignment' });
        continue;
      }

      // הגבלת כמות: עד 3 צינתוקי אמת למשתמש ביום (UTC) — הדמיות אינן צורכות כמות
      const sentToday = await service.entities.TzintukLog.count({
        user_id: cur.user_id, attempt_at: { $gte: dayStartISO }, outcome: 'sent', is_test_data: { $ne: true },
      });
      if (sentToday >= DAILY_TZINTUK_CAP) {
        await finish('skipped_blocked', 'daily_cap', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'daily_cap' });
        continue;
      }

      if (simulation) {
        await finish('simulated', 'simulated', { sent_at: nowISO }, { simulated: true });
        summary.push({ id: r.id, outcome: 'simulated' });
        continue;
      }

      // ===== שליחת אמת — וידואים מחדש לפני כל פנייה לספק =====

      // תוקף חלונות חסימה
      if (!windowsState.ok) {
        await finish('skipped_blocked', 'windows_stale', {}, { simulated: false, error_message: windowsState.reason });
        if (!windowsAlerted) {
          windowsAlerted = true;
          await service.entities.TzintukLog.create({
            reminder_id: r.id, user_id: cur.user_id, attempt_at: nowISO, outcome: 'windows_alert',
            error_message: `שליחת אמת נחסמה: ${windowsState.reason}`, simulated: false,
          });
        }
        summary.push({ id: r.id, outcome: 'windows_stale' });
        continue;
      }

      // אימות טלפון, אימות רשימה וטלפון בדיקה
      const phone = settings.phone || null;
      if (!phone || settings.phone_verified !== true) {
        await finish('skipped_disabled', 'phone_not_verified', {}, { simulated: false, error_message: 'בעלות על הטלפון לא אומתה על ידי מנהל' });
        summary.push({ id: r.id, outcome: 'phone_not_verified' });
        continue;
      }
      if (TEST_PHONES.includes(normalizePhoneIL(phone))) {
        await finish('skipped_disabled', 'test_phone_blocked', {}, { simulated: false, error_message: 'טלפון בדיקה אינו מיועד לשליחת אמת' });
        summary.push({ id: r.id, outcome: 'test_phone_blocked' });
        continue;
      }
      if (settings.list_membership_verified !== true) {
        await finish('skipped_disabled', 'list_not_verified', {}, { simulated: false, error_message: 'בדיקת הקריאה מול ימות המשיח לרשימה לא אושרה' });
        summary.push({ id: r.id, outcome: 'list_not_verified' });
        continue;
      }

      // ביטול / ריצה אחרת / שינוי גרסה בזמן הריצה
      const fresh = await service.entities.TzintukReminder.get(r.id);
      if (!fresh || fresh.status !== 'claimed' || fresh.claim_token !== claimToken) {
        // הרשומה כבר הוסדרה (בוטלה ע"י משתמש או נתפסה אחרת) — אין לגעת בה ואין פנייה לספק
        await service.entities.TzintukLog.create({
          reminder_id: r.id, user_id: cur.user_id, attempt_at: nowISO, outcome: 'cancelled_during_run',
          simulated: false, error_message: 'מצב התזכורת השתנה במהלך הריצה — נמנעה פנייה לספק',
        });
        summary.push({ id: r.id, outcome: 'cancelled_during_run' });
        continue;
      }
      if (cur.version && fresh.version && fresh.version !== cur.version) {
        // האירוע השתנה ב-Google וטרם נקרא ספק — חוזר לתור לסנכרון מחדש
        await finish('pending', 'version_changed', {}, { simulated: false, error_message: 'גרסת האירוע השתנתה בזמן הריצה — חוזר לסנכרון' });
        summary.push({ id: r.id, outcome: 'version_changed' });
        continue;
      }

      // שיוך מאומת מחדש
      const as2Res = await service.entities.TzintukListAssignment.filter({ user_id: cur.user_id }, { limit: 1 });
      const assignment2 = (as2Res.items || [])[0] || null;
      const st2Res = await service.entities.TzintukSettings.filter({ user_id: cur.user_id }, { limit: 1 });
      const settings2 = (st2Res.items || [])[0] || null;
      if (!assignment2 || assignment2.yemot_list !== assignment.yemot_list ||
          !settings2 || settings2.service_enabled === false ||
          settings2.phone_verified !== true || settings2.list_membership_verified !== true) {
        await finish('skipped_disabled', 'pre_send_check_failed', {}, { simulated: false, error_message: 'בדיקה מחדש לפני הספק כשלה — השיוך או האימות השתנו' });
        summary.push({ id: r.id, outcome: 'pre_send_check_failed' });
        continue;
      }

      const apiKey = secrets.get('YEMOT_API_KEY');
      if (!apiKey) {
        await finish('failed', 'missing_api_key', { provider_error: 'YEMOT_API_KEY חסר' }, { simulated: false, error_message: 'YEMOT_API_KEY חסר' });
        summary.push({ id: r.id, outcome: 'missing_api_key' });
        continue;
      }

      try {
        const form = new URLSearchParams({
          callerId: CALLER_ID,
          phones: `tzl:${assignment2.yemot_list}`,
          TzintukTimeOut: '9',
        });
        const yRes = await fetch('https://www.call2all.co.il/ym/api/RunTzintuk', {
          method: 'POST',
          headers: { Authorization: apiKey, 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString(),
          signal: AbortSignal.timeout(15000),
        });
        if (yRes.status >= 500) {
          // לא ידוע אם הבקשה התקבלה — לא מוכרע, ללא ניסיון חוזר אוטומטי
          await finish('unknown', 'timeout', { provider_error: `HTTP ${yRes.status}` }, { simulated: false, error_message: `תשובה לא מוכרעת: HTTP ${yRes.status}` });
          summary.push({ id: r.id, outcome: 'timeout' });
          continue;
        }
        const data = await yRes.json().catch(() => ({}));
        const callsCount = Number(data.callsCount);
        const billing = Number(data.biling ?? data.billing);
        const hasCalls = isFinite(callsCount);
        const hasBilling = isFinite(billing);
        if (String(data.responseStatus) === 'OK') {
          await finish('sent', 'sent', {
            sent_at: nowISO,
            provider_calls_count: hasCalls ? callsCount : null,
            provider_billing: hasBilling ? billing : null,
          }, { simulated: false, calls_count: hasCalls ? callsCount : null, billing: hasBilling ? billing : null });
          if (hasBilling && billing !== 0) {
            // חיוב שונה מאפס: עצירה מיידית של יתר התזורות בהרצה והתראה ביומן למנהל
            await setSettingEnabled(service, SETTING_KEYS.BILLING_STOP, true);
            await service.entities.TzintukLog.create({
              reminder_id: r.id, user_id: cur.user_id, attempt_at: nowISO, outcome: 'billing_alert',
              billing, error_message: `חיוב שונה מאפס (${billing}) — יתר התזורות בהרצה נעצרו`, simulated: false,
            });
            summary.push({ id: r.id, outcome: 'sent', billing: hasBilling ? billing : null, run_stopped: true });
            break;
          }
          summary.push({ id: r.id, outcome: 'sent', billing: hasBilling ? billing : null });
        } else {
          await finish('failed', 'provider_error', {
            provider_error: String(data.responseStatus || 'unknown'),
            provider_calls_count: hasCalls ? callsCount : null,
            provider_billing: hasBilling ? billing : null,
          }, { simulated: false, error_message: `responseStatus=${data.responseStatus}` });
          summary.push({ id: r.id, outcome: 'provider_error' });
        }
      } catch (e) {
        // timeout/רשת — לא ידוע אם הבקשה התקבלה: סימון לא מוכרע, ללא ניסיון חוזר אוטומטי
        await finish('unknown', 'timeout', { provider_error: e.message }, { simulated: false, error_message: e.message });
        summary.push({ id: r.id, outcome: 'timeout' });
      }
    }

    return Response.json({ ok: true, processed: summary.length, simulation, summary });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}