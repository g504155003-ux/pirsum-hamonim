import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Star, Check, X, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function AdminPendingRecommendations() {
    const [pendingRecommendations, setPendingRecommendations] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);

    useEffect(() => {
        loadPendingRecommendations();
    }, []);

    const loadPendingRecommendations = async () => {
        setIsLoading(true);
        try {
            const allRecs = await base44.entities.Recommendation.list('-created_date');
            // הצג רק המלצות שבעל העסק אישר אבל המנהל עדיין לא
            const pending = (allRecs || []).filter(
                r => r.business_owner_approved && !r.admin_approved
            );
            setPendingRecommendations(pending);
        } catch (error) {
            console.error('Failed to load pending recommendations:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleApprove = async (recommendation) => {
        setProcessingId(recommendation.id);
        try {
            await base44.entities.Recommendation.update(recommendation.id, {
                admin_approved: true,
                admin_approved_date: new Date().toISOString()
            });

            alert('✅ ההמלצה אושרה ותופיע בעמוד העסק');
            loadPendingRecommendations();
        } catch (error) {
            console.error('Failed to approve recommendation:', error);
            alert('שגיאה באישור ההמלצה. נסה שוב.');
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (recommendation) => {
        if (!confirm('האם אתה בטוח שברצונך לדחות המלצה זו?')) return;
        
        setProcessingId(recommendation.id);
        try {
            await base44.entities.Recommendation.delete(recommendation.id);
            alert('ההמלצה נמחקה');
            loadPendingRecommendations();
        } catch (error) {
            console.error('Failed to reject recommendation:', error);
            alert('שגיאה במחיקת ההמלצה. נסה שוב.');
        } finally {
            setProcessingId(null);
        }
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="py-8 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-500 mx-auto" />
                </CardContent>
            </Card>
        );
    }

    if (pendingRecommendations.length === 0) {
        return null;
    }

    return (
        <Card className="border-2 border-orange-300 bg-orange-50">
            <CardHeader>
                <CardTitle className="flex items-center gap-3">
                    <Star className="w-6 h-6 text-orange-600" />
                    המלצות ממתינות לאישור מנהל ({pendingRecommendations.length})
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {pendingRecommendations.map((rec) => (
                        <div key={rec.id} className="bg-white p-4 rounded-lg border shadow-sm">
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Badge className="bg-purple-100 text-purple-700">
                                            {rec.business_name}
                                        </Badge>
                                        <span className="text-sm text-gray-500">
                                            מאת: {rec.display_name}
                                        </span>
                                        <Badge className="bg-green-100 text-green-700">
                                            אושר ע"י בעל העסק
                                        </Badge>
                                    </div>
                                    <div className="flex gap-1 mb-2">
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
                                    <p className="text-gray-700 leading-relaxed">{rec.comment}</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    size="sm"
                                    onClick={() => handleApprove(rec)}
                                    disabled={processingId === rec.id}
                                    className="bg-green-600 hover:bg-green-700"
                                >
                                    {processingId === rec.id ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <>
                                            <Check className="w-4 h-4 ml-2" />
                                            אשר המלצה
                                        </>
                                    )}
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleReject(rec)}
                                    disabled={processingId === rec.id}
                                    className="border-red-300 text-red-700 hover:bg-red-50"
                                >
                                    <X className="w-4 h-4 ml-2" />
                                    דחה
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}