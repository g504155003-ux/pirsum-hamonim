import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { recommendationFlags } from '@/lib/recommendationFlags';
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
            const ids = [...new Set(pending.map(r => r.business_id))];
            const businesses = ids.length
                ? await base44.entities.Business.filter({ id: { $in: ids } }).catch(() => [])
                : [];
            const byId = Object.fromEntries((businesses || []).map(b => [b.id, b]));
            setPendingRecommendations(pending.map(r => ({ ...r, flags: recommendationFlags(r, byId[r.business_id], allRecs) })));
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

            // שליחת הודעת אישור לבעל העסק (לא חוסם את האישור אם נכשלת)
            try {
                await base44.functions.invoke('notifyRecommendationApproved', { recommendation_id: recommendation.id });
            } catch (mailErr) {
                console.error('Failed to send approval notice to business owner:', mailErr);
            }

            alert('✅ ההמלצה אושרה ותופיע בעמוד העסק. נשלחה הודעה לבעל העסק.');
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
        return (
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="bg-orange-50 border-b border-orange-100 pb-4">
                    <CardTitle className="flex items-center gap-3 text-orange-900">
                        <div className="bg-white p-2 rounded-lg border border-orange-100 shadow-sm">
                            <Star className="w-5 h-5 text-orange-500 fill-orange-500" />
                        </div>
                        המלצות ממתינות לאישור מנהל
                    </CardTitle>
                </CardHeader>
                <CardContent className="py-8 text-center text-slate-400 text-sm">
                    אין המלצות ממתינות לאישור
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="bg-orange-50 border-b border-orange-100 pb-4">
                <CardTitle className="flex items-center gap-3 text-orange-900">
                    <div className="bg-white p-2 rounded-lg border border-orange-100 shadow-sm">
                        <Star className="w-5 h-5 text-orange-500 fill-orange-500" />
                    </div>
                    המלצות ממתינות לאישור מנהל ({pendingRecommendations.length})
                </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
                <div className="space-y-4">
                    {pendingRecommendations.map((rec) => (
                        <div key={rec.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Badge variant="secondary" className="bg-slate-100 text-slate-700 hover:bg-slate-200">
                                            {rec.business_name}
                                        </Badge>
                                        <span className="text-sm text-slate-500">
                                            מאת: {rec.display_name}
                                        </span>
                                        <Badge className="bg-green-50 text-green-700 border-green-100 hover:bg-green-100">
                                            אושר ע"י בעל העסק
                                        </Badge>
                                    </div>
                                    <div className="flex gap-1 mb-2">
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
                                    <p className="text-gray-700 leading-relaxed">{rec.comment}</p>
                                    <p className="text-xs text-slate-400 mt-2">מייל הממליץ: {rec.user_email}</p>
                                    {rec.flags?.length > 0 && (
                                        <div className="mt-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-sm text-red-700">
                                            ⚠️ לבדוק לפני אישור: {rec.flags.join(' · ')}
                                        </div>
                                    )}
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