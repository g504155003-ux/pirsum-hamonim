import { getPublicRecommendations } from '@/lib/publicRecommendations';
import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Star, TrendingUp, Megaphone, Tag } from "lucide-react";

const BusinessStatCard = ({ business }) => (
    <div className="border border-slate-200 rounded-xl p-3 bg-white">
        <p className="font-bold text-slate-900 text-sm mb-2 truncate">{business.name}</p>
        <div className="grid grid-cols-2 gap-2">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 text-center">
                <div className="text-xl font-black text-amber-500 leading-tight">{business.recommendationCount}</div>
                <p className="text-amber-800 text-[11px] font-medium">המלצות מאושרות ⭐</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 text-center">
                <div className="text-xl font-black text-blue-500 leading-tight">{business.totalViews}</div>
                <p className="text-blue-800 text-[11px] font-medium">צפיות בדף 👁️</p>
            </div>
        </div>
    </div>
);

export default function BusinessOwnerWelcomeModal({ user }) {
    const [isOpen, setIsOpen] = useState(false);
    const [stats, setStats] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (!user) return;

        // בדיקה אם המודל כבר הוצג בסשן הנוכחי
        const hasShown = sessionStorage.getItem('businessOwnerWelcomeShown');
        if (hasShown) return;

        const checkBusiness = async () => {
            try {
                const businesses = await base44.entities.Business.filter({ owner_email: user.email });

                // רק עסקים מאושרים ופעילים — לעסק שאינו מאושר/פעיל אין נתונים להציג
                const activeBusinesses = (businesses || []).filter(
                    (b) => b.is_active === true && !b.is_draft
                );
                if (!activeBusinesses.length) return;

                const recs = await getPublicRecommendations({ business_ids: activeBusinesses.map((b) => b.id) });

                const items = activeBusinesses.map((b) => ({
                    id: b.id,
                    name: b.name,
                    recommendationCount: recs.filter(
                        (r) => r.business_id === b.id && r.admin_approved && r.business_owner_approved
                    ).length,
                    totalViews: b.view_count || 0
                }));

                setStats({
                    businesses: items,
                    totalRecommendations: items.reduce((s, b) => s + b.recommendationCount, 0),
                    totalViews: items.reduce((s, b) => s + b.totalViews, 0)
                });

                setIsOpen(true);
                sessionStorage.setItem('businessOwnerWelcomeShown', 'true');
            } catch (error) {
                console.error("Failed to check business stats for welcome modal", error);
            }
        };

        checkBusiness();
    }, [user]);

    if (!stats) return null;

    const handleGoToDashboard = () => {
        setIsOpen(false);
        navigate(createPageUrl("Dashboard"));
    };

    const isMultiple = stats.businesses.length > 1;

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-md" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-center text-slate-900">
                        <span>👋 ברוך הבא, {user.full_name}!</span>
                    </DialogTitle>
                    <DialogDescription className="text-center pt-2">
                        סיכום נתוני {isMultiple ? 'העסקים שלך' : 'העסק שלך'} בפרסום המונים
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-5">
                    {/* נתונים לכל עסק בנפרד */}
                    {isMultiple ? (
                        <div className="space-y-2 max-h-64 overflow-y-auto pl-1">
                            {stats.businesses.map((b) => (
                                <BusinessStatCard key={b.id} business={b} />
                            ))}
                        </div>
                    ) : (
                        <BusinessStatCard business={stats.businesses[0]} />
                    )}

                    {isMultiple && (
                        <p className="text-xs text-slate-500 text-center">
                            סה"כ {stats.totalRecommendations} המלצות מאושרות · {stats.totalViews} צפיות בכל העסקים
                        </p>
                    )}

                    {/* קריאה להוספת מבצע */}
                    <div className="bg-gradient-to-l from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4">
                        <div className="flex gap-3 items-start">
                            <div className="bg-amber-100 p-2 rounded-lg shrink-0 mt-0.5">
                                <Tag className="w-5 h-5 text-amber-700" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-sm">כדאי להוסיף מבצע או מכירה מיוחדת</h4>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    מבצע בולט בדף העסק מושך תשומת לב ומייצר יותר פניות מלקוחות חדשים.
                                </p>
                                <Button
                                    onClick={handleGoToDashboard}
                                    variant="outline"
                                    className="mt-2 h-8 text-xs font-bold border-amber-300 text-amber-800 hover:bg-amber-100"
                                >
                                    הוסף מבצע עכשיו
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex gap-3 items-start">
                            <div className="bg-teal-100 p-2 rounded-lg shrink-0 mt-1">
                                <Megaphone className="w-5 h-5 text-teal-700" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-sm">בקש המלצות מלקוחות מרוצים</h4>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    המלצות חיוביות בונות אמון ומוניטין לעסק שלך, ויכולות להביא לך עוד לקוחות חדשים!
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3 items-start">
                            <div className="bg-blue-100 p-2 rounded-lg shrink-0 mt-1">
                                <TrendingUp className="w-5 h-5 text-blue-700" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-sm">שלח עוד פרסומים - וטפס למעלה!</h4>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    ככל שתשלח יותר פרסומים, העסק שלך יופיע במקום גבוה יותר באתר ויקבל חשיפה גדולה יותר.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <DialogFooter className="sm:justify-center gap-2 flex-col sm:flex-row">
                    <Button
                        onClick={handleGoToDashboard}
                        className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-6 text-lg"
                    >
                        עבור ללוח הבקרה שלי 🚀
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}