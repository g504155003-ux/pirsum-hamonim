/**
 * pages/Business — Redirect 301 לכתובת החדשה
 *
 * תומך בכל הפורמטים הישנים:
 *   /Business?slug=שם-ID24chars
 *   /Business?id=ID24chars
 *
 * מוצא את העסק לפי ID, ומפנה ל: /b/שם-עסק-XXXXXX
 */
import React, { useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useLocation, useNavigate } from 'react-router-dom';
import { extractLegacyId, createBusinessUrl } from '@/components/business/businessSlug';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function BusinessRedirect() {
    const location = useLocation();
    const navigate = useNavigate();
    const urlParams = new URLSearchParams(location.search);

    const slug = urlParams.get('slug');
    const idParam = urlParams.get('id');

    // חלץ ID מלא מהפרמטרים
    const legacyId = extractLegacyId(slug) || extractLegacyId(idParam) || idParam;

    useEffect(() => {
        if (!legacyId) {
            navigate('/', { replace: true });
            return;
        }

        (async () => {
            try {
                const businesses = await base44.entities.Business.filter({ id: legacyId });
                if (businesses && businesses.length > 0) {
                    const b = businesses[0];
                    const newUrl = createBusinessUrl(b.id, b.name);
                    // Replace history (301 equivalent on client side)
                    navigate(newUrl, { replace: true });
                } else {
                    navigate('/', { replace: true });
                }
            } catch {
                navigate('/', { replace: true });
            }
        })();
    }, [legacyId]);

    return (
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
            <LoadingSpinner size="lg" />
        </div>
    );
}