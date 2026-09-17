import React from 'react';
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
    user,
    onNewsletterOpen,
    renderBusiness,
}) {
    const chunkSize = columns * 3; // 3 שורות שלמות בפועל
    const chunks = [];
    for (let i = 0; i < items.length; i += chunkSize) {
        chunks.push(items.slice(i, i + chunkSize));
    }

    // עמודת/רף הקטגוריות פתוחים תמיד — עמודה אחת במובייל, 3 במחשב
    const gridClass = "grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-3 gap-3 md:gap-8";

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