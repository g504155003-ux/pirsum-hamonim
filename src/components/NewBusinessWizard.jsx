import React, { useState, useEffect } from 'react';
import BusinessForm from './BusinessForm';
import PromotionSender from './PromotionSender';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ArrowRight, CheckCircle, Clock, PhoneCall, Mail } from 'lucide-react';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";

const MINIMUM_RECIPIENTS = 7;

export default function NewBusinessWizard({ user, onSave, onCancel, existingDraft = null, businesses = [] }) {
    const [step, setStep] = useState(existingDraft ? 2 : 1);
    const [businessData, setBusinessData] = useState(existingDraft || null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [currentCredits, setCurrentCredits] = useState(existingDraft?.current_month_recipients_count || 0);
    const [showSuccessDialog, setShowSuccessDialog] = useState(false);
    
    // Phone help request state
    const [showHelpRequest, setShowHelpRequest] = useState(false);
    const [helpRequest, setHelpRequest] = useState({
        name: '',
        email: '',
        phone: '',
        timeSlot: ''
    });
    const [isSubmittingHelp, setIsSubmittingHelp] = useState(false);
    const [helpSubmitSuccess, setHelpSubmitSuccess] = useState(false);
    
    useEffect(() => {
        const loadUserData = async () => {
            try {
                const currentUser = await base44.auth.me();
                if (currentUser) {
                    setHelpRequest(prev => ({
                        ...prev,
                        name: currentUser.full_name || '',
                        email: currentUser.email || ''
                    }));
                }
            } catch (err) {
                console.log("User not logged in");
            }
        };
        loadUserData();
    }, []);

    const handleDetailsSubmit = async (data) => {
        setIsLoading(true);
        setError('');

        try {
            // שמירת העסק כטיוטה מיד לאחר שלב 1
            let savedBusiness;
            
            if (existingDraft) {
                // עדכון טיוטה קיימת
                savedBusiness = await base44.entities.Business.update(existingDraft.id, data);
                
                // שליחת התראה למנהל על עדכון טיוטה (רק אם עדיין אין נמענים)
                if (!savedBusiness.current_month_recipients_count || savedBusiness.current_month_recipients_count === 0) {
                    await base44.integrations.Core.SendEmail({
                        to: 'g504155003@gmail.com',
                        subject: `✏️ משתמש עדכן עסק בטיוטה: ${savedBusiness.name}`,
                        body: `
                            <div dir="rtl">
                                <h3>משתמש עדכן עסק שבטיוטה</h3>
                                <p><strong>שם העסק:</strong> ${savedBusiness.name}</p>
                                <p><strong>בעל העסק:</strong> ${savedBusiness.created_by}</p>
                                <p><strong>תיאור:</strong> ${savedBusiness.description || 'לא הוזן'}</p>
                                <p><strong>מיקומים:</strong> ${savedBusiness.locations?.length > 0 ? savedBusiness.locations.join(', ') : 'לא הוזנו'}</p>
                                <p><strong>קטגוריות:</strong> ${savedBusiness.categories?.length > 0 ? savedBusiness.categories.join(', ') : 'לא הוזנו'}</p>
                                
                                <h4 style="color: #f59e0b; margin-top: 20px;">📍 איפה המשתמש עצר:</h4>
                                <p style="font-size: 16px; font-weight: bold; color: #f59e0b;">
                                    עדכן את פרטי העסק (שלב 1) והמשיך לשלב 2, אך טרם התחיל לשלוח נמענים
                                </p>
                                
                                <p style="margin-top: 20px; color: #666;">המערכת שומרת את ההתקדמות, והמשתמש יכול להמשיך בכל עת.</p>
                            </div>
                        `,
                        from_name: 'מערכת פרסום המונים - התראה אוטומטית'
                    }).catch(err => console.error('Failed to send draft update notification:', err));
                }
            } else {
                // יצירת טיוטה חדשה
                const draftData = {
                    ...data,
                    is_active: false,
                    current_month_recipients_count: 0,
                    total_recipients_sent: 0,
                    recipients_history: [],
                    pending_recipients_to_send: []
                };
                savedBusiness = await base44.entities.Business.create(draftData);
                
                // שליחת התראה למנהל על עסק חדש שנוצר
                await base44.integrations.Core.SendEmail({
                    to: 'g504155003@gmail.com',
                    subject: `🆕 משתמש חדש התחיל רישום עסק: ${savedBusiness.name}`,
                    body: `
                        <div dir="rtl">
                            <h3>משתמש חדש התחיל לרשום עסק</h3>
                            <p><strong>שם העסק:</strong> ${savedBusiness.name}</p>
                            <p><strong>בעל העסק:</strong> ${savedBusiness.created_by}</p>
                            <p><strong>תיאור:</strong> ${savedBusiness.description || 'לא הוזן'}</p>
                            <p><strong>מיקומים:</strong> ${savedBusiness.locations?.length > 0 ? savedBusiness.locations.join(', ') : 'לא הוזנו'}</p>
                            <p><strong>קטגוריות:</strong> ${savedBusiness.categories?.length > 0 ? savedBusiness.categories.join(', ') : 'לא הוזנו'}</p>
                            
                            <h4 style="color: #f59e0b; margin-top: 20px;">📍 איפה המשתמש עצר:</h4>
                            <p style="font-size: 16px; font-weight: bold; color: #f59e0b;">
                                מילא את פרטי העסק הבסיסיים אך טרם התחיל לשלוח נמענים (שלב 2)
                            </p>
                            
                            <p style="margin-top: 20px; color: #666;">המערכת שומרת את ההתקדמות, והמשתמש יכול להמשיך בכל עת.</p>
                        </div>
                    `,
                    from_name: 'מערכת פרסום המונים - התראה אוטומטית'
                }).catch(err => console.error('Failed to send new business notification:', err));
            }
            
            setBusinessData(savedBusiness);
            setCurrentCredits(savedBusiness.current_month_recipients_count || 0);
            setStep(2);
            window.scrollTo(0, 0);
        } catch (err) {
            setError('שגיאה בשמירת פרטי העסק. אנא נסה שוב.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handlePromotionSuccess = async (recipients, history, credits, invalidEmails = []) => {
        if (!businessData || !businessData.id) {
            setError("שגיאה: לא נמצא מזהה עסק.");
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            // עדכון העסק עם הנמענים שנשמרו והמיילים הלא תקינים
            const updateData = {
                current_month_recipients_count: credits,
                pending_recipients_to_send: recipients,
                invalid_emails_history: invalidEmails
            };
            
            if (!businessData.current_month_start_date) {
                updateData.current_month_start_date = new Date().toISOString().split('T')[0];
            }

            const updatedBusiness = await base44.entities.Business.update(businessData.id, updateData);

            // עדכון ה-state המקומי מיד עם הנתונים החדשים
            setBusinessData(updatedBusiness);
            setCurrentCredits(credits);

            // אם יש מספיק זיכויים - הצג דיאלוג הצלחה ושלח למנהל להודעה
            if (credits >= MINIMUM_RECIPIENTS) {
                setShowSuccessDialog(true);
                
                await base44.integrations.Core.SendEmail({
                    to: 'g504155003@gmail.com',
                    subject: 'עסק חדש מחכה לאישור: פרסום המונים',
                    body: `
                        <div dir="rtl">
                            <h3>עסק חדש נרשם וממתין לאישורך</h3>
                            <p><strong>שם העסק:</strong> ${updatedBusiness.name}</p>
                            <p><strong>בעל העסק:</strong> ${updatedBusiness.created_by}</p>
                            <p><strong>נקודות זיכוי:</strong> ${credits}</p>
                            <p><strong>מספר מיילים ממתינים לשליחה:</strong> ${recipients.length}</p>
                            <p style="color: #f59e0b; font-weight: bold;">⚠️ המיילים הפרסומיים יישלחו אוטומטית רק לאחר שתאשר את העסק!</p>
                            <p>אנא היכנס לעמוד הניהול כדי לאשר אותו.</p>
                        </div>
                    `
                });
            } else {
                // המשתמש שמר נמענים אבל עדיין אין מספיק - שלח הודעה על התקדמות חלקית
                await base44.integrations.Core.SendEmail({
                    to: 'g504155003@gmail.com',
                    subject: `⏸️ משתמש התקדם ברישום עסק: ${updatedBusiness.name}`,
                    body: `
                        <div dir="rtl">
                            <h3>משתמש התקדם ברישום עסק אך עדיין לא השלים</h3>
                            <p><strong>שם העסק:</strong> ${updatedBusiness.name}</p>
                            <p><strong>בעל העסק:</strong> ${updatedBusiness.created_by}</p>
                            <p><strong>תיאור:</strong> ${updatedBusiness.description || 'לא הוזן'}</p>
                            <p><strong>מיקומים:</strong> ${updatedBusiness.locations?.length > 0 ? updatedBusiness.locations.join(', ') : 'לא הוזנו'}</p>
                            <p><strong>קטגוריות:</strong> ${updatedBusiness.categories?.length > 0 ? updatedBusiness.categories.join(', ') : 'לא הוזנו'}</p>
                            <p><strong>נקודות זיכוי נוכחיות:</strong> ${credits} מתוך ${MINIMUM_RECIPIENTS} הנדרשים</p>
                            
                            <h4 style="color: #f59e0b; margin-top: 20px;">📍 איפה המשתמש עצר:</h4>
                            <p style="font-size: 16px; font-weight: bold; color: #f59e0b;">
                                השלים חלק מהנמענים (${credits}/${MINIMUM_RECIPIENTS}) - עצר באמצע שליחת הנמענים בשלב 2
                            </p>
                            
                            <p style="margin-top: 20px; color: #666;">המערכת שומרת את ההתקדמות, והמשתמש יכול להמשיך בכל עת.</p>
                        </div>
                    `,
                    from_name: 'מערכת פרסום המונים - התראה אוטומטית'
                }).catch(err => console.error('Failed to send partial progress notification:', err));
            }

            onSave(updatedBusiness);

        } catch (err) {
            setError('שגיאה בשמירת הנמענים. אנא נסה שוב.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleHelpRequestSubmit = async (e) => {
        e.preventDefault();
        
        if (!helpRequest.name || !helpRequest.email) {
            alert('נא למלא את כל השדות');
            return;
        }
        
        if (!helpRequest.phone) {
            alert('נא להזין מספר טלפון');
            return;
        }
        
        if (!helpRequest.timeSlot) {
            alert('נא לבחור זמן נוח לחזרה');
            return;
        }
        
        setIsSubmittingHelp(true);
        
        try {
            const timeSlotText = helpRequest.timeSlot === '10-12' ? '10:00-12:00 בבוקר' :
                                helpRequest.timeSlot === '12-14' ? '12:00-14:00 בצהריים' :
                                '14:00-16:00 אחר הצהריים';
            
            const emailBody = `
                <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2 style="color: #8b5cf6;">בקשה חדשה לעזרה במילוי טופס עסק</h2>
                    <p><strong>שם:</strong> ${helpRequest.name}</p>
                    <p><strong>מייל:</strong> ${helpRequest.email}</p>
                    <p><strong>טלפון:</strong> ${helpRequest.phone}</p>
                    <p><strong>זמן מועדף לחזרה:</strong> ${timeSlotText}</p>
                    <hr style="margin: 20px 0; border: 1px solid #e5e7eb;">
                    <p style="color: #6b7280; font-size: 14px;">בקשה זו נשלחה מטופס הרשמת העסקים באתר פרסום המונים</p>
                </div>
            `;
            
            await sendEmailViaResend({
                to: 'perli.ga@gmail.com',
                subject: `בקשה לעזרה טלפונית - ${helpRequest.name}`,
                html: emailBody,
                from_name: 'מערכת פרסום המונים'
            });
            
            await sendEmailViaResend({
                to: 'info@pirsum-hamonim.com',
                subject: `בקשה לעזרה טלפונית - ${helpRequest.name}`,
                html: emailBody,
                from_name: 'מערכת פרסום המונים'
            });
            
            setHelpSubmitSuccess(true);
            setShowHelpRequest(false);
            
        } catch (err) {
            console.error('Failed to send help request:', err);
            alert('אירעה שגיאה בשליחת הבקשה. אנא נסו שוב.');
        } finally {
            setIsSubmittingHelp(false);
        }
    };

    return (
        <>
            <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
                <DialogContent className="max-w-lg" dir="rtl">
                    <DialogHeader>
                        <div className="flex items-center justify-center mb-4">
                            <div className="bg-blue-100 rounded-full p-4">
                                <Clock className="w-12 h-12 text-blue-600" />
                            </div>
                        </div>
                        <DialogTitle className="text-2xl text-center font-bold">
                            העסק שלך ממתין לאישור מנהל
                        </DialogTitle>
                        <DialogDescription className="text-center text-base">
                            <div className="space-y-4 mt-4">
                                <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4">
                                    <p className="text-yellow-900 font-semibold text-lg">
                                        ⏳ העסק שלך יוצג באתר רק לאחר אישור המנהל
                                    </p>
                                </div>
                                
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-right">
                                    <h4 className="font-bold text-blue-900 mb-2">מה קורה עכשיו?</h4>
                                    <ul className="space-y-2 text-blue-800">
                                        <li className="flex items-start gap-2">
                                            <span>📧</span>
                                            <span>המיילים הפרסומיים <strong>לא נשלחו עדיין</strong></span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span>👨‍💼</span>
                                            <span>המנהל יבדוק ויאשר את העסק בהקדם</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span>✅</span>
                                            <span>לאחר האישור: העסק יוצג באתר והמיילים יישלחו אוטומטית</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span>📩</span>
                                            <span>תקבל מייל כשהעסק יאושר</span>
                                        </li>
                                    </ul>
                                </div>
                                
                                <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-right">
                                    <p className="text-green-800 text-sm">
                                        <CheckCircle className="w-4 h-4 inline ml-1" />
                                        <strong>הכל בסדר!</strong> הפרטים שלך נשמרו והמנהל יטפל בבקשה בהקדם.
                                    </p>
                                </div>
                            </div>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex justify-center mt-6">
                        <Button 
                            onClick={() => {
                                setShowSuccessDialog(false);
                                onSave(businessData);
                            }}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2 text-lg"
                        >
                            הבנתי, תודה!
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Card className="card-modern">
                {step === 2 && (
                    <div className="p-6 pb-0">
                        <Button 
                            variant="link" 
                            onClick={() => {
                                setStep(1);
                                window.scrollTo(0, 0);
                            }} 
                            className="text-purple-600 hover:text-purple-800 p-0"
                        >
                            <ArrowRight className="w-4 h-4 ml-2" />
                            חזור לעריכת פרטי העסק
                        </Button>
                    </div>
                )}
                <CardHeader>
                    <CardTitle className="text-3xl font-bold">
                        {existingDraft ? 'המשך הוספת העסק' : 'הוספת עסק חדש'} - שלב {step}/2
                    </CardTitle>
                <CardDescription className="text-lg text-gray-600 pt-2">
                    {step === 1 
                        ? existingDraft 
                            ? "עדכן את פרטי העסק שלך והמשך לשלב הפרסום."
                            : "מלא את פרטי העסק שלך. ההתקדמות תישמר אוטומטית."
                        : currentCredits >= MINIMUM_RECIPIENTS 
                            ? "מצוין! יש לך מספיק נקודות זיכוי. העסק יישלח לאישור והמיילים יישלחו לאחר האישור."
                            : `הזן ${MINIMUM_RECIPIENTS} כתובות מייל להגשת העסק לאישור. נקודות זיכוי נוכחיות: ${currentCredits}`
                    }
                </CardDescription>
            </CardHeader>
            <CardContent>
                {/* Help Request Section - appears in both steps */}
                {helpSubmitSuccess && (
                            <div className="mb-6 bg-green-50 border-2 border-green-400 rounded-xl p-5 shadow-lg">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <CheckCircle className="w-7 h-7 text-green-600" />
                                        <div>
                                            <p className="font-bold text-green-900 text-lg">הבקשה נשלחה בהצלחה!</p>
                                            <p className="text-green-800">נחזור אליך בזמן המבוקש</p>
                                        </div>
                                    </div>
                                    <Button
                                        variant="outline"
                                        onClick={async () => {
                                            try {
                                                const cancelEmailBody = `
                                                    <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
                                                        <h2 style="color: #dc2626;">ביטול בקשה לעזרה טלפונית</h2>
                                                        <p><strong>שם:</strong> ${helpRequest.name}</p>
                                                        <p><strong>מייל:</strong> ${helpRequest.email}</p>
                                                        <p><strong>טלפון:</strong> ${helpRequest.phone}</p>
                                                        <hr style="margin: 20px 0; border: 1px solid #e5e7eb;">
                                                        <p style="color: #dc2626; font-size: 16px; font-weight: bold;">המשתמש ביטל את הבקשה לעזרה טלפונית</p>
                                                        <p style="color: #6b7280; font-size: 14px;">לא צריך לחזור אליו</p>
                                                    </div>
                                                `;
                                                
                                                await sendEmailViaResend({
                                                    to: 'perli.ga@gmail.com',
                                                    subject: `ביטול בקשה לעזרה טלפונית - ${helpRequest.name}`,
                                                    html: cancelEmailBody,
                                                    from_name: 'מערכת פרסום המונים'
                                                });
                                                
                                                await sendEmailViaResend({
                                                    to: 'info@pirsum-hamonim.com',
                                                    subject: `ביטול בקשה לעזרה טלפונית - ${helpRequest.name}`,
                                                    html: cancelEmailBody,
                                                    from_name: 'מערכת פרסום המונים'
                                                });
                                            } catch (err) {
                                                console.error('Failed to send cancellation emails:', err);
                                            }
                                            
                                            setHelpSubmitSuccess(false);
                                            setHelpRequest(prev => ({
                                                ...prev,
                                                phone: '',
                                                timeSlot: ''
                                            }));
                                        }}
                                        className="border-green-400 text-green-800 hover:bg-green-100 whitespace-nowrap"
                                    >
                                        תודה הסדרתי, אני מבטל את העזרה הטלפונית
                                    </Button>
                                </div>
                            </div>
                        )}
                        
                        {!showHelpRequest && !helpSubmitSuccess && (
                            <Card className="mb-6 border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                                <CardContent className="pt-6">
                                    <div className="flex items-start gap-4">
                                        <div className="bg-blue-500 p-3 rounded-full flex-shrink-0">
                                            <PhoneCall className="w-6 h-6 text-white" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-xl font-bold text-blue-900 mb-2">צריכים עזרה במילוי הטופס?</h3>
                                            <p className="text-blue-800 mb-4">הצוות שלנו ישמח לעזור לכם באופן אישי! השאירו פרטים ונחזור אליכם בטלפון בזמן שנוח לכם.</p>
                                            <Button
                                                type="button"
                                                onClick={() => setShowHelpRequest(true)}
                                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold"
                                            >
                                                <PhoneCall className="w-5 h-5 ml-2" />
                                                כן, אשמח לעזרה טלפונית
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                        
                        {showHelpRequest && (
                            <Card className="mb-6 border-2 border-purple-300">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <PhoneCall className="w-6 h-6 text-purple-600" />
                                        בקשה לעזרה טלפונית
                                    </CardTitle>
                                    <CardDescription>מלאו את הפרטים ונחזור אליכם בזמן המבוקש</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleHelpRequestSubmit} className="space-y-4">
                                        <div>
                                            <Label htmlFor="help-name">שם מלא</Label>
                                            <Input
                                                id="help-name"
                                                value={helpRequest.name}
                                                onChange={(e) => setHelpRequest({...helpRequest, name: e.target.value})}
                                                required
                                            />
                                        </div>
                                        
                                        <div>
                                            <Label htmlFor="help-email">כתובת מייל</Label>
                                            <Input
                                                id="help-email"
                                                type="email"
                                                value={helpRequest.email}
                                                onChange={(e) => setHelpRequest({...helpRequest, email: e.target.value})}
                                                required
                                                disabled
                                                style={{ direction: 'ltr', textAlign: 'left' }}
                                                className="bg-gray-100 cursor-not-allowed"
                                            />
                                        </div>
                                        
                                        <div>
                                            <Label htmlFor="help-phone">מספר טלפון</Label>
                                            <Input
                                                id="help-phone"
                                                type="tel"
                                                value={helpRequest.phone}
                                                onChange={(e) => setHelpRequest({...helpRequest, phone: e.target.value})}
                                                placeholder="050-1234567"
                                                required
                                                style={{ direction: 'ltr', textAlign: 'left' }}
                                            />
                                        </div>
                                        
                                        <div>
                                            <Label htmlFor="help-time">זמן נוח לחזרה</Label>
                                            <Select
                                                value={helpRequest.timeSlot}
                                                onValueChange={(value) => setHelpRequest({...helpRequest, timeSlot: value})}
                                                required
                                            >
                                                <SelectTrigger id="help-time">
                                                    <SelectValue placeholder="בחר זמן נוח" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="10-12">10:00-12:00 בבוקר</SelectItem>
                                                    <SelectItem value="12-14">12:00-14:00 בצהריים</SelectItem>
                                                    <SelectItem value="14-16">14:00-16:00 אחר הצהריים</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        
                                        <div className="flex gap-3">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setShowHelpRequest(false)}
                                                className="flex-1"
                                            >
                                                ביטול
                                            </Button>
                                            <Button
                                                type="submit"
                                                disabled={isSubmittingHelp}
                                                className="flex-1 bg-purple-600 hover:bg-purple-700"
                                            >
                                                {isSubmittingHelp ? (
                                                    <>
                                                        <Loader2 className="animate-spin ml-2" />
                                                        שולח...
                                                    </>
                                                ) : (
                                                    <>
                                                        <PhoneCall className="w-4 h-4 ml-2" />
                                                        שלח בקשה
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        )}
                
                {isLoading ? (
                    <div className="flex flex-col justify-center items-center h-60">
                        <Loader2 className="h-16 w-16 animate-spin text-purple-500" />
                        <p className="mt-4 text-xl font-semibold text-gray-600">
                            {step === 1 ? 'שומר את פרטי העסק...' : 'שומר...'}
                        </p>
                    </div>
                ) : (
                    <>
                        {step === 1 && (
                            <BusinessForm 
                                business={existingDraft}
                                onSave={handleDetailsSubmit} 
                                onCancel={(existingDraft && (businesses.length > 0 || existingDraft.current_month_recipients_count >= 7)) || (!existingDraft && businesses.length > 0) ? onCancel : undefined}
                                submitButtonText="שמור והמשך לשלב הפרסום"
                            />
                        )}
                        {step === 2 && (
                            <div>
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
                                <PromotionSender 
                                    user={user}
                                    business={businessData}
                                    onPromotionSuccess={handlePromotionSuccess}
                                    isNewBusiness={true}
                                />
                                <Button 
                                    variant="link" 
                                    onClick={() => {
                                        setStep(1);
                                        window.scrollTo(0, 0);
                                    }} 
                                    className="mt-4 text-purple-600 hover:text-purple-800"
                                >
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                    חזור לעריכת פרטי העסק
                                </Button>
                            </div>
                        )}
                        {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
                    </>
                )}
            </CardContent>
            </Card>
        </>
    );
}