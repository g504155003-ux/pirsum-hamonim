import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Star, TrendingUp, Megaphone, X } from "lucide-react";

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
                // שליפת העסקים של המשתמש הנוכחי
                // אנו מניחים שמשתמש רגיל רואה רק את העסקים שהוא יצר (או משתמשים בפילטר לפי המייל שלו)
                const businesses = await base44.entities.Business.filter({ owner_email: user.email });
                
                if (businesses && businesses.length > 0) {
                    let totalRecommendations = 0;
                    // מקור האמת לצפיות הוא Business.view_count לעסק הראשון —
                    // בדיוק כמו ב"נתוני חשיפה" שבלוח הבקרה ובעמוד AdminAnalytics.
                    // לא מצטברים על פני כל העסקים (כולל כפילויות) כדי שהמספר יהיה זהה למקור הקנוני לאותו עסק.
                    const totalViews = businesses[0].view_count || 0;

                    for (const b of businesses) {
                         // שליפת כל ההמלצות לעסק (בעל העסק רשאי לראותן דרך RLS) וסינון ידני למאושרות
                         const recs = await base44.entities.Recommendation.filter({ business_id: b.id });
                         totalRecommendations += recs.filter(r => r.admin_approved && r.business_owner_approved).length;
                    }

                    setStats({
                        businessCount: businesses.length,
                        recommendationCount: totalRecommendations,
                        totalViews,
                        firstBusinessName: businesses[0].name
                    });
                    
                    setIsOpen(true);
                    sessionStorage.setItem('businessOwnerWelcomeShown', 'true');
                }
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

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-md" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-center text-slate-900 flex items-center justify-center gap-2">
                        <span>👋 ברוך הבא, {user.full_name}!</span>
                    </DialogTitle>
                    <DialogDescription className="text-center pt-2">
                        שמחים לראות אותך שוב בפרסום המונים<br />
                        העסק שלך: <span className="font-bold text-slate-900">{stats.firstBusinessName}</span>
                    </DialogDescription>
                </DialogHeader>
                
                <div className="py-4 space-y-6">
                    {/* סיכום המלצות וצפיות */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-3 opacity-10">
                                <Star className="w-12 h-12 text-amber-500" />
                            </div>
                            <div className="relative z-10">
                                <div className="text-3xl font-black text-amber-500 my-1">{stats.recommendationCount}</div>
                                <p className="text-amber-800 font-medium text-sm">המלצות מאושרות ⭐</p>
                            </div>
                        </div>
                        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-3 opacity-10">
                                <TrendingUp className="w-12 h-12 text-blue-500" />
                            </div>
                            <div className="relative z-10">
                                <div className="text-3xl font-black text-blue-500 my-1">{stats.totalViews}</div>
                                <p className="text-blue-800 font-medium text-sm">צפיות בדף העסק 👁️</p>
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