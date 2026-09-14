import React from 'react';
import { cn } from '@/lib/utils';
import ListPromoStrip from './ListPromoStrip';

/**
 * מציג רשימת עסקים בקבוצות של 3 שורות בפועל (לפי מספר העמודות במסך),
 * ומשלב בין הקבוצות פס פרסומי ברוחב מלא, לסירוגין:
 * פעם "בעל עסק? הצטרף אלינו!" ופעם "הצטרפות לניוזלטר המבצעים".
 * פס מוצג רק לאחר 3 שורות שלמות — קבוצה חלקית בסוף הרשימה אינה מקבלת פס.
 */
export default function BusinessListPromo({
    items = [],
    columns = 3,
    categorySidebarOpen,
    mobileRailOpen,
    user,
    onNewsletterOpen,
    renderBusiness,
}) {
    const chunkSize = columns * 3; // 3 שורות שלמות בפועל
    const chunks = [];
    for (let i = 0; i < items.length; i += chunkSize) {
        chunks.push(items.slice(i, i + chunkSize));
    }

    const gridClass = cn(
        "grid gap-3 md:gap-8",
        mobileRailOpen ? "grid-cols-1" : "grid-cols-2",
        "lg:grid-cols-3",
        categorySidebarOpen ? "xl:grid-cols-3" : "xl:grid-cols-4"
    );

    if (items.length === 0) return null;

    return (
        <div className="space-y-3 md:space-y-8">
            {chunks.map((chunk, chunkIndex) => {
                const isFullChunk = chunk.length === chunkSize;
                const stripVariant = chunkIndex % 2 === 0 ? 'business' : 'newsletter';
                return (
                    <React.Fragment key={chunkIndex}>
                        <div className={gridClass}>
                            {chunk.map((business) => renderBusiness(business))}
                        </div>
                        {isFullChunk && (
                            <ListPromoStrip
                                variant={stripVariant}
                                user={user}
                                onNewsletterOpen={onNewsletterOpen}
                            />
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
}