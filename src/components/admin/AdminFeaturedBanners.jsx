import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Star, X, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function AdminFeaturedBanners() {
    const [selectedIds, setSelectedIds] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [savedMsg, setSavedMsg] = useState('');

    const { data: allBusinesses = [] } = useQuery({
        queryKey: ['allBusinessesForAdmin'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }),
        staleTime: 1000 * 60 * 5,
    });

    // Load current settings
    useEffect(() => {
        base44.entities.SystemSetting.filter({ key: 'featured_banners' }).then(settings => {
            if (settings.length > 0) {
                try {
                    setSelectedIds(JSON.parse(settings[0].value || '[]'));
                } catch {}
            }
        });
    }, []);

    const handleToggle = (businessId) => {
        setSelectedIds(prev => {
            if (prev.includes(businessId)) {
                return prev.filter(id => id !== businessId);
            }
            if (prev.length >= 2) {
                return [prev[1], businessId]; // Replace oldest
            }
            return [...prev, businessId];
        });
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const settings = await base44.entities.SystemSetting.filter({ key: 'featured_banners' });
            if (settings.length > 0) {
                await base44.entities.SystemSetting.update(settings[0].id, {
                    value: JSON.stringify(selectedIds)
                });
            } else {
                await base44.entities.SystemSetting.create({
                    key: 'featured_banners',
                    value: JSON.stringify(selectedIds),
                    is_enabled: true
                });
            }
            setSavedMsg('✅ נשמר בהצלחה!');
            setTimeout(() => setSavedMsg(''), 3000);
        } catch (e) {
            setSavedMsg('❌ שגיאה בשמירה');
        } finally {
            setIsSaving(false);
        }
    };

    const filtered = allBusinesses.filter(b =>
        b.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectedBusinesses = selectedIds.map(id => allBusinesses.find(b => b.id === id)).filter(Boolean);

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-3 text-slate-900 text-xl font-bold">
                    <div className="w-1 h-8 bg-amber-500 rounded-full"></div>
                    <Star className="w-5 h-5 text-amber-500" />
                    ניהול באנרים מומלצים (Double Featured)
                </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
                <p className="text-sm text-slate-500">
                    בחר עד 2 עסקים שיוצגו בבאנרים המודגשים מתחת לכותרת הראשית בעמוד הבית.
                </p>

                {/* Selected */}
                {selectedBusinesses.length > 0 && (
                    <div>
                        <h4 className="font-bold text-slate-800 mb-3">עסקים נבחרים ({selectedBusinesses.length}/2):</h4>
                        <div className="flex flex-wrap gap-2">
                            {selectedBusinesses.map(b => (
                                <div key={b.id} className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-xl font-semibold text-sm">
                                    {b.image_urls?.[0] && (
                                        <img src={b.image_urls[0]} alt="" className="w-6 h-6 rounded object-cover" />
                                    )}
                                    {b.name}
                                    <button onClick={() => handleToggle(b.id)} className="hover:text-red-600">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Search */}
                <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <Input
                        placeholder="חפש עסק לבאנר..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="pr-9"
                    />
                </div>

                {/* List */}
                <div className="max-h-80 overflow-y-auto space-y-2 border border-slate-100 rounded-xl p-2">
                    {filtered.slice(0, 50).map(business => {
                        const isSelected = selectedIds.includes(business.id);
                        return (
                            <button
                                key={business.id}
                                onClick={() => handleToggle(business.id)}
                                className={`w-full flex items-center gap-3 p-3 rounded-xl text-right transition-all ${
                                    isSelected
                                        ? 'bg-amber-50 border-2 border-amber-300'
                                        : 'hover:bg-slate-50 border-2 border-transparent'
                                }`}
                            >
                                {business.image_urls?.[0] ? (
                                    <img src={business.image_urls[0]} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                                ) : (
                                    <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center flex-shrink-0 font-black text-teal-600">
                                        {business.name?.charAt(0)}
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <div className="font-bold text-slate-900 truncate">{business.name}</div>
                                    <div className="text-xs text-slate-400 truncate">{business.description?.substring(0, 60)}</div>
                                </div>
                                {isSelected && (
                                    <span className="text-amber-500 text-xs font-bold flex-shrink-0">✓ נבחר</span>
                                )}
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-4">
                    <Button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="bg-amber-500 hover:bg-amber-600 text-white font-bold"
                    >
                        {isSaving ? 'שומר...' : 'שמור באנרים'}
                    </Button>
                    {savedMsg && <span className="text-sm font-medium">{savedMsg}</span>}
                </div>
            </CardContent>
        </Card>
    );
}