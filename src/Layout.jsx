import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Home, LayoutDashboard, Shield, LogIn, User as UserIcon, Heart, Menu, X, Search, Bot, ChevronDown } from "lucide-react";
import MobileSearchDrawer from "@/components/layout/MobileSearchDrawer";
import MobileSidebar from "@/components/layout/MobileSidebar";
import MegaMenu from "@/components/layout/MegaMenu";
import BusinessIndexMenu from "@/components/layout/BusinessIndexMenu";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import { OnboardingProvider } from "@/components/onboarding/OnboardingContext";
import TourSpotlight from "@/components/onboarding/TourSpotlight";
import HeaderSearch from "@/components/layout/HeaderSearch";
import BusinessJoinTicker from "@/components/layout/BusinessJoinTicker";
import BusinessOwnerWelcomeModal from "@/components/layout/BusinessOwnerWelcomeModal";
import CookieBanner from "@/components/layout/CookieBanner";
import AppBreadcrumbs from "@/components/layout/AppBreadcrumbs";
import WhatsAppFloatingButton from "@/components/layout/WhatsAppFloatingButton";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import AccessibilityMenu from "@/components/AccessibilityMenu";
import { Button } from "@/components/ui/button";
import { AnimatePresence, motion } from "framer-motion";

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

    // Default SEO meta tags (overridden by individual pages/businesses)
    // Google Search Console verification tags (both domains)
    useEffect(() => {
        const tags = [
            'google3d777dbb83689692',
            '-N-6xsM5Dn_ivoyzCdw0zpW_p5mYNou9NRSfpJAle6o'
        ];
        tags.forEach(content => {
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
            path === '/' ||                           // Home
            path.startsWith('/b/') ||                 // BusinessClean
            path.startsWith('/c/') ||                 // CategoryCity
            path.startsWith('/category/') ||          // CategoryBrowse
            path.startsWith('/JoinUs') ||             // JoinUs
            (segments.length === 3 && !path.startsWith('/api') && !path.startsWith('/AllReviews') && !path.startsWith('/SiteIndex')); // BusinessSeoPage
        if (!isSeoManagedPage) {
            document.title = 'פרסום המונים - עסקים חרדיים | הפלטפורמה המובילה לקהילה';
            
            const setMeta = (name, content, property = false) => {
                const attr = property ? 'property' : 'name';
                let tag = document.querySelector(`meta[${attr}="${name}"]`);
                if (!tag) { tag = document.createElement('meta'); tag.setAttribute(attr, name); document.head.appendChild(tag); }
                tag.content = content;
            };
            const setLink = (rel, href) => {
                let tag = document.querySelector(`link[rel="${rel}"]`);
                if (!tag) { tag = document.createElement('link'); tag.rel = rel; document.head.appendChild(tag); }
                tag.href = href;
            };

            setMeta('description', 'פרסום המונים - הפלטפורמה המובילה לעסקים בקהילה החרדית. מצאו עסקים מומלצים בכל תחום - שירותים, מזון, חינוך, בגדים ועוד.');
            setMeta('keywords', 'עסקים חרדיים, פרסום עסקי, קהילה חרדית, עסקים מומלצים, ישראל');
            setMeta('robots', 'index, follow');
            setMeta('og:title', 'פרסום המונים - עסקים חרדיים', true);
            setMeta('og:description', 'הפלטפורמה המובילה לעסקים בקהילה החרדית. מצאו עסקים מומלצים בכל תחום.', true);
            setMeta('og:type', 'website', true);
            setMeta('og:url', 'https://pirsum-hamonim.com' + window.location.pathname + window.location.search, true);
            setMeta('og:locale', 'he_IL', true);
            setMeta('og:site_name', 'פרסום המונים', true);
            setLink('canonical', 'https://pirsum-hamonim.com' + window.location.pathname + window.location.search);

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
                gtag('config', 'G-0JX67WSP79');
            `;
            document.head.appendChild(gaConfig);
        }
    }, []);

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
          }
        ]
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
        { name: 'msapplication-tap-highlight', content: 'no' }
      ];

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
        }
      };
    }, []);

    // גלילה לראש העמוד בכל מעבר בין דפים
    useEffect(() => {
      window.scrollTo(0, 0);
    }, [location.pathname]);

    useEffect(() => {
      base44.auth.me()
        .then(setUser)
        .catch(() => setUser(null))
        .finally(() => setIsCheckingAuth(false));
    }, [location.pathname]);

    const navItems = [
      { name: "עמוד הבית", path: createPageUrl("Home") },
      { name: "אודות", path: createPageUrl("About") },
      { name: "שאלות ותשובות", path: createPageUrl("FAQ") },
      { name: "צור קשר", path: createPageUrl("Contact") },
    ];

    // Mobile State
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const isHomePage = location.pathname === createPageUrl("Home") || location.pathname === '/';

    return (
      <OnboardingProvider>
        <TourSpotlight />
        <div dir="rtl" className="min-h-screen bg-[#F8F9FA] font-assistant flex flex-col">
        <style>{`
          :root {
            --primary-navy: #0f172a; /* Slate 900 */
            --secondary-gold: #c4a484; /* Muted Gold */
            --action-teal: #0d9488; /* Teal 600 */
            --bg-light: #F8F9FA;
            --font-main: 'Assistant', sans-serif;
          }
          
          body {
            font-family: var(--font-main);
            color: var(--primary-navy);
          }

          .font-assistant {
            font-family: 'Assistant', sans-serif;
          }

          .text-navy { color: var(--primary-navy); }
          .bg-navy { background-color: var(--primary-navy); }
          
          .text-gold { color: var(--secondary-gold); }
          .bg-gold { background-color: var(--secondary-gold); }

          .text-teal { color: var(--action-teal); }
          .bg-teal { background-color: var(--action-teal); }
          .hover-bg-teal:hover { background-color: #0f766e; } /* Teal 700 */

          .btn-action {
            background-color: var(--action-teal);
            color: white;
            font-weight: 700;
            border-radius: 8px;
            transition: all 0.2s ease;
          }
          .btn-action:hover {
            background-color: #0f766e;
            transform: translateY(-1px);
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          }
        `}</style>
        
        {/* Header */}
        <header className="bg-white shadow-sm sticky top-0 z-50 border-b border-slate-100">
          <div className="container mx-auto px-4 h-16 md:h-20 flex justify-between items-center">
            
            {/* Logo - Mobile: Left (End -> order-2), Desktop: Right (Start -> order-1) */}
            <Link to={createPageUrl("Home")} className="flex items-center gap-2 order-2 md:order-1 mr-auto md:mr-0 flex-shrink-0">
               <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight relative inline-block">
                 פרסום המונים
                 <span className="text-teal-600 text-3xl">.</span>
                 <motion.div 
                   initial={{ width: 0 }}
                   animate={{ width: "100%" }}
                   transition={{ delay: 0.5, duration: 0.8 }}
                   className="absolute -bottom-1 right-0 h-1 bg-gradient-to-r from-teal-500 to-transparent rounded-full"
                 />
               </h1>
            </Link>

            {/* Desktop Search - New Addition */}
            <div id="tour-search-desktop" className="hidden md:block flex-1 max-w-xl mx-8 order-2">
                <HeaderSearch />
            </div>

            {/* Desktop Nav */}
            <nav id="tour-nav-desktop" className="hidden md:flex items-center gap-6 order-2 flex-shrink-0">
              <Link to={createPageUrl("AgentSearch")} className="relative group">
                <div className="bg-teal-50 hover:bg-teal-100 text-teal-600 hover:text-teal-700 p-2.5 rounded-full transition-all border border-teal-100 hover:border-teal-200 shadow-sm hover:shadow-md hover:-translate-y-0.5">
                    <Bot className="w-6 h-6" />
                </div>
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500"></span>
                </span>
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                  העוזר החכם
                </div>
              </Link>
              <MegaMenu />
              <div className="w-px h-6 bg-slate-200 mx-2"></div>
              {user?.role === 'admin' && (
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="text-base font-medium transition-colors hover:text-teal-600 text-slate-600 flex items-center gap-1 whitespace-nowrap">
                      מעצב המיילים
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="center" className="w-56 p-2">
                    <Link to="/EmailDesigner?new=1">
                      <Button variant="ghost" size="sm" className="w-full justify-start mb-0.5 text-slate-700 hover:text-teal-700">מייל חדש</Button>
                    </Link>
                    <Link to="/EmailDrafts">
                      <Button variant="ghost" size="sm" className="w-full justify-start mb-0.5 text-slate-700 hover:text-teal-700">הטיוטות שלי</Button>
                    </Link>
                    <Link to="/EmailTemplates">
                      <Button variant="ghost" size="sm" className="w-full justify-start mb-0.5 text-slate-700 hover:text-teal-700">התבניות שלי</Button>
                    </Link>
                    <Link to="/EmailSent">
                      <Button variant="ghost" size="sm" className="w-full justify-start text-slate-700 hover:text-teal-700">נשלחו</Button>
                    </Link>
                  </PopoverContent>
                </Popover>
              )}
              {navItems.map((item) => (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={`text-base font-medium transition-colors hover:text-teal-600 ${
                      location.pathname === item.path ? "text-slate-900 font-bold" : "text-slate-600"
                    }`}
                  >
                    {item.name}
                  </Link>
              ))}
            </nav>
            
            {/* Actions */}
            <div className="hidden md:flex items-center gap-4 order-3 mr-6">
               {!isCheckingAuth && (
                 <>
                   {user ? (
                         <div className="flex items-center gap-4">

                           <Link to={createPageUrl("Favorites")} className="text-slate-600 hover:text-slate-900 font-medium">
                             מועדפים
                           </Link>
                           <button onClick={() => { window.location.href = createPageUrl('Dashboard'); }} className="text-slate-600 hover:text-slate-900 font-medium">
                             האיזור האישי
                           </button>
                           <Link to={createPageUrl("Dashboard")}>
                             <Button id="tour-add-business" className="bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg px-6">
                              פרסם עסק בחינם !
                             </Button>
                           </Link>
                        <Popover>
                            <PopoverTrigger asChild>
                                <button className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-bold hover:bg-slate-200 transition-colors">
                                    {user.full_name?.charAt(0) || <UserIcon className="w-5 h-5" />}
                                </button>
                            </PopoverTrigger>
                            <PopoverContent align="end" className="w-56 p-2">
                                <div className="p-2 border-b border-slate-100 mb-2">
                                    <p className="font-bold text-slate-900">{user.full_name}</p>
                                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                                </div>
                                {user.role === 'admin' && (
                                    <Link to={createPageUrl("Admin")}>
                                        <Button variant="ghost" className="w-full justify-start mb-1">
                                            <Shield className="w-4 h-4 ml-2" />
                                            ניהול
                                        </Button>
                                    </Link>
                                )}
                                <Button 
                                    variant="ghost" 
                                    className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => base44.auth.logout()}
                                >
                                    התנתק
                                </Button>
                            </PopoverContent>
                        </Popover>
                      </div>
                   ) : (
                      <div className="flex items-center gap-4">
                         <button 
                            onClick={() => base44.auth.redirectToLogin(window.location.href)}
                            className="text-slate-600 font-semibold hover:text-slate-900"
                         >
                            האיזור האישי
                         </button>
                         <Button 
                            id="tour-add-business-guest" 
                            onClick={() => base44.auth.redirectToLogin(createPageUrl("Dashboard"))}
                            className="bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg px-6 shadow-md hover:shadow-lg transition-all"
                         >
                             פרסם עסק בחינם!
                         </Button>
                      </div>
                   )}
                 </>
                 )}
                 <AccessibilityMenu />
                 </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center gap-1 order-1">
                 {/* Menu Button - Right side (Start) */}
                 <button 
                    onClick={() => setIsMobileMenuOpen(true)}
                    className="p-2 text-slate-700 hover:bg-slate-50 rounded-lg"
                 >
                    <Menu className="w-6 h-6" />
                 </button>

                  {/* Accessibility - Mobile */}
                  <AccessibilityMenu className="w-10 h-10" />

                 {/* פרסם עסק - Mobile */}
                 {!isCheckingAuth && (
                     user ? (
                         <Link to={createPageUrl("Dashboard")} className="ml-2">
                             <Button className="bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg px-3 text-xs h-8">
                                פרסם עסק בחינם !
                            </Button>
                        </Link>
                    ) : (
                        <Button
                            onClick={() => base44.auth.redirectToLogin(createPageUrl("Dashboard"))}
                            className="bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg px-3 text-xs h-8 ml-2"
                        >
                            פרסם עסק
                        </Button>
                    )
                 )}
            </div>

            {/* Logo Re-positioning for Mobile (Left side / End) */}
            {/* Note: In RTL flex, order-1 is Right, order-2 is Left. 
                Default: Logo is 1st child. 
                We want Logo to be Last visually on mobile (Left side).
                So we give Logo 'order-2' and Actions 'order-1'.
            */}
            </div>

            <MobileSidebar 
             isOpen={isMobileMenuOpen} 
             onOpenChange={setIsMobileMenuOpen} 
             user={user} 
            />

            <MobileSearchDrawer 
             isOpen={isSearchOpen} 
             onOpenChange={setIsSearchOpen}
            />
            </header>

            <BusinessJoinTicker />
            
            <BusinessOwnerWelcomeModal user={user} />
            <CookieBanner />
            <WhatsAppFloatingButton />

            <MobileBottomNav onOpenMenu={() => setIsMobileMenuOpen(true)} />
        
        <main className="flex-grow flex flex-col">
            <AppBreadcrumbs />
            <div className="min-h-full">
              {children}
            </div>
        </main>
        
        <footer className="bg-slate-900 text-white py-12 mt-auto pb-24 md:pb-12">
            <div className="container mx-auto px-4">
                <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-8">
                     <div>
                        <h2 className="text-2xl font-black mb-2">פרסום המונים.</h2>
                        <p className="text-slate-400 text-sm">הפלטפורמה המובילה לעסקים בקהילה.</p>
                     </div>
                     <div className="flex flex-wrap justify-center gap-6 md:gap-8">
                         <Link to="/SiteIndex" className="text-slate-300 hover:text-white transition-colors text-sm font-medium">מפת אתר</Link>
                         <Link to={createPageUrl("AccessibilityStatement")} className="text-slate-300 hover:text-white transition-colors text-sm font-medium">הצהרת נגישות</Link>
                         <Link to={createPageUrl("TermsOfService")} className="text-slate-300 hover:text-white transition-colors text-sm font-medium">תקנון</Link>
                         <Link to={createPageUrl("PrivacyPolicy")} className="text-slate-300 hover:text-white transition-colors text-sm font-medium">מדיניות פרטיות</Link>
                         <Link to={createPageUrl("Contact")} className="text-slate-300 hover:text-white transition-colors text-sm font-medium">צור קשר</Link>
                     </div>
                </div>
                <div className="border-t border-slate-800 pt-8 text-center md:text-right">
                    <p className="text-slate-500 text-xs">
                        &copy; {new Date().getFullYear()} פרסום המונים. כל הזכויות שמורות. נבנה עבור הקהילה.
                    </p>
                </div>
            </div>
        </footer>
      </div>
      </OnboardingProvider>
    );
}