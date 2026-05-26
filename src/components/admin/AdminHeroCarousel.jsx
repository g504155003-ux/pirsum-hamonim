import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Loader2, Search, Plus, X, ChevronUp, ChevronDown, Sparkles } from 'lucide-react';

// ניהול קרוסלת ה-Hero בעמוד הבית.
// - טוגל בין הריבוע הקיים ("בעל עסק? הצטרף אלינו!") לבין הקרוסלה.
// - חיפוש עסקים והוספתם לקרוסלה.
// - שינוי סדר באמצעות חצים, הסרה.
export default function AdminHeroCarousel() {
    const [mode, setMode] = useState('join'); // 'join' | 'carousel'
    const [carouselItems, setCarouselItems] = useState([]);
    const [allBusinesses, setAllBusinesses] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [modeSetting, items, businesses] = await Promise.all([
                base44.entities.SystemSetting.filter({ key: 'hero_box_mode' }).catch(() => []),
                base44.entities.HeroCarouselBusiness.filter({}, 'order').catch(() => []),
                base44.entities.Business.filter({ is_active: true }, undefined, 1000).catch(() => []),
            ]);
            const currentMode = modeSetting?.[0]?.value === 'carousel' ? 'carousel' : 'join';
            setMode(currentMode);

            const safeBusinesses = Array.isArray(businesses) ? businesses : [];
            setAllBusinesses(safeBusinesses);

            // העשרת פריטי הקרוסלה בנתוני העסק
            const enriched = (Array.isArray(items) ? items : []).map(item => ({
                ...item,
                business: safeBusinesses.find(b => b.id === item.business_id) || null,
            }));
            setCarouselItems(enriched);
        } catch (e) {
            console.error('Failed to load hero carousel data:', e);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    const handleToggleMode = async (checked) => {
        const newMode = checked ? 'carousel' : 'join';
        try {
            const existing = await base44.entities.SystemSetting.filter({ key: 'hero_box_mode' });
            if (existing?.length) {
                await base44.entities.SystemSetting.update(existing[0].id, { value: newMode, is_enabled: true });
            } else {
                await base44.entities.SystemSetting.create({ key: 'hero_box_mode', value: newMode, is_enabled: true });
            }
            setMode(newMode);
        } catch (e) {
            console.error('Failed to toggle hero box mode:', e);
            alert('שגיאה בעדכון מצב התצוגה.');
        }
    };

    const handleAddBusiness = async (business) => {
        if (carouselItems.some(item => item.business_id === business.id)) {
            alert('העסק כבר נמצא בקרוסלה.');
            return;
        }
        setIsSaving(true);
        try {
            const maxOrder = carouselItems.reduce((max, item) => Math.max(max, item.order || 0), 0);
            const created = await base44.entities.HeroCarouselBusiness.create({
                business_id: business.id,
                order: maxOrder + 1,
                is_active: true,
            });
            setCarouselItems(prev => [...prev, { ...created, business }]);
            setSearchTerm('');
        } catch (e) {
            console.error('Failed to add business to carousel:', e);
            alert('שגיאה בהוספת העסק לקרוסלה.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleRemove = async (itemId) => {
        if (!confirm('להסיר את העסק מהקרוסלה?')) return;
        setIsSaving(true);
        try {
            await base44.entities.HeroCarouselBusiness.delete(itemId);
            setCarouselItems(prev => prev.filter(item => item.id !== itemId));
        } catch (e) {
            console.error('Failed to remove from carousel:', e);
            alert('שגיאה בהסרה.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleMove = async (index, direction) => {
        const newIndex = index + direction;
        if (newIndex < 0 || newIndex >= carouselItems.length) return;

        const reordered = [...carouselItems];
        [reordered[index], reordered[newIndex]] = [reordered[newIndex], reordered[index]];

        // החלפת order של שני הפריטים בלבד (מינימום עדכונים)
        const itemA = reordered[index];
        const itemB = reordered[newIndex];
        const tempOrder = itemA.order;
        reordered[index] = { ...itemA, order: itemB.order };
        reordered[newIndex] = { ...itemB, order: tempOrder };

        setCarouselItems(reordered);
        setIsSaving(true);
        try {
            await Promise.all([
                base44.entities.HeroCarouselBusiness.update(reordered[index].id, { order: reordered[index].order }),
                base44.entities.HeroCarouselBusiness.update(reordered[newIndex].id, { order: reordered[newIndex].order }),
            ]);
        } catch (e) {
            console.error('Failed to reorder:', e);
            alert('שגיאה בעדכון הסדר.');
            await loadData();
        } finally {
            setIsSaving(false);
        }
    };

    // חיפוש עסקים — לא כולל את אלו שכבר בקרוסלה
    const filteredSearch = searchTerm.trim().length >= 2
        ? allBusinesses
            .filter(b =>
                b.name?.toLowerCase().includes(searchTerm.toLowerCase()) &&
                !carouselItems.some(item => item.business_id === b.id)
            )
            .slice(0, 6)
        : [];

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                    <div className="bg-pink-50 p-2 rounded-lg"><Sparkles className="w-5 h-5 text-pink-600" /></div>
                    קרוסלת עסקים בעמוד הבית
                </CardTitle>
            </CardHeader>
            <CardContent className="p-6 sm:p-8">
                {/* טוגל מצב */}
                <div className="flex items-center justify-between p-4 bg-pink-50 rounded-xl border border-pink-200 mb-6">
                    <div>
                        <h3 className="font-bold text-pink-900">הצג קרוסלת עסקים במקום הריבוע "בעל עסק? הצטרף אלינו!"</h3>
                        <p className="text-sm text-pink-700 mt-1">
                            כאשר מופעל — הריבוע הקיים יוסר ובמקומו תוצג קרוסלת עסקים מתחלפת.
                        </p>
                    </div>
                    <Switch
                        checked={mode === 'carousel'}
                        onCheckedChange={handleToggleMode}
                        className="data-[state=checked]:bg-pink-600"
                    />
                </div>

                {/* חיפוש והוספה */}
                <div className="mb-6">
                    <label className="text-sm font-bold text-slate-700 mb-2 block">הוספת עסק לקרוסלה</label>
                    <div className="relative">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            placeholder="חפש עסק לפי שם..."
                            className="pr-10"
                        />
                    </div>
                    {filteredSearch.length > 0 && (
                        <div className="mt-2 border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-64 overflow-y-auto">
                            {filteredSearch.map(b => (
                                <div key={b.id} className="flex items-center justify-between p-3 hover:bg-slate-50">
                                    <div className="min-w-0 flex-1">
                                        <div className="font-semibold text-slate-900 truncate">{b.name}</div>
                                        <div className="text-xs text-slate-500 truncate">{b.categories?.slice(0, 2).join(', ')}</div>
                                    </div>
                                    <Button
                                        size="sm"
                                        onClick={() => handleAddBusiness(b)}
                                        disabled={isSaving}
                                        className="bg-teal-600 hover:bg-teal-700 text-white"
                                    >
                                        <Plus className="w-4 h-4 ml-1" />
                                        הוסף
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* רשימת עסקים בקרוסלה */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-slate-900">
                            עסקים בקרוסלה ({carouselItems.length})
                        </h3>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
                    ) : carouselItems.length === 0 ? (
                        <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                            <Sparkles className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                            <p className="text-slate-500 text-sm">אין כרגע עסקים בקרוסלה. חפש עסק למעלה והוסף אותו.</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {carouselItems.map((item, index) => (
                                <div key={item.id} className="flex items-center gap-3 p-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-all">
                                    <div className="flex flex-col gap-1">
                                        <button
                                            type="button"
                                            onClick={() => handleMove(index, -1)}
                                            disabled={isSaving || index === 0}
                                            className="h-6 w-6 flex items-center justify-center rounded border border-pink-200 bg-pink-50 hover:bg-pink-100 disabled:opacity-40 disabled:cursor-not-allowed"
                                            title="הקדם"
                                        >
                                            <ChevronUp className="w-3.5 h-3.5 text-pink-700" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleMove(index, 1)}
                                            disabled={isSaving || index === carouselItems.length - 1}
                                            className="h-6 w-6 flex items-center justify-center rounded border border-pink-200 bg-pink-50 hover:bg-pink-100 disabled:opacity-40 disabled:cursor-not-allowed"
                                            title="אחר"
                                        >
                                            <ChevronDown className="w-3.5 h-3.5 text-pink-700" />
                                        </button>
                                    </div>

                                    {item.business?.image_urls?.[0] && (
                                        <img
                                            src={item.business.image_urls[0]}
                                            alt={item.business.name}
                                            className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                                        />
                                    )}

                                    <div className="flex-1 min-w-0">
                                        <div className="font-semibold text-slate-900 truncate">
                                            {item.business?.name || <span className="text-red-500">עסק לא נמצא</span>}
                                        </div>
                                        <div className="text-xs text-slate-500 truncate">
                                            {item.business?.categories?.slice(0, 3).join(', ')}
                                        </div>
                                    </div>

                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleRemove(item.id)}
                                        disabled={isSaving}
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    >
                                        <X className="w-4 h-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}