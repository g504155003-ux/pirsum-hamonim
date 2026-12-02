import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Send, Edit, Activity, Trash2, CreditCard, BarChart2, Flame, LayoutTemplate, Mail, Star, Bell, PenLine } from 'lucide-react';
import BusinessMessagesModal from './BusinessMessagesModal';
import BusinessRecommendationsModal from './BusinessRecommendationsModal';
import BusinessInsightsModal from '@/components/analytics/BusinessInsightsModal';
import PromoImageModal from './PromoImageModal';
import SendMethodDialog from './SendMethodDialog';
import LandingPageManager from '@/components/landing/LandingPageManager';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PlanSelectionStep from '@/components/PlanSelectionStep';
import TranzilaPayment from '@/components/TranzilaPayment';
import RecipientsHistory from '@/components/RecipientsHistory';
import PromotionStatusCard from '@/components/dashboard/PromotionStatusCard';
import NotificationPreferencesModal from '@/components/dashboard/NotificationPreferencesModal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { requestBusinessDeletion } from '@/functions/requestBusinessDeletion';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger } from
"@/components/ui/alert-dialog";

export default function BusinessExpandedView({ businessId, initialData, onEdit, onPromote, reopenSendMethod = 0, freeWithoutEmailsEnabled = false }) {
  const queryClient = useQueryClient();
  const [showPlanDialog, setShowPlanDialog] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showInsights, setShowInsights] = useState(false);
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [showLandingManager, setShowLandingManager] = useState(false);
  const [showSendMethod, setShowSendMethod] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [showNotifPrefs, setShowNotifPrefs] = useState(false);

  // פתיחה מחדש של חלון בחירת אופן השליחה כשהמשתמש חוזר מחלון שליחת הפרסום
  useEffect(() => {
    if (reopenSendMethod) setShowSendMethod(true);
  }, [reopenSendMethod]);

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
    staleTime: 60000
  });

  const { data: paymentSettings } = useQuery({
    queryKey: ['systemSettings', 'enable_payment_plan'],
    queryFn: async () => {
      const settings = await base44.entities.SystemSetting.filter({ key: 'enable_payment_plan' });
      return settings && settings.length > 0 ? settings[0] : { is_enabled: false };
    },
    staleTime: 60000
  });
  const paymentEnabled = paymentSettings?.is_enabled === true;

  const { data: business, isLoading } = useQuery({
    queryKey: ['business', businessId],
    queryFn: async () => {
      const results = await base44.entities.Business.filter({ id: businessId });
      return results[0];
    },
    initialData: initialData,
    staleTime: 0, // תמיד טען מחדש מהשרת — מבטיח שינויים של מנהל יופיעו מיידית
    refetchOnWindowFocus: true
  });

  const { data: messagesList = [] } = useQuery({
    queryKey: ['businessMessages', businessId],
    queryFn: async () => {
      const all = await base44.entities.ContactMessage.list('-sent_date');
      return (all || []).filter(m => m.business_id === businessId);
    },
    staleTime: 0,
    refetchOnWindowFocus: true
  });
  const messagesCount = messagesList.length;

  const { data: recsList = [] } = useQuery({
    queryKey: ['businessRecommendations', businessId],
    queryFn: async () => {
      const all = await base44.entities.Recommendation.list('-created_date');
      return (all || []).filter(r => r.business_id === businessId);
    },
    staleTime: 0,
    refetchOnWindowFocus: true
  });
  const recsCount = recsList.length;
  const pendingRecsCount = recsList.filter(r => !r.business_owner_approved && !r.admin_approved).length;

  // דפי נחיתה של העסק — לבחירת יעד הקישור המצורף למייל/WhatsApp
  const { data: landingPages = [] } = useQuery({
    queryKey: ['businessLandingPages', businessId],
    queryFn: async () => {
      const res = await base44.entities.LandingPage.filter({ business_id: businessId });
      return res || [];
    },
    enabled: !!businessId,
    staleTime: 30000
  });

  const handleDeactivateBusiness = async () => {
    try {
      await base44.entities.Business.update(businessId, { is_active: false, current_month_start_date: null });
      queryClient.invalidateQueries(['userBusinesses']);
      queryClient.invalidateQueries(['business', businessId]);
    } catch (error) {
      console.error("Failed to deactivate business:", error);
      alert("שגיאה בהסרת העסק מהפרסום.");
    }
  };

  const handleDeleteBusiness = async () => {
    try {
      if (currentUser?.role === 'admin') {
        await base44.entities.Business.delete(businessId);
        queryClient.invalidateQueries(['userBusinesses']);
        toast.success("העסק נמחק בהצלחה");
      } else {
        const res = await requestBusinessDeletion({ business_id: businessId });
        if (res?.data?.alreadyRequested) {
          toast.info("בקשת מחיקה כבר הוגשה וממתינה לאישור המנהל.");
        } else {
          toast.success("הבקשה הועברה למנהל ותטופל בהקדם. העסק סומן כבלתי-פעיל בינתיים.");
        }
        queryClient.invalidateQueries(['userBusinesses']);
        queryClient.invalidateQueries(['business', businessId]);
      }
    } catch (error) {
      console.error("Failed to delete business:", error);
      toast.error(error?.response?.data?.error || "שגיאה במחיקת העסק.");
    }
  };

  if (isLoading) {
    return <div className="p-8 flex justify-center"><LoadingSpinner /></div>;
  }

  if (!business) return null;

  // חלון אמצעי השליחה נפתח תמיד ראשון — בחירת יעד הקישור מתבצעת בתוך חלונות השליחה
  const handleSendClick = () => {
    setShowSendMethod(true);
  };

  return (
    <div className="border-t border-slate-100 bg-slate-50/30 p-6 md:p-8 animate-in slide-in-from-top-2 duration-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <Button
          onClick={() => {setShowPayment(false);setShowPlanDialog(true);}}
          className="h-auto py-6 px-6 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5 col-span-1 md:col-span-2">
          
                    <CreditCard className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold">בחירת מסלול פרסום</div>
                        <div className="text-xs text-violet-200 font-normal">עבור למסלול פרמיום או קהילתי</div>
                    </div>
                </Button>

                <Button
          onClick={handleSendClick}
          className="h-auto py-6 px-6 bg-slate-900 hover:bg-slate-800 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5">
          
                    <Send className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold">שליחת פרסום / בקשת המלצה</div>
                        <div className="text-xs text-slate-400 font-normal">קדם את העסק</div>
                    </div>
                </Button>

                <Button
          onClick={() => onEdit({ ...business })}
          className="h-auto py-6 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5">

                    <Edit className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold">עריכת פרטים</div>
                        <div className="text-xs text-slate-400 font-normal">עדכן תמונות, תיאור ופרטי קשר</div>
                    </div>
                </Button>

                <Button
          onClick={() => setShowInsights(true)}
          className="h-auto py-6 px-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5">

                    <BarChart2 className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold">נתוני חשיפה</div>
                        <div className="text-xs text-emerald-100 font-normal">צפיות, קליקים וסטטיסטיקות</div>
                    </div>
                </Button>

                <Button
          onClick={() => setShowLandingManager(true)}
          className="h-auto py-6 px-6 bg-teal-600 hover:bg-teal-700 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5">

                    <LayoutTemplate className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold">ניהול דפי נחיתה</div>
                        <div className="text-xs text-teal-100 font-normal">תבניות מוכנות ודפים מרובים</div>
                    </div>
                </Button>

                <Link to={`/MyArticles?businessId=${businessId}`} className="col-span-1 md:col-span-2">
                    <Button
              className="w-full h-auto py-6 px-6 bg-sky-600 hover:bg-sky-700 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5">
              
                        <PenLine className="w-5 h-5" />
                        <div className="text-right">
                            <div className="font-bold">כתיבת ושיתוף מאמרים וטיפים מהעסק</div>
                            <div className="text-xs text-sky-100 font-normal">שתפו מהידע שלכם ויחשפו אתכם הגולשים</div>
                        </div>
                    </Button>
                </Link>

                <Button
          onClick={() => setShowMessages(true)}
          className="h-auto py-6 px-6 bg-amber-500 hover:bg-amber-600 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5">

                    <Mail className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold flex items-center gap-2">
                            הודעות מלקוחות
                            <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 text-xs font-bold rounded-full bg-white text-amber-600">{messagesCount}</span>
                        </div>
                        <div className="text-xs text-amber-100 font-normal">פניות שהתקבלו דרך האתר</div>
                    </div>
                </Button>

                <Button
          onClick={() => setShowRecommendations(true)}
          className="h-auto py-6 px-6 bg-rose-500 hover:bg-rose-600 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5">

                    <Star className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold flex items-center gap-2">
                            המלצות העסק
                            <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 text-xs font-bold rounded-full bg-white text-rose-600">{recsCount}</span>
                            {pendingRecsCount > 0 && (
                                <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 text-xs font-bold rounded-full bg-white text-rose-600">{pendingRecsCount} ממתינות</span>
                            )}
                        </div>
                        <div className="text-xs text-rose-100 font-normal">אשר או דחה המלצות</div>
                    </div>
                </Button>

                <Button
          onClick={() => setShowNotifPrefs(true)}
          className="h-auto py-6 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5 col-span-1 md:col-span-2">

                    <Bell className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold">התראות מערכת</div>
                        <div className="text-xs text-indigo-100 font-normal">בחר איזה מיילים לקבל מהמערכת</div>
                    </div>
                </Button>

                <Button
          onClick={() => setShowPromoModal(true)}
          className="h-auto py-6 px-6 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5 col-span-1 md:col-span-2">

                    <Flame className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold">פרסם מבצע / הנחה מיוחדת 🔥</div>
                        <div className="text-xs text-orange-100 font-normal">העלה תמונה ותפורסם בניוזלטר המבצעים</div>
                    </div>
                </Button>
            </div>

            <SendMethodDialog
        open={showSendMethod}
        onOpenChange={setShowSendMethod}
        business={business}
        landingPages={landingPages}
        onChooseEmail={() => onPromote(business, null)} />

            <BusinessMessagesModal
        open={showMessages}
        onClose={() => setShowMessages(false)}
        business={business} />

            <BusinessRecommendationsModal
        open={showRecommendations}
        onClose={() => setShowRecommendations(false)}
        business={business} />

            <NotificationPreferencesModal
        open={showNotifPrefs}
        onClose={() => setShowNotifPrefs(false)}
        business={business} />
      

            <PromoImageModal
        open={showPromoModal}
        onClose={() => setShowPromoModal(false)}
        business={business}
        onSaved={() => {
          queryClient.invalidateQueries(['business', businessId]);
          queryClient.invalidateQueries(['userBusinesses']);
        }} />
      

            <LandingPageManager
        business={business}
        open={showLandingManager}
        onClose={() => setShowLandingManager(false)} />
      

            <BusinessInsightsModal
        open={showInsights}
        onClose={() => setShowInsights(false)}
        businessId={business.id}
        businessName={business.name}
        viewCount={business.view_count || 0} />
      

            <Dialog open={showPlanDialog} onOpenChange={(open) => {setShowPlanDialog(open);if (!open) setShowPayment(false);}}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
                    <DialogHeader>
                        <DialogTitle>בחירת מסלול פרסום — {business?.name}</DialogTitle>
                    </DialogHeader>
                    {!showPayment ?
          <PlanSelectionStep
            paymentEnabled={paymentEnabled}
            freeWithoutEmails={freeWithoutEmailsEnabled}
            lockedToPremium={true}
            onSelectPlan={(plan) => {
              if (plan === 'premium') {
                setShowPayment(true);
              } else {
                // community — reset payment plan
                base44.entities.Business.update(businessId, { payment_plan: 'community', payment_status: null });
                queryClient.invalidateQueries(['userBusinesses']);
                queryClient.invalidateQueries(['business', businessId]);
                setShowPlanDialog(false);
              }
            }}
            onBack={() => setShowPlanDialog(false)} /> :


          <TranzilaPayment
            business={business}
            user={currentUser}
            onPaymentComplete={async ({ months, price }) => {
              const existingMonths = business.payment_months || 0;
              await base44.entities.Business.update(businessId, {
                payment_plan: 'premium',
                payment_months: existingMonths + months,
                payment_amount: price,
                payment_date: new Date().toISOString(),
                payment_status: 'paid'
              });
              queryClient.invalidateQueries(['userBusinesses']);
              queryClient.invalidateQueries(['business', businessId]);
            }}
            onCancel={() => setShowPayment(false)} />

          }
                </DialogContent>
            </Dialog>

            <PromotionStatusCard business={business} />

            <div className="bg-white border border-slate-100 rounded-xl p-6 mb-8">
                <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-teal-500" />
                    פעילות והיסטוריה
                </h4>
                <RecipientsHistory business={business} />
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-200/50">
                <div className="flex gap-3">
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="text-orange-600 border-orange-200 hover:bg-orange-50 hover:border-orange-300 text-xs font-medium">
                                הסר זמנית
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent dir="rtl">
                            <AlertDialogHeader>
                                <AlertDialogTitle>הסרת עסק מהפרסום</AlertDialogTitle>
                                <AlertDialogDescription>
                                    העסק יוסר זמנית מהאתר. הנתונים יישמרו.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDeactivateBusiness} className="bg-orange-600">
                                    הסר
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 text-xs font-medium">
                                מחק לצמיתות
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent dir="rtl">
                            <AlertDialogHeader>
                                <AlertDialogTitle>מחיקת עסק</AlertDialogTitle>
                                <AlertDialogDescription>
                                    פעולה זו תמחק את העסק ואת כל הנתונים שלו לצמיתות.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDeleteBusiness} className="bg-red-600">
                                    מחק
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>
        </div>);

}