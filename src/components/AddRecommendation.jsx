import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Star, Loader2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

export default function AddRecommendation({ businessId, businessName, user, onClose, onSuccess }) {
    const [rating, setRating] = useState(0);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [comment, setComment] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [allowMessages, setAllowMessages] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showNameChoice, setShowNameChoice] = useState(false);
    const [isFirstRecommendation, setIsFirstRecommendation] = useState(true);

    useEffect(() => {
        checkUserDisplayName();
    }, []);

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

            await base44.entities.Recommendation.create({
                business_id: businessId,
                business_name: businessName,
                user_email: user.email,
                display_name: displayName.trim(),
                rating: rating,
                comment: comment.trim(),
                allow_messages: allowMessages
            });

            onSuccess();
        } catch (error) {
            console.error('Failed to add recommendation:', error);
            alert('שגיאה בהוספת ההמלצה. נסה שוב.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>הוסף המלצה ל-{businessName}</CardTitle>
            </CardHeader>
            <CardContent>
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
            </CardContent>
        </Card>
    );
}