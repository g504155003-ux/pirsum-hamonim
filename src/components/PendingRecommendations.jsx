import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Star, Check, X, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function PendingRecommendations({ userEmail }) {
    const [pendingRecommendations, setPendingRecommendations] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);

    useEffect(() => {
        loadPendingRecommendations();
    }, [userEmail]);

    const loadPendingRecommendations = async () => {
        setIsLoading(true);
        try {
            const allRecs = await base44.entities.Recommendation.list('-created_date');
            const pending = (allRecs || []).filter(
                r => r.business_owner_email === userEmail && !r.business_owner_approved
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
                business_owner_approved: true,
                business_owner_approved_date: new Date().toISOString()
            });
        } catch (error) {
            console.error('Failed to approve recommendation:', error);
            alert('שגיאה באישור ההמלצה. נסה שוב.');
            setProcessingId(null);
            return;
        }

        // שלח מייל למנהל — כישלון כאן לא יחזיר את האישור
        try {
            await sendEmailViaResend({
                to: 'info@pirsum-hamonim.com',
                subject: `המלצה על "${recommendation.business_name}" אושרה על ידי בעל העסק - ממתינה לאישורך`,
                html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #8b5cf6;">המלצה ממתינה לאישור סופי שלך</h2>
                        <p>בעל העסק <strong>"${recommendation.business_name}"</strong> אישר את ההמלצה הבאה:</p>
                        
                        <div style="background: #f3f4f6; border-radius: 12px; padding: 20px; margin: 20px 0;">
                            <div style="margin-bottom: 10px;">
                                <strong>ממליץ:</strong> ${recommendation.display_name}
                            </div>
                            <div style="margin-bottom: 10px;">
                                <strong>דירוג:</strong> ${'⭐'.repeat(recommendation.rating)}
                            </div>
                            <div>
                                <strong>תוכן ההמלצה:</strong>
                                <p style="margin-top: 8px; color: #1f2937;">${recommendation.comment}</p>
                            </div>
                        </div>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${window.location.origin}/Admin" style="background: #8b5cf6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">
                                אשר את ההמלצה בעמוד הניהול
                            </a>
                        </div>
                    </div>
                `,
                from_name: 'מערכת פרסום המונים'
            });
        } catch (emailError) {
            console.error('Failed to send notification email (approval still saved):', emailError);
        }

        alert('✅ ההמלצה אושרה ונשלחה למנהל האתר לאישור סופי');
        loadPendingRecommendations();
        setProcessingId(null);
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
        <Card className="border border-yellow-200 shadow-sm bg-yellow-50/50 rounded-3xl overflow-hidden mb-8">
            <CardHeader className="border-b border-yellow-100 pb-4">
                <CardTitle className="flex items-center gap-3 text-yellow-900">
                    <div className="bg-yellow-100 p-2 rounded-xl shadow-sm">
                        <Star className="w-6 h-6 text-yellow-600" />
                    </div>
                    המלצות חדשות לאישור ({pendingRecommendations.length})
                </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
                <div className="space-y-4">
                    {pendingRecommendations.map((rec) => (
                        <div key={rec.id} className="bg-white p-6 rounded-2xl border border-yellow-100 shadow-sm transition-all hover:shadow-md hover:border-yellow-300">
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-200 border-0 rounded-lg px-2 py-1">
                                            {rec.business_name}
                                        </Badge>
                                        <span className="text-sm text-gray-500">
                                            מאת: {rec.display_name}
                                        </span>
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