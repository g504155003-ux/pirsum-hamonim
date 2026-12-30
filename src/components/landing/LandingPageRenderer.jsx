import React from 'react';
import BlockRenderer from './BlockRenderers';
import FontLoader from './FontLoader';
import { withAutoVideo } from '@/lib/landingBlocks';

export default function LandingPageRenderer({ config: rawConfig, business, autoVideo = false, isEditing = false, onUpdateBlock = null, selectedBlockId = null }) {
  const config = React.useMemo(() => (autoVideo ? withAutoVideo(rawConfig, business) : rawConfig), [autoVideo, rawConfig, business]);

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
          business={business}
          isEditing={isEditing}
          onUpdate={isEditing && onUpdateBlock ? (updates) => onUpdateBlock(block.id, updates) : undefined}
        />
      ))}
    </div>
  );
}