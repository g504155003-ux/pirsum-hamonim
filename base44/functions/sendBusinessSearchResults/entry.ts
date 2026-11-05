import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { escapeHtml } from '../../shared/escapeHtml.ts';

const APP_URL = 'https://pirsum-hamonim.com';
const MAX_RESULTS = 12;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function stripBidi(str) {
  return String(str ?? '').replace(/[\u202a-\u202e\u200e\u200f\u2066-\u2069]/g, '').trim();
}

function businessUrl(id, name) {
  const shortId = String(id || '').slice(0, 8);
  const clean = String(name || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
  const slug = clean ? `${clean}-${shortId}` : shortId;
  return `${APP_URL}/b/${encodeURIComponent(slug)}`;
}

function buildHtml(businesses) {
  const rows = businesses
    .map((b) => {
      const category = b.main_category || (b.categories || [])[0] || '—';
      const area = (b.locations || []).join(', ') || '—';
      const phones = (b.phone_numbers || []).map((p) => p?.number).filter(Boolean).join(' / ') || '—';
      const url = businessUrl(b.id, b.name);
      return `
      <tr>
        <td style="padding:14px 12px;border-bottom:1px solid #e5e7eb;font-family:'Assistant',Arial,sans-serif;">
          <a href="${escapeHtml(url)}" style="color:#0d9488;font-size:16px;font-weight:700;text-decoration:none;">${escapeHtml(b.name)}</a>
          <div style="color:#475569;font-size:13px;margin-top:4px;">${escapeHtml(category)} · ${escapeHtml(area)}</div>
        </td>
        <td style="padding:14px 12px;border-bottom:1px solid #e5e7eb;font-family:'Assistant',Arial,sans-serif;color:#0f172a;font-size:14px;white-space:nowrap;" dir="ltr">${escapeHtml(phones)}</td>
        <td style="padding:14px 12px;border-bottom:1px solid #e5e7eb;text-align:left;">
          <a href="${escapeHtml(url)}" style="background:#0d9488;color:#000000;font-family:'Assistant',Arial,sans-serif;font-size:13px;font-weight:700;padding:8px 14px;border-radius:12px;text-decoration:none;display:inline-block;">לפרופיל</a>
        </td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html dir="rtl" lang="he"><body style="margin:0;padding:0;background:#f1f5f9;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
      <tr><td style="background:#0d9488;padding:20px 24px;font-family:'Assistant',Arial,sans-serif;color:#000000;font-size:20px;font-weight:800;">פרסום המונים — תוצאות החיפוש שלך</td></tr>
      <tr><td style="padding:24px 24px 8px;font-family:'Assistant',Arial,sans-serif;color:#0f172a;font-size:15px;">
        הנה ${businesses.length} העסקים שמצאנו עבורך:
      </td></tr>
      <tr><td style="padding:8px 12px 24px;">
        <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>
      </td></tr>
      <tr><td style="background:#f1f5f9;padding:16px 24px;font-family:'Assistant',Arial,sans-serif;color:#475569;font-size:12px;text-align:center;">
        נשלח מ<a href="${APP_URL}" style="color:#0d9488;text-decoration:none;">פרסום המונים</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

async function sendViaResend(to, subject, html) {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return { success: false, error: 'RESEND_API_KEY is not configured' };
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'פרסום המונים <info@pirsum-hamonim.com>',
      to: [to],
      subject,
      html,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return { success: false, error: `Resend error ${res.status}` };
  const data = await res.json().catch(() => ({}));
  return { success: true, messageId: data?.id || null };
}

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const to = stripBidi(body?.to_email);
    const ids = Array.isArray(body?.business_ids)
      ? [...new Set(body.business_ids.filter((id) => typeof id === 'string' && id.trim()))].slice(0, MAX_RESULTS)
      : [];

    if (!to || to.length > 200 || !EMAIL_RE.test(to)) {
      return Response.json({ error: 'כתובת מייל לא תקינה' }, { status: 400 });
    }
    if (ids.length === 0) {
      return Response.json({ error: 'לא נבחרו עסקים לשליחה' }, { status: 400 });
    }

    const base44 = createClientFromRequest(req);
    const found = await base44.asServiceRole.entities.Business.filter({ id: { $in: ids }, is_active: true });
    const businesses = found.filter((b) => b && b.name);
    if (businesses.length === 0) {
      return Response.json({ error: 'לא נמצאו עסקים פעילים לשליחה' }, { status: 404 });
    }

    const subject = `תוצאות החיפוש שלך — ${businesses.length} עסקים | פרסום המונים`;
    const html = buildHtml(businesses);

    let result = null;
    try {
      result = await base44.asServiceRole.integrations.Core.SendEmail({
        to,
        subject,
        html,
        from_name: 'פרסום המונים',
        category: 'transactional',
      });
    } catch (e) {
      result = { success: false, message: e?.message };
    }

    let method = 'send_email';
    if (!result?.success) {
      const fallback = await sendViaResend(to, subject, html);
      if (!fallback.success) {
        return Response.json({ success: false, error: 'שליחת המייל נכשלה' }, { status: 502 });
      }
      method = 'resend';
    }

    return Response.json({ success: true, sent_to: to, count: businesses.length, method });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}