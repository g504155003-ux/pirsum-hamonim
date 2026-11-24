import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { emailShell } from '../../shared/mchadashEmail.ts';

// System wrapper only — the campaign's own designed body (campaign.body_html) is inserted untouched.
function generateEmailTemplate(content, unsubscribeUrl, subject) {
  return emailShell({ title: subject, body: content, unsubscribeUrl });
}

function matchCondition(business, cond) {
  const val = business[cond.field];
  switch (cond.operator) {
    case 'equals':
      if (typeof val === 'boolean') return val === (cond.value === 'true');
      if (Array.isArray(val)) return val.includes(cond.value);
      return String(val) === String(cond.value);
    case 'not_equals':
      if (typeof val === 'boolean') return val !== (cond.value === 'true');
      return String(val) !== String(cond.value);
    case 'contains':
      if (Array.isArray(val)) return val.some(v => String(v).toLowerCase().includes(String(cond.value).toLowerCase()));
      if (typeof val === 'string') return val.toLowerCase().includes(String(cond.value).toLowerCase());
      return false;
    case 'is_empty':
      if (val == null) return true;
      if (Array.isArray(val)) return val.length === 0;
      if (typeof val === 'string') return val.trim() === '';
      return false;
    case 'is_not_empty':
      if (val == null) return false;
      if (Array.isArray(val)) return val.length > 0;
      if (typeof val === 'string') return val.trim() !== '';
      return true;
    case 'gt': return Number(val) > Number(cond.value);
    case 'lt': return Number(val) < Number(cond.value);
    case 'gte': return Number(val) >= Number(cond.value);
    case 'lte': return Number(val) <= Number(cond.value);
    default: return true;
  }
}

function replaceFields(html, business) {
  return html.replace(/\[\[(\w+)\]\]/g, (match, field) => {
    const val = business[field];
    if (val == null) return '';
    if (Array.isArray(val)) return val.join(', ');
    if (typeof val === 'object') return '';
    return String(val);
  });
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const nowUtc = new Date();
    const now = new Date(nowUtc.toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
    const dayOfWeek = now.getDay();
    const currentHour = now.getHours();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    // בדיקה מרכזית של ימי איסור שליחה (ימי שבוע קבועים, תאריכים חד-פעמיים, חגים חוזרים)
    if (await isSendRestrictedToday(base44)) {
      return Response.json({ success: true, message: 'יום איסור שליחה - לא נשלח', sent: 0 });
    }

    const campaigns = await base44.asServiceRole.entities.EmailCampaign.filter({ status: 'active' });
    let totalSent = 0;
    const results = [];

    for (const campaign of campaigns) {
      const sendDays = campaign.send_days || [];
      if (!sendDays.includes(dayOfWeek)) {
        results.push({ campaign: campaign.campaign_name, skipped: 'not a send day' });
        continue;
      }

      const sendTime = campaign.send_time || '07:00';
      const sendHour = parseInt(sendTime.split(':')[0], 10);
      if (currentHour !== sendHour) {
        results.push({ campaign: campaign.campaign_name, skipped: `not send time (now ${currentHour}, set ${sendHour})` });
        continue;
      }

      const sentIds = campaign.sent_business_ids || [];

      const [rawBusinesses, landingPages] = await Promise.all([
        base44.asServiceRole.entities.Business.list('-created_date', 1000),
        base44.asServiceRole.entities.LandingPage.list('-updated_date', 500).catch(() => []),
      ]);
      const lpBusinessIds = new Set((landingPages || []).map(p => p.business_id).filter(Boolean));
      const allBusinesses = rawBusinesses.map(b => ({
        ...b,
        has_standalone_landing_page: lpBusinessIds.has(b.id) && !b.is_landing_page_active,
      }));
      let matching;
      if (campaign.target_type === 'manual') {
        const manualIds = campaign.manual_business_ids || [];
        matching = allBusinesses.filter(b => {
          if (sentIds.includes(b.id)) return false;
          if (!b.owner_email) return false;
          return manualIds.includes(b.id);
        });
      } else {
        const conditions = JSON.parse(campaign.conditions || '[]');
        matching = allBusinesses.filter(b => {
          if (sentIds.includes(b.id)) return false;
          if (!b.owner_email) return false;
          return conditions.every(cond => matchCondition(b, cond));
        });
      }

      const toSend = matching.slice(0, campaign.per_day);
      let sentThisBatch = 0;

      for (const business of toSend) {
        const html = replaceFields(campaign.body_html, business);
        const unsubscribeUrl = `https://pirsum-hamonim.com/unsubscribe?email=${encodeURIComponent(business.owner_email)}`;
        const styledHtml = generateEmailTemplate(html, unsubscribeUrl, campaign.subject);
        const displayName = campaign.from_name || 'מ׳חדש';

        try {
          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: `${displayName} <info@pirsum-hamonim.com>`,
              to: [business.owner_email],
              subject: campaign.subject,
              html: styledHtml,
              reply_to: [campaign.reply_to || 'info@pirsum-hamonim.com'],
            }),
          });

          if (response.ok) {
            const data = await response.json();
            sentIds.push(business.id);
            sentThisBatch++;
            totalSent++;

            await base44.asServiceRole.entities.AdminEmail.create({
              business_id: business.id,
              business_name: business.name,
              to_email: business.owner_email,
              subject: campaign.subject,
              email_type: 'message',
              resend_email_id: data.id || null,
              html_body: html,
              from_name: campaign.from_name || null,
              reply_to: campaign.reply_to || null,
              sent_at: new Date().toISOString(),
            });
          }
        } catch (e) {
          console.error(`Failed to send to ${business.owner_email}: ${e.message}`);
        }
      }

      const isComplete = sentIds.length >= campaign.total_recipients && matching.length === 0;
      await base44.asServiceRole.entities.EmailCampaign.update(campaign.id, {
        sent_count: sentIds.length,
        sent_business_ids: sentIds,
        status: isComplete ? 'completed' : 'active',
        completed_at: isComplete ? now.toISOString() : null,
      });

      results.push({ campaign: campaign.campaign_name, sent: sentThisBatch, remaining: matching.length - sentThisBatch });
    }

    return Response.json({ success: true, totalSent, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});