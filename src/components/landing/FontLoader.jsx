import React, { useEffect } from 'react';
import { FONT_FAMILIES } from '@/lib/landingBlocks';

export default function FontLoader({ config }) {
  const fontKey = config?.blocks?.map((b) => b.style?.font_family).join('||') || '';

  useEffect(() => {
    // Preconnect to Google Fonts
    const preconnects = [
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
    ];
    preconnects.forEach(({ rel, href, crossOrigin }) => {
      if (!document.querySelector(`link[rel="${rel}"][href="${href}"]`)) {
        const l = document.createElement('link');
        l.rel = rel;
        l.href = href;
        if (crossOrigin) l.crossOrigin = crossOrigin;
        document.head.appendChild(l);
      }
    });

    if (!config?.blocks) return;

    const usedFonts = new Set();
    config.blocks.forEach((block) => {
      const ff = block.style?.font_family;
      if (ff) {
        const fontDef = FONT_FAMILIES.find((f) => f.value === ff);
        if (fontDef?.googleFont) usedFonts.add(fontDef.googleFont);
      }
    });

    if (usedFonts.size === 0) return;

    const url = `https://fonts.googleapis.com/css2?${[...usedFonts].map((f) => `family=${f}`).join('&')}&display=swap`;

    const linkId = 'landing-page-fonts';
    let link = document.getElementById(linkId);
    if (!link) {
      link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    link.href = url;
  }, [fontKey]);

  return null;
}