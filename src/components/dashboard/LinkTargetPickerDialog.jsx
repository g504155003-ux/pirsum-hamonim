import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Loader2, Store, LayoutTemplate, Check, ArrowLeft } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

/**
 * חלון בחירת יעד הקישור המצורף למייל/WhatsApp.
 * מציג את דף העסק + דפי הנחיתה הפעילים של העסק.
 * מקבל: open, onClose, business, onSelect(target)
 * target: { type: 'business' } | { type: 'landing', id, name }
 */
export default function LinkTargetPickerDialog({ open, onClose, business, onSelect }) {
    const [selected, setSelected] = useState(null);

    const { data: landingPages = [], isLoading } = useQuery({
        queryKey: ['businessLandingPages', business?.id],
        queryFn: async () => {
            const res = await base44.entities.LandingPage.filter({ business_id: business.id });
            return res || [];
        },
        enabled: !!business?.id && open,
        staleTime: 30000
    });

    const handleConfirm = () => {
        if (!selected) return;
        onSelect(selected);
        setSelected(null);
    };

    const handleClose = (open) => {
        if (!open) setSelected(null);
        onClose(open);
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-md text-right max-h-[90vh] flex flex-col p-4 sm:p-6" dir="rtl">
                <DialogHeader className="flex-shrink-0">
                    <DialogTitle className="text-center text-xl">לאיזה עמוד יפנה הקישור?</DialogTitle>
                    <DialogDescription className="text-center">
                        בחר את העמוד שאליו יגיעו הנמענים בלחיצה על הקישור המצורף
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex justify-center py-10">
                        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
                    </div>
                ) : (
                    <div className="space-y-3 mt-4 flex-1 overflow-y-auto min-h-0 -mx-1 px-1">
                        <button
                            onClick={() => setSelected({ type: 'business' })}
                            className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center gap-4 text-right ${
                                selected?.type === 'business'
                                    ? 'border-teal-500 bg-teal-50/50 shadow-md'
                                    : 'border-transparent bg-white hover:border-slate-200 shadow-sm'
                            }`}
                        >
                            <div className="bg-slate-100 p-3 rounded-xl flex-shrink-0">
                                <Store className="w-6 h-6 text-slate-700" />
                            </div>
                            <div className="flex-1">
                                <div className="font-bold text-slate-900 text-lg">דף העסק</div>
                                <div className="text-sm text-slate-500">הדף הרשמי של העסק באתר</div>
                            </div>
                            {selected?.type === 'business' && (
                                <Check className="w-5 h-5 text-teal-600 flex-shrink-0" />
                            )}
                        </button>

                        {landingPages.map((page) => (
                            <button
                                key={page.id}
                                onClick={() => setSelected({ type: 'landing', id: page.id, name: page.name })}
                                className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center gap-4 text-right ${
                                    selected?.type === 'landing' && selected?.id === page.id
                                        ? 'border-teal-500 bg-teal-50/50 shadow-md'
                                        : 'border-transparent bg-white hover:border-slate-200 shadow-sm'
                                }`}
                            >
                                <div className="bg-violet-100 p-3 rounded-xl flex-shrink-0">
                                    <LayoutTemplate className="w-6 h-6 text-violet-700" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-900 text-lg truncate">{page.name || 'דף נחיתה'}</span>
                                        {page.is_active && (
                                            <span className="bg-teal-100 text-teal-700 text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0">פעיל</span>
                                        )}
                                    </div>
                                    <div className="text-sm text-slate-500">דף נחיתה מותאם אישית</div>
                                </div>
                                {selected?.type === 'landing' && selected?.id === page.id && (
                                    <Check className="w-5 h-5 text-teal-600 flex-shrink-0" />
                                )}
                            </button>
                        ))}
                    </div>
                )}

                <div className="flex gap-3 mt-4 flex-shrink-0">
                    <Button
                        variant="outline"
                        onClick={() => handleClose(false)}
                        className="flex-1"
                    >
                        <ArrowLeft className="w-4 h-4 ml-2" />
                        ביטול
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        disabled={!selected}
                        className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
                    >
                        המשך לשליחה
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}