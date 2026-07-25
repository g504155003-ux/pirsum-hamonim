/**
 * בודק אם חסרים נתונים חיוניים בעסק (תיאור קצר, תיאור מפורט, תמונות)
 * ומחזיר בלוק HTML עם אזהרה והסבר — או מחרוזת ריקה אם הכל תקין.
 * @param {object} business - אובייקט העסק (לאחר מיזוג שינויים אם יש)
 * @returns {string} HTML להטמעה במייל האישור
 */
export function getBusinessCompletenessWarning(business) {
  if (!business) return '';

  const missing = [];

  const hasShortDesc = business.description && String(business.description).trim().length > 0;
  const hasDetailedDesc = business.detailed_description && String(business.detailed_description).trim().length > 0;
  const hasImages = Array.isArray(business.image_urls) && business.image_urls.length > 0;

  if (!hasShortDesc) {
    missing.push({
      label: 'תיאור קצר של העסק',
      benefit: 'תיאור קצר וברור עוזר ללקוחות להבין מיד במה העסק שלך עוסק ומה הוא מציע — ומעודד אותם ליצור איתך קשר.'
    });
  }

  if (!hasDetailedDesc) {
    missing.push({
      label: 'תיאור מפורט של העסק',
      benefit: 'תיאור מפורט מעניק ללקוחות תמונה מלאה של השירותים, המומחיות והיתרונות שלך — ומחזק את האמינות והרושם המקצועי של העסק.'
    });
  }

  if (!hasImages) {
    missing.push({
      label: 'תמונות של העסק',
      benefit: 'מומלץ להוסיף את לוגו העסק ולפחות שתי תמונות נוספות מפעילות העסק (מוצרים, עבודות, חנות וכו\'). תמונות מסייעות ללקוחות להבין טוב יותר את השירותים שלך ומחזקות את אמינות ורושם העסק.<br/><br/><strong style="color: #b91c1c;">חשוב לדעת:</strong> עסקים ללא תמונות מדורגים נמוך יותר בתוצאות החיפוש, בעמוד הבית ובדפי הקטגוריות — ולכן זוכים לפחות חשיפה ותנועת גולשים. גם אם צברת נקודות קידום באמצעות שליחת מיילים, העסק יופיע מתחת לעסקים שיש להם תמונות. הוספת תמונות תשפר מיד את מיקומך והחשיפה שלך.'
    });
  }

  if (missing.length === 0) return '';

  const itemsHtml = missing.map(m => `
    <li style="margin-bottom: 12px; list-style: none;">
      <strong style="color: #92400e; font-size: 15px;">⚠️ ${m.label}</strong>
      <p style="margin: 4px 0 0 0; color: #78350f; font-size: 14px; line-height: 1.6;">${m.benefit}</p>
    </li>
  `).join('');

  return `
    <div style="background: #fffbeb; border: 2px solid #f59e0b; border-radius: 12px; padding: 22px; margin: 24px 0;">
      <h3 style="color: #92400e; margin-top: 0; font-size: 17px;">⚠️ השלם את פרטי העסק לחשיפה מירבית</h3>
      <p style="color: #78350f; font-size: 15px; margin: 0 0 14px;">שמנו לב שחסרים מספר פרטים שיכולים לשפר משמעותית את החשיפה והרושם של העסק שלך:</p>
      <ul style="padding: 0; margin: 0;">${itemsHtml}</ul>
      <p style="color: #78350f; font-size: 14px; margin: 14px 0 0;">ניתן להשלים את הפרטים בקלות דרך לוח הבקרה האישי.</p>
    </div>
  `;
}