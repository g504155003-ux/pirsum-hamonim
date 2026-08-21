import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function CouponBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), textAlign: s.align, fontFamily: FONT_FAMILY, border: `2px dashed ${s.accent}`, borderRadius: 12 }}>
      <EditableText
        as="div"
        value={p.title}
        isEditing
        onChange={(html) => onChange({ props: { title: html } })}
        style={{ color: s.text_color, fontSize: 20, fontWeight: 800, marginBottom: 6 }}
        placeholder="כותרת..."
      />
      <EditableText
        as="div"
        value={p.description}
        isEditing
        onChange={(html) => onChange({ props: { description: html } })}
        style={{ color: s.text_color, fontSize: 14, marginBottom: 10, lineHeight: 1.5 }}
        placeholder="תיאור..."
      />
      <div style={{ display: 'inline-block', background: s.accent, color: '#fff', padding: '8px 20px', borderRadius: 8, fontWeight: 800, fontSize: 18, letterSpacing: 1 }}>
        {p.code}
      </div>
    </div>
  );
}