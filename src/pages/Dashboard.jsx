import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Business } from '@/entities/Business';
import BusinessForm from '@/components/BusinessForm';
import PromotionSender from '@/components/PromotionSender';
import NewBusinessWizard from '@/components/NewBusinessWizard';
import BusinessRankingBoard from '@/components/BusinessRankingBoard';
import RecipientsHistory from '@/components/RecipientsHistory';
import PendingRecommendations from '@/components/PendingRecommendations';
import { Loader2, AlertCircle, CheckCircle, Plus, Building, AlertTriangle, Edit, Send, Trash2, ChevronDown, ChevronUp, Mail } from 'lucide-react';
import { differenceInDays, addDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const StatusCard = ({ business }) => {
    // עסק שטרם אושר
    if (!business.is_active) {
        const currentCredits = business.current_month_recipients_count || 0;
        const savedForNext = business.saved_recipients_for_next_month || 0;
        
        if (currentCredits >= 7) {
            return (
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-3 rounded-lg shadow-lg">
                    <div className="flex items-center gap-2 mb-1">
                        <AlertCircle className="h-6 w-6 animate-pulse" />
                        <span className="font-bold text-lg">ממתין לאישור מנהל</span>
                    </div>
                    <p className="text-sm text-blue-50">
                        העסק והמיילים יישלחו רק לאחר אישור המנהל
                    </p>
                </div>
            );
        }
        
        if (currentCredits > 0 || savedForNext > 0) {
            return (
                <div className="bg-orange-100 text-orange-800 px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
                    <AlertCircle className="h-5 w-5" />
                    <span>נדרשות עוד {7 - currentCredits} נקודות</span>
                </div>
            );
        }
        
        return (
            <div className="bg-orange-100 text-orange-800 px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                <span>ממתין לפרסום ראשוני</span>
            </div>
        );
    }
    
    // עסק מאושר אבל טרם פרסם
    if (!business.current_month_start_date) {
        return (
            <div className="bg-yellow-100 text-yellow-800 px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                <span>פרסום ראשוני</span>
            </div>
        );
    }

    // עסק מאושר ופעיל - חישוב תאריך פקיעה כולל נמענים שמורים
    const monthStart = new Date(business.current_month_start_date);
    const savedRecipients = business.saved_recipients_for_next_month || 0;
    
    // כל 7 נמענים שמורים = 30 ימים נוספים
    const extraDays = Math.floor(savedRecipients / 7) * 30;
    const monthEnd = addDays(monthStart, 30 + extraDays);
    const daysRemaining = differenceInDays(monthEnd, new Date());

    if (daysRemaining <= 0) {
        return (
            <div className="bg-red-100 text-red-800 px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                <span>העסק לא פעיל</span>
            </div>
        );
    }

    if (daysRemaining <= 7) {
        return (
            <div className="bg-yellow-100 text-yellow-800 px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                <span>נשארו {daysRemaining} ימים</span>
            </div>
        );
    }

    return (
        <div className="bg-green-100 text-green-800 px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            <span>פעיל ({daysRemaining} ימים)</span>
        </div>
    );
};

// פונקציה לבדיקה אם היום יום איסור שליחה (שישי, שבת, חגים וערבי חגים)
const isRestrictedDay = (date) => {
    const dayOfWeek = date.getDay(); // 0 = ראשון, 5 = שישי, 6 = שבת
    
    // שישי ושבת
    if (dayOfWeek === 5 || dayOfWeek === 6) return true;
    
    // רשימת חגים וערבי חגים (תאריכים גרגוריאניים לשנת 2025-2026)
    // יש לעדכן מדי שנה או להשתמש בספריית לוח עברי
    const holidays2025 = [
        // ראש השנה
        '2025-09-22', '2025-09-23', '2025-09-24',
        // יום כיפור
        '2025-09-30', '2025-10-01',
        // סוכות
        '2025-10-05', '2025-10-06', '2025-10-07',
        // שמחת תורה
        '2025-10-12', '2025-10-13',
        // חנוכה (רק היום הראשון)
        '2025-12-14', '2025-12-15',
        // ט"ו בשבט
        '2026-02-02', '2026-02-03',
        // פורים
        '2026-03-02', '2026-03-03',
        // פסח
        '2026-03-31', '2026-04-01', '2026-04-02', '2026-04-03', '2026-04-04', '2026-04-05', '2026-04-06', '2026-04-07',
        // יום העצמאות
        '2026-04-22', '2026-04-23',
        // ל"ג בעומר
        '2026-05-09', '2026-05-10',
        // שבועות
        '2026-05-21', '2026-05-22', '2026-05-23'
    ];
    
    const dateStr = date.toISOString().split('T')[0];
    return holidays2025.includes(dateStr);
};

// פונקציה לבדיקת ושליחת התראות
const checkAndSendWarnings = async (businesses, userEmail) => {
    const now = new Date();
    
    // בדוק אם היום הוא יום איסור שליחה
    if (isRestrictedDay(now)) {
        console.log('לא נשלחו התראות - יום שישי/שבת/חג/ערב חג');
        return;
    }
    
    for (const business of businesses) {
        // דלג על עסקים לא מאושרים או ללא תאריך התחלה
        if (!business.is_active || !business.current_month_start_date) continue;
        
        const monthStart = new Date(business.current_month_start_date);
        const savedRecipients = business.saved_recipients_for_next_month || 0;
        const extraDays = Math.floor(savedRecipients / 7) * 30;
        const monthEnd = addDays(monthStart, 30 + extraDays);
        const daysRemaining = differenceInDays(monthEnd, now);
        
        // בדוק אם התראה כבר נשלחה היום
        const lastWarningSent = business.last_warning_sent_date ? new Date(business.last_warning_sent_date) : null;
        const hoursSinceLastWarning = lastWarningSent ? (now - lastWarningSent) / (1000 * 60 * 60) : 999;
        
        // אל תשלח יותר מהתראה אחת ב-24 שעות
        if (hoursSinceLastWarning < 24) continue;
        
        try {
            // התראה: נשארו 3 ימים או פחות (אבל העסק עדיין פעיל)
            if (daysRemaining > 0 && daysRemaining <= 3 && business.last_warning_type !== '3_days_left') {
                await base44.integrations.Core.SendEmail({
                    to: userEmail,
                    subject: `⏰ התראה: נשארו ${daysRemaining} ימים לסיום הפרסום של "${business.name}"`,
                    body: `
                        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                            <h2 style="color: #f59e0b;">⏰ התראת תזכורת</h2>
                            <p>שלום,</p>
                            <p>זו תזכורת שחודש הפרסום של העסק שלך <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                            
                            <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                                <h3 style="color: #92400e; margin-top: 0;">נשארו רק ${daysRemaining} ימים!</h3>
                                <p style="font-size: 18px; color: #78350f;">כדי לשמור על העסק שלך פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.</p>
                            </div>
                            
                            <h3 style="color: #8b5cf6;">מה קורה אם לא אשלח פרסום?</h3>
                            <p>אם לא תשלח פרסום ל-7 נמענים עד תום התקופה, העסק שלך יוסר מהאתר ולא יהיה גלוי ללקוחות פוטנציאליים.</p>
                            
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${window.location.origin}/Dashboard" style="background: #8b5cf6; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 18px;">
                                    שלח פרסום עכשיו
                                </a>
                            </div>
                            
                            <p>תודה שאתה חלק מקהילת "פרסום המונים"!</p>
                            <p>בהצלחה,<br>צוות פרסום המונים</p>
                        </div>
                    `,
                    from_name: 'פרסום המונים - התראה אוטומטית'
                });
                
                await Business.update(business.id, {
                    last_warning_sent_date: now.toISOString(),
                    last_warning_type: '3_days_left'
                });
            }
            
            // התראה: העסק פג תוקפו
            if (daysRemaining <= 0 && business.last_warning_type !== 'expired') {
                await base44.integrations.Core.SendEmail({
                    to: userEmail,
                    subject: `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`,
                    body: `
                        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                            <h2 style="color: #dc2626;">🚨 פרסום העסק שלך הסתיים</h2>
                            <p>שלום,</p>
                            <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.</p>
                            
                            <div style="background-color: #fee2e2; border: 2px solid #dc2626; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                                <h3 style="color: #991b1b; margin-top: 0;">העסק שלך אינו מופיע יותר באתר</h3>
                                <p style="font-size: 18px; color: #7f1d1d;">לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>
                            </div>
                            
                            <h3 style="color: #8b5cf6;">איך אני מחזיר את העסק לאוויר?</h3>
                            <p>כדי להחזיר את העסק לאתר ולהמשיך לקבל חשיפה:</p>
                            <ol style="font-size: 16px; line-height: 2;">
                                <li>היכנס ללוח הבקרה שלך</li>
                                <li>שלח פרסום ל-7 נמענים חדשים</li>
                                <li>העסק יחזור להיות פעיל ל-30 יום נוספים</li>
                            </ol>
                            
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${window.location.origin}/Dashboard" style="background: #dc2626; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 18px;">
                                    חזור לפרסום עכשיו!
                                </a>
                            </div>
                            
                            <p style="font-size: 14px; color: #666;">💡 <strong>טיפ:</strong> כדי למנע מצב זה בעתיד, אפשר לשלוח פרסומים מוקדם יותר ולשמור נמענים נוספים לחודש הבא.</p>
                            
                            <p>אנחנו כאן לעזור!<br>צוות פרסום המונים</p>
                        </div>
                    `,
                    from_name: 'פרסום המונים - התראה חשובה'
                });
                
                await Business.update(business.id, {
                    last_warning_sent_date: now.toISOString(),
                    last_warning_type: 'expired'
                });
            }
            
        } catch (error) {
            console.error(`Failed to send warning for business ${business.id}:`, error);
        }
    }
};

export default function Dashboard() {
    const [user, setUser] = useState(null);
    const [businesses, setBusinesses] = useState([]);
    const [draftBusiness, setDraftBusiness] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [showNewBusinessWizard, setShowNewBusinessWizard] = useState(false);
    const [editingBusiness, setEditingBusiness] = useState(null);
    const [promotingBusiness, setPromotingBusiness] = useState(null);
    const [expandedBusinesses, setExpandedBusinesses] = useState({});

    const loadData = useCallback(async () => {
        try {
            setIsLoading(true);
            const currentUser = await base44.auth.me();
            setUser(currentUser);
            const userBusinesses = await base44.entities.Business.filter({ created_by: currentUser.email }, '-created_date');
            const businessesArray = Array.isArray(userBusinesses) ? userBusinesses : [];
            
            // חיפוש עסק טיוטה (לא מאושר וללא מספיק זיכויים)
            const draft = businessesArray.find(b => 
                !b.is_active && (b.current_month_recipients_count || 0) < 7
            );
            
            setDraftBusiness(draft || null);
            
            // רק עסקים שכבר מאושרים או שיש להם מספיק זיכויים
            const completedBusinesses = businessesArray.filter(b => 
                b.is_active || (b.current_month_recipients_count || 0) >= 7
            );
            
            setBusinesses(completedBusinesses);
            
            // בדוק ושלח התראות אם נדרש
            await checkAndSendWarnings(completedBusinesses, currentUser.email);
            
            // פתח את האשף אוטומטית רק אם אין טיוטה ואין עסקים שהושלמו
            if (!draft && completedBusinesses.length === 0) {
                setShowNewBusinessWizard(true);
            }
        } catch (err) {
            console.error("Authentication error:", err);
            setError('authentication_required');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleBusinessSaved = (savedBusiness) => {
        // אם העסק שהיה טיוטה עכשיו הגיע ל-7+ זיכויים (או הפך לפעיל), הוא כבר לא טיוטה
        if ((savedBusiness.current_month_recipients_count || 0) >= 7) { 
            setDraftBusiness(null); // נקה את הטיוטה
            setShowNewBusinessWizard(false); // סגור את האשף אם היה פתוח לטיוטה
            
            // עדכן את רשימת העסקים שהושלמו/אושר
            setBusinesses(prevBusinesses => {
                const index = prevBusinesses.findIndex(b => b.id === savedBusiness.id);
                if (index > -1) {
                    // עדכן עסק קיים ברשימת העסקים
                    return prevBusinesses.map(b => b.id === savedBusiness.id ? savedBusiness : b);
                } else {
                    // הוסף עסק חדש לרשימת העסקים
                    return [savedBusiness, ...prevBusinesses];
                }
            });
        } else {
            // אם עדיין אין מספיק זיכויים, זה נשאר עסק טיוטה
            setDraftBusiness(savedBusiness);
        }
    };

    const handleDeactivateBusiness = async (businessId) => {
        try {
            await base44.entities.Business.update(businessId, { is_active: false, current_month_start_date: null });
            await loadData();
        } catch (error) {
            console.error("Failed to deactivate business:", error);
            alert("שגיאה בהסרת העסק מהפרסום.");
        }
    };

    const handleDeleteBusiness = async (businessId) => {
        try {
            await base44.entities.Business.delete(businessId);
            await loadData(); // טען מחדש את הנתונים כדי לעדכן את הרשימות
        } catch (error) {
            console.error("Failed to delete business:", error);
            alert("שגיאה במחיקת העסק.");
        }
    };
    
    if (isLoading) {
        return <div className="flex justify-center items-center h-screen"><Loader2 className="h-16 w-16 animate-spin text-purple-500" /></div>;
    }

    if (error === 'authentication_required') {
        return (
            <div className="container mx-auto py-20 text-center">
                 <AlertCircle className="h-12 w-12 mx-auto text-purple-500" />
                <p className="mt-4 text-2xl font-bold text-gray-700">נדרשת התחברות</p>
                <p className="mt-2 text-gray-600">כדי לגשת ללוח הבקרה ולפרסם עסק, עליך להתחבר תחילה.</p>
                <button onClick={() => base44.auth.redirectToLogin(window.location.href)} className="btn-primary mt-8 px-8 py-3 text-lg">
                    התחברות / הרשמה
                </button>
            </div>
        );
    }
    
    if (!user) return null;

    return (
        <div className="container mx-auto py-12 space-y-12">
            <div className="flex justify-between items-center">
                <h1 className="text-4xl md:text-5xl font-extrabold text-gray-800">לוח הבקרה</h1>
                 {!showNewBusinessWizard && (businesses.length > 0 || draftBusiness) && (
                     <button onClick={() => setShowNewBusinessWizard(true)} className="btn-primary px-6 py-3 rounded-xl font-bold flex items-center gap-2">
                         <Plus className="w-5 h-5" />
                         <span>הוסף עסק חדש</span>
                     </button>
                 )}
            </div>
            
            {/* המלצות ממתינות לאישור */}
            {user && !showNewBusinessWizard && (
                <PendingRecommendations userEmail={user.email} />
            )}
            
            {/* הצגת טיוטה קיימת עם אפשרות להמשיך */}
            {draftBusiness && !showNewBusinessWizard && (
                <Card className="border-2 border-orange-300 bg-orange-50">
                    <CardContent className="p-6">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-3">
                                    <AlertTriangle className="w-6 h-6 text-orange-600" />
                                    <h3 className="text-xl font-bold text-orange-900">יש לך עסק בתהליך רישום!</h3>
                                </div>
                                <p className="text-orange-800 mb-2">
                                    <strong>שם העסק:</strong> {draftBusiness.name || 'לא הושלם'}
                                </p>
                                <p className="text-orange-700 text-sm mb-4">
                                    {draftBusiness.current_month_recipients_count >= 7 
                                        ? `✅ ${draftBusiness.current_month_recipients_count} נקודות זיכוי - ממתין לאישור מנהל`
                                        : `📊 יש לך ${draftBusiness.current_month_recipients_count || 0} נקודות זיכוי. נדרשות עוד ${7 - (draftBusiness.current_month_recipients_count || 0)} להשלמת הרישום.`
                                    }
                                </p>
                                <div className="flex gap-3">
                                    <Button 
                                        onClick={() => setShowNewBusinessWizard(true)}
                                        className="bg-orange-600 hover:bg-orange-700 text-white"
                                    >
                                        המשך מהנקודה שבה הפסקת
                                    </Button>
                                    <Button 
                                        onClick={() => {
                                            setDraftBusiness(null);
                                            setShowNewBusinessWizard(true);
                                        }}
                                        variant="outline"
                                        className="border-purple-300 text-purple-700 hover:bg-purple-50"
                                    >
                                        <Plus className="w-4 h-4 ml-2" />
                                        התחל עסק נוסף
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="outline" className="border-red-300 text-red-700 hover:bg-red-50">
                                                <Trash2 className="w-4 h-4 ml-2" />
                                                מחק טיוטה
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent dir="rtl">
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>מחיקת הטיוטה</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    האם אתה בטוח שברצונך למחוק את הטיוטה? כל ההתקדמות תאבד.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                <AlertDialogAction 
                                                    onClick={() => handleDeleteBusiness(draftBusiness.id)} 
                                                    className="bg-red-600 hover:bg-red-700"
                                                >
                                                    מחק טיוטה
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}
            
            {showNewBusinessWizard && (
                <>
                    {/* הסבר על שלב הפרסום */}
                    {(draftBusiness || (!draftBusiness && businesses.length === 0)) && (
                        <div className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-300 rounded-xl p-6 mb-6">
                            <h3 className="text-xl font-bold text-purple-900 mb-3 flex items-center gap-2">
                                <Mail className="w-6 h-6" />
                                שלב הפרסום - המפתח להצלחת העסק שלך
                            </h3>
                            <div className="space-y-3 text-gray-800">
                                <p className="text-base leading-relaxed">
                                    בשלב זה תפרסם את העסק שלך באמצעות שליחת מיילים לאנשים מהסביבה שלך - חברים, משפחה, מכרים ואנשי קשר.
                                </p>
                                <div className="bg-white rounded-lg p-4 border border-purple-200">
                                    <h4 className="font-bold text-purple-900 mb-2">🎯 למה זה חשוב?</h4>
                                    <ul className="space-y-2 text-sm">
                                        <li className="flex items-start gap-2">
                                            <span className="text-purple-600 font-bold">•</span>
                                            <span><strong>חשיפה רחבה:</strong> כל אדם ששולח מייל למקורביו יוצר גל פרסום - הם יכולים להמליץ על העסק שלך לאחרים</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span className="text-purple-600 font-bold">•</span>
                                            <span><strong>מנגנון "גלגל שלג":</strong> ככל שיותר אנשים יכירו את העסק, כך יותר אנשים יראו אותו ויגיעו אליך</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span className="text-purple-600 font-bold">•</span>
                                            <span><strong>ללא עלות:</strong> במקום לשלם על פרסום, אתה מחלק את המאמץ עם עסקים אחרים - כולם מפרסמים את כולם</span>
                                        </li>
                                    </ul>
                                </div>
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <h4 className="font-semibold text-blue-900 mb-2">💡 חשוב לדעת</h4>
                                    <p className="text-sm text-blue-800">
                                        המיילים הפרסומיים <strong>לא יישלחו עדיין</strong>. הם יישלחו אוטומטית רק לאחר שהמנהל יאשר את העסק והוא יופיע בעמוד הבית. 
                                        כך נמנע מצב שבו אנשים מקבלים הזמנה לצפות בעסק שעדיין לא מוצג באתר.
                                    </p>
                                    <p className="text-sm text-blue-800 mt-2">
                                        ✅ <strong>ההתקדמות שלך נשמרת אוטומטית</strong> - גם אם תצא מהדף, תוכל להמשיך מהנקודה הזו.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <NewBusinessWizard 
                        user={user}
                        existingDraft={draftBusiness}
                        businesses={businesses}
                        onSave={handleBusinessSaved} 
                        onCancel={() => {
                            // אם יש עסקים שהושלמו או יש טיוטה שעדיין לא הגיעה ל-7 זיכויים, אפשר לבטל את האשף
                            if (businesses.length > 0 || (draftBusiness && (draftBusiness.current_month_recipients_count || 0) < 7)) {
                                setShowNewBusinessWizard(false);
                            }
                        }}
                    />
                </>
            )}
            
            {/* הצגת עסקים פעילים/מאושרים, רק אם האשף אינו פתוח */}
            {businesses.length > 0 && !showNewBusinessWizard && (
                <div className="space-y-6">
                     <h2 className="text-3xl font-bold text-gray-700">העסקים שלי</h2>
                     <div className="space-y-6">
                        {businesses.map(business => {
                                 const isExpanded = expandedBusinesses[business.id] !== false; // ברירת מחדל: פתוח
                                 return (
                                     <Card key={business.id} className="card-modern overflow-hidden">
                                         <div className="p-6">
                                             <div 
                                                 className="flex justify-between items-center gap-4 cursor-pointer"
                                                 onClick={() => setExpandedBusinesses(prev => ({
                                                     ...prev,
                                                     [business.id]: !isExpanded
                                                 }))}
                                             >
                                                 <div className="flex items-center gap-4 flex-1">
                                                     <div className="w-16 h-16 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0 shadow-inner">
                                                         {business.image_urls && business.image_urls[0] ? (
                                                             <img src={business.image_urls[0]} alt={business.name} className="w-full h-full object-cover rounded-xl"/>
                                                         ) : <Building className="w-8 h-8 text-purple-500"/>}
                                                     </div>
                                                     <div className="flex-1">
                                                          <h3 className="font-bold text-xl text-gray-800">{business.name}</h3>
                                                          <p className="text-md text-gray-500">{(business.locations || []).join(', ')}</p>
                                                     </div>
                                                 </div>
                                                 <div className="flex items-center gap-3">
                                                     <StatusCard business={business} />
                                                     <Button variant="ghost" size="icon" className="bg-yellow-100 hover:bg-yellow-200 text-yellow-700">
                                                                                                               {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                                                                                                           </Button>
                                                 </div>
                                             </div>

                                             {isExpanded && (
                                                 <>
                                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 mt-6">
                                                         <Button
                                                             onClick={() => setPromotingBusiness(business)}
                                                             className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-bold py-6 text-lg"
                                                         >
                                                             <Send className="w-5 h-5 ml-2" />
                                                             שליחת מיילים: פרסום / בקשת המלצה
                                                         </Button>

                                                         <Button
                                                             onClick={() => setEditingBusiness(business)}
                                                             variant="outline"
                                                             className="border-purple-300 text-purple-700 hover:bg-purple-50 font-bold py-6 text-lg"
                                                         >
                                                             <Edit className="w-5 h-5 ml-2" />
                                                             ערוך את העסק שלך
                                                         </Button>
                                                     </div>

                                                     <div className="border-t pt-4">
                                                         <RecipientsHistory business={business} />
                                                     </div>

                                                     <Card className="bg-red-50 border-red-200 mt-6">
                                                         <CardContent className="p-4">
                                                             <h4 className="font-semibold text-red-800 mb-3">ניהול העסק</h4>
                                                             <div className="space-y-3">
                                                                 <AlertDialog>
                                                                     <AlertDialogTrigger asChild>
                                                                         <Button variant="outline" className="w-full border-orange-300 text-orange-700 hover:bg-orange-50">
                                                                             הסר עסק מהפרסום (זמני)
                                                                         </Button>
                                                                     </AlertDialogTrigger>
                                                                     <AlertDialogContent dir="rtl">
                                                                         <AlertDialogHeader>
                                                                             <AlertDialogTitle>הסרת עסק מהפרסום</AlertDialogTitle>
                                                                             <AlertDialogDescription>
                                                                                 העסק יוסר זמנית מהאתר אך הנתונים יישמרו. תוכל להפעיל אותו שוב בעתיד.
                                                                             </AlertDialogDescription>
                                                                         </AlertDialogHeader>
                                                                         <AlertDialogFooter>
                                                                             <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                                             <AlertDialogAction onClick={() => handleDeactivateBusiness(business.id)} className="bg-orange-600 hover:bg-orange-700">
                                                                                 הסר מהפרסום
                                                                             </AlertDialogAction>
                                                                         </AlertDialogFooter>
                                                                     </AlertDialogContent>
                                                                 </AlertDialog>

                                                                 <AlertDialog>
                                                                     <AlertDialogTrigger asChild>
                                                                         <Button variant="destructive" className="w-full">
                                                                             מחק עסק לגמרי
                                                                         </Button>
                                                                     </AlertDialogTrigger>
                                                                     <AlertDialogContent dir="rtl">
                                                                         <AlertDialogHeader>
                                                                             <AlertDialogTitle>מחיקת העסק לגמרי</AlertDialogTitle>
                                                                             <AlertDialogDescription>
                                                                                 פעולה זו תמחק את העסק לצמיתות כולל כל הנתונים. לא ניתן לשחזר את הפעולה.
                                                                             </AlertDialogDescription>
                                                                         </AlertDialogHeader>
                                                                         <AlertDialogFooter>
                                                                             <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                                             <AlertDialogAction onClick={() => handleDeleteBusiness(business.id)} className="bg-red-600 hover:bg-red-700">
                                                                                 מחק לגמרי
                                                                             </AlertDialogAction>
                                                                         </AlertDialogFooter>
                                                                     </AlertDialogContent>
                                                                 </AlertDialog>
                                                             </div>
                                                         </CardContent>
                                                     </Card>
                                                 </>
                                             )}
                                         </div>
                                     </Card>
                                 );
                             })}
                          </div>
                </div>
            )}
            
            <Dialog open={!!editingBusiness} onOpenChange={(open) => !open && setEditingBusiness(null)}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>עריכת העסק: {editingBusiness?.name}</DialogTitle>
                    </DialogHeader>
                    {editingBusiness && (
                        <div className="mt-4">
                            <BusinessForm 
                                business={editingBusiness} 
                                onSave={(savedBusiness) => {
                                    handleBusinessSaved(savedBusiness);
                                    setEditingBusiness(null);
                                }}
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
            
            <Dialog open={!!promotingBusiness} onOpenChange={(open) => !open && setPromotingBusiness(null)}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>שליחת פרסום עבור: {promotingBusiness?.name}</DialogTitle>
                    </DialogHeader>
                    {promotingBusiness && (
                        <div className="mt-4 space-y-6">
                            <PromotionSender 
                                user={user} 
                                business={promotingBusiness} 
                                onPromotionSent={(savedBusiness) => {
                                    handleBusinessSaved(savedBusiness);
                                    // לא נסגור את החלון אוטומטית - המשתמש יסגור בעצמו
                                }}
                            />
                            {/* BusinessRankingBoard is often related to promotion activity, keep it here */}
                            <BusinessRankingBoard />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}