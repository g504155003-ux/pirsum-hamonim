import { base44 } from '@/api/base44Client';

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const GMAIL_CLIP_SIZE = 100 * 1024;
const DATA_IMAGE = /data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/gi;

async function readHtmlFile(file) {
  const buffer = await file.arrayBuffer();
  const utf8 = new TextDecoder('utf-8').decode(buffer);
  // קבצים ישנים בעברית נשמרים לעיתים בקידוד windows-1255
  return utf8.includes('\uFFFD') ? new TextDecoder('windows-1255').decode(buffer) : utf8;
}

// הסרת סקריפטים, שדות נסתרים וקוד שתוכנות סינון (כמו נטספארק) מוסיפות לקובץ בזמן ההורדה
export function cleanEmailHtml(source) {
  const doc = new DOMParser().parseFromString(source, 'text/html');
  doc.querySelectorAll('script, noscript, iframe, object, embed, input, base, meta[http-equiv="refresh" i], meta[name^="netspark" i]')
    .forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      const isHandler = /^on/i.test(attr.name);
      const isScriptUrl = /^\s*javascript:/i.test(attr.value);
      if (isHandler || isScriptUrl) el.removeAttribute(attr.name);
    });
  });
  return doc;
}

function findUnreachableImages(doc) {
  return [...doc.querySelectorAll('img')]
    .map((img) => img.getAttribute('src') || '')
    .filter((src) => !/^(https?:)?\/\//i.test(src) && !/^data:image\//i.test(src) && !src.startsWith('[['));
}

// תמונות שמוטמעות בתוך הקובץ אינן מוצגות ב-Gmail, לכן הן מועלות לאתר ומוחלפות בקישור
async function uploadEmbeddedImages(html) {
  const images = new Map();
  for (const [uri, mime, data] of html.matchAll(DATA_IMAGE)) images.set(uri, { mime, data });
  let result = html;
  let index = 0;
  for (const [uri, { mime, data }] of images) {
    index += 1;
    const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
    const extension = mime.split('/')[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg');
    const file = new File([bytes], `campaign-image-${index}.${extension}`, { type: mime });
    const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
    if (!file_url) throw new Error('העלאת התמונה נכשלה');
    result = result.split(uri).join(file_url);
  }
  return { html: result, imageCount: images.size };
}

export async function importCampaignHtml(file) {
  if (!/\.html?$/i.test(file.name)) throw new Error('יש לבחור קובץ מסוג HTML');
  if (file.size > MAX_FILE_SIZE) throw new Error('הקובץ גדול מדי (עד 15MB)');

  const doc = cleanEmailHtml(await readHtmlFile(file));
  if (!doc.body.textContent.trim() && !doc.body.querySelector('img')) throw new Error('הקובץ ריק');

  const warnings = [];
  const missing = findUnreachableImages(doc);
  if (missing.length) warnings.push(`${missing.length} תמונות בקובץ מפנות למחשב שלך ולא יוצגו לנמענים. יש לשמור אותן בתוך הקובץ או להעלות אותן לאתר.`);

  const title = doc.title.trim();
  const { html, imageCount } = await uploadEmbeddedImages(`<!DOCTYPE html>${doc.documentElement.outerHTML}`);
  if (new Blob([html]).size > GMAIL_CLIP_SIZE) warnings.push('המייל ארוך מאוד, ו-Gmail עלול לקצר אותו ולהסתיר את סופו.');
  return { html, title, imageCount, warnings };
}

// זהה ללוגיקה של base44/shared/rawCampaignHtml.ts, לצורך תצוגה מקדימה ומייל ניסיון
export function addUnsubscribeFooter(html, email) {
  const url = `https://pirsum-hamonim.com/unsubscribe?email=${encodeURIComponent(email)}`;
  if (html.includes('[[unsubscribe_url]]')) return html.replaceAll('[[unsubscribe_url]]', url);
  const footer = `<div dir="rtl" style="padding:18px 12px;text-align:center;font-family:Arial,sans-serif;font-size:13px;color:#64748b;"><a href="${url}" style="color:#475569;text-decoration:underline;">הסרה מרשימת התפוצה</a></div>`;
  const end = html.toLowerCase().lastIndexOf('</body>');
  return end === -1 ? html + footer : html.slice(0, end) + footer + html.slice(end);
}
