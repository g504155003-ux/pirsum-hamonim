import React from 'react';
import ImageField from '../ImageField';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function ImageBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), textAlign: s.align, fontFamily: FONT_FAMILY }}>
      {p.src ? (
        <div style={{ position: 'relative', display: 'inline-block', maxWidth: `${s.width}%` }}>
          <img src={p.src} alt={p.alt || ''} style={{ width: '100%', height: 'auto', borderRadius: s.rounded ? 12 : 0, display: 'block' }} />
          <button
            onClick={() => onChange({ props: { src: '' } })}
            style={{ position: 'absolute', top: 6, left: 6, background: 'rgba(15,23,42,.85)', color: '#fff', border: 0, borderRadius: 6, padding: '4px 10px', fontSize: 12, cursor: 'pointer' }}
          >
            החלף
          </button>
        </div>
      ) : (
        <div style={{ maxWidth: `${s.width}%`, margin: '0 auto', display: 'inline-block' }}>
          <ImageField value={p.src} onChange={(url) => onChange({ props: { src: url } })} />
        </div>
      )}
    </div>
  );
}