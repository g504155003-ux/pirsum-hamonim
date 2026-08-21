import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function QuoteBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), fontFamily: FONT_FAMILY, borderRight: `4px solid ${s.accent}`, textAlign: s.align }}>
      <EditableText
        as="div"
        value={p.text}
        isEditing
        onChange={(html) => onChange({ props: { text: html } })}
        style={{ color: s.color, fontSize: `${s.font_size}px`, fontStyle: 'italic', fontWeight: 600, lineHeight: 1.6 }}
        placeholder="ציטוט..."
      />
      <EditableText
        as="div"
        value={p.author}
        isEditing
        onChange={(html) => onChange({ props: { author: html } })}
        style={{ marginTop: 8, color: s.accent, fontWeight: 700, fontSize: `${(s.font_size || 18) - 2}px` }}
        placeholder="— מחבר"
      />
    </div>
  );
}