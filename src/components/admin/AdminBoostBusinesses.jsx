import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Search, Plus, Trophy } from 'lucide-react';
import BoostedBusinessRow from '@/components/admin/BoostedBusinessRow';

export default function AdminBoostBusinesses() {
    const [allBusinesses, setAllBusinesses] = useState([]);
    const [boostedBusinesses, setBoostedBusinesses] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [adminEmail, setAdminEmail] = useState(null);

    useEffect(() => {
        base44.auth.me()
            .then(u => setAdminEmail((u?.email || '').toLowerCase()))
            .catch(() => setAdminEmail(null));
    }, []);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const businesses = await base44.entities.Business.filter({ is_active: true }, undefined, 1000);
            const arr = Array.isArray(businesses) ? businesses : [];
            setAllBusinesses(arr);

            const boosted = arr
                .filter(b => (b.admin_boost_rank || 0) > 0)
                .sort((a, b) => (a.admin_boost_rank || 0) - (b.admin_boost_rank || 0));
            setBoostedBusinesses(boosted);
        } catch (error) {
            console.error('Failed to load businesses:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    const boostedIds = useMemo(() => new Set(boostedBusinesses.map(b => b.id)), [boostedBusinesses]);

    const searchResults = useMemo(() => {
        const term = searchTerm.trim();
        const termLower = term.toLowerCase();
        if (!term) return [];
        return allBusinesses
            .filter(b => !boostedIds.has(b.id))
            .filter(b => {
                if ((b.name || '').includes(term)) return true;
                // חיפוש לפי מייל העסק (owner_email) — אך אם הוזן מייל של המנהל שהכניס את העסק,
                // לא מחפשים לפיו, רק לפי המייל המעודכן של העסק
                const ownerEmail = (b.owner_email || '').toLowerCase();
                if (!ownerEmail) return false;
                if (adminEmail && ownerEmail === adminEmail) return false;
                return ownerEmail.includes(termLower);
            })
            .slice(0, 10);
    }, [searchTerm, allBusinesses, boostedIds, adminEmail]);

    const handleAddBusiness = async (business) => {
        // עסק חדש מקבל מיקום אחרי המקודמים הקיימים (לפי המספר האבסולוטי הגבוה ביותר)
        const maxRank = boostedBusinesses.reduce((max, b) => Math.max(max, b.admin_boost_rank || 0), 0);
        const newRank = maxRank + 1;
        setIsSaving(true);
        try {
            await base44.entities.Business.update(business.id, { admin_boost_rank: newRank });
            const updated = [...boostedBusinesses, { ...business, admin_boost_rank: newRank }]
                .sort((a, b) => (a.admin_boost_rank || 0) - (b.admin_boost_rank || 0));
            setBoostedBusinesses(updated);
            setSearchTerm('');
        } catch (error) {
            console.error('Failed to add business:', error);
            alert('שגיאה בהוספת העסק לקידום.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleRemoveBusiness = async (businessId) => {
        if (!confirm('להסיר את העסק מקידום? העסק יחזור לדירוג הטבעי שלו.')) return;
        setIsSaving(true);
        try {
            await base44.entities.Business.update(businessId, { admin_boost_rank: 0 });
            // לא משנים את המספרים של השאר — שומרים על המיקומים האבסולוטיים שנקבעו
            setBoostedBusinesses(prev => prev.filter(b => b.id !== businessId));
        } catch (error) {
            console.error('Failed to remove business:', error);
            alert('שגיאה בהסרת העסק.');
        } finally {
            setIsSaving(false);
        }
    };

    // קביעת מיקום אבסולוטי בעמוד הבית לעסק ספציפי
    // אם המיקום החדש כבר תפוס — דוחפים את העסק שתופס אותו (ואת כל הרצף שאחריו) ספרה אחת קדימה
    const handleSetAbsolutePosition = async (businessId, newRank) => {
        const safeRank = Math.max(1, parseInt(newRank, 10) || 1);
        const current = boostedBusinesses.find(b => b.id === businessId);
        if (!current || current.admin_boost_rank === safeRank) return;

        // איתור התנגשויות: עסקים אחרים שכבר תופסים את safeRank (וברצף אחריו)
        const others = boostedBusinesses.filter(b => b.id !== businessId);
        const occupiedRanks = new Set(others.map(b => b.admin_boost_rank));

        // חישוב הדחיפות הנדרשות: רץ מ-safeRank קדימה כל עוד יש רצף תפוס
        const shifts = []; // { id, oldRank, newRank }
        let rankCursor = safeRank;
        while (occupiedRanks.has(rankCursor)) {
            const occupier = others.find(b => b.admin_boost_rank === rankCursor);
            shifts.push({ id: occupier.id, oldRank: rankCursor, newRank: rankCursor + 1 });
            rankCursor += 1;
        }

        setIsSaving(true);
        try {
            // עדכון מהסוף להתחלה כדי למנוע התנגשות זמנית
            for (let i = shifts.length - 1; i >= 0; i--) {
                await base44.entities.Business.update(shifts[i].id, { admin_boost_rank: shifts[i].newRank });
            }
            // עדכון העסק המבוקש למיקום החדש
            await base44.entities.Business.update(businessId, { admin_boost_rank: safeRank });

            // עדכון state מקומי
            const shiftMap = new Map(shifts.map(s => [s.id, s.newRank]));
            const updated = boostedBusinesses
                .map(b => {
                    if (b.id === businessId) return { ...b, admin_boost_rank: safeRank };
                    if (shiftMap.has(b.id)) return { ...b, admin_boost_rank: shiftMap.get(b.id) };
                    return b;
                })
                .sort((a, b) => (a.admin_boost_rank || 0) - (b.admin_boost_rank || 0));
            setBoostedBusinesses(updated);
        } catch (error) {
            console.error('Failed to update position:', error);
            alert('שגיאה בעדכון המיקום.');
            await loadData();
        } finally {
            setIsSaving(false);
        }
    };

    // גרירה כבר לא משמשת לקביעת מיקום אבסולוטי — מבוטלת כי המספר הוא המיקום בעמוד הבית
    const handleDragEnd = () => { /* disabled */ };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                    <div className="bg-amber-50 p-2 rounded-lg"><Trophy className="w-5 h-5 text-amber-600" /></div>
                    קידום עסקים בעמוד הבית
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
                </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
                <p className="text-sm text-slate-500 mb-6">
                    קבע מיקום אבסולוטי בעמוד הבית לכל עסק. למשל, אם תרשום <strong>10</strong> — העסק יופיע במיקום ה-10 בעמוד הבית, גם אם אין עוד עסקים מקודמים. שאר העסקים ימשיכו להופיע סביב לפי הדירוג הטבעי.
                </p>

                {/* חיפוש והוספה */}
                <div className="mb-6">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">הוסף עסק לקידום</label>
                    <div className="relative">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            type="text"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            placeholder="חפש עסק לפי שם או מייל בעל העסק..."
                            className="pr-10"
                            disabled={isLoading || isSaving}
                        />
                    </div>
                    {searchTerm && searchResults.length > 0 && (
                        <div className="mt-2 border border-slate-200 rounded-lg max-h-60 overflow-y-auto bg-white shadow-sm">
                            {searchResults.map(business => (
                                <button
                                    key={business.id}
                                    onClick={() => handleAddBusiness(business)}
                                    disabled={isSaving}
                                    className="w-full text-right p-3 hover:bg-teal-50 flex items-center justify-between gap-3 border-b border-slate-100 last:border-b-0 disabled:opacity-50"
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="font-semibold text-slate-900 truncate">{business.name}</div>
                                        <div className="text-xs text-slate-500 truncate">{business.owner_email || business.categories?.join(', ')}</div>
                                    </div>
                                    <Plus className="w-4 h-4 text-teal-600 flex-shrink-0" />
                                </button>
                            ))}
                        </div>
                    )}
                    {searchTerm && searchResults.length === 0 && !isLoading && (
                        <p className="mt-2 text-sm text-slate-500">לא נמצאו עסקים תואמים (העסק חייב להיות פעיל ולא מקודם כבר).</p>
                    )}
                </div>

                {/* רשימת עסקים מקודמים */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-slate-900">
                            עסקים מקודמים ({boostedBusinesses.length})
                        </h3>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
                    ) : boostedBusinesses.length === 0 ? (
                        <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                            <Trophy className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                            <p className="text-slate-500 text-sm">אין כרגע עסקים מקודמים. חפש עסק למעלה והוסף אותו.</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {boostedBusinesses.map((business) => (
                                <BoostedBusinessRow
                                    key={business.id}
                                    business={business}
                                    isSaving={isSaving}
                                    onSetPosition={handleSetAbsolutePosition}
                                    onRemove={handleRemoveBusiness}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}