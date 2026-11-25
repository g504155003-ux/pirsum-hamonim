import { absoluteImageUrl } from '@/lib/topicCovers';
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import BusinessForm from './BusinessForm';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
    Globe, Building, ArrowRight, Phone, Mail, X, ChevronLeft, ChevronRight, 
    Maximize, MapPin, ExternalLink, FileText, MessageCircle, Share2, Star,
    CheckCircle2, Navigation, Clock, Send, Eye, ZoomIn, ZoomOut, RotateCcw, Pencil, PlayCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2 } from 'lucide-react';
import RecommendationsList from './RecommendationsList';
import { motion, AnimatePresence } from 'framer-motion';
import DocumentPreview from '@/components/business/DocumentPreview';
import BusinessMap from '@/components/business/BusinessMap';
import BusinessDistance from '@/components/business/BusinessDistance';
import FavoriteButton from '@/components/FavoriteButton';
import BusinessLikeButton from '@/components/BusinessLikeButton';
import { notifyContactMessage } from '@/functions/notifyContactMessage';
import { sanitizeHtml } from '@/lib/sanitizeHtml';
import { getBusinessSchemaType } from '@/lib/businessSchemaType';
import { recordViewCount } from '@/functions/recordViewCount';
import { getActivePromotionPointsCount } from '@/lib/promotionUtils';
import OpeningHoursDisplay from '@/components/business/OpeningHoursDisplay';
import BusinessPrevNextNav from '@/components/business/BusinessPrevNextNav';
import { buildOpeningHoursSchema, hasOpeningHours } from '@/lib/openingHoursUtils';

const trackEvent = (businessId, eventType) => {
    base44.entities.BusinessAnalyticsEvent.create({
        business_id: businessId,
        event_type: eventType,
        source: 'business_page',
        timestamp: new Date().toISOString(),
    }).catch(() => {});
};

// --- Sub-components ---

const SpecialOfferContent = ({ imageUrl }) => {
    const [scale, setScale] = useState(1);
    const isPdf = imageUrl && (imageUrl.toLowerCase().includes('.pdf') || imageUrl.toLowerCase().includes('pdf'));
    
    const handleZoomIn = () => setScale(prev => Math.min(prev + 0.25, 3));
    const handleZoomOut = () => setScale(prev => Math.max(prev - 0.25, 0.5));
    const handleReset = () => setScale(1);

    return (
        <div className="relative w-full h-[80vh] flex items-center justify-center bg-black/80 rounded-xl overflow-hidden">
             {/* Badge - Fixed to top-right */}
             <div className="absolute top-4 right-4 bg-orange-500 text-white text-sm font-bold px-4 py-2 rounded-full shadow-lg pointer-events-none z-[60]">
                מבצע מיוחד 🔥
             </div>

             {isPdf ? (
                 <iframe
                     src={imageUrl}
                     className="w-full h-full rounded-xl"
                     title="Special Offer PDF"
                 />
             ) : (
                 <>
                     {/* Controls - Fixed to top-left of container */}
                     <div className="absolute top-4 left-4 flex gap-2 z-[60]">
                         <Button variant="secondary" size="icon" onClick={handleZoomIn} className="rounded-full shadow-md bg-white hover:bg-slate-100" title="הגדל"><ZoomIn className="w-5 h-5 text-slate-900" /></Button>
                         <Button variant="secondary" size="icon" onClick={handleZoomOut} className="rounded-full shadow-md bg-white hover:bg-slate-100" title="הקטן"><ZoomOut className="w-5 h-5 text-slate-900" /></Button>
                         <Button variant="secondary" size="icon" onClick={handleReset} className="rounded-full shadow-md bg-white hover:bg-slate-100" title="אפס גודל"><RotateCcw className="w-5 h-5 text-slate-900" /></Button>
                     </div>
                     {/* Scroll container for zoomed image */}
                     <div className="w-full h-full overflow-auto flex items-center justify-center p-4">
                        <img 
                            src={imageUrl} 
                            alt="Special Offer" 
                            style={{ 
                                transform: `scale(${scale})`, 
                                transition: 'transform 0.2s ease-out',
                                transformOrigin: 'center center'
                            }} 
                            className="max-w-full max-h-full object-contain shadow-2xl" 
                        />
                     </div>
                 </>
             )}
        </div>
    );
};

const ContactForm = ({ businessEmail, businessName, business }) => {
    const [senderName, setSenderName] = useState('');
    const [senderEmail, setSenderEmail] = useState('');
    const [message, setMessage] = useState('');
    const [status, setStatus] = useState({ type: '', message: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [privacyConsent, setPrivacyConsent] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setStatus({ type: '', message: '' });

        if (!privacyConsent) {
            setStatus({ type: 'error', message: 'יש לאשר את מדיניות הפרטיות לפני שליחת ההודעה.' });
            setIsLoading(false);
            return;
        }

        try {
            await base44.entities.ContactMessage.create({
                business_id: business.id,
                business_name: businessName,
                business_owner_email: businessEmail,
                sender_name: senderName,
                sender_email: senderEmail,
                message: message,
                status: 'pending',
                sent_date: new Date().toISOString()
            });

            // שליחת התראה למנהלים — פעולת שרת ממוקדת (הנמענים נקבעים בשרת בלבד)
            try {
                await notifyContactMessage({
                    source: 'business_page',
                    business_name: businessName,
                    sender_name: senderName,
                    sender_email: senderEmail,
                    message: message
                });
            } catch (err) {
                console.error('Failed to send admin notification', err);
            }

            setStatus({ type: 'success', message: 'ההודעה נשלחה בהצלחה! בעל העסק יחזור אליך בהקדם.' });
            setSenderName('');
            setSenderEmail('');
            setMessage('');
        } catch (error) {
            console.error("Failed to save message:", error);
            setStatus({ type: 'error', message: 'אירעה שגיאה בשליחת ההודעה. אנא נסה שוב.' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4" dir="rtl">
            <div className="space-y-2">
                <Label htmlFor="senderName">שם מלא</Label>
                <Input id="senderName" value={senderName} onChange={e => setSenderName(e.target.value)} required className="bg-slate-50 border-slate-200" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="senderEmail">אימייל לחזרה</Label>
                <Input type="email" id="senderEmail" value={senderEmail} onChange={e => setSenderEmail(e.target.value)} required className="bg-slate-50 border-slate-200 text-left" dir="ltr" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="message">תוכן ההודעה</Label>
                <Textarea id="message" value={message} onChange={e => setMessage(e.target.value)} required rows={4} className="bg-slate-50 border-slate-200 resize-none" />
            </div>
            
            {/* Privacy Consent Checkbox */}
            <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                <Checkbox
                    id="contact-privacy"
                    checked={privacyConsent}
                    onCheckedChange={setPrivacyConsent}
                    className="mt-0.5 flex-shrink-0"
                />
                <label htmlFor="contact-privacy" className="text-sm text-slate-600 leading-relaxed cursor-pointer">
                    קראתי ואני מסכים/ה ל<Link to={createPageUrl("PrivacyPolicy")} className="text-teal-600 underline underline-offset-2 hover:text-teal-700" target="_blank">מדיניות הפרטיות</Link> ומאשר/ת כי המידע שמסרתי ישמש לצורך העברת הפנייה לבעל העסק בלבד. מסירת המידע נעשית מרצון חופשי.
                </label>
            </div>

            {status.message && (
                <div className={`p-3 rounded-lg text-sm font-medium ${status.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {status.message}
                </div>
            )}
            
            <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800" disabled={isLoading || !privacyConsent}>
                {isLoading ? <Loader2 className="animate-spin w-4 h-4" /> : 'שלח הודעה'}
            </Button>
        </form>
    );
};

const FullscreenGallery = ({ images, startIndex, onClose }) => {
    const [currentIndex, setCurrentIndex] = useState(startIndex);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoaded, setIsLoaded] = useState(false);

    const goToPrevious = useCallback(() => {
        setIsLoading(true);
        setIsLoaded(false);
        setCurrentIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
    }, [images.length]);

    const goToNext = useCallback(() => {
        setIsLoading(true);
        setIsLoaded(false);
        setCurrentIndex(prev => (prev === images.length - 1 ? 0 : prev + 1));
    }, [images.length]);
    
    const getOptimizedUrl = (url) => {
        if (!url) return '';
        if (url.includes('supabase.co/storage/v1/object/public')) {
            return url
                .replace('/object/public', '/render/image/public') + '?width=800&quality=50&resize=contain&format=webp';
        }
        return url;
    };

    const currentOptimizedUrl = getOptimizedUrl(images[currentIndex]);
    const nextIndex = currentIndex === images.length - 1 ? 0 : currentIndex + 1;
    const prevIndex = currentIndex === 0 ? images.length - 1 : currentIndex - 1;

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') goToPrevious();
            if (e.key === 'ArrowRight') goToNext();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose, goToPrevious, goToNext]);

    return (
        <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center p-4 backdrop-blur-sm"
        >
            <button onClick={onClose} className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors bg-white/10 p-2 rounded-full z-50"><X size={24} /></button>
            
            <button onClick={goToPrevious} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors bg-white/10 p-3 rounded-full hover:bg-white/20 z-50"><ChevronLeft size={32} /></button>
            <button onClick={goToNext} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors bg-white/10 p-3 rounded-full hover:bg-white/20 z-50"><ChevronRight size={32} /></button>

            <div className="w-full h-full flex flex-col items-center justify-center gap-4 relative">
                 <div className="absolute inset-0 flex items-center justify-center z-0">
                     <Loader2 className="w-12 h-12 text-white/30 animate-spin" />
                 </div>
                 
                 <img 
                    src={currentOptimizedUrl} 
                    alt="fullscreen" 
                    fetchPriority="high"
                    decoding="async"
                    className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl z-10 bg-black/5"
                    onError={(e) => {
                        if (e.target.src !== images[currentIndex]) {
                            e.target.src = images[currentIndex];
                        }
                    }}
                 />
                 
                 <div className="hidden" aria-hidden="true">
                    <img src={getOptimizedUrl(images[nextIndex])} alt="" />
                    <img src={getOptimizedUrl(images[prevIndex])} alt="" />
                 </div>

                 <div className="text-white/50 text-sm font-medium tracking-widest z-10">
                    {currentIndex + 1} / {images.length}
                 </div>
            </div>
        </motion.div>
    );
};

// --- Main Component ---

export default function BusinessDetails({ business, onBack, seoH1, canonicalUrl: canonicalUrlProp }) {
    const [galleryOpen, setGalleryOpen] = useState(false);
    const [galleryStartIndex, setGalleryStartIndex] = useState(0);
    const [activeTab, setActiveTab] = useState('about');
    const [isScrolled, setIsScrolled] = useState(false);
    const [approvedReviews, setApprovedReviews] = useState([]);
    const [revealedPhones, setRevealedPhones] = useState({});
    const [currentUser, setCurrentUser] = useState(null);
    const [editModalOpen, setEditModalOpen] = useState(false);

    useEffect(() => {
        base44.auth.me().then(setCurrentUser).catch(() => setCurrentUser(null));
    }, []);

    const isAdmin = currentUser?.role === 'admin';

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 100);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    useEffect(() => {
        if (!business?.id) return;
        base44.entities.Recommendation.filter({
            business_id: business.id,
            admin_approved: true
        }).then(setApprovedReviews).catch(() => {});
    }, [business?.id]);

    useEffect(() => {
        if (!business?.id) return;

        const countView = async () => {
            try {
                const stored = JSON.parse(localStorage.getItem('owned_business_ids') || '[]');
                if (stored.includes(business.id)) return;
            } catch (_) {}

            let fingerprint = null;
            try {
                const FingerprintJS = await import('@fingerprintjs/fingerprintjs');
                const fp = await FingerprintJS.load();
                const result = await fp.get();
                fingerprint = result.visitorId;
            } catch (_) {}

            try {
                await recordViewCount({ businessId: business.id, fingerprint });
            } catch (_) {}
        };

        countView();
    }, [business?.id]);

    // ✅ תיקון: pending_changes הוא JSON string — יש לעשות parse לפני spread
    const effectiveBusiness = useMemo(() => {
        if (!business) return {};
        if (!business.has_pending_changes || !business.pending_changes) return { ...business };

        let parsedChanges = {};
        try {
            parsedChanges = typeof business.pending_changes === 'string'
                ? JSON.parse(business.pending_changes)
                : business.pending_changes;
            // וודא שהשינויים שייכים לאותו עסק
            if (parsedChanges && typeof parsedChanges === 'object') {
                // אל תאפשר דריסת ה-id של העסק
                delete parsedChanges.id;
                delete parsedChanges.created_by_id;
            }
        } catch (_) {
            parsedChanges = {};
        }

        return { ...business, ...parsedChanges };
    }, [business]);

    const hiddenImageUrls = effectiveBusiness.hidden_image_urls || [];
    const visibleImageUrls = (effectiveBusiness.image_urls || []).filter(url => !hiddenImageUrls.includes(url));
    const mainImage = visibleImageUrls[0];
    const galleryImages = visibleImageUrls;
    const videoUrl = effectiveBusiness.business_video_url || null;
    const sideVideoCell = videoUrl ? [{ type: 'video' }] : [];
    const sideImgSlots = videoUrl ? 3 : 4;
    const sideCells = [...sideVideoCell, ...galleryImages.slice(1, 1 + sideImgSlots).map((img, idx) => ({ type: 'img', img, globalIndex: idx + 1 }))];
    const sideExtraCount = Math.max(0, (galleryImages.length - 1) - sideImgSlots);
    const categories = effectiveBusiness.categories || [];
    const locations = effectiveBusiness.locations || [];
    const addresses = effectiveBusiness.addresses || [];
    const pdfFiles = (effectiveBusiness.pdf_files || []).filter(f => !f.hidden);
    const phoneNumbers = (effectiveBusiness.phone_numbers || []).map(p => 
        typeof p === 'string' ? { number: p, has_whatsapp: false } : p
    );
    
    const acceptContact = effectiveBusiness.accept_contact_from_website || false;
    const businessOwnerEmail = acceptContact ? (business.owner_email || null) : null;

    const openGallery = (index) => {
        setGalleryStartIndex(index);
        setGalleryOpen(true);
    };

    const handleShare = async () => {
        try {
            if (navigator.share) {
                await navigator.share({
                    title: effectiveBusiness.name,
                    text: `מצאתי עסק מעולה בפרסום המונים: ${effectiveBusiness.name}`,
                    url: window.location.href,
                });
            } else {
                await navigator.clipboard.writeText(window.location.href);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const getFullAddress = (business) => {
        if (!business) return '';
        if (business.addresses && business.addresses.length > 0) {
            const addr = business.addresses[0];
            return `${addr.address}, ${addr.city}`;
        }
        return business.locations && business.locations.length > 0 ? business.locations[0] : '';
    };

    // SEO & Schema Markup Injection
    useEffect(() => {
        if (!business) return;

        const defaultTitle = window.location.pathname.startsWith('/b/')
            ? effectiveBusiness.name
            : `${effectiveBusiness.name} - פרסום המונים`;
        const title = effectiveBusiness.seo_title || defaultTitle;
        document.title = title;

        const stripHtml = (html) => html ? html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
        const shortDesc = effectiveBusiness.description || '';
        const longDesc = stripHtml(effectiveBusiness.detailed_description || '');
        const combinedDesc = shortDesc && longDesc
            ? `${shortDesc} ${longDesc}`.substring(0, 160).trim()
            : shortDesc || longDesc || `כל הפרטים על ${effectiveBusiness.name} בפרסום המונים.`;
        const description = effectiveBusiness.seo_description || combinedDesc;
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

        const shortId = (effectiveBusiness.id || '').slice(0, 8);
        const cleanName = (effectiveBusiness.name || '').trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
        const canonicalSlug = `${cleanName}-${shortId}`;
        const canonicalUrl = canonicalUrlProp || `https://pirsum-hamonim.com/b/${encodeURIComponent(canonicalSlug)}`;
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
        if (effectiveBusiness.image_urls?.[0]) {
            setMetaTag('og:image', absoluteImageUrl(effectiveBusiness.image_urls[0]));
        }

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
        } else if (locations.length > 0) {
            schemaData.address = {
                "@type": "PostalAddress",
                "addressLocality": locations[0],
                "addressCountry": "IL"
            };
        }
        if (allCities.length > 0) {
            schemaData.areaServed = allCities.map(city => ({ "@type": "City", "name": city }));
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

    }, [effectiveBusiness, approvedReviews, canonicalUrlProp]);

    if (!business) return null;

    return (
        <div className="min-h-screen bg-[#F8F9FA] pb-24 md:pb-12">
            <AnimatePresence>
                {galleryOpen && (
                    <FullscreenGallery 
                        images={galleryImages} 
                        startIndex={galleryStartIndex} 
                        onClose={() => setGalleryOpen(false)} 
                    />
                )}
            </AnimatePresence>

            {/* Top Navigation Bar (Sticky) */}
            <div className={`sticky top-0 z-40 transition-all duration-300 ${isScrolled ? 'bg-white/90 backdrop-blur-md shadow-sm border-b border-slate-100 py-3' : 'bg-transparent py-4'}`}>
                <div className="container mx-auto px-4 flex justify-between items-center">
                    <Button onClick={onBack} size="lg" className="bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white rounded-xl gap-2 px-6 shadow-lg shadow-teal-600/20 font-bold border-0">
                        <ArrowRight className="w-5 h-5" />
                        <span className="hidden sm:inline">חזרה לרשימת העסקים</span>
                        <span className="sm:hidden">חזרה</span>
                    </Button>
                    
                    {/* Stats Icons - Center */}
                    <TooltipProvider>
                        <div className="hidden md:flex items-center gap-2 absolute left-1/2 -translate-x-1/2">
                            {(() => {
                                const activePoints = getActivePromotionPointsCount(business);
                                return (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <div className="bg-slate-900/80 backdrop-blur-sm px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-teal-400 text-sm font-bold border border-slate-700 cursor-help">
                                                <Send className="w-3.5 h-3.5 fill-teal-400" />
                                                <span>{activePoints}</span>
                                            </div>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>נקודות קידום פעילות (30 ימים אחרונים)</p>
                                        </TooltipContent>
                                    </Tooltip>
                                );
                            })()}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="bg-slate-900/80 backdrop-blur-sm px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-purple-400 text-sm font-bold border border-slate-700 cursor-help">
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>{business.view_count || 0}</span>
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>מספר צפיות בעסק</p>
                                </TooltipContent>
                            </Tooltip>
                        </div>
                    </TooltipProvider>

                    <div className="flex gap-2 items-center">
                        {isAdmin && (
                            <Button
                                onClick={() => setEditModalOpen(true)}
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl gap-1.5 font-bold"
                            >
                                <Pencil className="w-4 h-4" />
                                <span className="hidden sm:inline">ערוך עסק</span>
                            </Button>
                        )}
                        <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-100" onClick={handleShare}>
                            <Share2 className="w-5 h-5 text-slate-600" />
                        </Button>
                        <BusinessLikeButton businessId={business.id} size="lg" />
                        <FavoriteButton businessId={business.id} className="static p-2 hover:bg-slate-100" />
                    </div>
                </div>
            </div>

            {/* Admin Edit Modal */}
            {isAdmin && editModalOpen && (
                <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
                    <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto p-4" dir="rtl">
                        <BusinessForm
                            business={business}
                            isAdmin={true}
                            onSave={() => setEditModalOpen(false)}
                            onCancel={() => setEditModalOpen(false)}
                        />
                    </DialogContent>
                </Dialog>
            )}

            {/* Hero / Header Section */}
            <div className="container mx-auto px-4 mb-8">
                {/* Image Gallery Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:h-[400px] rounded-3xl overflow-hidden shadow-sm mb-8">
                    {/* Main Image */}
                    <div 
                        className="h-[280px] md:h-[400px] bg-white relative group cursor-pointer overflow-hidden md:col-span-2 rounded-3xl md:rounded-none"
                        onClick={() => mainImage && openGallery(0)}
                    >
                        {mainImage ? (
                            <>
                                <img src={mainImage} alt={effectiveBusiness.name} className="absolute inset-0 w-full h-full object-contain transition-transform duration-700 group-hover:scale-105" />
                                <div className="absolute inset-0 bg-black/10 group-hover:bg-black/5 transition-colors" />
                                {galleryImages.length > 1 && (
                                    <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                                        <span>📷</span>
                                        <span>1 / {galleryImages.length}</span>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                                <Building className="w-16 h-16" />
                            </div>
                        )}
                    </div>
                    
                    {/* Side Images or Map */}
                    <div className="hidden md:grid grid-rows-1 h-full md:col-span-2">
                         {galleryImages.length > 1 ? (
                             <div className="flex flex-col gap-2" style={{height: '400px'}}>
                                 {[sideCells.slice(0, 2), sideCells.slice(2, 4)].map((row, ri) => (
                                     <div key={ri} className="grid grid-cols-2 gap-2" style={{height: '196px'}}>
                                         {row.map((cell, ci) => {
                                             const isLastCell = ri === 1 && ci === row.length - 1 && row.length > 0;
                                             return (
                                                 <div key={ci} className="bg-slate-100 relative group overflow-hidden rounded-2xl flex items-center justify-center" style={{height: '196px'}}>
                                                     {cell.type === 'video' ? (
                                                         <div className="w-full h-full bg-black flex items-center justify-center relative">
                                                             <video src={videoUrl} controls preload="metadata" playsInline className="w-full h-full object-contain" />
                                                             <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded-full flex items-center gap-1 pointer-events-none"><PlayCircle className="w-3 h-3" />סרטון</span>
                                                         </div>
                                                     ) : (
                                                         <>
                                                             <img src={cell.img} alt="" className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105 cursor-pointer" onClick={() => openGallery(cell.globalIndex)} />
                                                             {isLastCell && sideExtraCount > 0 && (
                                                                 <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-bold text-xl cursor-pointer" onClick={() => openGallery(cell.globalIndex)}>
                                                                     +{sideExtraCount}
                                                                 </div>
                                                             )}
                                                         </>
                                                     )}
                                                 </div>
                                             );
                                         })}
                                     </div>
                                 ))}
                             </div>
                         ) : videoUrl ? (
                             <div className="bg-slate-900 h-full rounded-2xl overflow-hidden flex items-center justify-center relative">
                                 <video src={videoUrl} controls preload="metadata" playsInline className="h-full aspect-[9/16] max-w-full object-contain" />
                                 <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 pointer-events-none"><PlayCircle className="w-3 h-3" />סרטון העסק</span>
                             </div>
                         ) : (
                             <div className="bg-slate-50 h-full rounded-2xl overflow-hidden col-span-2 row-span-2">
                                 <BusinessMap address={getFullAddress(effectiveBusiness)} />
                             </div>
                         )}
                    </div>
                </div>

                {videoUrl && (
                    <div className="md:hidden mb-8 rounded-3xl overflow-hidden bg-slate-900 flex items-center justify-center shadow-sm" dir="rtl">
                        <video src={videoUrl} controls preload="metadata" playsInline className="max-h-[60vh] aspect-[9/16] object-contain" />
                    </div>
                )}

                {/* Header Content */}
                <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                    <div>
                        <div className="flex flex-wrap gap-2 mb-3">
                            {categories.map((cat, i) => (
                                <Badge key={i} variant="secondary" className="bg-teal-50 text-teal-700 hover:bg-teal-100 border-teal-200">
                                    {cat}
                                </Badge>
                            ))}
                            {locations.map((loc, i) => (
                                <Badge key={i} variant="outline" className="text-slate-600 border-slate-200">
                                    <MapPin className="w-3 h-3 mr-1" /> {loc}
                                </Badge>
                            ))}
                        </div>
                        <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-2">
                            {seoH1 ? seoH1 : (
                                <>
                                    {effectiveBusiness.name}
                                    {/* category + city stay inside the h1 (SEO) but sit on their own lighter line */}
                                    {(effectiveBusiness.sub_category || effectiveBusiness.main_category || categories[0] || addresses[0]?.city || locations[0]) && (
                                        <span className="mt-2 block text-lg md:text-2xl font-normal text-slate-500">
                                            {[effectiveBusiness.sub_category || effectiveBusiness.main_category || categories[0], addresses[0]?.city || locations[0]].filter(Boolean).join(' | ')}
                                        </span>
                                    )}
                                </>
                            )}
                            {(categories.length > 1 || addresses.length > 1 || locations.length > 1) && (
                                <span className="sr-only">
                                    {categories.slice(1).join(', ')}
                                    {addresses.slice(1).map(a => a.city).filter(Boolean).join(', ')}
                                    {locations.slice(1).join(', ')}
                                </span>
                            )}
                        </h1>
                        <div className="flex items-center gap-2 text-slate-500 text-lg">
                            <MapPin className="w-5 h-5" />
                            {addresses.length > 0 ? `${addresses[0].address}, ${addresses[0].city}` : (locations[0] || 'כתובת לא צוינה')}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Layout */}
            <div className="container mx-auto px-4">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Left Column (Content) */}
                    <div className="lg:col-span-2 space-y-8">
                        
                        {/* Pending Changes Alert */}
                        {business.has_pending_changes && (
                            <div className="ds-notice p-4 flex gap-3">
                                <Clock className="w-6 h-6 flex-shrink-0" />
                                <div>
                                    <h4 className="font-bold">העסק נמצא בתהליך עדכון</h4>
                                    <p className="text-sm opacity-90">חלק מהפרטים המוצגים עשויים להשתנות בקרוב לאחר אישור מנהל המערכת.</p>
                                </div>
                            </div>
                        )}

                        {/* Description */}
                        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                            <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <FileText className="w-5 h-5 text-teal-600" />
                                אודות העסק
                            </h3>
                            <p className="text-lg text-slate-600 leading-relaxed whitespace-pre-wrap">
                                {effectiveBusiness.description}
                            </p>
                            
                            {effectiveBusiness.detailed_description && (
                                <div className="mt-6 pt-6 border-t border-slate-100">
                                    <div 
                                        className="prose prose-slate max-w-none prose-lg"
                                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(effectiveBusiness.detailed_description) }}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Reviews Section */}
                        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                            <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-4">
                                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                    <Star className="w-5 h-5 text-teal-500 fill-teal-500" />
                                    המלצות מהקהילה
                                </h3>
                                <div className="bg-slate-50 px-4 py-2 rounded-full flex items-center gap-2 border border-slate-100">
                                    <span className="font-bold text-sm text-slate-900">דעת הקהל</span>
                                </div>
                            </div>
                            <RecommendationsList businessId={business.id} businessName={effectiveBusiness.name} business={business} />
                        </div>
                    </div>

                    {/* Right Column (Sidebar) */}
                    <div className="lg:col-span-1 space-y-6">
                        {/* Documents Card */}
                        {pdfFiles.length > 0 && (
                            <div className="bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-purple-200 rounded-3xl p-6 shadow-md">
                                <div className="flex items-center gap-3 mb-5">
                                    <div className="bg-purple-600 p-2.5 rounded-xl">
                                        <FileText className="w-6 h-6 text-white" />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900">מסמכים לצפיה והורדה</h3>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {pdfFiles.map((file, idx) => (
                                        <DocumentPreview key={idx} file={file} />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Special Offer / Temporary Image Button */}
                        {effectiveBusiness.temporary_image_url && 
                         effectiveBusiness.temporary_image_expiry_date && 
                         new Date(effectiveBusiness.temporary_image_expiry_date) > new Date() && (
                            <Dialog>
                                <DialogTrigger asChild>
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-3xl p-6 shadow-2xl shadow-orange-500/30 border-2 border-orange-300 transition-all"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="bg-white/20 backdrop-blur-sm p-3 rounded-2xl">
                                                    <Maximize className="w-7 h-7" />
                                                </div>
                                                <div className="text-right">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="bg-yellow-300 text-orange-900 text-xs font-black px-2 py-1 rounded-full animate-pulse">חם!</span>
                                                        <h3 className="text-2xl font-black">מבצע מיוחד</h3>
                                                    </div>
                                                    <p className="text-white/90 text-sm font-medium">לחץ כאן לצפייה במבצע</p>
                                                </div>
                                            </div>
                                            <ArrowRight className="w-8 h-8 text-white/80" />
                                        </div>
                                    </motion.button>
                                </DialogTrigger>
                                <DialogContent className="max-w-5xl p-0 overflow-hidden bg-transparent border-none shadow-none">
                                    <SpecialOfferContent imageUrl={effectiveBusiness.temporary_image_url} />
                                </DialogContent>
                            </Dialog>
                        )}

                        {/* Contact Card */}
                        <div className="bg-white rounded-3xl p-6 shadow-lg shadow-slate-200/50 border border-slate-100 sticky top-24">
                            <h3 className="text-lg font-bold text-slate-900 mb-6">פרטי התקשרות</h3>

                            {hasOpeningHours(effectiveBusiness) && (
                                <div className="mb-6">
                                    <OpeningHoursDisplay openingHours={effectiveBusiness.opening_hours} />
                                </div>
                            )}
                            
                            <div className="space-y-4">
                                {phoneNumbers.map((phone, i) => (
                                    <div key={i} className="space-y-2">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-slate-100 p-2 rounded-full">
                                                <Phone className="w-4 h-4 text-slate-600" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="text-xs text-slate-500 font-medium">טלפון {phoneNumbers.length > 1 ? i + 1 : ''}</div>
                                                {revealedPhones[i] ? (
                                                    <a href={`tel:${phone.number}`} className="text-slate-900 font-bold hover:text-teal-600 dir-ltr text-right block">
                                                        {phone.number}
                                                    </a>
                                                ) : (
                                                    <button
                                                        onClick={() => { setRevealedPhones(prev => ({ ...prev, [i]: true })); trackEvent(business.id, 'phone_revealed'); }}
                                                        className="text-teal-600 font-bold hover:text-teal-700 text-sm flex items-center gap-1.5 group"
                                                    >
                                                        <Eye className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                                                        הצג מספר טלפון
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        
                                        {phone.has_whatsapp && (
                                                <Button 
                                                    variant="outline" 
                                                    className="w-full justify-center gap-2 text-green-600 border-green-100 hover:bg-green-50 hover:border-green-200"
                                                    onClick={() => {
                                                        trackEvent(business.id, 'whatsapp_click');
                                                        const cleanNumber = phone.number.replace(/\D/g, '');
                                                        const whatsappNumber = cleanNumber.startsWith('0') ? '972' + cleanNumber.substring(1) : cleanNumber;
                                                        const prefilledMessage = encodeURIComponent("היי, הגעתי לעסק שלך דרך אתר 'פרסום המונים' (נא לא לערוך הודעה זו)\n\n");
                                                        window.open(`https://wa.me/${whatsappNumber}?text=${prefilledMessage}`, '_blank');
                                                    }}
                                                >
                                                <MessageCircle className="w-4 h-4" />
                                                שלח הודעה בוואטסאפ
                                            </Button>
                                        )}
                                    </div>
                                ))}

                                {/* Call and Message Actions */}
                                <div className="pt-4 border-t border-slate-100 space-y-3">
                                    {phoneNumbers[0] && (
                                        revealedPhones[0] ? (
                                            <Button 
                                                size="lg" 
                                                className="w-full rounded-xl bg-slate-900 hover:bg-teal-600 transition-colors shadow-md"
                                                asChild
                                            >
                                                <a href={`tel:${phoneNumbers[0].number}`} onClick={() => trackEvent(business.id, 'phone_call')} className="flex items-center justify-center gap-2">
                                                    <Phone className="w-5 h-5" />
                                                    <span className="font-bold">{phoneNumbers[0].number}</span>
                                                </a>
                                            </Button>
                                        ) : (
                                            <Button 
                                                size="lg" 
                                                className="w-full rounded-xl bg-slate-900 hover:bg-teal-600 transition-colors shadow-md"
                                                onClick={() => { setRevealedPhones(prev => ({ ...prev, 0: true })); trackEvent(business.id, 'phone_revealed'); }}
                                            >
                                                <Phone className="w-5 h-5" />
                                                <span className="font-bold">הצג מספר וחייג</span>
                                            </Button>
                                        )
                                    )}
                                    
                                    {acceptContact && (
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button 
                                                    size="lg" 
                                                    variant="outline" 
                                                    className="w-full rounded-xl border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                                                >
                                                    <Mail className="w-5 h-5 mr-2" />
                                                    <span className="font-bold">שלח הודעה</span>
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent className="sm:max-w-[500px]">
                                                <DialogHeader>
                                                    <DialogTitle>יצירת קשר עם {effectiveBusiness.name}</DialogTitle>
                                                </DialogHeader>
                                                <ContactForm businessEmail={businessOwnerEmail} businessName={effectiveBusiness.name} business={business} />
                                            </DialogContent>
                                        </Dialog>
                                    )}
                                </div>

                                {effectiveBusiness.website_url && (
                                    <div className="pt-4 border-t border-slate-100">
                                        <a 
                                            href={(() => {
                                                const base = effectiveBusiness.website_url.startsWith('http') ? effectiveBusiness.website_url : `https://${effectiveBusiness.website_url}`;
                                                const url = new URL(base);
                                                url.searchParams.set('utm_source', 'pirsum-hamonim');
                                                url.searchParams.set('utm_medium', 'referral');
                                                url.searchParams.set('utm_campaign', 'business-listing');
                                                return url.toString();
                                            })()}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={() => trackEvent(business.id, 'website_click')}
                                        >
                                            <Button 
                                                size="lg"
                                                className="w-full rounded-xl bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white shadow-lg shadow-teal-600/20 border-0"
                                            >
                                                <span className="flex items-center justify-center gap-2 font-bold">
                                                    <Globe className="w-5 h-5" />
                                                    כניסה לאתר האינטרנט
                                                </span>
                                                <ExternalLink className="w-4 h-4" />
                                            </Button>
                                        </a>
                                    </div>
                                )}

                                <div className="pt-4 border-t border-slate-100">
                                    <BusinessDistance addresses={addresses} locations={locations} />
                                </div>

                                {addresses.length > 0 && (
                                    <div className="pt-4 border-t border-slate-100 space-y-3">
                                        {addresses.map((addr, i) => (
                                            <div key={i} className="flex gap-3 items-start">
                                                <div className="bg-slate-100 p-2 rounded-full mt-1">
                                                    <MapPin className="w-4 h-4 text-slate-600" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-xs text-slate-500 font-medium">{addr.city}</div>
                                                    <div className="text-slate-900 font-medium text-sm mb-1">{addr.address}</div>
                                                    <div className="flex flex-col gap-2.5 mt-3">
                                                        <a
                                                            href={`https://waze.com/ul?q=${encodeURIComponent(`${addr.address}, ${addr.city}`)}&navigate=yes`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="w-full bg-[#33CCFF] hover:bg-[#2bb8e6] text-white font-black py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 text-base shadow-md transition-all hover:scale-[1.02]"
                                                        >
                                                            <Navigation className="w-5 h-5" />
                                                            נווט עכשיו דרך Waze
                                                        </a>
                                                        <a
                                                            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${addr.address}, ${addr.city}`)}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="w-full bg-[#4285F4] hover:bg-[#357ae8] text-white font-black py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 text-base shadow-md transition-all hover:scale-[1.02]"
                                                        >
                                                            <MapPin className="w-5 h-5" />
                                                            נווט עכשיו דרך Google Maps
                                                        </a>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Prev/Next business navigation */}
            <div className="container mx-auto px-4 pb-8">
                <BusinessPrevNextNav business={business} />
            </div>

            {/* Mobile Bottom Action Bar */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 md:hidden z-50 flex gap-3 pb-safe-area">
                {phoneNumbers[0] && (
                    revealedPhones[0] ? (
                        <a href={`tel:${phoneNumbers[0].number}`} onClick={() => trackEvent(business.id, 'phone_call')} className="flex-1">
                            <Button className="w-full rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-lg h-12 text-base font-bold">
                                <Phone className="w-5 h-5 ml-1" />
                                {phoneNumbers[0].number}
                            </Button>
                        </a>
                    ) : (
                        <Button
                            className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-lg h-12 text-lg"
                            onClick={() => { setRevealedPhones(prev => ({ ...prev, 0: true })); trackEvent(business.id, 'phone_revealed'); }}
                        >
                            <Phone className="w-5 h-5 ml-2" />
                            הצג מספר
                        </Button>
                    )
                )}
                {phoneNumbers.some(p => p.has_whatsapp) && (
                    <Button 
                        onClick={() => {
                            trackEvent(business.id, 'whatsapp_click');
                            const p = phoneNumbers.find(p => p.has_whatsapp) || phoneNumbers[0];
                            const cleanNumber = p.number.replace(/\D/g, '');
                            const whatsappNumber = cleanNumber.startsWith('0') ? '972' + cleanNumber.substring(1) : cleanNumber;
                            const prefilledMessage = encodeURIComponent("היי, הגעתי לעסק שלך דרך אתר 'פרסום המונים' (נא לא לערוך הודעה זו)\n\n");
                            window.open(`https://wa.me/${whatsappNumber}?text=${prefilledMessage}`, '_blank');
                        }}
                        className="bg-green-500 hover:bg-green-600 text-white rounded-xl h-12 w-12 flex items-center justify-center p-0 shadow-lg"
                    >
                        <MessageCircle className="w-6 h-6" />
                    </Button>
                )}
                {acceptContact && (
                     <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="outline" className="h-12 w-12 rounded-xl border-slate-200 p-0 flex items-center justify-center">
                                <Mail className="w-6 h-6 text-slate-600" />
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                             <DialogHeader>
                                <DialogTitle>יצירת קשר</DialogTitle>
                            </DialogHeader>
                            <ContactForm businessEmail={businessOwnerEmail} businessName={effectiveBusiness.name} business={business} />
                        </DialogContent>
                     </Dialog>
                )}
            </div>
            
            {/* Safe area spacer for mobile */}
            <div className="h-20 md:hidden" />
        </div>
    );
}