import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Star, X, Search, ChevronUp, ChevronDown, Building2, Image as ImageIcon, ExternalLink, Pencil } from 'lucide-react';
import { Input } from '@/components/ui/input';
import CustomBannerForm from './CustomBannerForm';
import { INTERNAL_PAGES } from './internalPages';

const MAX_BANNERS = 2;

// המרה מהמבנה הישן (מערך של ID-ים) למבנה החדש (מערך של אובייקטים)
const normalizeBanners = (raw) => {
    if (!Array.isArray(raw)) return [];
    return raw.map(item => {
        if (typeof item === 'string') {
            return { type: 'business', business_id: item };
        }
        return item;
    });
};

export default function AdminFeaturedBanners() {
    const [banners, setBanners] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [savedMsg, setSavedMsg] = useState('');
    const [mode, setMode] = useState('business'); // 'business' | 'custom'
    const [editingIdx, setEditingIdx] = useState(null); // index של באנר מותאם בעריכה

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
                    const parsed = JSON.parse(settings[0].value || '[]');
                    setBanners(normalizeBanners(parsed));
                } catch { /* empty */ }
            }
        });
    }, []);

    const handleAddBusiness = (businessId) => {
        setBanners(prev => {
            // אם העסק כבר ברשימה — נסיר אותו
            const existingIdx = prev.findIndex(b => b.type === 'business' && b.business_id === businessId);
            if (existingIdx !== -1) {
                return prev.filter((_, i) => i !== existingIdx);
            }
            // אם הגענו למקסימום — נחליף את הראשון
            if (prev.length >= MAX_BANNERS) {
                return [...prev.slice(1), { type: 'business', business_id: businessId }];
            }
            return [...prev, { type: 'business', business_id: businessId }];
        });
    };

    const handleAddCustom = (customBanner) => {
        // מצב עריכה — מעדכן את הבאנר הקיים
        if (editingIdx !== null) {
            setBanners(prev => prev.map((b, i) => i === editingIdx ? customBanner : b));
            setEditingIdx(null);
            return;
        }
        // מצב הוספה
        setBanners(prev => {
            if (prev.length >= MAX_BANNERS) {
                return [...prev.slice(1), customBanner];
            }
            return [...prev, customBanner];
        });
    };

    const handleStartEdit = (index) => {
        setMode('custom');
        setEditingIdx(index);
    };

    const handleCancelEdit = () => {
        setEditingIdx(null);
    };

    const handleRemove = (index) => {
        setBanners(prev => prev.filter((_, i) => i !== index));
        if (editingIdx === index) setEditingIdx(null);
    };

    const handleMove = (index, direction) => {
        setBanners(prev => {
            const newArr = [...prev];
            const targetIdx = index + direction;
            if (targetIdx < 0 || targetIdx >= newArr.length) return prev;
            [newArr[index], newArr[targetIdx]] = [newArr[targetIdx], newArr[index]];
            return newArr;
        });
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const payload = JSON.stringify(banners);
            console.log('[FeaturedBanners] saving payload, length:', payload.length, 'banners:', banners);
            const settings = await base44.entities.SystemSetting.filter({ key: 'featured_banners' });
            let saved;
            if (settings.length > 0) {
                saved = await base44.entities.SystemSetting.update(settings[0].id, { value: payload });
            } else {
                saved = await base44.entities.SystemSetting.create({
                    key: 'featured_banners',
                    value: payload,
                    is_enabled: true
                });
            }
            console.log('[FeaturedBanners] saved successfully, value length:', saved?.value?.length);
            // אימות מיידי — קוראים מחדש מהשרת לוודא ששמור
            const verify = await base44.entities.SystemSetting.filter({ key: 'featured_banners' });
            const verifyValue = verify?.[0]?.value || '';
            console.log('[FeaturedBanners] verified from server, length:', verifyValue.length);
            if (verifyValue.length !== payload.length) {
                console.warn('[FeaturedBanners] ⚠️ MISMATCH — payload truncated!', { sent: payload.length, got: verifyValue.length });
                setSavedMsg(`⚠️ נשמר חלקית (${verifyValue.length}/${payload.length} תווים)`);
            } else {
                setSavedMsg('✅ נשמר בהצלחה!');
            }
            setTimeout(() => setSavedMsg(''), 5000);
        } catch (err) {
            console.error('[FeaturedBanners] save error:', err);
            setSavedMsg('❌ שגיאה בשמירה: ' + (err?.message || ''));
        } finally {
            setIsSaving(false);
        }
    };

    const filtered = allBusinesses.filter(b =>
        b.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const isFull = banners.length >= MAX_BANNERS;

    // עזר לשליפת שם עסק לפי ID
    const getBusinessById = (id) => allBusinesses.find(b => b.id === id);

    // עזר לתיאור קישור
    const getLinkLabel = (banner) => {
        if (banner.link_type === 'internal') {
            const page = INTERNAL_PAGES.find(p => p.value === banner.link_url);
            return page ? `עמוד: ${page.label}` : `עמוד: ${banner.link_url}`;
        }
        if (banner.link_type === 'external') return `קישור חיצוני: ${banner.link_url}`;
        return 'ללא קישור';
    };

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
                    בחר עד {MAX_BANNERS} באנרים שיוצגו בעמוד הבית — עסקים מהאתר, או באנרים מותאמים אישית (תמונה + טקסט).
                </p>

                {/* Selected Banners */}
                <div>
                    <h4 className="font-bold text-slate-800 mb-3">
                        באנרים נבחרים ({banners.length}/{MAX_BANNERS})
                        <span className="text-xs font-normal text-slate-500 mr-2">— הראשון יוצג מימין</span>
                    </h4>
                    {banners.length === 0 ? (
                        <div className="text-sm text-slate-400 bg-slate-50 rounded-xl p-4 text-center">
                            אין באנרים נבחרים
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {banners.map((banner, idx) => {
                                const business = banner.type === 'business' ? getBusinessById(banner.business_id) : null;
                                return (
                                    <div key={idx} className="flex items-center gap-3 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                                        <span className="bg-amber-500 text-white text-xs font-black w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0">
                                            {idx + 1}
                                        </span>

                                        {banner.type === 'business' ? (
                                            <>
                                                {business?.image_urls?.[0] ? (
                                                    <img src={business.image_urls[0]} alt="" className="w-10 h-10 rounded object-cover flex-shrink-0" />
                                                ) : (
                                                    <div className="w-10 h-10 rounded bg-teal-100 flex items-center justify-center flex-shrink-0">
                                                        <Building2 className="w-5 h-5 text-teal-600" />
                                                    </div>
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-bold text-slate-900 truncate text-sm">
                                                        {business?.name || `עסק (${banner.business_id})`}
                                                    </div>
                                                    <div className="text-xs text-amber-700">באנר עסק</div>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                {(() => {
                                                    const thumb = banner.image_urls?.[0] || banner.image_url;
                                                    return thumb ? (
                                                        <img src={thumb} alt="" className="w-10 h-10 rounded object-cover flex-shrink-0" />
                                                    ) : (
                                                        <div className="w-10 h-10 rounded bg-amber-100 flex items-center justify-center flex-shrink-0">
                                                            <ImageIcon className="w-5 h-5 text-amber-600" />
                                                        </div>
                                                    );
                                                })()}
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-bold text-slate-900 truncate text-sm flex items-center gap-2">
                                                        {banner.title}
                                                        {(banner.image_urls?.length > 1) && (
                                                            <span className="text-[10px] bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded-full font-bold">
                                                                {banner.image_urls.length} תמונות
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-amber-700 flex items-center gap-1 truncate">
                                                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                                        {getLinkLabel(banner)}
                                                    </div>
                                                </div>
                                            </>
                                        )}

                                        {/* סידור */}
                                        <div className="flex flex-col gap-0.5 flex-shrink-0">
                                            <button
                                                onClick={() => handleMove(idx, -1)}
                                                disabled={idx === 0}
                                                className="text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed"
                                                title="העבר ימינה"
                                            >
                                                <ChevronUp className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleMove(idx, 1)}
                                                disabled={idx === banners.length - 1}
                                                className="text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed"
                                                title="העבר שמאלה"
                                            >
                                                <ChevronDown className="w-4 h-4" />
                                            </button>
                                        </div>

                                        {/* כפתור עריכה — רק לבאנרים מותאמים */}
                                        {banner.type === 'custom' && (
                                            <button
                                                onClick={() => handleStartEdit(idx)}
                                                className={`flex-shrink-0 transition-colors ${
                                                    editingIdx === idx
                                                        ? 'text-teal-600'
                                                        : 'text-slate-500 hover:text-teal-600'
                                                }`}
                                                title="ערוך באנר"
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </button>
                                        )}

                                        <button
                                            onClick={() => handleRemove(idx)}
                                            className="text-red-500 hover:text-red-700 flex-shrink-0"
                                            title="הסר"
                                        >
                                            <X className="w-5 h-5" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Mode tabs */}
                <div className="border-t border-slate-200 pt-4">
                    <div className="flex gap-2 mb-4">
                        <button
                            onClick={() => setMode('business')}
                            className={`flex-1 px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${
                                mode === 'business' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            <Building2 className="w-4 h-4 inline ml-1" />
                            הוסף באנר עסק
                        </button>
                        <button
                            onClick={() => setMode('custom')}
                            className={`flex-1 px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${
                                mode === 'custom' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            <ImageIcon className="w-4 h-4 inline ml-1" />
                            הוסף באנר מותאם
                        </button>
                    </div>

                    {mode === 'business' && (
                        <div className="space-y-3">
                            <div className="relative">
                                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                <Input
                                    placeholder="חפש עסק..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="pr-9"
                                />
                            </div>
                            <div className="max-h-80 overflow-y-auto space-y-2 border border-slate-100 rounded-xl p-2">
                                {filtered.slice(0, 50).map(business => {
                                    const isSelected = banners.some(b => b.type === 'business' && b.business_id === business.id);
                                    const canAdd = !isSelected && !isFull;
                                    return (
                                        <button
                                            key={business.id}
                                            onClick={() => handleAddBusiness(business.id)}
                                            disabled={!isSelected && isFull}
                                            className={`w-full flex items-center gap-3 p-3 rounded-xl text-right transition-all ${
                                                isSelected
                                                    ? 'bg-amber-50 border-2 border-amber-300'
                                                    : canAdd
                                                        ? 'hover:bg-slate-50 border-2 border-transparent'
                                                        : 'opacity-40 cursor-not-allowed border-2 border-transparent'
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
                        </div>
                    )}

                    {mode === 'custom' && (
                        <CustomBannerForm
                            onAdd={handleAddCustom}
                            onCancel={handleCancelEdit}
                            initialBanner={editingIdx !== null ? banners[editingIdx] : null}
                            disabled={editingIdx === null && isFull}
                        />
                    )}

                    {isFull && editingIdx === null && (
                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2 mt-3 text-center">
                            ⚠️ הגעת למקסימום של {MAX_BANNERS} באנרים. הסר באנר קיים כדי להוסיף חדש.
                        </p>
                    )}
                </div>

                <div className="flex items-center gap-4 border-t border-slate-200 pt-4">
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