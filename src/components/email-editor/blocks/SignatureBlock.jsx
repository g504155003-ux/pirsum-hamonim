import React from 'react';
import EditableText from '@/components/landing/EditableText';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function SignatureBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  const fs = `${s.font_size}px`;
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), textAlign: s.align, fontFamily: FONT_FAMILY }}>
      <EditableText as="div" value={p.name} isEditing onChange={(html) => onChange({ props: { name: html } })} style={{ color: s.color, fontSize: fs, fontWeight: 800, lineHeight: 1.5 }} placeholder="שם..." />
      <EditableText as="div" value={p.title} isEditing onChange={(html) => onChange({ props: { title: html } })} style={{ color: s.color, fontSize: fs, lineHeight: 1.5 }} placeholder="תפקיד..." />
      <div style={{ marginTop: 6 }}>
        <EditableText as="div" value={p.phone} isEditing onChange={(html) => onChange({ props: { phone: html } })} style={{ color: s.color, fontSize: fs, lineHeight: 1.5 }} placeholder="טלפון..." />
        <EditableText as="div" value={p.email} isEditing onChange={(html) => onChange({ props: { email: html } })} style={{ color: s.color, fontSize: fs, lineHeight: 1.5 }} placeholder="מייל..." />
      </div>
    </div>
  );
}