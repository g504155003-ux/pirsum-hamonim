import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import HomePreloader from '@/components/layout/HomePreloader';
import HomeBanners from '@/components/home/HomeBanners';
import HeroCarousel from '@/components/home/HeroCarousel';
import { useOnboarding } from '@/components/onboarding/OnboardingContext';
import { useHomeFeed } from '@/components/home-new/useHomeFeed';
import {
  HomeHero, WhatsNew, BotQuiz, DealsSection, ProductsSection, ToolsBlock, NewsSection, CategoriesSection, JoinBanner,
} from '@/components/home-new/sections';

// Home page in the מ'חדש language (Figma 331:243) — "בכל כניסה — יש חדש".
// The paid placements of the previous home page (featured banners or the admin's external banner, and the business carousel
// when the admin picked "carousel" mode) are kept, right under the hero search.

export default function HomePage() {
  const { startTour } = useOnboarding();
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const feed = useHomeFeed();

  const { data: heroBoxModeSettings = [] } = useQuery({
    queryKey: ['heroBoxModeSetting'],
    queryFn: () => base44.entities.SystemSetting.filter({ key: 'hero_box_mode' }),
    staleTime: 1000 * 60 * 10,
  });
  const carouselMode = heroBoxModeSettings?.[0]?.value === 'carousel';

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  // welcome tour (unchanged)
  useEffect(() => {
    const timer = setTimeout(() => {
      startTour('welcome-tour', [
        { target: null, title: 'ברוכים הבאים לפרסום המונים! 👋', content: 'הפלטפורמה המובילה לעסקים חרדיים. בואו נעשה סיור קצר כדי שתכירו את האפשרויות.' },
        { target: '#tour-search-desktop', title: 'חיפוש חכם 🔍', content: 'כאן תוכלו לחפש עסקים, שירותים ומוצרים בקלות.' },
        { target: '#tour-nav-desktop', title: 'תפריט ראשי 📂', content: 'דפדפו בין הקטגוריות והאפשרויות השונות באתר.' },
        { target: '#tour-add-business, #tour-add-business-guest', title: 'הצטרפו אלינו! 🚀', content: 'בעלי עסק? פרסמו אותו כאן והגיעו לקהל יעד איכותי.' },
      ]);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // ?q= on the home page → search page
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) navigate(`/Search?q=${encodeURIComponent(q)}`, { replace: true });
  }, [location.search, navigate]);

  // SEO
  useEffect(() => {
    document.title = 'פרסום המונים - הקהילה של העסקים החרדיים | פרסום הדדי';
    const description = 'פלטפורמת הפרסום השיתופית המובילה למגזר החרדי. מצאו מבצעים, עסקים מומלצים, נצפים וחדשים, ובעלי עסק? הצטרפו לקהילה עסקית תומכת.';
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
    m.content = description;
  }, []);

  const banners = (
    <>
      <HomeBanners />
      {carouselMode && <div className="mt-6"><HeroCarousel /></div>}
    </>
  );

  return (
    <div dir="rtl" className="ds-root min-h-screen bg-white">
      <HomePreloader />
      <HomeHero feed={feed} banners={banners} />
      <WhatsNew feed={feed} />
      <BotQuiz feed={feed} />
      <DealsSection feed={feed} />
      <ProductsSection feed={feed} />
      <ToolsBlock user={user} />
      <NewsSection feed={feed} />
      <CategoriesSection feed={feed} />
      <JoinBanner user={user} />
    </div>
  );
}
