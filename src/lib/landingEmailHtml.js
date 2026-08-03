// המרת קונפיגורציית דף נחיתה ל-HTML תואם מיילים (טבלאות בלבד),
// בהתאמה מלאה לעיצוב דף הנחיתה: צבעים, פונטים, גדלים, ריווח ויישור.
// כל התוכן עטוף בקישור לדף הנחיתה — לחיצה בכל מקום (כולל שדות הטופס) פותחת את הדף המלא.

const PADDING = { none: '0 0', small: '16px 24px', medium: '32px 32px', large: '48px 48px', xlarge: '80px 48px' };
const MIN_HEIGHT = { auto: '', small: 'min-height:200px;', medium: 'min-height:340px;', large: 'min-height:440px;', full: 'min-height:520px;' };

const esc = (v) => String(v ?? '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ff = (s) => (s.font_family || "'Assistant', Arial, sans-serif").replace(/sans-serif|serif|cursive/, (m) => `Arial, ${m}`);
const fs = (s, mult = 1) => `${Math.round((parseFloat(s.font_size) || 16) * mult)}px`;

function section(s = {}, inner, extraCellStyle = '') {
  const align = s.align || 'center';
  return `<tr><td align="${align}" style="background-color:${s.bg_color || '#ffffff'};padding:${PADDING[s.padding] || PADDING.medium};${MIN_HEIGHT[s.height] || ''}color:${s.text_color || '#1e293b'};font-family:${ff(s)};font-size:${fs(s)};text-align:${align};direction:rtl;${extraCellStyle}">${inner}</td></tr>`;
}

const heading = (text, s, mult = 2, mb = '32px') =>
  text ? `<h2 style="margin:0 0 ${mb} 0;font-size:${fs(s, mult)};font-weight:900;color:${s.text_color || '#1e293b'};font-family:${ff(s)};">${esc(text)}</h2>` : '';

const button = (text, s) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${s.align === 'right' ? 'right' : s.align === 'left' ? 'left' : 'center'}" style="margin-top:8px;">
  <tr><td style="background-color:${s.button_color || '#0d9488'};border-radius:12px;padding:16px 32px;">
    <span style="color:${s.button_text_color || s.text_color || '#ffffff'};font-weight:700;font-size:${fs(s, 1.1)};font-family:${ff(s)};">${esc(text)}</span>
  </td></tr>
</table>`;

const image = (url, extra = '') =>
  url ? `<img src="${url}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;margin:0 auto;border:0;${extra}" />` : '';

const stars = (rating) =>
  [1, 2, 3, 4, 5].map((i) => `<span style="color:${i <= rating ? '#fbbf24' : '#cbd5e1'};font-size:16px;">★</span>`).join('');

// שדה טופס "מדומה" — נראה כמו input אמיתי, לחיצה עליו פותחת את דף הנחיתה
const fakeInput = (label, s, height = '46px') => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px;">
  <tr><td style="background-color:#ffffff;border:1px solid #cbd5e1;border-radius:12px;padding:0 16px;height:${height};line-height:${height};color:#94a3b8;font-size:${fs(s)};font-family:${ff(s)};text-align:right;">${esc(label)}</td></tr>
</table>`;

function renderBlock(block, ctx) {
  const { type, props: p = {}, style: s = {} } = block || {};

  switch (type) {
    case 'hero': {
      const inner = `
        <h1 style="margin:0 0 16px 0;font-size:${fs(s, 2.5)};font-weight:900;color:${s.text_color || '#ffffff'};font-family:${ff(s)};">${esc(p.title)}</h1>
        ${p.subtitle ? `<p style="margin:0 0 32px 0;font-size:${fs(s, 1.15)};opacity:0.9;color:${s.text_color || '#ffffff'};">${esc(p.subtitle)}</p>` : ''}
        ${p.button_text ? button(p.button_text, s) : ''}`;
      if (p.bg_image) {
        return `<tr><td style="padding:0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" background="${p.bg_image}" style="background-color:${s.bg_color || '#0f172a'};background-image:url('${p.bg_image}');background-size:cover;background-position:center;">
            <tr><td align="${s.align || 'center'}" style="background-color:rgba(0,0,0,0.5);padding:${PADDING[s.padding] || PADDING.large};text-align:${s.align || 'center'};font-family:${ff(s)};direction:rtl;">${inner}</td></tr>
          </table></td></tr>`;
      }
      return section(s, inner);
    }

    case 'text':
      return section(s, `<div style="font-size:${fs(s)};font-weight:${s.font_weight || '400'};line-height:1.7;color:${s.text_color || '#1e293b'};">${p.content || ''}</div>`);

    case 'image':
      return section(s, image(p.image_url, p.rounded !== false ? 'border-radius:16px;' : ''));

    case 'gallery': {
      const images = p.images || [];
      if (!images.length) return '';
      const cols = images.length === 1 ? 1 : (p.columns === 2 ? 2 : p.columns === 4 ? 2 : 3);
      const width = Math.floor(100 / cols);
      const rows = [];
      for (let i = 0; i < images.length; i += cols) {
        const cells = images
          .slice(i, i + cols)
          .map((u) => `<td width="${width}%" style="padding:6px;"><img src="${u}" alt="" style="width:100%;height:auto;border-radius:12px;display:block;border:0;" /></td>`)
          .join('');
        rows.push(`<tr>${cells}</tr>`);
      }
      return section(s, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.join('')}</table>`);
    }

    case 'features': {
      const items = p.items || [];
      const cols = p.columns === 1 ? 1 : p.columns === 2 ? 2 : 3;
      const width = Math.floor(100 / cols);
      const cell = (it) => `
        <td width="${width}%" valign="top" style="padding:12px;text-align:center;">
          ${it.icon_mode === 'stock_image' && it.icon_image
            ? `<img src="${it.icon_image}" alt="" style="max-width:100%;height:auto;border-radius:12px;display:block;margin:0 auto 12px auto;border:0;" />`
            : `<div style="font-size:${fs(s, 2)};line-height:1;margin-bottom:12px;color:${s.icon_color || s.text_color || '#1e293b'};">${esc(it.icon || '⭐')}</div>`}
          <div style="font-size:${fs(s, 1.3)};font-weight:700;margin-bottom:8px;color:${s.text_color || '#1e293b'};">${esc(it.title)}</div>
          ${it.desc ? `<div style="font-size:${fs(s)};opacity:0.8;color:${s.text_color || '#1e293b'};">${esc(it.desc)}</div>` : ''}
        </td>`;
      const rows = [];
      for (let i = 0; i < items.length; i += cols) rows.push(`<tr>${items.slice(i, i + cols).map(cell).join('')}</tr>`);
      return section(s, `${heading(p.title, s)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.join('')}</table>`);
    }

    case 'cta':
      return section(s, `
        ${heading(p.title, s, 2, '16px')}
        ${p.subtitle ? `<p style="margin:0 0 32px 0;font-size:${fs(s, 1.15)};opacity:0.9;color:${s.text_color || '#ffffff'};">${esc(p.subtitle)}</p>` : ''}
        ${p.button_text ? button(p.button_text, s) : ''}`);

    case 'contact': {
      const biz = ctx.business || {};
      const phones = biz.phone_numbers || [];
      const addr = biz.addresses?.[0];
      const addrStr = addr ? [addr.address, addr.city, addr.street, addr.number].filter(Boolean).join(', ') : (biz.locations || []).join(', ');
      const line = (icon, text) => `<div style="margin:0 0 12px 0;font-size:${fs(s, 1.05)};color:${s.text_color || '#ffffff'};">${icon} ${esc(text)}</div>`;
      let items = '';
      if (p.show_phone) items += phones.map((ph) => line('📞', ph.number)).join('');
      if (p.show_whatsapp && phones.some((ph) => ph.has_whatsapp)) items += line('💬', 'WhatsApp');
      if (p.show_address && addrStr) items += line('📍', addrStr);
      if (p.show_hours && biz.opening_hours) items += line('🕒', 'שעות פתיחה');
      return section(s, `${heading(p.title, s)}${items}`);
    }

    case 'contact_form':
      return section(s, `
        ${heading(p.title, s, 2, '8px')}
        ${p.subtitle ? `<p style="margin:0 0 24px 0;font-size:${fs(s, 1.1)};opacity:0.8;color:${s.text_color || '#1e293b'};">${esc(p.subtitle)}</p>` : ''}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;margin:0 auto;">
          <tr><td>
            ${fakeInput(p.name_label || 'שם מלא', s)}
            ${p.show_phone ? fakeInput(p.phone_label || 'טלפון', s) : ''}
            ${fakeInput(p.email_label || 'אימייל', s)}
            ${fakeInput(p.message_label || 'הודעה', s, '92px')}
            ${button(p.button_text || 'שלח', { ...s, align: 'center' })}
          </td></tr>
        </table>`);

    case 'recommendations': {
      const recs = (ctx.recommendations || []).slice(0, p.max_display || 6);
      if (!recs.length) return '';
      const cols = recs.length === 1 ? 1 : 2;
      const width = Math.floor(100 / cols);
      const card = (rec) => `
        <td width="${width}%" valign="top" style="padding:8px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff;border:1px solid rgba(203,213,225,0.6);border-radius:16px;">
            <tr><td style="padding:20px;text-align:right;">
              ${p.show_rating && rec.rating ? `<div style="margin-bottom:12px;">${stars(rec.rating)}</div>` : ''}
              <div style="font-size:${fs(s)};line-height:1.6;opacity:0.9;color:${s.text_color || '#1e293b'};margin-bottom:12px;">${esc(rec.comment)}</div>
              ${p.show_name && rec.display_name ? `<div style="font-weight:700;color:${s.text_color || '#1e293b'};">— ${esc(rec.display_name)}</div>` : ''}
            </td></tr>
          </table>
        </td>`;
      const rows = [];
      for (let i = 0; i < recs.length; i += cols) rows.push(`<tr>${recs.slice(i, i + cols).map(card).join('')}</tr>`);
      return section(s, `${heading(p.title, s)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.join('')}</table>`);
    }

    case 'icon': {
      const size = parseInt(s.icon_size) || 48;
      if (p.mode === 'stock_image' && p.image_url) {
        return section(s, `<img src="${p.image_url}" alt="" style="height:${size * 3}px;width:auto;max-width:100%;border-radius:16px;display:block;margin:0 auto;border:0;" />`);
      }
      return section(s, `<div style="font-size:${size}px;line-height:1;color:${s.icon_color || '#0d9488'};">${esc(p.emoji || '⭐')}</div>`);
    }

    case 'countdown': {
      let units = null;
      if (p.end_date) {
        const diff = new Date(p.end_date).getTime() - Date.now();
        if (diff > 0) {
          units = [
            { label: 'שניות', value: Math.floor((diff % 60000) / 1000) },
            { label: 'דקות', value: Math.floor((diff % 3600000) / 60000) },
            { label: 'שעות', value: Math.floor((diff % 86400000) / 3600000) },
            { label: 'ימים', value: Math.floor(diff / 86400000) },
          ];
        }
      }
      const body = units
        ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>${units
            .map(
              (u) => `<td style="padding:0 6px;text-align:center;">
                <div style="background-color:${s.accent_color || '#fbbf24'};color:${s.bg_color || '#0f172a'};border-radius:16px;padding:14px 20px;font-size:36px;font-weight:900;min-width:70px;">${String(u.value).padStart(2, '0')}</div>
                <div style="font-size:13px;margin-top:8px;opacity:0.8;color:${s.text_color || '#ffffff'};">${u.label}</div>
              </td>`
            )
            .join('')}</tr></table>`
        : `<div style="font-size:28px;font-weight:700;padding:32px 0;color:${s.accent_color || '#fbbf24'};">${esc(p.expired_message || 'פג תוקף המבצע!')}</div>`;
      return section(s, `${heading(p.title, s, 1.5, '24px')}${body}`);
    }

    case 'faq': {
      const items = (p.items || [])
        .map(
          (it) => `
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;margin-bottom:12px;">
            <tr><td style="padding:16px 20px;text-align:right;">
              <div style="font-size:${fs(s, 1.15)};font-weight:700;color:${s.text_color || '#1e293b'};">${esc(it.question)}</div>
              <div style="font-size:${fs(s)};opacity:0.8;line-height:1.6;margin-top:6px;color:${s.text_color || '#1e293b'};">${esc(it.answer)}</div>
            </td></tr>
          </table>`
        )
        .join('');
      return section(s, `${heading(p.title, s)}${items}`);
    }

    case 'spacer':
      return `<tr><td style="background-color:${s.bg_color || '#ffffff'};${MIN_HEIGHT[s.height] || 'min-height:100px;'}height:100px;line-height:100px;">&nbsp;</td></tr>`;

    default:
      return '';
  }
}

/**
 * מחזיר HTML של דף הנחיתה לשליחה במייל.
 * config  — קונפיגורציית הדף ({ blocks: [...] }) או JSON string
 * linkUrl — כתובת דף הנחיתה המלא
 * ctx     — { business, recommendations } לצורך בלוקי פרטי קשר והמלצות
 */
export function renderLandingPageEmailHtml(config, linkUrl, ctx = {}) {
  const parsed = typeof config === 'string' ? JSON.parse(config) : config;
  const blocks = parsed?.blocks || [];
  if (!blocks.length) return '';

  const rows = blocks.map((b) => renderBlock(b, ctx)).join('');

  return `
<a href="${linkUrl}" style="text-decoration:none;color:inherit;display:block;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;border-radius:16px;overflow:hidden;max-width:600px;margin:0 auto;">
    ${rows}
  </table>
</a>
<p style="text-align:center;font-size:14px;color:#64748b;margin:22px 0 0 0;">
  <a href="${linkUrl}" style="color:#0d9488;font-weight:700;text-decoration:none;">👉 לצפייה בדף המלא ולהשארת פרטים לחצו כאן</a>
</p>`;
}