import React from 'react';
import BusinessTemplatePage from '@/components/business-templates/BusinessTemplatePage';

// The classic business page: every business that hasn't picked one of the four templates.
// Since 29.11.2026 it is built like service A, in the new design (the old layout lives in git history).
// Its SEO/metadata effect now lives in @/lib/useBusinessSeo, so every template shares it.
// seoH1 / canonicalUrl come from the hierarchical SEO pages (BusinessSeoPage).
export default function BusinessDetails({ business, seoH1, canonicalUrl }) {
    if (!business) return null;
    return <BusinessTemplatePage business={business} template="classic" seoH1={seoH1} canonicalUrl={canonicalUrl} />;
}