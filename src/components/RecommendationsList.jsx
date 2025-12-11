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

    useEffect(() => {
        const loadData = async () => {
            // בדוק משתמש קודם
            let currentUser = null;
            try {
                currentUser = await base44.auth.me();
                setUser(currentUser);
            } catch (error) {
                setUser(null);
            }
            
            // טען המלצות
            setIsLoading(true);
            try {
                const allRecs = await base44.entities.Recommendation.filter({ business_id: businessId }, '-created_date');
                // הצג רק המלצות מאושרות
                const approvedRecs = (allRecs || []).filter(r => r.business_owner_approved && r.admin_approved);
                setRecommendations(approvedRecs);
                
                if (currentUser) {
                    // בדוק את כל ההמלצות (כולל לא מאושרות) כדי לדעת אם יש למשתמש המלצה
                    const userRec = allRecs?.find(r => r.user_email === currentUser.email);
                    setUserRecommendation(userRec || null);
                } else {
                    setUserRecommendation(null);
                }
            } catch (error) {
                console.error('Failed to load recommendations:', error);
            } finally {
                setIsLoading(false);
            }
        };
        
        loadData();
    }, [businessId]);

    const loadRecommendations = async () => {
        setIsLoading(true);
        try {
            const allRecs = await base44.entities.Recommendation.filter({ business_id: businessId }, '-created_date');
            const approvedRecs = (allRecs || []).filter(r => r.business_owner_approved && r.admin_approved);
            setRecommendations(approvedRecs);
            
            const currentUser = user || await base44.auth.me().catch(() => null);
            if (currentUser) {
                const userRec = allRecs?.find(r => r.user_email === currentUser.email);
                setUserRecommendation(userRec || null);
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

    const handleAddClick = () => {
        if (!user) {
            base44.auth.redirectToLogin(window.location.href);
        } else {
            setShowAddRecommendation(true);
        }
    };

    const averageRating = recommendations.length > 0 
        ? (recommendations.reduce((sum, r) => sum + r.rating, 0) / recommendations.length).toFixed(1)
        : 0;

    return (
        <div className="space-y-6">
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
                
                {!isLoading && !userRecommendation && (
                    <Button onClick={handleAddClick} className="bg-purple-600 hover:bg-purple-700">
                        <Plus className="w-4 h-4 ml-2" />
                        הוסף המלצה
                    </Button>
                )}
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
                                    {rec.allow_messages && (
                                        user ? (
                                            rec.user_email !== user.email && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => setSelectedRecommendation(rec)}
                                                    className="text-purple-600 border-purple-300 hover:bg-purple-50"
                                                >
                                                    <MessageCircle className="w-4 h-4 ml-2" />
                                                    שלח הודעה
                                                </Button>
                                            )
                                        ) : (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => base44.auth.redirectToLogin(window.location.href)}
                                                className="text-purple-600 border-purple-300 hover:bg-purple-50"
                                            >
                                                <MessageCircle className="w-4 h-4 ml-2" />
                                                שלח הודעה
                                            </Button>
                                        )
                                    )}
                                </div>
                                <p className="text-gray-700 leading-relaxed">{rec.comment}</p>
                                <p className="text-xs text-gray-400 mt-3">
                                    {new Date(rec.created_date).toLocaleDateString('he-IL')}
                                </p>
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