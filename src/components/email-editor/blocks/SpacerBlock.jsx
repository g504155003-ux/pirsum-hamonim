import React from 'react';

export default function SpacerBlock({ block }) {
  const { style: s } = block;
  return (
    <div
      style={{ height: s.height, background: s.bg_color, lineHeight: `${s.height}px`, fontSize: 1 }}
      title={`רווח — ${s.height}px`}
    >
      &nbsp;
    </div>
  );
}