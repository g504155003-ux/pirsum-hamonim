// 8 תבניות מייל מוכנות בעברית ו-RTL למעצב המיילים.
// כל תבנית היא HTML תקין למייל (טבלאות + inline styles + dir=rtl) שנטען ל-GrapesJS.

const wrap = (inner, accent = '#0d9488') => `<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body dir="rtl" style="direction:rtl;text-align:right;margin:0;padding:0;background:#f4f4f4;font-family:Arial,'Assistant',sans-serif;">
<table dir="rtl" align="center" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;direction:rtl;text-align:right;background:#ffffff;margin:20px auto;border-collapse:collapse;border-radius:8px;overflow:hidden;">
${inner}
</table>
</body></html>`;

const head = (title, accent) => `<tr><td style="background:${accent};padding:24px 28px;text-align:right;"><h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:800;direction:rtl;">${title}</h1></td></tr>`;

const btn = (label, accent) => `<tr><td style="padding:24px 28px;text-align:center;"><a href="#" style="display:inline-block;background:${accent};color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 32px;border-radius:8px;direction:rtl;">${label}</a></td></tr>`;

export const EMAIL_TEMPLATES = [
  {
    id: 'simple',
    name: 'מייל פשוט',
    subject: 'הודעה מאת פרסום המונים',
    html: wrap(
      head('שלום רב', '#0d9488') +
      `<tr><td style="padding:24px 28px;color:#1e293b;font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;">תוכן ההודעה שלך יופיע כאן.</p><p style="margin:0;">ניתן לערוך את הטקסט, לשנות צבעים ולהוסיף רכיבים.</p></td></tr>` +
      btn('למידע נוסף', '#0d9488') +
      `<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;text-align:right;color:#64748b;font-size:13px;direction:rtl;">נשלח מפלטפורמת פרסום המונים</td></tr>`
    )
  },
  {
    id: 'message',
    name: 'הודעה',
    subject: 'הודעה חשובה',
    html: wrap(
      head('הודעה חשובה', '#2563eb') +
      `<tr><td style="padding:24px 28px;color:#1e293b;font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;">שלום, רצינו לעדכן אותך בנושא חשוב.</p><p style="margin:0;">אנא קרא את ההודעה בעיון ונקוט בפעולה הנדרשת.</p></td></tr>` +
      btn('קרא עוד', '#2563eb') +
      `<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;text-align:right;color:#64748b;font-size:13px;direction:rtl;">פרסום המונים</td></tr>`
    )
  },
  {
    id: 'invitation',
    name: 'הזמנה',
    subject: 'הזמנה לאירוע',
    html: wrap(
      head('אנו מזמינים אותך', '#7c3aed') +
      `<tr><td style="padding:24px 28px;color:#1e293b;font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;"><strong>תאריך:</strong> יום א' | <strong>שעה:</strong> 20:00</p><p style="margin:0 0 12px;"><strong>מיקום:</strong> אולם אירועים, ירושלים</p><p style="margin:0;">נשמח לראותך. אנא אשר הגעה.</p></td></tr>` +
      btn('אישור הגעה', '#7c3aed') +
      `<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;text-align:right;color:#64748b;font-size:13px;direction:rtl;">הזמנה נשלחה דרך פרסום המונים</td></tr>`
    )
  },
  {
    id: 'greeting',
    name: 'ברכה',
    subject: 'ברכה לכבוד החג',
    html: wrap(
      head('חג שמח!', '#16a34a') +
      `<tr><td style="padding:28px;text-align:center;direction:rtl;"><p style="margin:0 0 16px;color:#1e293b;font-size:22px;font-weight:700;">שבע ברכות לרגל החג</p><p style="margin:0;color:#475569;font-size:16px;line-height:1.7;">מאחלים לך ולמשפחתך חג שמח ושליו, מלא באהבה ושלום.</p></td></tr>` +
      `<tr><td style="padding:0 28px 24px;text-align:center;color:#16a34a;font-size:30px;direction:rtl;">🌸</td></tr>` +
      `<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;text-align:right;color:#64748b;font-size:13px;direction:rtl;">פרסום המונים</td></tr>`
    )
  },
  {
    id: 'promotion',
    name: 'פרסום',
    subject: 'מבצע מיוחד רק עכשיו',
    html: wrap(
      head('מבצע חם 🔥', '#dc2626') +
      `<tr><td style="padding:24px 28px;color:#1e293b;font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;"><strong>הנחה של 30%</strong> על כל המוצרים!</p><p style="margin:0;">המבצע בתוקף עד סוף השבוע בלבד. רוצים ליהנות? עכשיו זה הזמן.</p></td></tr>` +
      btn('קנה עכשיו', '#dc2626') +
      `<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;text-align:right;color:#64748b;font-size:13px;direction:rtl;">פרסום המונים</td></tr>`
    )
  },
  {
    id: 'update',
    name: 'עדכון',
    subject: 'עדכון חשוב',
    html: wrap(
      head('עדכון חשוב', '#0891b2') +
      `<tr><td style="padding:24px 28px;color:#1e293b;font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;">שלום, רצינו לעדכן אותך לגבי השינויים האחרונים:</p><ul style="margin:0 0 12px;padding-right:20px;direction:rtl;"><li style="margin-bottom:6px;">עדכון ראשון</li><li style="margin-bottom:6px;">עדכון שני</li><li>עדכון שלישי</li></ul><p style="margin:0;">לשאלות, אנא צרו קשר.</p></td></tr>` +
      btn('פרטים נוספים', '#0891b2') +
      `<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;text-align:right;color:#64748b;font-size:13px;direction:rtl;">פרסום המונים</td></tr>`
    )
  },
  {
    id: 'newsletter',
    name: 'ניוזלטר',
    subject: 'הניוזלטר שלנו',
    html: wrap(
      head('עלון חודשי', '#0d9488') +
      `<tr><td style="padding:24px 28px;color:#1e293b;font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;font-weight:700;">חדשות החודש</p><p style="margin:0 0 12px;">סיכום העניינים, טיפים והמלצות החודש. לחיצה על הקישורים תוביל לכתבות המלאות.</p></td></tr>` +
      `<tr><td style="padding:0 28px;"><table width="100%" cellpadding="0" cellspacing="0" style="direction:rtl;border-collapse:collapse;"><tr><td width="50%" valign="top" style="padding:0 0 12px 12px;text-align:right;"><strong style="color:#0d9488;">כתבה ראשונה</strong><p style="margin:6px 0 0;color:#475569;font-size:14px;">תיאור קצר של הכתבה.</p></td><td width="50%" valign="top" style="padding:0 12px 12px 0;text-align:right;"><strong style="color:#0d9488;">כתבה שנייה</strong><p style="margin:6px 0 0;color:#475569;font-size:14px;">תיאור קצר של הכתבה.</p></td></tr></table></td></tr>` +
      btn('קרא את העלון', '#0d9488') +
      `<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;text-align:right;color:#64748b;font-size:13px;direction:rtl;">הסרה מהרשימה | פרסום המונים</td></tr>`
    )
  },
  {
    id: 'business',
    name: 'מייל עסקי',
    subject: 'פנייה עסקית',
    html: wrap(
      head('פנייה עסקית', '#0f172a') +
      `<tr><td style="padding:24px 28px;color:#1e293b;font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;">שלום רב,</p><p style="margin:0 0 12px;">שמי <strong>[שם השולח]</strong> מ<strong>[שם העסק]</strong>. ניצור איתך קשר בעניין שיתוף פעולה אפשרי.</p><p style="margin:0;">נשמח לשמוע ממך בהקדם.</p></td></tr>` +
      btn('צור קשר', '#0d9488') +
      `<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;text-align:right;color:#64748b;font-size:13px;direction:rtl;">[טלפון] | [מייל] | פרסום המונים</td></tr>`
    )
  },
];

export const BLANK_EMAIL = wrap(
  head('מייל חדש', '#0d9488') +
  `<tr><td style="padding:32px 28px;color:#475569;font-size:16px;line-height:1.7;direction:rtl;text-align:right;"><p style="margin:0;">התחילו לעצב את המייל — גררו רכיבים מהפאנל ימינה.</p></td></tr>`
);