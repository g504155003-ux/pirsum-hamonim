const SITE = 'https://pirsum-hamonim.com';

export const businessAreaUrl = (businessId, path) => `${SITE}/my-business/${encodeURIComponent(businessId)}/${path}`;

/**
 * אזהרה קצרה על פרטים חסרים בעסק, עם כפתור ישר לשדה החסר.
 * מחזיר מחרוזת ריקה אם הכל מלא.
 * @param {object} business - אובייקט העסק (לאחר מיזוג שינויים אם יש)
 * @returns {string} HTML להטמעה במייל האישור
 */
export function getBusinessCompletenessWarning(business) {
  if (!business) return '';

  // עורך הטקסט שומר שדה ריק כ-<p><br></p>, לכן מנקים תגיות לפני הבדיקה
  const hasText = (v) => String(v || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim().length > 0;

  const checks = [
    { ok: hasText(business.description), field: 'description', label: 'תיאור קצר', text: 'משפט אחד: מה העסק עושה.', button: 'הוסף תיאור' },
    { ok: hasText(business.detailed_description), field: 'detailed_description', label: 'תיאור מפורט', text: 'פרט על השירותים והיתרונות שלך.', button: 'הוסף פירוט' },
    { ok: (business.image_urls || []).length > 0, field: 'images', label: 'תמונות', text: 'עסק בלי תמונה מדורג נמוך יותר.', button: 'הוסף תמונה' },
    { ok: (business.phone_numbers || []).some((p) => String(p?.number || '').trim()), field: 'phone', label: 'טלפון', text: 'בלי טלפון לקוחות לא יוכלו להתקשר.', button: 'הוסף טלפון' }
  ];
  const missing = checks.filter((c) => !c.ok);
  if (missing.length === 0) return '';

  const rows = missing.map((m) => `
    <tr>
      <td style="padding: 10px 0; border-top: 1px solid #fde68a;">
        <strong style="color: #92400e; font-size: 15px;">${m.label}</strong><br/>
        <span style="color: #78350f; font-size: 14px;">${m.text}</span>
      </td>
      <td style="padding: 10px 0; border-top: 1px solid #fde68a; text-align: left; white-space: nowrap;">
        <a href="${businessAreaUrl(business.id, 'edit')}?field=${m.field}" style="display: inline-block; background: #b45309; color: #ffffff; padding: 8px 16px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 13px;">${m.button} ←</a>
      </td>
    </tr>`).join('');

  return `
    <div style="background: #fffbeb; border: 2px solid #f59e0b; border-radius: 12px; padding: 18px; margin: 24px 0;">
      <h3 style="color: #92400e; margin: 0 0 4px; font-size: 17px;">⚠️ חסרים פרטים בעסק שלך</h3>
      <p style="color: #78350f; font-size: 14px; margin: 0 0 10px;">השלמה קצרה, ויותר לקוחות ימצאו אותך.</p>
      <table style="width: 100%; border-collapse: collapse;">${rows}</table>
    </div>
  `;
}
