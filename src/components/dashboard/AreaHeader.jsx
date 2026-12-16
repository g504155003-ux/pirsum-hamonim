import React, { useEffect, useRef, useState } from 'react';
import { rememberOwnerDevice } from '@/lib/ownerDevice';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bot, Plus, PlayCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';
import useAreaSettings from '@/hooks/useAreaSettings';
import GmailConnectButton from './GmailConnectButton';

// scrollPast: when the page is opened from a direct link (email), start right at the menu and the action
function useScrollPast(enabled) {
  const location = useLocation();
  const [el, setEl] = useState(null);
  const active = useRef(enabled && location.key === 'default');

  useEffect(() => {
    if (!el || !active.current) return;
    const scroll = () => {
      const siteHeader = document.querySelector('header')?.offsetHeight || 0;
      window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY - siteHeader);
    };
    const events = ['wheel', 'touchstart', 'mousedown', 'keydown'];
    let observer;
    let timer;
    const stop = () => {
      active.current = false;
      observer?.disconnect();
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, stop));
    };
    // content above and below loads gradually, so keep the position for a few seconds
    observer = new ResizeObserver(scroll);
    observer.observe(el);
    observer.observe(document.body);
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    timer = setTimeout(stop, 4000);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, stop));
    };
  }, [el]);

  return setEl;
}

// title, buttons and banners shown at the top of every personal area page
export default function AreaHeader({ inWizard = false, onAddBusiness, onAddAi, scrollPast = false, className = '', aside = null }) {
  const navigate = useNavigate();
  const ref = useScrollPast(scrollPast);
  const { data: user } = useQuery({ queryKey: ['currentUser'], queryFn: () => base44.auth.me(), retry: false, staleTime: 60000 });
  const { data: userBusinesses } = useQuery({
    queryKey: ['userBusinesses'],
    queryFn: async () => (await base44.functions.invoke('getUserBusinessesLight')).data ?? [],
    enabled: !!user
  });
  const { data: settings } = useAreaSettings();
  const ownedIds = Array.isArray(userBusinesses) ? userBusinesses.map((b) => b.id).join(',') : '';
  useEffect(() => {
    if (user?.email && ownedIds) rememberOwnerDevice(user.email, ownedIds.split(','));
  }, [user?.email, ownedIds]);
  if (!user) return null;

  const list = Array.isArray(userBusinesses) ? userBusinesses : [];
  const draftBusiness = list.find((b) => b.is_draft === true && !b.is_active) || null;
  const businesses = list.filter((b) => !b.is_draft || b.is_active);
  const aiOnboardingEnabled = settings ? settings.ai_onboarding?.is_enabled !== false : null;
  const gmailForPromotionEnabled = settings?.gmail_promotion?.is_enabled === true;
  const addBusiness = onAddBusiness || (() => navigate('/Dashboard?action=new'));
  const addAi = onAddAi || (() => navigate('/Dashboard', { state: { wizard: 'ai' } }));

  return (
    <div ref={ref} data-area-header className={`space-y-12 ${className}`} dir="rtl">
      <div className="flex flex-col gap-4 pb-8 border-b border-slate-100">
                    {/* Top row: Title + Buttons */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex-shrink-0">
                            <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-2 relative inline-block">
                                לוח הבקרה
                                <span className="text-teal-600 text-5xl">.</span>
                            </h1>
                            <div className="flex items-center gap-3 mt-2">
                                <div className="h-1.5 w-12 bg-teal-500 rounded-full"></div>
                                <p className="text-lg text-slate-500 font-medium">ניהול העסקים והפרסומים שלך</p>
                            </div>
                        </div>

                        {aside}

                        {/* Add business buttons */}
                        {!inWizard && (businesses.length > 0 || draftBusiness) && (
                            <div className="flex gap-2 flex-shrink-0 flex-wrap">
                                {aiOnboardingEnabled && user?.role === 'admin' ? (
                                    <>
                                        <Button onClick={addAi} className="h-auto py-3 px-6 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-lg shadow-teal-600/20 transition-all hover:-translate-y-0.5 text-base font-bold border-2 border-transparent">
                                            <Bot className="w-5 h-5 ml-2" />
                                            <span>הוסף עם נציג AI</span>
                                        </Button>
                                        <Button onClick={addBusiness} className="h-auto py-3 px-6 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-lg shadow-teal-600/20 transition-all hover:-translate-y-0.5 text-base font-bold border-2 border-transparent">
                                            <Plus className="w-5 h-5 ml-2" />
                                            <span>הוסף עסק בחינם !</span>
                                        </Button>
                                    </>
                                ) : (
                                    <Button onClick={addBusiness} className="h-auto py-3 px-6 bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-lg shadow-teal-600/20 transition-all hover:-translate-y-0.5 text-base font-bold border-2 border-transparent">
                                        <Plus className="w-5 h-5 ml-2" />
                                        <span>הוסף עסק חדש</span>
                                    </Button>
                                )}
                                <Button asChild variant="outline" className="h-auto py-3 px-6 rounded-xl text-base font-bold border-2 border-teal-200 text-teal-700 hover:bg-teal-50 hover:border-teal-300 transition-all">
                                    <Link to="/VideoGuide">
                                        <PlayCircle className="w-5 h-5 ml-2" />
                                        עמוד ההדרכות
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Banner - full width below title */}
                    {!inWizard && (
                        <Link to={createPageUrl("Dashboard")} className="w-full block group relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 p-[1px] shadow-xl transition-transform hover:scale-[1.01]">
                            <div className="absolute inset-0 bg-gradient-to-r from-amber-200/20 via-teal-500/20 to-amber-200/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                            <div className="relative flex flex-row items-center gap-5 bg-slate-900/95 backdrop-blur-sm px-6 py-4 rounded-2xl h-full">
                                <div className="flex-shrink-0 relative">
                                    <div className="absolute inset-0 bg-teal-500 blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
                                    <div className="relative w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-teal-500 to-teal-700 rounded-xl flex items-center justify-center shadow-lg text-xl md:text-2xl group-hover:scale-110 transition-transform duration-300">
                                        🎁
                                    </div>
                                </div>
                                <div className="text-right flex-1">
                                    <div className="flex items-center justify-start gap-2 mb-1">
                                        <span className="font-bold text-white text-base whitespace-nowrap">בעל עסק? הצטרף אלינו!</span>
                                        <span className="bg-amber-400 text-amber-950 text-xs font-black px-2 py-0.5 rounded shadow-sm animate-pulse whitespace-nowrap flex-shrink-0">מבצע השקה</span>
                                    </div>
                                    <p className="text-slate-300 text-sm">
                                        <span className="text-amber-300 font-bold">3 חודשים חינם!</span>
                                        <span className="text-slate-400"> · ללא התחייבות להמשיך</span>
                                    </p>
                                    <p className="text-emerald-400 text-sm font-semibold mt-1">
                                        ואח"כ רק ב־228 ₪ לשנה (₪19×12) במקום 276 ₪ לשנה
                                    </p>
                                </div>
                            </div>
                        </Link>
                    )}
                </div>

      {gmailForPromotionEnabled && businesses.length > 0 && !inWizard && (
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
    </div>
  );
}
