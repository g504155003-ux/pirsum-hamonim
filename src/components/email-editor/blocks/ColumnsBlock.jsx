import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function ColumnsBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  const count = p.count || 2;
  const items = (p.items || []).slice(0, count);
  const updateItem = (i, content) => {
    const next = [...(p.items || [])];
    next[i] = { ...(next[i] || {}), content };
    onChange({ props: { items: next } });
  };
  return (
    <div style={{ display: 'flex', gap: s.gap, padding: pad(s.padding), background: s.bg_color, fontFamily: FONT_FAMILY }}>
      {items.map((it, i) => (
        <div key={i} style={{ flex: 1, color: s.color, fontSize: `${s.font_size}px`, lineHeight: 1.6, textAlign: 'right', minWidth: 0 }}>
          <EditableText
            as="div"
            value={it.content || ''}
            isEditing
            onChange={(html) => updateItem(i, html)}
            style={{ color: s.color, fontSize: `${s.font_size}px`, lineHeight: 1.6 }}
            placeholder={`עמודה ${i + 1}...`}
          />
        </div>
      ))}
    </div>
  );
}