import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { PageMode } from '@/components/ui/page-dialog';
import BusinessForm from '@/components/BusinessForm';
import PromotionSender from '@/components/PromotionSender';
import PromotionTargetSelector from '@/components/dashboard/PromotionTargetSelector';
import BusinessRankingBoard from '@/components/BusinessRankingBoard';
import BusinessMessagesModal from '@/components/dashboard/BusinessMessagesModal';
import BusinessRecommendationsModal from '@/components/dashboard/BusinessRecommendationsModal';
import NotificationPreferencesModal from '@/components/dashboard/NotificationPreferencesModal';
import PromoImageModal from '@/components/dashboard/PromoImageModal';
import SendMethodDialog from '@/components/dashboard/SendMethodDialog';
import PlanPanel from '@/components/dashboard/PlanPanel';
import BusinessInsightsModal from '@/components/analytics/BusinessInsightsModal';
import LandingPageManager from '@/components/landing/LandingPageManager';
import { createLandingPageFullUrl } from '@/lib/landingPageSlug';
import AreaHeader from '@/components/dashboard/AreaHeader';
import BusinessAreaNav from '@/components/dashboard/BusinessAreaNav';
import AreaSideMenu from '@/components/dashboard/AreaSideMenu';
import keepAreaScroll from '@/lib/keepAreaScroll';

const ACTIONS = ['plan', 'send', 'edit', 'stats', 'landing-pages', 'messages', 'recommendations', 'notifications', 'promo'];
const panel = 'w-full mx-auto rounded-2xl border border-slate-100 bg-white p-5 sm:p-8';
const noop = () => {};

const Spinner = () => (
  <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>
);

export default function BusinessActionPage() {
  const { businessId, action, method } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [sendTarget, setSendTarget] = useState(null);
  useEffect(() => { setSendTarget(null); }, [businessId]);

  // private page: keep it out of search engines
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [action, method]);

  const { data: user, isLoading: userLoading, error: userError } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
    retry: false,
    staleTime: 60000
  });

  // after login the user returns to this exact page
  const needsLogin = !userLoading && (!!userError || !user);
  useEffect(() => {
    if (needsLogin) base44.auth.redirectToLogin(window.location.href);
  }, [needsLogin]);

  const { data: ownBusinesses, isLoading: ownLoading } = useQuery({
    queryKey: ['userBusinesses'],
    queryFn: async () => {
      const { data } = await base44.functions.invoke('getUserBusinessesLight');
      return data ?? [];
    },
    enabled: !!user
  });
  const allowed = user?.role === 'admin' || (Array.isArray(ownBusinesses) && ownBusinesses.some((b) => b.id === businessId));

  const { data: business, isLoading: businessLoading } = useQuery({
    queryKey: ['business', businessId],
    queryFn: async () => (await base44.entities.Business.filter({ id: businessId }))[0] || null,
    enabled: !!user && allowed,
    staleTime: 0
  });

  const { data: landingPages = [] } = useQuery({
    queryKey: ['businessLandingPages', businessId],
    queryFn: async () => (await base44.entities.LandingPage.filter({ business_id: businessId })) || [],
    enabled: !!business && action === 'send',
    staleTime: 30000
  });

  const goBack = () => navigate('/Dashboard');
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['business', businessId] });
    queryClient.invalidateQueries({ queryKey: ['userBusinesses'] });
  };

  if (!ACTIONS.includes(action)) return <Navigate to="/Dashboard" replace />;
  if (userLoading || needsLogin || (!!user && ownLoading) || businessLoading) return <Spinner />;
  if (!allowed || !business) {
    return (
      <div className="container mx-auto py-20 px-4 text-center" dir="rtl">
        <p className="text-lg text-slate-700">העסק לא נמצא בחשבון המחובר.</p>
        <p className="text-sm text-slate-500 mt-2">ייתכן שהתחברת עם כתובת מייל אחרת.</p>
        <Link to="/Dashboard" className="inline-block mt-6 text-teal-700 font-bold underline">מעבר לאזור האישי</Link>
      </div>
    );
  }

  const renderAction = () => {
    switch (action) {
      case 'plan':
        return <PlanPanel business={business} currentUser={user} freeWithoutEmailsEnabled={true} onDone={goBack} />;
      case 'edit':
        return (
          <div className={panel}>
            <BusinessForm business={business} onSave={() => { refresh(); goBack(); }} />
          </div>
        );
      case 'stats':
        return <BusinessInsightsModal open={true} onClose={goBack} businessId={business.id} businessName={business.name} viewCount={business.view_count || 0} />;
      case 'landing-pages':
        return <LandingPageManager business={business} open={true} onClose={noop} />;
      case 'messages':
        return <BusinessMessagesModal open={true} onClose={goBack} business={business} />;
      case 'recommendations':
        return <BusinessRecommendationsModal open={true} onClose={goBack} business={business} />;
      case 'notifications':
        return <NotificationPreferencesModal open={true} onClose={() => { refresh(); goBack(); }} business={business} />;
      case 'promo':
        return <PromoImageModal open={true} onClose={goBack} business={business} onSaved={refresh} />;
      case 'send':
        if (method === 'email') {
          return (
            <div className={panel}>
              <h1 className="text-xl font-bold mb-4">שליחת פרסום: {business.name}</h1>
              <div className="space-y-8">
                <PromotionTargetSelector business={business} value={sendTarget} onChange={setSendTarget} />
                <div className={sendTarget ? '' : 'pointer-events-none opacity-50 grayscale'}>
                  <PromotionSender
                    user={user}
                    business={business}
                    linkUrlOverride={sendTarget?.type === 'landing' ? createLandingPageFullUrl(business, sendTarget.name, sendTarget.id) : null}
                    landingPageIdForEmail={sendTarget?.type === 'landing' && sendTarget.emailFormat === 'landing' ? sendTarget.id : null}
                    freeWithoutEmailsEnabled={true}
                    onPromotionSent={(saved) => {
                      if (saved?.id) queryClient.setQueryData(['business', businessId], (prev) => ({ ...prev, ...saved }));
                      refresh();
                    }} />
                </div>
                <div className="border-t border-slate-100 pt-6"><BusinessRankingBoard /></div>
                <Link to={`/my-business/${businessId}/send`} onClick={keepAreaScroll} className="block text-center text-teal-700 font-bold underline">
                  חזרה לבחירת אופן השליחה (מייל / WhatsApp)
                </Link>
              </div>
            </div>
          );
        }
        return (
          <SendMethodDialog
            key={method || 'choose'}
            open={true}
            onOpenChange={noop}
            business={business}
            landingPages={landingPages}
            initialWhatsapp={method === 'whatsapp'}
            onChooseEmail={() => { keepAreaScroll(); navigate(`/my-business/${businessId}/send/email`); }} />
        );
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8" dir="rtl">
      <div>
        <AreaHeader scrollPast className="mb-12" />
        <BusinessAreaNav businessId={businessId} active={action} />
        <div className="mx-auto min-h-[calc(100vh-10rem)] max-w-6xl">
        {action === 'send' ? (
          <AreaSideMenu title="שליחת פרסום / המלצה" items={[['', 'בחירת אופן השליחה'], ['email', 'שליחה במייל'], ['whatsapp', 'שליחה בוואטסאפ']].map(([m, label]) => ({
            label,
            active: (method || '') === m,
            onClick: () => { keepAreaScroll(); navigate(`/my-business/${businessId}/send${m ? `/${m}` : ''}`); }
          }))}>
            <PageMode key={`${businessId}-${action}`}>{renderAction()}</PageMode>
          </AreaSideMenu>
        ) : (
          <PageMode key={`${businessId}-${action}`}>{renderAction()}</PageMode>
        )}
        </div>
      </div>
    </div>
  );
}
