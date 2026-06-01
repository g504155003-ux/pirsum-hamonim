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
                    
                    // חישוב סך ההמלצות לכל העסקים של המשתמש
                    // מכיוון שיכולים להיות מספר עסקים, נעבור עליהם
                    // אופטימיזציה: אם יש הרבה עסקים זה עלול לקחת זמן, אבל לרוב המשתמשים יש עסק אחד
                    for (const b of businesses) {
                         // ספירת המלצות מאושרות
                         const recs = await base44.entities.Recommendation.filter({ 
                             business_id: b.id, 
                             admin_approved: true, 
                             business_owner_approved: true 
                         });
                         totalRecommendations += recs.length;
                    }

                    setStats({
                        businessCount: businesses.length,
                        recommendationCount: totalRecommendations,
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
                        שמחים לראות אותך שוב בפרסום המונים
                    </DialogDescription>
                </DialogHeader>
                
                <div className="py-4 space-y-6">
                    {/* סיכום המלצות */}
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Star className="w-16 h-16 text-amber-500" />
                        </div>
                        <div className="relative z-10">
                            <p className="text-amber-800 font-medium mb-1">העסק שלך ({stats.firstBusinessName}) צבר עד כה</p>
                            <div className="text-4xl font-black text-amber-500 my-2">{stats.recommendationCount}</div>
                            <p className="text-amber-800 font-medium">המלצות מאושרות! ⭐</p>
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