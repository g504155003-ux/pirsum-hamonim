import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { secrets } from 'base44:runtime';
import {
  CALLER_ID, SETTING_KEYS, DISPATCH_BATCH, DAILY_TZINTUK_CAP,
  isInQuietHours, isWithinWindow,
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

    const due = await service.entities.TzintukReminder.filter(
      { status: 'pending', send_at: { $lte: nowISO } },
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

    const dayStartISO = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
    const summary = [];

    for (const r of reminders) {
      // דרישה אטומית: רק הרצה אחת יכולה להעביר pending → claimed
      await service.entities.TzintukReminder.updateMany(
        { id: r.id, status: 'pending' },
        { $set: { status: 'claimed', claimed_at: nowISO } }
      );
      const check = await service.entities.TzintukReminder.get(r.id);
      if (!check || check.status !== 'claimed') {
        summary.push({ id: r.id, outcome: 'claim_failed' });
        continue;
      }

      const finish = async (status, outcome, extra, logExtra) => {
        await service.entities.TzintukReminder.update(r.id, { status, ...(extra || {}) });
        await service.entities.TzintukLog.create({
          reminder_id: r.id, user_id: r.user_id, attempt_at: nowISO, outcome,
          simulated: !!(logExtra && logExtra.simulated),
          calls_count: (logExtra && logExtra.calls_count) ?? null,
          billing: (logExtra && logExtra.billing) ?? null,
          error_message: (logExtra && logExtra.error_message) ?? null,
        });
      };

      // לא לשלוח תזכורת שמועד הפגישה שלה עבר
      if (new Date(r.event_start).getTime() <= Date.now()) {
        await finish('skipped_past', 'skipped_past', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'skipped_past' });
        continue;
      }

      // שבת/חג/חלון ידני — מדולג ולא יישלח אוטומטית לאחר הסיום
      if (windows.some((w) => isWithinWindow(r.send_at, w.starts_at, w.ends_at))) {
        await finish('skipped_blocked', 'skipped_blocked', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'skipped_blocked' });
        continue;
      }

      const stRes = await service.entities.TzintukSettings.filter({ user_id: r.user_id }, { limit: 1 });
      const settings = (stRes.items || [])[0] || null;
      if (!settings || settings.service_enabled === false) {
        await finish('skipped_disabled', 'service_disabled', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'service_disabled' });
        continue;
      }

      // שעות שקט אישיות לפי Asia/Jerusalem
      if (isInQuietHours(r.send_at, settings.quiet_start, settings.quiet_end)) {
        await finish('skipped_blocked', 'skipped_quiet', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'skipped_quiet' });
        continue;
      }

      const asRes = await service.entities.TzintukListAssignment.filter({ user_id: r.user_id }, { limit: 1 });
      const assignment = (asRes.items || [])[0] || null;
      if (!assignment || !assignment.yemot_list) {
        await finish('skipped_disabled', 'no_assignment', {}, { simulated: true });
        summary.push({ id: r.id, outcome: 'no_assignment' });
        continue;
      }

      // הגבלת כמות: עד 3 צינתוקים למשתמש ביום (UTC)
      const sentToday = await service.entities.TzintukLog.count({
        user_id: r.user_id, attempt_at: { $gte: dayStartISO }, outcome: { $in: ['sent', 'simulated'] },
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

      // שליחה אמיתית מול ימות המשיח
      const apiKey = secrets.get('YEMOT_API_KEY');
      if (!apiKey) {
        await finish('failed', 'missing_api_key', { provider_error: 'YEMOT_API_KEY חסר' }, { simulated: false, error_message: 'YEMOT_API_KEY חסר' });
        summary.push({ id: r.id, outcome: 'missing_api_key' });
        continue;
      }

      try {
        const form = new URLSearchParams({
          callerId: CALLER_ID,
          phones: `tzl:${assignment.yemot_list}`,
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
            // חיוב שונה מאפס: עצירת שליחות נוספות והתראה ביומן למנהל
            await setSettingEnabled(service, SETTING_KEYS.BILLING_STOP, true);
            await service.entities.TzintukLog.create({
              reminder_id: r.id, user_id: r.user_id, attempt_at: nowISO, outcome: 'billing_alert',
              billing, error_message: `חיוב שונה מאפס (${billing}) — שליחות נוספות נעצרו`, simulated: false,
            });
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

    return Response.json({ ok: true, processed: summary.length, summary });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}