import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, Loader2, Image as ImageIcon, Plus, X, Check, Eye } from 'lucide-react';
import { INTERNAL_PAGES } from './internalPages';
import { BANNER_DESIGN_DEFAULTS } from './bannerDesignDefaults';
import BannerDesignControls from './BannerDesignControls';
import CustomBannerCard from '@/components/home/CustomBannerCard';

const DEFAULT_FORM = {
    type: 'custom',
    title: '',
    description: '',
    image_urls: [],
    link_type: 'none', // 'none' | 'internal' | 'external'
    link_url: '',
    cta_text: 'פרטים נוספים',
    ...BANNER_DESIGN_DEFAULTS,
};

// המרה לפורמט החדש — תמיכה בבאנרים ישנים עם image_url בודד
const toFormShape = (banner) => {
    if (!banner) return { ...DEFAULT_FORM };
    const image_urls = banner.image_urls?.length
        ? banner.image_urls
        : (banner.image_url ? [banner.image_url] : []);
    return {
        type: 'custom',
        title: banner.title || '',
        description: banner.description || '',
        image_urls,
        link_type: banner.link_type || 'none',
        link_url: banner.link_url || '',
        cta_text: banner.cta_text || 'פרטים נוספים',
        title_font_family: banner.title_font_family || BANNER_DESIGN_DEFAULTS.title_font_family,
        title_font_size: banner.title_font_size || BANNER_DESIGN_DEFAULTS.title_font_size,
        title_color: banner.title_color || BANNER_DESIGN_DEFAULTS.title_color,
        description_font_family: banner.description_font_family || BANNER_DESIGN_DEFAULTS.description_font_family,
        description_font_size: banner.description_font_size || BANNER_DESIGN_DEFAULTS.description_font_size,
        description_color: banner.description_color || BANNER_DESIGN_DEFAULTS.description_color,
        background_type: banner.background_type || BANNER_DESIGN_DEFAULTS.background_type,
        background_color: banner.background_color || BANNER_DESIGN_DEFAULTS.background_color,
        background_color_2: banner.background_color_2 || BANNER_DESIGN_DEFAULTS.background_color_2,
    };
};

export default function CustomBannerForm({ onAdd, onCancel, disabled, initialBanner = null }) {
    const isEditing = !!initialBanner;
    const [form, setForm] = useState(() => toFormShape(initialBanner));
    const [uploading, setUploading] = useState(false);

    // אם מתחילים לערוך באנר אחר — לטעון את הנתונים
    useEffect(() => {
        setForm(toFormShape(initialBanner));
    }, [initialBanner]);

    const handleImageUpload = async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        setUploading(true);
        try {
            const uploaded = [];
            for (const file of files) {
                const { file_url } = await base44.integrations.Core.UploadFile({ file });
                uploaded.push(file_url);
            }
            setForm(f => ({ ...f, image_urls: [...f.image_urls, ...uploaded] }));
        } finally {
            setUploading(false);
            e.target.value = ''; // איפוס כדי לאפשר העלאה חוזרת של אותו קובץ
        }
    };

    const handleRemoveImage = (idx) => {
        setForm(f => ({ ...f, image_urls: f.image_urls.filter((_, i) => i !== idx) }));
    };

    const handleSubmit = () => {
        if (!form.title?.trim() || !form.image_urls.length) {
            alert('יש להזין כותרת ולהעלות לפחות תמונה אחת');
            return;
        }
        onAdd({ ...form });
        if (!isEditing) setForm(DEFAULT_FORM);
    };

    return (
        <div className="space-y-4 p-4 border border-slate-200 rounded-xl bg-slate-50/50">
            <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 flex items-center gap-2">
                    {isEditing ? (
                        <>
                            <Check className="w-4 h-4 text-teal-500" />
                            עריכת באנר מותאם
                        </>
                    ) : (
                        <>
                            <Plus className="w-4 h-4 text-amber-500" />
                            הוסף באנר מותאם אישית
                        </>
                    )}
                </h4>
                {isEditing && onCancel && (
                    <button onClick={onCancel} className="text-xs text-slate-500 hover:text-slate-900 underline">
                        ביטול עריכה
                    </button>
                )}
            </div>

            {/* Images */}
            <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 block">
                    תמונות * <span className="text-xs font-normal text-slate-500">(ניתן להעלות מספר תמונות — יתחלפו בהנפשה)</span>
                </Label>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                    {form.image_urls.map((url, idx) => (
                        <div key={idx} className="relative group">
                            <img src={url} alt="" className="w-20 h-20 rounded-lg object-cover border border-slate-200" />
                            <button
                                onClick={() => handleRemoveImage(idx)}
                                className="absolute -top-2 -left-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow opacity-0 group-hover:opacity-100 transition-opacity"
                                title="הסר תמונה"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    ))}
                    {!form.image_urls.length && (
                        <div className="w-20 h-20 rounded-lg bg-slate-100 flex items-center justify-center border border-dashed border-slate-300">
                            <ImageIcon className="w-6 h-6 text-slate-400" />
                        </div>
                    )}
                </div>
                <label className="cursor-pointer inline-block">
                    <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" disabled={uploading} />
                    <span className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors">
                        {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        {uploading ? 'מעלה...' : (form.image_urls.length ? 'הוסף תמונות נוספות' : 'העלה תמונות')}
                    </span>
                </label>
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

            {/* Design Controls */}
            <BannerDesignControls form={form} setForm={setForm} />

            {/* Live Preview */}
            {form.title?.trim() && (
                <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                        <Eye className="w-4 h-4 text-purple-500" />
                        תצוגה מקדימה חיה
                    </Label>
                    <div className="bg-slate-100 p-3 rounded-xl">
                        <div className="h-24 md:h-32">
                            <CustomBannerCard banner={form} />
                        </div>
                    </div>
                </div>
            )}

            <Button
                onClick={handleSubmit}
                disabled={disabled || uploading || !form.title?.trim() || !form.image_urls.length}
                className={`${isEditing ? 'bg-teal-600 hover:bg-teal-700' : 'bg-amber-500 hover:bg-amber-600'} text-white font-bold w-full`}
            >
                {isEditing ? 'עדכן באנר' : 'הוסף לבאנרים'}
            </Button>
        </div>
    );
}