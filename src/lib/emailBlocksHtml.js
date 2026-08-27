// ייצוא מערך בלוקים ל-HTML תקין לקליינטי מייל (טבלאות + inline CSS + RTL + פונט Assistant).
import { PADDING, FONT_FAMILY, SOCIAL } from './emailBlocks';

const pad = (p) => PADDING[p] || PADDING.medium;
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const cell = (b, extra = '') => {
  const s = b.style || {};
  return `<tr><td style="background-color:${s.bg_color || '#ffffff'};padding:${pad(s.padding)};text-align:${s.align || 'right'};color:${s.color || '#334155'};font-family:${FONT_FAMILY};direction:rtl;${extra}">`;
};

export function renderBlockHtml(block) {
  const { type, props: p = {}, style: s = {} } = block || {};
  switch (type) {
    case 'header': {
      const inner = p.logo_url
        ? `<img src="${p.logo_url}" alt="" style="max-height:48px;max-width:60%;height:auto;display:inline-block;border:0;" />`
        : `<span style="color:${s.color || '#ffffff'};font-weight:800;font-size:20px;">${esc(p.logo_text)}</span>`;
      return `${cell(block)}${inner}</td></tr>`;
    }
    case 'heading':
      return `${cell(block)}<h2 style="margin:0;color:${s.color || '#0f172a'};font-size:${s.font_size || 28}px;font-weight:800;text-align:${s.align || 'center'};">${esc(p.text)}</h2></td></tr>`;
    case 'text':
      return `${cell(block)}<div style="font-size:${s.font_size || 16}px;line-height:${s.line_height || 1.7};color:${s.color || '#334155'};text-align:${s.align || 'right'};">${p.content || ''}</div></td></tr>`;
    case 'image': {
      const img = p.src ? `<img src="${p.src}" alt="${esc(p.alt)}" style="width:${s.width || 100}%;height:auto;border-radius:${s.rounded ? '12px' : '0'};display:inline-block;border:0;" />` : '';
      const body = p.link && p.src ? `<a href="${p.link}" style="text-decoration:none;">${img}</a>` : img;
      return `${cell(block)}${body}</td></tr>`;
    }
    case 'button':
      return `<tr><td style="background-color:#ffffff;padding:${pad(s.padding)};text-align:${s.align || 'center'};direction:rtl;"><a href="${p.url || '#'}" style="display:inline-block;background-color:${s.bg_color || '#0d9488'};color:${s.text_color || '#ffffff'};text-decoration:none;font-weight:700;font-size:${s.font_size || 16}px;padding:14px 32px;border-radius:${s.radius || 10}px;font-family:${FONT_FAMILY};">${esc(p.text)}</a></td></tr>`;
    case 'columns': {
      const items = (p.items || []).slice(0, p.count || 2);
      const width = Math.floor(100 / (p.count || 2));
      const cells = items.map((it) => `<td width="${width}%" valign="top" style="padding:0 ${s.gap || 12}px;text-align:right;color:${s.color || '#334155'};font-size:${s.font_size || 16}px;line-height:1.6;direction:rtl;">${it.content || ''}</td>`).join('');
      return `${cell(block)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>${cells}</tr></table></td></tr>`;
    }
    case 'divider':
      return `<tr><td style="background-color:${s.bg_color || '#ffffff'};padding:${pad(s.padding)};"><hr style="border:0;border-top:${s.thickness || 1}px solid ${s.color || '#e2e8f0'};margin:0;" /></td></tr>`;
    case 'spacer':
      return `<tr><td style="background-color:${s.bg_color || '#ffffff'};height:${s.height || 40}px;line-height:${s.height || 40}px;font-size:1px;">&nbsp;</td></tr>`;
    case 'social': {
      const links = (p.links || []).filter((l) => l.url);
      const cells = links.map((l) => {
        const meta = SOCIAL[l.platform] || { label: l.platform, emoji: '' };
        return `<a href="${l.url}" style="display:inline-block;margin:0 8px;color:${s.color || '#0d9488'};font-weight:700;text-decoration:none;font-size:14px;font-family:${FONT_FAMILY};">${meta.emoji} ${esc(meta.label)}</a>`;
      }).join('');
      return `${cell(block)}${cells || '<span style="color:#94a3b8;font-size:14px;">לינקים חברתיים</span>'}</td></tr>`;
    }
    case 'footer': {
      const unsub = p.show_unsubscribe ? `<div style="margin-top:10px;font-size:${s.font_size || 13}px;opacity:.8;"><a href="#" style="color:${s.color || '#64748b'};text-decoration:none;">לחץ להסרה מהרשימה</a></div>` : '';
      return `${cell(block)}<div style="font-size:${s.font_size || 13}px;color:${s.color || '#64748b'};line-height:1.6;text-align:${s.align || 'center'};">${esc(p.text)}</div>${unsub}</td></tr>`;
    }
    case 'list': {
      const Tag = p.ordered ? 'ol' : 'ul';
      const items = (p.items || []).map((it) => `<li style="margin-bottom:6px;">${it}</li>`).join('');
      return `${cell(block)}<${Tag} style="margin:0;padding-right:22px;color:${s.color || '#334155'};font-size:${s.font_size || 16}px;line-height:1.7;direction:rtl;">${items}</${Tag}></td></tr>`;
    }
    case 'quote':
      return `${cell(block)}<div style="border-right:4px solid ${s.accent || '#0d9488'};padding-right:16px;color:${s.color || '#0f766e'};font-size:${s.font_size || 18}px;font-style:italic;font-weight:600;line-height:1.6;text-align:${s.align || 'right'};">${p.text || ''}</div>${p.author ? `<div style="margin-top:8px;color:${s.accent || '#0d9488'};font-weight:700;font-size:${(s.font_size || 18) - 2}px;">${p.author}</div>` : ''}</td></tr>`;
    case 'gallery': {
      const images = (p.images || []).filter((u) => u);
      if (!images.length) return '';
      const cols = p.columns || 2;
      const width = Math.floor(100 / cols);
      const cellImg = (u) => `<td width="${width}%" style="padding:4px;"><img src="${u}" alt="" style="width:100%;height:auto;border-radius:${s.rounded ? '8px' : '0'};display:block;border:0;" /></td>`;
      const rows = [];
      for (let i = 0; i < images.length; i += cols) rows.push(`<tr>${images.slice(i, i + cols).map(cellImg).join('')}</tr>`);
      return `${cell(block)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${rows.join('')}</table></td></tr>`;
    }
    case 'faq': {
      const items = (p.items || []).map((it) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom:1px solid #e2e8f0;margin-bottom:12px;"><tr><td style="padding:0 0 12px 0;text-align:right;"><div style="font-weight:800;color:${s.accent || '#0d9488'};font-size:${s.font_size || 16}px;">${it.question || ''}</div><div style="margin-top:4px;color:${s.color || '#334155'};font-size:${s.font_size || 16}px;line-height:1.6;">${it.answer || ''}</div></td></tr></table>`).join('');
      return `${cell(block)}${items}</td></tr>`;
    }
    case 'coupon':
      return `${cell(block)}<div style="border:2px dashed ${s.accent || '#0d9488'};border-radius:12px;padding:20px;text-align:${s.align || 'center'};"><div style="color:${s.text_color || '#78350f'};font-size:20px;font-weight:800;margin-bottom:6px;">${p.title || ''}</div><div style="color:${s.text_color || '#78350f'};font-size:14px;margin-bottom:10px;line-height:1.5;">${p.description || ''}</div><div style="display:inline-block;background:${s.accent || '#0d9488'};color:#ffffff;padding:8px 20px;border-radius:8px;font-weight:800;font-size:18px;letter-spacing:1px;">${p.code || ''}</div></div></td></tr>`;
    case 'signature':
      return `${cell(block)}<div style="font-size:${s.font_size || 14}px;color:${s.color || '#334155'};line-height:1.5;text-align:${s.align || 'right'};"><div style="font-weight:800;">${p.name || ''}</div><div>${p.title || ''}</div><div style="margin-top:6px;">${p.phone || ''}</div><div>${p.email || ''}</div></div></td></tr>`;
    default:
      return '';
  }
}

export function renderBlocksHtml(blocks) {
  const rows = (blocks || []).map(renderBlockHtml).join('');
  return `<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body dir="rtl" style="direction:rtl;text-align:right;margin:0;padding:0;background:#f4f4f4;font-family:${FONT_FAMILY};">
<table dir="rtl" align="center" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;direction:rtl;text-align:right;background:#ffffff;margin:20px auto;border-collapse:collapse;border-radius:8px;overflow:hidden;">
${rows}
</table>
</body></html>`;
}