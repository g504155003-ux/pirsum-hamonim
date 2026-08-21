import React from 'react';
import { pad } from '@/lib/emailBlocks';

export default function DividerBlock({ block }) {
  const { style: s } = block;
  return (
    <div style={{ padding: pad(s.padding), background: s.bg_color }}>
      <hr style={{ border: 0, borderTop: `${s.thickness}px solid ${s.color}`, margin: 0 }} />
    </div>
  );
}