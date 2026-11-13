import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Megaphone, AlertTriangle } from 'lucide-react';
import { BANNER_SETTING_KEY } from '@/components/home/HomeBanners';
import { EASYCLICK_BANNER_URL } from '@/lib/externalBanner';

export default function AdminBannerModeToggle() {
    const queryClient = useQueryClient();
    const [useExternal, setUseExternal] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [msg, setMsg] = useState('');

    useEffect(() => {
        base44.entities.BannerDisplaySetting.filter({ key: BANNER_SETTING_KEY })
            .then(rows => setUseExternal(rows[0]?.use_external_banner === true))
            .catch(() => {})
            .finally(() => setIsLoading(false));
    }, []);

    const handleChange = async (value) => {
        setIsSaving(true);
        setUseExternal(value);
        try {
            const rows = await base44.entities.BannerDisplaySetting.filter({ key: BANNER_SETTING_KEY });
            if (rows[0]) {
                await base44.entities.BannerDisplaySetting.update(rows[0].id, {
                    use_external_banner: value,
                    script_url: EASYCLICK_BANNER_URL,
                });
            } else {
                await base44.entities.BannerDisplaySetting.create({
                    key: BANNER_SETTING_KEY,
                    use_external_banner: value,
                    script_url: EASYCLICK_BANNER_URL,
                });
            }
            queryClient.invalidateQueries({ queryKey: ['bannerDisplaySetting'] });
            setMsg(value ? '✅ הבאנר החיצוני מוצג בדף הבית' : '✅ חזרת לבאנרים הקיימים');
            setTimeout(() => setMsg(''), 3000);
        } catch (err) {
            setUseExternal(!value);
            setMsg('❌ שגיאה בשמירה: ' + (err?.message || ''));
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className={`rounded-2xl border p-4 ${useExternal ? 'bg-teal-50 border-teal-300' : 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center flex-shrink-0">
                        <Megaphone className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="font-bold text-slate-900 text-sm">הצג באנר Easy-click באזור הבאנרים בדף הבית</div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            כשהמתג פעיל — הבאנר החיצוני מוצג במקום שני הבאנרים הקיימים. כיבוי המתג מחזיר את הבאנרים הקיימים כמו שהם.
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <Label htmlFor="external-banner-toggle" className="text-xs font-bold text-slate-600 cursor-pointer">
                        {useExternal ? 'פעיל' : 'כבוי'}
                    </Label>
                    <Switch
                        id="external-banner-toggle"
                        checked={useExternal}
                        disabled={isLoading || isSaving}
                        onCheckedChange={handleChange}
                    />
                </div>
            </div>

            {useExternal && (
                <div className="mt-3 flex items-center gap-2 text-xs text-teal-800 bg-white/70 border border-teal-200 rounded-lg px-3 py-2">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    הבאנרים הקיימים מוסתרים כרגע בדף הבית — הם נשמרים כאן ומוחזרים בכיבוי המתג.
                </div>
            )}

            {msg && <div className="mt-2 text-xs font-bold text-slate-700">{msg}</div>}
        </div>
    );
}