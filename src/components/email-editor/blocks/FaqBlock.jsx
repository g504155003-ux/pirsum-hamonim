import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function FaqBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  const update = (i, patch) => onChange({ props: { items: (p.items || []).map((it, idx) => (idx === i ? { ...it, ...patch } : it)) } });
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), fontFamily: FONT_FAMILY }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {(p.items || []).map((it, i) => (
          <div key={i} style={{ borderBottom: i < (p.items.length - 1) ? '1px solid #e2e8f0' : 'none', paddingBottom: 12 }}>
            <EditableText
              as="div"
              value={it.question}
              isEditing
              onChange={(html) => update(i, { question: html })}
              style={{ color: s.accent, fontSize: `${s.font_size}px`, fontWeight: 800, marginBottom: 4 }}
              placeholder="שאלה..."
            />
            <EditableText
              as="div"
              value={it.answer}
              isEditing
              onChange={(html) => update(i, { answer: html })}
              style={{ color: s.color, fontSize: `${s.font_size}px`, lineHeight: 1.6 }}
              placeholder="תשובה..."
            />
          </div>
        ))}
      </div>
    </div>
  );
}