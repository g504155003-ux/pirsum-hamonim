import { useEffect } from 'react';
import { absoluteImageUrl, coverOf } from '@/lib/topicCovers';
import { getBusinessSchemaType } from '@/lib/businessSchemaType';
import { buildOpeningHoursSchema } from '@/lib/openingHoursUtils';
import { localProfile } from '@/lib/localSearchPilot';
import { createBusinessUrl } from '@/components/business/businessSlug';

// Title, meta description/keywords, canonical, Open Graph and schema.org JSON-LD for a business page.
// Moved as is from the classic BusinessDetails page so every template (classic + the four new ones) gets it.
// approvedReviews: raw Recommendation records already approved for display.
export function useBusinessSeo(effectiveBusiness, approvedReviews, canonicalUrlProp) {
    const business = effectiveBusiness && effectiveBusiness.id ? effectiveBusiness : null;
    const categories = effectiveBusiness?.categories || [];
    const locations = effectiveBusiness?.locations || [];
    const addresses = effectiveBusiness?.addresses || [];
    const phoneNumbers = (effectiveBusiness?.phone_numbers || []).map(p =>
        typeof p === 'string' ? { number: p, has_whatsapp: false } : p
    );

    useEffect(() => {
        if (!business) return;

        const defaultTitle = window.location.pathname.startsWith('/b/')
            ? effectiveBusiness.name
            : `${effectiveBusiness.name} - פרסום המונים`;
        // The December local-search pilot rewrites title and description of its businesses only;
        // localProfile already keeps the editor's seo_title / seo_description when they are set.
        const pilot = window.location.pathname.startsWith('/b/') ? localProfile(business) : null;
        const title = pilot?.title || effectiveBusiness.seo_title || defaultTitle;
        document.title = title;

        const stripHtml = (html) => html ? html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
        const shortDesc = effectiveBusiness.description || '';
        const longDesc = stripHtml(effectiveBusiness.detailed_description || '');
        const combinedDesc = shortDesc && longDesc
            ? `${shortDesc} ${longDesc}`.substring(0, 160).trim()
            : shortDesc || longDesc || `כל הפרטים על ${effectiveBusiness.name} בפרסום המונים.`;
        const description = pilot?.description || effectiveBusiness.seo_description || combinedDesc;
        let metaDescription = document.querySelector('meta[name="description"]');
        if (!metaDescription) {
            metaDescription = document.createElement('meta');
            metaDescription.name = "description";
            document.head.appendChild(metaDescription);
        }
        metaDescription.content = description;

        if (effectiveBusiness.keywords && effectiveBusiness.keywords.length > 0) {
            let metaKeywords = document.querySelector('meta[name="keywords"]');
            if (!metaKeywords) {
                metaKeywords = document.createElement('meta');
                metaKeywords.name = "keywords";
                document.head.appendChild(metaKeywords);
            }
            metaKeywords.content = effectiveBusiness.keywords.join(', ');
        }

        // One URL builder for links, sitemap and canonical (createBusinessUrl: /b/name-first8OfId)
        const canonicalUrl = canonicalUrlProp || 'https://pirsum-hamonim.com' + createBusinessUrl(business.id, business.name);
        let linkCanonical = document.querySelector('link[rel="canonical"]');
        if (!linkCanonical) {
            linkCanonical = document.createElement('link');
            linkCanonical.rel = 'canonical';
            document.head.appendChild(linkCanonical);
        }
        linkCanonical.href = canonicalUrl;

        const setMetaTag = (property, content) => {
            let tag = document.querySelector(`meta[property="${property}"]`);
            if (!tag) {
                tag = document.createElement('meta');
                tag.setAttribute('property', property);
                document.head.appendChild(tag);
            }
            tag.content = content;
        };

        setMetaTag('og:title', title);
        setMetaTag('og:description', description);
        setMetaTag('og:type', 'business.business');
        setMetaTag('og:url', canonicalUrl);
        setMetaTag('og:image', absoluteImageUrl(coverOf(effectiveBusiness)));

        const allCities = [
            ...addresses.map(a => a.city).filter(Boolean),
            ...locations
        ].filter((v, i, arr) => arr.indexOf(v) === i);

        const LOCAL_BUSINESS_TYPES = new Set([
            "LocalBusiness","Restaurant","FoodEstablishment","CafeOrCoffeeShop","Bakery",
            "FastFoodRestaurant","ClothingStore","ShoeStore","JewelryStore","HairSalon",
            "BeautySalon","NailSalon","DaySpa","HealthAndBeautyBusiness","MedicalBusiness",
            "MedicalClinic","Dentist","Optician","Pharmacy","Plumber","Electrician",
            "HVACBusiness","GeneralContractor","HomeAndConstructionBusiness","HousePainter",
            "LandscapingBusiness","AutomotiveBusiness","AutoRepair","AutoBodyShop",
            "AutoPartsStore","AutoRental","RealEstateAgent","InsuranceAgency",
            "FinancialService","AccountingService","LegalService","EventVenue",
            "EntertainmentBusiness","GroceryStore","ConvenienceStore","BookStore","Store",
            "ToyStore","GiftShop","Florist","FurnitureStore","LodgingBusiness","ChildCare",
            "Physiotherapy","Preschool"
        ]);

        const schemaType = getBusinessSchemaType(effectiveBusiness.main_category, categories);
        const supportsReviews = LOCAL_BUSINESS_TYPES.has(schemaType);

        const openingHoursSpecs = buildOpeningHoursSchema(effectiveBusiness.opening_hours);

        const schemaData = {
            "@type": schemaType,
            "name": effectiveBusiness.name,
            "description": description,
            "url": canonicalUrl,
        };

        if (effectiveBusiness.image_urls?.length > 0) {
            schemaData.image = effectiveBusiness.image_urls.map(absoluteImageUrl);
        }
        if (phoneNumbers[0]?.number) {
            schemaData.telephone = phoneNumbers[0].number;
        }
        if (addresses.length > 0) {
            schemaData.address = {
                "@type": "PostalAddress",
                "streetAddress": addresses[0].address || "",
                "addressLocality": addresses[0].city || "",
                "addressCountry": "IL"
            };
        } else if (!pilot && locations.length > 0) {
            schemaData.address = {
                "@type": "PostalAddress",
                "addressLocality": locations[0],
                "addressCountry": "IL"
            };
        }
        if (allCities.length > 0) {
            // A pilot business truly serves the cities it named; its wider regions stay plain places.
            schemaData.areaServed = allCities.map(city => pilot && !pilot.cities.includes(city)
                ? { "@type": "Place", "name": city === "ארצי" ? "ישראל" : city }
                : { "@type": "City", "name": city });
            if (pilot) schemaData.knowsAbout = [pilot.topic, ...categories];
        }
        if (openingHoursSpecs.length > 0) {
            schemaData.openingHoursSpecification = openingHoursSpecs;
        }
        if (supportsReviews && approvedReviews.length > 0) {
            schemaData.review = approvedReviews.map(r => ({
                "@type": "Review",
                "author": { "@type": "Person", "name": r.display_name },
                "reviewRating": {
                    "@type": "Rating",
                    "ratingValue": r.rating,
                    "bestRating": 5,
                    "worstRating": 1
                },
                "reviewBody": r.comment,
                "datePublished": r.admin_approved_date ? r.admin_approved_date.split('T')[0] : r.created_date?.split('T')[0]
            }));
            schemaData.aggregateRating = {
                "@type": "AggregateRating",
                "ratingValue": (approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length).toFixed(1),
                "reviewCount": approvedReviews.length,
                "bestRating": 5,
                "worstRating": 1
            };
        }

        const breadcrumbSchema = {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": 1,
                    "name": "דף הבית",
                    "item": window.location.origin
                },
                {
                    "@type": "ListItem",
                    "position": 2,
                    "name": effectiveBusiness.main_category || "עסקים",
                    "item": `${window.location.origin}/search?category=${encodeURIComponent(effectiveBusiness.main_category || 'all')}`
                },
                {
                    "@type": "ListItem",
                    "position": 3,
                    "name": effectiveBusiness.name,
                    "item": canonicalUrl
                }
            ]
        };

        const finalSchema = {
            "@context": "https://schema.org",
            "@graph": [schemaData, breadcrumbSchema]
        };

        let script = document.querySelector('#business-schema');
        if (!script) {
            script = document.createElement('script');
            script.id = 'business-schema';
            script.type = 'application/ld+json';
            document.head.appendChild(script);
        }
        script.text = JSON.stringify(finalSchema);
        // The JSON-LD belongs to this business page only: drop it when the business or its
        // reviews change, and on unmount, so a stale graph never stays in the head.
        return () => script.remove();

    }, [effectiveBusiness, approvedReviews, canonicalUrlProp]);
}