import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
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
            const emailHtml = `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #8b5cf6;">קיבלת הודעה חדשה!</h2>
                        <p>שלום ${recommendation.display_name},</p>
                        <p>${user.full_name || user.email} שלח/ה לך הודעה בנוגע להמלצה שלך על <strong>${recommendation.business_name}</strong>:</p>
                        
                        <div style="background: #f3f4f6; border-radius: 12px; padding: 20px; margin: 20px 0;">
                            <p style="color: #1f2937; margin: 0;">${message.trim()}</p>
                        </div>
                        
                        <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 16px; margin: 20px 0;">
                            <p style="color: #92400e; font-size: 13px; margin: 0;">
                                💬 <strong>רוצה להגיב?</strong> לחיצה על כפתור "תשובה" במייל תשלח את התגובה ישירות ל-${user.full_name || user.email}.
                            </p>
                        </div>
                        
                        <p style="color: #9ca3af; font-size: 12px; margin-top: 32px;">
                            קיבלת מייל זה כי אישרת לקבל הודעות בנוגע להמלצה שלך באתר פרסום המונים.
                        </p>
                    </div>
                `;
            const emailFromName = 'פרסום המונים - הודעה מהממליצים';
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