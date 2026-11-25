// מ'חדש email design system (24.11.2026) — one shell + small building blocks for every system email.
// Table-based, inline styles only (Gmail/Outlook safe), RTL. Brand: blue #11457a, yellow #fbc403, green #4fbf26, cream #fdf8ec.
// Usage: emailShell({ title, preheader, body: [kicker('...'), h1('...'), p('...'), button(url, '...')].join('') })

export const C = {
    blue: '#11457a',
    blueDark: '#0d3761',
    yellow: '#fbc403',
    yellowSoft: '#fef3cd',
    green: '#4fbf26',
    greenDark: '#2f7d14',
    greenSoft: '#e8f6e1',
    cream: '#fdf8ec',
    surface: '#f4f7fb',
    ink: '#11457a',
    text: '#2b3f55',
    muted: '#5b7593',
    faint: '#9fb2c8',
    line: '#e3eaf2',
    danger: '#c0392b',
    dangerSoft: '#fdecec',
};

const FONT = `'Heebo','Assistant',Arial,sans-serif`;
const SITE = 'https://pirsum-hamonim.com';

/** The real logo (PNG: email clients do not show SVG). Source file: public/ds/logo-mchadash.png, 796×220 */
export const LOGO_URL = 'https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/7bf37ce916d0c252dd0ddebb3cf69e96_mchadash-logo.png';
export function logo(width = 140): string {
    return `<img src="${LOGO_URL}" alt="מ׳חדש" width="${width}" height="${Math.round(width * 220 / 796)}" style="display:inline-block;border:0;width:${width}px;height:auto;max-width:100%;font-family:${FONT};font-size:24px;font-weight:900;color:${C.blue};" />`;
}

/** Small label above a title */
export function kicker(text: string): string {
    return `<p style="margin:0 0 10px;font-family:${FONT};font-size:13px;font-weight:700;color:${C.muted};letter-spacing:0.3px;">${text}</p>`;
}

/** Main title; `highlight` (optional) is drawn on a yellow marker like the site's headings */
export function h1(text: string, highlight?: string): string {
    const hl = highlight ? ` <span style="background:${C.yellow};color:${C.blue};padding:0 8px;border-radius:6px;">${highlight}</span>` : '';
    return `<h1 style="margin:0 0 16px;font-family:${FONT};font-size:26px;line-height:1.3;font-weight:900;color:${C.blue};">${text}${hl}</h1>`;
}

export function h2(text: string): string {
    return `<h2 style="margin:28px 0 10px;font-family:${FONT};font-size:19px;line-height:1.35;font-weight:800;color:${C.blue};">${text}</h2>`;
}

export function p(html: string, opts: { muted?: boolean; small?: boolean; center?: boolean } = {}): string {
    const size = opts.small ? 13 : 16;
    return `<p style="margin:0 0 14px;font-family:${FONT};font-size:${size}px;line-height:1.7;color:${opts.muted ? C.muted : C.text};${opts.center ? 'text-align:center;' : ''}">${html}</p>`;
}

/** Bulleted list with yellow dots */
export function list(items: string[]): string {
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 16px;width:100%;">${items.map((it) => `
<tr><td valign="top" style="width:18px;padding:9px 0 0;"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${C.yellow};"></span></td>
<td style="padding:2px 0 6px;font-family:${FONT};font-size:15.5px;line-height:1.65;color:${C.text};">${it}</td></tr>`).join('')}</table>`;
}

/** Numbered steps (blue circles) */
export function steps(items: string[]): string {
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 16px;width:100%;">${items.map((it, i) => `
<tr><td valign="top" style="width:34px;padding:2px 0 10px;"><span style="display:inline-block;width:24px;height:24px;line-height:24px;border-radius:50%;background:${C.blue};color:#ffffff;text-align:center;font-family:${FONT};font-size:12px;font-weight:700;">${i + 1}</span></td>
<td style="padding:3px 0 10px;font-family:${FONT};font-size:15.5px;line-height:1.6;color:${C.text};">${it}</td></tr>`).join('')}</table>`;
}

/** Call-to-action button. variant: 'yellow' (main) | 'blue' | 'green' | 'outline' */
export function button(url: string, label: string, variant: 'yellow' | 'blue' | 'green' | 'outline' = 'yellow', align: 'center' | 'right' = 'center'): string {
    const v = {
        yellow: { bg: C.yellow, fg: C.blue, border: C.yellow },
        blue: { bg: C.blue, fg: '#ffffff', border: C.blue },
        green: { bg: C.green, fg: '#ffffff', border: C.green },
        outline: { bg: '#ffffff', fg: C.blue, border: '#c9d6e4' },
    }[variant];
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${align}" style="margin:24px ${align === 'center' ? 'auto' : '0'} 24px;"><tr><td style="border-radius:999px;background:${v.bg};border:1px solid ${v.border};">
<a href="${url}" target="_blank" style="display:inline-block;padding:15px 34px;font-family:${FONT};font-size:16px;font-weight:800;color:${v.fg};text-decoration:none;border-radius:999px;">${label}</a></td></tr></table>`;
}

/** "If the button doesn't work" line with the raw link */
export function fallbackLink(url: string): string {
    return `<p style="margin:-8px 0 18px;font-family:${FONT};font-size:12.5px;line-height:1.6;color:${C.faint};text-align:center;">אם הכפתור לא עובד, אפשר להעתיק את הקישור לדפדפן:<br><a href="${url}" target="_blank" style="color:${C.blue};word-break:break-all;">${url}</a></p>`;
}

/** Soft yellow notice (tips, warnings) — same look as the site's ds-notice. tone: 'yellow' | 'green' | 'red' | 'blue' */
export function notice(html: string, title?: string, tone: 'yellow' | 'green' | 'red' | 'blue' = 'yellow'): string {
    const t = {
        yellow: { bg: '#fffbeb', border: 'rgba(251,196,3,0.55)', fg: '#7a5a00' },
        green: { bg: C.greenSoft, border: '#bfe5ad', fg: C.greenDark },
        red: { bg: C.dangerSoft, border: '#f3c4c0', fg: C.danger },
        blue: { bg: C.surface, border: C.line, fg: C.blue },
    }[tone];
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:8px 0 18px;"><tr><td style="background:${t.bg};border:1px solid ${t.border};border-radius:14px;padding:14px 18px;font-family:${FONT};font-size:14.5px;line-height:1.65;color:${t.fg};">
${title ? `<div style="font-weight:800;margin:0 0 4px;">${title}</div>` : ''}${html}</td></tr></table>`;
}

/** Key/value box (order details, stats). rows: [label, value][] */
export function infoBox(rows: [string, string][], title?: string): string {
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:8px 0 18px;background:${C.surface};border-radius:14px;"><tr><td style="padding:16px 20px;">
${title ? `<div style="font-family:${FONT};font-size:14px;font-weight:800;color:${C.blue};margin:0 0 8px;">${title}</div>` : ''}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;">${rows.map(([k, v]) => `
<tr><td style="padding:5px 0;font-family:${FONT};font-size:14.5px;color:${C.muted};">${k}</td><td style="padding:5px 0;font-family:${FONT};font-size:14.5px;font-weight:700;color:${C.blue};text-align:left;">${v}</td></tr>`).join('')}</table></td></tr></table>`;
}

/** Big figures in a row (e.g. monthly summary). items: [value, label][] */
export function stats(items: [string | number, string][]): string {
    const w = Math.floor(100 / Math.max(1, items.length));
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:8px 0 20px;background:${C.cream};border-radius:16px;"><tr>${items.map(([v, l], i) => `
<td width="${w}%" style="padding:18px 10px;text-align:center;${i ? `border-right:1px solid ${C.line};` : ''}">
<div style="font-family:${FONT};font-size:30px;font-weight:900;line-height:1;color:${C.blue};">${v}</div>
<div style="font-family:${FONT};font-size:12.5px;font-weight:700;color:${C.muted};margin-top:6px;">${l}</div></td>`).join('')}</tr></table>`;
}

/** A card for a business/item inside an email (image optional) */
export function card(html: string, opts: { image?: string; href?: string } = {}): string {
    const img = opts.image ? `<tr><td><img src="${opts.image}" alt="" width="100%" style="display:block;width:100%;height:auto;border-radius:14px 14px 0 0;"></td></tr>` : '';
    const inner = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 14px;border:1px solid ${C.line};border-radius:14px;background:#ffffff;">${img}<tr><td style="padding:16px 18px;font-family:${FONT};font-size:15px;line-height:1.6;color:${C.text};">${html}</td></tr></table>`;
    return opts.href ? `<a href="${opts.href}" target="_blank" style="text-decoration:none;color:inherit;display:block;">${inner}</a>` : inner;
}

export function divider(): string {
    return `<div style="height:1px;background:${C.line};margin:24px 0;line-height:1px;font-size:1px;">&nbsp;</div>`;
}

/** Sign-off */
export function signature(text = 'בברכה,<br>צוות מ׳חדש'): string {
    return `<p style="margin:24px 0 0;font-family:${FONT};font-size:15px;line-height:1.6;color:${C.muted};">${text}</p>`;
}

export interface ShellOptions {
    title: string;            // <title> and accessibility
    body: string;             // inner HTML built from the blocks above
    preheader?: string;       // hidden preview text in the inbox
    unsubscribeUrl?: string;  // shows "הסרה מרשימת התפוצה" when given
    footerNote?: string;      // extra line in the footer
    hideAutomatedMessage?: boolean;
}

/** The full email document */
export function emailShell({ title, body, preheader, unsubscribeUrl, footerNote, hideAutomatedMessage }: ShellOptions): string {
    const year = new Date().getFullYear();
    return `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="x-apple-disable-message-reformatting">
<title>${title}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800;900&display=swap');
body{margin:0;padding:0;background:${C.cream};}
a{color:${C.blue};}
@media (max-width:620px){ .m-pad{padding:28px 22px !important;} .m-h1 h1{font-size:23px !important;} }
</style>
</head>
<body style="margin:0;padding:0;background:${C.cream};">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.cream};">
<tr><td align="center" style="padding:28px 12px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="width:100%;max-width:600px;">
    <tr><td style="padding:0 6px 16px;text-align:right;"><a href="${SITE}" target="_blank" style="text-decoration:none;">${logo()}</a></td></tr>
    <tr><td style="background:#ffffff;border-radius:22px;overflow:hidden;box-shadow:0 8px 28px rgba(17,69,122,0.08);">
      <div style="height:6px;line-height:6px;font-size:6px;background:${C.yellow};">&nbsp;</div>
      <div class="m-pad m-h1" style="padding:36px 36px 32px;direction:rtl;text-align:right;font-family:${FONT};">
${body}
      </div>
    </td></tr>
    <tr><td style="padding:20px 10px 0;text-align:center;font-family:${FONT};font-size:12.5px;line-height:1.7;color:${C.faint};">
      ${footerNote ? `<div style="margin:0 0 6px;">${footerNote}</div>` : ''}
      ${!hideAutomatedMessage ? `<div>הודעה זו נשלחה ממערכת מ׳חדש · פלטפורמת פרסום וגילוי עסקים לציבור החרדי</div>` : ''}
      ${unsubscribeUrl ? `<div style="margin-top:6px;"><a href="${unsubscribeUrl}" style="color:${C.muted};text-decoration:underline;">הסרה מרשימת התפוצה</a></div>` : ''}
      <div style="margin-top:6px;">© ${year} מ׳חדש</div>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}
