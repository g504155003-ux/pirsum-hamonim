import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function HeaderBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), textAlign: s.align, fontFamily: FONT_FAMILY }}>
      {p.logo_url ? (
        <img src={p.logo_url} alt="" style={{ maxHeight: 48, maxWidth: '60%', height: 'auto', display: 'inline-block' }} />
      ) : (
        <EditableText
          as="span"
          value={p.logo_text}
          isEditing
          onChange={(html) => onChange({ props: { logo_text: html } })}
          style={{ color: s.color, fontWeight: 800, fontSize: 20, textAlign: s.align, display: 'inline-block' }}
          placeholder="שם העסק..."
        />
      )}
    </div>
  );
}