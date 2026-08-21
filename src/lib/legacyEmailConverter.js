// המרה מיטבית של HTML ישן (GrapesJS / תבניות מערכת) למערך בלוקים.
// מסתמך אך ורק על inline styles (לא getComputedStyle, שמחזיר ריק במסמך מנותק של DOMParser).

const newId = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const norm = (el) => (el || '').trim();

function normColor(v) {
  if (!v) return null;
  v = String(v).trim();
  if (v.startsWith('#')) return v;
  const m = v.match(/rgb\((\d+),\s*(\d+),\s*(\d+)/);
  if (m) {
    const h = (n) => Number(n).toString(16).padStart(2, '0');
    return `#${h(m[1])}${h(m[2])}${h(m[3])}`;
  }
  return null;
}
const colorOf = (el, prop) => normColor(el?.style?.[prop]);

function classifyTd(td, idx) {
  const bg = colorOf(td, 'backgroundColor') || '#ffffff';
  const inner = td.innerHTML || '';
  const h = td.querySelector('h1, h2');
  const a = td.querySelector('a');
  const hr = td.querySelector('hr');
  const img = td.querySelector('img');
  const nestedTable = td.querySelector('table');

  // כותרת עליונה — שורה ראשונה עם כותרת ורקע צבעוני
  if (idx === 0 && h && bg !== '#ffffff' && bg !== 'transparent') {
    return { id: newId(), type: 'header', props: { logo_text: norm(h.textContent), logo_url: '' }, style: { bg_color: bg, color: colorOf(h, 'color') || '#ffffff', padding: 'small', align: 'center' } };
  }
  // כותרת
  if (h && !img && !nestedTable) {
    return { id: newId(), type: 'heading', props: { text: norm(h.textContent) }, style: { bg_color: bg, color: colorOf(h, 'color') || '#0f172a', font_size: 28, align: 'center', padding: 'medium' } };
  }
  // שורת תחתית (border-top + טקסט קטן) → footer; אחרת קו מפריד
  if (hr || td.style.borderTop) {
    if (td.style.borderTop && norm(td.textContent)) {
      return { id: newId(), type: 'footer', props: { text: norm(td.textContent), show_unsubscribe: false }, style: { bg_color: bg, color: colorOf(td, 'color') || '#64748b', font_size: 13, align: 'right', padding: 'small' } };
    }
    return { id: newId(), type: 'divider', props: {}, style: { color: '#e2e8f0', thickness: 1, padding: 'small', bg_color: bg } };
  }
  // כפתור — קישור בודד מעוצב ככפתור
  if (a && !img && a.textContent && (a.style.backgroundColor || a.style.display === 'inline-block' || a.getAttribute('href'))) {
    return { id: newId(), type: 'button', props: { text: norm(a.textContent), url: a.getAttribute('href') || '' }, style: { bg_color: colorOf(a, 'backgroundColor') || '#0d9488', text_color: colorOf(a, 'color') || '#ffffff', radius: 8, padding: 'medium', align: 'center', font_size: 16 } };
  }
  // תמונה בלבד
  if (img && !nestedTable && norm(td.textContent) === '') {
    const link = img.closest('a')?.getAttribute('href') || '';
    return { id: newId(), type: 'image', props: { src: img.getAttribute('src') || '', alt: img.getAttribute('alt') || '', link }, style: { bg_color: bg, padding: 'medium', align: 'center', rounded: true, width: 100 } };
  }
  // עמודות — טבלה מקוננת עם מספר תאים בשורה
  if (nestedTable) {
    const row = nestedTable.querySelector('tr');
    const cells = row ? Array.from(row.children).filter((c) => c.tagName === 'TD') : [];
    if (cells.length > 1) {
      return { id: newId(), type: 'columns', props: { count: cells.length, items: cells.map((c) => ({ content: norm(c.innerHTML) })) }, style: { bg_color: bg, color: '#334155', padding: 'medium', gap: 12, font_size: 16 } };
    }
  }
  // טקסט ברירת מחדל
  if (norm(inner) && norm(inner) !== '&nbsp;') {
    return { id: newId(), type: 'text', props: { content: inner }, style: { bg_color: bg, color: colorOf(td, 'color') || '#334155', font_size: 16, align: td.style.textAlign || 'right', padding: 'medium', line_height: 1.7 } };
  }
  return null;
}

export function convertLegacyHtmlToBlocks(html) {
  if (!html || typeof DOMParser === 'undefined') return [];
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const tables = Array.from(doc.querySelectorAll('table'));
    const main = tables.find((t) => t.getAttribute('width') === '600' || t.style.width === '600px') || tables[0];
    if (!main) return [];
    // כל השורות ששייכות לטבלה הראשית (לא לטבלאות מקוננות)
    const rows = Array.from(main.querySelectorAll('tr')).filter((tr) => tr.closest('table') === main);
    const blocks = [];
    rows.forEach((tr, idx) => {
      const td = tr.querySelector('td');
      if (!td) return;
      const b = classifyTd(td, idx);
      if (b) blocks.push(b);
    });
    return blocks;
  } catch {
    return [];
  }
}