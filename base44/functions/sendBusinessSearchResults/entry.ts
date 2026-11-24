import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { escapeHtml } from '../../shared/escapeHtml.ts';
import { emailShell, h1, p, button, card, C } from '../../shared/mchadashEmail.ts';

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
  return card(`
    <a href="${escapeHtml(url)}" style="color:${C.blue};font-size:18px;font-weight:800;text-decoration:none;line-height:1.3;">${escapeHtml(business.name)}</a>
    ${meta ? `<div dir="rtl" style="color:${C.muted};font-size:13px;margin-top:6px;text-align:right;">${escapeHtml(meta)}</div>` : ''}
    ${button(escapeHtml(url), 'ליצירת קשר עם העסק לחץ כאן', 'yellow', 'center')}
    ${p(`נהנית מבעל העסק? <a href="${escapeHtml(url)}" style="color:${C.blue};font-weight:700;text-decoration:underline;">הוסף לו המלצה בדף העסק</a>`, { small: true, center: true, muted: true })}`,
    { image: escapeHtml(imageOf(business)) });
}

function buildHtml(businesses) {
  const cards = businesses.map(buildCard).join('');
  return emailShell({
    title: 'תוצאות החיפוש שלך',
    body: [
      h1('תוצאות החיפוש שלך'),
      p(`הנה ${businesses.length === 1 ? 'העסק שמצאנו' : `${businesses.length} העסקים שמצאנו`} עבורך. לכל עסק יש קישור ישיר לדף שלו, ושם תוכלו ליצור קשר.`),
      cards,
    ].join(''),
    footerNote: `נשלח לחשבון המחובר שלך ב<a href="${APP_URL}" style="color:${C.blue};text-decoration:none;font-weight:600;">מ׳חדש</a>`,
  });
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