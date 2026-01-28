import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Star, MessageCircle, Plus } from 'lucide-react';
import AddRecommendation from './AddRecommendation';
import SendMessageToRecommender from './SendMessageToRecommender';

export default function RecommendationsList({ businessId, businessName }) {
    const [recommendations, setRecommendations] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showAddRecommendation, setShowAddRecommendation] = useState(false);
    const [selectedRecommendation, setSelectedRecommendation] = useState(null);
    const [user, setUser] = useState(null);
    const [userRecommendation, setUserRecommendation] = useState(null);
    const [isBusinessOwner, setIsBusinessOwner] = useState(false);
    const [business, setBusiness] = useState(null);

    useEffect(() => {
        loadBusiness();
        loadRecommendations();
        checkUser();
    }, [businessId]);

    const loadBusiness = async () => {
        try {
            const businesses = await base44.entities.Business.filter({ id: businessId });
            if (businesses && businesses.length > 0) {
                setBusiness(businesses[0]);
            }
        } catch (error) {
            console.error('Failed to load business:', error);
        }
    };

    const checkUser = async () => {
        try {
            const currentUser = await base44.auth.me();
            setUser(currentUser);
            
            // בדיקה אם המשתמש הוא בעל העסק
            if (business && currentUser.email === business.created_by) {
                setIsBusinessOwner(true);
            }
        } catch (error) {
            setUser(null);
            setIsBusinessOwner(false);
        }
    };

    const loadRecommendations = async () => {
        setIsLoading(true);
        try {
            const allRecs = await base44.entities.Recommendation.filter({ business_id: businessId }, '-created_date');
            // הצג רק המלצות מאושרות
            const approvedRecs = (allRecs || []).filter(r => r.business_owner_approved && r.admin_approved);
            setRecommendations(approvedRecs);
            
            if (user) {
                const userRec = allRecs?.find(r => r.user_email === user.email);
                setUserRecommendation(userRec || null);
                
                // בדיקה אם המשתמש הוא בעל העסק
                if (business && user.email === business.created_by) {
                    setIsBusinessOwner(true);
                }
            }
        } catch (error) {
            console.error('Failed to load recommendations:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleRecommendationAdded = () => {
        loadRecommendations();
        setShowAddRecommendation(false);
    };

    const handleAddClick = async () => {
        if (!user) {
            base44.auth.redirectToLogin(window.location.href);
        } else {
            // בדיקה נוספת אחרי התחברות
            try {
                const currentUser = await base44.auth.me();
                if (business && currentUser.email === business.created_by) {
                    setIsBusinessOwner(true);
                    return;
                }
            } catch (error) {
                console.log('Error checking user:', error);
            }
            setShowAddRecommendation(true);
        }
    };

    const averageRating = recommendations.length > 0 
        ? (recommendations.reduce((sum, r) => sum + r.rating, 0) / recommendations.length).toFixed(1)
        : 0;

    return (
        <div className="space-y-8">
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">המלצות וביקורות</h3>
                        {recommendations.length > 0 && (
                            <div className="flex items-center gap-3 mt-2">
                                <div className="flex gap-0.5">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            className={`w-5 h-5 ${
                                                star <= Math.round(averageRating)
                                                    ? 'fill-amber-400 text-amber-400'
                                                    : 'text-slate-200'
                                            }`}
                                        />
                                    ))}
                                </div>
                                <span className="text-slate-600 font-bold text-lg">
                                    {averageRating}
                                </span>
                                <span className="text-slate-400 text-sm">
                                    ({recommendations.length} המלצות מאומתות)
                                </span>
                            </div>
                        )}
                    </div>
                
                    {!userRecommendation && (
                        <div className="flex flex-col items-end gap-2 w-full sm:w-auto">
                            <Button 
                                onClick={handleAddClick} 
                                className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white shadow-lg shadow-slate-900/10 rounded-xl px-6 py-6 disabled:opacity-50 disabled:cursor-not-allowed font-bold"
                                disabled={isBusinessOwner}
                            >
                                <Plus className="w-5 h-5 ml-2" />
                                הוסף המלצה חדשה
                            </Button>
                            {isBusinessOwner && (
                                <p className="text-sm text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-1.5 font-medium">
                                    ℹ️ אינך יכול להוסיף המלצה לעסק שבבעלותך
                                </p>
                            )}
                        </div>
                    )}
                </div>
                
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-2 h-full bg-teal-500"></div>
                    <div className="flex items-start gap-4 relative z-10">
                        <div className="bg-white p-3 rounded-xl shadow-sm flex-shrink-0 border border-slate-100">
                            <Star className="w-6 h-6 text-teal-500 fill-teal-500" />
                        </div>
                        <div className="space-y-2 flex-1">
                            <h4 className="font-bold text-slate-900 text-lg">אמינות ההמלצות שלנו</h4>
                            <div className="grid sm:grid-cols-2 gap-3 text-sm text-slate-600">
                                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-100 shadow-sm">
                                    <span className="text-lg">🛡️</span>
                                    <span><strong>אמינות מובטחת:</strong> בעל העסק לא יכול להמליץ על עצמו</span>
                                </div>
                                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-100 shadow-sm">
                                    <span className="text-lg">✓</span>
                                    <span><strong>המלצה יחידה:</strong> כל לקוח יכול להמליץ פעם אחת בלבד</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Dialog open={showAddRecommendation} onOpenChange={setShowAddRecommendation}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
                    <AddRecommendation
                        businessId={businessId}
                        businessName={businessName}
                        user={user}
                        onClose={() => setShowAddRecommendation(false)}
                        onSuccess={handleRecommendationAdded}
                    />
                </DialogContent>
            </Dialog>

            {isLoading ? (
                <div className="text-center py-12">
                    <div className="w-8 h-8 border-4 border-slate-200 border-t-teal-600 rounded-full animate-spin mx-auto mb-4"></div>
                    <div className="text-slate-500 font-medium">טוען המלצות...</div>
                </div>
            ) : recommendations.length === 0 ? (
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-12 text-center">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm border border-slate-100">
                        <Star className="w-8 h-8 text-slate-300" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-1">אין עדיין המלצות</h3>
                    <p className="text-slate-500 text-sm">היו הראשונים להמליץ על העסק הזה!</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {recommendations.map((rec) => (
                        <div key={rec.id} className="bg-white border border-slate-100 rounded-2xl p-6 hover:shadow-md transition-all duration-300 group">
                            <div className="flex flex-col md:flex-row gap-4">
                                <div className="flex-shrink-0">
                                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 font-bold text-lg border border-slate-200">
                                        {rec.display_name.charAt(0)}
                                    </div>
                                </div>
                                <div className="flex-1 space-y-3">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h4 className="font-bold text-slate-900 text-lg">{rec.display_name}</h4>
                                            <div className="flex items-center gap-2 mt-1">
                                                <div className="flex gap-0.5">
                                                    {[1, 2, 3, 4, 5].map((star) => (
                                                        <Star
                                                            key={star}
                                                            className={`w-4 h-4 ${
                                                                star <= rec.rating
                                                                    ? 'fill-amber-400 text-amber-400'
                                                                    : 'text-slate-200'
                                                            }`}
                                                        />
                                                    ))}
                                                </div>
                                                <span className="text-xs text-slate-400 font-medium px-2 py-0.5 bg-slate-50 rounded-full">
                                                    {new Date(rec.created_date).toLocaleDateString('he-IL')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <p className="text-slate-600 leading-relaxed text-base bg-slate-50/50 p-4 rounded-xl border border-slate-100/50">
                                        "{rec.comment}"
                                    </p>
                                    
                                    {rec.allow_messages && (
                                        <div className="flex justify-end pt-2">
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => {
                                                    if (!user) {
                                                        base44.auth.redirectToLogin(window.location.href);
                                                    } else if (user.email !== rec.user_email) {
                                                        setSelectedRecommendation(rec);
                                                    }
                                                }}
                                                disabled={user && user.email === rec.user_email}
                                                className="text-teal-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg group/btn"
                                            >
                                                <MessageCircle className="w-4 h-4 ml-2 transition-transform group-hover/btn:scale-110" />
                                                שלח הודעה לממליץ
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {selectedRecommendation && (
                <SendMessageToRecommender
                    recommendation={selectedRecommendation}
                    user={user}
                    onClose={() => setSelectedRecommendation(null)}
                />
            )}
        </div>
    );
}