import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Palette, Loader2 } from 'lucide-react';
import { renderCoverPreviewDataUrl } from '@/lib/newsletterPdf';

export default function NewsletterCoverDesigner({ value, onChange, disabled }) {
    const [preview, setPreview] = useState(null);
    const [rendering, setRendering] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setRendering(true);
        const timer = setTimeout(() => {
            try {
                const dataUrl = renderCoverPreviewDataUrl(value);
                if (!cancelled) setPreview(dataUrl);
            } catch {} finally {
                if (!cancelled) setRendering(false);
            }
        }, 250);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [value?.title, value?.subtitle, value?.date_text, value?.issue_number]);

    const set = (key) => (e) => {
        const raw = e.target.value;
        onChange({ ...value, [key]: key === 'issue_number' ? Number(raw) || 0 : raw });
    };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                    <div className="bg-teal-50 p-2 rounded-lg"><Palette className="w-5 h-5 text-teal-600" /></div>
                    עיצוב עמוד השער
                </CardTitle>
            </CardHeader>
            <CardContent className="p-6 grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <div>
                        <Label className="text-xs font-bold text-slate-600 mb-1.5 block">מספר הגיליון</Label>
                        <Input
                            type="number"
                            min="1"
                            value={value.issue_number}
                            onChange={set('issue_number')}
                            disabled={disabled}
                            className="font-bold text-lg"
                        />
                    </div>
                    <div>
                        <Label className="text-xs font-bold text-slate-600 mb-1.5 block">כותרת</Label>
                        <Input value={value.title} onChange={set('title')} disabled={disabled} placeholder="ניוזלטר המבצעים" />
                    </div>
                    <div>
                        <Label className="text-xs font-bold text-slate-600 mb-1.5 block">כיתוב משנה</Label>
                        <Input value={value.subtitle} onChange={set('subtitle')} disabled={disabled} placeholder="כל המבצעים של השבוע במקום אחד" />
                    </div>
                    <div>
                        <Label className="text-xs font-bold text-slate-600 mb-1.5 block">כיתוב תאריך</Label>
                        <Input value={value.date_text} onChange={set('date_text')} disabled={disabled} placeholder="מבצעי 16.09 – 23.09.2026" />
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                        הלוגו של פרסום המונים, תג הגיליון והכיתובים יעוצבו אוטומטית בעמוד השער ובכל עמודי הגיליון.
                    </p>
                </div>
                <div className="flex flex-col">
                    <div className="text-xs font-bold text-slate-500 mb-2 flex items-center gap-2">
                        תצוגה מקדימה
                        {rendering && <Loader2 className="w-3 h-3 animate-spin text-teal-500" />}
                    </div>
                    <div className="flex-1 rounded-2xl overflow-hidden border-2 border-slate-200 shadow-inner bg-slate-100 min-h-[300px] flex items-center justify-center">
                        {preview ? (
                            <img src={preview} alt="תצוגה מקדימה של עמוד השער" className="w-full h-auto block" />
                        ) : (
                            <Loader2 className="w-8 h-8 animate-spin text-slate-300" />
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}