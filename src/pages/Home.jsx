import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import HeroSection from '@/components/home/HeroSection';
import HomePreloader from '@/components/layout/HomePreloader';
import CategorySidebar from '@/components/home/CategorySidebar';
import MobileCategoryRail from '@/components/home/MobileCategoryRail';
import RankedSection from '@/components/home/RankedSection';
import HomeArticlesSection from '@/components/home/HomeArticlesSection';
import ToolsSection from '@/components/home/ToolsSection';
import CategoriesGrid from '@/components/home/CategoriesGrid';
import ListPromoStrip from '@/components/home/ListPromoStrip';
import WhyJoinSection from '@/components/home/WhyJoinSection';
import RecentReviews from '@/components/home/RecentReviews';
import CommunityStats from '@/components/home/CommunityStats';
import NewsletterSignupModal from '@/components/home/NewsletterSignupModal';
import { useHomeData } from '@/hooks/useHomeData';
import { useOnboarding } from "@/components/onboarding/OnboardingContext";
import { Flame, Star, Eye, Sparkles, Megaphone, Heart } from 'lucide-react';

const slugify = (name) => (name || '').trim().replace(/\s+/g, '-');

const RANKING_SECTIONS = [
    { id: 'promos-section', title: 'יש לנו מבצע בשבילך', subtitle: 'מבצעים חמים והנחות עדכניות שעלו לאחרונה מבעלי העסקים', to: '/rankings/promos', buttonText: 'לכל המבצעים', key: 'promos', icon: Flame, iconClassName: 'text-orange-500' },
    { id: 'recommended-section', title: 'המומלצים ביותר', subtitle: 'העסקים שקיבלו את מירב ההמלצות מהקהילה', to: '/rankings/recommended', buttonText: 'לכל העסקים המומלצים', key: 'recommended', icon: Star, iconClassName: 'text-amber-500' },
    { id: 'viewed-section', title: 'הנצפים ביותר', subtitle: 'העסקים שגולשים צפו בהם הכי הרבה בתקופה האחרונה', to: '/rankings/viewed', buttonText: 'לכל העסקים הנצפים', key: 'viewed', icon: Eye, iconClassName: 'text-sky-500' },
    { id: 'newest-section', title: 'החדשים ביותר', subtitle: 'עסקים ובעלי מקצוע שהצטרפו לאחרונה לפלטפורמה', to: '/newest', buttonText: 'לכל העסקים החדשים', key: 'newest', icon: Sparkles, iconClassName: 'text-violet-500' },
    { id: 'promoting-section', title: 'עסקים שמקדמים', subtitle: 'עסקים שמקדמים את עצמם באופן פעיל ושולחים עדכונים ללקוחות', to: '/rankings/promoting', buttonText: 'לכל העסקים שמקדמים', key: 'promoting', icon: Megaphone, iconClassName: 'text-rose-500' },
    { id: 'favorites-section', title: 'המועדפים ביותר', subtitle: 'העסקים שהכי הרבה גולשים שמרו כמועדפים אצלם', to: '/rankings/favorites', buttonText: 'לכל המועדפים', key: 'favorites', icon: Heart, iconClassName: 'text-red-500' },
];

export default function HomePage() {
    const { startTour } = useOnboarding();
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState(null);
    const [isNewsletterOpen, setIsNewsletterOpen] = useState(false);
    const [mobileRailCollapsed, setMobileRailCollapsed] = useState(false);

    // המלצות אחרונות — למקטע "מה אומרים בקהילה"
    const { data: recentReviews = [] } = useQuery({
        queryKey: ['homeRecentReviews'],
        queryFn: async () => {
            try {
                const res = await base44.entities.Recommendation.filter(
                    { admin_approved: true },
                    { sort: '-created_date', limit: 3, fields: ['id', 'business_id', 'business_name', 'display_name', 'rating', 'comment', 'created_date'] }
                );
                return Array.isArray(res) ? res : (res?.items ?? []);
            } catch {
                return [];
            }
        },
        staleTime: 1000 * 60 * 5,
    });

    const {
        businesses,
        recommendationCounts,
        mainCategoryMap,
        superCategoryIcons,
        superCategoriesForGrid,
        promos,
        recommended,
        viewed,
        newest,
        promoting,
        favorites,
        hideBusinessCounts,
        isLoading,
    } = useHomeData();

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => setUser(null));
    }, []);

    // סיור היכרות — רק במחשב ובטאבלט: יעדי הסיור קיימים רק בפריסה הרחבה,
    // ובטלפון אין לפתוח חלון נוסף בכניסה (באנר העוגיות הוא החלון היחיד).
    useEffect(() => {
        if (window.matchMedia('(max-width: 767px)').matches) return;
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

    // הפניה מ-q לדף החיפוש
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const q = params.get('q');
        if (q) {
            navigate(`/Search?q=${encodeURIComponent(q)}`, { replace: true });
        }
    }, [location.search, navigate]);

    // SEO
    useEffect(() => {
        document.title = "פרסום המונים - הקהילה של העסקים החרדיים | פרסום הדדי";
        const description = "פלטפורמת הפרסום השיתופית המובילה למגזר החרדי. מצאו מבצעים, עסקים מומלצים, נצפים וחדשים, ובעלי עסק? הצטרפו לקהילה עסקית תומכת.";
        let m = document.querySelector('meta[name="description"]');
        if (!m) { m = document.createElement('meta'); m.name = "description"; document.head.appendChild(m); }
        m.content = description;
    }, []);

    // ניווט מלוח הקטגוריות הימני — בחירת קטגוריית-על/תת-קטגוריה מובילה לעמוד הקטגוריה
    const handleCategoryNav = (values) => {
        if (!values || values.length === 0) return;
        const val = values[0];
        // האם זו קטגוריית-על?
        const isSuper = Object.prototype.hasOwnProperty.call(mainCategoryMap, val);
        if (isSuper) {
            navigate(`/category/${encodeURIComponent(slugify(val))}`);
        } else {
            // תת-קטגוריה — מצא את קטגוריית-העל שמכילה אותה
            const parent = Object.entries(mainCategoryMap).find(([, subs]) => Array.isArray(subs) && subs.includes(val))?.[0];
            if (parent) {
                navigate(`/category/${encodeURIComponent(slugify(parent))}/${encodeURIComponent(slugify(val))}`);
            } else {
                navigate(`/category/${encodeURIComponent(slugify(val))}`);
            }
        }
    };

    const handleCategoryClick = (cat) => {
        const slug = slugify(cat);
        if (slug) navigate(`/category/${encodeURIComponent(slug)}`);
    };

    const rankedData = { promos, recommended, viewed, newest, promoting, favorites };

    // בניית רצף המקטעים עם רצועות ההצטרפות לסירוגין ביניהם
    const sections = RANKING_SECTIONS.filter(s => {
        const data = rankedData[s.key];
        return isLoading || (data && data.length > 0);
    });

    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <HomePreloader />
            <HeroSection />

            <main className="w-full bg-[#F8F9FA]">
                <div className="container mx-auto px-4 py-8 md:py-12">
                    <div id="home-rail-row" className="flex gap-3 lg:gap-6">
                        {/* לוח הניווט הימני — נשאר ללא שינוי (מחשב) */}
                        <aside className="hidden lg:block w-60 shrink-0">
                            <div className="sticky top-40">
                                <CategorySidebar
                                    mainCategoryMap={mainCategoryMap || {}}
                                    iconMap={superCategoryIcons || {}}
                                    selectedValues={[]}
                                    onChange={handleCategoryNav}
                                />
                            </div>
                        </aside>
                        {/* מובייל/טאבלט: פס קטגוריות דביק מימין */}
                        <MobileCategoryRail
                            mainCategoryMap={mainCategoryMap || {}}
                            iconMap={superCategoryIcons || {}}
                            selectedValues={[]}
                            onChange={handleCategoryNav}
                            collapsed={mobileRailCollapsed}
                            onCollapsedChange={setMobileRailCollapsed}
                            onReopen={() => {
                                const el = document.getElementById('home-rail-row');
                                if (el) {
                                    const y = el.getBoundingClientRect().top + window.pageYOffset - 90;
                                    window.scrollTo({ top: y, behavior: 'smooth' });
                                }
                            }}
                        />

                        <div className="flex-1 min-w-0 space-y-10 md:space-y-16">
                            {sections.map((s, idx) => {
                                const data = rankedData[s.key];
                                const stripVariant = idx % 2 === 0 ? 'business' : 'newsletter';
                                return (
                                    <React.Fragment key={s.key}>
                                        <RankedSection
                                            id={s.id}
                                            title={s.title}
                                            subtitle={s.subtitle}
                                            to={s.to}
                                            buttonText={s.buttonText}
                                            icon={s.icon}
                                            iconClassName={s.iconClassName}
                                            items={data}
                                            user={user}
                                            recommendationCounts={recommendationCounts}
                                            onCategoryClick={handleCategoryClick}
                                            isLoading={isLoading}
                                            rotatePromo={s.key === 'promos'}
                                        />
                                        {idx === 0 && <HomeArticlesSection />}
                                        {idx < sections.length - 1 && (
                                            <ListPromoStrip
                                                variant={stripVariant}
                                                user={user}
                                                onNewsletterOpen={() => setIsNewsletterOpen(true)}
                                            />
                                        )}
                                    </React.Fragment>
                                );
                            })}

                            {sections.length === 0 && <HomeArticlesSection />}

                            {/* הכלים שלנו */}
                            <ToolsSection />

                            {/* הקטגוריות */}
                            <CategoriesGrid superCategories={superCategoriesForGrid} />
                        </div>
                    </div>
                </div>

                {/* הגדל את העסק שלך בתוך הקהילה — ריבוע שחור קיים, כותרת מעודכנת */}
                <WhyJoinSection hideBusinessCount={hideBusinessCounts} />

                {/* מה אומרים בקהילה — המלצות אחרונות */}
                <RecentReviews reviews={recentReviews} />

                {/* נתוני קהילה + אינדקס עסקים והצטרפות */}
                <CommunityStats />
            </main>

            <NewsletterSignupModal open={isNewsletterOpen} onClose={() => setIsNewsletterOpen(false)} />
        </div>
    );
}