import React from 'react';
import CategorySidebar from './CategorySidebar';

/**
 * MobileCategoryRail
 * Mobile/tablet-only (<lg): a narrow sticky category rail on the right side.
 * תמיד פתוח — אין אפשרות קריסה או הסתרה.
 */
export default function MobileCategoryRail({
    mainCategoryMap,
    iconMap,
    selectedValues,
    onChange,
}) {
    return (
        <div className="lg:hidden shrink-0 w-40 md:w-60 self-start">
            <div className="sticky top-20">
                <CategorySidebar
                    mainCategoryMap={mainCategoryMap}
                    iconMap={iconMap}
                    selectedValues={selectedValues}
                    onChange={onChange}
                />
            </div>
        </div>
    );
}