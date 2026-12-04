import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { notifyAdminOwnerApproved } from '@/lib/notifyAdminOwnerApproved';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/page-dialog';
import { Button } from '@/components/ui/button';
import { Star, Check, X, Loader2, MessageSquare, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';

export default function BusinessRecommendationsModal({ open, onClose, business }) {
    const queryClient = useQueryClient();
    const [processingId, setProcessingId] = useState(null);

    const { data: recs = [], isLoading } = useQuery({
        queryKey: ['businessRecommendations', business?.id],
        queryFn: async () => {
            if (!business?.id) return [];
            const all = await base44.entities.Recommendation.list('-created_date');
            return (all || []).filter(r => r.business_id === business.id);
        },
        enabled: !!business?.id && open,
        staleTime: 0,
    });

    const refresh = () => queryClient.invalidateQueries(['businessRecommendations', business?.id]);

    const handleApprove = async (rec) => {
        setProcessingId(rec.id);
        try {
            await base44.entities.Recommendation.update(rec.id, {
                business_owner_approved: true,
                business_owner_approved_date: new Date().toISOString()
            });
            await notifyAdminOwnerApproved(rec);
            refresh();
        } catch (error) {
            console.error('Failed to approve recommendation:', error);
            alert('שגיאה באישור ההמלצה. נסה שוב.');
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (rec) => {
        if (!confirm('האם אתה בטוח שברצונך לדחות ולמחוק המלצה זו? פעולה זו אינה הפיכה.')) return;
        setProcessingId(rec.id);
        try {
            await base44.entities.Recommendation.delete(rec.id);
            refresh();
        } catch (error) {
            console.error('Failed to reject recommendation:', error);
            alert('שגיאה במחיקת ההמלצה. נסה שוב.');
        } finally {
            setProcessingId(null);
        }
    };

    const statusBadge = (rec) => {
        if (rec.admin_approved) return <Badge className="bg-green-100 text-green-700 border-0">מפורסם באתר</Badge>;
        if (rec.business_owner_approved) return <Badge className="bg-blue-100 text-blue-700 border-0">ממתין לאישור מנהל</Badge>;
        return <Badge className="bg-yellow-100 text-yellow-700 border-0">ממתין לאישורך</Badge>;
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Star className="w-5 h-5 text-yellow-500" />
                        המלצות — {business?.name}
                    </DialogTitle>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
                    </div>
                ) : recs.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                        <MessageSquare className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                        <p>אין עדיין המלצות</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {recs.map((rec) => {
                            const canAct = !rec.business_owner_approved && !rec.admin_approved;
                            return (
                                <div key={rec.id} className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                                    <div className="flex items-start justify-between gap-2 mb-2 flex-wrap">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-slate-900">{rec.display_name}</span>
                                            {statusBadge(rec)}
                                        </div>
                                        <span className="text-xs text-slate-400">
                                            {rec.created_date && format(new Date(rec.created_date), 'd MMM yyyy', { locale: he })}
                                        </span>
                                    </div>
                                    <div className="flex gap-1 mb-2">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <Star
                                                key={star}
                                                className={`w-4 h-4 ${star <= rec.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
                                            />
                                        ))}
                                    </div>
                                    <p className="text-slate-700 text-sm leading-relaxed mb-3">{rec.comment}</p>
                                    {canAct && (
                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                onClick={() => handleApprove(rec)}
                                                disabled={processingId === rec.id}
                                                className="bg-green-600 hover:bg-green-700"
                                            >
                                                {processingId === rec.id ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                                    <>
                                                        <Check className="w-4 h-4 ml-1" />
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
                                                <X className="w-4 h-4 ml-1" />
                                                דחה
                                            </Button>
                                        </div>
                                    )}
                                    {rec.business_owner_approved && !rec.admin_approved && (
                                        <div className="flex items-center gap-1.5 text-xs text-blue-600 mt-1">
                                            <ShieldCheck className="w-3.5 h-3.5" />
                                            <span>אושר על ידך — ממתין לאישור סופי של מנהל האתר</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}