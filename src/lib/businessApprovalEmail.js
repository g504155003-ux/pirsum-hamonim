import { getBusinessCompletenessWarning, businessAreaUrl } from '@/lib/businessCompletenessWarning';

// תמונת הפתיחה של סרטון ההדרכה — זהה למייל החודשי
const GUIDE_POSTER = 'https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/f73415a93_Screenshot2026-09-15021042.png';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const button = (href, label, color) =>
  `<div style="text-align: center; margin-top: 12px;"><a href="${href}" style="display: inline-block; background: ${color}; color: #ffffff; padding: 11px 26px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 15px;">${label} ←</a></div>`;

const card = ({ bg, border, color, title, text, extra = '', href, label }) => `
  <div style="background: ${bg}; border: 1px solid ${border}; border-radius: 10px; padding: 16px; margin-bottom: 12px;">
    <h3 style="color: ${color}; margin: 0 0 6px; font-size: 16px;">${title}</h3>
    <p style="margin: 0; font-size: 14px; color: #334155; line-height: 1.5;">${text}</p>
    ${extra}
    ${button(href, label, color)}
  </div>`;

/** מייל "העסק אושר" — משותף לכל מסלולי האישור */
export function buildBusinessApprovalEmail(business, { isPremium = false, months = 1, expiryStr = '', sentCount = 0 } = {}) {
  const url = (path) => businessAreaUrl(business.id, path);

  const video = `
    <a href="https://pirsum-hamonim.com/VideoGuide" style="display: block; max-width: 420px; margin: 12px auto 0; text-decoration: none;">
      <img src="${GUIDE_POSTER}" alt="צפו בסרטון ההדרכה" width="420" style="display: block; width: 100%; height: auto; border: 0; border-radius: 12px;">
    </a>
    <p style="text-align: center; color: #475569; font-size: 13px; margin: 8px 0 0;">🎬 לחיצה על התמונה תפתח את סרטון ההדרכה</p>`;

  const cards = [
    { bg: '#f0fdfa', border: '#5eead4', color: '#0f766e', title: '✏️ עריכת פרטי העסק', text: 'פרטים, תמונות, קטלוגים, מיקום ודרכי קשר — בכל זמן.', href: url('edit'), label: 'ערוך את העסק' },
    { bg: '#fff1f2', border: '#fda4af', color: '#be123c', title: '🎁 הוספת מבצע', text: 'עסק עם מבצע מופיע ראשון בעמוד הבית ונכנס לניוזלטר המבצעים.', href: url('promo'), label: 'פרסם מבצע' },
    { bg: '#eff6ff', border: '#93c5fd', color: '#1d4ed8', title: '✉️ מיילים פרסומיים', text: 'שלח את כרטיס העסק לחברים ולמכרים.', extra: video, href: url('send/email'), label: 'שלח פרסום' },
    { bg: '#f0fdf4', border: '#86efac', color: '#15803d', title: '⭐ המלצות מלקוחות', text: 'יותר המלצות — מיקום גבוה יותר בחיפוש.', href: url('send'), label: 'בקש המלצה' },
    { bg: '#faf5ff', border: '#c4b5fd', color: '#6d28d9', title: '📄 דף נחיתה', text: 'תבניות מוכנות או בנייה מאפס, גם כדף עצמאי.', href: url('landing-pages'), label: 'צור דף נחיתה' },
    { bg: '#f8fafc', border: '#cbd5e1', color: '#334155', title: '⏳ הארכת הפרסום', text: 'הארך ועדכן את תקופת הפרסום.', href: url('plan'), label: 'למסלולים' },
    { bg: '#fffbeb', border: '#fcd34d', color: '#b45309', title: '💡 טיפ או מאמר', text: 'שתף מהידע המקצועי שלך.', href: `https://pirsum-hamonim.com/MyArticles?businessId=${encodeURIComponent(business.id)}`, label: 'כתוב מאמר' }
  ].map(card).join('');

  const premiumBox = isPremium ? `
    <div style="background: #6d28d9; border-radius: 12px; padding: 20px; margin: 20px 0; color: white;">
      <h3 style="margin-top: 0; color: white;">✨ מסלול פרמיום — פעיל!</h3>
      <p style="margin: 0;">העסק שלך מפורסם למשך <strong>${months === 1 ? 'חודש' : `${months} חודשים`}</strong> עד <strong>${expiryStr}</strong>.</p>
    </div>` : '';

  const sentBox = !isPremium && sentCount > 0 ? `
    <div style="background-color: #d1fae5; border: 2px solid #10b981; border-radius: 12px; padding: 20px; margin: 20px 0;">
      <h3 style="color: #065f46; margin-top: 0;">✅ המיילים הפרסומיים נשלחו!</h3>
      <p>שלחנו ${sentCount} מיילים פרסומיים לנמענים שהזנת.</p>
    </div>` : '';

  return `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
    <h2 style="color: #10b981;">מזל טוב! העסק שלך אושר!</h2>
    <p>העסק שלך <strong>"${esc(business.name)}"</strong> אושר ועכשיו מופיע באתר "פרסום המונים".</p>
    ${getBusinessCompletenessWarning(business)}
    ${premiumBox}${sentBox}
    <h2 style="color: #0f172a; font-size: 18px; margin: 24px 0 14px;">🚀 מה הלאה?</h2>
    ${cards}
    <div style="text-align: center; margin: 30px 0;"><a href="https://pirsum-hamonim.com/Dashboard" style="background: #0d9488; color: white; padding: 14px 32px; text-decoration: none; border-radius: 50px; display: inline-block; font-weight: 800; font-size: 17px;">לניהול העסק באתר ←</a></div>
    <p>תודה שהצטרפת לקהילת "פרסום המונים"!<br>צוות פרסום המונים</p>
  </div>`;
}
