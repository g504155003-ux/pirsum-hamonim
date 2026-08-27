import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { sendEmailViaGmail } from '@/functions/sendEmailViaGmail';
import { getGmailConnectionStatus } from '@/functions/getGmailConnectionStatus';
import { getGmailPromotionSetting } from '@/functions/getGmailPromotionSetting';
import GmailConnectButton from '@/components/dashboard/GmailConnectButton';
import { verifyEmail } from '@/functions/verifyEmail';
import { updateBusinessRecipients } from '@/functions/updateBusinessRecipients';
import { getBusinessRecipientsHistory } from '@/functions/getBusinessRecipientsHistory';
import { checkBlockedEmails } from '@/functions/checkBlockedEmails';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Plus, Trash2, Send, AlertCircle, CheckCircle, Users, Calendar, TrendingUp, Eye, XCircle, Clock, ArrowUpCircle, Info, Tag, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { createBusinessUrl } from '@/components/business/businessSlug';
import EmailPreview from '@/components/EmailPreview';
import EmailExplainDialog from '@/components/EmailExplainDialog';
import GmailRecipientPicker from '@/components/email-designer/GmailRecipientPicker';
import { Progress } from '@/components/ui/progress';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { differenceInDays, addDays, format } from 'date-fns';
import { he } from 'date-fns/locale';
import { getPublishingEndDate, getPublishingDaysRemaining } from '@/lib/promotionUtils';
import { renderLandingPageEmailHtml } from '@/lib/landingEmailHtml';

const MINIMUM_RECIPIENTS = 7;
const MONTHS_TO_BLOCK = 3;
const COUPON_CODE = 'WELCOME2';
const COUPON_BONUS_DAYS = 14;
const SAVE_BATCH_SIZE = 10; // שמירה מצטברת כל 10 מיילים — מונעת אובדן נתונים אם התהליך מופסק

export default function PromotionSender({ user, business: businessProp, onPromotionSent, isNewBusiness = false, onPromotionSuccess, onCouponApplied, freeWithoutEmailsEnabled = false, linkUrlOverride = null, landingPageIdForEmail = null }) {
    // שומרים עותק מקומי של העסק כדי שיתעדכן מיד אחרי שליחה (גם ללא reload של ה-prop)
    const [localBusiness, setLocalBusiness] = useState(businessProp);
    const business = localBusiness || businessProp;

    // סנכרון מ-prop כשמשתנה (פתיחה מחדש של דיאלוג עם עסק אחר)
    // ⚠️ חשוב: כשהדיאלוג נפתח לעסק אחר אנו מנקים את ה-state כדי שלא נשתמש בהיסטוריה
    // של העסק הקודם. ה-useEffect הבא יטען את הנתונים הטריים של העסק הנכון.
    useEffect(() => {
        if (businessProp?.id && businessProp.id !== localBusiness?.id) {
            setLocalBusiness(businessProp);
        }
    }, [businessProp?.id]);

    // טעינת ההיסטוריה המלאה מהשרת — קריטי כי businessProp מגיע מ-getUserBusinessesLight
    // שלא כולל את recipients_history. גם base44.entities.Business.get עלול לסנן שדות פרטיים
    // (RLS / sanitization), לכן אנחנו משתמשים ב-backend function שמשתמשת ב-asServiceRole
    // ומחזירה את ההיסטוריה רק לבעל העסק. בלי זה — בדיקת isEmailBlocked לא תעבוד.
    useEffect(() => {
        if (!businessProp?.id) return;
        let cancelled = false;
        (async () => {
            try {
                const res = await getBusinessRecipientsHistory({ businessId: businessProp.id });
                const data = res?.data;
                if (cancelled || !data) return;
                setLocalBusiness(prev => ({
                    ...(prev || businessProp),
                    recipients_history: data.recipients_history || [],
                    pending_recipients_to_send: data.pending_recipients_to_send || [],
                    invalid_emails_history: data.invalid_emails_history || []
                }));
            } catch (err) {
                console.error('Failed to load business recipients history:', err);
            }
        })();
        return () => { cancelled = true; };
    }, [businessProp?.id]);

    const [recipients, setRecipients] = useState(['', '', '', '', '', '', '']);
    // מיפוי כתובת מייל -> שם איש קשר (מוצג כתג טורקיז ליד המייל כשמגיע מייבוא Gmail)
    const [recipientNames, setRecipientNames] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [extraRecipientsChoice, setExtraRecipientsChoice] = useState(null);
    const [showChoiceDialog, setShowChoiceDialog] = useState(false);
    const [showEmailPreview, setShowEmailPreview] = useState(false);
    const [showConvertDialog, setShowConvertDialog] = useState(false);
    const [emailType, setEmailType] = useState('promotion'); // 'promotion' | 'recommendation'
    const [showProgressDialog, setShowProgressDialog] = useState(false);
    const [progressDialogData, setProgressDialogData] = useState(null);
    const [couponCode, setCouponCode] = useState('');
    const [couponApplied, setCouponApplied] = useState(false);
    const [couponError, setCouponError] = useState('');
    const [useGmail, setUseGmail] = useState(false);
    const [gmailNotConnected, setGmailNotConnected] = useState(false);
    const [showExplainDialog, setShowExplainDialog] = useState(false);
    // תוכן דף הנחיתה — נטען כאשר בעל העסק בחר "שליחת הדף נחיתה במייל"
    const [landingEmailHtml, setLandingEmailHtml] = useState('');

    useEffect(() => {
        if (!landingPageIdForEmail) { setLandingEmailHtml(''); return; }
        let cancelled = false;
        Promise.all([
            base44.entities.LandingPage.filter({ id: landingPageIdForEmail }),
            business?.id
                ? base44.entities.Recommendation.filter({ business_id: business.id, admin_approved: true }).catch(() => [])
                : Promise.resolve([]),
        ])
            .then(([[page], recommendations]) => {
                if (cancelled || !page?.config) return;
                const url = linkUrlOverride || `${window.location.origin}/פרטי/${landingPageIdForEmail}`;
                setLandingEmailHtml(renderLandingPageEmailHtml(page.config, url, { business, recommendations }));
            })
            .catch(err => console.error('Failed to load landing page for email:', err));
        return () => { cancelled = true; };
    }, [landingPageIdForEmail, linkUrlOverride, business?.id]);

    useEffect(() => {
        getGmailPromotionSetting({})
            .then(res => setUseGmail(res?.data?.is_enabled === true))
            .catch(() => setUseGmail(false));
    }, []);
    
    // סטטוס אימות מיילים
    const [emailStatuses, setEmailStatuses] = useState({}); // { email: 'pending' | 'checking' | 'delivered' | 'bounced' }
    const [sendingProgress, setSendingProgress] = useState({ current: 0, total: 0, phase: '' });
    const [draftSaved, setDraftSaved] = useState(false);
    const autoSaveTimerRef = React.useRef(null);

    const minRecipients = isNewBusiness ? 1 : 1;

    // שמירת כתובות המייל ב-localStorage לפי מזהה עסק
    const getLocalStorageKey = () => business?.id ? `recipients_draft_${business.id}` : null;

    // טעינת טיוטה מ-localStorage בעת טעינת הקומפוננט
    useEffect(() => {
        if (!business?.id) return;
        const key = getLocalStorageKey();
        const saved = localStorage.getItem(key);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    // מלא את התיבות עם הכתובות השמורות, ודא לפחות 7 תיבות
                    const filled = [...parsed];
                    while (filled.length < 7) filled.push('');
                    setRecipients(filled);
                }
            } catch (e) { /* ignore */ }
        }
    }, [business?.id]);

    // שמירה ב-localStorage בכל שינוי בנמענים
    useEffect(() => {
        if (!business?.id) return;
        const key = getLocalStorageKey();
        const nonEmpty = recipients.filter(r => r.trim().length > 0);
        if (nonEmpty.length > 0) {
            localStorage.setItem(key, JSON.stringify(recipients));
        }
    }, [recipients, business?.id]);

    // Auto-save draft every time recipients change (only for new business flow)
    useEffect(() => {
        if (!isNewBusiness || !business?.id) return;

        const draftEmails = recipients.filter(r => r.trim().length > 3 && r.includes('@'));
        if (draftEmails.length === 0) return;

        if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = setTimeout(async () => {
            try {
                const existingPending = business?.pending_recipients_to_send || [];
                const merged = Array.from(new Set([...existingPending, ...draftEmails.map(e => e.trim().toLowerCase())]));
                await base44.entities.Business.update(business.id, {
                    pending_recipients_to_send: merged
                });
                setDraftSaved(true);
                setTimeout(() => setDraftSaved(false), 3000);
            } catch (e) {
                console.error('Auto-save draft failed', e);
            }
        }, 8000);

        return () => { if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current); };
    }, [recipients, isNewBusiness, business?.id]);

    const clearLocalStorageDraft = () => {
        const key = getLocalStorageKey();
        if (key) localStorage.removeItem(key);
    };

    const notifyAdminOnError = async (errorMsg, emailsList) => {
        try {
            await base44.integrations.Core.SendEmail({
                to: 'admin@pirsum-hamonim.com',
                subject: `⚠️ שגיאה בשליחת פרסום - עסק: ${business?.name}`,
                body: `
                    <h2>שגיאה בשליחת פרסום</h2>
                    <p><strong>עסק:</strong> ${business?.name} (ID: ${business?.id})</p>
                    <p><strong>בעל עסק:</strong> ${user?.email}</p>
                    <p><strong>סוג מייל:</strong> ${emailType === 'recommendation' ? 'בקשת המלצה' : 'פרסומי'}</p>
                    <p><strong>כתובות שנסו לשלוח:</strong> ${emailsList?.join(', ')}</p>
                    <p><strong>פרטי השגיאה:</strong> ${errorMsg}</p>
                    <p><strong>זמן:</strong> ${new Date().toLocaleString('he-IL')}</p>
                `
            });
        } catch (e) {
            console.error('Failed to notify admin:', e);
        }
    };

    // סינון נמענים וירטואליים/אוטומטיים (כגון מסלול חינמי 3 חודשים) - מוצגים רק בלוח הניהול של המנהל
    const isVirtualRecipient = (email) => {
        if (!email || typeof email !== 'string') return false;
        return email.includes('@system') || email.startsWith('free-virtual-');
    };

    const getRecipientsHistory = () => {
        return (business?.recipients_history || []).filter(r => !isVirtualRecipient(r?.email));
    };

    const getPendingRecipients = () => {
        return (business?.pending_recipients_to_send || []).filter(email => !isVirtualRecipient(email));
    };

    const getInvalidEmails = () => {
        return (business?.invalid_emails_history || []).filter(email => !isVirtualRecipient(email));
    };

    const isEmailAlreadySaved = (email) => {
        const pending = getPendingRecipients();
        return pending.some(e => e.toLowerCase() === email.toLowerCase());
    };

    const isEmailInvalid = (email) => {
        const invalid = getInvalidEmails();
        return invalid.some(e => e.toLowerCase() === email.toLowerCase());
    };

    const isEmailBlocked = (email, historyOverride = null) => {
        const history = historyOverride || getRecipientsHistory();
        const emailLower = (email || '').toLowerCase();
        const emailHistory = history.find(h => (h?.email || '').toLowerCase() === emailLower);
        
        if (!emailHistory) return false;
        
        const sentDate = new Date(emailHistory.sent_date);
        const monthsAgo = new Date();
        monthsAgo.setMonth(monthsAgo.getMonth() - MONTHS_TO_BLOCK);
        
        return sentDate > monthsAgo;
    };

    const getBlockedUntilDate = (email, historyOverride = null) => {
        const history = historyOverride || getRecipientsHistory();
        const emailLower = (email || '').toLowerCase();
        const emailHistory = history.find(h => (h?.email || '').toLowerCase() === emailLower);
        
        if (!emailHistory) return null;
        
        const sentDate = new Date(emailHistory.sent_date);
        const blockedUntil = new Date(sentDate);
        blockedUntil.setMonth(blockedUntil.getMonth() + MONTHS_TO_BLOCK);
        
        return blockedUntil;
    };

    const handleRecipientChange = (index, value) => {
        const newRecipients = [...recipients];
        newRecipients[index] = value;
        setRecipients(newRecipients);
        setError('');
        setSuccessMessage('');
    };

    const isEmailDuplicate = (email) => {
        if (!email) return false;
        if (isNewBusiness) return isEmailAlreadySaved(email);
        return false;
    };

    const isEmailMarkedInvalid = (email) => {
        if (!email || !isNewBusiness) return false;
        return isEmailInvalid(email);
    };

    const handlePaste = (index, e) => {
        const pastedText = e.clipboardData.getData('text');
        
        // פיצול הטקסט המודבק לפי שורות, פסיקים, נקודה-פסיק או רווחים
        const pastedEmails = pastedText
            .split(/[\n,;\s]+/)
            .map(email => email.trim())
            .filter(email => email.length > 0);
        
        if (pastedEmails.length > 1) {
            e.preventDefault();
            
            const newRecipients = [...recipients];
            
            // מחליף את השורה הנוכחית במייל הראשון
            newRecipients[index] = pastedEmails[0];
            
            // מוסיף את שאר המיילים
            for (let i = 1; i < pastedEmails.length; i++) {
                newRecipients.splice(index + i, 0, pastedEmails[i]);
            }
            
            setRecipients(newRecipients);
        }
    };

    const addRecipient = () => {
        setRecipients([...recipients, '']);
    };

    // הוספת נמען יחיד מתוך אנשי הקשר של Gmail — ממלא תיבה ריקה קיימת או מוסיף שורה חדשה
    const handlePickGmailContact = (contact) => {
        const email = (contact?.email || '').trim().toLowerCase();
        if (!email) return;
        if (contact?.name) {
            setRecipientNames((prev) => ({ ...prev, [email]: contact.name }));
        }
        setRecipients((prev) => {
            if (prev.some((r) => (r || '').trim().toLowerCase() === email)) return prev;
            const idx = prev.findIndex((r) => !r || !r.trim());
            if (idx >= 0) {
                const next = [...prev];
                next[idx] = email;
                return next;
            }
            return [...prev, email];
        });
    };

    // הוספה מרובה של אנשי קשר מ-Gmail
    const handlePickManyGmailContacts = (contacts) => {
        const list = contacts || [];
        const emails = list.map((c) => (c?.email || '').trim().toLowerCase()).filter(Boolean);
        if (emails.length === 0) return;
        const names = {};
        list.forEach((c) => {
            const clean = (c?.email || '').trim().toLowerCase();
            if (clean && c?.name) names[clean] = c.name;
        });
        if (Object.keys(names).length > 0) {
            setRecipientNames((prev) => ({ ...prev, ...names }));
        }
        setRecipients((prev) => {
            const next = [...prev];
            const existing = new Set(next.map((r) => (r || '').trim().toLowerCase()).filter(Boolean));
            for (const email of emails) {
                if (existing.has(email)) continue;
                const idx = next.findIndex((r) => !r || !r.trim());
                if (idx >= 0) next[idx] = email;
                else next.push(email);
                existing.add(email);
            }
            return next;
        });
    };

    const removeRecipient = (index) => {
        if (recipients.length > 1) {
            setRecipients(recipients.filter((_, i) => i !== index));
        }
    };

    const validateEmails = (historyOverride = null) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const validEmails = [];
        const errors = [];
        const seenEmails = new Set();
        const duplicatesSaved = [];

        for (let i = 0; i < recipients.length; i++) {
            const email = recipients[i].trim();
            
            if (email === '') {
                continue;
            }

            if (!emailRegex.test(email)) {
                errors.push(`כתובת ${i + 1}: פורמט מייל לא תקין`);
                continue;
            }

            if (seenEmails.has(email.toLowerCase())) {
                errors.push(`כתובת ${i + 1}: מייל כפול בשליחה זו`);
                continue;
            }

            // בדיקה אם המייל כבר נשמר בעסק חדש
            if (isNewBusiness && isEmailAlreadySaved(email)) {
                duplicatesSaved.push(email);
                errors.push(`כתובת ${i + 1}: מייל זה כבר נשמר בעבר`);
                continue;
            }

            if (isEmailBlocked(email, historyOverride)) {
                const blockedUntil = getBlockedUntilDate(email, historyOverride);
                const daysRemaining = differenceInDays(blockedUntil, new Date());
                errors.push(`כתובת ${i + 1}: שלחת לכתובת זו לפני פחות מ-${MONTHS_TO_BLOCK} חודשים (נותרו ${daysRemaining} ימים)`);
                continue;
            }

            seenEmails.add(email.toLowerCase());
            validEmails.push(email);
        }

        return { validEmails, errors, duplicatesSaved };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // עבור עסק קיים — תמיד נביא היסטוריה טרייה מהשרת לפני הבדיקה,
        // כדי למנוע שליחה כפולה כאשר ה-business prop מכיל היסטוריה ישנה (light data).
        // ⚠️ get(id) ולא filter({id}) — כשלמשתמש יש כמה עסקים filter לא מבטיח עסק נכון ב-[0].
        let freshHistory = null;
        if (!isNewBusiness && business?.id) {
            try {
                const fresh = await base44.entities.Business.get(business.id);
                if (fresh && fresh.id === business.id) {
                    freshHistory = fresh.recipients_history || [];
                    // עדכון מיידי של ה-state כדי שה-UI יציג את החסימה מתחת לתיבות
                    setLocalBusiness(fresh);
                }
            } catch (err) {
                console.error('Failed to fetch fresh business history:', err);
            }
        }
        
        const { validEmails, errors, duplicatesSaved } = validateEmails(freshHistory);

        if (errors.length > 0) {
            setError(errors.join('\n'));
            return;
        }

        if (validEmails.length === 0) {
            if (duplicatesSaved.length > 0) {
                setError('כל המיילים שהוזנו כבר נשמרו בעבר');
            } else {
                setError('לא הוזנו כתובות מייל תקינות');
            }
            return;
        }

        if (isNewBusiness) {
            await handleNewBusinessSubmit(validEmails);
        } else {
            await handleExistingBusinessSubmit(validEmails);
        }
    };

    const handleNewBusinessSubmit = async (validEmails) => {
        setIsLoading(true);
        setError('');
        setEmailStatuses({});
        setSendingProgress({ current: 0, total: validEmails.length, phase: 'מאמת כתובות מייל...' });

        try {
            const today = new Date().toISOString().split('T')[0];
            const currentMonth = format(new Date(), 'yyyy-MM', { locale: he });

            const verifiedEmails = [];
            const invalidEmails = [];

            // אימות כל כתובת מייל דרך MyEmailVerifier
            for (let i = 0; i < validEmails.length; i++) {
                const email = validEmails[i];
                
                // דלג על מיילים שכבר סומנו כלא תקינים בעבר
                if (isEmailInvalid(email)) {
                    invalidEmails.push(email);
                    setEmailStatuses(prev => ({ ...prev, [email]: 'bounced' }));
                    continue;
                }
                
                setSendingProgress({ current: i + 1, total: validEmails.length, phase: `מאמת מייל ${i + 1} מתוך ${validEmails.length}...` });
                setEmailStatuses(prev => ({ ...prev, [email]: 'checking' }));

                try {
                    const result = await verifyEmail({ email });
                    
                    if (result?.data?.isValid) {
                        verifiedEmails.push(email);
                        setEmailStatuses(prev => ({ ...prev, [email]: 'delivered' }));
                    } else {
                        invalidEmails.push(email);
                        setEmailStatuses(prev => ({ ...prev, [email]: 'bounced' }));
                    }
                } catch (verifyError) {
                    console.error(`Failed to verify email ${email}:`, verifyError);
                    // במקרה של שגיאה בבדיקה, נחשיב את המייל כלא תקין
                    invalidEmails.push(email);
                    setEmailStatuses(prev => ({ ...prev, [email]: 'bounced' }));
                }
            }

            setSendingProgress({ current: validEmails.length, total: validEmails.length, phase: 'מסיים...' });

            // שמירת מיילים לא תקינים להיסטוריה - גם אם אין מיילים תקינים
            const existingInvalid = getInvalidEmails();
            const allInvalidSet = new Set([...existingInvalid, ...invalidEmails]);
            const allInvalidEmails = Array.from(allInvalidSet);

            // שמירה של המיילים הלא תקינים בכל מקרה
            if (invalidEmails.length > 0) {
                const invalidUpdateData = { invalid_emails_history: allInvalidEmails };
                await updateBusinessRecipients({
                    businessId: business.id,
                    updateData: invalidUpdateData
                });
                
                // עדכון ה-parent עם המיילים הלא תקינים
                if (onPromotionSuccess) {
                    const existingEmails = business?.pending_recipients_to_send || [];
                    const existingHistory = business?.recipients_history || [];
                    onPromotionSuccess(existingEmails, existingHistory, existingEmails.length, allInvalidEmails);
                }
            }

            if (verifiedEmails.length === 0) {
                setError('כל המיילים שהוזנו נמצאו כלא תקינים. הם נשמרו ברשימת המיילים הלא תקינים למטה.');
                setIsLoading(false);
                return;
            }

            const existingEmails = business?.pending_recipients_to_send || [];
            const allEmailsSet = new Set([...existingEmails.map(e => e.toLowerCase()), ...verifiedEmails.map(e => e.toLowerCase())]);
            const allEmails = Array.from(allEmailsSet);

            // מיילים חדשים שנוספו עכשיו (לא היו קודם)
            const existingLower = existingEmails.map(e => e.toLowerCase());
            const newlyAdded = verifiedEmails.filter(e => !existingLower.includes(e.toLowerCase()));

            // שמירת כל המיילים החדשים גם להיסטוריה - לחסימת 3 חודשים
            const existingHistory = business?.recipients_history || [];
            const newHistoryEntries = newlyAdded.map(email => ({
                email: email.toLowerCase(),
                sent_date: today,
                month: currentMonth,
                type: 'promotion'
            }));
            const updatedHistory = [...existingHistory, ...newHistoryEntries];

            const remaining = MINIMUM_RECIPIENTS - allEmails.length;
            
            // הצגת דיאלוג התקדמות - מיד לאחר חישוב הנתונים
            setProgressDialogData({
                savedCount: verifiedEmails.length,
                invalidCount: invalidEmails.length,
                totalSaved: allEmails.length,
                remaining: remaining,
                isComplete: remaining <= 0
            });
            
            // נקה את תיבות המילוי ואת הטיוטה
            setRecipients(['', '', '', '', '', '', '']);
            clearLocalStorageDraft();
            
            // שמירת pending + history בבסיס הנתונים
            await updateBusinessRecipients({
                businessId: business.id,
                updateData: {
                    pending_recipients_to_send: allEmails,
                    recipients_history: updatedHistory,
                    current_month_recipients_count: allEmails.length,
                    ...(allInvalidEmails.length > 0 ? { invalid_emails_history: allInvalidEmails } : {})
                }
            });

            // עדכון ה-parent עם הנתונים החדשים - זה יעדכן את ה-business prop
            if (onPromotionSuccess) {
                onPromotionSuccess(allEmails, updatedHistory, allEmails.length, allInvalidEmails);
            }
            
            // הצג את הדיאלוג בסוף - אחרי כל העדכונים
            setShowProgressDialog(true);
        } catch (err) {
            const errMsg = err?.message || String(err);
            setError('⚠️ הייתה בעיה בשמירת הכתובות — הכתובות שהזנת נשמרו ותוכל לנסות שוב. אם הבעיה חוזרת, פנה לתמיכה.');
            await notifyAdminOnError(errMsg, validEmails);
            console.error(err);
        } finally {
            setIsLoading(false);
            setSendingProgress({ current: 0, total: 0, phase: '' });
        }
    };

    const handleExistingBusinessSubmit = async (validEmails) => {
        // 🛡️ בדיקת חסימה סופית בשרת לפני שליחה — מונע race conditions והיסטוריה ישנה ב-frontend.
        // אם יש מיילים חסומים, מציגים שגיאה ולא שולחים כלום.
        try {
            const checkRes = await checkBlockedEmails({
                businessId: business.id,
                emails: validEmails
            });
            const blocked = checkRes?.data?.blocked || [];
            if (blocked.length > 0) {
                // עדכון state עם ההיסטוריה הטרייה כדי שה-UI יראה את החסימה מתחת לתיבות
                const recent = checkRes?.data?.recent_history || [];
                setLocalBusiness(prev => ({
                    ...(prev || business),
                    recipients_history: [
                        ...(prev?.recipients_history || []),
                        ...recent
                            .filter(r => !(prev?.recipients_history || []).some(h => (h?.email || '').toLowerCase() === r.email && h?.sent_date === r.sent_date))
                            .map(r => ({ email: r.email, sent_date: r.sent_date }))
                    ]
                }));
                setError(`לא ניתן לשלוח — הכתובות הבאות כבר קיבלו פרסום ב-${MONTHS_TO_BLOCK} החודשים האחרונים: ${blocked.map(b => b.email).join(', ')}`);
                return;
            }
        } catch (err) {
            console.error('Pre-flight block check failed:', err);
            setError('שגיאה בבדיקת המיילים מול השרת. אנא נסה שוב.');
            return;
        }

        const currentCredits = business?.current_month_recipients_count || 0;
        const remainingNeeded = Math.max(0, MINIMUM_RECIPIENTS - currentCredits);
        const creditsFromThisBatch = Math.min(validEmails.length, remainingNeeded);
        const extraCount = Math.max(0, validEmails.length - creditsFromThisBatch);
        
        if (extraCount > 0 && !business.promotion_choice_locked) {
            setExtraRecipientsChoice({ validEmails, extraCount, creditsFromThisBatch });
            setShowChoiceDialog(true);
            return;
        }

        await sendPromotionEmails(validEmails, 'count_as_credit');
    };

    const handleChoiceConfirm = async (choice) => {
        setShowChoiceDialog(false);
        await sendPromotionEmails(extraRecipientsChoice.validEmails, choice);
        setExtraRecipientsChoice(null);
    };

    // שמירת מצטברת של מיילים שנשלחו בהצלחה — נקראת כל SAVE_BATCH_SIZE מיילים
    // וגם בסוף התהליך. מבטיחה שנתונים לא יאבדו אם התהליך מופסק או מיילים נכשלים.
    const savePromotionBatch = async (batchEmails, extraChoice) => {
        if (!batchEmails || batchEmails.length === 0) return null;

        const today = new Date().toISOString().split('T')[0];
        const currentMonth = format(new Date(), 'yyyy-MM', { locale: he });
        const nowIso = new Date().toISOString();

        // תמיד מביא נתונים טריים כדי לא לדרוס היסטוריה/נקודות משמירות קודמות
        const freshBusiness = await base44.entities.Business.get(business.id);
        const businessToUpdate = (freshBusiness && freshBusiness.id === business.id) ? freshBusiness : business;

        const batchSuccessCount = batchEmails.length;
        const currentCredits = businessToUpdate?.current_month_recipients_count || 0;
        const remainingNeeded = Math.max(0, MINIMUM_RECIPIENTS - currentCredits);

        let creditsToAdd = Math.min(batchSuccessCount, remainingNeeded);
        let recipientsForPromotion = 0;
        let recipientsToSave = 0;
        const extraCount = batchSuccessCount - creditsToAdd;

        if (extraCount > 0) {
            if (extraChoice === 'use_now') {
                recipientsForPromotion = extraCount;
            } else if (extraChoice === 'save_for_next') {
                recipientsToSave = extraCount;
            } else {
                creditsToAdd = batchSuccessCount;
            }
        }

        const newHistory = batchEmails.map(email => ({
            email: (email || '').toLowerCase(),
            sent_date: today,
            month: currentMonth,
            type: emailType === 'recommendation' ? 'recommendation' : 'promotion'
        }));

        const currentHistory = businessToUpdate.recipients_history || [];
        const existingPoints = Array.isArray(businessToUpdate.promotion_points) ? businessToUpdate.promotion_points : [];
        const newPromotionPoints = Array.from({ length: batchSuccessCount }, () => nowIso);

        const updateData = {
            recipients_history: [...currentHistory, ...newHistory],
            current_month_recipients_count: currentCredits + creditsToAdd,
            total_recipients_sent: (businessToUpdate.total_recipients_sent || 0) + batchSuccessCount,
            promotion_recipients_count: (businessToUpdate.promotion_recipients_count || 0) + recipientsForPromotion,
            saved_recipients_for_next_month: (businessToUpdate.saved_recipients_for_next_month || 0) + recipientsToSave,
            promotion_points: [...existingPoints, ...newPromotionPoints]
        };

        if (extraChoice === 'use_now' && extraCount > 0) {
            updateData.promotion_choice_locked = true;
        }

        const existingStartDate = businessToUpdate.current_month_start_date;
        if (!existingStartDate) {
            updateData.current_month_start_date = today;
        } else {
            const existingHistoryLen = (businessToUpdate.recipients_history || []).length;
            const monthsEarned = Math.floor(existingHistoryLen / 7);
            const existingMonthEnd = addDays(new Date(existingStartDate), monthsEarned * 30);
            if (differenceInDays(existingMonthEnd, new Date()) <= 0) {
                updateData.current_month_start_date = today;
            }
        }

        try {
            const result = await updateBusinessRecipients({
                businessId: business.id,
                updateData: updateData
            });
            const updatedBusiness = result?.data?.business;
            if (updatedBusiness) {
                setLocalBusiness(updatedBusiness);
            }
            return updatedBusiness;
        } catch (updateErr) {
            const errorData = updateErr?.response?.data || updateErr?.data;
            if (errorData?.error === 'blocked_duplicate_emails') {
                // מיילים כפולים בשרת — נטען היסטוריה טרייה ונמשיך (לא נכשיל את כל התהליך)
                try {
                    const freshAgain = await base44.entities.Business.get(business.id);
                    if (freshAgain && freshAgain.id === business.id) setLocalBusiness(freshAgain);
                } catch (_) { /* ignore */ }
            }
            // נזרוק כדי שהלולאה תיתפס ב-catch החיצוני
            throw updateErr;
        }
    };

    const sendPromotionEmails = async (validEmails, extraChoice) => {
        setIsLoading(true);
        setError('');
        setGmailNotConnected(false);
        setEmailStatuses({});
        setSendingProgress({ current: 0, total: validEmails.length, phase: 'שולח ומאמת מיילים...' });

        // כשהשליחה מתבצעת מה-Gmail האישי — נוודא שהחשבון מחובר לפני שמתחילים
        if (useGmail) {
            let isConnected = false;
            try {
                const statusRes = await getGmailConnectionStatus({});
                isConnected = statusRes?.data?.connected === true;
            } catch (_) {
                isConnected = false;
            }
            if (!isConnected) {
                setGmailNotConnected(true);
                setIsLoading(false);
                setSendingProgress({ current: 0, total: 0, phase: '' });
                return;
            }
        }

        try {
            const businessUrl = linkUrlOverride || `${window.location.origin}${createBusinessUrl(business.id, business.name)}`;
            const businessImage = business.image_urls && business.image_urls.length > 0 ? business.image_urls[0] : '';

            const emailResults = {};
            const deliveredEmails = [];
            const bouncedEmails = [];
            const batchDelivered = []; // מיילים שנשלחו בהצלחה וממתינים לשמירה מצטברת

            const unsubscribedEmails = [];
            
            // שלב 1: שליחת כל המיילים ובדיקת סטטוס
            for (let i = 0; i < validEmails.length; i++) {
                const email = validEmails[i];
                setSendingProgress({ current: i + 1, total: validEmails.length, phase: `שולח מייל ${i + 1} מתוך ${validEmails.length}...` });
                setEmailStatuses(prev => ({ ...prev, [email]: 'checking' }));

                try {
                    let emailSubject, emailBody;
                    
                    if (landingEmailHtml) {
                        // שליחת דף הנחיתה עצמו במייל — כל התוכן מקושר לדף המלא
                        emailSubject = emailType === 'recommendation'
                            ? `${business.name} - נשמח להמלצה שלך!`
                            : `${business.name} - המלצה על עסק מעולה`;
                        emailBody = landingEmailHtml;
                    } else if (emailType === 'recommendation') {
                        // מייל בקשת המלצה
                        emailSubject = `${business.name} - נשמח להמלצה שלך!`;
                        emailBody = `
                            <h1 style="color: #0f172a; font-size: 28px; font-weight: 800; margin: 0 0 16px 0; line-height: 1.2;">שלום יקר/ה!</h1>
                            <p>אני בעל/ת העסק <strong>"${business.name}"</strong>.</p>
                            <p>שמחתי מאוד לשרת אותך ומקווה שהשירות עמד בציפיותיך!</p>
                            
                            <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; padding: 30px; color: white; box-shadow: 0 10px 25px rgba(0,0,0,0.15); margin: 24px 0; text-align: center;">
                                ${businessImage ? `
                                    <div style="margin-bottom: 20px;">
                                        <img src="${businessImage}" alt="${business.name}" style="max-width: 100%; max-height: 300px; border-radius: 12px; object-fit: cover;" />
                                    </div>
                                ` : ''}
                                <h3 style="margin-top: 0; font-size: 24px; color: white;">💜 נשמח מאוד להמלצה שלך</h3>
                                <p style="font-size: 16px; margin: 16px 0; opacity: 0.9;">ההמלצות שלך עוזרות לנו להמשיך לצמוח ולשפר את השירות</p>
                            </div>
                            
                            <div style="text-align: center; margin: 32px 0;">
                                <a href="${businessUrl}" style="display: inline-block; background-color: #14b8a6; color: white; padding: 14px 32px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 18px; box-shadow: 0 4px 10px rgba(20, 184, 166, 0.3); transition: all 0.3s ease;">
                                    👉 לחץ כאן להמליץ
                                </a>
                            </div>
                            
                            <div style="padding: 20px; border-radius: 12px; margin: 24px 0; border-right: 4px solid #f59e0b; background-color: #fffbeb;">
                                <p style="color: #92400e; font-size: 13px; margin: 0; line-height: 1.5;">
                                    💬 <strong>יש לך שאלות?</strong> תשובה למייל זה תגיע ישירות אליי.
                                </p>
                            </div>
                        `;
                    } else {
                        // מייל פרסומי רגיל
                        emailSubject = `${business.name} - המלצה על עסק מעולה`;
                        emailBody = `
                            <h1 style="text-align: center; color: #0f172a; font-size: 28px; font-weight: 800; margin: 0 0 16px 0;">המלצה חמה בשבילך ✨</h1>
                            <p style="text-align: center; margin-bottom: 30px;">${business.name} חושב/ת שהעסק הזה בדיוק בשבילך:</p>
                            
                            <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; padding: 30px; color: white; box-shadow: 0 10px 25px rgba(0,0,0,0.15); position: relative; overflow: hidden; margin-bottom: 30px;">
                                <div style="position: absolute; top: -20px; left: -20px; width: 100px; height: 100px; background: #14b8a6; opacity: 0.1; border-radius: 50%;"></div>
                                
                                ${businessImage ? `
                                    <div style="text-align: center; margin-bottom: 20px;">
                                        <img src="${businessImage}" alt="${business.name}" style="max-width: 100%; max-height: 300px; border-radius: 12px; object-fit: cover;" />
                                    </div>
                                ` : ''}
                                
                                <h2 style="color: white; margin-top: 0; font-size: 26px; border-bottom: 2px solid #14b8a6; display: inline-block; padding-bottom: 10px;">${business.name}</h2>
                                <p style="font-size: 16px; opacity: 0.9; margin: 20px 0;">${business.description}</p>
                                
                                ${business.locations && business.locations.length > 0 ? `
                                    <div style="display: flex; gap: 10px; margin-top: 20px;">
                                        <span style="background: rgba(255,255,255,0.1); padding: 5px 12px; border-radius: 20px; font-size: 14px;">📍 ${business.locations.join(', ')}</span>
                                    </div>
                                ` : ''}
                            </div>
                            
                            <div style="text-align: center;">
                                <a href="${businessUrl}" style="display: inline-block; background-color: #14b8a6; color: white; padding: 14px 32px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 18px; box-shadow: 0 4px 10px rgba(20, 184, 166, 0.3); transition: all 0.3s ease;">
                                    לפרטים נוספים וצפייה בעסק
                                </a>
                            </div>
                            
                            <p style="text-align: center; font-size: 14px; color: #94a3b8; margin-top: 30px;">
                                "פרסום המונים" - הקהילה של העסקים החרדיים
                            </p>
                        `;
                    }
                    
                    const sendFn = useGmail ? sendEmailViaGmail : sendEmailViaResend;
                    const result = await sendFn({
                        to: email,
                        subject: emailSubject,
                        html: emailBody,
                        from_name: business.name,
                        business_email: user.email,
                        reply_to: user.email,
                        // עבור שליחת Gmail — מידע לרישום ביומן התקשורת
                        business_id: business.id,
                        business_name: business.name,
                        email_type: emailType === 'recommendation' ? 'recommendation' : 'promotion',
                        // מעקב פתיחות — פיקסל תחקור (מקושר ל-AdminEmail לאחר היצירה)
                        tracking: { source_type: 'admin_email', owner_email: user.email, business_id: business.id },
                    });

                    // בדיקה אם המייל ביטל הרשמה
                    if (result?.data?.status === 'unsubscribed') {
                        emailResults[email] = 'unsubscribed';
                        unsubscribedEmails.push(email);
                        setEmailStatuses(prev => ({ ...prev, [email]: 'bounced' }));
                    } else if (result?.data?.success && result?.data?.status !== 'bounced') {
                        emailResults[email] = 'delivered';
                        deliveredEmails.push(email);
                        batchDelivered.push(email);
                        setEmailStatuses(prev => ({ ...prev, [email]: 'delivered' }));
                    } else {
                        emailResults[email] = 'bounced';
                        bouncedEmails.push(email);
                        setEmailStatuses(prev => ({ ...prev, [email]: 'bounced' }));
                    }

                } catch (emailError) {
                    console.error(`Failed to send email to ${email}:`, emailError);
                    emailResults[email] = 'bounced';
                    bouncedEmails.push(email);
                    setEmailStatuses(prev => ({ ...prev, [email]: 'bounced' }));
                }

                // שמירה מצטברת כל SAVE_BATCH_SIZE מיילים — מונעת אובדן נתונים אם התהליך מופסק
                if (batchDelivered.length >= SAVE_BATCH_SIZE) {
                    setSendingProgress(prev => ({ ...prev, phase: 'שומר נתונים (מצטבר)...' }));
                    try {
                        await savePromotionBatch(batchDelivered.splice(0), extraChoice);
                    } catch (batchErr) {
                        console.error('Incremental batch save failed:', batchErr);
                        // לא נעצור את השליחה — המיילים כבר נשלחו
                    }
                }
            }

            setSendingProgress({ current: validEmails.length, total: validEmails.length, phase: 'מסיים ושומר נתונים...' });

            // רק מיילים שהגיעו בהצלחה נחשבים
            const successCount = deliveredEmails.length;

            // שמירת שארית המיילים שטרם נשמרו מצטברית
            if (batchDelivered.length > 0) {
                try {
                    await savePromotionBatch(batchDelivered.splice(0), extraChoice);
                } catch (finalBatchErr) {
                    console.error('Final batch save failed:', finalBatchErr);
                }
            }

            if (successCount === 0) {
                let errMsg = `לא נשלחו מיילים בהצלחה מתוך ${validEmails.length} כתובות שהוזנו.`;
                if (bouncedEmails.length > 0) {
                    errMsg += `\n❌ ${bouncedEmails.length} נכשלו - ייתכן שהכתובות אינן תקינות או ששירות המייל דחה אותן.`;
                }
                setError(errMsg);
                setIsLoading(false);
                setSendingProgress({ current: 0, total: 0, phase: '' });
                return;
            }

            // העסק כבר עודכן בשמירות המצטברות — נשתמש ב-localBusiness המעודכן
            const updatedBusiness = localBusiness;

            let successMsg = `✅ נשלחו בהצלחה ${successCount} מיילים`;
            if (unsubscribedEmails.length > 0) {
                successMsg += `\n⚠️ ${unsubscribedEmails.length} נמענים ביטלו הרשמה ולא קיבלו מייל`;
            }
            if (bouncedEmails.length > 0) {
                successMsg += `\n❌ ${bouncedEmails.length} נכשלו - כתובות לא תקינות`;
            }

            setSuccessMessage(successMsg);
            setRecipients(['', '', '', '', '', '', '']);
            clearLocalStorageDraft();
            
            if (onPromotionSent) {
                onPromotionSent(updatedBusiness);
            }

        } catch (err) {
            const errMsg = err?.message || String(err);
            setError('⚠️ הייתה בעיה בשליחת הפרסום — הכתובות שהזנת נשמרו ותוכל לנסות שוב. אם הבעיה ממשיכה, פנה לתמיכה.');
            await notifyAdminOnError(errMsg, validEmails);
            console.error(err);
        } finally {
            setIsLoading(false);
            setSendingProgress({ current: 0, total: 0, phase: '' });
        }
    };

    // בעסק חדש - הספירה האמיתית היא מספר ה-pending emails שנשמרו
    const currentCredits = isNewBusiness 
        ? (business?.pending_recipients_to_send?.length || 0)
        : (business?.current_month_recipients_count || 0);
    const savedCredits = business?.saved_recipients_for_next_month || 0;
    const remainingForMonth = Math.max(0, MINIMUM_RECIPIENTS - currentCredits);

    const getMonthEndDate = () => {
        return getPublishingEndDate(business);
    };

    const getDaysRemaining = () => {
        return getPublishingDaysRemaining(business);
    };

    const monthEndDate = getMonthEndDate();
    const daysRemaining = getDaysRemaining();

    // בדיקה אם יש בכלל מייל חסום בתיבות — אם כן, נחסום את כפתור השליחה
    const hasBlockedRecipient = !isNewBusiness && recipients.some(r => {
        const email = r.trim();
        if (!email) return false;
        return isEmailBlocked(email);
    });

    const handleConvertToPromotion = async () => {
        setShowConvertDialog(false);
        setIsLoading(true);
        
        try {
            const currentPromotion = business.promotion_recipients_count || 0;
            const result = await updateBusinessRecipients({
                businessId: business.id,
                updateData: {
                    saved_recipients_for_next_month: 0,
                    promotion_recipients_count: currentPromotion + savedCredits
                }
            });
            const updatedBusiness = result.data.business;
            
            setSuccessMessage(`✅ הומרו ${savedCredits} נמענים שמורים לקידום העסק!`);
            
            if (onPromotionSent) {
                onPromotionSent(updatedBusiness);
            }
        } catch (err) {
            setError('שגיאה בהמרת הנמענים. אנא נסה שוב.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="border border-slate-100 shadow-sm rounded-3xl overflow-hidden bg-white">
            <CardHeader className="border-b border-slate-100 pb-6 bg-slate-50/30">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="bg-teal-50 p-3 rounded-2xl">
                        <Send className="w-6 h-6 text-teal-600" />
                    </div>
                    <div className="flex-1 text-right">
                        <CardTitle className="text-2xl font-black text-slate-900 mb-2">
                            {isNewBusiness ? 'שלב הפרסום הראשוני' : 'מערכת הפרסום והקידום'}
                        </CardTitle>
                        <CardDescription className="text-base text-slate-500 font-medium">
                            {isNewBusiness 
                                ? `הזן ${MINIMUM_RECIPIENTS} כתובות מייל - המערכת שומרת אוטומטית`
                                : 'שלח לאנשי קשר כדי לקדם את העסק'
                            }
                        </CardDescription>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowExplainDialog(true)}
                        className="gap-2 border-teal-200 text-teal-700 hover:bg-teal-50 hover:text-teal-800 font-bold rounded-xl"
                    >
                        <Info className="w-4 h-4" />
                        הסבר
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="space-y-8 p-6 md:p-8">
                {!isNewBusiness && business?.is_active && (
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-6">
                        <Label className="text-sm font-bold text-slate-900 mb-4 block text-right">בחר סוג מייל לשליחה:</Label>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                type="button"
                                onClick={() => setEmailType('promotion')}
                                className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                                    emailType === 'promotion'
                                        ? 'border-teal-500 bg-white shadow-md ring-2 ring-teal-500/20'
                                        : 'border-transparent bg-white hover:border-slate-200 shadow-sm'
                                }`}
                            >
                                <div className="text-center">
                                    <div className="text-3xl mb-3">📢</div>
                                    <div className="font-bold text-slate-900">מייל פרסומי</div>
                                    <div className="text-xs text-slate-500 mt-1">הצג את העסק לאנשי קשר</div>
                                </div>
                            </button>
                            <button
                                type="button"
                                onClick={() => setEmailType('recommendation')}
                                className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                                    emailType === 'recommendation'
                                        ? 'border-yellow-500 bg-white shadow-md ring-2 ring-yellow-500/20'
                                        : 'border-transparent bg-white hover:border-slate-200 shadow-sm'
                                }`}
                            >
                                <div className="text-center">
                                    <div className="text-3xl mb-3">⭐</div>
                                    <div className="font-bold text-slate-900">בקשת המלצה</div>
                                    <div className="text-xs text-slate-500 mt-1">בקש המלצה מלקוחות</div>
                                </div>
                            </button>
                        </div>
                    </div>
                )}
                
                {!isNewBusiness && business && !freeWithoutEmailsEnabled && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-teal-50/50 p-6 rounded-2xl border border-teal-100">
                            <div className="flex items-center gap-2 mb-3 justify-end">
                                <p className="text-sm font-bold text-teal-900">זיכויים החודש</p>
                                <div className="bg-teal-100 p-1.5 rounded-lg">
                                    <CheckCircle className="w-4 h-4 text-teal-600" />
                                </div>
                            </div>
                            <p className="text-4xl font-black text-teal-700 text-right">{currentCredits}</p>
                            {remainingForMonth > 0 && (
                                <p className="text-xs font-medium text-teal-600 mt-2 text-right">חסרים {remainingForMonth} להפעלה</p>
                            )}
                        </div>

                        <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100">
                            <div className="flex items-center gap-2 mb-3 justify-end">
                                <p className="text-sm font-bold text-blue-900">נמענים שמורים</p>
                                <div className="bg-blue-100 p-1.5 rounded-lg">
                                    <Users className="w-4 h-4 text-blue-600" />
                                </div>
                            </div>
                            <p className="text-4xl font-black text-blue-700 text-right">{savedCredits}</p>
                            <p className="text-xs font-medium text-blue-600 mt-2 text-right">לחודש הבא</p>
                        </div>

                        <div className={`p-6 rounded-2xl border ${
                            daysRemaining && daysRemaining <= 7 
                                ? 'bg-red-50/50 border-red-100' 
                                : 'bg-slate-50/50 border-slate-100'
                        }`}>
                            <div className="flex items-center gap-2 mb-3 justify-end">
                                <p className="text-sm font-bold text-slate-900">סיום חודש</p>
                                <div className={`${daysRemaining <= 7 ? 'bg-red-100' : 'bg-slate-200'} p-1.5 rounded-lg`}>
                                    <Calendar className={`w-4 h-4 ${daysRemaining <= 7 ? 'text-red-600' : 'text-slate-600'}`} />
                                </div>
                            </div>
                            {monthEndDate && daysRemaining !== null ? (
                                <>
                                    <p className={`text-4xl font-black text-right ${daysRemaining <= 7 ? 'text-red-600' : 'text-slate-700'}`}>
                                        {daysRemaining}
                                    </p>
                                    <p className="text-xs font-medium text-slate-500 mt-2 text-right">
                                        ימים נותרו
                                    </p>
                                </>
                            ) : (
                                <p className="text-xl font-bold text-slate-400 text-right mt-2">טרם התחיל</p>
                            )}
                        </div>
                    </div>
                )}

                {!isNewBusiness && savedCredits > 0 && (
                    <div className="bg-gradient-to-r from-purple-100 to-blue-100 border-2 border-purple-300 rounded-xl p-4">
                        <div className="flex items-center justify-between">
                            <div className="text-right">
                                <p className="font-semibold text-purple-900">יש לך {savedCredits} נמענים שמורים לחודש הבא</p>
                                <p className="text-sm text-purple-700">תוכל להמיר אותם לקידום העסק שלך עכשיו במקום לשמור</p>
                            </div>
                            <Button
                                onClick={() => setShowConvertDialog(true)}
                                className="bg-purple-600 hover:bg-purple-700 text-white"
                            >
                                <ArrowUpCircle className="w-4 h-4 ml-2" />
                                המר לקידום
                            </Button>
                        </div>
                    </div>
                )}

                {isNewBusiness && (
                    <>
                        <div className="bg-teal-50 border border-teal-100 p-6 rounded-2xl">
                            <div className="flex items-center justify-between mb-4">
                                <div className="text-right">
                                    <p className="text-sm font-bold text-teal-900 mb-1">התקדמות הרישום</p>
                                    <p className="text-3xl font-black text-teal-600">{currentCredits} / {MINIMUM_RECIPIENTS}</p>
                                </div>
                                <div className="text-left">
                                    {currentCredits >= MINIMUM_RECIPIENTS ? (
                                        <div className="flex items-center gap-2 text-green-600 bg-green-100 px-4 py-2 rounded-xl">
                                            <CheckCircle className="w-6 h-6" />
                                            <span className="font-bold text-sm">מוכן לאישור!</span>
                                        </div>
                                    ) : (
                                        <Badge className="bg-teal-100 text-teal-700 hover:bg-teal-200 border-0 px-3 py-1.5 text-sm">
                                            נותרו עוד {MINIMUM_RECIPIENTS - currentCredits}
                                        </Badge>
                                    )}
                                </div>
                            </div>
                            <div className="bg-white rounded-full h-4 overflow-hidden border border-teal-100">
                                <div 
                                    className="bg-teal-500 h-full transition-all duration-700 ease-out rounded-full"
                                    style={{ width: `${Math.min((currentCredits / MINIMUM_RECIPIENTS) * 100, 100)}%` }}
                                />
                            </div>
                        </div>
                        
                        {/* ריבוע מיילים שמורים - מאוחד */}
                        {(getPendingRecipients().length > 0 || getInvalidEmails().length > 0) && currentCredits < MINIMUM_RECIPIENTS && (
                            <div className="border-2 border-slate-200 rounded-xl overflow-hidden">
                                <div className="bg-slate-50 px-4 py-3 flex items-center justify-between border-b border-slate-200">
                                    <div className="flex items-center gap-2">
                                        {currentCredits >= MINIMUM_RECIPIENTS ? (
                                            <span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">הושלם!</span>
                                        ) : (
                                            <span className="text-xs font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">
                                                עוד {MINIMUM_RECIPIENTS - currentCredits} לסיום
                                            </span>
                                        )}
                                    </div>
                                    <h4 className="font-bold text-slate-700 text-sm flex items-center gap-2">
                                        מיילים שנשמרו עד כה ({getPendingRecipients().length + getInvalidEmails().length})
                                        <Users className="w-4 h-4 text-slate-500" />
                                    </h4>
                                </div>
                                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                                    {getPendingRecipients().map((email, index) => (
                                        <div key={`valid-${index}`} className="flex items-center justify-between px-4 py-2 bg-green-50 text-sm">
                                            <span className="text-green-700 text-xs font-semibold flex items-center gap-1">
                                                <CheckCircle className="w-3 h-3" /> תקין
                                            </span>
                                            <span className="text-slate-700 font-medium" style={{ direction: 'ltr', textAlign: 'left' }}>{email}</span>
                                        </div>
                                    ))}
                                    {getInvalidEmails().map((email, index) => (
                                        <div key={`invalid-${index}`} className="flex items-center justify-between px-4 py-2 bg-red-50 text-sm">
                                            <span className="text-red-600 text-xs font-semibold flex items-center gap-1">
                                                <XCircle className="w-3 h-3" /> לא חוקי
                                            </span>
                                            <span className="text-slate-500 font-medium" style={{ direction: 'ltr', textAlign: 'left' }}>{email}</span>
                                        </div>
                                    ))}
                                </div>
                                {getInvalidEmails().length > 0 && (
                                    <div className="bg-red-50 px-4 py-2 border-t border-red-100">
                                        <p className="text-xs text-red-600 text-right">💡 מיילים לא חוקיים לא נספרים — יש להזין כתובות תקינות אחרות במקומם</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}

                <Button
                    onClick={() => setShowEmailPreview(true)}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl h-12 shadow-md hover:shadow-lg transition-all"
                >
                    <Eye className="w-5 h-5 ml-2" />
                    תצוגה מקדימה של המייל {emailType === 'recommendation' ? 'לבקשת המלצה' : 'הפרסומי'}
                </Button>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label className="text-lg font-semibold text-right">
                                כתובות מייל של הנמענים
                            </Label>
                            {isNewBusiness && draftSaved && (
                                <span className="text-xs text-green-600 flex items-center gap-1 font-medium animate-pulse">
                                    <CheckCircle className="w-3 h-3" />
                                    נשמר טיוטה
                                </span>
                            )}
                        </div>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800 text-right">
                            <p className="font-semibold">💡 טיפ: הדבקה מרובה</p>
                            <p>ניתן להעתיק רשימת מיילים מאקסל ולהדביק - כל מייל יתווסף אוטומטית לתיבה נפרדת</p>
                        </div>
                        <GmailRecipientPicker
                            existingEmails={recipients}
                            onPick={handlePickGmailContact}
                            onPickMany={handlePickManyGmailContacts}
                        />
                        {recipients.map((recipient, index) => {
                            const emailStatus = emailStatuses[recipient.trim()];
                            const isDuplicate = isEmailDuplicate(recipient.trim());
                            const isInvalid = isEmailMarkedInvalid(recipient.trim());
                            const recipientName = recipient.trim() ? recipientNames[recipient.trim().toLowerCase()] : null;
                            return (
                                <div key={index} className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 relative">
                                            <Input
                                              type="text"
                                              placeholder="example@email.com"
                                              autoComplete="new-password"
                                               value={recipient}
                                               onChange={(e) => handleRecipientChange(index, e.target.value)}
                                               onPaste={(e) => handlePaste(index, e)}
                                               className={`pr-10 ${
                                                     isDuplicate || isInvalid || (isNewBusiness && isEmailAlreadySaved(recipient.trim())) ? 'border-red-500 bg-red-50' :
                                                     emailStatus === 'delivered' ? 'border-green-500 bg-green-50' :
                                                     emailStatus === 'bounced' ? 'border-red-500 bg-red-50' :
                                                     emailStatus === 'checking' ? 'border-yellow-500 bg-yellow-50' : ''
                                                 }`}
                                                style={{ direction: 'ltr', textAlign: 'left' }}
                                                disabled={isLoading}
                                            />
                                            {emailStatus && !isDuplicate && !isInvalid && (
                                                <div className="absolute left-2 top-1/2 -translate-y-1/2">
                                                    {emailStatus === 'delivered' && <CheckCircle className="w-5 h-5 text-green-600" />}
                                                    {emailStatus === 'bounced' && <XCircle className="w-5 h-5 text-red-600" />}
                                                    {emailStatus === 'checking' && <Clock className="w-5 h-5 text-yellow-600 animate-pulse" />}
                                                </div>
                                            )}
                                        </div>
                                        {recipientName && (
                                            <span className="flex items-center gap-1 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-md px-2 py-1 whitespace-nowrap max-w-[40%] truncate" title={recipientName}>
                                                <User className="w-3 h-3 flex-shrink-0" />
                                                <span className="truncate">{recipientName}</span>
                                            </span>
                                        )}
                                        {recipients.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => removeRecipient(index)}
                                                disabled={isLoading}
                                            >
                                                <Trash2 className="w-4 h-4 text-red-500" />
                                            </Button>
                                        )}
                                    </div>
                                    {isDuplicate && recipient.trim() && (
                                        <p className="text-red-600 text-xs flex items-center gap-1 font-semibold">
                                            <AlertCircle className="w-3 h-3" />
                                            {isEmailMarkedInvalid(recipient.trim())
                                                ? 'כתובת זו כבר קיימת ברשימת הכתובות הפסולות — לא ניתן לשלוח אליה'
                                                : 'נמען זה כבר נמצא ברשימה השמורה — לא ניתן להוסיף אותו שוב'
                                            }
                                        </p>
                                    )}
                                    {isInvalid && recipient.trim() && !isDuplicate && (
                                        <p className="text-red-600 text-xs flex items-center gap-1 font-semibold">
                                            <XCircle className="w-3 h-3" />
                                            כתובת מייל זו אינה חוקית ונמצאת ברשימת הכתובות הפסולות — לא ניתן לשלוח אליה
                                        </p>
                                    )}
                                    {!isDuplicate && !isInvalid && recipient.trim() && (() => {
                                        const trimmedEmail = recipient.trim().toLowerCase();
                                        const alreadySaved = isNewBusiness && isEmailAlreadySaved(trimmedEmail);
                                        const blocked = isEmailBlocked(trimmedEmail);
                                        if (alreadySaved) {
                                            return (
                                                <div className="bg-red-50 border border-red-200 rounded-lg p-2.5 mt-1 flex items-center gap-2">
                                                    <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                                                    <p className="text-red-700 text-xs font-semibold text-right">
                                                        כתובת מייל זו כבר נשמרה ברשימה — לא ניתן להוסיפה שוב
                                                    </p>
                                                </div>
                                            );
                                        }
                                        if (blocked) {
                                            const blockedUntil = getBlockedUntilDate(trimmedEmail);
                                            const daysLeft = differenceInDays(blockedUntil, new Date());
                                            const weeksLeft = Math.ceil(daysLeft / 7);
                                            const timeText = daysLeft <= 14 ? `${daysLeft} ימים` : `כ-${weeksLeft} שבועות`;
                                            return (
                                                <div className="bg-orange-50 border border-orange-300 rounded-lg p-2.5 mt-1 flex items-center gap-2">
                                                    <Clock className="w-4 h-4 text-orange-600 flex-shrink-0" />
                                                    <p className="text-orange-800 text-xs font-bold text-right">
                                                        ⚠️ כתובת זו כבר קיבלה פרסום ב-3 החודשים האחרונים — לא ניתן לשלוח אליה כעת. נותרו {timeText} (עד {format(blockedUntil, 'd/M/yyyy')})
                                                    </p>
                                                </div>
                                            );
                                        }
                                        return null;
                                    })()}
                                </div>
                            );
                        })}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addRecipient}
                            disabled={isLoading}
                            className="w-full"
                        >
                            <Plus className="w-4 h-4 ml-2" />
                            הוסף נמען
                        </Button>

                        {/* קופון הטבה */}
                        {isNewBusiness && (
                            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
                                <div className="flex items-center gap-2 mb-3 justify-end">
                                    <p className="text-sm font-bold text-amber-900">יש לך קופון? הזן כאן לקבלת 2 שבועות פרסום בונוס</p>
                                    <div className="bg-amber-100 p-1.5 rounded-lg">
                                        <Tag className="w-4 h-4 text-amber-600" />
                                    </div>
                                </div>
                                {couponApplied ? (
                                    <div className="flex items-center justify-end gap-2 bg-green-100 border border-green-300 rounded-xl p-3">
                                        <span className="text-green-800 font-bold text-sm">✅ קופון הופעל! +14 ימי פרסום בונוס</span>
                                        <CheckCircle className="w-5 h-5 text-green-600" />
                                    </div>
                                ) : (
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            onClick={() => {
                                                if (couponCode.trim().toUpperCase() === COUPON_CODE) {
                                                    setCouponApplied(true);
                                                    setCouponError('');
                                                } else {
                                                    setCouponError('קוד קופון שגוי');
                                                }
                                            }}
                                            className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-5 rounded-xl flex-shrink-0"
                                        >
                                            הפעל
                                        </Button>
                                        <div className="flex-1">
                                            <Input
                                                type="text"
                                                placeholder="הזן קוד קופון"
                                                value={couponCode}
                                                onChange={(e) => { setCouponCode(e.target.value); setCouponError(''); }}
                                                autoComplete="new-password"
                                                className={`text-center tracking-widest font-bold uppercase text-xs md:text-base ${couponError ? 'border-red-400 bg-red-50' : 'border-amber-200'}`}
                                            />
                                            {couponError && <p className="text-red-600 text-xs mt-1 text-right font-medium">{couponError}</p>}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {isLoading && sendingProgress.total > 0 && (
                        <div className="space-y-2 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-purple-600">{sendingProgress.current}/{sendingProgress.total}</span>
                                <span className="font-semibold text-purple-800">{sendingProgress.phase}</span>
                            </div>
                            <Progress value={(sendingProgress.current / sendingProgress.total) * 100} className="h-2" />
                            <p className="text-xs text-purple-600 text-center">אנא המתן - התהליך כולל תהליך שמירה ואימות של כל מייל</p>
                        </div>
                    )}

                    {!isNewBusiness && !business.is_active && (
                        <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-4 text-right">
                            <div className="flex items-center gap-2 mb-2">
                                <AlertCircle className="w-5 h-5 text-orange-600" />
                                <h4 className="font-semibold text-orange-900">העסק ממתין לאישור מנהל</h4>
                            </div>
                            <p className="text-orange-800 text-sm">
                                לא ניתן לשלוח מיילים פרסומיים כרגע. שליחת המיילים תתאפשר רק לאחר שהמנהל יאשר את העסק והוא יעלה לאתר.
                            </p>

                        </div>
                    )}

                    {gmailNotConnected && (
                        <div className="bg-red-50 border-2 border-red-300 rounded-lg p-4 text-right space-y-3">
                            <div className="flex items-start gap-3">
                                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                                <div className="flex-1">
                                    <h4 className="font-bold text-red-900 mb-1">חשבון ה-Gmail שלך אינו מחובר</h4>
                                    <p className="text-red-800 text-sm leading-relaxed">
                                        המיילים נשלחים מכתובת ה-Gmail האישית שלך, ולכן נדרש לחבר אותה פעם אחת לפני השליחה.
                                        חבר את החשבון בלחיצה על הכפתור למטה ולאחר מכן לחץ שוב על "שלח פרסום" — הכתובות שהזנת נשמרו.
                                    </p>
                                </div>
                            </div>
                            <GmailConnectButton />
                        </div>
                    )}

                    {hasBlockedRecipient && (
                        <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-4 flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                            <p className="text-orange-800 font-semibold text-right text-sm">
                                לא ניתן לשלוח — אחת או יותר מהכתובות שהזנת כבר קיבלה פרסום ב-3 החודשים האחרונים. הסר/החלף אותן כדי להמשיך.
                            </p>
                        </div>
                    )}

                    <Button
                        type="submit"
                        disabled={isLoading || (!isNewBusiness && !business.is_active) || hasBlockedRecipient}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-6 text-lg rounded-xl shadow-lg shadow-slate-900/20 transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:transform-none"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="animate-spin ml-2" />
                                {isNewBusiness ? 'שומר כתובות...' : 'שולח ומאמת מיילים...'}
                            </>
                        ) : (
                            <>
                                <Send className="w-5 h-5 ml-2" />
                                {isNewBusiness ? 'שמור כתובות' : 'שלח פרסום'}
                            </>
                        )}
                    </Button>

                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                            <div className="flex-1 text-right">
                                <p className="text-red-800 font-semibold mb-1">שגיאות בטופס:</p>
                                <pre className="text-sm text-red-700 whitespace-pre-wrap font-sans">{error}</pre>
                            </div>
                        </div>
                    )}

                    {successMessage && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                            <p className="text-green-800 font-semibold text-right">{successMessage}</p>
                        </div>
                    )}
                </form>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800 text-right">
                    <p className="font-semibold mb-2">🔒 פרטיות מובטחת</p>
                    <p>כתובות המייל נשמרות באופן מוצפן ולא יהיו גלויות לאף אחד. הן משמשות רק למניעת שליחה חוזרת לאותו נמען תוך {MONTHS_TO_BLOCK} חודשים.</p>
                </div>

                {getRecipientsHistory().length > 0 && !isNewBusiness && (
                    <div className="border-t pt-4">
                        <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2 justify-end">
                            נמענים שכבר נשלחו ({getRecipientsHistory().length})
                            <TrendingUp className="w-5 h-5" />
                        </h4>
                        <div className="max-h-40 overflow-y-auto space-y-1">
                            {getRecipientsHistory().slice(-10).reverse().map((item, index) => (
                                <div key={index} className="flex justify-between items-center text-sm bg-gray-50 p-2 rounded">
                                    <span className="text-gray-700" style={{ direction: 'ltr', textAlign: 'left' }}>{item.email}</span>
                                    <Badge variant="outline" className="text-xs">
                                        {format(new Date(item.sent_date), 'd MMM yyyy', { locale: he })}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                        {getRecipientsHistory().length > 10 && (
                            <p className="text-xs text-gray-500 mt-2 text-right">מציג 10 אחרונים מתוך {getRecipientsHistory().length}</p>
                        )}
                    </div>
                )}

                <AlertDialog open={showChoiceDialog} onOpenChange={setShowChoiceDialog}>
                    <AlertDialogContent dir="rtl">
                        <AlertDialogHeader>
                            <AlertDialogTitle>יש לך {extraRecipientsChoice?.extraCount} נמענים נוספים!</AlertDialogTitle>
                            <AlertDialogDescription className="space-y-3">
                                <p>שלחת {extraRecipientsChoice?.validEmails.length} נמענים. {extraRecipientsChoice?.creditsFromThisBatch} נחשבים לזיכוי הרגיל.</p>
                                <p className="font-semibold">מה תרצה לעשות עם {extraRecipientsChoice?.extraCount} הנמענים הנוספים?</p>
                                
                                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm">
                                    <p className="font-semibold text-purple-900">🚀 אפשרות 1: שימוש מיידי לקידום</p>
                                    <p className="text-purple-800">העסק שלך יקבל דירוג גבוה יותר באתר ויוצג בראש הרשימה</p>
                                </div>
                                
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
                                    <p className="font-semibold text-blue-900">💾 אפשרות 2: שמירה לחודש הבא</p>
                                    <p className="text-blue-800">הנמענים יישמרו ותוכל להשתמש בהם בחודש הבא במקום לשלוח חדשים</p>
                                </div>
                                
                                <p className="text-xs text-gray-600">⚠️ לאחר הבחירה לא ניתן לשנות את ההחלטה</p>
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                            <AlertDialogCancel onClick={() => setShowChoiceDialog(false)}>
                                ביטול
                            </AlertDialogCancel>
                            <AlertDialogAction
                                onClick={() => handleChoiceConfirm('save_for_next')}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                שמור לחודש הבא
                            </AlertDialogAction>
                            <AlertDialogAction
                                onClick={() => handleChoiceConfirm('use_now')}
                                className="bg-purple-600 hover:bg-purple-700"
                            >
                                השתמש עכשיו לקידום
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
                
                <EmailPreview 
                    isOpen={showEmailPreview}
                    onClose={() => setShowEmailPreview(false)}
                    user={user}
                    business={business}
                    emailType={emailType}
                    linkUrlOverride={linkUrlOverride}
                />

                <EmailExplainDialog
                    isOpen={showExplainDialog}
                    onClose={() => setShowExplainDialog(false)}
                />

                {/* דיאלוג התקדמות לעסק חדש */}
                <Dialog open={showProgressDialog} onOpenChange={(open) => {
                    setShowProgressDialog(open);
                    if (!open) {
                        setSuccessMessage('');
                    }
                }}>
                    <DialogContent dir="rtl" className="max-w-lg">
                        <DialogHeader>
                            <div className="flex items-center justify-center mb-4">
                                <div className={`rounded-full p-4 ${progressDialogData?.isComplete ? 'bg-green-100' : 'bg-blue-100'}`}>
                                    {progressDialogData?.isComplete ? (
                                        <CheckCircle className="w-12 h-12 text-green-600" />
                                    ) : (
                                        <Info className="w-12 h-12 text-blue-600" />
                                    )}
                                </div>
                            </div>
                            <DialogTitle className="text-2xl text-center font-bold">
                                {progressDialogData?.isComplete ? '🎉 מעולה! הגעת ל-7 מיילים' : '✅ המיילים נשמרו בהצלחה'}
                            </DialogTitle>
                            <DialogDescription className="text-center text-base">
                                <div className="space-y-4 mt-4">
                                    {/* סיכום השמירה */}
                                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-300 rounded-lg p-4">
                                        <h4 className="font-bold text-purple-900 mb-3 text-lg">📊 סיכום השמירה</h4>
                                        <div className="grid grid-cols-2 gap-4 text-right">
                                            <div className="bg-white/70 rounded-lg p-3 border border-purple-200">
                                                <p className="text-sm text-purple-700 mb-1">נשמרו כעת</p>
                                                <p className="text-3xl font-bold text-purple-900">{progressDialogData?.savedCount}</p>
                                                <p className="text-xs text-purple-600">מיילים תקינים</p>
                                            </div>
                                            <div className="bg-white/70 rounded-lg p-3 border border-purple-200">
                                                <p className="text-sm text-purple-700 mb-1">סה"כ שמורים</p>
                                                <p className="text-3xl font-bold text-purple-900">{progressDialogData?.totalSaved}</p>
                                                <p className="text-xs text-purple-600">מתוך {MINIMUM_RECIPIENTS} נדרשים</p>
                                            </div>
                                        </div>
                                        {progressDialogData?.invalidCount > 0 && (
                                            <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-2">
                                                <p className="text-sm text-red-800 font-semibold">
                                                    ⚠️ {progressDialogData.invalidCount} מיילים נפסלו (כתובות לא תקינות)
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* סטטוס התקדמות */}
                                    {progressDialogData?.isComplete ? (
                                        <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4 text-right">
                                            <h4 className="font-bold text-green-900 mb-3 flex items-center gap-2 justify-end text-lg">
                                                <span>מה הלאה?</span>
                                                <CheckCircle className="w-5 h-5" />
                                            </h4>
                                            <ul className="space-y-2 text-green-800">
                                                <li className="flex items-start gap-2">
                                                    <span className="text-lg">⏳</span>
                                                    <span className="font-semibold">העסק שלך <strong>ממתין לאישור מנהל</strong></span>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-lg">📧</span>
                                                    <span>המיילים יישלחו <strong>אוטומטית לאחר האישור</strong></span>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-lg">📩</span>
                                                    <span>תקבל מייל עדכון כשהעסק יאושר</span>
                                                </li>
                                                <li className="flex items-start gap-2">
                                                    <span className="text-lg">🌐</span>
                                                    <span>העסק יוצג באתר מיד לאחר האישור</span>
                                                </li>
                                            </ul>
                                        </div>
                                    ) : (
                                        <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4 text-right">
                                            <h4 className="font-bold text-blue-900 mb-3 text-lg">📝 איפה אתה אוחז?</h4>
                                            <div className="bg-white/70 rounded-lg p-4 mb-3">
                                                <p className="text-blue-800 text-lg mb-2">
                                                    שמרת <span className="text-2xl font-bold text-blue-900">{progressDialogData?.totalSaved}</span> מיילים
                                                </p>
                                                <div className="w-full bg-blue-200 rounded-full h-3 mt-2">
                                                    <div 
                                                        className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all"
                                                        style={{ width: `${(progressDialogData?.totalSaved / MINIMUM_RECIPIENTS) * 100}%` }}
                                                    />
                                                </div>
                                            </div>
                                            <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-3">
                                                <p className="text-yellow-900 font-bold text-lg">
                                                    ⚠️ נותרו עוד <span className="text-2xl">{progressDialogData?.remaining}</span> מיילים להשלמת הרישום
                                                </p>
                                                <p className="text-yellow-800 text-sm mt-2">
                                                    המשך להזין כתובות מייל - ההתקדמות שלך נשמרת אוטומטית
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </DialogDescription>
                        </DialogHeader>
                        <div className="flex justify-center mt-6">
                            <Button 
                                onClick={() => {
                                    setShowProgressDialog(false);
                                    setSuccessMessage('');
                                }}
                                className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-2 text-lg font-bold"
                            >
                                הבנתי, תודה!
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>

                <AlertDialog open={showConvertDialog} onOpenChange={setShowConvertDialog}>
                    <AlertDialogContent dir="rtl">
                        <AlertDialogHeader>
                            <AlertDialogTitle>המרת נמענים שמורים לקידום</AlertDialogTitle>
                            <AlertDialogDescription className="space-y-3">
                                <p>יש לך <strong>{savedCredits}</strong> נמענים שמורים לחודש הבא.</p>
                                <p>האם אתה רוצה להמיר אותם לנקודות קידום שיעזרו לקדם את העסק שלך עכשיו?</p>
                                
                                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm">
                                    <p className="font-semibold text-purple-900">🚀 מה זה אומר?</p>
                                    <p className="text-purple-800">העסק שלך יקבל דירוג גבוה יותר באתר ויוצג בראש הרשימה</p>
                                </div>
                                
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm">
                                    <p className="font-semibold text-yellow-900">⚠️ שים לב</p>
                                    <p className="text-yellow-800">לאחר ההמרה, הנמענים השמורים ינוצלו לקידום ולא יהיו זמינים לחודש הבא</p>
                                </div>
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                            <AlertDialogCancel>ביטול</AlertDialogCancel>
                            <AlertDialogAction
                                onClick={handleConvertToPromotion}
                                className="bg-purple-600 hover:bg-purple-700"
                            >
                                המר לקידום
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardContent>
        </Card>
    );
}