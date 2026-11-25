import React, { useState, useEffect } from 'react';
import { useLocation, Link, useSearchParams } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Home, LayoutDashboard } from 'lucide-react';

const routeNameMap = {
    "Directory": "אינדקס עסקים",
    "Search": "חיפוש",
    "About": "אודות",
    "Contact": "צור קשר",
    "Favorites": "מועדפים",
    "FAQ": "שאלות ותשובות",
    "TermsOfService": "תקנון",
    "PrivacyPolicy": "מדיניות פרטיות",
    "AccessibilityStatement": "הצהרת נגישות",
    "Dashboard": "לוח בקרה",
    "Admin": "ניהול מערכת",
    "Business": "דף עסק",
    "JoinUs": "הצטרפות לקהילה",
    "BusinessMap": "עסקים במפה",
    "Alephon": "האלפון",
    "AllReviews": "המלצות מהקהילה",
    "SiteIndex": "מפת אתר",
    "PriceComparison": "השוואת מחירים",
    "ShoppingList": "רשימת קניות",
    "TzintukSettings": "הגדרות צינתוקים",
    "TzintukCalendar": "תזכורות יומן לטלפון",
    "newsletter": "ניוזלטר המבצעים",
    "ServiceFinder": "איתור שירות",
    "AgentSearch": "העוזר החכם",
    "UserGuide": "מדריך למשתמש",
    "BusinessPageEditor": "עיצוב דף העסק",
    "notification-preferences": "העדפות התראות",
    "GoogleCalendarConnect": "חיבור יומן גוגל",
    "GoogleCalendarMonthly": "יומן חודשי",
    "AdminAnalytics": "נתוני ניהול",
    "AdminSearchLab": "מעבדת חיפוש",
    "AdminPromoBusinesses": "עסקים מקודמים",
    "AdminWeeklyNewsletter": "ניוזלטר שבועי",
    "AdminNotificationMatrix": "מטריצת התראות",
    "TzintukAdmin": "ניהול צינתוקים",
    "CommunicationLog": "יומן תקשורת",
    "GmailConnectors": "חיבורי Gmail",
    "GoogleAnalytics": "Google Analytics",
    "SearchConsole": "Search Console",
    "SyncDashboard": "סנכרון נתונים"
};

// pages that draw their own breadcrumb trail inside the page header
const pagesWithOwnTrail = ["category", "all-categories", "newest", "rankings", "c"];

// עמודים ששייכים לאיזור האישי — השורש שלהם הוא לוח הבקרה ולא דף הבית
const personalAreaPages = {
    "VideoGuide": "עמוד ההדרכות"
};

// עמודים ששייכים למערכת "מעצב המיילים" — הם המשך מעמוד ההסבר ולא מדף הבית
const emailDesignerPages = {
    "EmailDesigner": "עורך המיילים",
    "EmailDrafts": "טיוטות",
    "EmailTemplates": "תבניות",
    "EmailSent": "נשלחו",
    "EmailContacts": "אנשי קשר"
};

export default function AppBreadcrumbs() {
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const [businessName, setBusinessName] = useState("");
    
    // Path segments (remove empty strings)
    const pathSegments = location.pathname.split('/').filter(Boolean);

    const currentPage = pathSegments[0]; // Assuming flat structure mostly
    const businessId = searchParams.get('id');
    const category = searchParams.get('category');
    const city = searchParams.get('city');

    const isBusinessSlugPage = currentPage === "b" && pathSegments[1];
    const slug = isBusinessSlugPage ? pathSegments[1] : null;

    const isCategoryCitySlugPage = currentPage === "c" && pathSegments[1];
    const isBusinessSeoPage = pathSegments.length === 3 && !["b", "c"].includes(currentPage);

    const safeDecode = (str) => {
        if (!str) return "";
        try {
            return decodeURIComponent(str).replace(/-/g, ' ');
        } catch {
            return str.replace(/-/g, ' ');
        }
    };

    useEffect(() => {
        if (currentPage === "Business" && businessId) {
            base44.entities.Business.filter({ id: businessId })
                .then(res => {
                    if (res && res.length > 0) setBusinessName(res[0].name);
                })
                .catch(console.error);
        } else if (isBusinessSlugPage && slug) {
            // Extract business name from slug (format: שם-עסק-XXXXXX)
            // Remove the last 6-char short ID and reconstruct the name
            const parts = slug.split('-');
            if (parts.length > 1) {
                const nameFromSlug = parts.slice(0, -1).join(' ');
                setBusinessName(decodeURIComponent(nameFromSlug));
            } else {
                setBusinessName(decodeURIComponent(slug));
            }
        } else {
            setBusinessName("");
        }
    }, [currentPage, businessId, slug]);

    // Business pages (all five templates, every route that renders one) show no trail
    if (isBusinessSlugPage || currentPage === "Business" || isBusinessSeoPage) return null;

    // Don't show on home page or on עמוד ההסבר של מעצב המיילים (הוא השורש של המערכת)
    if (pathSegments.length === 0 || (pathSegments.length === 1 && pathSegments[0] === "") || (pathSegments.length === 1 && pathSegments[0].toLowerCase() === "home") || currentPage === "EmailDesignerHome" || pagesWithOwnTrail.includes(currentPage)) {
        return null;
    }

    // עמודי מעצב המיילים מקבלים שורש "מעצב המיילים" במקום "דף הבית"
    const isEmailDesignerPage = Object.keys(emailDesignerPages).includes(currentPage);
    // עמודי האיזור האישי מקבלים שורש "לוח הבקרה" במקום "דף הבית"
    const isPersonalAreaPage = Object.keys(personalAreaPages).includes(currentPage);
    const crumbs = isEmailDesignerPage
        ? [{ name: "מעצב המיילים", path: "/EmailDesignerHome", icon: <Home className="w-4 h-4 ml-1" /> }]
        : isPersonalAreaPage
        ? [{ name: "לוח הבקרה", path: createPageUrl("Dashboard"), icon: <LayoutDashboard className="w-4 h-4 ml-1" /> }]
        : [{ name: "דף הבית", path: createPageUrl("Home"), icon: <Home className="w-4 h-4 ml-1" /> }];

    if (currentPage === "Business") {
        if (businessName) {
            crumbs.push({ name: businessName, isPage: true });
        }
    } else if (currentPage === "b") {
        if (businessName) {
            crumbs.push({ name: businessName, isPage: true });
        } else {
            crumbs.push({ name: "דף עסק", isPage: true });
        }
    } else if (currentPage === "Search") {
        let label = "חיפוש";
        if (category) label = `${category}`;
        else if (city && city !== 'all') label = `${city}`;
        
        crumbs.push({ name: label, isPage: true });
    } else if (isCategoryCitySlugPage) {
        // CategoryCity page: /c/category-city
        const fullSlug = pathSegments[1];
        crumbs.push({ name: safeDecode(fullSlug), isPage: true });
    } else if (isBusinessSeoPage) {
        // BusinessSeoPage: /businessSlug/categorySlug/citySlug
        const [bizSlug, catSlug, citySlug] = pathSegments;
        crumbs.push({ name: safeDecode(catSlug), path: createPageUrl("Search") + `?category=${encodeURIComponent(safeDecode(catSlug))}` });
        crumbs.push({ name: safeDecode(citySlug), isPage: false, path: createPageUrl("Search") + `?city=${encodeURIComponent(safeDecode(citySlug))}` });
        crumbs.push({ name: safeDecode(bizSlug), isPage: true });
    } else if (emailDesignerPages[currentPage]) {
        crumbs.push({ name: emailDesignerPages[currentPage], isPage: true });
    } else if (personalAreaPages[currentPage]) {
        crumbs.push({ name: personalAreaPages[currentPage], isPage: true });
    } else if (routeNameMap[currentPage]) {
        crumbs.push({ name: routeNameMap[currentPage], isPage: true });
    } else if (currentPage) {
        // Fallback for unknown pages - decode and clean the slug
        crumbs.push({ name: safeDecode(currentPage), isPage: true });
    }

    return (
        <div className="border-b border-[rgba(17,69,122,0.1)] bg-white py-3">
            <div className="container mx-auto px-4">
                <Breadcrumb>
                    <BreadcrumbList>
                        {crumbs.map((crumb, index) => (
                            <React.Fragment key={index}>
                                <BreadcrumbItem>
                                    {crumb.isPage ? (
                                        <BreadcrumbPage className="flex items-center font-semibold text-[#11457a]">
                                            {crumb.icon}
                                            {crumb.name}
                                        </BreadcrumbPage>
                                    ) : (
                                        <BreadcrumbLink asChild>
                                            <Link to={crumb.path} className="flex items-center hover:text-teal-600 transition-colors">
                                                {crumb.icon}
                                                {crumb.name}
                                            </Link>
                                        </BreadcrumbLink>
                                    )}
                                </BreadcrumbItem>
                                {index < crumbs.length - 1 && <BreadcrumbSeparator />}
                            </React.Fragment>
                        ))}
                    </BreadcrumbList>
                </Breadcrumb>
            </div>
        </div>
    );
}