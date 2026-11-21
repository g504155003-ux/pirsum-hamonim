import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { escapeHtml } from '../../shared/escapeHtml.ts';

const APP_URL = 'https://pirsum-hamonim.com';
const MAX_RESULTS = 12;
const FALLBACK_IMAGE = 'https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/029b82c8c_3.png';

function businessUrl(id, name) {
  const shortId = String(id || '').slice(0, 8);
  const clean = String(name || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
  const slug = clean ? `${clean}-${shortId}` : shortId;
  return `${APP_URL}/b/${encodeURIComponent(slug)}`;
}

function imageOf(business) {
  const image = (business.image_urls || []).find((url) => typeof url === 'string' && /^https:\/\//i.test(url));
  return image || FALLBACK_IMAGE;
}

// כרטיס עסק במייל: תמונה, שם, קטגוריה ואזור, וקישור לדף העסק בלבד.
// ללא טלפון, ללא וואטסאפ וללא כתובת מייל של העסק.
function buildCard(business) {
  const url = businessUrl(business.id, business.name);
  const category = business.main_category || (business.categories || [])[0] || '';
  const area = (business.locations || []).join(', ');
  const meta = [category, area].filter(Boolean).join(' · ');
  return `
  <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;border-collapse:separate;">
    <tr>
      <td style="padding:0;border-radius:14px 14px 0 0;overflow:hidden;line-height:0;">
        <img src="${escapeHtml(imageOf(business))}" alt="${escapeHtml(business.name)}" width="536" style="display:block;width:100%;max-width:536px;height:190px;object-fit:cover;border:0;border-radius:14px 14px 0 0;" />
      </td>
    </tr>
    <tr>
      <td dir="rtl" align="right" style="padding:16px 20px 4px;font-family:'Assistant',Arial,sans-serif;text-align:right;">
        <a href="${escapeHtml(url)}" style="color:#0f172a;font-size:18px;font-weight:800;text-decoration:none;line-height:1.3;">${escapeHtml(business.name)}</a>
        ${meta ? `<div dir="rtl" style="color:#64748b;font-size:13px;margin-top:6px;text-align:right;">${escapeHtml(meta)}</div>` : ''}
      </td>
    </tr>
    <tr>
      <td align="center" style="padding:14px 20px 6px;text-align:center;">
        <a href="${escapeHtml(url)}" style="display:inline-block;background:#11457a;color:#ffffff;font-family:'Assistant',Arial,sans-serif;font-size:14px;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;text-align:center;">ליצירת קשר עם העסק לחץ כאן</a>
      </td>
    </tr>
    <tr>
      <td dir="rtl" align="center" style="padding:0 20px 20px;font-family:'Assistant',Arial,sans-serif;font-size:13px;color:#475569;text-align:center;line-height:1.6;">
        נהנית מבעל העסק?
        <a href="${escapeHtml(url)}" style="color:#11457a;font-weight:700;text-decoration:underline;">הוסף לו המלצה בדף העסק</a>
      </td>
    </tr>
  </table>`;
}

function buildHtml(businesses) {
  const cards = businesses.map(buildCard).join('');
  return `<!DOCTYPE html>
<html dir="rtl" lang="he"><body style="margin:0;padding:0;background:#fffbeb;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;padding:24px 12px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" dir="rtl" style="max-width:600px;width:100%;background:#f8fafc;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;direction:rtl;">
      <tr>
        <td dir="rtl" align="center" style="background: #fbc403;padding:30px 20px;font-family:'Heebo','Assistant',Arial,sans-serif;text-align:center;">
          <div style="font-size:30px;font-weight:900;color:#11457a;letter-spacing:0.5px;font-family:'Assistant','Heebo',Arial,sans-serif;">מ׳חדש<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#4fbf26;margin-right:3px;vertical-align:top;"></span></div>
          <div style="color:#11457a;font-size:14px;margin-top:8px;letter-spacing:0.5px;text-align:center;">פלטפורמת פרסום וגילוי עסקים לציבור החרדי</div>
        </td>
      </tr>
      <tr>
        <td dir="rtl" align="right" style="padding:28px 24px 10px;font-family:'Assistant',Arial,sans-serif;text-align:right;">
          <div style="color:#0f172a;font-size:22px;font-weight:800;line-height:1.3;text-align:right;">תוצאות החיפוש שלך</div>
          <div style="color:#334155;font-size:15px;line-height:1.7;margin-top:12px;text-align:right;">
            הנה ${businesses.length === 1 ? 'העסק שמצאנו' : `${businesses.length} העסקים שמצאנו`} עבורך. לכל עסק יש קישור ישיר לדף שלו, ושם תוכלו ליצור קשר.
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:8px 16px 16px;">${cards}</td>
      </tr>
      <tr>
        <td dir="rtl" align="center" style="background:#fffbeb;padding:16px 24px;font-family:'Assistant',Arial,sans-serif;color:#64748b;font-size:12px;text-align:center;">
          נשלח לחשבון המחובר שלך ב<a href="${APP_URL}" style="color:#11457a;text-decoration:none;font-weight:600;">מ׳חדש</a>
        </td>
      </tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

export default async function (req) {
  const base44 = createClientFromRequest(req);

  // השליחה מוגבלת לחשבון המחובר בלבד: הנמען הוא תמיד כתובת המייל של המשתמש המחובר.
  const user = await base44.auth.me().catch(() => null);
  const to = typeof user?.email === 'string' ? user.email.trim() : '';
  if (!to) {
    return Response.json({ error: 'כדי לשלוח את המידע למייל יש להתחבר לחשבון' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const ids = Array.isArray(body?.business_ids)
      ? [...new Set(body.business_ids.filter((id) => typeof id === 'string' && id.trim()))].slice(0, MAX_RESULTS)
      : [];

    if (ids.length === 0) {
      return Response.json({ error: 'לא נבחרו עסקים לשליחה' }, { status: 400 });
    }

    const found = await base44.asServiceRole.entities.Business.filter({ id: { $in: ids }, is_active: true });
    const byId = new Map(found.filter((b) => b && b.name).map((b) => [b.id, b]));
    const businesses = ids.map((id) => byId.get(id)).filter(Boolean);
    if (businesses.length === 0) {
      return Response.json({ error: 'לא נמצאו עסקים פעילים לשליחה' }, { status: 404 });
    }

    const subject = `תוצאות החיפוש שלך — ${businesses.length} ${businesses.length === 1 ? 'עסק' : 'עסקים'} | מ׳חדש`;
    const html = buildHtml(businesses);

    // השליחה מתבצעת דרך sendEmailViaResend (כמו notifyContactMessage) — ה-HTML מעוצב במלואו
    const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
      to,
      subject,
      html,
      from_name: 'מ׳חדש',
      raw_html: true,
    });

    if (!(res?.data?.success || res?.success)) {
      const reason = res?.data?.error || res?.data?.message || 'שליחת המייל נכשלה';
      return Response.json({ error: reason }, { status: 502 });
    }

    return Response.json({ success: true, sent_to: to, count: businesses.length });
  } catch (error) {
    return Response.json({ error: error?.message || 'שליחת המייל נכשלה' }, { status: 500 });
  }
}