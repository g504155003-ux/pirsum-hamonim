import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Phone, MessageCircle, Star, Eye, ArrowLeft, Image, Crown, Tag, X, FileText, Pencil, Navigation, Video } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import FavoriteButton from './FavoriteButton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { createBusinessUrl } from '@/components/business/businessSlug';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import BusinessForm from './BusinessForm';

const trackEvent = (businessId, eventType) => {
    base44.entities.BusinessAnalyticsEvent.create({
        business_id: businessId,
        event_type: eventType,
        source: 'business_card',
        timestamp: new Date().toISOString(),
    }).catch(() => {});
};

export default function BusinessCard({ business, recommendationCount, onCategoryClick, showOnSale, user, distanceKm }) {
    const navigate = useNavigate();
    const [promoModalOpen, setPromoModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const isAdmin = user?.role === 'admin';
    
    if (!business) return null;

    // Check if business has active promo
    const hasActivePromo = business.temporary_image_url &&
        business.temporary_image_expiry_date &&
        !isNaN(new Date(business.temporary_image_expiry_date).getTime()) &&
        new Date(business.temporary_image_expiry_date) > new Date() &&
        !business.temporary_image_hidden;
    
    const isPdf = hasActivePromo && business.temporary_image_url.toLowerCase().includes('.pdf');

    const imageUrl = (business.image_urls && business.image_urls.length > 0) 
        ? business.image_urls[0] 
        : null;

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
        {promoModalOpen && hasActivePromo && (
            <div 
                className="fixed inset-0 z-[999] bg-black/80 flex items-center justify-center p-4"
                onClick={() => setPromoModalOpen(false)}
            >
                <div className="relative max-w-2xl w-full max-h-[90vh]" onClick={e => e.stopPropagation()}>
                    <button 
                        onClick={() => setPromoModalOpen(false)}
                        className="absolute -top-10 left-0 text-white hover:text-slate-300 transition-colors"
                    >
                        <X className="w-7 h-7" />
                    </button>
                    <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
                        <div className="bg-slate-900 px-4 py-3 flex items-center gap-2">
                            <Tag className="w-4 h-4 text-red-400" />
                            <span className="text-white font-bold text-sm">מבצע מיוחד — {business.name}</span>
                        </div>
                        {isPdf ? (
                            <div className="p-8 text-center">
                                <FileText className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                                <p className="text-slate-600 mb-4">קובץ מסמך מצורף</p>
                                <a 
                                    href={business.temporary_image_url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="inline-block bg-teal-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-teal-700 transition-colors"
                                >
                                    פתח מסמך
                                </a>
                            </div>
                        ) : (
                            <img 
                                src={business.temporary_image_url} 
                                alt={`מבצע - ${business.name}`}
                                className="w-full object-contain max-h-[70vh]"
                            />
                        )}
                    </div>
                </div>
            </div>
        )}

        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={handleCardClick}
            className={`group rounded-2xl overflow-hidden border-2 transition-all duration-300 flex flex-col h-full cursor-pointer relative ${
                isPremium
                    ? 'bg-gradient-to-br from-amber-50 via-white to-violet-50 border-amber-400 hover:border-violet-500 shadow-lg shadow-amber-200/40 hover:shadow-2xl hover:shadow-violet-300/40 ring-1 ring-amber-200/60'
                    : 'bg-white border-teal-500 hover:border-teal-600 shadow-sm hover:shadow-xl hover:shadow-teal-900/5'
            }`}
        >
            {isPremium && (
                <div className="absolute inset-0 pointer-events-none rounded-2xl bg-gradient-to-tr from-transparent via-amber-100/20 to-violet-100/20" />
            )}
            {/* Image Section */}
            <div className="relative h-20 sm:h-40 overflow-hidden bg-slate-100">
                {imageUrl ? (
                    <img 
                        src={imageUrl} 
                        alt={business.name} 
                        className="w-full h-full object-contain transform group-hover:scale-105 transition-transform duration-700"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-100 p-4 overflow-hidden">
                        <span className="text-slate-400 font-black text-2xl text-center leading-tight select-none break-words line-clamp-3">
                            {business.name}
                        </span>
                    </div>
                )}
                <div className="absolute top-1.5 right-1.5 sm:top-3 sm:right-3 flex items-center gap-1 sm:gap-2">
                    <div 
                        className="bg-white/90 backdrop-blur-sm px-1.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold text-slate-800 shadow-sm cursor-pointer hover:bg-teal-500 hover:text-white hover:shadow-md hover:scale-105 hover:border-2 hover:border-teal-600 transition-all duration-200"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (onCategoryClick) {
                                onCategoryClick(categoryText);
                            }
                        }}
                    >
                        {categoryText}
                    </div>
                    {business.categories && business.categories.filter(c => c !== categoryText).length > 0 && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="bg-white/90 backdrop-blur-sm px-1.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold text-slate-800 shadow-sm cursor-pointer hover:bg-teal-500 hover:text-white hover:shadow-md hover:scale-105 hover:border-2 hover:border-teal-600 transition-all duration-200">
                                        +{business.categories.filter(c => c !== categoryText).length}
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <div className="flex flex-col gap-2">
                                        <div className="text-xs font-bold text-white mb-1 text-right">:קטגוריות נוספות</div>
                                        <div className="flex flex-col gap-1.5">
                                            {business.categories.filter(c => c !== categoryText).map((category, idx) => (
                                                <div 
                                                    key={idx} 
                                                    className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-slate-800 shadow-sm cursor-pointer hover:bg-teal-500 hover:text-white hover:shadow-md hover:scale-105 hover:border-2 hover:border-teal-600 transition-all duration-200"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (onCategoryClick) {
                                                            onCategoryClick(category);
                                                        }
                                                    }}
                                                >
                                                    {category}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )}
                </div>
                <div className="absolute top-1.5 left-1.5 sm:top-3 sm:left-3 z-10 flex flex-col gap-1 sm:gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {isAdmin && (
                        <button
                            onClick={(e) => { e.stopPropagation(); setEditModalOpen(true); }}
                            className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-[10px] sm:text-xs font-bold px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-full shadow-md transition-colors"
                        >
                            <Pencil className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            ערוך
                        </button>
                    )}
                    <FavoriteButton businessId={business.id} />
                    {business.payment_plan === 'premium' && (
                        <div className="flex items-center gap-0.5 sm:gap-1 bg-gradient-to-r from-violet-600 to-purple-600 text-white text-[8px] sm:text-[10px] font-black px-1 py-0.5 sm:px-2 sm:py-1 rounded-full shadow-md">
                            <Crown className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
                            פרמיום
                        </div>
                    )}
                </div>
                {recommendationCount > 0 && (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="absolute bottom-1.5 right-1.5 sm:bottom-3 sm:right-3 bg-slate-900/80 backdrop-blur-sm px-1 py-0.5 sm:px-2 sm:py-1 rounded sm:rounded-lg flex items-center gap-0.5 sm:gap-1 text-amber-400 text-[10px] sm:text-xs font-bold cursor-help">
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
                {(business.business_video_url || (business.image_urls && business.image_urls.length > 1)) && (
                    <div className="absolute bottom-1.5 left-1.5 sm:bottom-3 sm:left-3 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        {business.business_video_url && (
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="bg-slate-900/80 backdrop-blur-sm px-1 py-0.5 sm:px-2 sm:py-1 rounded sm:rounded-lg flex items-center gap-0.5 sm:gap-1 text-teal-300 text-[10px] sm:text-xs font-bold cursor-help">
                                            <Video className="w-3 h-3 sm:w-4 sm:h-4" />
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>יש סרטון</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        )}
                        {business.image_urls && business.image_urls.length > 1 && (
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="bg-slate-900/80 backdrop-blur-sm px-1 py-0.5 sm:px-2 sm:py-1 rounded sm:rounded-lg flex items-center gap-0.5 sm:gap-1 text-amber-400 text-[10px] sm:text-xs font-bold cursor-help">
                                            <Image className="w-3 h-3 sm:w-4 sm:h-4" />
                                            <span>{business.image_urls.length - 1}+</span>
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>תמונות נוספות</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        )}
                    </div>
                )}
            </div>

            {/* Content Section */}
            <div className="p-2 sm:p-4 flex-grow flex flex-col">
                <div className="flex justify-between items-start mb-0.5 sm:mb-1">
                    <h3 className="text-sm sm:text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-teal-600 transition-colors">
                        {business.name}
                    </h3>
                </div>

                <div className="flex items-center gap-1 text-slate-500 text-xs sm:text-sm mb-1 sm:mb-1.5">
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

                <p className="text-slate-600 text-xs sm:text-sm line-clamp-1 sm:line-clamp-2 mb-2 sm:mb-3 flex-grow">
                    {business.description}
                </p>

                {/* Actions Footer */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 mt-auto pt-1.5 sm:pt-3 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                    <Link 
                        to={createBusinessUrl(business.id, business.name)}
                        className={`${hasActivePromo ? 'col-span-1' : 'col-span-2'} bg-slate-900 hover:bg-slate-800 text-white rounded-lg sm:rounded-xl flex items-center justify-center gap-1 sm:gap-2 py-1 sm:py-2 transition-all text-xs sm:text-sm font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 group/btn`}
                    >
                        פרטים
                        <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 group-hover/btn:-translate-x-1 transition-transform" />
                    </Link>

                    {hasActivePromo && (
                        <button
                            onClick={(e) => { e.stopPropagation(); setPromoModalOpen(true); }}
                            className="col-span-1 bg-red-600 hover:bg-red-700 text-white border border-red-600 rounded-lg sm:rounded-xl flex items-center justify-center gap-1 py-1 sm:py-2 transition-all text-xs sm:text-sm font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 ring-2 ring-red-500/20 hover:ring-red-500/40"
                        >
                            🔥 מבצע
                        </button>
                    )}

                    {mainPhone && (
                        <a 
                            href={`tel:${mainPhone}`}
                            onClick={() => trackEvent(business.id, 'phone_call')}
                            className="bg-teal-50 hover:bg-teal-500 text-teal-600 hover:text-white border border-teal-100 hover:border-teal-500 rounded-lg sm:rounded-xl flex items-center justify-center py-1.5 sm:py-0 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 group/phone"
                            title="חייג לעסק"
                        >
                            <Phone className="w-4 h-4 sm:w-5 sm:h-5 group-hover/phone:rotate-12 transition-transform" />
                        </a>
                    )}

                    {whatsappNumber && (
                        <a 
                            href={`https://wa.me/${whatsappNumber.replace(/\D/g,'')}?text=${encodeURIComponent("היי, הגעתי לעסק שלך דרך אתר 'פרסום המונים' (נא לא לערוך הודעה זו)")}`}
                            target="_blank" 
                            rel="noopener noreferrer"
                            onClick={() => trackEvent(business.id, 'whatsapp_click')}
                            className="bg-green-50 hover:bg-green-500 text-green-600 hover:text-white border border-green-100 hover:border-green-500 rounded-lg sm:rounded-xl flex items-center justify-center py-1.5 sm:py-0 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 group/wa"
                            title="שלח הודעה"
                        >
                            <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 group-hover/wa:scale-110 transition-transform" />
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