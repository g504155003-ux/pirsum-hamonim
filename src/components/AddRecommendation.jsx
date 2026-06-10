import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { checkIsBusinessOwner } from '@/functions/checkIsBusinessOwner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Star, Loader2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import FingerprintJS from '@fingerprintjs/fingerprintjs';

export default function AddRecommendation({ businessId, businessName, user, onClose, onSuccess }) {
    const [rating, setRating] = useState(0);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [comment, setComment] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [allowMessages, setAllowMessages] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showNameChoice, setShowNameChoice] = useState(false);
    const [isFirstRecommendation, setIsFirstRecommendation] = useState(true);
    const [hasExistingRecommendation, setHasExistingRecommendation] = useState(false);
    const [isChecking, setIsChecking] = useState(true);
    const [isOwnerBlocked, setIsOwnerBlocked] = useState(false);
    const [fingerprint, setFingerprint] = useState(null);

    useEffect(() => {
        // טען fingerprint
        FingerprintJS.load()
            .then(fp => fp.get())
            .then(result => setFingerprint(result.visitorId))
            .catch(() => {});

        checkExistingRecommendation();
        checkUserDisplayName();
    }, []);

    const checkExistingRecommendation = async () => {
        try {
            // בדיקת המלצה קיימת
            const existingRecommendations = await base44.entities.Recommendation.filter({
                business_id: businessId,
                user_email: user.email
            });
            if (existingRecommendations && existingRecommendations.length > 0) {
                setHasExistingRecommendation(true);
                setIsChecking(false);
                return;
            }

            // בדיקת בעל עסק (email + fingerprint)
            const fp = await FingerprintJS.load().then(f => f.get()).then(r => r.visitorId).catch(() => null);
            if (fp) setFingerprint(fp);

            const result = await checkIsBusinessOwner({ businessId, fingerprint: fp });
            if (result?.data?.isOwner) {
                setIsOwnerBlocked(true);
            }
        } catch (error) {
            console.error('Failed to check recommendation eligibility:', error);
        } finally {
            setIsChecking(false);
        }
    };

    const checkUserDisplayName = async () => {
        try {
            const userData = await base44.auth.me();
            
            if (userData.preferred_display_name) {
                setDisplayName(userData.preferred_display_name);
                setIsFirstRecommendation(false);
                setShowNameChoice(false);
            } else {
                setDisplayName(userData.full_name || '');
                setIsFirstRecommendation(true);
                setShowNameChoice(true);
            }
        } catch (error) {
            console.error('Failed to check user display name:', error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (rating === 0) {
            alert('אנא בחר דירוג');
            return;
        }
        
        if (!comment.trim()) {
            alert('אנא כתוב המלצה');
            return;
        }
        
        if (!displayName.trim()) {
            alert('אנא הזן שם');
            return;
        }

        setIsLoading(true);

        try {
            // שמור את השם המועדף אם זו ההמלצה הראשונה
            if (isFirstRecommendation) {
                await base44.auth.updateMe({
                    preferred_display_name: displayName.trim()
                });
            }

            // קבל את מייל בעל העסק - עדיפות ל-owner_email (אם הוזן ידנית ע"י מנהל)
            const businessData = await base44.entities.Business.filter({ id: businessId });
            const businessOwnerEmail = businessData && businessData.length > 0 
                ? (businessData[0].owner_email || businessData[0].created_by) 
                : null;

            await base44.entities.Recommendation.create({
                business_id: businessId,
                business_name: businessName,
                business_owner_email: businessOwnerEmail,
                user_email: user.email,
                display_name: displayName.trim(),
                rating: rating,
                comment: comment.trim(),
                allow_messages: allowMessages,
                business_owner_approved: false,
                admin_approved: false
            });

            // שלח מייל לבעל העסק
            if (businessOwnerEmail) {
                await sendEmailViaResend({
                    to: businessOwnerEmail,
                    subject: `המלצה חדשה על העסק "${businessName}" ממתינה לאישורך`,
                    html: `
                        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                            <h2 style="color: #8b5cf6;">קיבלת המלצה חדשה! 🌟</h2>
                            <p>שלום,</p>
                            <p><strong>${displayName.trim()}</strong> כתב/ה המלצה על העסק שלך <strong>"${businessName}"</strong>.</p>
                            
                            <div style="background: #f3f4f6; border-radius: 12px; padding: 20px; margin: 20px 0;">
                                <div style="margin-bottom: 10px;">
                                    <strong>דירוג:</strong> ${'⭐'.repeat(rating)}
                                </div>
                                <div>
                                    <strong>תוכן ההמלצה:</strong>
                                    <p style="margin-top: 8px; color: #1f2937;">${comment.trim()}</p>
                                </div>
                            </div>
                            
                            <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 16px; margin: 20px 0;">
                                <p style="color: #92400e; margin: 0;">
                                    ⚠️ <strong>דרוש אישור:</strong> כדי שההמלצה תופיע בעמוד העסק שלך, עליך לאשר אותה תחילה בלוח הבקרה.
                                </p>
                            </div>
                            
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${window.location.origin}/Dashboard" style="background: #8b5cf6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">
                                    אשר את ההמלצה בלוח הבקרה
                                </a>
                            </div>
                            
                            <p style="color: #9ca3af; font-size: 12px;">
                                לאחר אישורך, ההמלצה תועבר למנהל האתר לאישור סופי.
                            </p>
                        </div>
                    `,
                    from_name: 'פרסום המונים - המלצה חדשה'
                });
            }

            // שלח מייל למנהל האתר
            await sendEmailViaResend({
                to: 'info@pirsum-hamonim.com',
                subject: `המלצה חדשה על "${businessName}" - ממתינה לאישור בעל העסק`,
                html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #8b5cf6;">התקבלה המלצה חדשה במערכת</h2>
                        <p><strong>${displayName.trim()}</strong> כתב/ה המלצה על <strong>"${businessName}"</strong>.</p>
                        <p>ההמלצה ממתינה כעת לאישור בעל העסק.</p>
                        <p>דירוג: ${'⭐'.repeat(rating)}</p>
                        <p>תוכן: ${comment.trim()}</p>
                    </div>
                `,
                from_name: 'מערכת פרסום המונים'
            });

            alert('✅ תודה! ההמלצה שלך נשלחה בהצלחה.\n\nההמלצה תתפרסם רק לאחר אישור בעל העסק ומנהל האתר.');
            onSuccess();
        } catch (error) {
            console.error('Failed to add recommendation:', error);
            alert('שגיאה בהוספת ההמלצה. נסה שוב.');
        } finally {
            setIsLoading(false);
        }
    };

    if (isChecking) {
        return (
            <div className="py-8">
                <div className="flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                </div>
            </div>
        );
    }

    if (isOwnerBlocked) {
        return (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center space-y-3">
                <p className="text-lg font-semibold text-amber-900">
                    לא ניתן להוסיף המלצה לעסק שלך
                </p>
                <p className="text-sm text-amber-700">
                    בעלי עסק אינם יכולים להמליץ על העסק שלהם
                </p>
                <Button onClick={onClose} variant="outline" className="mt-2">סגור</Button>
            </div>
        );
    }

    if (hasExistingRecommendation) {
        return (
            <div>
                <div className="text-center mb-4">
                    <h3 className="text-xl font-bold text-slate-900">המלצה קיימת</h3>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center space-y-3">
                    <p className="text-lg font-semibold text-blue-900">
                        כבר כתבת המלצה על העסק הזה
                    </p>
                    <p className="text-sm text-blue-700">
                        ניתן לכתוב רק המלצה אחת לכל עסק
                    </p>
                    <Button
                        onClick={onClose}
                        variant="outline"
                        className="mt-4"
                    >
                        סגור
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {showNameChoice && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <p className="text-sm text-blue-900 font-semibold mb-2">
                                באיזה שם תרצה שההמלצה תופיע?
                            </p>
                            <p className="text-xs text-blue-700 mb-3">
                                השם שתבחר יישאר קבוע לכל ההמלצות שלך באתר
                            </p>
                            <Input
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                placeholder="הזן את השם המועדף שלך"
                                required
                            />
                        </div>
                    )}

                    {!showNameChoice && (
                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                            <p className="text-sm text-gray-700">
                                השם שיוצג בהמלצה: <strong>{displayName}</strong>
                            </p>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            דירוג
                        </label>
                        <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHoveredRating(star)}
                                    onMouseLeave={() => setHoveredRating(0)}
                                    className="focus:outline-none"
                                >
                                    <Star
                                        className={`w-8 h-8 transition-colors ${
                                            star <= (hoveredRating || rating)
                                                ? 'fill-yellow-400 text-yellow-400'
                                                : 'text-gray-300'
                                        }`}
                                    />
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            ההמלצה שלך
                        </label>
                        <Textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="ספר על החוויה שלך עם העסק..."
                            rows={5}
                            required
                        />
                    </div>

                    <div className="flex items-center gap-2 bg-purple-50 border border-purple-200 rounded-lg p-4">
                        <Checkbox
                            id="allow-messages"
                            checked={allowMessages}
                            onCheckedChange={setAllowMessages}
                        />
                        <label
                            htmlFor="allow-messages"
                            className="text-sm text-purple-900 cursor-pointer"
                        >
                            אני מאשר/ת לאנשים לשלוח לי הודעות בנוגע להמלצה זו
                        </label>
                    </div>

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
                                'פרסם המלצה'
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
        </div>
    );
}