import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function FooterBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), textAlign: s.align, fontFamily: FONT_FAMILY }}>
      <EditableText
        as="div"
        value={p.text}
        isEditing
        onChange={(html) => onChange({ props: { text: html } })}
        style={{ color: s.color, fontSize: `${s.font_size}px`, lineHeight: 1.6, textAlign: s.align }}
        placeholder="טקסט תחתון..."
      />
      {p.show_unsubscribe && (
        <div style={{ marginTop: 8, fontSize: `${s.font_size}px`, opacity: 0.8, textAlign: s.align }}>
          <a href="#" style={{ color: s.color, textDecoration: 'none' }}>לחץ להסרה מהרשימה</a>
        </div>
      )}
    </div>
  );
}