import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
        <div className="space-y-6">
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <div>
                        <h3 className="text-2xl font-bold text-gray-800">המלצות</h3>
                        {recommendations.length > 0 && (
                            <div className="flex items-center gap-2 mt-2">
                                <div className="flex">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            className={`w-5 h-5 ${
                                                star <= Math.round(averageRating)
                                                    ? 'fill-yellow-400 text-yellow-400'
                                                    : 'text-gray-300'
                                            }`}
                                        />
                                    ))}
                                </div>
                                <span className="text-gray-600 font-medium">
                                    {averageRating} ({recommendations.length} המלצות)
                                </span>
                            </div>
                        )}
                    </div>
                
                    {!userRecommendation && (
                        <div className="flex flex-col items-end gap-2">
                            <Button 
                                onClick={handleAddClick} 
                                className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                disabled={isBusinessOwner}
                            >
                                <Plus className="w-4 h-4 ml-2" />
                                הוסף המלצה
                            </Button>
                            {isBusinessOwner && (
                                <p className="text-sm text-orange-600 bg-orange-50 border border-orange-200 rounded-lg px-3 py-1.5">
                                    ℹ️ אינך יכול להוסיף המלצה לעסק שבבעלותך
                                </p>
                            )}
                        </div>
                    )}
                </div>
                
                <div className="bg-blue-50 border-2 border-blue-300 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                        <div className="bg-blue-600 rounded-full p-2 flex-shrink-0">
                            <Star className="w-5 h-5 text-white fill-white" />
                        </div>
                        <div className="space-y-2 flex-1">
                            <h4 className="font-bold text-blue-900 text-base">אמינות ההמלצות שלנו</h4>
                            <div className="space-y-1 text-sm text-blue-800">
                                <p className="flex items-center gap-2">
                                    <span className="text-lg">🛡️</span>
                                    <span><strong>בעל העסק לא יכול להמליץ</strong> על העסק שלו</span>
                                </p>
                                <p className="flex items-center gap-2">
                                    <span className="text-lg">✓</span>
                                    <span><strong>כל לקוח יכול להמליץ פעם אחת בלבד</strong> על כל עסק</span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {showAddRecommendation && (
                <AddRecommendation
                    businessId={businessId}
                    businessName={businessName}
                    user={user}
                    onClose={() => setShowAddRecommendation(false)}
                    onSuccess={handleRecommendationAdded}
                />
            )}

            {isLoading ? (
                <div className="text-center py-8 text-gray-500">טוען המלצות...</div>
            ) : recommendations.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <Star className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">אין עדיין המלצות לעסק זה</p>
                        <p className="text-gray-400 text-sm mt-2">היה הראשון להמליץ!</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {recommendations.map((rec) => (
                        <Card key={rec.id} className="hover:shadow-lg transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <p className="font-bold text-gray-800">{rec.display_name}</p>
                                        <div className="flex gap-1 mt-1">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <Star
                                                    key={star}
                                                    className={`w-4 h-4 ${
                                                        star <= rec.rating
                                                            ? 'fill-yellow-400 text-yellow-400'
                                                            : 'text-gray-300'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-gray-700 leading-relaxed mb-3">{rec.comment}</p>
                                <div className="flex justify-between items-center pt-3 border-t">
                                    <p className="text-xs text-gray-400">
                                        {new Date(rec.created_date).toLocaleDateString('he-IL')}
                                    </p>
                                    {rec.allow_messages && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                if (!user) {
                                                    base44.auth.redirectToLogin(window.location.href);
                                                } else if (user.email !== rec.user_email) {
                                                    setSelectedRecommendation(rec);
                                                }
                                            }}
                                            disabled={user && user.email === rec.user_email}
                                            className="text-purple-600 border-purple-300 hover:bg-purple-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <MessageCircle className="w-4 h-4 ml-2" />
                                            שלח הודעה לממליץ
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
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