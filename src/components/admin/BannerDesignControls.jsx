import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Palette, RotateCcw } from 'lucide-react';
import { BANNER_DESIGN_DEFAULTS, FONT_FAMILIES, FONT_SIZES } from './bannerDesignDefaults';

// בקרי עיצוב לבאנר - גופנים, צבעים ורקע
export default function BannerDesignControls({ form, setForm }) {
    const update = (key, value) => setForm(f => ({ ...f, [key]: value }));

    const resetDesign = () => {
        setForm(f => ({ ...f, ...BANNER_DESIGN_DEFAULTS }));
    };

    return (
        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-4">
            <div className="flex items-center justify-between">
                <h5 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
                    <Palette className="w-4 h-4 text-purple-500" />
                    עיצוב הבאנר
                </h5>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetDesign}
                    className="text-xs text-slate-500 hover:text-slate-900 h-7"
                >
                    <RotateCcw className="w-3 h-3 ml-1" />
                    אפס לברירת מחדל
                </Button>
            </div>

            {/* כותרת */}
            <div className="space-y-2 p-3 bg-slate-50 rounded-lg">
                <Label className="text-xs font-bold text-slate-700">עיצוב הכותרת</Label>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <Label className="text-[11px] text-slate-600 mb-1 block">פונט</Label>
                        <Select value={form.title_font_family} onValueChange={(v) => update('title_font_family', v)}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {FONT_FAMILIES.map(f => (
                                    <SelectItem key={f.value} value={f.value} style={{ fontFamily: f.value }}>
                                        {f.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <Label className="text-[11px] text-slate-600 mb-1 block">גודל</Label>
                        <Select value={form.title_font_size} onValueChange={(v) => update('title_font_size', v)}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {FONT_SIZES.map(s => (
                                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div>
                    <Label className="text-[11px] text-slate-600 mb-1 block">צבע הכותרת</Label>
                    <div className="flex items-center gap-2">
                        <input
                            type="color"
                            value={form.title_color}
                            onChange={(e) => update('title_color', e.target.value)}
                            className="w-10 h-8 rounded border border-slate-300 cursor-pointer"
                        />
                        <input
                            type="text"
                            value={form.title_color}
                            onChange={(e) => update('title_color', e.target.value)}
                            className="flex-1 h-8 px-2 text-xs border border-slate-300 rounded font-mono"
                            placeholder="#ffffff"
                        />
                    </div>
                </div>
            </div>

            {/* תיאור */}
            <div className="space-y-2 p-3 bg-slate-50 rounded-lg">
                <Label className="text-xs font-bold text-slate-700">עיצוב התיאור</Label>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <Label className="text-[11px] text-slate-600 mb-1 block">פונט</Label>
                        <Select value={form.description_font_family} onValueChange={(v) => update('description_font_family', v)}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {FONT_FAMILIES.map(f => (
                                    <SelectItem key={f.value} value={f.value} style={{ fontFamily: f.value }}>
                                        {f.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <Label className="text-[11px] text-slate-600 mb-1 block">גודל</Label>
                        <Select value={form.description_font_size} onValueChange={(v) => update('description_font_size', v)}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {FONT_SIZES.map(s => (
                                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div>
                    <Label className="text-[11px] text-slate-600 mb-1 block">צבע התיאור</Label>
                    <div className="flex items-center gap-2">
                        <input
                            type="color"
                            value={form.description_color}
                            onChange={(e) => update('description_color', e.target.value)}
                            className="w-10 h-8 rounded border border-slate-300 cursor-pointer"
                        />
                        <input
                            type="text"
                            value={form.description_color}
                            onChange={(e) => update('description_color', e.target.value)}
                            className="flex-1 h-8 px-2 text-xs border border-slate-300 rounded font-mono"
                            placeholder="#e2e8f0"
                        />
                    </div>
                </div>
            </div>

            {/* רקע */}
            <div className="space-y-2 p-3 bg-slate-50 rounded-lg">
                <Label className="text-xs font-bold text-slate-700">רקע הבאנר</Label>
                <div>
                    <Label className="text-[11px] text-slate-600 mb-1 block">סוג רקע</Label>
                    <Select value={form.background_type} onValueChange={(v) => update('background_type', v)}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="solid">צבע אחיד</SelectItem>
                            <SelectItem value="gradient">גרדיאנט (2 צבעים)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label className="text-[11px] text-slate-600 mb-1 block">
                        {form.background_type === 'gradient' ? 'צבע התחלה' : 'צבע רקע'}
                    </Label>
                    <div className="flex items-center gap-2">
                        <input
                            type="color"
                            value={form.background_color}
                            onChange={(e) => update('background_color', e.target.value)}
                            className="w-10 h-8 rounded border border-slate-300 cursor-pointer"
                        />
                        <input
                            type="text"
                            value={form.background_color}
                            onChange={(e) => update('background_color', e.target.value)}
                            className="flex-1 h-8 px-2 text-xs border border-slate-300 rounded font-mono"
                        />
                    </div>
                </div>
                {form.background_type === 'gradient' && (
                    <div>
                        <Label className="text-[11px] text-slate-600 mb-1 block">צבע סיום</Label>
                        <div className="flex items-center gap-2">
                            <input
                                type="color"
                                value={form.background_color_2}
                                onChange={(e) => update('background_color_2', e.target.value)}
                                className="w-10 h-8 rounded border border-slate-300 cursor-pointer"
                            />
                            <input
                                type="text"
                                value={form.background_color_2}
                                onChange={(e) => update('background_color_2', e.target.value)}
                                className="flex-1 h-8 px-2 text-xs border border-slate-300 rounded font-mono"
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}