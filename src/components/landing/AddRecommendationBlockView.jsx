import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import EditableText from './EditableText';
import AddRecommendation from '@/components/AddRecommendation';

/**
 * בלוק "בקשת המלצה" — כפתור שפותח את טופס הוספת ההמלצה, כמו בדף העסק.
 */
export default function AddRecommendationBlockView({ block, business, isEditing, onUpdate, containerClass, ff, fs }) {
  const { props: p, style: s } = block;
  const [user, setUser] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (isEditing) return;
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, [isEditing]);

  const handleClick = () => {
    if (isEditing) return;
    if (!user) {
      base44.auth.redirectToLogin(window.location.href);
      return;
    }
    setShowForm(true);
  };

  return (
    <div className={containerClass} style={{ backgroundColor: s.bg_color, color: s.text_color, fontFamily: ff(s), fontSize: fs(s, 1) }}>
      <div className="max-w-3xl mx-auto">
        <EditableText value={p.title} isEditing={isEditing} onChange={(v) => onUpdate({ title: v })} as="h2" className="font-black mb-4" style={{ fontSize: fs(s, 2) }} placeholder="כותרת" />
        <EditableText value={p.subtitle} isEditing={isEditing} onChange={(v) => onUpdate({ subtitle: v })} as="p" className="mb-8 opacity-90" style={{ fontSize: fs(s, 1.15) }} placeholder="תת כותרת" />
        <button
          onClick={handleClick}
          className="inline-block px-8 py-4 rounded-xl font-bold hover:opacity-90 transition-opacity"
          style={{ backgroundColor: s.button_color, color: s.button_text_color || s.text_color, fontSize: fs(s, 1.1) }}
        >
          <EditableText value={p.button_text} isEditing={isEditing} onChange={(v) => onUpdate({ button_text: v })} as="span" placeholder="הוסף המלצה" />
        </button>
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto text-right" dir="rtl">
          <DialogHeader>
            <DialogTitle>הוספת המלצה על {business?.name}</DialogTitle>
          </DialogHeader>
          {user && (
            <AddRecommendation
              businessId={business?.id}
              businessName={business?.name}
              user={user}
              onClose={() => setShowForm(false)}
              onSuccess={() => setShowForm(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}