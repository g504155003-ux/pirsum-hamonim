/**
 * newsletterPdf.js
 * בניית קובץ PDF שבועי לניוזלטר המבצעים.
 * כל עמוד מורכב על Canvas (תמיכה מלאה בעברית/RTL) ומוכנס ל-jsPDF כתמונת עמוד מלא.
 * מבנה הקובץ: עמוד שער ← עמוד לכל מבצע ← עמודי עסקים חדשים ← עמוד שיווקי בסוף.
 */

import { jsPDF } from 'jspdf';
import { createBusinessUrl } from '@/components/business/businessSlug';

export const NEWSLETTER_SITE_URL = 'https://pirsum-hamonim.com';

const PAGE_W = 1240;
const PAGE_H = 1754;

const C = {
    navy: '#0f172a',
    navyLight: '#1e293b',
    teal: '#0d9488',
    tealDark: '#0f766e',
    tealSoft: '#ccfbf1',
    gold: '#c4a484',
    bg: '#f8f9fa',
    slate: '#64748b',
    slateLight: '#94a3b8',
    border: '#e2e8f0',
    white: '#ffffff',
    red: '#dc2626',
};

function newPage() {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    return { canvas, ctx };
}

function setFont(ctx, weight, size) {
    ctx.font = `${weight} ${size}px Assistant, Heebo, Rubik, sans-serif`;
    ctx.direction = 'rtl';
    ctx.textBaseline = 'alphabetic';
}

function drawText(ctx, text, x, y, opts = {}) {
    const { size = 32, weight = 400, color = C.navy, align = 'right', maxWidth } = opts;
    setFont(ctx, weight, size);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    let finalText = String(text ?? '');
    if (maxWidth && ctx.measureText(finalText).width > maxWidth) {
        while (finalText.length > 1 && ctx.measureText(finalText + '…').width > maxWidth) {
            finalText = finalText.slice(0, -1);
        }
        finalText += '…';
    }
    ctx.fillText(finalText, x, y);
}

function wrapText(ctx, text, maxWidth, maxLines = 99) {
    const words = String(text ?? '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (ctx.measureText(candidate).width > maxWidth && line) {
            lines.push(line);
            line = word;
            if (lines.length >= maxLines) return lines;
        } else {
            line = candidate;
        }
    }
    if (line && lines.length < maxLines) lines.push(line);
    if (lines.length >= maxLines && words.length) {
        // סימון קטיעה בעת חיתוך שורות
        return lines.slice(0, maxLines);
    }
    return lines;
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function loadImage(url) {
    return new Promise((resolve, reject) => {
        if (!url) { reject(new Error('no url')); return; }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('image failed'));
        img.src = url;
    });
}

/** לוגו מילולי של פרסום המונים — טקסט + נקודה טורקיז. מחזיר את רוחב הלוגו. */
function drawLogo(ctx, xRight, y, size, light = true) {
    setFont(ctx, 800, size);
    ctx.textAlign = 'right';
    ctx.fillStyle = light ? C.white : C.navy;
    const text = 'פרסום המונים';
    ctx.fillText(text, xRight, y);
    const w = ctx.measureText(text).width;
    ctx.beginPath();
    ctx.arc(xRight - w - size * 0.18, y - size * 0.32, size * 0.09, 0, Math.PI * 2);
    ctx.fillStyle = C.teal;
    ctx.fill();
    return w + size * 0.4;
}

/** תחתית כל עמוד: לוגו + קישור לאתר. */
function drawFooter(ctx) {
    ctx.fillStyle = C.white;
    ctx.fillRect(0, PAGE_H - 110, PAGE_W, 110);
    ctx.fillStyle = C.border;
    ctx.fillRect(60, PAGE_H - 110, PAGE_W - 120, 2);
    drawLogo(ctx, PAGE_W - 70, PAGE_H - 55, 34, false);
    drawText(ctx, 'pirsum-hamonim.com', 70, PAGE_H - 55, { size: 26, weight: 700, color: C.teal, align: 'left' });
}

/** תחתית כהה (עמוד שער) — לוגו + קישור. */
function drawDarkFooter(ctx) {
    drawLogo(ctx, PAGE_W - 80, PAGE_H - 90, 36, true);
    drawText(ctx, 'pirsum-hamonim.com', 80, PAGE_H - 90, { size: 28, weight: 700, color: C.tealSoft, align: 'left' });
}

/* ——— עמוד שער ——— */
function renderCover(ctx, config) {
    // רקע כהה
    ctx.fillStyle = C.navy;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // צורות טורקיז דקורטיביות
    ctx.fillStyle = C.navyLight;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(PAGE_W, 0);
    ctx.lineTo(PAGE_W, 330);
    ctx.quadraticCurveTo(PAGE_W * 0.55, 210, 0, 380);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = C.teal;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.quadraticCurveTo(PAGE_W * 0.5, 190, PAGE_W, 310);
    ctx.stroke();

    ctx.fillStyle = C.teal;
    ctx.beginPath();
    ctx.arc(140, PAGE_H - 320, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(13,148,136,0.25)';
    ctx.beginPath();
    ctx.arc(PAGE_W - 120, PAGE_H - 700, 60, 0, Math.PI * 2);
    ctx.fill();

    // לוגו במרכז העליון
    const logoW = (() => {
        setFont(ctx, 800, 64);
        return ctx.measureText('פרסום המונים').width;
    })();
    drawLogo(ctx, PAGE_W / 2 + logoW / 2 + 30, 200, 64, true);
    drawText(ctx, 'העסקים של הקהילה', PAGE_W / 2, 250, { size: 26, weight: 400, color: C.slateLight, align: 'center' });

    // תג גיליון
    setFont(ctx, 800, 30);
    const badgeText = `גיליון מספר ${config.issue_number}`;
    const badgeW = ctx.measureText(badgeText).width + 70;
    ctx.fillStyle = C.teal;
    roundRect(ctx, PAGE_W / 2 - badgeW / 2, 560, badgeW, 66, 33);
    ctx.fill();
    drawText(ctx, badgeText, PAGE_W / 2, 605, { size: 30, weight: 800, color: C.white, align: 'center' });

    // כותרת ראשית
    drawText(ctx, config.title || 'ניוזלטר המבצעים', PAGE_W / 2, 760, { size: 88, weight: 800, color: C.white, align: 'center' });
    drawText(ctx, '🔥', PAGE_W / 2, 880, { size: 70, weight: 400, color: C.white, align: 'center' });

    // כיתוב משנה
    if (config.subtitle) {
        drawText(ctx, config.subtitle, PAGE_W / 2, 1000, { size: 38, weight: 400, color: C.gold, align: 'center', maxWidth: PAGE_W - 220 });
    }

    // כיתוב תאריך
    if (config.date_text) {
        setFont(ctx, 700, 30);
        const dateW = ctx.measureText(config.date_text).width + 80;
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        roundRect(ctx, PAGE_W / 2 - dateW / 2, 1090, dateW, 70, 35);
        ctx.fill();
        drawText(ctx, config.date_text, PAGE_W / 2, 1137, { size: 30, weight: 700, color: C.white, align: 'center' });
    }

    drawDarkFooter(ctx);
}

/** תצוגה מקדימה של עמוד השער בלבד — מחזיר dataURL לתצוגה בעמוד הניהול. */
export function renderCoverPreviewDataUrl(config) {
    const { canvas, ctx } = newPage();
    renderCover(ctx, config);
    return canvas.toDataURL('image/jpeg', 0.9);
}

/* ——— עמוד מבצע ——— */
function renderPromoPage(ctx, business, img) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // כותרת עליונה
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, PAGE_W, 230);
    ctx.fillStyle = C.teal;
    ctx.fillRect(0, 226, PAGE_W, 6);

    drawText(ctx, business.name, PAGE_W - 70, 120, { size: 54, weight: 800, color: C.navy, maxWidth: PAGE_W - 300 });
    const cat = [business.main_category, ...(business.locations || []).slice(0, 2)].filter(Boolean).join(' · ');
    if (cat) {
        drawText(ctx, cat, PAGE_W - 70, 180, { size: 30, weight: 400, color: C.slate, maxWidth: PAGE_W - 300 });
    }
    // תג מבצע
    setFont(ctx, 800, 26);
    ctx.fillStyle = C.red;
    roundRect(ctx, 70, 70, 160, 56, 28);
    ctx.fill();
    drawText(ctx, 'מבצע!', 150, 107, { size: 26, weight: 800, color: C.white, align: 'center' });

    // תמונת המבצע
    const areaX = 90, areaY = 300, areaW = PAGE_W - 180, areaH = 1080;
    ctx.fillStyle = C.white;
    roundRect(ctx, areaX, areaY, areaW, areaH, 24);
    ctx.fill();
    ctx.strokeStyle = C.border;
    ctx.lineWidth = 3;
    roundRect(ctx, areaX, areaY, areaW, areaH, 24);
    ctx.stroke();

    if (img) {
        const ratio = Math.min(areaW / img.width, areaH / img.height);
        const w = img.width * ratio;
        const h = img.height * ratio;
        ctx.save();
        roundRect(ctx, areaX, areaY, areaW, areaH, 24);
        ctx.clip();
        ctx.drawImage(img, areaX + (areaW - w) / 2, areaY + (areaH - h) / 2, w, h);
        ctx.restore();
    } else {
        drawText(ctx, '🖼️', areaX + areaW / 2, areaY + areaH / 2 + 40, { size: 100, align: 'center' });
        drawText(ctx, 'תמונת המבצע לא זמינה', areaX + areaW / 2, areaY + areaH / 2 + 120, { size: 30, weight: 400, color: C.slateLight, align: 'center' });
    }

    // קישור לעסק
    drawText(ctx, '🔍 לצפייה בעסק, פרטים והמלצות באתר:', PAGE_W - 70, 1520, { size: 28, weight: 400, color: C.slate });
    drawText(ctx, 'pirsum-hamonim.com', PAGE_W - 70, 1580, { size: 32, weight: 800, color: C.teal });

    drawFooter(ctx);
}

/* ——— עמוד עסקים חדשים ——— */
function renderNewBusinessesPage(ctx, businesses, showHeading) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    if (showHeading) {
        drawText(ctx, '✨ עסקים חדשים שהצטרפו השבוע', PAGE_W / 2, 130, { size: 56, weight: 800, color: C.navy, align: 'center' });
    }

    const cols = 2;
    const marginX = 70;
    const gap = 40;
    const cardW = (PAGE_W - marginX * 2 - gap) / cols;
    const cardH = 380;
    const startY = 200;

    businesses.slice(0, 6).forEach((b, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        // RTL: הכרטיס הראשון בימין
        const x = PAGE_W - marginX - cardW - col * (cardW + gap);
        const y = startY + row * (cardH + 40);

        ctx.fillStyle = C.white;
        roundRect(ctx, x, y, cardW, cardH, 24);
        ctx.fill();
        ctx.strokeStyle = C.border;
        ctx.lineWidth = 3;
        roundRect(ctx, x, y, cardW, cardH, 24);
        ctx.stroke();

        ctx.fillStyle = C.tealSoft;
        roundRect(ctx, x, y, cardW, 12, 6);
        ctx.fill();

        const pad = 30;
        drawText(ctx, b.name, x + cardW - pad, y + 90, { size: 40, weight: 800, color: C.navy, maxWidth: cardW - pad * 2 });
        const cat = [b.main_category, ...(b.locations || []).slice(0, 1)].filter(Boolean).join(' · ');
        if (cat) drawText(ctx, cat, x + cardW - pad, y + 145, { size: 26, weight: 400, color: C.teal, maxWidth: cardW - pad * 2 });

        setFont(ctx, 400, 26);
        ctx.fillStyle = C.slate;
        const descLines = wrapText(ctx, b.description || 'עסק חדש בקהילת פרסום המונים', cardW - pad * 2, 3);
        descLines.forEach((line, li) => {
            ctx.textAlign = 'right';
            ctx.fillText(line, x + cardW - pad, y + 210 + li * 38);
        });

        drawText(ctx, 'לצפייה בעסק באתר: pirsum-hamonim.com', x + cardW - pad, y + cardH - 40, { size: 24, weight: 700, color: C.teal, maxWidth: cardW - pad * 2 });
    });

    drawFooter(ctx);
}

/* ——— עמוד שיווקי (מצורף אוטומטית בסוף כל גיליון) ——— */
function renderMarketingPage(ctx) {
    ctx.fillStyle = C.navy;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    drawText(ctx, 'למה כדאי להצטרף אלינו?', PAGE_W / 2, 160, { size: 64, weight: 800, color: C.white, align: 'center' });
    ctx.fillStyle = C.teal;
    ctx.fillRect(PAGE_W / 2 - 120, 200, 240, 6);

    // לבעלי העסקים
    const cardX = 90, cardW2 = PAGE_W - 180;
    ctx.fillStyle = C.white;
    roundRect(ctx, cardX, 280, cardW2, 620, 28);
    ctx.fill();

    drawText(ctx, '🏪 יש לכם עסק? הקהילה מחכה לכם', cardX + cardW2 - 50, 380, { size: 44, weight: 800, color: C.navy });

    const bizPoints = [
        'פרסום עסק בחינם — עמוד עסק מפואר עם תמונות, פרטים והמלצות מלקוחות',
        'חשיפה לאלפי גולשים מהקהילה שמחפשים בדיוק את השירות שאתם נותנים',
        'המלצות אמיתיות של לקוחות — הדלק שמניע עסקים לגדול',
        'המבצעים שלכם מגיעים ישירות למייל של כל מנויי הניוזלטר, כל שבוע',
    ];
    bizPoints.forEach((p, i) => {
        const y = 470 + i * 100;
        ctx.fillStyle = C.teal;
        ctx.beginPath();
        ctx.arc(cardX + cardW2 - 60, y - 10, 12, 0, Math.PI * 2);
        ctx.fill();
        setFont(ctx, 400, 30);
        ctx.fillStyle = C.slate;
        ctx.textAlign = 'right';
        const lines = wrapText(ctx, p, cardW2 - 160, 2);
        lines.forEach((line, li) => ctx.fillText(line, cardX + cardW2 - 100, y + li * 40));
    });

    // לצרכנים
    ctx.fillStyle = C.tealSoft;
    roundRect(ctx, cardX, 950, cardW2, 560, 28);
    ctx.fill();

    drawText(ctx, '🔍 מחפשים בעל מקצוע? חפשו בקהילה', cardX + cardW2 - 50, 1050, { size: 44, weight: 800, color: C.tealDark });

    const consumerPoints = [
        'עסקים שהומלצו על ידי אנשים כמוכם — לא פרסומות, אלא המלצות אמיתיות',
        'כל בעלי המקצוע במקום אחד — חיפוש מהיר לפי קטגוריה ואזור',
        'צפו בעמוד העסק, במבצעים ובשעות הפעילות לפני שאתם מתקשרים',
    ];
    consumerPoints.forEach((p, i) => {
        const y = 1130 + i * 100;
        ctx.fillStyle = C.tealDark;
        ctx.beginPath();
        ctx.arc(cardX + cardW2 - 60, y - 10, 12, 0, Math.PI * 2);
        ctx.fill();
        setFont(ctx, 400, 30);
        ctx.fillStyle = C.navy;
        ctx.textAlign = 'right';
        const lines = wrapText(ctx, p, cardW2 - 160, 2);
        lines.forEach((line, li) => ctx.fillText(line, cardX + cardW2 - 100, y + li * 40));
    });

    // קריאה לפעולה
    ctx.fillStyle = C.teal;
    roundRect(ctx, PAGE_W / 2 - 420, 1580, 840, 110, 55);
    ctx.fill();
    drawText(ctx, 'פרסם עסק בחינם • pirsum-hamonim.com', PAGE_W / 2, 1650, { size: 38, weight: 800, color: C.white, align: 'center' });

    drawDarkFooter(ctx);
}

/* ——— הרכבת ה-PDF ——— */

/**
 * בונה את קובץ ה-PDF של הגיליון.
 * @param {Object} config — {issue_number, date_text, title, subtitle}
 * @param {Array} promos — עסקים עם מבצע פעיל שהועלה בשבוע האחרון
 * @param {Array} newBusinesses — עסקים חדשים שאושרו בשבוע האחרון
 * @returns {Promise<{doc: jsPDF, contentList: Array}>}
 */
export async function buildNewsletterPdf({ config, promos = [], newBusinesses = [] }) {
    const pages = [];

    // עמוד שער
    {
        const { canvas, ctx } = newPage();
        renderCover(ctx, config);
        pages.push({ canvas, links: [{ x: 80, y: PAGE_H - 130, w: 400, h: 90, url: NEWSLETTER_SITE_URL }] });
    }

    // עמוד לכל מבצע
    for (const b of promos) {
        const img = await loadImage(b.temporary_image_url).catch(() => null);
        const { canvas, ctx } = newPage();
        renderPromoPage(ctx, b, img);
        const url = NEWSLETTER_SITE_URL + createBusinessUrl(b.id, b.name);
        pages.push({
            canvas,
            links: [
                { x: 70, y: PAGE_H - 135, w: 350, h: 90, url: NEWSLETTER_SITE_URL },
                { x: PAGE_W - 620, y: 1480, w: 550, h: 120, url },
            ],
        });
    }

    // עמודי עסקים חדשים — 6 כרטיסים בעמוד
    const cols = 2;
    for (let i = 0; i < newBusinesses.length; i += 6) {
        const { canvas, ctx } = newPage();
        renderNewBusinessesPage(ctx, newBusinesses.slice(i, i + 6), i === 0);
        const links = newBusinesses.slice(i, i + 6).map((b, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const marginX = 70, gap = 40;
            const cardW = (PAGE_W - marginX * 2 - gap) / cols;
            const x = PAGE_W - marginX - cardW - col * (cardW + gap);
            const y = 200 + row * 420;
            return { x, y: y + 300, w: cardW, h: 70, url: NEWSLETTER_SITE_URL + createBusinessUrl(b.id, b.name) };
        });
        pages.push({ canvas, links });
    }

    // עמוד שיווקי בסוף
    {
        const { canvas, ctx } = newPage();
        renderMarketingPage(ctx);
        pages.push({ canvas, links: [{ x: PAGE_W / 2 - 420, y: 1580, w: 840, h: 110, url: NEWSLETTER_SITE_URL }] });
    }

    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [PAGE_W, PAGE_H],
        compress: true,
    });

    pages.forEach((p, idx) => {
        if (idx > 0) doc.addPage([PAGE_W, PAGE_H], 'portrait');
        const imgData = p.canvas.toDataURL('image/jpeg', 0.82);
        doc.addImage(imgData, 'JPEG', 0, 0, PAGE_W, PAGE_H);
        (p.links || []).forEach(l => doc.link(l.x, l.y, l.w, l.h, { url: l.url }));
    });

    const contentList = [
        ...promos.map(b => ({ business_id: b.id, name: b.name, url: createBusinessUrl(b.id, b.name), type: 'promo' })),
        ...newBusinesses.map(b => ({ business_id: b.id, name: b.name, url: createBusinessUrl(b.id, b.name), type: 'new' })),
    ];

    return { doc, contentList };
}