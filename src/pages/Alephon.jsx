import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { differenceInDays, addDays } from 'date-fns';
import AlephonCoverPage from '@/components/alephon/AlephonCoverPage';
import AlephonLetterIndex from '@/components/alephon/AlephonLetterIndex';
import AlephonCategoryIndex from '@/components/alephon/AlephonCategoryIndex';
import AlephonBusinessPages from '@/components/alephon/AlephonBusinessPages';

export default function Alephon() {
    useEffect(() => {
        document.title = "האלפון של פרסום המונים";
    }, []);

    const { data: activeBusinesses = [], isLoading: isBusinessesLoading } = useQuery({
        queryKey: ['activeBusinessesAlephon'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }, undefined, 1000),
        staleTime: 1000 * 60 * 5,
    });

    const { data: allRecommendations = [], isLoading: isRecsLoading } = useQuery({
        queryKey: ['approvedRecommendationsAlephon'],
        queryFn: () => base44.entities.Recommendation.filter({ admin_approved: true, business_owner_approved: true }),
        staleTime: 1000 * 60 * 5,
    });

    const isLoading = isBusinessesLoading || isRecsLoading;

    const recommendationCounts = useMemo(() => {
        const counts = {};
        (Array.isArray(allRecommendations) ? allRecommendations : []).forEach(rec => {
            if (rec?.business_id) counts[rec.business_id] = (counts[rec.business_id] || 0) + 1;
        });
        return counts;
    }, [allRecommendations]);

    const isBusinessActiveSubscription = (business) => {
        if (!business.is_active) return false;
        if (!business.current_month_start_date) {
            return (business.total_recipients_sent || 0) > 0;
        }
        const monthStart = new Date(business.current_month_start_date);
        const historyCount = (business.recipients_history || []).length;
        const totalSentValid = historyCount > 0 ? historyCount : (business.total_recipients_sent || 0);
        const monthsEarned = Math.floor(totalSentValid / 7);
        const monthEnd = addDays(monthStart, monthsEarned * 30);
        return differenceInDays(monthEnd, new Date()) >= 0;
    };

    const validBusinesses = useMemo(() => {
        return (Array.isArray(activeBusinesses) ? activeBusinesses : [])
            .filter(b => b && typeof b === 'object')
            .filter(isBusinessActiveSubscription)
            .sort((a, b) => {
                const catA = (a.main_category || (a.categories && a.categories[0]) || 'תתת').trim();
                const catB = (b.main_category || (b.categories && b.categories[0]) || 'תתת').trim();
                const cmp = catA.localeCompare(catB, 'he');
                if (cmp !== 0) return cmp;
                return (a.name || '').localeCompare(b.name || '', 'he');
            });
    }, [activeBusinesses]);

    // Build pages structure: each business gets half a page → 2 businesses per page
    // Pages: 1=cover, 2=letter index, 3=category index, 4+ = businesses
    const businessPages = useMemo(() => {
        const pages = [];
        for (let i = 0; i < validBusinesses.length; i += 2) {
            pages.push({
                pageNumber: i / 2 + 4, // starts at page 4
                top: validBusinesses[i],
                bottom: validBusinesses[i + 1] || null,
                category: validBusinesses[i].main_category || (validBusinesses[i].categories && validBusinesses[i].categories[0]) || ''
            });
        }
        return pages;
    }, [validBusinesses]);

    // Map: category → first page number
    const categoryPageMap = useMemo(() => {
        const map = {};
        businessPages.forEach(page => {
            const topCat = page.top?.main_category || (page.top?.categories && page.top.categories[0]) || '';
            const botCat = page.bottom?.main_category || (page.bottom?.categories && page.bottom.categories[0]) || '';
            if (topCat && !map[topCat]) map[topCat] = page.pageNumber;
            if (botCat && !map[botCat]) map[botCat] = page.pageNumber;
        });
        return map;
    }, [businessPages]);

    // Map: category (all) → list of page numbers
    const categoryAllPagesMap = useMemo(() => {
        const map = {};
        businessPages.forEach(page => {
            const cats = new Set();
            [page.top, page.bottom].forEach(b => {
                if (!b) return;
                if (b.main_category) cats.add(b.main_category);
                (b.categories || []).forEach(c => cats.add(c));
            });
            cats.forEach(cat => {
                if (!map[cat]) map[cat] = new Set();
                map[cat].add(page.pageNumber);
            });
        });
        const result = {};
        Object.entries(map).forEach(([k, v]) => {
            result[k] = Array.from(v).sort((a, b) => a - b);
        });
        return result;
    }, [businessPages]);

    if (isLoading) {
        return (
            <div dir="rtl" className="min-h-screen bg-slate-100 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-bold text-lg">טוען את האלפון...</p>
                </div>
            </div>
        );
    }

    return (
        <div dir="rtl" className="min-h-screen bg-slate-200 py-8 px-4">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-black text-slate-900 mb-1">האלפון של פרסום המונים</h1>
                    <p className="text-slate-500 text-sm">{validBusinesses.length} עסקים פעילים • {businessPages.length + 3} עמודים</p>
                </div>

                {/* Cover Page */}
                <AlephonCoverPage />

                {/* Letter Index - Page 2 */}
                <AlephonLetterIndex categoryPageMap={categoryPageMap} />

                {/* Category Index - Page 3 */}
                <AlephonCategoryIndex categoryAllPagesMap={categoryAllPagesMap} />

                {/* Business Pages */}
                <AlephonBusinessPages businessPages={businessPages} recommendationCounts={recommendationCounts} />
            </div>
        </div>
    );
}