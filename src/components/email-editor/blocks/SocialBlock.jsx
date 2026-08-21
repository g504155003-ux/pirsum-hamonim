import React from 'react';
import { pad, FONT_FAMILY, SOCIAL } from '@/lib/emailBlocks';

export default function SocialBlock({ block }) {
  const { props: p, style: s } = block;
  const links = (p.links || []).filter((l) => l.url);
  return (
    <div style={{ padding: pad(s.padding), background: s.bg_color, textAlign: 'center', fontFamily: FONT_FAMILY }}>
      {links.length ? (
        links.map((l, i) => {
          const meta = SOCIAL[l.platform] || { label: l.platform, emoji: '' };
          return (
            <a key={i} href={l.url} style={{ display: 'inline-block', margin: '0 8px', color: s.color, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
              {meta.emoji} {meta.label}
            </a>
          );
        })
      ) : (
        <span style={{ color: '#94a3b8', fontSize: 14 }}>הוסף קישורים חברתיים בפאנל ההגדרות ←</span>
      )}
    </div>
  );
}