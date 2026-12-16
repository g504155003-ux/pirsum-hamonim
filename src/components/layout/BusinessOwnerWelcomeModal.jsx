import { getPublicRecommendations } from '@/lib/publicRecommendations';
import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ArrowLeft } from "lucide-react";
import { Button, Dot } from "@/components/ds";

// Welcome-back summary for business owners (once per session).
// Redesigned in the מ׳חדש language (23.11.2026): typographic numbers, one featured next step, two quiet tips.

const fmt = (n) => Number(n || 0).toLocaleString('he-IL');

const Stat = ({ value, label }) => (
    <div className="min-w-0">
        <div className="text-[40px] font-black leading-none tracking-tight text-[var(--ds-blue)]">{fmt(value)}</div>
        <div className="mt-1.5 text-[13px] font-semibold text-[var(--ds-ink-muted)]">{label}</div>
    </div>
);

const TIPS = [
    { title: 'בקשו המלצה מלקוח מרוצה', text: 'כל המלצה מאושרת בונה אמון ומופיעה בדף העסק.' },
    { title: 'פרסמו יותר, עלו גבוה יותר', text: 'עסקים שמפרסמים באופן קבוע מופיעים גבוה יותר באתר.' },
];

export default function BusinessOwnerWelcomeModal({ user }) {
    const [isOpen, setIsOpen] = useState(false);
    const [stats, setStats] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (!user) return;

        // shown once per session
        const hasShown = sessionStorage.getItem('businessOwnerWelcomeShown');
        if (hasShown) return;

        const checkBusiness = async () => {
            try {
                const businesses = await base44.entities.Business.filter({ owner_email: user.email });

                // only approved, active businesses have data to show
                const activeBusinesses = (businesses || []).filter(
                    (b) => b.is_active === true && !b.is_draft
                );
                if (!activeBusinesses.length) return;

                const recs = await getPublicRecommendations({ business_ids: activeBusinesses.map((b) => b.id) });

                const items = activeBusinesses.map((b) => ({
                    id: b.id,
                    name: b.name,
                    recommendationCount: recs.filter(
                        (r) => r.business_id === b.id && r.admin_approved && r.business_owner_approved
                    ).length,
                    totalViews: b.view_count || 0
                }));

                setStats({
                    businesses: items,
                    totalRecommendations: items.reduce((s, b) => s + b.recommendationCount, 0),
                    totalViews: items.reduce((s, b) => s + b.totalViews, 0)
                });

                setIsOpen(true);
                sessionStorage.setItem('businessOwnerWelcomeShown', 'true');
            } catch (error) {
                console.error("Failed to check business stats for welcome modal", error);
            }
        };

        checkBusiness();
    }, [user]);

    if (!stats) return null;

    const goToDashboard = () => {
        setIsOpen(false);
        navigate(createPageUrl("Dashboard"));
    };

    const isMultiple = stats.businesses.length > 1;
    const firstName = (user.full_name || '').trim().split(/\s+/)[0];
    const single = stats.businesses[0];

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent
                dir="rtl"
                className="ds-root gap-0 overflow-y-auto overflow-x-hidden rounded-[var(--ds-r-xl)] border-0 bg-white p-0 shadow-[var(--ds-shadow-float)] sm:max-w-[440px] [&>button]:left-4 [&>button]:right-auto [&>button]:top-4"
            >
                {/* header: cream band with the numbers */}
                <div className="relative bg-[var(--ds-surface-cream)] px-7 pb-7 pt-8">
                    <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--ds-blue)]">
                        <Dot pulse />
                        {firstName ? `שלום ${firstName}` : 'שלום'}
                    </div>
                    <DialogTitle className="mt-2 text-start text-[26px] font-black leading-[1.15] text-[var(--ds-ink)]">
                        {isMultiple ? 'ככה נראים העסקים שלך' : <>ככה נראה <span className="text-[var(--ds-blue)]">{single.name}</span></>}
                        <br />במ׳חדש עד היום
                    </DialogTitle>
                    <DialogDescription className="sr-only">סיכום צפיות והמלצות לעסק</DialogDescription>

                    <div className="mt-6 grid grid-cols-2 divide-x divide-x-reverse divide-[var(--ds-yellow)]">
                        <div className="pe-5"><Stat value={stats.totalViews} label="צפיות בדף" /></div>
                        <div className="ps-5"><Stat value={stats.totalRecommendations} label="המלצות מאושרות" /></div>
                    </div>

                    {isMultiple && (
                        <ul className="mt-5 max-h-32 space-y-1.5 overflow-y-auto border-t border-[var(--ds-yellow)]/60 pt-4">
                            {stats.businesses.map((b) => (
                                <li key={b.id} className="flex items-baseline justify-between gap-3 text-[13px]">
                                    <span className="truncate font-bold text-[var(--ds-ink)]">{b.name}</span>
                                    <span className="shrink-0 text-[var(--ds-ink-muted)]">{fmt(b.totalViews)} צפיות · {fmt(b.recommendationCount)} המלצות</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="px-7 pb-7 pt-6">
                    {/* the one featured next step */}
                    <button
                        type="button"
                        onClick={goToDashboard}
                        className="group flex w-full items-center gap-4 rounded-[var(--ds-r-lg)] bg-[var(--ds-blue)] p-5 text-start text-white transition-transform hover:-translate-y-0.5"
                    >
                        <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-bold tracking-wide text-[var(--ds-yellow)]">הצעד הבא</div>
                            <div className="mt-1 text-[17px] font-black leading-snug">להעלות מבצע לדף העסק</div>
                            <div className="mt-1 text-[13px] leading-relaxed text-white/75">מבצע בולט בדף העסק מושך תשומת לב ומביא יותר פניות.</div>
                        </div>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--ds-yellow)] text-[var(--ds-blue)] transition-transform group-hover:-translate-x-1">
                            <ArrowLeft className="h-5 w-5" />
                        </span>
                    </button>

                    {/* quiet tips */}
                    <ol className="mt-6 space-y-4">
                        {TIPS.map((t, i) => (
                            <li key={t.title} className="flex gap-4">
                                <span className="w-6 shrink-0 pt-0.5 text-[13px] font-black text-[var(--ds-yellow)]">0{i + 1}</span>
                                <div>
                                    <div className="text-[14px] font-bold text-[var(--ds-ink)]">{t.title}</div>
                                    <div className="mt-0.5 text-[13px] leading-relaxed text-[var(--ds-ink-muted)]">{t.text}</div>
                                </div>
                            </li>
                        ))}
                    </ol>

                    <div className="mt-7 flex items-center justify-between gap-3 border-t border-[var(--ds-border-soft)] pt-5">
                        <Button onClick={goToDashboard} size="md">ללוח הבקרה</Button>
                        <button type="button" onClick={() => setIsOpen(false)} className="text-[13px] font-semibold text-[var(--ds-ink-muted)] hover:text-[var(--ds-blue)]">
                            אחר כך
                        </button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
