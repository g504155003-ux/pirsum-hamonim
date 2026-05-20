import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, Loader2, Image as ImageIcon, Plus } from 'lucide-react';
import { INTERNAL_PAGES } from './internalPages';

const DEFAULT_FORM = {
    type: 'custom',
    title: '',
    description: '',
    image_url: '',
    link_type: 'none', // 'none' | 'internal' | 'external'
    link_url: '',
    cta_text: 'פרטים נוספים',
};

export default function CustomBannerForm({ onAdd, disabled }) {
    const [form, setForm] = useState(DEFAULT_FORM);
    const [uploading, setUploading] = useState(false);

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            setForm(f => ({ ...f, image_url: file_url }));
        } finally {
            setUploading(false);
        }
    };

    const handleAdd = () => {
        if (!form.title?.trim() || !form.image_url) {
            alert('יש להזין כותרת ולהעלות תמונה');
            return;
        }
        onAdd({ ...form });
        setForm(DEFAULT_FORM);
    };

    return (
        <div className="space-y-4 p-4 border border-slate-200 rounded-xl bg-slate-50/50">
            <h4 className="font-bold text-slate-800 flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-500" />
                הוסף באנר מותאם אישית
            </h4>

            {/* Image */}
            <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 block">תמונה *</Label>
                <div className="flex items-center gap-3">
                    {form.image_url ? (
                        <img src={form.image_url} alt="" className="w-20 h-20 rounded-lg object-cover border border-slate-200" />
                    ) : (
                        <div className="w-20 h-20 rounded-lg bg-slate-100 flex items-center justify-center border border-dashed border-slate-300">
                            <ImageIcon className="w-6 h-6 text-slate-400" />
                        </div>
                    )}
                    <label className="cursor-pointer">
                        <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploading} />
                        <span className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors">
                            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                            {uploading ? 'מעלה...' : (form.image_url ? 'החלף תמונה' : 'העלה תמונה')}
                        </span>
                    </label>
                </div>
            </div>

            {/* Title */}
            <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 block">כותרת *</Label>
                <Input
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    placeholder="כותרת קצרה (תתחלף עם התיאור)"
                    maxLength={60}
                />
            </div>

            {/* Description */}
            <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 block">תיאור</Label>
                <Textarea
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="תיאור נוסף (יתחלף עם הכותרת כל 3 שניות)"
                    maxLength={150}
                    rows={2}
                />
            </div>

            {/* Link Type */}
            <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 block">קישור (אופציונלי)</Label>
                <Select value={form.link_type} onValueChange={(v) => setForm(f => ({ ...f, link_type: v, link_url: '' }))}>
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">ללא קישור (תצוגה בלבד)</SelectItem>
                        <SelectItem value="internal">עמוד באתר</SelectItem>
                        <SelectItem value="external">כתובת חיצונית</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Link URL */}
            {form.link_type === 'internal' && (
                <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 block">בחר עמוד</Label>
                    <Select value={form.link_url} onValueChange={(v) => setForm(f => ({ ...f, link_url: v }))}>
                        <SelectTrigger>
                            <SelectValue placeholder="בחר עמוד..." />
                        </SelectTrigger>
                        <SelectContent>
                            {INTERNAL_PAGES.map(p => (
                                <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}

            {form.link_type === 'external' && (
                <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 block">כתובת URL מלאה</Label>
                    <Input
                        value={form.link_url}
                        onChange={e => setForm(f => ({ ...f, link_url: e.target.value }))}
                        placeholder="https://example.com"
                        type="url"
                    />
                </div>
            )}

            {/* CTA Text */}
            {form.link_type !== 'none' && (
                <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 block">טקסט הכפתור</Label>
                    <Input
                        value={form.cta_text}
                        onChange={e => setForm(f => ({ ...f, cta_text: e.target.value }))}
                        placeholder="פרטים נוספים"
                        maxLength={20}
                    />
                </div>
            )}

            <Button
                onClick={handleAdd}
                disabled={disabled || uploading || !form.title?.trim() || !form.image_url}
                className="bg-amber-500 hover:bg-amber-600 text-white font-bold w-full"
            >
                הוסף לבאנרים
            </Button>
        </div>
    );
}