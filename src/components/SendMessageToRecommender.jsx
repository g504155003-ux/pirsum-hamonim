import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { h1, p, card, notice } from '@/lib/mchadashEmail';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Send } from 'lucide-react';

export default function SendMessageToRecommender({ recommendation, user, onClose }) {
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!message.trim()) {
            alert('אנא כתוב הודעה');
            return;
        }

        setIsLoading(true);

        try {
            // שמור את ההודעה במסד הנתונים
            const emailSubject = `הודעה חדשה בנוגע להמלצה שלך על ${recommendation.business_name}`;
            const senderName = user.full_name || user.email;
            const emailHtml = [
                h1('קיבלת הודעה חדשה!'),
                p(`שלום ${recommendation.display_name},`),
                p(`${senderName} שלח/ה לך הודעה בנוגע להמלצה שלך על <strong>${recommendation.business_name}</strong>:`),
                card(`${message.trim()}`),
                notice(`לחיצה על כפתור "תשובה" במייל תשלח את התגובה ישירות ל-${senderName}.`, 'רוצה להגיב?'),
                p('קיבלת מייל זה כי אישרת לקבל הודעות בנוגע להמלצה שלך באתר מ׳חדש.', { muted: true, small: true }),
            ].join('');
            const emailFromName = 'מ׳חדש - הודעה מהממליצים';
            const emailReplyTo = user.email;

            const recMsg = await base44.entities.RecommendationMessage.create({
                recommendation_id: recommendation.id,
                recipient_email: recommendation.user_email,
                sender_name: user.full_name || user.email,
                sender_email: user.email,
                message: message.trim(),
                sent_date: new Date().toISOString(),
                sent_html: emailHtml,
                sent_subject: emailSubject,
                sent_from_name: emailFromName,
                sent_reply_to: emailReplyTo
            });

            // שלח מייל לממליץ — עם פיקסל מעקב פתיחות המקושר לרשומת ההמלצה
            await sendEmailViaResend({
                to: recommendation.user_email,
                subject: emailSubject,
                html: emailHtml,
                from_name: emailFromName,
                reply_to: emailReplyTo,
                tracking: { source_type: 'recommendation', source_id: recMsg.id, owner_email: user.email, business_id: recommendation.business_id || null }
            });

            setSuccess(true);
            setTimeout(() => {
                onClose();
            }, 2000);
        } catch (error) {
            console.error('Failed to send message:', error);
            alert('שגיאה בשליחת ההודעה. נסה שוב.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={true} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>שלח הודעה ל-{recommendation.display_name}</DialogTitle>
                    <DialogDescription>
                        ההודעה תישלח למייל של הממליץ
                    </DialogDescription>
                </DialogHeader>

                {success ? (
                    <div className="text-center py-8">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Send className="w-8 h-8 text-green-600" />
                        </div>
                        <p className="text-green-600 font-semibold">ההודעה נשלחה בהצלחה!</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <Textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="כתוב את ההודעה שלך..."
                            rows={5}
                            required
                        />
                        
                        <div className="flex gap-3">
                            <Button
                                type="submit"
                                disabled={isLoading}
                                className="flex-1 bg-purple-600 hover:bg-purple-700"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                                        שולח...
                                    </>
                                ) : (
                                    <>
                                        <Send className="w-4 h-4 ml-2" />
                                        שלח הודעה
                                    </>
                                )}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                                disabled={isLoading}
                            >
                                ביטול
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}