/**
 * debugExpiryMismatch — חד-פעמי. בודק על כל העסקים הפעילים
 * את הפער בין החישוב של "התראות נדרשות" (כל ה-history) לבין חישוב כרטיס העסק (history מאז monthStart).
 * admin only.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.27';

const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const diffDays = (a, b) => Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const all = await base44.asServiceRole.entities.Business.filter({ is_active: true }, '-created_date', 500);
    const now = new Date();
    const mismatches = [];

    for (const b of all) {
      // דילוג על פרמיום ששילם — חישוב שונה לחלוטין
      if (b.payment_plan === 'premium' && b.payment_status === 'paid' && b.payment_date && b.payment_months) continue;
      if (!b.current_month_start_date) continue;

      const monthStart = new Date(b.current_month_start_date);
      const history = b.recipients_history || [];

      // חישוב 1 — "התראות נדרשות" (סופר את כל ה-history)
      const historyCountAll = history.length;
      const totalSentValid = historyCountAll > 0 ? historyCountAll : (b.total_recipients_sent || 0);
      const monthsEarnedAlerts = Math.floor(totalSentValid / 7);
      const monthEndAlerts = addDays(monthStart, (monthsEarnedAlerts * 30) + 1);
      const daysRemainingAlerts = diffDays(monthEndAlerts, now);

      // חישוב 2 — כרטיס העסק (מסנן רק history מאז monthStart)
      const historyFromStart = history.filter(r => r.sent_date && new Date(r.sent_date) >= monthStart);
      const monthsEarnedCard = Math.floor(historyFromStart.length / 7);
      const monthEndCard = addDays(monthStart, (monthsEarnedCard * 30) + 1);
      const daysRemainingCard = diffDays(monthEndCard, now);

      if (daysRemainingAlerts !== daysRemainingCard) {
        // מצב בעייתי: כרטיס מראה ≤3 ימים (צריך התראה) אבל "התראות נדרשות" לא תופס אותו
        const cardSaysAlert = daysRemainingCard > 0 && daysRemainingCard <= 3;
        const cardSaysExpired = daysRemainingCard <= 0;
        const alertsListsIt = (daysRemainingAlerts > 0 && daysRemainingAlerts <= 3) || daysRemainingAlerts <= 0;

        mismatches.push({
          name: b.name,
          id: b.id,
          created_by: b.created_by,
          current_month_start_date: b.current_month_start_date,
          history_total: historyCountAll,
          history_from_start: historyFromStart.length,
          days_remaining_card: daysRemainingCard,
          days_remaining_alerts: daysRemainingAlerts,
          card_says_alert: cardSaysAlert,
          card_says_expired: cardSaysExpired,
          alerts_lists_it: alertsListsIt,
          problem: (cardSaysAlert || cardSaysExpired) && !alertsListsIt ? 'MISSING_FROM_ALERTS' : 'MISMATCH_ONLY'
        });
      }
    }

    const critical = mismatches.filter(m => m.problem === 'MISSING_FROM_ALERTS');
    return Response.json({
      total_checked: all.length,
      mismatches_count: mismatches.length,
      critical_missing_from_alerts: critical.length,
      critical
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});