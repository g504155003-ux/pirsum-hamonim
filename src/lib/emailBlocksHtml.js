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
      return `${cell(block)}<a href="${p.url || '#'}" style="display:inline-block;background-color:${s.bg_color || '#0d9488'};color:${s.text_color || '#ffffff'};text-decoration:none;font-weight:700;font-size:${s.font_size || 16}px;padding:14px 32px;border-radius:${s.radius || 10}px;font-family:${FONT_FAMILY};">${esc(p.text)}</a></td></tr>`;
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