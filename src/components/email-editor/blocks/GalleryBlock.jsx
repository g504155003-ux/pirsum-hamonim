import React from 'react';
import ImageField from '../ImageField';
import { pad, FONT_FAMILY } from '@/lib/emailBlocks';

export default function GalleryBlock({ block, onChange }) {
  const { props: p, style: s } = block;
  const cols = p.columns || 2;
  const update = (i, url) => onChange({ props: { images: (p.images || []).map((u, idx) => (idx === i ? url : u)) } });
  return (
    <div style={{ background: s.bg_color, padding: pad(s.padding), fontFamily: FONT_FAMILY }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 8 }}>
        {(p.images || []).map((url, i) => (
          <div key={i}>
            {url ? (
              <div style={{ position: 'relative' }}>
                <img src={url} alt="" style={{ width: '100%', height: 'auto', borderRadius: s.rounded ? 8 : 0, display: 'block' }} />
                <button
                  onClick={() => update(i, '')}
                  style={{ position: 'absolute', top: 4, left: 4, background: 'rgba(15,23,42,.8)', color: '#fff', border: 0, borderRadius: 6, padding: '2px 8px', fontSize: 11, cursor: 'pointer' }}
                >
                  החלף
                </button>
              </div>
            ) : (
              <ImageField value={url} onChange={(u) => update(i, u)} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}