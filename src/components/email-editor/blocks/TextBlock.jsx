import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function TextBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), textAlign: s.align, fontFamily: FONT_FAMILY }}>
      <EditableText
        as="div"
        value={p.content}
        isEditing
        onChange={(html) => onChange({ props: { content: html } })}
        style={{ color: s.color, fontSize: `${s.font_size}px`, lineHeight: s.line_height, textAlign: s.align }}
        placeholder="כתוב טקסט..."
      />
    </div>
  );
}