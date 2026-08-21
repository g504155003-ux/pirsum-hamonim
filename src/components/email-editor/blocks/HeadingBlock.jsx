import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function HeadingBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), textAlign: s.align, fontFamily: FONT_FAMILY }}>
      <EditableText
        as="h2"
        value={p.text}
        isEditing
        onChange={(html) => onChange({ props: { text: html } })}
        style={{ margin: 0, color: s.color, fontSize: `${s.font_size}px`, fontWeight: 800, textAlign: s.align }}
        placeholder="כותרת..."
      />
    </div>
  );
}