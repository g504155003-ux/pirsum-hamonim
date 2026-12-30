import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/page-dialog';
import { Mail, Loader2, Inbox, MailOpen } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';

export default function BusinessMessagesModal({ open, onClose, business }) {
    const queryClient = useQueryClient();

    const { data: messages = [], isLoading } = useQuery({
        queryKey: ['businessMessages', business?.id],
        queryFn: async () => {
            if (!business?.id) return [];
            const all = await base44.entities.ContactMessage.list('-sent_date');
            // הודעה שנעצרה בגלל המגבלה היומית מוצגת לבעל העסק רק אחרי אישור מנהל
            return (all || []).filter(m => m.business_id === business.id && m.hold_reason !== 'daily_limit');
        },
        enabled: !!business?.id && open,
        staleTime: 0,
    });

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Mail className="w-5 h-5 text-teal-600" />
                        הודעות מלקוחות — {business?.name}
                    </DialogTitle>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
                    </div>
                ) : messages.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                        <Inbox className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                        <p>אין עדיין הודעות מלקוחות</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {messages.map((msg) => (
                            <div key={msg.id} className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                                    <div className="flex items-center gap-2">
                                        <MailOpen className="w-4 h-4 text-slate-400" />
                                        <span className="font-bold text-slate-900">{msg.sender_name}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {msg.status === 'approved' && (
                                            <Badge className="bg-green-100 text-green-700 border-0">מאושר</Badge>
                                        )}
                                        {msg.status === 'pending' && (
                                            <Badge className="bg-yellow-100 text-yellow-700 border-0">ממתין</Badge>
                                        )}
                                        {msg.status === 'rejected' && (
                                            <Badge className="bg-red-100 text-red-700 border-0">נדחה</Badge>
                                        )}
                                        <span className="text-xs text-slate-400">
                                            {msg.sent_date && format(new Date(msg.sent_date), 'd MMM yyyy · HH:mm', { locale: he })}
                                        </span>
                                    </div>
                                </div>
                                <a href={`mailto:${msg.sender_email}`} className="text-xs text-teal-600 hover:underline block mb-2">
                                    {msg.sender_email}
                                </a>
                                <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                            </div>
                        ))}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}