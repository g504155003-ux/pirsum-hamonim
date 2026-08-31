import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { createLandingPageUrl } from '@/lib/landingPageSlug';
import { ExternalLink, Pencil, LayoutTemplate, Search, CheckCircle2, Circle, RefreshCw } from 'lucide-react';

export default function AdminLandingPages() {
    const [landingPages, setLandingPages] = useState([]);
    const [businesses, setBusinesses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterMode, setFilterMode] = useState('all'); // all | active_as_business | standalone_only | business_no_active | business_has_active

    const loadData = async () => {
        setLoading(true);
        try {
            const [pages, activeBusinesses] = await Promise.all([
                base44.entities.LandingPage.list('-updated_date', 500),
                base44.entities.Business.filter({ is_active: true }, '-updated_date', 500)
            ]);
            setLandingPages(pages);
            setBusinesses(activeBusinesses);
        } catch (e) {
            console.error('Failed to load landing pages:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    const businessMap = useMemo(() => {
        const map = new Map();
        businesses.forEach(b => map.set(b.id, b));
        return map;
    }, [businesses]);

    // Determine which businesses have at least one active landing page (page.is_active === true)
    const businessHasActivePage = useMemo(() => {
        const set = new Set();
        landingPages.forEach(p => { if (p.is_active) set.add(p.business_id); });
        return set;
    }, [landingPages]);

    // Group landing pages by business — a business may have multiple pages
    const rows = useMemo(() => {
        const result = [];
        for (const page of landingPages) {
            const business = businessMap.get(page.business_id);
            // Only show pages belonging to active businesses
            if (!business) continue;
            result.push({
                page,
                business,
                isUsedAsBusinessPage: page.is_active === true,
            });
        }
        return result;
    }, [landingPages, businessMap]);

    const filtered = useMemo(() => {
        let list = rows;
        if (filterMode === 'active_as_business') {
            list = list.filter(r => r.isUsedAsBusinessPage);
        } else if (filterMode === 'standalone_only') {
            list = list.filter(r => !r.isUsedAsBusinessPage);
        } else if (filterMode === 'business_no_active') {
            // Businesses that have landing pages but none is set as the business page
            list = list.filter(r => !businessHasActivePage.has(r.business.id));
        } else if (filterMode === 'business_has_active') {
            // Businesses that have a landing page connected as the business page
            list = list.filter(r => businessHasActivePage.has(r.business.id));
        }
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            list = list.filter(r =>
                r.business.name?.toLowerCase().includes(q) ||
                r.page.name?.toLowerCase().includes(q) ||
                r.business.owner_email?.toLowerCase().includes(q)
            );
        }
        return list;
    }, [rows, search, filterMode, businessHasActivePage]);

    const stats = useMemo(() => {
        const businessIds = new Set(rows.map(r => r.business.id));
        const businessesWithActive = new Set();
        const businessesWithoutActive = new Set();
        businessIds.forEach(bid => {
            if (businessHasActivePage.has(bid)) businessesWithActive.add(bid);
            else businessesWithoutActive.add(bid);
        });
        return {
            total: rows.length,
            asBusinessPage: rows.filter(r => r.isUsedAsBusinessPage).length,
            standalone: rows.filter(r => !r.isUsedAsBusinessPage).length,
            businessesNoActive: businessesWithoutActive.size,
            businessesHasActive: businessesWithActive.size,
        };
    }, [rows, businessHasActivePage]);

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <LayoutTemplate className="w-5 h-5 text-teal-600" />
                            דפי נחיתה שנוצרו על ידי בעלי עסקים
                        </CardTitle>
                        <p className="text-sm text-slate-500 mt-1">
                            סה"כ {stats.total} דפים · {stats.asBusinessPage} משמשים כדף העסק · {stats.standalone} עצמאיים
                        </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
                        <RefreshCw className={`w-4 h-4 ml-1 ${loading ? 'animate-spin' : ''}`} />
                        רענן
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 mb-4">
                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="חיפוש לפי שם עסק, דף או מייל..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pr-9"
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        <Button
                            size="sm"
                            variant={filterMode === 'all' ? 'default' : 'outline'}
                            onClick={() => setFilterMode('all')}
                        >
                            הכל ({stats.total})
                        </Button>
                        <Button
                            size="sm"
                            variant={filterMode === 'active_as_business' ? 'default' : 'outline'}
                            onClick={() => setFilterMode('active_as_business')}
                        >
                            כדף עסק ({stats.asBusinessPage})
                        </Button>
                        <Button
                            size="sm"
                            variant={filterMode === 'standalone_only' ? 'default' : 'outline'}
                            onClick={() => setFilterMode('standalone_only')}
                        >
                            עצמאיים ({stats.standalone})
                        </Button>
                        <Button
                            size="sm"
                            variant={filterMode === 'business_no_active' ? 'default' : 'outline'}
                            onClick={() => setFilterMode('business_no_active')}
                            title="עסקים שיש להם דפי נחיתה אך אף אחד מהם לא מוגדר כדף העסק"
                        >
                            ללא דף פעיל ({stats.businessesNoActive})
                        </Button>
                        <Button
                            size="sm"
                            variant={filterMode === 'business_has_active' ? 'default' : 'outline'}
                            onClick={() => setFilterMode('business_has_active')}
                            title="עסקים שיש להם דף נחיתה שמוצג כדף העסק"
                        >
                            עם דף פעיל ({stats.businessesHasActive})
                        </Button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <RefreshCw className="w-6 h-6 animate-spin text-slate-400" />
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                        <LayoutTemplate className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                        <p>אין דפי נחיתה להצגה</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-600 text-right">
                                    <th className="pb-2 pr-2 font-medium">שם העסק</th>
                                    <th className="pb-2 pr-2 font-medium">שם דף הנחיתה</th>
                                    <th className="pb-2 pr-2 font-medium">בעל העסק</th>
                                    <th className="pb-2 pr-2 font-medium text-center">סטטוס</th>
                                    <th className="pb-2 pr-2 font-medium text-center">פעולות</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(({ page, business, isUsedAsBusinessPage }) => (
                                    <tr key={page.id} className="border-b border-slate-100 hover:bg-slate-50">
                                        <td className="py-3 pr-2">
                                            <div className="flex items-center gap-1.5">
                                                <a
                                                    href={createBusinessUrl(business.id, business.name)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="font-medium text-slate-900 hover:text-teal-600 hover:underline"
                                                >
                                                    {business.name}
                                                </a>
                                                <ExternalLink className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                            </div>
                                        </td>
                                        <td className="py-3 pr-2 text-slate-700">
                                            {page.name || 'ללא שם'}
                                        </td>
                                        <td className="py-3 pr-2 text-slate-500 text-xs">
                                            {business.owner_email || '—'}
                                        </td>
                                        <td className="py-3 pr-2 text-center">
                                            {isUsedAsBusinessPage ? (
                                                <Badge className="bg-teal-100 text-teal-700 hover:bg-teal-100">
                                                    <CheckCircle2 className="w-3 h-3 ml-1" />
                                                    דף העסק
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-slate-500">
                                                    <Circle className="w-3 h-3 ml-1" />
                                                    עצמאי
                                                </Badge>
                                            )}
                                        </td>
                                        <td className="py-3 pr-2">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <a
                                                    href={createLandingPageUrl(business, page.name, page.id)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-teal-600 transition-colors"
                                                    title="צפייה בדף הנחיתה"
                                                >
                                                    <ExternalLink className="w-4 h-4" />
                                                    צפייה
                                                </a>
                                                <span className="text-slate-200">|</span>
                                                <a
                                                    href={`/LandingPageEditor/${business.id}/${page.id}`}
                                                    className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-teal-600 transition-colors"
                                                    title="עריכת דף הנחיתה"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                    עריכה
                                                </a>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}