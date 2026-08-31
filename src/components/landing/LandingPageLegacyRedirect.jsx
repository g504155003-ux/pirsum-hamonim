import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createBusinessSlug } from '@/components/business/businessSlug';
import { createLandingPageSlug } from '@/lib/landingPageSlug';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

/**
 * מפנה קישורים ישנים בפורמט /פרטי/:landingPageId לכתובת ה-SEO החדשה /lp/:businessSlug/:pageSlug.
 * מוסיף noindex לנתיב הישן כדי למנוע אינדקס כפול ב-Google.
 */
export default function LandingPageLegacyRedirect() {
    const { landingPageId } = useParams();
    const navigate = useNavigate();

    useEffect(() => {
        let robots = document.querySelector('meta[name="robots"]');
        if (!robots) {
            robots = document.createElement('meta');
            robots.setAttribute('name', 'robots');
            document.head.appendChild(robots);
        }
        robots.setAttribute('content', 'noindex, nofollow');

        (async () => {
            try {
                const pages = await base44.entities.LandingPage.filter({ id: landingPageId });
                const page = pages?.[0];
                if (!page) {
                    navigate('/', { replace: true });
                    return;
                }
                const businesses = await base44.entities.Business.filter({ id: page.business_id });
                const business = businesses?.[0];
                const bSlug = createBusinessSlug(business?.id || page.business_id, business?.name);
                const pSlug = createLandingPageSlug(page.name, page.id);
                navigate(`/lp/${encodeURIComponent(bSlug)}/${encodeURIComponent(pSlug)}`, { replace: true });
            } catch {
                navigate('/', { replace: true });
            }
        })();
    }, [landingPageId]);

    return (
        <div className="min-h-screen bg-white flex items-center justify-center">
            <LoadingSpinner size="lg" />
        </div>
    );
}