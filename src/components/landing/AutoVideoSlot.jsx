import React from 'react';
import { Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import BlockRenderer from './BlockRenderers';
import { createAutoVideoBlock } from '@/lib/landingBlocks';

// בעורך: מראה איפה הסרטון מופיע אוטומטית, עם מתג הסתרה ואפשרות להפוך אותו לבלוק שאפשר להזיז.
export default function AutoVideoSlot({ business, hidden, previewMode, onToggle, onConvert }) {
  if (previewMode && hidden) return null;
  return (
    <div>
      {!previewMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-teal-50 border-y border-teal-200 px-4 py-3 text-sm text-teal-900">
          <label className="flex items-center gap-2 font-bold cursor-pointer">
            <Switch checked={!hidden} onCheckedChange={onToggle} dir="ltr" />
            <Video className="w-4 h-4" />
            {hidden ? 'סרטון העסק מוסתר בדף הזה' : 'סרטון העסק מוצג כאן אוטומטית'}
          </label>
          {!hidden && (
            <Button type="button" size="sm" variant="outline" onClick={onConvert} className="border-teal-300 text-teal-700">
              להזיז או לעצב
            </Button>
          )}
        </div>
      )}
      {!hidden && <BlockRenderer block={createAutoVideoBlock()} business={business} isEditing={false} />}
    </div>
  );
}
