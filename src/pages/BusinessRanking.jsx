import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useHomeData } from '@/hooks/useHomeData';
import RankedBusinessGrid from '@/components/home/RankedBusinessGrid';
import PromoFilters from '@/components/ranking/PromoFilters';
import PromoCategoryGroups from '@/components/ranking/PromoCategoryGroups';
import { base44 } from '@/api/base44Client';
import { useState } from 'react';

const CONFIG = {
    promos: {
        title: 'כל המבצעים הפעילים',
        subtitle: 'עסקים עם מבצע פעיל — מוצגים מהעדכון האחרון לישן',
        metaDesc: 'רשימת כל העסקים עם מבצעים פעילים בקהילה החרדית — תמונות ומסמכי מבצע, מסודרים מהעדכון האחרון.',
    },
    recommended: {
        title: 'כל העסקים המומלצים',
        subtitle: 'מסודרים לפי מספר ההמלצות, מהגבוה לנמוך',
        metaDesc: 'כל העסקים בעלי ההמלצות בקהילה החרדית, מסודרים מהמומלץ ביותר לנמוך.',
    },
    viewed: {
        title: 'כל העסקים הנצפים',
        subtitle: 'מסודרים לפי מספר הצפיות, מהגבוה לנמוך',
        metaDesc: 'כל העסקים בקהילה החרדית מסודרים לפי מספר צפיות, מהנצפה ביותר לנמוך.',
    },
    promoting: {
        title: 'כל העסקים שמקדמים',
        subtitle: 'תחילה עסקים בתשלום, ולאחר מכן לפי פעילות קידום — מהגבוה לנמוך',
        metaDesc: 'דירוג עסקים לפי פעילות קידום: עסקים בתשלום ולאחר מכן עסקים ששלחו את מספר המיילים הרב ביותר.',
    },
    favorites: {
        title: 'כל העסקים המועדפים',
        subtitle: 'מסודרים לפי מספר שמירות למועדפים, מהגבוה לנמוך',
        metaDesc: 'כל העסקים שנשמרו הכי הרבה פעמים למועדפים בקהילה החרדית, מסודרים מהגבוה לנמוך.',
    },
};

export default function BusinessRanking() {
    const { type } = useParams();
    const cfg = CONFIG[type] || CONFIG.viewed;
    const { businesses, recommendationCounts, superCategoryIcons, promos, recommended, viewed, promoting, favorites, isLoading } = useHomeData();
    const [user, setUser] = useState(null);
    const [selectedCities, setSelectedCities] = useState([]);
    const [selectedSupers, setSelectedSupers] = useState([]);
    const [selectedSubs, setSelectedSubs] = useState([]);

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => setUser(null));
    }, []);

    useEffect(() => {
        document.title = `${cfg.title} | פרסום המונים`;
        let m = document.querySelector('meta[name="description"]');
        if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
        m.content = cfg.metaDesc;
    }, [cfg.title, cfg.metaDesc]);

    const items = {
        promos,
        recommended,
        viewed,
        promoting,
        favorites,
    }[type] || [];

    const matchesFilters = (b) => {
        const cityMatch = selectedCities.length === 0 ||
            selectedCities.some((city) =>
                (b.locations || []).includes(city) ||
                (b.addresses || []).some((a) => a.city === city)
            );
        const superMatch = selectedSupers.length === 0 || selectedSupers.includes(b.main_category?.trim());
        const subMatch = selectedSubs.length === 0 || selectedSubs.includes(b.sub_category?.trim());
        return cityMatch && superMatch && subMatch;
    };

    const visibleItems = type === 'promos' ? items.filter(matchesFilters) : items;

    const handleCategoryClick = (cat) => {
        const slug = (cat || '').trim().replace(/\s+/g, '-');
        if (slug && typeof window !== 'undefined') {
            window.location.href = `/category/${encodeURIComponent(slug)}`;
        }
    };

    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <div className="bg-white border-b border-slate-100">
                <div className="container mx-auto px-4 py-8 md:py-10">
                    <nav className="text-xs text-slate-400 mb-2">
                        <Link to="/" className="hover:text-teal-600">עמוד הבית</Link>
                        <span className="mx-1">/</span>
                        <span className="text-slate-600">{cfg.title}</span>
                    </nav>
                    <h1 className="text-2xl md:text-4xl font-black text-slate-900">{cfg.title}</h1>
                    <p className="text-slate-500 mt-1">{cfg.subtitle}</p>
                </div>
            </div>
            <div className="container mx-auto px-4 py-8 md:py-12">
                {type === 'promos' && !isLoading && (
                    <PromoFilters
                        items={promos}
                        selectedCities={selectedCities}
                        setSelectedCities={setSelectedCities}
                        selectedSupers={selectedSupers}
                        setSelectedSupers={setSelectedSupers}
                        selectedSubs={selectedSubs}
                        setSelectedSubs={setSelectedSubs}
                    />
                )}
                {isLoading ? (
                    <RankedBusinessGrid
                        items={[]}
                        user={user}
                        recommendationCounts={recommendationCounts}
                        onCategoryClick={handleCategoryClick}
                        isLoading
                    />
                ) : type === 'promos' ? (
                    <PromoCategoryGroups
                        items={visibleItems}
                        superCategoryIcons={superCategoryIcons}
                        recommendationCounts={recommendationCounts}
                        user={user}
                        onCategoryClick={handleCategoryClick}
                    />
                ) : (
                    <RankedBusinessGrid
                        items={visibleItems}
                        user={user}
                        recommendationCounts={recommendationCounts}
                        onCategoryClick={handleCategoryClick}
                        isLoading={false}
                    />
                )}
            </div>
        </div>
    );
}