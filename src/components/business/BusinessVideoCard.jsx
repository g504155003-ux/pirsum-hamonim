import React, { useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Upload, Trash2, AlertCircle, EyeOff } from 'lucide-react';

const MAX_DURATION = 120; // עד 2 דקות

export default function BusinessVideoCard({ videoUrl, isUploading, onUpload, onRemove }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');

  const handleFile = (file) => {
    setError('');
    if (!file || !file.type.startsWith('video/')) {
      setError('ניתן להעלות קובצי וידאו בלבד.');
      return;
    }
    // וידוא משך הסרטון עד 2 דקות
    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      const duration = probe.duration;
      if (duration == null || isNaN(duration)) {
        setError('לא הצלחנו לקרוא את משך הסרטון. נסה קובץ אחר.');
        return;
      }
      if (duration > MAX_DURATION) {
        setError(`משך הסרטון הוא ${Math.round(duration)} שניות. ניתן להעלות סרטון עד 2 דקות (120 שניות) בלבד.`);
        return;
      }
      onUpload(file);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      setError('לא הצלחנו לקרוא את משך הסרטון. נסה קובץ אחר.');
    };
    probe.src = url;
  };

  return (
    <Card className="rounded-2xl shadow-sm border-slate-100">
      <CardHeader>
        <CardTitle className="text-lg md:text-3xl font-bold">סרטון העסק</CardTitle>
        <CardDescription className="text-sm md:text-lg">העלה סרטון היכרות קצר עד 2 דקות. הסרטון יוצג בדף העסק.</CardDescription>
        <p className="mt-1 text-[13px] text-slate-500">מומלץ סרטון רוחבי (16:9), למשל 1920×1080 פיקסלים. סרטון לאורך יוצג עם שוליים בצדדים.</p>
        <div className="ds-notice flex items-start gap-3 p-3 mt-3 text-right" dir="rtl">
          <EyeOff className="mt-0.5 h-4 w-4 text-amber-600" />
          <div className="min-w-0">
            <p className="text-[15px] font-bold">אילו סרטונים אפשר להעלות</p>
            <p className="mt-0.5 text-sm leading-relaxed">האתר משרת את הקהילה החרדית, ולכן <b>אסור שיופיעו נשים בסרטון</b>. סרטונים כאלה גורמים לחסימת האתר ברשתות המסוננות, ויוסרו מהדף.</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3 text-sm" dir="rtl">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {videoUrl ? (
          <div className="space-y-3">
            <div className="relative group rounded-lg overflow-hidden border border-slate-200 bg-black">
              <video src={videoUrl} controls className="w-full aspect-video object-contain" />
              <Button type="button" variant="destructive" size="icon" className="absolute top-2 left-2 h-8 w-8 shadow-md" onClick={onRemove}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : isUploading ? (
          <div className="aspect-video flex flex-col items-center justify-center gap-3 bg-teal-50 border-2 border-teal-300 rounded-xl text-center">
            <Loader2 className="w-10 h-10 text-teal-600 animate-spin" />
            <p className="text-teal-800 font-bold text-base">מעלה את הסרטון לשרת...</p>
            <p className="text-teal-600 text-sm">סרטונים גדולים עשויים לקחת זמן — נא להמתין ולא לסגור את הדף</p>
          </div>
        ) : (
          <div
            className="aspect-video flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors"
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="w-8 h-8 text-slate-400 mb-2" />
            <span className="text-sm text-slate-500 font-medium">העלה סרטון (עד 2 דקות)</span>
            <span className="text-xs text-slate-400 mt-1">פורמטים: MP4, MOV וכו'</span>
            <input
              ref={inputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}