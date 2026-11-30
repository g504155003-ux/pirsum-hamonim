import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Phone, MessageCircle, Star, Eye, ArrowLeft, Image, Crown, Pencil, Navigation, Video } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import FavoriteButton from './FavoriteButton';
import BusinessLikeButton from './BusinessLikeButton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { createBusinessUrl } from '@/components/business/businessSlug';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import BusinessForm from './BusinessForm';
import PromoModal from './PromoModal';
import { isPdfUrl, pdfToImageUrl } from '@/lib/pdfToImage';
import { businessIconUrl } from '@/lib/categoryIcons';
import { ownCoverOf, topicCoverFor } from '@/lib/topicCovers';

// Default avatar silhouette for a business with no logo and no field icon (same as the home page cards)
function EmptyProfile() {
    return (
        <svg viewBox="0 0 97 97" aria-hidden className="h-full w-full">
            <circle cx="48.5" cy="38" r="17" fill="#b9c8da" />
            <path d="M14 92c3-19 17-30 34.5-30S80 73 83 92z" fill="#b9c8da" />
        </svg>
    );
}

const trackEvent = (businessId, eventType) => {
    base44.entities.BusinessAnalyticsEvent.create({
        business_id: businessId,
        event_type: eventType,
        source: 'business_card',
        timestamp: new Date().toISOString(),
    }).catch(() => {});
};

export default function BusinessCard({ business, recommendationCount, onCategoryClick, showOnSale, user, distanceKm, rotatePromo = false }) {
    const navigate = useNavigate();
    const [promoModalOpen, setPromoModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [showPromo, setShowPromo] = useState(false);
    const [promoImage, setPromoImage] = useState(null);
    const isAdmin = user?.role === 'admin';

    // Check if business has active promo
    const hasActivePromo = !!business?.temporary_image_url &&
        !!business?.temporary_image_expiry_date &&
        !isNaN(new Date(business.temporary_image_expiry_date).getTime()) &&
        new Date(business.temporary_image_expiry_date) > new Date() &&
        !business?.temporary_image_hidden;
    
    const imageUrl = ownCoverOf(business);

    const logoIcon = business?.logo_url ? null : businessIconUrl(business);

    const promoUrl = hasActivePromo ? business.temporary_image_url : null;
    const promoIsPdf = isPdfUrl(promoUrl);
    const promoIsVideo = !!promoUrl && /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(promoUrl);
    const canRotate = !!rotatePromo && !!imageUrl && !!promoUrl && !promoIsVideo;

    // מודעת מבצע שמגיעה כ-PDF — מומרת לתמונה (המרה אחת לכל מודעה), גם כשאין תמונת עסק
    useEffect(() => {
        if (!promoIsPdf || promoImage) return;
        if (imageUrl && !rotatePromo) return; // המודעה אינה מוצגת בכרטיס זה
        let alive = true;
        pdfToImageUrl(promoUrl)
            .then((src) => { if (alive && src) setPromoImage(src); })
            .catch(() => {});
        return () => { alive = false; };
    }, [promoIsPdf, promoUrl, imageUrl, rotatePromo, promoImage]);

    // מחזור בכרטיס: תמונת העסק 2 שניות → מודעת המבצע 3 שניות → חוזר חלילה
    useEffect(() => {
        if (!canRotate) return;
        const timer = setTimeout(() => setShowPromo((prev) => !prev), showPromo ? 3000 : 2000);
        return () => clearTimeout(timer);
    }, [canRotate, showPromo]);

    if (!business) return null;

    const promoImageSrc = promoIsPdf ? promoImage : (promoIsVideo ? null : promoUrl);
    // בלי תמונת עסק — מוצגת מודעת המבצע עצמה; עם תמונת עסק — מחזור ביניהן; בלי שתיהן — תמונת הקטגוריה
    const showingPromo = !!promoImageSrc && (!imageUrl || (canRotate && showPromo));
    const displayedImage = showingPromo ? promoImageSrc : (imageUrl || topicCoverFor(business));

    const whatsappNumber = business.phone_numbers?.find(p => p.has_whatsapp)?.number;
    const mainPhone = business.phone_numbers?.[0]?.number;
    
    // Fallback if location is empty
    const locationText = business.locations && business.locations.length > 0 
        ? business.locations.join(', ') 
        : 'כל הארץ';

    // Use main_category if available, otherwise first category, otherwise fallback
    const categoryText = business.main_category 
        ? business.main_category 
        : (business.categories && business.categories.length > 0 ? business.categories[0] : 'כללי');

    const handleCardClick = () => {
        navigate(createBusinessUrl(business.id, business.name));
    };

    const isPremium = business.payment_plan === 'premium';

    return (
        <>
        {/* Promo Modal */}
        <PromoModal
            open={promoModalOpen}
            onClose={() => setPromoModalOpen(false)}
            url={hasActivePromo ? business.temporary_image_url : null}
            businessName={business.name}
        />

        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={handleCardClick}
            className={`group rounded-[22px] overflow-hidden transition-all duration-300 flex flex-col h-full cursor-pointer relative ${
                isPremium
                    ? 'bg-[#fffaeb] border-2 border-[#fbc403] shadow-[0_0_20px_rgba(17,69,122,0.12)] hover:shadow-[0_6px_28px_rgba(17,69,122,0.22)]'
                    : 'bg-white border-[0.5px] border-[rgba(17,69,122,0.5)] shadow-[0_0_20px_rgba(17,69,122,0.12)] hover:shadow-[0_6px_28px_rgba(17,69,122,0.22)]'
            }`}
        >
            {isPremium && (
                <div className="absolute inset-0 pointer-events-none rounded-[22px] hidden" />
            )}
            {/* Image Section */}
            <div className="relative h-40 overflow-hidden bg-slate-100">
                {/* phones: a soft blurred copy fills the sides, so a portrait image does not float in an empty strip */}
                {displayedImage && <img src={displayedImage} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl sm:hidden" />}
                {displayedImage ? (
                    <img
                        src={displayedImage}
                        alt={business.name}
                        loading="lazy"
                        className="relative w-full h-full object-contain transform group-hover:scale-105 transition-transform duration-700"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-100 p-4 overflow-hidden">
                        <span className="text-slate-400 font-black text-2xl text-center leading-tight select-none break-words line-clamp-3">
                            {business.name}
                        </span>
                    </div>
                )}
                <div className="absolute top-3 right-3 max-w-[calc(100%-68px)] flex items-center gap-1 sm:gap-2">
                    <div 
                        className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-slate-800 shadow-sm cursor-pointer hover:bg-teal-500 hover:text-white hover:shadow-md hover:scale-105 hover:border-2 hover:border-teal-600 transition-all duration-200"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (onCategoryClick) {
                                onCategoryClick(categoryText);
                            }
                        }}
                    >
                        {categoryText}
                    </div>
                </div>
                <div className="absolute top-3 left-3 z-10 flex flex-col gap-1 sm:gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {isAdmin && (
                        <button
                            onClick={(e) => { e.stopPropagation(); setEditModalOpen(true); }}
                            className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-2 py-1 rounded-full shadow-md transition-colors"
                        >
                            <Pencil className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            ערוך
                        </button>
                    )}
                    <FavoriteButton businessId={business.id} />
                    {business.payment_plan === 'premium' && (
                        <div className="flex items-center gap-0.5 sm:gap-1 bg-gradient-to-r from-violet-600 to-purple-600 text-white text-[12px] font-black px-2 py-1 rounded-full shadow-md">
                            <Crown className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
                            פרמיום
                        </div>
                    )}
                </div>
                {recommendationCount > 0 && (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1 text-amber-400 text-xs font-bold cursor-help">
                                    <Star className="w-3 h-3 sm:w-4 sm:h-4 fill-amber-400" />
                                    <span>{recommendationCount}</span>
                                </div>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>מספר המלצות</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                )}
                {business.business_video_url && (
                    <div className="absolute bottom-3 left-3 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        {business.business_video_url && (
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="bg-slate-900/80 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1 text-teal-300 text-xs font-bold cursor-help">
                                            <Video className="w-3 h-3 sm:w-4 sm:h-4" />
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>יש סרטון</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        )}
                    </div>
                )}
            </div>

            {/* round logo on the image edge, like the home page cards (her call, 23.11.2026);
                without a logo: the field's icon, and only then an empty profile placeholder */}
            <div className="relative z-10 h-0">
                <div className="absolute left-1/2 top-0 h-16 w-16 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-2 border-white bg-[var(--ds-surface-blue)] shadow-[0_4px_14px_rgba(17,69,122,0.25)] sm:h-[72px] sm:w-[72px] sm:border-[3px]">
                    {business.logo_url ? <img src={business.logo_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                        : logoIcon ? <span className="flex h-full w-full items-center justify-center bg-[#fef3cd]"><img src={logoIcon} alt="" className="h-[64%] w-[64%]" /></span>
                        : <EmptyProfile />}
                </div>
            </div>

            {/* Content Section */}
            <div className="p-4 pt-10 sm:pt-11 flex-grow flex flex-col">
                <div className="flex justify-between items-start mb-0.5 sm:mb-1">
                    <h3 className="text-lg font-bold text-slate-900 line-clamp-2 sm:line-clamp-1 group-hover:text-teal-600 transition-colors">
                        {business.name}
                    </h3>
                    <BusinessLikeButton businessId={business.id} className="ms-2" />
                </div>

                <div className="flex items-center gap-1 text-slate-500 text-sm mb-1.5">
                    <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
                    <span className="truncate">{locationText}</span>
                </div>

                {distanceKm != null && (
                    <div className="flex items-center mb-1 sm:mb-1.5">
                        <span className="inline-flex items-center gap-1 bg-teal-50 text-teal-700 text-xs font-bold px-2 py-0.5 rounded-full border border-teal-100">
                            <Navigation className="w-3 h-3" />
                            {distanceKm.toFixed(1)} ק"מ ממך
                        </span>
                    </div>
                )}

                <p className="text-slate-600 text-sm line-clamp-2 mb-3 flex-grow">
                    {business.description}
                </p>

                {/* Actions Footer */}
                <div className="flex gap-2 sm:grid sm:grid-cols-4 sm:gap-2.5 mt-auto pt-3 [&>*]:min-h-[44px] [&>*]:flex-1 sm:[&>*]:min-h-0 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                    <Link 
                        to={createBusinessUrl(business.id, business.name)}
                        className={`${hasActivePromo ? 'col-span-1' : 'col-span-2'} ds-btn-clouds bg-[#11457a] text-white rounded-xl flex items-center justify-center gap-1 sm:gap-2 py-2 text-sm !flex-[1.6] font-bold group/btn`}
                    >
                        פרטים
                        {!hasActivePromo && <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 group-hover/btn:-translate-x-1 transition-transform" />}
                    </Link>

                    {hasActivePromo && (
                        <button
                            onClick={(e) => { e.stopPropagation(); setPromoModalOpen(true); }}
                            className="col-span-1 ds-btn-clouds ds-btn-clouds--yellow bg-[#fbc403] text-[#11457a] rounded-xl flex items-center justify-center gap-1 py-2 text-sm font-bold"
                        >
                            מבצע
                        </button>
                    )}

                    {mainPhone && (
                        <a 
                            href={`tel:${mainPhone}`}
                            onClick={() => trackEvent(business.id, 'phone_call')}
                            className="bg-teal-50 hover:bg-teal-500 text-teal-600 hover:text-white border border-teal-100 hover:border-teal-500 rounded-xl flex items-center justify-center py-1.5 sm:py-0 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 group/phone"
                            title="חייג לעסק"
                        >
                            <Phone className="w-5 h-5 group-hover/phone:rotate-12 transition-transform" />
                        </a>
                    )}

                    {whatsappNumber && (
                        <a 
                            href={`https://wa.me/${whatsappNumber.replace(/\D/g,'')}?text=${encodeURIComponent("היי, הגעתי לעסק שלך דרך אתר 'פרסום המונים' (נא לא לערוך הודעה זו)")}`}
                            target="_blank" 
                            rel="noopener noreferrer"
                            onClick={() => trackEvent(business.id, 'whatsapp_click')}
                            className="bg-green-50 hover:bg-green-500 text-green-600 hover:text-white border border-green-100 hover:border-green-500 rounded-xl flex items-center justify-center py-1.5 sm:py-0 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 group/wa"
                            title="שלח הודעה"
                        >
                            <MessageCircle className="w-5 h-5 group-hover/wa:scale-110 transition-transform" />
                        </a>
                    )}
                </div>
            </div>
        </motion.div>
        {/* Edit Modal */}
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
        </>
    );
}