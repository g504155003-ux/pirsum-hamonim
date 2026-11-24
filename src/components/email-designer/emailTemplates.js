// 8 תבניות מייל מוכנות בעברית ו-RTL למעצב המיילים.
// כל תבנית היא HTML תקין למייל (טבלאות + inline styles + dir=rtl) שנטען ל-GrapesJS.
// צבעים לפי פלטת מ׳חדש: כחול לכותרות, כפתור צהוב עם טקסט כחול, רקע קרם, טקסט/משני/קווים מהמערכת.
const BLUE = '#11457a';
const YELLOW = '#fbc403';
const CREAM = '#fdf8ec';
const TEXT = '#2b3f55';
const MUTED = '#5b7593';
const LINE = '#e3eaf2';

const wrap = (inner) => `<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body dir="rtl" style="direction:rtl;text-align:right;margin:0;padding:0;background:${CREAM};font-family:'Heebo','Assistant',Arial,sans-serif;">
<table dir="rtl" align="center" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;direction:rtl;text-align:right;background:#ffffff;margin:20px auto;border-collapse:collapse;border-radius:16px;overflow:hidden;border:1px solid ${LINE};">
${inner}
</table>
</body></html>`;

const head = (title) => `<tr><td style="background:${BLUE};border-bottom:6px solid ${YELLOW};padding:24px 28px;text-align:right;"><h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:800;direction:rtl;">${title}</h1></td></tr>`;

const btn = (label) => `<tr><td style="padding:24px 28px;text-align:center;"><a href="#" style="display:inline-block;background:${YELLOW};color:${BLUE};text-decoration:none;font-weight:800;font-size:16px;padding:14px 32px;border-radius:999px;direction:rtl;">${label}</a></td></tr>`;

const signature = () => `<tr><td style="padding:16px 28px;border-top:1px solid ${LINE};text-align:center;color:${MUTED};font-size:12px;direction:rtl;font-family:'Assistant','Heebo',Arial,sans-serif;">נערך ועוצב במערכת <a href="https://pirsum-hamonim.com" target="_blank" style="color:${BLUE};font-weight:700;text-decoration:none;">מ׳חדש</a></td></tr>`;

export const EMAIL_TEMPLATES = [
  {
    id: 'simple',
    name: 'מייל פשוט',
    subject: 'הודעה מאת מ׳חדש',
    html: wrap(
      head('שלום רב') +
      `<tr><td style="padding:24px 28px;color:${TEXT};font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;">תוכן ההודעה שלך יופיע כאן.</p><p style="margin:0;">ניתן לערוך את הטקסט, לשנות צבעים ולהוסיף רכיבים.</p></td></tr>` +
      btn('למידע נוסף') +
      signature()
    )
  },
  {
    id: 'message',
    name: 'הודעה',
    subject: 'הודעה חשובה',
    html: wrap(
      head('הודעה חשובה') +
      `<tr><td style="padding:24px 28px;color:${TEXT};font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;">שלום, רצינו לעדכן אותך בנושא חשוב.</p><p style="margin:0;">אנא קרא את ההודעה בעיון ונקוט בפעולה הנדרשת.</p></td></tr>` +
      btn('קרא עוד') +
      signature()
    )
  },
  {
    id: 'invitation',
    name: 'הזמנה',
    subject: 'הזמנה לאירוע',
    html: wrap(
      head('אנו מזמינים אותך') +
      `<tr><td style="padding:24px 28px;color:${TEXT};font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;"><strong>תאריך:</strong> יום א' | <strong>שעה:</strong> 20:00</p><p style="margin:0 0 12px;"><strong>מיקום:</strong> אולם אירועים, ירושלים</p><p style="margin:0;">נשמח לראותך. אנא אשר הגעה.</p></td></tr>` +
      btn('אישור הגעה') +
      signature()
    )
  },
  {
    id: 'greeting',
    name: 'ברכה',
    subject: 'ברכה לכבוד החג',
    html: wrap(
      head('חג שמח!') +
      `<tr><td style="padding:28px;text-align:center;direction:rtl;"><p style="margin:0 0 16px;color:${TEXT};font-size:22px;font-weight:700;">שבע ברכות לרגל החג</p><p style="margin:0;color:${MUTED};font-size:16px;line-height:1.7;">מאחלים לך ולמשפחתך חג שמח ושליו, מלא באהבה ושלום.</p></td></tr>` +
      `<tr><td style="padding:0 28px 24px;text-align:center;color:${BLUE};font-size:30px;direction:rtl;">🌸</td></tr>` +
      signature()
    )
  },
  {
    id: 'promotion',
    name: 'פרסום',
    subject: 'מבצע מיוחד רק עכשיו',
    html: wrap(
      head('מבצע חם 🔥') +
      `<tr><td style="padding:24px 28px;color:${TEXT};font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;"><strong>הנחה של 30%</strong> על כל המוצרים!</p><p style="margin:0;">המבצע בתוקף עד סוף השבוע בלבד. רוצים ליהנות? עכשיו זה הזמן.</p></td></tr>` +
      btn('קנה עכשיו') +
      signature()
    )
  },
  {
    id: 'update',
    name: 'עדכון',
    subject: 'עדכון חשוב',
    html: wrap(
      head('עדכון חשוב') +
      `<tr><td style="padding:24px 28px;color:${TEXT};font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;">שלום, רצינו לעדכן אותך לגבי השינויים האחרונים:</p><ul style="margin:0 0 12px;padding-right:20px;direction:rtl;"><li style="margin-bottom:6px;">עדכון ראשון</li><li style="margin-bottom:6px;">עדכון שני</li><li>עדכון שלישי</li></ul><p style="margin:0;">לשאלות, אנא צרו קשר.</p></td></tr>` +
      btn('פרטים נוספים') +
      signature()
    )
  },
  {
    id: 'newsletter',
    name: 'ניוזלטר',
    subject: 'הניוזלטר שלנו',
    html: wrap(
      head('עלון חודשי') +
      `<tr><td style="padding:24px 28px;color:${TEXT};font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;font-weight:700;">חדשות החודש</p><p style="margin:0 0 12px;">סיכום העניינים, טיפים והמלצות החודש. לחיצה על הקישורים תוביל לכתבות המלאות.</p></td></tr>` +
      `<tr><td style="padding:0 28px;"><table width="100%" cellpadding="0" cellspacing="0" style="direction:rtl;border-collapse:collapse;"><tr><td width="50%" valign="top" style="padding:0 0 12px 12px;text-align:right;"><strong style="color:${BLUE};">כתבה ראשונה</strong><p style="margin:6px 0 0;color:${MUTED};font-size:14px;">תיאור קצר של הכתבה.</p></td><td width="50%" valign="top" style="padding:0 12px 12px 0;text-align:right;"><strong style="color:${BLUE};">כתבה שנייה</strong><p style="margin:6px 0 0;color:${MUTED};font-size:14px;">תיאור קצר של הכתבה.</p></td></tr></table></td></tr>` +
      btn('קרא את העלון') +
      signature()
    )
  },
  {
    id: 'business',
    name: 'מייל עסקי',
    subject: 'פנייה עסקית',
    html: wrap(
      head('פנייה עסקית') +
      `<tr><td style="padding:24px 28px;color:${TEXT};font-size:16px;line-height:1.7;direction:rtl;"><p style="margin:0 0 12px;">שלום רב,</p><p style="margin:0 0 12px;">שמי <strong>[שם השולח]</strong> מ<strong>[שם העסק]</strong>. ניצור איתך קשר בעניין שיתוף פעולה אפשרי.</p><p style="margin:0;">נשמח לשמוע ממך בהקדם.</p></td></tr>` +
      btn('צור קשר') +
      signature()
    )
  },
];

export const BLANK_EMAIL = wrap(
  head('מייל חדש') +
  `<tr><td style="padding:32px 28px;color:${MUTED};font-size:16px;line-height:1.7;direction:rtl;text-align:right;"><p style="margin:0;">התחילו לעצב את המייל — גררו רכיבים מהפאנל ימינה.</p></td></tr>` +
  signature()
);