import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function ButtonBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  return (
    <div style={{ padding: pad(s.padding), textAlign: s.align, fontFamily: FONT_FAMILY }}>
      <span
        style={{
          display: 'inline-block',
          background: s.bg_color,
          color: s.text_color,
          padding: '14px 32px',
          borderRadius: `${s.radius}px`,
          fontWeight: 700,
          fontSize: `${s.font_size}px`,
        }}
      >
        <EditableText
          as="span"
          value={p.text}
          isEditing
          onChange={(html) => onChange({ props: { text: html } })}
          style={{ color: s.text_color, fontWeight: 700 }}
          placeholder="טקסט כפתור..."
        />
      </span>
    </div>
  );
}