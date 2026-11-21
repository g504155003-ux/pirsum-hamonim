import React, { useState, useEffect, useRef } from 'react';
import BusinessSetup, { SetupStepper } from './business-setup/BusinessSetup';
import PromotionSender from './PromotionSender';
import { base44 } from '@/api/base44Client';
import { updateBusinessRecipients } from '@/functions/updateBusinessRecipients';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ArrowRight, CheckCircle, Clock, PhoneCall, Mail, ShieldCheck, RefreshCw, HelpCircle, MessageCircle } from 'lucide-react';
import PlanSelectionStep from './PlanSelectionStep';
import TranzilaPayment from './TranzilaPayment';
import { Textarea } from '@/components/ui/textarea';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { sendVerificationEmail } from '@/functions/sendVerificationEmail';
import { submitFreePlanBusiness } from '@/functions/submitFreePlanBusiness';
import { getAdminNotificationEmails } from '@/lib/adminRecipients';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import HelpRequestDialog from './HelpRequestDialog';
import { recordOwnerIdentity } from '@/functions/recordOwnerIdentity';

// שמירת מזהה עסק ב-localStorage לזיהוי בעל עסק בצפיות
const saveOwnerBusinessToStorage = (businessId) => {
    try {
        const stored = JSON.parse(localStorage.getItem('owned_business_ids') || '[]');
        if (!stored.includes(businessId)) {
            stored.push(businessId);
            localStorage.setItem('owned_business_ids', JSON.stringify(stored));
        }
    } catch (_) {}
};

// שליחת fingerprint + IP לשרת לזיהוי בעתיד
const registerOwnerIdentity = async (businessId) => {
    try {
        const FingerprintJS = await import('@fingerprintjs/fingerprintjs');
        const fp = await FingerprintJS.load();
        const result = await fp.get();
        await recordOwnerIdentity({ businessId, fingerprint: result.visitorId });
    } catch (_) {
        // אם נכשל — לא קריטי
        try { await recordOwnerIdentity({ businessId, fingerprint: null }); } catch (_) {}
    }
};

const MINIMUM_RECIPIENTS = 7;

const setupKey = (id) => `businessSetupStep:${id}`;
const readSetup = (id) => { try { return JSON.parse(localStorage.getItem(setupKey(id)) || 'null'); } catch { return null; } };
const writeSetup = (id, v) => { try { localStorage.setItem(setupKey(id), JSON.stringify(v)); } catch (_) {} };

export default function NewBusinessWizard({ user, onSave, onCancel, existingDraft = null, businesses = [], paymentEnabled = false, freeWithoutEmailsEnabled = false, initialStep = null }) {
    // קביעת השלב לפי מצב הטיוטה — ממשיכים מאיפה שהמשתמש עצר
    const getResumeStep = (draft, freeEnabled) => {
        if (!draft) return 1;
        // אם הטופס לא מולא בכלל (אין שם) → שלב 1
        if (!draft.name) return 1;
        // פרמיום נבחר אך טרם שולם → שלב תשלום
        if (draft.payment_plan === 'premium' && draft.payment_status !== 'paid') return 4;
        // קהילתי — יש נמענים חלקיים → המשך שליחת נמענים
        if (!freeEnabled && (draft.current_month_recipients_count || 0) > 0 && (draft.current_month_recipients_count || 0) < 7) return 3;
        // מייל לא אומת → חזור לטופס (המשתמש עוד לא לחץ שמור והמשך)
        if (!draft.email_verified) return 1;
        // מייל אומת — ממשיכים בשלבי הדף (4–7), ואחרי שהושלמו לבחירת מסלול
        if (draft.email_verified) return readSetup(draft.id)?.done ? 2 : 1;
        // ברירת מחדל
        return 1;
    };
    const [step, setStep] = useState(initialStep || getResumeStep(existingDraft, freeWithoutEmailsEnabled));
    const [businessData, setBusinessData] = useState(existingDraft || null);
    // step inside the 8-step setup (1–7); 8 = the plan/payment steps below
    const [setupStep, setSetupStepRaw] = useState(() => (existingDraft?.id && readSetup(existingDraft.id)?.step) || (existingDraft?.email_verified ? 4 : 1));
    const setSetupStep = (n) => { setSetupStepRaw(n); if (businessData?.id || existingDraft?.id) writeSetup(businessData?.id || existingDraft.id, { step: n }); };
    const toSetup = (n) => { setSetupStep(n); setStep(1); window.scrollTo(0, 0); };
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [currentCredits, setCurrentCredits] = useState(existingDraft?.current_month_recipients_count || 0);
    const [showSuccessDialog, setShowSuccessDialog] = useState(false);
    
    const [couponApplied, setCouponApplied] = useState(false);
    const [isSendingVerification, setIsSendingVerification] = useState(false);
    // אם חוזרים לשלב 1.5 מ-resume, נציג את המייל של המשתמש
    const [verificationSentTo, setVerificationSentTo] = useState(
        (initialStep === 1.5 || getResumeStep(existingDraft, freeWithoutEmailsEnabled) === 1.5) ? (user?.email || '') : ''
    );
    const [isSubmittingFreePlan, setIsSubmittingFreePlan] = useState(false);
    const pollingIntervalRef = useRef(null);

    // הגשת מסלול חינמי ללא שליחת מיילים - מסמן את העסק כאילו נשלחו 7 מיילים וירטואליים
    const handleFreeNoEmailsSubmit = async () => {
        if (!businessData?.id) return;
        setIsSubmittingFreePlan(true);
        try {
            // עדכון השדות הרגישים חייב לעבור דרך פונקציית backend
            // כי ה-RLS חוסם עדכון Business על ידי בעל העסק
            const response = await submitFreePlanBusiness({ businessId: businessData.id });
            const updated = response?.data || response;

            if (!updated || updated.error) {
                throw new Error(updated?.error || 'Failed to submit free plan');
            }

            setBusinessData(updated);
            setCurrentCredits(21);
            setShowSuccessDialog(true);

            const freeBody = `<div dir="rtl">
                <h3>עסק חדש במסלול פרסום חינמי ל-3 חודשים</h3>
                <p><strong>שם העסק:</strong> ${updated.name}</p>
                <p><strong>בעל העסק:</strong> ${updated.created_by}</p>
                <p style="color: #059669; font-weight: bold;">✅ העסק סומן עם 21 נמענים וירטואליים (3 חודשי פרסום) ומוכן לאישור.</p>
            </div>`;
            const adminEmailsList = await getAdminNotificationEmails();
            for (const adminEmail of adminEmailsList) {
                await sendEmailViaResend({
                    to: adminEmail,
                    subject: `🎁 עסק חדש (פרסום חינמי 3 חודשים) ממתין לאישור: ${updated.name}`,
                    html: freeBody,
                    raw_html: true,
                    from_name: 'מערכת פרסום המונים'
                }).catch(err => console.error(`Failed to notify ${adminEmail}:`, err));
            }
        } catch (err) {
            console.error('Failed to submit free plan:', err);
            // הצגת הודעת שגיאה מפורטת לצורך דיבוג
            const detailedMessage = err?.response?.data?.error || err?.message || 'לא ידוע';
            setError(`שגיאה בהגשת העסק לאישור: ${detailedMessage}. אנא נסה שוב.`);
        } finally {
            setIsSubmittingFreePlan(false);
        }
    };

    // Polling אוטומטי — בודק כל 3 שניות אם המייל אומת
    useEffect(() => {
        if (step === 1.5 && businessData?.id) {
            pollingIntervalRef.current = setInterval(async () => {
                const results = await base44.entities.Business.filter({ id: businessData.id });
                if (results?.[0]?.email_verified) {
                    clearInterval(pollingIntervalRef.current);
                    setBusinessData(results[0]);
                    toSetup(4);
                    window.scrollTo(0, 0);
                }
            }, 3000);
        } else {
            clearInterval(pollingIntervalRef.current);
        }
        return () => clearInterval(pollingIntervalRef.current);
    }, [step, businessData?.id]);

    // Phone help request state
    const [showHelpRequest, setShowHelpRequest] = useState(false);
    const [helpRequest, setHelpRequest] = useState({
        name: '',
        email: '',
        phone: '',
        timeSlot: '',
        reason: ''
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

    const handleDetailsSubmit = async (data, formDraftBusinessId) => {
        setIsLoading(true);
        setError('');

        try {
            // שמירת העסק כטיוטה מיד לאחר שלב 1
            let savedBusiness;
            
            // businessData מוגדר אם כבר שמרנו קודם (גם בחזרה מבחירת מסלול)
            const existingBusinessId = businessData?.id || existingDraft?.id;
            if (existingBusinessId) {
                // עדכון עסק קיים — ישיר ב-DB (לא דרך updateOwnBusiness שמגביל שדות)
                savedBusiness = await base44.entities.Business.update(existingBusinessId, { ...data, is_draft: true });
                
                // שליחת התראה למנהל על עדכון טיוטה (רק אם עדיין אין נמענים)
                if (!savedBusiness.current_month_recipients_count || savedBusiness.current_month_recipients_count === 0) {
                    const draftBody = `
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
                    `;
                    const draftAdmins = await getAdminNotificationEmails();
                    for (const adminEmail of draftAdmins) {
                        await sendEmailViaResend({
                            to: adminEmail,
                            subject: `✏️ משתמש עדכן עסק בטיוטה: ${savedBusiness.name}`,
                            html: draftBody,
                            raw_html: true,
                            from_name: 'מערכת פרסום המונים - התראה אוטומטית'
                        }).catch(err => console.error(`Failed to notify ${adminEmail}:`, err));
                    }
                }
            } else if (!existingBusinessId) {
                // יצירת טיוטה חדשה
                const draftData = {
                    ...data,
                    owner_email: user.email,
                    is_active: false,
                    is_draft: true,
                    current_month_recipients_count: 0,
                    total_recipients_sent: 0,
                    recipients_history: [],
                    pending_recipients_to_send: []
                };
                savedBusiness = await base44.entities.Business.create(draftData);
                
                // שליחת התראה למנהל על עסק חדש שנוצר (לשתי כתובות)
                const newBizBody = `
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
                `;
                const newBizAdmins = await getAdminNotificationEmails();
                for (const adminEmail of newBizAdmins) {
                    await sendEmailViaResend({
                        to: adminEmail,
                        subject: `🆕 משתמש חדש התחיל רישום עסק: ${savedBusiness.name}`,
                        html: newBizBody,
                        raw_html: true,
                        from_name: 'מערכת פרסום המונים - התראה אוטומטית'
                    }).catch(err => console.error(`Failed to notify ${adminEmail}:`, err));
                }
            }
            
            // the setup's page fields (type, template, communities…) don't survive Business.create here — save them with an update
            const pagePart = Object.fromEntries(['page_template', 'business_type', 'communities', 'logo_url', 'founded_year', 'public_email', 'audience_points', 'advantages', 'process_steps', 'pdf_details'].filter((k) => k in data).map((k) => [k, data[k]]));
            if (Object.keys(pagePart).length) {
                const withPage = await base44.entities.Business.update(savedBusiness.id, pagePart).catch(() => null);
                if (withPage) savedBusiness = withPage;
                // a background job right after creation may rewrite the record without these fields —
                // the setup keeps them per draft and saves them again on steps 4–7
                try { localStorage.setItem(`businessSetupPage:${savedBusiness.id}`, JSON.stringify(pagePart)); } catch (_) {}
            }

            setBusinessData(savedBusiness);
            setCurrentCredits(savedBusiness.current_month_recipients_count || 0);

            // מחיקת הטיוטה האוטומטית שנוצרה בשדה השם (אם קיימת ושונה מהעסק שנשמר)
            try {
                // מחיקה לפי draftBusinessId שהגיע מ-BusinessForm (מדויק)
                if (formDraftBusinessId && formDraftBusinessId !== savedBusiness.id) {
                    await base44.entities.Business.delete(formDraftBusinessId).catch(() => {});
                }
                // מחיקה של כל שאר הטיוטות האוטומטיות של המשתמש (גיבוי)
                const allDrafts = await base44.entities.Business.filter({ is_draft: true, owner_email: user.email });
                for (const draft of allDrafts) {
                    if (draft.id !== savedBusiness.id) {
                        await base44.entities.Business.delete(draft.id).catch(() => {});
                    }
                }
            } catch (_) {}

            // שמירת זהות הבעל (localStorage + IP + fingerprint)
            saveOwnerBusinessToStorage(savedBusiness.id);
            registerOwnerIdentity(savedBusiness.id);

            // אם המייל כבר אומת בעבר - דלג ישירות לשלב 2
            if (savedBusiness.email_verified) {
                writeSetup(savedBusiness.id, { step: 4 });
                setSetupStepRaw(4);
                setStep(1);
            } else {
                // שלח מייל אימות והצג מסך המתנה
                setIsSendingVerification(true);
                try {
                    await sendVerificationEmail({
                        businessId: savedBusiness.id,
                        businessName: savedBusiness.name,
                        email: user.email
                    });
                    setVerificationSentTo(user.email);
                    setStep(1.5); // מסך המתנה לאימות
                } catch (verErr) {
                    console.error('Failed to send verification email:', verErr);
                    // אם שליחה נכשלה - ממשיכים בכל זאת לשלבי הדף
                    writeSetup(savedBusiness.id, { step: 4 });
                    setSetupStepRaw(4);
                    setStep(1);
                } finally {
                    setIsSendingVerification(false);
                }
            }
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

        setError('');

        try {
            // עדכון ה-state המקומי מיד עם הנתונים החדשים (PromotionSender כבר שמר ב-DB)
            const updatedBusiness = {
                ...businessData,
                current_month_recipients_count: credits,
                pending_recipients_to_send: recipients,
                invalid_emails_history: invalidEmails,
                recipients_history: history,
            };

            // אם הוזן קופון - שמור ימי בונוס ב-DB
            if (couponApplied) {
                await updateBusinessRecipients({
                    businessId: businessData.id,
                    updateData: {
                        saved_recipients_for_next_month: (businessData.saved_recipients_for_next_month || 0) + 14,
                        coupon_code_used: 'WELCOME2'
                    }
                });
                updatedBusiness.saved_recipients_for_next_month = (businessData.saved_recipients_for_next_month || 0) + 14;
            }

            setBusinessData(updatedBusiness);
            setCurrentCredits(credits);

            // אם יש מספיק זיכויים - הסר is_draft, הצג דיאלוג הצלחה ושלח למנהל להודעה
            if (credits >= MINIMUM_RECIPIENTS) {
                await base44.entities.Business.update(businessData.id, { is_draft: false }).catch(() => {});
                setShowSuccessDialog(true);
                
                const approvalBody = `
                    <div dir="rtl">
                        <h3>עסק חדש נרשם וממתין לאישורך</h3>
                        <p><strong>שם העסק:</strong> ${updatedBusiness.name}</p>
                        <p><strong>בעל העסק:</strong> ${updatedBusiness.created_by}</p>
                        <p><strong>נקודות זיכוי:</strong> ${credits}</p>
                        <p><strong>מספר מיילים ממתינים לשליחה:</strong> ${recipients.length}</p>
                        <p style="color: #f59e0b; font-weight: bold;">⚠️ המיילים הפרסומיים יישלחו אוטומטית רק לאחר שתאשר את העסק!</p>
                        <p>אנא היכנס לעמוד הניהול כדי לאשר אותו.</p>
                    </div>
                `;
                const approvalAdmins = await getAdminNotificationEmails();
                for (const adminEmail of approvalAdmins) {
                    await sendEmailViaResend({
                        to: adminEmail,
                        subject: 'עסק חדש מחכה לאישור: פרסום המונים',
                        html: approvalBody,
                        raw_html: true
                    }).catch(err => console.error(`Failed to notify ${adminEmail}:`, err));
                }
            } else {
                // המשתמש שמר נמענים אבל עדיין אין מספיק - שלח הודעה על התקדמות חלקית (לשתי כתובות)
                const partialBody = `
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
                `;
                const partialAdmins = await getAdminNotificationEmails();
                for (const adminEmail of partialAdmins) {
                    await sendEmailViaResend({
                        to: adminEmail,
                        subject: `⏸️ משתמש התקדם ברישום עסק: ${updatedBusiness.name}`,
                        html: partialBody,
                        raw_html: true,
                        from_name: 'מערכת פרסום המונים - התראה אוטומטית'
                    }).catch(err => console.error(`Failed to notify ${adminEmail}:`, err));
                }
            }

            // רק אם הושלמו מספיק זיכויים - עבור ללוח הבקרה
            if (credits >= MINIMUM_RECIPIENTS) {
                onSave(updatedBusiness);
            }
            // אחרת - נשאר בדף, המשתמש רואה את המיילים השמורים ויכול להמשיך

        } catch (err) {
            setError('שגיאה בשמירת הנמענים. אנא נסה שוב.');
            console.error(err);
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
                    ${helpRequest.reason ? `
                        <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 15px 0;">
                            <p style="margin: 0; font-weight: bold; color: #374151;">סיבת הבקשה:</p>
                            <p style="margin: 5px 0 0 0; color: #4b5563;">${helpRequest.reason}</p>
                        </div>
                    ` : ''}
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
            <HelpRequestDialog 
                open={showHelpRequest} 
                onOpenChange={setShowHelpRequest} 
                user={user} 
            />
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
                                            <span>👨‍💼</span>
                                            <span>המנהל יבדוק ויאשר את העסק בהקדם</span>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <span>✅</span>
                                            <span>לאחר האישור: העסק יוצג באתר</span>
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

            <Card className="rounded-3xl shadow-sm border-slate-100 bg-white overflow-hidden mb-12">
                {step === 3 && (
                    <div className="p-6 pb-0">
                        <Button 
                            variant="link" 
                            onClick={() => {
                                setStep(2);
                                window.scrollTo(0, 0);
                            }} 
                            className="text-teal-600 hover:text-teal-700 p-0 font-medium"
                        >
                            <ArrowRight className="w-4 h-4 ml-2" />
                            חזור לבחירת מסלול
                        </Button>
                    </div>
                )}
                <CardHeader className="pb-6 border-b border-slate-100 bg-slate-50/30">
                    <div className="flex justify-between items-start gap-4 flex-wrap">
                        <div className="flex-1 min-w-[200px]">
                            <CardTitle className="text-2xl md:text-3xl font-black text-slate-900 flex items-center gap-3">
                                <div className="bg-slate-900 text-white w-10 h-10 rounded-xl flex items-center justify-center text-lg">
                                    {step === 1.5 ? 1 : step === 3 ? 3 : Math.floor(step)}
                                </div>
                                {existingDraft ? 'המשך הוספת העסק' : 'הוספת עסק חדש'}
                            </CardTitle>
                        </div>
                        
                        {step === 1 && (
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300 rounded-2xl p-4 shadow-lg w-full md:w-72 md:flex-shrink-0">
                                <h4 className="text-base font-bold text-blue-900 mb-2 flex items-center gap-2">
                                    <HelpCircle className="w-5 h-5" />
                                    צריך עזרה?
                                </h4>
                                <p className="text-sm text-blue-800 mb-3 leading-relaxed">
                                    אנחנו כאן בשבילך! בחר את הדרך הנוחה לך - מענה מיידי בוואטסאפ או חזרה טלפונית בזמן שמתאים לך.
                                </p>
                                <div className="space-y-2">
                                    <a
                                        href={`https://wa.me/972535220700?text=${encodeURIComponent('אני מנסה להירשם אני צריך עזרה')}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center gap-2 w-full bg-[#25D366] hover:bg-[#1ebe5b] text-white font-semibold text-base py-2 px-3 rounded-md shadow-sm transition-colors"
                                    >
                                        <MessageCircle className="w-4 h-4" fill="white" />
                                        עזרה מיידית בוואטסאפ
                                    </a>
                                    <Button 
                                        type="button" 
                                        variant="outline" 
                                        size="sm" 
                                        className="w-full bg-white text-blue-700 hover:bg-blue-100 border-blue-300 font-semibold text-base h-auto py-2"
                                        onClick={() => setShowHelpRequest(true)}
                                    >
                                        בקש עזרה טלפונית
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                <CardDescription className="text-sm text-slate-500 -mt-2 font-normal max-w-md">
                    {step === 1.5
                        ? 'לחץ על הקישור בדוא"ל לאימות'
                        : step === 1 
                        ? existingDraft 
                            ? "עדכן את פרטי העסק"
                            : "מלא את פרטי העסק. ההתקדמות תישמר אוטומטית"
                        : step === 2
                            ? "בחר את מסלול הפרסום"
                            : step === 4
                                ? "השלם את התשלום"
                                : currentCredits >= MINIMUM_RECIPIENTS 
                                    ? "יש לך מספיק נקודות זיכוי להגשה"
                                    : `הזן ${MINIMUM_RECIPIENTS} כתובות מייל`
                    }
                </CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex flex-col justify-center items-center h-60">
                        <Loader2 className="h-16 w-16 animate-spin text-purple-500" />
                        <p className="mt-4 text-xl font-semibold text-gray-600">
                            {step === 1 ? 'שומר את פרטי העסק...' : 'שומר...'}
                        </p>
                    </div>
                ) : (
                    <>
                        {step !== 1 && (
                            <div className="mb-6"><SetupStepper current={step === 1.5 ? 3 : 8} reached={0} /></div>
                        )}
                        {step === 1.5 && (
                            <div className="py-8 px-4 text-center space-y-6" dir="rtl">
                                <div className="bg-teal-50 border-2 border-teal-200 rounded-2xl p-8 max-w-lg mx-auto">
                                    <div className="bg-teal-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-5">
                                        <ShieldCheck className="w-10 h-10 text-teal-600" />
                                    </div>
                                    <h3 className="text-2xl font-black text-slate-900 mb-3">
                                        רגע אחד — נאמת את המייל שלך 🔐
                                    </h3>
                                    <p className="text-slate-600 text-base leading-relaxed mb-6">
                                        שלחנו לך מייל לכתובת <strong className="text-teal-700">{verificationSentTo}</strong>.
                                        <br /><br />
                                        <span className="block text-center text-xl font-black text-teal-800 bg-teal-100 border-2 border-teal-400 rounded-xl py-3 px-4 my-2">
                                            👆 לחץ על הכפתור שבמייל לאימות
                                        </span>
                                        <br />
                                        זה בטיחותי לחלוטין ומבטיח שהמיילים שישלחו בשמך אכן מגיעים אליך.
                                    </p>
                                    
                                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-right mb-6">
                                        <p className="text-amber-800 text-sm font-semibold mb-1">📬 לא רואה את המייל בדואר נכנס?</p>
                                        <p className="text-amber-700 text-sm leading-relaxed">
                                            לפעמים דברים חשובים מגיעים בטעות לתיקיית הספאם. 
                                            כדאי לבדוק שם — ולסמן אותנו כ"לא ספאם" כדי שנמשיך להגיע אליך ישירות.
                                        </p>
                                    </div>

                                    {/* אינדיקטור המתנה אוטומטי */}
                                    <div className="flex items-center justify-center gap-3 bg-slate-50 border border-slate-200 rounded-xl py-4 px-5 mb-2">
                                        <Loader2 className="w-5 h-5 animate-spin text-teal-500 flex-shrink-0" />
                                        <span className="text-slate-600 text-sm font-medium">ממתין לאימות... הדף יתקדם אוטומטית לאחר שתלחץ על הקישור במייל</span>
                                    </div>

                                    <div className="space-y-3">
                                        <Button
                                            variant="outline"
                                            onClick={async () => {
                                                setIsSendingVerification(true);
                                                try {
                                                    await sendVerificationEmail({
                                                        businessId: businessData.id,
                                                        businessName: businessData.name,
                                                        email: user.email
                                                    });
                                                    alert('מייל אימות חדש נשלח!');
                                                } catch (e) {
                                                    alert('שגיאה בשליחה, נסה שוב.');
                                                } finally {
                                                    setIsSendingVerification(false);
                                                }
                                            }}
                                            disabled={isSendingVerification}
                                            className="w-full border-slate-300 text-slate-600"
                                        >
                                            {isSendingVerification ? (
                                                <Loader2 className="w-4 h-4 animate-spin ml-2" />
                                            ) : (
                                                <RefreshCw className="w-4 h-4 ml-2" />
                                            )}
                                            שלח לי מייל אימות מחדש
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}
                        {step === 1 && (
                            <BusinessSetup
                                mode="new"
                                user={user}
                                business={businessData || existingDraft}
                                step={setupStep}
                                setStep={setSetupStep}
                                onSubmitDetails={handleDetailsSubmit}
                                persist={async (data) => {
                                    const saved = await base44.entities.Business.update((businessData || existingDraft).id, { ...data, is_draft: true });
                                    setBusinessData(saved);
                                }}
                                onSetupDone={() => {
                                    writeSetup((businessData || existingDraft).id, { step: 7, done: true });
                                    setStep(2);
                                    window.scrollTo(0, 0);
                                }}
                                onCancel={(existingDraft && (businesses.length > 0 || existingDraft.current_month_recipients_count >= 7)) || (!existingDraft && businesses.length > 0) ? onCancel : undefined}
                            />
                        )}
                        {step === 2 && (
                            <PlanSelectionStep
                                paymentEnabled={paymentEnabled}
                                freeWithoutEmails={freeWithoutEmailsEnabled}
                                onSelectPlan={(plan) => {
                                    if (plan === 'community') {
                                        if (freeWithoutEmailsEnabled) {
                                            handleFreeNoEmailsSubmit();
                                        } else {
                                            setStep(3);
                                            window.scrollTo(0, 0);
                                        }
                                    } else if (plan === 'premium') {
                                        setStep(4);
                                        window.scrollTo(0, 0);
                                    }
                                }}
                                onBack={() => toSetup(7)}
                            />
                        )}
                        {isSubmittingFreePlan && (
                            <div className="flex flex-col justify-center items-center h-60">
                                <Loader2 className="h-12 w-12 animate-spin text-teal-600" />
                                <p className="mt-4 text-lg font-semibold text-slate-700">שולח את העסק לאישור...</p>
                            </div>
                        )}
                        {step === 4 && businessData && (
                            <div>
                                <div className="pb-2 pt-4 px-2">
                                    <Button
                                        variant="link"
                                        onClick={() => { setStep(2); window.scrollTo(0, 0); }}
                                        className="text-teal-600 hover:text-teal-700 p-0 font-medium"
                                    >
                                        <ArrowRight className="w-4 h-4 ml-2" />
                                        חזור לבחירת מסלול
                                    </Button>
                                </div>
                                <div className="bg-gradient-to-br from-purple-50 to-white border border-purple-100 rounded-2xl p-6 mb-6">
                                    <h3 className="text-xl font-bold text-purple-900 mb-2 flex items-center gap-2">
                                        <div className="bg-purple-100 p-2 rounded-lg">
                                            💳
                                        </div>
                                        תשלום — מסלול פרמיום
                                    </h3>
                                    <p className="text-slate-600 text-sm">
                                        לאחר השלמת התשלום, העסק שלך יישלח לאישור המנהל. לאחר האישור יוצג לתקופה ששולמה.
                                    </p>
                                </div>
                                <TranzilaPayment
                                    business={businessData}
                                    user={user}
                                    onPaymentComplete={async ({ months, price, bannerType, bannerPrice }) => {
                                        // עדכון DB בלבד — מסך ההצלחה מוצג ע"י TranzilaPayment
                                        const today = new Date().toISOString().split('T')[0];
                                        const currentMonth = today.substring(0, 7);
                                        const virtualRecipients = Array.from({ length: 14 }, (_, i) => ({
                                            email: `premium-virtual-${Date.now()}-${i}@system`,
                                            sent_date: today,
                                            month: currentMonth,
                                            type: 'promotion'
                                        }));
                                        const updatedB = await base44.entities.Business.update(businessData.id, {
                                            payment_plan: 'premium',
                                            payment_months: months,
                                            payment_amount: price,
                                            payment_date: new Date().toISOString(),
                                            payment_status: 'paid',
                                            is_active: false,
                                            is_draft: false,
                                            current_month_recipients_count: 14,
                                            current_month_start_date: today,
                                            recipients_history: [...(businessData.recipients_history || []), ...virtualRecipients],
                                            total_recipients_sent: 14,
                                            banner_type: bannerType || 'none',
                                            banner_price_paid: bannerPrice || 0,
                                        });
                                        setBusinessData(updatedB);
                                        // TranzilaPayment יזהה את השינוי ב-DB דרך polling ויציג מסך הצלחה
                                    }}
                                    onCancel={() => { setStep(2); window.scrollTo(0, 0); }}
                                />
                            </div>
                        )}
                        {step === 3 && (
                            <div>
                                <div className="bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 rounded-2xl p-6 md:p-8 mb-8 shadow-sm">
                                    <h3 className="text-xl font-bold text-indigo-900 mb-4 flex items-center gap-3">
                                        <div className="bg-indigo-100 p-2 rounded-lg">
                                            <Mail className="w-6 h-6 text-indigo-600" />
                                        </div>
                                        שלב הפרסום - המפתח להצלחה
                                    </h3>
                                    <div className="space-y-4 text-slate-700">
                                        <p className="text-lg leading-relaxed font-bold text-indigo-900 bg-indigo-50 p-4 rounded-xl border-2 border-indigo-300">
                                            🚀 בשלב זה תפרסם את העסק שלך באמצעות שליחת מיילים לאנשים מהסביבה שלך - וזה המפתח לצמיחה!
                                        </p>
                                        <div className="grid md:grid-cols-2 gap-4">
                                            <div className="bg-gradient-to-br from-green-50 to-white rounded-xl p-5 border-2 border-green-300 shadow-sm">
                                                <h4 className="font-bold text-green-900 mb-3 text-sm">✨ התועלת של השליחות</h4>
                                                <ul className="space-y-3 text-sm text-green-900">
                                                    <li className="flex items-start gap-2">
                                                        <div className="w-1.5 h-1.5 bg-green-600 rounded-full mt-1.5"></div>
                                                        <span><strong>הגעה ישירה:</strong> כל אחד מהנמענים פוגש את העסק שלך ישירות בתיבת הדוא"ל שלהם</span>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <div className="w-1.5 h-1.5 bg-green-600 rounded-full mt-1.5"></div>
                                                        <span><strong>העברת מלל:</strong> כל מישהו שמוכן לשלוח את המייל שלך הופך לשליח שלך - גל פרסום עצמי גדל</span>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <div className="w-1.5 h-1.5 bg-green-600 rounded-full mt-1.5"></div>
                                                        <span><strong>ללא עלות:</strong> פרסום אמיתי בכוח הקהילה, ללא תשלום על כל מייל</span>
                                                    </li>
                                                    <li className="flex items-start gap-2">
                                                        <div className="w-1.5 h-1.5 bg-green-600 rounded-full mt-1.5"></div>
                                                        <span><strong>אמינות גבוהה:</strong> המלצה מחבר משפחה תמיד חזקה יותר מפרסום</span>
                                                    </li>
                                                </ul>
                                            </div>
                                            <div className="bg-blue-50/50 rounded-xl p-5 border border-blue-100">
                                                <h4 className="font-bold text-blue-900 mb-3 text-sm">💡 חשוב לדעת</h4>
                                                <p className="text-sm text-blue-800 mb-2">
                                                    המיילים <strong>לא יישלחו עדיין</strong>. הם יישלחו אוטומטית רק לאחר אישור המנהל.
                                                </p>
                                                <p className="text-sm text-blue-800 font-medium">
                                                    ✅ ההתקדמות נשמרת אוטומטית
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <PromotionSender 
                                    user={user}
                                    business={businessData}
                                    onPromotionSuccess={handlePromotionSuccess}
                                    isNewBusiness={true}
                                    onCouponApplied={(applied) => setCouponApplied(applied)}
                                />
                                <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-6 md:p-8 mt-6 shadow-sm">
                                    <h4 className="text-lg font-bold text-red-900 mb-4 flex items-center gap-2">
                                        <span className="text-2xl">⚠️</span>
                                        אחריות משפטית חשובה
                                    </h4>
                                    <div className="space-y-3 text-sm text-red-900">
                                        <p className="font-semibold">
                                            בעל העסק אחראי לעמידה בחוקי הדיוור:
                                        </p>
                                        <ul className="space-y-2 ml-4">
                                            <li className="flex items-start gap-2">
                                                <span className="text-red-600 font-bold">•</span>
                                                <span><strong>שלח רק לנמענים שהסכימו:</strong> אתה יכול לשלוח מיילים רק לאנשים שהם בעצמם אישרו זאת, כגון חברים קרובים, בני משפחה, קולגות, או לקוחות קיימים שאתה יודע שהם מסכימים לקבל את המיילים שלך</span>
                                            </li>
                                            <li className="flex items-start gap-2">
                                                <span className="text-red-600 font-bold">•</span>
                                                <span><strong>אל תשלח למוקדים בתפזורת:</strong> איסור הדיוור אוסר על שליחת מיילים לא מבוקשים (ספאם)</span>
                                            </li>
                                            <li className="flex items-start gap-2">
                                                <span className="text-red-600 font-bold">•</span>
                                                <span><strong>אתה האחראי בלבד:</strong> הפלטפורמה אינה אחראית לחוקיות השליחות שלך</span>
                                            </li>
                                        </ul>
                                        <p className="pt-2 text-red-800 bg-red-100 rounded-lg p-3 font-medium border-l-4 border-red-600">
                                            🔴 הפרת החוק עלולה להביא לעונשים כוללים קנסות וחסימת כתובת מייל
                                        </p>
                                    </div>
                                </div>
                                <Button 
                                    variant="ghost" 
                                    onClick={() => {
                                        setStep(2);
                                        window.scrollTo(0, 0);
                                    }} 
                                    className="mt-6 text-slate-500 hover:text-slate-700 w-full"
                                >
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                    חזור לבחירת מסלול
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
// 8-step setup (21.11.2026)
