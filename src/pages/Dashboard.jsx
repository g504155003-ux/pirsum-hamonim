import { coverOf } from '@/lib/topicCovers';
import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import BusinessRankingBoard from '@/components/BusinessRankingBoard';
import PendingRecommendations from '@/components/PendingRecommendations';
import GmailConnectButton from '@/components/dashboard/GmailConnectButton';
import { getGmailPromotionSetting } from '@/functions/getGmailPromotionSetting';
import BusinessExpandedView from '@/components/dashboard/BusinessExpandedView';
import { AlertCircle, Plus, Building, AlertTriangle, Trash2, ChevronDown, ArrowRight, Loader2, Bot, PlayCircle, Gift, MessageCircle, PhoneCall, Pencil } from 'lucide-react';
import HelpRequestDialog from '@/components/HelpRequestDialog';
import { differenceInDays } from 'date-fns';
import { getBusinessMonthEnd } from '@/lib/businessSubscriptionUtils';
import { createLandingPageFullUrl } from '@/lib/landingPageSlug';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

import BusinessForm from '@/components/BusinessForm';
import PromotionSender from '@/components/PromotionSender';
import PromotionTargetSelector from '@/components/dashboard/PromotionTargetSelector';
import NewBusinessWizard from '@/components/NewBusinessWizard';
import AiBusinessWizard from '@/components/dashboard/AiBusinessWizard';
import MyPreferences from '@/components/dashboard/MyPreferences';

const StatusBadge = ({ business }) => {
    // עסק שטרם אושר
    if (!business.is_active) {
        const currentCredits = business.current_month_recipients_count || 0;
        
        if (currentCredits >= 7) {
            return (
                <div className="flex items-center gap-2 bg-blue-600 text-white border border-blue-700 px-4 py-1.5 rounded-full text-sm font-bold shadow-md shadow-blue-300">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                    ⏳ ממתין לאישור מנהל
                </div>
            );
        }
        
        return (
            <div className="flex items-center gap-2 text-orange-600 border border-orange-200 px-3 py-1 rounded-full text-sm">
                <span className="w-2 h-2 bg-orange-600 rounded-full"></span>
                {currentCredits > 0 ? `עוד ${7 - currentCredits} נקודות` : 'ממתין לפרסום'}
            </div>
        );
    }

    // עסק מאושר — שימוש בלוגיקה המאוחדת (זהה ללוח הניהול)
    const monthEnd = getBusinessMonthEnd(business);
    if (!monthEnd) {
        return (
            <div className="flex items-center gap-2 text-yellow-600 border border-yellow-200 px-3 py-1 rounded-full text-sm">
                <span className="w-2 h-2 bg-yellow-600 rounded-full"></span>
                טרם פורסם
            </div>
        );
    }

    const daysRemaining = differenceInDays(monthEnd, new Date());

    if (daysRemaining <= 0) {
        return (
            <div className="flex items-center gap-2 text-red-600 border border-red-200 px-3 py-1 rounded-full text-sm">
                <span className="w-2 h-2 bg-red-600 rounded-full"></span>
                פג תוקפו
            </div>
        );
    }

    if (daysRemaining <= 7) {
        return (
            <div className="flex items-center gap-2 text-yellow-600 border border-yellow-200 px-3 py-1 rounded-full text-sm">
                <span className="w-2 h-2 bg-yellow-600 rounded-full animate-pulse"></span>
                {daysRemaining} ימים
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2 text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full text-sm font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
            </span>
            פעיל ({daysRemaining} ימים)
        </div>
    );
};

export default function Dashboard() {
    const queryClient = useQueryClient();
    const urlParams = new URLSearchParams(window.location.search);
    const urlAction = urlParams.get('action');
    const urlStep = urlParams.get('step');
    const continueDraft = urlAction === 'continue-draft';
    const initialWizardStep = continueDraft && urlStep ? parseFloat(urlStep) : null;
    const [showNewBusinessWizard, setShowNewBusinessWizard] = useState(urlAction === 'new' || continueDraft);
    const [showAiWizard, setShowAiWizard] = useState(false);
    // the header's "add business" link may be clicked while already on the dashboard: open the flow then too
    const location = useLocation();
    useEffect(() => {
        if (new URLSearchParams(location.search).get('action') === 'new') {
            setShowAiWizard(false);
            setShowNewBusinessWizard(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [location.search, location.key]);
    const [showHelpRequest, setShowHelpRequest] = useState(false);
    const [editingBusiness, setEditingBusiness] = useState(null);
    const [promotingBusiness, setPromotingBusiness] = useState(null);
    const [sendTarget, setSendTarget] = useState(null);
    // איתות לפתיחה מחדש של חלון בחירת אופן השליחה (מייל / WhatsApp) בעסק המדובר
    const [sendMethodSignal, setSendMethodSignal] = useState(0);
    const [expandedBusinesses, setExpandedBusinesses] = useState({});

    const { data: user, isLoading: isUserLoading, error: userError } = useQuery({
        queryKey: ['currentUser'],
        queryFn: () => base44.auth.me(),
        retry: false,
        staleTime: 1000 * 60 * 5, // user session stable for 5 min
    });

    const { data: userBusinessesData, isLoading: isBusinessesLoading, refetch: refetchBusinesses } = useQuery({
        queryKey: ['userBusinesses'],
        queryFn: async () => {
            const { data } = await base44.functions.invoke('getUserBusinessesLight');
            return data ?? [];
        },
        enabled: !!user,
        staleTime: 0, // תמיד טען מחדש — מבטיח שינויים של מנהל יופיעו מיידית
        refetchOnWindowFocus: true,
        placeholderData: (prev) => prev, // שמור data קודמת בזמן refetch
        retry: 2,
    });

    const { data: systemSettings, isLoading: isSettingsLoading } = useQuery({
        queryKey: ['allSystemSettings'],
        queryFn: async () => {
            const keys = ['enable_ai_onboarding', 'enable_payment_plan', 'enable_free_without_emails'];
            const results = await Promise.all(keys.map(key => base44.entities.SystemSetting.filter({ key }).catch(() => [])));
            // use_gmail_for_promotion נקרא דרך backend function (עוקף RLS) כדי שכל משתמש יקבל תשובה זהה למנהל
            let gmailPromotionEnabled = false;
            try {
                const res = await getGmailPromotionSetting({});
                gmailPromotionEnabled = res?.data?.is_enabled === true;
            } catch (_) { gmailPromotionEnabled = false; }
            return {
                ai_onboarding: results[0]?.[0],
                payment_plan: results[1]?.[0],
                gmail_promotion: { is_enabled: gmailPromotionEnabled },
                free_without_emails: results[2]?.[0],
            };
        },
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: true,
    });

    const aiOnboardingEnabled = systemSettings ? systemSettings.ai_onboarding?.is_enabled !== false : null;
    const gmailForPromotionEnabled = systemSettings?.gmail_promotion?.is_enabled === true;
    const paymentEnabled = systemSettings?.payment_plan?.is_enabled === true;
    // פרסום חינמי ללא שליחת מיילים פעיל תמיד — המתג בהגדרות המערכת הוא תצוגה בלבד ואינו משפיע על הלוגיקה
    const freeWithoutEmailsEnabled = true;

    // Guard מאוחד: ממתין עד שכל הנתונים (משתמש, עסקים, הגדרות) הגיעו.
    // משתמשים ב-|| כי ב-React Query v5 יש חלון זמן שבו isBusinessesLoading=false
    // אבל הנתונים עדיין undefined (השאילתא זה עתה הופעלה ועדיין ב-idle).
    const isLoading = isUserLoading || (!!user && (userBusinessesData === undefined || systemSettings === undefined));
    const error = userError ? 'authentication_required' : '';

    const businessesArray = Array.isArray(userBusinessesData) ? userBusinessesData : [];
    // טיוטה = עסק שהמשתמש התחיל למלא ושמר (לחץ "שמור והמשך") אך טרם השלים.
    // מוחרגות: טיוטות אוטומטיות שנוצרו בשדה השם (is_draft: true).
    // טיוטה = עסק שטרם הוגש (is_draft) ולא פעיל — עסקים פעילים/ממתינים לא יופיעו בטיוטות
    const draftBusiness = businessesArray.find(b => b.is_draft === true && !b.is_active) || null;
    const businesses = businessesArray.filter(b => !b.is_draft || b.is_active);

    useEffect(() => {
        if (!isLoading && !error && businessesArray.length === 0) {
            // Don't auto-open wizard anymore, let user choose between AI and manual
            // setShowNewBusinessWizard(true);
        }
    }, [isLoading, error, businessesArray.length]);

    const handleBusinessSaved = (savedBusiness) => {
        queryClient.invalidateQueries({ queryKey: ['userBusinesses'] });
        if (savedBusiness?.id) {
            queryClient.invalidateQueries({ queryKey: ['business', savedBusiness.id] });
        }
        setShowNewBusinessWizard(false);
        setShowAiWizard(false);
    };

    const handleDeactivateBusiness = async (businessId) => {
        try {
            await base44.functions.invoke('updateOwnBusiness', {
                businessId,
                data: { is_active: false, current_month_start_date: null }
            });
            queryClient.invalidateQueries({ queryKey: ['userBusinesses'] });
        } catch (error) {
            console.error("Failed to deactivate business:", error);
            alert("שגיאה בהסרת העסק מהפרסום.");
        }
    };

    const handleDeleteBusiness = async (businessId) => {
        // בדיקת בטיחות: מוחקים רק אם זו טיוטה (is_draft) ולא עסק פעיל
        const targetBusiness = businessesArray.find(b => b.id === businessId);
        if (!targetBusiness || targetBusiness.is_active) {
            alert("שגיאה: לא ניתן למחוק עסק פעיל.");
            return;
        }
        try {
            await base44.entities.Business.delete(businessId);
            queryClient.invalidateQueries({ queryKey: ['userBusinesses'] });
        } catch (error) {
            console.error("Failed to delete business:", error);
            alert("שגיאה במחיקת העסק.");
        }
    };
    
    // Skeleton Loader
    if (isLoading) {
        return (
            <div className="min-h-screen bg-white pb-12">
                <div className="container mx-auto px-4 py-8 md:py-12 space-y-12">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-8 border-b border-slate-100">
                        <div className="space-y-4">
                            <div className="h-10 w-64 bg-slate-100 rounded-lg animate-pulse"></div>
                            <div className="h-6 w-48 bg-slate-50 rounded-lg animate-pulse"></div>
                        </div>
                        <div className="h-12 w-40 bg-slate-100 rounded-xl animate-pulse"></div>
                    </div>
                    <div className="grid gap-6">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-32 bg-slate-50 rounded-3xl animate-pulse border border-slate-100"></div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (error === 'authentication_required') {
        return (
            <div className="container mx-auto py-20 text-center">
                 <AlertCircle className="h-12 w-12 mx-auto text-slate-300" />
                <p className="mt-4 text-2xl font-light text-slate-800">נדרשת התחברות</p>
                <p className="mt-2 text-slate-500">כדי לגשת ללוח הבקרה ולפרסם עסק, עליך להתחבר תחילה.</p>
                <button onClick={() => base44.auth.redirectToLogin(window.location.href)} className="mt-8 px-8 py-3 text-lg bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-all">
                    התחברות / הרשמה
                </button>
            </div>
        );
    }
    
    if (!user) {
        base44.auth.redirectToLogin(window.location.href);
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-teal-600 mx-auto mb-4" />
                    <p className="text-slate-500">מעביר לדף ההתחברות...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white pb-12">
            <HelpRequestDialog open={showHelpRequest} onOpenChange={setShowHelpRequest} user={user} />
            <div className="container mx-auto px-4 py-8 md:py-12 space-y-12">
                <div className="ds-root relative isolate flex flex-col gap-6 overflow-hidden rounded-[28px] border border-[rgba(251,196,3,0.45)] bg-[#fef3cd] p-6 md:p-8">
                    <div aria-hidden className="absolute -left-20 -top-24 -z-10 h-64 w-64 rounded-full bg-white/40" />
                    {/* Top row: Title + Buttons */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex-shrink-0">
                            <h1 className="relative inline-flex items-center gap-3 text-4xl font-black tracking-tight text-[var(--ds-blue)] md:text-5xl">
                                לוח הבקרה
                                <span aria-hidden className="ds-dot ds-dot--pulse" />
                            </h1>
                            <p className="mt-2 text-lg font-medium text-[var(--ds-ink-subtle)]">ניהול העסקים והפרסומים שלך</p>
                        </div>

                        {/* help while adding a business (was a box inside the wizard) */}
                        {showNewBusinessWizard && (
                            <div className="flex flex-col gap-3 rounded-[20px] bg-white px-5 py-4 shadow-[0_6px_20px_rgba(17,69,122,0.08)] sm:max-w-[420px]">
                                <div>
                                    <div className="text-[15px] font-black text-[var(--ds-blue)]">נתקעתם בהרשמה?</div>
                                    <div className="mt-0.5 text-[13px] leading-snug text-[var(--ds-ink-subtle)]">אנחנו כאן. מענה מיידי בוואטסאפ, או שיחה חוזרת בזמן שנוח לכם.</div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <a
                                        href={`https://wa.me/972535220700?text=${encodeURIComponent('אני מנסה להירשם אני צריך עזרה')}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--ds-green)] px-4 text-[14px] font-bold text-white transition-colors hover:bg-[#45a821]"
                                    >
                                        <MessageCircle className="h-4 w-4" />
                                        וואטסאפ
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setShowHelpRequest(true)}
                                        className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--ds-border-soft)] bg-white px-4 text-[14px] font-bold text-[var(--ds-blue)] transition-colors hover:border-[var(--ds-blue)]"
                                    >
                                        <PhoneCall className="h-4 w-4" />
                                        שיחה חוזרת
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Add business buttons */}
                        {!showNewBusinessWizard && !showAiWizard && (businesses.length > 0 || draftBusiness) && (
                            <div className="flex gap-2 flex-shrink-0 flex-wrap">
                                {aiOnboardingEnabled && user?.role === 'admin' ? (
                                    <>
                                        <Button onClick={() => setShowAiWizard(true)} className="ds-btn-clouds h-auto rounded-[var(--ds-r-sm)] bg-[var(--ds-blue)] px-6 py-3 text-base font-bold text-white hover:bg-[var(--ds-blue)]">
                                            <Bot className="w-5 h-5 ml-2" />
                                            <span>הוסף עם נציג AI</span>
                                        </Button>
                                        <Button onClick={() => setShowNewBusinessWizard(true)} className="ds-btn-clouds h-auto rounded-[var(--ds-r-sm)] bg-[var(--ds-blue)] px-6 py-3 text-base font-bold text-white hover:bg-[var(--ds-blue)]">
                                            <Plus className="w-5 h-5 ml-2" />
                                            <span>הוסף עסק בחינם !</span>
                                        </Button>
                                    </>
                                ) : (
                                    <Button onClick={() => setShowNewBusinessWizard(true)} className="ds-btn-clouds h-auto rounded-[var(--ds-r-sm)] bg-[var(--ds-blue)] px-6 py-3 text-base font-bold text-white hover:bg-[var(--ds-blue)]">
                                        <Plus className="w-5 h-5 ml-2" />
                                        <span>הוספת עסק חדש</span>
                                    </Button>
                                )}
                                <Button asChild variant="outline" className="h-auto rounded-[var(--ds-r-sm)] border-0 bg-white px-6 py-3 text-base font-bold text-[var(--ds-blue)] shadow-[0_4px_14px_rgba(17,69,122,0.08)] hover:bg-white hover:text-[var(--ds-blue)] ds-btn-clouds ds-btn-clouds--white">
                                    <Link to="/VideoGuide">
                                        <PlayCircle className="w-5 h-5 ml-2" />
                                        עמוד ההדרכות
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Banner - full width below title */}
                    {!showNewBusinessWizard && !showAiWizard && (
                        <Link to={createPageUrl("Dashboard")} className="group flex w-full items-center gap-4 rounded-[20px] bg-white px-5 py-4 shadow-[0_6px_20px_rgba(17,69,122,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(17,69,122,0.12)] md:gap-5 md:px-6">
                            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--ds-yellow)] text-[var(--ds-blue)] transition-transform duration-300 group-hover:scale-105 md:h-14 md:w-14">
                                <Gift className="h-6 w-6 md:h-7 md:w-7" strokeWidth={2.4} />
                                <span aria-hidden className="absolute -left-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-[var(--ds-green)]" />
                            </div>
                            <div className="flex-1 text-right">
                                <div className="mb-1 flex flex-wrap items-center gap-2">
                                    <span className="text-base font-black text-[var(--ds-blue)] md:text-[17px]">בעל עסק? הצטרף אלינו!</span>
                                    <span className="rounded-full bg-[#fef3cd] px-2.5 py-0.5 text-xs font-black text-[var(--ds-blue)] ring-1 ring-[var(--ds-yellow)]">מבצע השקה</span>
                                </div>
                                <p className="text-sm text-[var(--ds-ink-subtle)]">
                                    <span className="font-bold text-[var(--ds-blue)]">3 חודשים חינם!</span>
                                    <span> · ללא התחייבות להמשיך</span>
                                </p>
                                <p className="mt-1 text-sm font-semibold text-[#3a9a19]">
                                    ואח"כ רק ב־228 ₪ לשנה (₪19×12) במקום 276 ₪ לשנה
                                </p>
                            </div>
                            <span aria-hidden className="hidden text-xl font-black text-[var(--ds-blue)] transition-transform group-hover:-translate-x-1 md:block">←</span>
                        </Link>
                    )}
                </div>
                
                {user && !showNewBusinessWizard && !showAiWizard && (
                    <PendingRecommendations userEmail={user.email} />
                )}

                {user && !showNewBusinessWizard && !showAiWizard && <MyPreferences user={user} />}

                {businesses.length === 0 && !draftBusiness && !showNewBusinessWizard && !showAiWizard && (
                    <div className="bg-slate-50 rounded-3xl p-8 md:p-12 text-center border-2 border-dashed border-slate-200 flex flex-col items-center justify-center space-y-6">
                        <div className="bg-white p-4 rounded-full shadow-sm">
                            <Building className="w-12 h-12 text-slate-300" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-900">אין עדיין עסקים</h2>
                            <p className="text-slate-500 mt-2 max-w-md mx-auto">נראה שעדיין לא הוספת עסק. זה הזמן להצטרף למהפכת הפרסום!</p>
                        </div>
                        <div className="flex flex-col md:flex-row gap-4 w-full max-w-md">
                             {aiOnboardingEnabled && user?.role === 'admin' ? (
                                 <>
                                     <Button onClick={() => setShowAiWizard(true)} className="flex-1 h-14 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-lg shadow-teal-600/20 text-lg font-bold">
                                         <Bot className="w-6 h-6 ml-2" />
                                         <span>הוסף עם נציג AI</span>
                                     </Button>
                                     <Button onClick={() => setShowNewBusinessWizard(true)} className="flex-1 h-14 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-lg shadow-teal-600/20 text-lg font-bold">
                                         <Plus className="w-5 h-5 ml-2" />
                                         <span>הוסף עסק בחינם !</span>
                                     </Button>
                                 </>
                             ) : (
                                 <Button onClick={() => setShowNewBusinessWizard(true)} className="flex-1 h-14 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-lg shadow-teal-600/20 text-lg font-bold">
                                     <Plus className="w-6 h-6 ml-2" />
                                     <span>הוסף עסק חדש בחינם !</span>
                                 </Button>
                             )}
                        </div>
                        <Button asChild variant="outline" className="w-full max-w-md h-14 rounded-xl text-lg font-bold border-2 border-teal-200 text-teal-700 hover:bg-teal-50 hover:border-teal-300 transition-all">
                            <Link to="/VideoGuide">
                                <PlayCircle className="w-6 h-6 ml-2" />
                                עמוד ההדרכות
                            </Link>
                        </Button>
                    </div>
                )}
                
                {showAiWizard && (
                    <Suspense fallback={<div className="h-60 flex items-center justify-center"><Loader2 className="animate-spin text-teal-600" /></div>}>
                         <AiBusinessWizard 
                            onComplete={() => handleBusinessSaved({})}
                            onCancel={() => setShowAiWizard(false)}
                         />
                    </Suspense>
                )}

                {showNewBusinessWizard && (
                    <Suspense fallback={
                        <div className="flex flex-col justify-center items-center h-60 bg-white rounded-3xl border border-slate-100 shadow-sm">
                            <Loader2 className="h-12 w-12 animate-spin text-teal-600 mb-4" />
                            <p className="text-slate-500 font-medium">טוען את אשף העסקים...</p>
                        </div>
                    }>
                        <NewBusinessWizard 
                            user={user}
                            existingDraft={draftBusiness}
                            businesses={businesses}
                            onSave={handleBusinessSaved} 
                            onCancel={() => setShowNewBusinessWizard(false)}
                            paymentEnabled={paymentEnabled}
                            freeWithoutEmailsEnabled={freeWithoutEmailsEnabled}
                            initialStep={initialWizardStep}
                        />
                    </Suspense>
                )}
                
                {(businesses.length > 0 || draftBusiness) && !showNewBusinessWizard && !showAiWizard && (
                    <div className="space-y-8">
                         {gmailForPromotionEnabled && (
                             <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
                                 <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                     <div>
                                         <h3 className="font-bold text-blue-900">📧 שליחת מיילים דרך Gmail האישי שלך</h3>
                                         <p className="text-sm text-blue-700 mt-1">חבר את חשבון ה-Gmail שלך כדי שמיילי הפרסום יישלחו ממנך ישירות</p>
                                     </div>
                                     <GmailConnectButton />
                                 </div>
                             </div>
                         )}

                         <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                                      <div className="bg-slate-100 p-2 rounded-lg">
                                          <Building className="w-5 h-5 text-slate-700" />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900">העסקים שלי</h2>
                         </div>
                         <div className="grid gap-6">
                            {/* a business whose registration wasn't finished: first in "my businesses", light yellow, orange button (her call, 24.11.2026) */}
                            {draftBusiness && (
                                <div className="overflow-hidden rounded-3xl border border-[#fbc403]/60 bg-[#fffbeb] shadow-sm">
                                    <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:p-8">
                                        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#fbc403]/50 bg-white">
                                            {draftBusiness.image_urls && draftBusiness.image_urls[0]
                                                ? <img src={draftBusiness.image_urls[0]} alt={draftBusiness.name} className="h-full w-full object-cover" />
                                                : <Building className="h-6 w-6 text-[#d9a400]" />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="text-xl font-medium text-slate-900">{draftBusiness.name || 'עסק חדש'}</h3>
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3cd] px-2.5 py-1 text-xs font-bold text-[#9a5b00]">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                                                    הרישום לא הושלם
                                                </span>
                                            </div>
                                            {!freeWithoutEmailsEnabled ? (
                                                <div className="mt-2 flex items-center gap-2">
                                                    <div className="h-1.5 w-32 overflow-hidden rounded-full bg-orange-200">
                                                        <div className="h-full rounded-full bg-orange-500" style={{ width: `${Math.min(((draftBusiness.current_month_recipients_count || 0) / 7) * 100, 100)}%` }} />
                                                    </div>
                                                    <p className="text-sm font-medium text-[#9a5b00]">
                                                        {draftBusiness.current_month_recipients_count >= 7
                                                            ? `ממתין לאישור (${draftBusiness.current_month_recipients_count} נקודות)`
                                                            : `הושלמו ${draftBusiness.current_month_recipients_count || 0} מתוך 7`}
                                                    </p>
                                                </div>
                                            ) : (
                                                <p className="mt-1 text-sm text-[#9a5b00]">העסק עוד לא מופיע באתר. אפשר להמשיך מהמקום שבו עצרת.</p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Button
                                                onClick={() => setShowNewBusinessWizard(true)}
                                                className="h-12 rounded-full border-0 bg-orange-600 px-6 font-bold text-white shadow-md shadow-orange-600/20 hover:bg-orange-700"
                                            >
                                                המשך ברישום <ArrowRight className="mr-2 h-5 w-5 rotate-180" />
                                            </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" className="text-slate-400 hover:text-red-500 hover:bg-red-50">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent dir="rtl">
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>מחיקת טיוטה</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                האם למחוק את הטיוטה? פעולה זו אינה הפיכה.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>ביטול</AlertDialogCancel>
                                            <AlertDialogAction 
                                                onClick={() => handleDeleteBusiness(draftBusiness.id)} 
                                                className="bg-red-600 hover:bg-red-700"
                                            >
                                                מחק
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {businesses.map(business => {
                                     const isExpanded = expandedBusinesses[business.id] !== false;
                                     return (
                                         <div key={business.id} className="border border-slate-100 rounded-3xl bg-white overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                                             <div 
                                                 className="p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6 cursor-pointer group bg-gradient-to-b from-white to-slate-50/30"
                                                 onClick={() => setExpandedBusinesses(prev => ({
                                                     ...prev,
                                                     [business.id]: !isExpanded
                                                 }))}
                                             >
                                                 <div className="w-16 h-16 bg-slate-50 rounded-lg flex items-center justify-center flex-shrink-0 border border-slate-100">
                                                     {coverOf(business) ? (
                                                         <img src={coverOf(business)} alt={business.name} className="w-full h-full object-cover rounded-lg"/>
                                                     ) : <Building className="w-6 h-6 text-slate-300"/>}
                                                 </div>
                                                 
                                                 <div className="flex-1">
                                                      <div className="flex items-center gap-2 flex-wrap">
                                                          <h3 className="text-xl font-medium text-slate-900 group-hover:text-teal-600 transition-colors">{business.name}</h3>
                                                          {business.payment_plan === 'premium' && (
                                                              <span className="inline-flex items-center gap-1 bg-gradient-to-r from-violet-600 to-purple-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
                                                                  ✨ פרמיום
                                                              </span>
                                                          )}
                                                          {business.payment_plan === 'premium' && !business.is_active && (
                                                              <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 border border-amber-200 text-xs font-bold px-2.5 py-1 rounded-full">
                                                                  ⏳ ממתין לאישור
                                                              </span>
                                                          )}
                                                      </div>
                                                      <p className="text-slate-500 text-sm mt-1">{(business.locations || []).join(', ')}</p>
                                                 </div>

                                                 <div className="flex flex-wrap items-center justify-between md:justify-end w-full md:w-auto gap-4">
                                                     {/* the main action, next to the business's name and image (her call, 24.11.2026) */}
                                                     <Link
                                                         to={`/BusinessPageEditor?id=${business.id}`}
                                                         onClick={(e) => e.stopPropagation()}
                                                         className="inline-flex h-11 items-center gap-2 rounded-full bg-[#11457a] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#0d3761]"
                                                     >
                                                         <Pencil className="h-4 w-4" />
                                                         עריכת דף העסק
                                                     </Link>
                                                     <StatusBadge business={business} />
                                                     <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium transition-all duration-200 ${
                                                        isExpanded 
                                                            ? 'bg-teal-50 border-teal-200 text-teal-700' 
                                                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-700'
                                                    }`}>
                                                        <span>{isExpanded ? 'סגור' : 'פרטים'}</span>
                                                        <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                                                    </div>
                                                 </div>
                                             </div>

                                             {isExpanded && (
                                                 <BusinessExpandedView 
                                                     businessId={business.id}
                                                     initialData={business}
                                                     onEdit={setEditingBusiness}
                                                     onPromote={(biz) => {
                                                             setSendTarget(null);
                                                             setPromotingBusiness(biz);
                                                         }}
                                                         reopenSendMethod={sendMethodSignal}
                                                         freeWithoutEmailsEnabled={freeWithoutEmailsEnabled}
                                                 />
                                             )}
                                         </div>
                                     );
                                 })}
                              </div>
                    </div>
                )}
                
                <Dialog open={!!editingBusiness} onOpenChange={(open) => !open && setEditingBusiness(null)}>
                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto text-right" dir="rtl">
                        <DialogHeader>
                            <DialogTitle>עריכת העסק: {editingBusiness?.name}</DialogTitle>
                        </DialogHeader>
                        {editingBusiness && (
                            <div className="mt-4">
                                <Suspense fallback={<div className="h-60 flex items-center justify-center"><Loader2 className="animate-spin text-teal-600" /></div>}>
                                    <BusinessForm 
                                        business={editingBusiness} 
                                        onSave={(savedBusiness) => {
                                            handleBusinessSaved(savedBusiness);
                                            setEditingBusiness(null);
                                        }}
                                    />
                                </Suspense>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
                
                <Dialog open={!!promotingBusiness} onOpenChange={(open) => {
                    if (!open) {
                        setPromotingBusiness(null);
                        setSendTarget(null);
                    }
                }}>
                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto text-right" dir="rtl">
                        <DialogHeader>
                            <DialogTitle>שליחת פרסום: {promotingBusiness?.name}</DialogTitle>
                        </DialogHeader>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setPromotingBusiness(null);
                                setSendTarget(null);
                                setSendMethodSignal(s => s + 1);
                            }}
                            className="mt-2 h-auto min-h-[40px] gap-2 w-full whitespace-normal py-2"
                        >
                            <ArrowRight className="w-4 h-4" />
                            חזרה לבחירת אופן השליחה (מייל / WhatsApp)
                        </Button>
                        {promotingBusiness && (
                            <div className="mt-4 space-y-8">
                                <PromotionTargetSelector
                                    business={promotingBusiness}
                                    value={sendTarget}
                                    onChange={setSendTarget} />
                                <div className={sendTarget ? '' : 'pointer-events-none opacity-50 grayscale'}>
                                <Suspense fallback={<div className="h-60 flex items-center justify-center"><Loader2 className="animate-spin text-teal-600" /></div>}>
                                    <PromotionSender 
                                        user={user} 
                                        business={promotingBusiness}
                                        linkUrlOverride={sendTarget?.type === 'landing' ? createLandingPageFullUrl(promotingBusiness, sendTarget.name, sendTarget.id) : null}
                                        landingPageIdForEmail={sendTarget?.type === 'landing' && sendTarget.emailFormat === 'landing' ? sendTarget.id : null}
                                        freeWithoutEmailsEnabled={freeWithoutEmailsEnabled}
                                        onPromotionSent={(savedBusiness) => {
                                            // עדכון ה-state כדי שבדיקת חסימת מיילים כפולים תעבוד גם בשליחות עוקבות באותו דיאלוג
                                            if (savedBusiness?.id) {
                                                setPromotingBusiness(prev => ({ ...prev, ...savedBusiness }));
                                            }
                                            handleBusinessSaved(savedBusiness);
                                        }}
                                    />
                                </Suspense>
                                </div>
                                <div className="border-t border-slate-100 pt-6">
                                    <BusinessRankingBoard />
                                </div>
                                <div className="border-t border-slate-100 pt-6">
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            setPromotingBusiness(null);
                                            setSendTarget(null);
                                            setSendMethodSignal(s => s + 1);
                                        }}
                                        className="h-auto min-h-[40px] gap-2 w-full whitespace-normal py-2"
                                    >
                                        <ArrowRight className="w-4 h-4" />
                                        חזרה לבחירת אופן השליחה (מייל / WhatsApp)
                                    </Button>
                                </div>
                                </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}