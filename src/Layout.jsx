import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import MobileSearchDrawer from "@/components/layout/MobileSearchDrawer";
import MobileSidebar from "@/components/layout/MobileSidebar";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import CategoryPanelHost from "@/components/categories/CategoryPanelHost";
import { OnboardingProvider } from "@/components/onboarding/OnboardingContext";
import TourSpotlight from "@/components/onboarding/TourSpotlight";
import BusinessOwnerWelcomeModal from "@/components/layout/BusinessOwnerWelcomeModal";
import CookieBanner from "@/components/layout/CookieBanner";
import AppBreadcrumbs from "@/components/layout/AppBreadcrumbs";
import WhatsAppFloatingButton from "@/components/layout/WhatsAppFloatingButton";
import EmailDesignerPromoBanner from "@/components/layout/EmailDesignerPromoBanner";
import AssistantDrawer from "@/components/layout/AssistantDrawer";

const clearBusinessIdAndNavigate = (navigate) => {
  const url = new URL(window.location.href);
  url.searchParams.delete('businessId');
  window.history.replaceState({}, '', url.toString());
  navigate(createPageUrl("Home"), { replace: true });
};

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [assistantQuery, setAssistantQuery] = useState('');
  const [assistantIds, setAssistantIds] = useState([]);

  // pages can open the assistant with a request already typed (the home hero search)
  useEffect(() => {
    const open = (e) => {
      setAssistantQuery(e.detail?.query || '');
      setAssistantIds(e.detail?.ids || []);
      setIsAssistantOpen(true);
    };
    window.addEventListener('open-assistant', open);
    return () => window.removeEventListener('open-assistant', open);
  }, []);

  // Default SEO meta tags (overridden by individual pages/businesses)
  // Google Search Console verification tags (both domains)
  useEffect(() => {
    const tags = [
    'google3d777dbb83689692',
    '-N-6xsM5Dn_ivoyzCdw0zpW_p5mYNou9NRSfpJAle6o'];

    tags.forEach((content) => {
      if (!document.querySelector(`meta[content="${content}"]`)) {
        const tag = document.createElement('meta');
        tag.name = 'google-site-verification';
        tag.content = content;
        document.head.appendChild(tag);
      }
    });
  }, []);

  useEffect(() => {
    const path = window.location.pathname;
    const segments = path.split('/').filter(Boolean);
    const isSeoManagedPage =
    path === '/' || // Home
    path.startsWith('/b/') || // BusinessClean
    path.startsWith('/c/') || // CategoryCity
    path.startsWith('/category/') || // CategoryBrowse
    path.startsWith('/lp/') || // StandaloneLandingPage (SEO-managed)
    path.startsWith('/פרטי/') || // Legacy landing redirect (noindex)
    path.startsWith('/JoinUs') || // JoinUs
    segments.length === 3 && !path.startsWith('/api') && !path.startsWith('/AllReviews') && !path.startsWith('/SiteIndex'); // BusinessSeoPage
    if (!isSeoManagedPage) {
      document.title = 'פרסום המונים - עסקים חרדיים | הפלטפורמה המובילה לקהילה';

      const setMeta = (name, content, property = false) => {
        const attr = property ? 'property' : 'name';
        let tag = document.querySelector(`meta[${attr}="${name}"]`);
        if (!tag) {tag = document.createElement('meta');tag.setAttribute(attr, name);document.head.appendChild(tag);}
        tag.content = content;
      };
      const setLink = (rel, href) => {
        let tag = document.querySelector(`link[rel="${rel}"]`);
        if (!tag) {tag = document.createElement('link');tag.rel = rel;document.head.appendChild(tag);}
        tag.href = href;
      };

      setMeta('description', 'פרסום המונים - הפלטפורמה המובילה לעסקים בקהילה החרדית. מצאו עסקים מומלצים בכל תחום - שירותים, מזון, חינוך, בגדים ועוד.');
      setMeta('keywords', 'עסקים חרדיים, פרסום עסקי, קהילה חרדית, עסקים מומלצים, ישראל');
      setMeta('robots', 'index, follow');
      setMeta('og:title', 'פרסום המונים - עסקים חרדיים', true);
      setMeta('og:description', 'הפלטפורמה המובילה לעסקים בקהילה החרדית. מצאו עסקים מומלצים בכל תחום.', true);
      setMeta('og:type', 'website', true);
      setMeta('og:url', 'https://pirsum-hamonim.com' + window.location.pathname, true);
      setMeta('og:locale', 'he_IL', true);
      setMeta('og:site_name', 'פרסום המונים', true);
      // canonical נקי ללא query string — מונע כפילויות של אותו דף עם פרמטרים שונים
      setLink('canonical', 'https://pirsum-hamonim.com' + window.location.pathname);

      // קישור ל-sitemap המלא (אינדקס שמכיל את כל דפי ה-SEO ההיררכיים)
      let sitemapLink = document.querySelector('link[rel="sitemap"]');
      if (!sitemapLink) {
        sitemapLink = document.createElement('link');
        sitemapLink.rel = 'sitemap';
        sitemapLink.type = 'application/xml';
        document.head.appendChild(sitemapLink);
      }
      sitemapLink.href = 'https://pirsum-hamonim.com/api/functions/sitemap';
    }
  }, [location.pathname]);

  // Google Analytics
  useEffect(() => {
    if (!document.querySelector('script[src*="G-0JX67WSP79"]')) {
      const gaScript = document.createElement('script');
      gaScript.async = true;
      gaScript.src = "https://www.googletagmanager.com/gtag/js?id=G-0JX67WSP79";
      document.head.appendChild(gaScript);

      const gaConfig = document.createElement('script');
      gaConfig.innerHTML = `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                try { if (localStorage.getItem('ga_is_admin') === '1') gtag('set', 'user_properties', { is_admin: 'true' }); } catch (e) {}
                gtag('config', 'G-0JX67WSP79');
            `;
      document.head.appendChild(gaConfig);
    }
  }, []);

  // סימון מנהלים ב-Google Analytics (משתמש מחובר עם תפקיד admin) — לסינון הצפיות בדוח היומי
  useEffect(() => {
    if (!user) return;
    try {
      if (user.role === 'admin') {
        localStorage.setItem('ga_is_admin', '1');
        if (typeof window.gtag === 'function') window.gtag('set', 'user_properties', { is_admin: 'true' });
      } else {
        localStorage.removeItem('ga_is_admin');
      }
    } catch (e) { /* ignore */ }
  }, [user]);

  // Track Music Campaign
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('utm_source') === 'email' &&
    params.get('utm_medium') === 'newsletter' &&
    params.get('utm_campaign') === 'music') {

      base44.analytics.track({
        eventName: "music_campaign_visit",
        properties: {
          source: 'email',
          medium: 'newsletter',
          campaign: 'music',
          path: window.location.pathname
        }
      });
    }
  }, []);

  // Clean UTM parameters (User requested logic)
  useEffect(() => {
    // Delay to allow Google Analytics to capture the UTM params first
    const timer = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      let hasUtm = false;

      for (const key of params.keys()) {
        if (key.startsWith('utm_')) {
          hasUtm = true;
          break;
        }
      }

      if (hasUtm) {
        const cleanUrl = window.location.origin + window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    }, 2000); // 2 seconds delay

    return () => clearTimeout(timer);
  }, []);

  // PWA Manifest and Meta Tags
  useEffect(() => {
    // Load Assistant Font
    const fontLink = document.createElement('link');
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Assistant:wght@200;300;400;600;700;800&display=swap';
    fontLink.rel = 'stylesheet';
    document.head.appendChild(fontLink);

    const manifest = {
      name: "פרסום המונים - לעסקים חרדיים",
      short_name: "פרסום המונים",
      description: "מפרסמים ומתפרסמים - קהילת פרסום חרדית",
      start_url: "/",
      display: "standalone",
      background_color: "#0f172a", // Navy
      theme_color: "#0f172a", // Navy
      orientation: "portrait",
      dir: "rtl",
      lang: "he",
      icons: [
      {
        src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%230f172a'/%3E%3Ctext x='100' y='120' font-size='100' text-anchor='middle' fill='white'%3E🚀%3C/text%3E%3C/svg%3E",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any maskable"
      },
      {
        src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' fill='%230f172a'/%3E%3Ctext x='256' y='320' font-size='280' text-anchor='middle' fill='white'%3E🚀%3C/text%3E%3C/svg%3E",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "any maskable"
      }]

    };

    const manifestBlob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
    const manifestURL = URL.createObjectURL(manifestBlob);

    let link = document.querySelector('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    link.href = manifestURL;

    // Add PWA meta tags
    const metaTags = [
    { name: 'mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
    { name: 'apple-mobile-web-app-title', content: 'פרסום המונים' },
    { name: 'theme-color', content: '#0f172a' },
    { name: 'msapplication-TileColor', content: '#0f172a' },
    { name: 'msapplication-tap-highlight', content: 'no' }];


    metaTags.forEach(({ name, content }) => {
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = name;
        document.head.appendChild(meta);
      }
      meta.content = content;
    });

    return () => {
      URL.revokeObjectURL(manifestURL);
      if (document.head.contains(fontLink)) {







        // document.head.removeChild(fontLink); // Keep font persist
      }};}, []); // גלילה לראש העמוד בכל מעבר בין דפים
  useEffect(() => {window.scrollTo(0, 0);}, [location.pathname]);
  useEffect(() => {
    base44.auth.me().
    then(setUser).
    catch(() => setUser(null)).
    finally(() => setIsCheckingAuth(false));
  }, [location.pathname]);

  // Mobile State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const isHomePage = location.pathname === createPageUrl("Home") || location.pathname === '/';

  return (
    <OnboardingProvider>
        <TourSpotlight />
        <div dir="rtl" className="min-h-screen bg-[#f7f9fc] font-assistant flex flex-col">
        <style>{`
          :root {
            --primary-navy: #11457a; /* מ'חדש blue */
            --secondary-gold: #fbc403; /* מ'חדש yellow */
            --action-teal: #11457a;
            --bg-light: #f7f9fc;
            --font-main: 'OZMaadim', 'Assistant', sans-serif;
          }
          
          body {
            font-family: var(--font-main);
            color: var(--primary-navy);
          }

          .font-assistant {
            font-family: 'OZMaadim', 'Assistant', sans-serif;
          }

          .text-navy { color: var(--primary-navy); }
          .bg-navy { background-color: var(--primary-navy); }
          
          .text-gold { color: var(--secondary-gold); }
          .bg-gold { background-color: var(--secondary-gold); }

          .text-teal { color: var(--action-teal); }
          .bg-teal { background-color: var(--action-teal); }
          .hover-bg-teal:hover { background-color: #0d3866; }

          .btn-action {
            background-color: var(--action-teal);
            color: white;
            font-weight: 700;
            border-radius: 8px;
            transition: all 0.2s ease;
          }
          .btn-action:hover {
            background-color: #0d3866;
            transform: translateY(-1px);
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          }
        `}</style>
        
        <SiteHeader
          user={user}
          isCheckingAuth={isCheckingAuth}
          onOpenMenu={() => setIsMobileMenuOpen(true)}
          onOpenAssistant={() => setIsAssistantOpen(true)} />

        <MobileSidebar
          isOpen={isMobileMenuOpen}
          onOpenChange={setIsMobileMenuOpen}
          user={user} />

        <MobileSearchDrawer
          isOpen={isSearchOpen}
          onOpenChange={setIsSearchOpen} />

            {/* the dark marquee strip was a second blue band under the header; the top strip carries the same message */}
            
            <BusinessOwnerWelcomeModal user={user} />
            <CookieBanner />
            <WhatsAppFloatingButton />
            <EmailDesignerPromoBanner user={user} />
            <AssistantDrawer open={isAssistantOpen} onOpenChange={setIsAssistantOpen} user={user} initialQuery={assistantQuery} initialIds={assistantIds} onInitialQuerySent={() => { setAssistantQuery(''); setAssistantIds([]); }} />

            <MobileBottomNav onOpenMenu={() => setIsMobileMenuOpen(true)} />
            <CategoryPanelHost />
        
        <main className="flex-grow flex flex-col">
            <AppBreadcrumbs />
            <div className="min-h-full">
              {children}
            </div>
        </main>
        
        <SiteFooter user={user} onOpenAssistant={() => setIsAssistantOpen(true)} />
      </div>
      </OnboardingProvider>);

}