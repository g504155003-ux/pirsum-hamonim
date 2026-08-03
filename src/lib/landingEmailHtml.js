// המרת קונפיגורציית דף נחיתה ל-HTML תואם מיילים (טבלאות בלבד, ללא JS/Flex).
// כל הבלוקים נעטפים בקישור לדף הנחיתה — לחיצה בכל מקום פותחת את הדף המלא.

const PAD = { none: '0', small: '16px', medium: '28px', large: '44px', xlarge: '64px' };

const esc = (v) => String(v ?? '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function wrap(style, inner) {
  const bg = style?.bg_color || '#ffffff';
  const pad = PAD[style?.padding] || '28px';
  const align = style?.align || 'center';
  const color = style?.text_color || '#1e293b';
  const font = style?.font_family || "'Assistant', Arial, sans-serif";
  return `<tr><td style="background-color:${bg};padding:${pad} 20px;text-align:${align};color:${color};font-family:${font};direction:rtl;">${inner}</td></tr>`;
}

const button = (text, style) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:18px auto 0 auto;">
  <tr><td style="background-color:${style?.button_color || '#0d9488'};border-radius:50px;">
    <span style="display:inline-block;padding:13px 30px;color:${style?.button_text_color || '#ffffff'};font-weight:700;font-size:17px;">${esc(text)}</span>
  </td></tr>
</table>`;

const img = (url, extra = '') =>
  url ? `<img src="${url}" alt="" style="max-width:100%;border-radius:12px;display:block;margin:0 auto;${extra}" />` : '';

function renderBlock(block) {
  const { type, props = {}, style = {} } = block || {};
  const title = props.title ? `<h2 style="margin:0 0 12px 0;font-size:26px;font-weight:800;color:inherit;">${esc(props.title)}</h2>` : '';

  switch (type) {
    case 'hero':
      return wrap(style, `
        ${img(props.bg_image, 'max-height:280px;object-fit:cover;margin-bottom:20px;')}
        <h1 style="margin:0 0 10px 0;font-size:30px;font-weight:800;color:inherit;">${esc(props.title)}</h1>
        ${props.subtitle ? `<p style="margin:0;font-size:17px;opacity:0.9;">${esc(props.subtitle)}</p>` : ''}
        ${props.button_text ? button(props.button_text, style) : ''}
      `);

    case 'text':
      return wrap(style, `<div style="font-size:${style.font_size || '18px'};font-weight:${style.font_weight || '400'};line-height:1.7;">${props.content || ''}</div>`);

    case 'image':
      return wrap(style, img(props.image_url));

    case 'gallery': {
      const images = (props.images || []).slice(0, 6);
      if (!images.length) return '';
      const cells = images
        .map((u) => `<td width="50%" style="padding:6px;">${img(u, 'max-height:180px;object-fit:cover;')}</td>`)
        .join('');
      const rows = [];
      const arr = images.map((u) => `<td width="50%" style="padding:6px;">${img(u, 'max-height:180px;object-fit:cover;')}</td>`);
      for (let i = 0; i < arr.length; i += 2) rows.push(`<tr>${arr.slice(i, i + 2).join('')}</tr>`);
      return wrap(style, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.join('') || `<tr>${cells}</tr>`}</table>`);
    }

    case 'features': {
      const items = (props.items || [])
        .map(
          (it) => `
          <tr><td style="padding:10px 0;border-bottom:1px solid rgba(0,0,0,0.06);">
            <span style="font-size:20px;">${esc(it.icon || '✓')}</span>
            <strong style="font-size:17px;margin-right:8px;">${esc(it.title)}</strong>
            ${it.desc ? `<div style="font-size:15px;opacity:0.85;margin-top:4px;">${esc(it.desc)}</div>` : ''}
          </td></tr>`
        )
        .join('');
      return wrap(style, `${title}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${items}</table>`);
    }

    case 'cta':
      return wrap(style, `
        ${title}
        ${props.subtitle ? `<p style="margin:0;font-size:17px;">${esc(props.subtitle)}</p>` : ''}
        ${button(props.button_text || 'צרו קשר', style)}
      `);

    case 'contact':
      return wrap(style, `${title}<p style="margin:0;font-size:16px;">${esc(props.subtitle || 'לפרטים נוספים ויצירת קשר — לחצו כאן')}</p>`);

    case 'contact_form':
      return wrap(style, `
        ${title}
        ${props.subtitle ? `<p style="margin:0 0 6px 0;font-size:16px;">${esc(props.subtitle)}</p>` : ''}
        ${button(props.button_text || 'השאירו פרטים', style)}
      `);

    case 'recommendations':
      return wrap(style, `${title}<p style="margin:0;font-size:16px;">⭐ לצפייה בהמלצות הלקוחות — לחצו כאן</p>`);

    case 'icon':
      return wrap(style, props.mode === 'image' && props.image_url
        ? img(props.image_url, 'max-width:120px;')
        : `<div style="font-size:${style.icon_size || 48}px;color:${style.icon_color || '#0d9488'};">${esc(props.emoji || '★')}</div>`);

    case 'countdown':
      return wrap(style, `${title}<div style="font-size:20px;font-weight:800;color:${style.accent_color || '#fbbf24'};">${esc(props.end_date ? 'לצפייה בזמן שנותר — לחצו כאן' : props.expired_message || '')}</div>`);

    case 'faq': {
      const items = (props.items || [])
        .map(
          (it) => `
          <tr><td style="padding:10px 0;border-bottom:1px solid rgba(0,0,0,0.06);">
            <strong style="font-size:16px;">${esc(it.question)}</strong>
            <div style="font-size:15px;opacity:0.85;margin-top:4px;">${esc(it.answer)}</div>
          </td></tr>`
        )
        .join('');
      return wrap(style, `${title}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${items}</table>`);
    }

    case 'spacer':
      return wrap(style, '&nbsp;');

    default:
      return '';
  }
}

/**
 * מחזיר HTML של דף הנחיתה לשליחה במייל.
 * config — האובייקט/JSON של דף הנחיתה ({ blocks: [...] })
 * linkUrl — כתובת דף הנחיתה המלא (כל התוכן עטוף בקישור אליה)
 */
export function renderLandingPageEmailHtml(config, linkUrl) {
  const parsed = typeof config === 'string' ? JSON.parse(config) : config;
  const blocks = parsed?.blocks || [];
  if (!blocks.length) return '';

  const rows = blocks.map(renderBlock).join('');

  return `
<a href="${linkUrl}" style="text-decoration:none;color:inherit;display:block;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;border-radius:14px;overflow:hidden;">
    ${rows}
  </table>
</a>
<p style="text-align:center;font-size:14px;color:#64748b;margin:22px 0 0 0;">
  <a href="${linkUrl}" style="color:#0d9488;font-weight:700;text-decoration:none;">👉 לצפייה בדף המלא לחצו כאן</a>
</p>`;
}