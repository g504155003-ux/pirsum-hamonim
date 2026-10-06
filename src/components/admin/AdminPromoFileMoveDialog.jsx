import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Image as ImageIcon, FileText, ArrowLeftRight, Loader2, CheckCircle2, Video, Trash2
} from 'lucide-react';

function fileTypeOf(url) {
    if (!url) return 'unknown';
    if (/\.(pdf)$/i.test(url)) return 'pdf';
    if (/\.(mp4|mov|avi|webm)$/i.test(url)) return 'video';
    return 'image';
}

function fileNameFromUrl(url, fallback) {
    if (!url) return fallback;
    try {
        const u = new URL(url);
        const last = u.pathname.split('/').filter(Boolean).pop();
        return last ? decodeURIComponent(last) : fallback;
    } catch {
        return fallback;
    }
}

/**
 * דיאלוג ניהול למנהל: העברת קובץ המבצע הזמני לתמונות העסק או לקובצי ה-PDF שלו.
 * פועל ישירות על רשומת העסק (RLS מתיר למנהל) ומתעדכן מיידית ברשימת העסקים.
 */
export default function AdminPromoFileMoveDialog({ business, open, onOpenChange, onSaved }) {
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(null); // 'image' | 'pdf' | null
    const [removePromo, setRemovePromo] = useState(false);
    const [error, setError] = useState(null);

    const url = business?.temporary_image_url;
    const type = fileTypeOf(url);
    const isPdf = type === 'pdf';
    const isVideo = type === 'video';

    const reset = () => { setBusy(false); setDone(null); setRemovePromo(false); setError(null); };

    const handleClose = (v) => {
        if (!v) reset();
        onOpenChange(v);
    };

    const moveToImages = async () => {
        if (!url || isPdf) return;
        setBusy(true); setError(null);
        try {
            const current = Array.isArray(business.image_urls) ? business.image_urls : [];
            if (current.includes(url)) {
                setDone('image');
                return;
            }
            const patch = { image_urls: [...current, url] };
            if (removePromo) {
                patch.temporary_image_url = null;
                patch.temporary_image_expiry_date = null;
            }
            await base44.entities.Business.update(business.id, patch);
            setDone('image');
            onSaved?.(business.id, patch);
        } catch (e) {
            setError(e?.message || 'שגיאה בלא ידועה');
        } finally {
            setBusy(false);
        }
    };

    const moveToPdfs = async () => {
        if (!url || !isPdf) return;
        setBusy(true); setError(null);
        try {
            const current = Array.isArray(business.pdf_files) ? business.pdf_files : [];
            const exists = current.some(f => f && f.url === url);
            if (!exists) {
                const name = fileNameFromUrl(url, `${business.name || 'עסק'}.pdf`);
                current.push({ url, name, original_filename: name });
                const patch = { pdf_files: current };
                if (removePromo) {
                    patch.temporary_image_url = null;
                    patch.temporary_image_expiry_date = null;
                }
                await base44.entities.Business.update(business.id, patch);
                onSaved?.(business.id, patch);
            }
            setDone('pdf');
        } catch (e) {
            setError(e?.message || 'שגיאה בלא ידועה');
        } finally {
            setBusy(false);
        }
    };

    if (!business) return null;

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent dir="rtl" className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-slate-900">
                        <ArrowLeftRight className="w-5 h-5 text-teal-600" />
                        עריכת פרטי העסק — העברת קובץ המבצע
                    </DialogTitle>
                    <DialogDescription className="text-slate-500">
                        {business.name}
                    </DialogDescription>
                </DialogHeader>

                {!url ? (
                    <div className="text-center py-8 text-slate-500 text-sm">
                        לעסק זה אין קובץ מבצע זמני מצורף.
                    </div>
                ) : done ? (
                    <div className="py-6 text-center">
                        <CheckCircle2 className="w-12 h-12 mx-auto text-green-500 mb-3" />
                        <p className="font-bold text-slate-900 text-lg">
                            {done === 'image' ? 'הקובץ הועבר לתמונות העסק' : 'הקובץ הועבר לקובצי ה-PDF של העסק'}
                        </p>
                        <p className="text-slate-500 text-sm mt-1">השינוי נשמר ומופיע מיידית בכרטיס העסק.</p>
                        <Button className="mt-5 bg-teal-600 hover:bg-teal-700" onClick={() => handleClose(false)}>
                            סגירה
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Preview */}
                        <div className="bg-slate-50 rounded-xl p-3 flex items-center gap-3">
                            <div className="w-14 h-14 rounded-lg bg-white border border-slate-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
                                {type === 'image' && <img src={url} alt="תצוגה" className="w-full h-full object-cover" />}
                                {isPdf && <FileText className="w-7 h-7 text-red-500" />}
                                {isVideo && <Video className="w-7 h-7 text-purple-500" />}
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-800">
                                    {isPdf ? 'קובץ PDF' : isVideo ? 'סרטון וידאו' : 'תמונה'}
                                </p>
                                <p className="text-xs text-slate-400 truncate">{fileNameFromUrl(url, 'קובץ')}</p>
                            </div>
                        </div>

                        {/* Options */}
                        <div className="space-y-2">
                            <Button
                                type="button"
                                disabled={busy || isPdf}
                                onClick={moveToImages}
                                variant="outline"
                                className="w-full justify-start border-teal-200 text-teal-700 hover:bg-teal-50 hover:border-teal-300 h-12"
                            >
                                <ImageIcon className="w-5 h-5 ml-2" />
                                <span className="flex-1 text-right">העברה לתמונות העסק</span>
                                {isPdf && <span className="text-xs text-slate-400">(לא זמין ל-PDF)</span>}
                            </Button>
                            <Button
                                type="button"
                                disabled={busy || !isPdf}
                                onClick={moveToPdfs}
                                variant="outline"
                                className="w-full justify-start border-red-200 text-red-700 hover:bg-red-50 hover:border-red-300 h-12"
                            >
                                <FileText className="w-5 h-5 ml-2" />
                                <span className="flex-1 text-right">העברה לקובצי PDF של העסק</span>
                                {!isPdf && <span className="text-xs text-slate-400">(זמין ל-PDF בלבד)</span>}
                            </Button>
                        </div>

                        <label className="flex items-center gap-2.5 cursor-pointer select-none p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <Checkbox
                                checked={removePromo}
                                onCheckedChange={(v) => setRemovePromo(v === true)}
                                id="remove-promo"
                            />
                            <Label htmlFor="remove-promo" className="text-sm text-slate-700 cursor-pointer flex items-center gap-1.5">
                                <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                                וגם הסר את הקובץ מהמבצע הזמני הנוכחי
                            </Label>
                        </label>

                        {error && (
                            <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-2">{error}</p>
                        )}

                        {busy && (
                            <p className="text-xs text-slate-400 flex items-center gap-1.5">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" /> שומר שינויים…
                            </p>
                        )}
                    </div>
                )}

                {!done && url && (
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => handleClose(false)} disabled={busy}>ביטול</Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}