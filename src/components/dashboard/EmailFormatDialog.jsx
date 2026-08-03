import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Mail, LayoutTemplate, ArrowRight } from 'lucide-react';

/**
 * בחירת אופן שליחת המייל כאשר היעד הוא דף נחיתה:
 * 'link'    — מייל מעוצב עם קישור לדף הנחיתה (כמו היום)
 * 'landing' — שליחת הדף נחיתה במייל (תוכן הדף מוטמע במייל)
 */
export default function EmailFormatDialog({ open, onOpenChange, onSelect }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md text-right" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="text-center text-xl">איך לשלוח את המייל?</DialogTitle>
                    <DialogDescription className="text-center">
                        בחר את מבנה המייל שיישלח לנמענים
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3 mt-4">
                    <button
                        onClick={() => onSelect('link')}
                        className="w-full p-5 rounded-2xl border-2 border-transparent bg-white hover:border-blue-300 hover:bg-blue-50/50 shadow-sm transition-all flex items-center gap-4 text-right"
                    >
                        <div className="bg-blue-100 p-3 rounded-xl flex-shrink-0">
                            <Mail className="w-7 h-7 text-blue-600" />
                        </div>
                        <div className="flex-1">
                            <div className="font-bold text-slate-900 text-lg">מייל מעוצב עם קישור</div>
                            <div className="text-sm text-slate-500">מייל פרסומי קצר עם קישור לדף הנחיתה</div>
                        </div>
                        <ArrowRight className="w-5 h-5 text-slate-300 flex-shrink-0" />
                    </button>

                    <button
                        onClick={() => onSelect('landing')}
                        className="w-full p-5 rounded-2xl border-2 border-transparent bg-white hover:border-violet-300 hover:bg-violet-50/50 shadow-sm transition-all flex items-center gap-4 text-right"
                    >
                        <div className="bg-violet-100 p-3 rounded-xl flex-shrink-0">
                            <LayoutTemplate className="w-7 h-7 text-violet-700" />
                        </div>
                        <div className="flex-1">
                            <div className="font-bold text-slate-900 text-lg">שליחת הדף נחיתה במייל</div>
                            <div className="text-sm text-slate-500">תוכן הדף מוטמע במייל — לחיצה תפתח את הדף המלא</div>
                        </div>
                        <ArrowRight className="w-5 h-5 text-slate-300 flex-shrink-0" />
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}