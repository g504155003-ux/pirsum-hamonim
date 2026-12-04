import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/page-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Flame, Upload, CheckCircle2, Loader2, X, FileText, Clock } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

const EXPIRY_DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 30];

export default function PromoImageModal({ open, onClose, business, onSaved }) {
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(business?.temporary_image_url || null);
    const [isPdf, setIsPdf] = useState(business?.temporary_image_url?.toLowerCase().includes('.pdf') || false);
    const [expiryDays, setExpiryDays] = useState(7);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const hasActivePromo = business?.temporary_image_url &&
        business?.temporary_image_expiry_date &&
        new Date(business.temporary_image_expiry_date) > new Date();

    const currentExpiryLabel = business?.temporary_image_expiry_date
        ? format(new Date(business.temporary_image_expiry_date), 'd בMMMM yyyy, HH:mm', { locale: he })
        : null;

    // סנכרון מצב המודל בכל פתיחה — מבטיח ששינוי תוקף שביצע מנהל ישתקף מיידית
    useEffect(() => {
        if (open && business) {
            const url = business.temporary_image_url || null;
            setImagePreview(url);
            setIsPdf(!!url && url.toLowerCase().includes('.pdf'));
            setImageFile(null);
            if (business.temporary_image_expiry_date) {
                const remaining = Math.max(1, Math.ceil((new Date(business.temporary_image_expiry_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
                const best = EXPIRY_DAY_OPTIONS.reduce((prev, o) => Math.abs(o - remaining) < Math.abs(prev - remaining) ? o : prev, EXPIRY_DAY_OPTIONS[0]);
                setExpiryDays(best);
            } else {
                setExpiryDays(7);
            }
            setSaved(false);
        }
    }, [open, business?.temporary_image_url, business?.temporary_image_expiry_date]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setImageFile(file);
        setIsPdf(file.type === 'application/pdf');
        setImagePreview(URL.createObjectURL(file));
        setSaved(false);
    };

    const handleSave = async () => {
        if (!imagePreview && !imageFile) return;
        setSaving(true);
        try {
            let imageUrl = business?.temporary_image_url;

            if (imageFile) {
                const { file_url } = await base44.integrations.Core.UploadFile({ file: imageFile });
                imageUrl = file_url;
            }

            const expiry = new Date();
            expiry.setDate(expiry.getDate() + expiryDays);
            expiry.setHours(23, 59, 59, 0);

            await base44.entities.Business.update(business.id, {
                temporary_image_url: imageUrl,
                temporary_image_expiry_date: expiry.toISOString(),
            });

            setSaved(true);
            onSaved?.();
        } finally {
            setSaving(false);
        }
    };

    const handleRemove = async () => {
        setSaving(true);
        try {
            await base44.entities.Business.update(business.id, {
                temporary_image_url: null,
                temporary_image_expiry_date: null,
            });
            setImageFile(null);
            setImagePreview(null);
            setSaved(false);
            onSaved?.();
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-lg" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-orange-600">
                        <Flame className="w-5 h-5" />
                        מודעת מבצע מיוחד
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-5 pt-1">
                    {/* Explanation */}
                    <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-sm text-orange-800 leading-relaxed">
                        📣 <strong>המבצע שלך יפורסם בניוזלטר המבצעים של פרסום המונים</strong> — ישירות לתיבות הדואר של הנמענים מהקהילה שנרשמו לקבל עדכוני מבצעים.
                    </div>

                    {/* Current expiry display — reflects admin/owner extension */}
                    {hasActivePromo && currentExpiryLabel && (
                        <div className="bg-teal-50 border border-teal-200 rounded-xl p-3 text-sm text-teal-800 flex items-center gap-2">
                            <Clock className="w-4 h-4 text-teal-600 flex-shrink-0" />
                            <span>המבצע פעיל כעת. <strong>תוקף נוכחי:</strong> {currentExpiryLabel}</span>
                        </div>
                    )}

                    {/* Image / PDF Upload */}
                    <div>
                        <Label className="mb-2 block text-slate-700 font-semibold">תמונה או PDF של המבצע</Label>
                        {imagePreview ? (
                            <div className="relative rounded-xl overflow-hidden border border-slate-200">
                                {isPdf ? (
                                    <div className="flex items-center gap-3 bg-slate-50 p-4">
                                        <FileText className="w-8 h-8 text-red-500 flex-shrink-0" />
                                        <span className="text-sm text-slate-700 font-medium truncate">
                                            {imageFile?.name || 'קובץ PDF'}
                                        </span>
                                    </div>
                                ) : (
                                    <img src={imagePreview} alt="promo" className="w-full max-h-56 object-contain bg-slate-50" />
                                )}
                                <button
                                    onClick={() => { setImageFile(null); setImagePreview(null); setIsPdf(false); setSaved(false); }}
                                    className="absolute top-2 left-2 bg-white/80 hover:bg-white rounded-full p-1 shadow"
                                >
                                    <X className="w-4 h-4 text-slate-700" />
                                </button>
                            </div>
                        ) : (
                            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-xl p-8 cursor-pointer hover:border-orange-400 hover:bg-orange-50 transition-all">
                                <Upload className="w-8 h-8 text-slate-400" />
                                <span className="text-sm text-slate-500">לחץ להעלאת תמונה או PDF</span>
                                <span className="text-xs text-slate-400">JPG, PNG, GIF, PDF</span>
                                <input type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileChange} />
                            </label>
                        )}
                    </div>

                    {/* Expiry Days */}
                    <div>
                        <Label className="mb-2 block text-slate-700 font-semibold">משך הצגת המבצע</Label>
                        <Select value={String(expiryDays)} onValueChange={v => { setExpiryDays(Number(v)); setSaved(false); }}>
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {EXPIRY_DAY_OPTIONS.map(d => (
                                    <SelectItem key={d} value={String(d)}>{d} {d === 1 ? 'יום' : 'ימים'}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-1">
                        {saved ? (
                            <div className="flex-1 flex items-center justify-center gap-2 bg-green-50 border border-green-200 rounded-xl py-3 text-green-700 font-bold text-sm">
                                <CheckCircle2 className="w-5 h-5" />
                                המודעה נשמרה בהצלחה!
                            </div>
                        ) : (
                            <Button
                                onClick={handleSave}
                                disabled={saving || !imagePreview}
                                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl h-11"
                            >
                                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'שמור ופרסם מבצע'}
                            </Button>
                        )}
                        {hasActivePromo && (
                            <Button
                                onClick={handleRemove}
                                disabled={saving}
                                variant="outline"
                                className="border-red-200 text-red-500 hover:bg-red-50 rounded-xl h-11"
                            >
                                הסר מבצע
                            </Button>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}