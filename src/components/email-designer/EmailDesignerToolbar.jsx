import React from 'react';
import { Loader2, Save, Eye, Send, TestTube, Save as SaveIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function EmailDesignerToolbar({
  saveState, // 'idle' | 'saving' | 'saved'
  onPreview,
  onTestSend,
  onSend,
  onSaveTemplate,
  disabledSend,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-white border-b border-slate-200 px-3 py-2" dir="rtl">
      <div className="flex items-center gap-2 text-sm">
        {saveState === 'saving' && (
          <span className="flex items-center gap-1 text-amber-600">
            <Loader2 className="w-4 h-4 animate-spin" /> שומר...
          </span>
        )}
        {saveState === 'saved' && (
          <span className="flex items-center gap-1 text-green-600">
            <Save className="w-4 h-4" /> נשמר
          </span>
        )}
        {saveState === 'idle' && <span className="text-slate-400">—</span>}
      </div>
      <div className="grid w-full grid-cols-2 items-center gap-2 sm:flex sm:w-auto sm:flex-wrap">
        <Button variant="outline" size="sm" onClick={onSaveTemplate} className="gap-2">
          <SaveIcon className="w-4 h-4" /> שמור כתבנית
        </Button>
        <Button variant="outline" size="sm" onClick={onPreview} className="gap-2">
          <Eye className="w-4 h-4" /> תצוגה מקדימה
        </Button>
        <Button variant="outline" size="sm" onClick={onTestSend} disabled={disabledSend} className="gap-2">
          <TestTube className="w-4 h-4" /> שלח מייל בדיקה
        </Button>
        <Button size="sm" onClick={onSend} disabled={disabledSend} className="gap-2 bg-teal-600 hover:bg-teal-700">
          <Send className="w-4 h-4" /> שלח מייל
        </Button>
      </div>
    </div>
  );
}