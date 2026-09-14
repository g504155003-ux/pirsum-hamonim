import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Store, LayoutTemplate, MousePointerClick } from 'lucide-react';

/**
 * בחירת יעד הקישור ופורמט השליחה בראש חלון 'שליחת פרסום'.
 * מוצג רק כשלעסק יש דפי נחיתה. בבחירת דף נחיתה נחשפת בחירת פורמט:
 * 'link' — מייל מעוצב עם קישור לדף הנחיתה, 'landing' — שליחת הדף נחיתה במייל.
 * value: { type: 'business' } | { type: 'landing', id, name, emailFormat }
 */
export default function PromotionTargetSelector({ business, value, onChange }) {
    const { data: landingPages = [] } = useQuery({
        queryKey: ['businessLandingPages', business?.id],
        queryFn: async () => {
            const res = await base44.entities.LandingPage.filter({ business_id: business.id });
            return res || [];
        },
        enabled: !!business?.id,
        staleTime: 30000
    });

    // כשאין דפי נחיתה — אין ממה לבחור, ויעד השליחה נקבע אוטומטית לדף העסק.
    // כשקיימים דפי נחיתה — נדרשת בחירה מפורשת ברשימה, ורק אחריה שאר החלון נפתח.
    useEffect(() => {
        if (!business?.id || value) return;
        if (landingPages.length === 0) {
            onChange({ type: 'business' });
        }
    }, [landingPages, business?.id]);

    if (landingPages.length === 0) return null;

    const selectedLanding = value?.type === 'landing' ? landingPages.find((p) => p.id === value.id) : null;

    const handleSelect = (selected) => {
        if (selected === 'business') {
            onChange({ type: 'business' });
            return;
        }
        const page = landingPages.find((p) => p.id === selected);
        if (page) onChange({ type: 'landing', id: page.id, name: page.name, emailFormat: 'link' });
    };

    return (
        <div className={`rounded-2xl p-5 transition-all ${
            value
                ? 'bg-slate-50 border border-slate-200'
                : 'bg-gradient-to-l from-teal-100 via-teal-50 to-white border-2 border-teal-500 shadow-lg shadow-teal-500/20'
        }`}>
            <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-xl ${value ? 'bg-slate-200' : 'bg-teal-500 animate-pulse shadow-md shadow-teal-500/40'}`}>
                    <MousePointerClick className="w-5 h-5 text-white" />
                </div>
                <Label className={`text-sm font-extrabold block text-right flex-1 ${value ? 'text-slate-900' : 'text-teal-800'}`}>
                    {value ? 'מה יישלח? ניתן לשנות בכל עת' : 'שלב ראשון — יש לבחור מתוך הרשימה את העמוד שברצונך לשלוח במייל. רק לאחר הבחירה תיפתח אפשרות ההמשך'}
                </Label>
            </div>
            <Select dir="rtl" value={selectedLanding ? selectedLanding.id : (value?.type === 'business' ? 'business' : undefined)} onValueChange={handleSelect}>
                <SelectTrigger className={`w-full h-14 text-right font-bold text-base transition-all ${!value ? 'border-2 border-teal-500 bg-white ring-4 ring-teal-500/25 shadow-md' : ''}`}>
                    <SelectValue placeholder={value ? 'בחר את העמוד שאליו יגיעו הנמענים' : 'לחץ כאן ובחר עכשיו את העמוד שיישלח'} />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="business" className="text-right">
                        <Store className="w-4 h-4 text-slate-500 ml-2" />
                        דף העסק
                    </SelectItem>
                    {landingPages.map((page) => (
                        <SelectItem key={page.id} value={page.id} className="text-right">
                            <LayoutTemplate className="w-4 h-4 text-violet-600 ml-2" />
                            {page.name || 'דף נחיתה'}
                            {page.is_active && <span className="bg-teal-100 text-teal-700 text-xs font-bold px-2 py-0.5 rounded-full mr-2">פעיל</span>}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {selectedLanding && (
                <div className="grid grid-cols-2 gap-3 mt-4">
                    <button
                        type="button"
                        onClick={() => onChange({ ...value, emailFormat: 'link' })}
                        className={`p-4 rounded-xl border-2 text-center transition-all ${
                            value?.emailFormat !== 'landing'
                                ? 'border-teal-500 bg-white shadow-md ring-2 ring-teal-500/20'
                                : 'border-transparent bg-white hover:border-slate-200'
                        }`}>
                        <div className="text-2xl mb-1">🔗</div>
                        <div className="font-bold text-sm text-slate-900">קישור לדף הנחיתה</div>
                        <div className="text-xs text-slate-500 mt-1">מייל מעוצב עם קישור לדף</div>
                    </button>
                    <button
                        type="button"
                        onClick={() => onChange({ ...value, emailFormat: 'landing' })}
                        className={`p-4 rounded-xl border-2 text-center transition-all ${
                            value?.emailFormat === 'landing'
                                ? 'border-teal-500 bg-white shadow-md ring-2 ring-teal-500/20'
                                : 'border-transparent bg-white hover:border-slate-200'
                        }`}>
                        <div className="text-2xl mb-1">🎨</div>
                        <div className="font-bold text-sm text-slate-900">שליחת הדף נחיתה במייל</div>
                        <div className="text-xs text-slate-500 mt-1">המייל בעיצוב הדף</div>
                    </button>
                </div>
            )}
        </div>
    );
}