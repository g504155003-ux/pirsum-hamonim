import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import PendingPanel from './PendingPanel';
import { Send, BarChart2, Flame, LayoutTemplate, Mail, Star, Bell, Crown, Check, ChevronLeft, PenLine, Activity } from 'lucide-react';
import RecipientsHistory from '@/components/RecipientsHistory';
import PromotionStatusCard from '@/components/dashboard/PromotionStatusCard';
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

export default function BusinessExpandedView({ businessId, initialData }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
    staleTime: 60000
  });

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

  return (
    <div className="border-t border-slate-100 bg-slate-50/30 p-6 md:p-8 animate-in slide-in-from-top-2 duration-200">
            {/* (her review 24.11.2026) the plan is its own block; the functions below are grouped by subject */}
            <PlanBanner business={business} onChoose={() => navigate(`/my-business/${businessId}/plan`)} />

            <PendingPanel business={business} />

            <div className="mb-8">
                <h3 className="mb-4 text-[20px] font-black text-[#11457a]">מה אפשר לעשות עם העסק</h3>
                <div className="grid grid-cols-1 gap-x-5 gap-y-6 md:grid-cols-3">
                    <ActionGroup title="קידום העסק">
                        <ActionTile icon={Send} title="שליחת פרסום / בקשת המלצה" text="קדם את העסק" onClick={() => navigate(`/my-business/${businessId}/send`)} />
                        <ActionTile icon={Flame} title="פרסם מבצע / הנחה מיוחדת" text="העלה תמונה ותפורסם בניוזלטר המבצעים" onClick={() => navigate(`/my-business/${businessId}/promo`)} />
                        <ActionTile icon={PenLine} title="כתיבת מאמרים וטיפים" text="שתפו מהידע שלכם ויחשפו אתכם הגולשים" to={`/MyArticles?businessId=${businessId}`} />
                    </ActionGroup>
                    <ActionGroup title="דפים והגדרות">
                        <ActionTile icon={LayoutTemplate} title="ניהול דפי נחיתה" text="תבניות מוכנות ודפים מרובים" onClick={() => navigate(`/my-business/${businessId}/landing-pages`)} />
                        <ActionTile icon={Bell} title="התראות מערכת" text="בחר איזה מיילים לקבל מהמערכת" onClick={() => navigate(`/my-business/${businessId}/notifications`)} />
                    </ActionGroup>
                    <ActionGroup title="לקוחות ונתונים">
                        <ActionTile icon={Mail} title="הודעות מלקוחות" text="פניות שהתקבלו דרך האתר" count={messagesCount} onClick={() => navigate(`/my-business/${businessId}/messages`)} />
                        <ActionTile icon={Star} title="המלצות העסק" text="אשר או דחה המלצות" count={recsCount} extra={pendingRecsCount > 0 ? `${pendingRecsCount} ממתינות` : null} onClick={() => navigate(`/my-business/${businessId}/recommendations`)} />
                        <ActionTile icon={BarChart2} title="נתוני חשיפה" text="צפיות, קליקים וסטטיסטיקות" onClick={() => navigate(`/my-business/${businessId}/stats`)} />
                    </ActionGroup>
                </div>
            </div>

            <div id="sec-status" className="scroll-mt-[calc(var(--area-side-top,5rem)+3.5rem)] md:scroll-mt-[var(--area-side-top,5rem)]"><PromotionStatusCard business={business} /></div>

            <div id="sec-history" className="scroll-mt-[calc(var(--area-side-top,5rem)+3.5rem)] md:scroll-mt-[var(--area-side-top,5rem)] bg-white border border-slate-100 rounded-xl p-6 mb-8">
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

// The plan block: its own card above the functions, says which plan the business is on and what premium adds
const PREMIUM_PERKS = ['מיקום מועדף בעמוד הבית, חשיפה גבוהה ללקוחות', 'הבלטת כרטיס העסק בעמוד הבית', 'אפשרות לפרסום בבאנר באתר'];
function PlanBanner({ business, onChoose }) {
  const isPremium = business?.payment_plan === 'premium';
  return (
    <div className="mb-10 overflow-hidden rounded-[20px] bg-[#11457a] text-white shadow-[0_10px_30px_rgba(17,69,122,0.18)]">
      <div className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold">
            <span className="text-white/70">המסלול שלך:</span>
            <span className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 ${isPremium ? 'bg-[#fbc403] text-[#11457a]' : 'bg-white/15 text-white'}`}>
              {isPremium && <Crown className="h-3.5 w-3.5" strokeWidth={2.5} />}
              {isPremium ? 'פרימיום' : 'קהילתי'}
            </span>
          </div>
          <h3 className="mt-3 text-[24px] font-black leading-tight md:text-[28px]">
            {isPremium ? 'העסק שלך במסלול פרימיום' : 'שדרגו למסלול פרימיום'}
          </h3>
          <ul className="mt-3 flex flex-col gap-1.5 text-[14px] text-white/85 md:flex-row md:flex-wrap md:gap-x-6">
            {PREMIUM_PERKS.map((p) => (
              <li key={p} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-[#fbc403]" strokeWidth={3} />{p}</li>
            ))}
          </ul>
        </div>
        <button type="button" onClick={onChoose}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#fbc403] px-7 text-[16px] font-black text-[#11457a] transition-transform hover:-translate-y-0.5">
          <Crown className="h-5 w-5" strokeWidth={2.5} />
          {isPremium ? 'הארכת המסלול' : 'לבחירת מסלול פרימיום'}
        </button>
      </div>
    </div>
  );
}

function ActionGroup({ title, children }) {
  return (
    <section>
      <h4 className="mb-2.5 flex items-center gap-2 text-[13px] font-bold text-[#5b7593]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#4fbf26]" />{title}
      </h4>
      <div className="flex flex-col gap-2.5">{children}</div>
    </section>
  );
}

// A function tile: white card, yellow icon square, title + one line; lifts on hover
function ActionTile({ icon: Icon, title, text, onClick, to, count, extra }) {
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[#fef3cd] text-[#11457a] transition-colors group-hover:bg-[#fbc403]"><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1 text-right">
        <span className="flex flex-wrap items-center gap-1.5 text-[15px] font-bold leading-tight text-[#11457a]">
          {title}
          {typeof count === 'number' && count > 0 && <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#11457a] px-1.5 text-[11px] font-bold text-white">{count}</span>}
          {extra && <span className="inline-flex h-5 items-center rounded-full bg-[#fbc403] px-2 text-[11px] font-bold text-[#11457a]">{extra}</span>}
        </span>
        <span className="mt-0.5 block text-[12.5px] text-[#5b7593]">{text}</span>
      </span>
      <ChevronLeft className="h-4 w-4 shrink-0 text-[#b9c8da] transition-transform group-hover:-translate-x-0.5 group-hover:text-[#11457a]" />
    </>
  );
  const cls = 'group flex w-full items-center gap-3 rounded-[14px] border border-[rgba(17,69,122,0.12)] bg-white px-4 py-3.5 text-right transition-shadow hover:shadow-[0_6px_20px_rgba(17,69,122,0.12)]';
  return to
    ? <Link to={to} className={cls}>{body}</Link>
    : <button type="button" onClick={onClick} className={cls}>{body}</button>;
}