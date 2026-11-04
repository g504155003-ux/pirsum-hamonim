import React from 'react';
import SimpleMultiSelectFilter from '@/components/SimpleMultiSelectFilter';
import { Button } from '@/components/ui/button';
import { SlidersHorizontal } from 'lucide-react';

/**
 * שורת סינון למבצעים — עיר, קטגוריית-על ותת-קטגוריה.
 * האפשרויות נגזרות אך ורק מהמבצעים שמוצגים בפועל, ומתעדכנות לפי הסינון הפעיל.
 */
export default function PromoFilters({
    items = [],
    selectedCities,
    setSelectedCities,
    selectedSupers,
    setSelectedSupers,
    selectedSubs,
    setSelectedSubs,
}) {
    const citiesOf = (b) => [
        ...(b.locations || []),
        ...(b.addresses || []).map((a) => a.city).filter(Boolean),
    ];
    const uniqSorted = (arr) => Array.from(new Set(arr.filter(Boolean))).sort((a, b) => a.localeCompare(b, 'he'));

    const matchCity = (b) =>
        selectedCities.length === 0 ||
        selectedCities.some((city) =>
            (b.locations || []).includes(city) ||
            (b.addresses || []).some((a) => a.city === city)
        );
    const matchSuper = (b) =>
        selectedSupers.length === 0 || selectedSupers.includes(b.main_category?.trim());
    const matchSub = (b) =>
        selectedSubs.length === 0 || selectedSubs.includes(b.sub_category?.trim());

    const cityOptions = uniqSorted(
        items.filter((b) => matchSuper(b) && matchSub(b)).flatMap(citiesOf)
    );
    const superOptions = uniqSorted(
        items.filter((b) => matchCity(b) && matchSub(b)).map((b) => b.main_category?.trim())
    );
    const subOptions = selectedSupers.length
        ? uniqSorted(
              items
                  .filter((b) => matchCity(b) && matchSuper(b))
                  .map((b) => b.sub_category?.trim())
          )
        : [];

    const handleSupersChange = (values) => {
        setSelectedSupers(values);
        if (values.length === 0) {
            setSelectedSubs([]);
            return;
        }
        setSelectedSubs((prev) =>
            prev.filter((sub) =>
                items.some(
                    (b) => values.includes(b.main_category?.trim()) && b.sub_category?.trim() === sub
                )
            )
        );
    };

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
                    options={cityOptions}
                    selectedValues={selectedCities}
                    onSelectionChange={setSelectedCities}
                    title="עיר"
                />
                <SimpleMultiSelectFilter
                    options={superOptions}
                    selectedValues={selectedSupers}
                    onSelectionChange={handleSupersChange}
                    title="קטגוריה ראשית"
                />
                {selectedSupers.length > 0 && subOptions.length > 0 && (
                    <SimpleMultiSelectFilter
                        options={subOptions}
                        selectedValues={selectedSubs}
                        onSelectionChange={setSelectedSubs}
                        title="תת קטגוריה"
                    />
                )}
            </div>
        </div>
    );
}