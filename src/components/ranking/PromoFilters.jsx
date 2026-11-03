import React from 'react';
import SimpleMultiSelectFilter from '@/components/SimpleMultiSelectFilter';
import { Button } from '@/components/ui/button';
import { SlidersHorizontal } from 'lucide-react';

/**
 * שורת סינון למבצעים — עיר, קטגוריית-על ותת-קטגוריה.
 */
export default function PromoFilters({
    cities = [],
    categoryMap = {},
    selectedCities,
    setSelectedCities,
    selectedSupers,
    setSelectedSupers,
    selectedSubs,
    setSelectedSubs,
}) {
    const allSupers = Object.keys(categoryMap).sort();
    const subOptions = Array.from(new Set(
        (selectedSupers.length ? selectedSupers : allSupers)
            .flatMap((name) => categoryMap[name] || [])
    )).sort();

    const hasFilters = selectedCities.length > 0 || selectedSupers.length > 0 || selectedSubs.length > 0;

    const clearAll = () => {
        setSelectedCities([]);
        setSelectedSupers([]);
        setSelectedSubs([]);
    };

    return (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-6">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-slate-700 font-bold text-sm">
                    <SlidersHorizontal className="w-4 h-4 text-teal-600" />
                    סינון מבצעים
                </div>
                {hasFilters && (
                    <Button variant="ghost" size="sm" onClick={clearAll} className="text-xs text-slate-500 hover:text-red-600">
                        נקה סינון
                    </Button>
                )}
            </div>
            <div className="flex flex-wrap items-start gap-3">
                <SimpleMultiSelectFilter
                    options={cities}
                    selectedValues={selectedCities}
                    onSelectionChange={setSelectedCities}
                    title="עיר"
                />
                <SimpleMultiSelectFilter
                    options={allSupers}
                    selectedValues={selectedSupers}
                    onSelectionChange={setSelectedSupers}
                    title="קטגוריה ראשית"
                />
                <SimpleMultiSelectFilter
                    options={subOptions}
                    selectedValues={selectedSubs}
                    onSelectionChange={setSelectedSubs}
                    title="תת קטגוריה"
                />
            </div>
        </div>
    );
}