import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import HomePreloader from '@/components/layout/HomePreloader';
import PromoColumn, { usePromoColumn } from '@/components/home-new/PromoColumn';
import { useOnboarding } from '@/components/onboarding/OnboardingContext';
import { useHomeFeed } from '@/components/home-new/useHomeFeed';
import HomeArticlesSection from '@/components/home/HomeArticlesSection';
import DealsCatalogBox from '@/components/home-new/DealsCatalogBox';
import CategoryStrip from '@/components/categories/CategoryStrip';
import {
  Shell, HomeHero, WhatsNew, BotQuiz, DealsSection, RecommendedSection, ViewedSection, PromotingSection, ProductsSection, ToolsBlock, NewsSection, CategoriesSection, JoinBanner,
} from '@/components/home-new/sections';

// Home page in the מ'חדש language (Figma 331:243) — "בכל כניסה — יש חדש".
// The paid placement (the admin's Easy-click banner) sits in a narrow, tall column on the left of the sections.
// The wide featured banners and the business carousel of the previous home page are off for now (her decision, 15.11.2026).

export default function HomePage() {
  const { startTour } = useOnboarding();
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const feed = useHomeFeed();

  const promo = usePromoColumn();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  // welcome tour
  useEffect(() => {
    // סיור היכרות — רק במחשב ובטאבלט: יעדי הסיור קיימים רק בפריסה הרחבה,
    // ובטלפון אין לפתוח חלון נוסף בכניסה (באנר העוגיות הוא החלון היחיד).
    if (window.matchMedia('(max-width: 767px)').matches) return undefined;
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

  return (
    <div dir="rtl" className="ds-root min-h-screen bg-white">
      <HomePreloader />
      <div className={promo ? 'home-has-aside relative' : 'relative'}>
        <PromoColumn ad={promo} />
        <HomeHero feed={feed} />
        <CategoryStrip />
        <DealsSection feed={feed} user={user} />
        <DealsCatalogBox />
        <Shell>
          <HomeArticlesSection />
        </Shell>
        <RecommendedSection feed={feed} />
        <ViewedSection feed={feed} />
        <BotQuiz feed={feed} />
        <WhatsNew feed={feed} user={user} />
        <PromotingSection feed={feed} />
        <ProductsSection feed={feed} />
        <ToolsBlock user={user} />
        <NewsSection feed={feed} />
        <CategoriesSection feed={feed} />
      </div>
      <JoinBanner user={user} />
    </div>
  );
}