import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function ListBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  const Tag = p.ordered ? 'ol' : 'ul';
  const update = (i, text) => onChange({ props: { items: (p.items || []).map((it, idx) => (idx === i ? text : it)) } });
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), fontFamily: FONT_FAMILY }}>
      <Tag style={{ margin: 0, paddingRight: 22, color: s.color, fontSize: `${s.font_size}px`, lineHeight: 1.7 }}>
        {(p.items || []).map((it, i) => (
          <li key={i} style={{ marginBottom: 6 }}>
            <EditableText as="span" value={it} isEditing onChange={(html) => update(i, html)} style={{ color: s.color, fontSize: `${s.font_size}px` }} placeholder="פריט..." />
          </li>
        ))}
      </Tag>
    </div>
  );
}