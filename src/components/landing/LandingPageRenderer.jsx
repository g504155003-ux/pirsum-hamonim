import React from 'react';
import BlockRenderer from './BlockRenderers';
import FontLoader from './FontLoader';

export default function LandingPageRenderer({ config, business, isEditing = false, onUpdateBlock = null, selectedBlockId = null, selectedColumn = null, onSelectColumn = null }) {
  if (!config?.blocks?.length) {
    return (
      <div className="py-20 text-center text-slate-400">
        <p>אין תוכן בדף הנחיתה. הוסיפו בלוקים דרך העורך.</p>
      </div>
    );
  }

  return (
    <div className="landing-page" dir="rtl">
      <FontLoader config={config} />
      {config.blocks.map((block) => (
        <BlockRenderer
          key={block.id}
          block={block}
          blockId={block.id}
          business={business}
          isEditing={isEditing}
          onUpdate={isEditing && onUpdateBlock ? (updates) => onUpdateBlock(block.id, updates) : undefined}
          selectedBlockId={selectedBlockId}
          selectedColumn={selectedColumn}
          onSelectColumn={onSelectColumn}
        />
      ))}
    </div>
  );
}