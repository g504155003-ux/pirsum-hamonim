import React from 'react';
import BusinessCard from '@/components/BusinessCard';
import { getIconByKey } from '@/lib/iconMap';
import { LayoutGrid } from 'lucide-react';

/**
 * מציג את המבצעים מקובצים לפי תת-קטגוריה.
 * לכל קבוצה כותרת עם שם תת-הקטגוריה והאייקון שלה (מימין),
 * והעסקים שבתוכה בסדר המקורי (מהעדכון האחרון לישן).
 */
export default function PromoCategoryGroups({
    items = [],
    superCategoryIcons = {},
    recommendationCounts = {},
    user,
    onCategoryClick,
}) {
    if (items.length === 0) {
        return (
            <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                <div className="text-5xl mb-3">📭</div>
                <h3 className="text-xl font-bold text-slate-900">אין מבצעים להצגה</h3>
            </div>
        );
    }

    const groups = [];
    const map = new Map();
    items.forEach((b) => {
        const sub = b.sub_category?.trim();
        const main = b.main_category?.trim();
        const key = sub || main || 'שונות';
        if (!map.has(key)) {
            const group = { key, iconKey: superCategoryIcons[main] || null, items: [] };
            map.set(key, group);
            groups.push(group);
        }
        map.get(key).items.push(b);
    });

    return (
        <div className="space-y-10">
            {groups.map((group) => {
                const Icon = group.iconKey ? getIconByKey(group.iconKey) : LayoutGrid;
                return (
                    <section key={group.key}>
                        <div className="flex items-center gap-3 mb-4 md:mb-5 pb-2 border-b border-slate-200">
                            <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center flex-shrink-0">
                                <Icon className="w-5 h-5 md:w-6 md:h-6" />
                            </div>
                            <h2 className="text-lg md:text-2xl font-black text-slate-900">{group.key}</h2>
                            <span className="text-xs font-bold text-slate-500 bg-slate-100 rounded-full px-2.5 py-1">
                                {group.items.length} מבצעים
                            </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
                            {group.items.map((business) => (
                                <BusinessCard
                                    key={business.id}
                                    business={business}
                                    recommendationCount={recommendationCounts[business.id] || 0}
                                    user={user}
                                    onCategoryClick={onCategoryClick}
                                    rotatePromo
                                />
                            ))}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}