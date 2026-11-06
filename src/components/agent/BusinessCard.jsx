import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, ExternalLink, Gift, BadgeCheck } from 'lucide-react';
import { createBusinessUrl } from '@/components/business/businessSlug';
import PromoModal from '@/components/PromoModal';

export default function BusinessCard({ biz }) {
    const [isPromoOpen, setIsPromoOpen] = useState(false);
    const phone = biz.phone_numbers?.[0];
    const hasWhatsapp = phone?.has_whatsapp;
    const promo = biz.active_promotion;
    const offerUrl = typeof promo?.url === 'string' && /^https:\/\//i.test(promo.url) &&
        new Date(promo.expires_at).getTime() > Date.now() ? promo.url : null;
    const hasPromo = Boolean(offerUrl);
    const hasRecommendation = biz.has_recommendation === true;
    const isHighlighted = hasPromo || hasRecommendation;
    const imageUrl = biz.image_urls?.[0] || null;

    return (
        <div className={`w-64 bg-white rounded-xl overflow-hidden hover:shadow-md transition-all flex flex-col flex-shrink-0 ${
            isHighlighted ? 'border-2 border-amber-400 ring-2 ring-amber-100 shadow-md' : 'border border-slate-200'
        }`}>
            <div className="relative h-28 bg-slate-100 overflow-hidden">
                <img 
                    src={imageUrl || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=400&q=80'} 
                    alt={biz.name}
                    className="w-full h-full object-cover"
                />
                {imageUrl && (
                    <>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                        <h3 className="absolute bottom-1.5 right-2 left-2 text-white font-black text-sm leading-tight line-clamp-1 drop-shadow">
                            {biz.name}
                        </h3>
                    </>
                )}
                {isHighlighted && (
                    <div className="absolute top-1.5 right-1.5 left-1.5 flex flex-wrap gap-1">
                        {hasPromo && (
                            <span className="inline-flex items-center gap-1 bg-amber-500 text-white text-[11px] font-black px-2 py-0.5 rounded-md shadow-md">
                                <Gift className="w-3 h-3" />
                                מבצע
                            </span>
                        )}
                        {hasRecommendation && (
                            <span className="inline-flex items-center gap-1 bg-teal-600 text-white text-[11px] font-black px-2 py-0.5 rounded-md shadow-md">
                                <BadgeCheck className="w-3 h-3" />
                                מומלץ
                            </span>
                        )}
                    </div>
                )}
            </div>
            <div className="p-3 flex flex-col gap-1 flex-grow">
                {!imageUrl && (
                    <h3 className="font-bold text-slate-900 line-clamp-1 text-sm">{biz.name}</h3>
                )}
                <p className="text-xs text-slate-500 line-clamp-2 flex-grow">{biz.description}</p>
                {biz.locations?.length > 0 && (
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{biz.locations.join(', ')}</span>
                    </div>
                )}
            </div>
            {offerUrl && (
                <div className="mx-3 mb-3 p-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-xs">
                    <div className="flex items-center gap-1 font-bold">
                        <Gift className="w-3.5 h-3.5" />
                        מבצע או הודעה מיוחדת בתוקף
                    </div>
                    <button type="button" onClick={() => setIsPromoOpen(true)}
                        className="inline-block mt-1 underline font-medium text-right">
                        צפייה בפרטי המבצע או העדכון
                    </button>
                </div>
            )}
            <PromoModal
                open={isPromoOpen}
                onClose={() => setIsPromoOpen(false)}
                url={offerUrl}
                businessName={biz.name}
            />
            <div className="px-3 pb-3 flex gap-2">
                <Link 
                    to={createBusinessUrl(biz.id, biz.name)}
                    className="flex-1 text-center text-xs bg-teal-600 hover:bg-teal-700 text-white py-1.5 rounded-lg font-medium flex items-center justify-center gap-1 transition-colors"
                >
                    <ExternalLink className="w-3 h-3" />
                    פרטים
                </Link>
                {phone && (
                    <a 
                        href={hasWhatsapp ? `https://wa.me/972${phone.number.replace(/^0/, '')}` : `tel:${phone.number}`}
                        target={hasWhatsapp ? '_blank' : undefined}
                        rel="noopener noreferrer"
                        className="flex-1 text-center text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 rounded-lg font-medium flex items-center justify-center gap-1 transition-colors"
                    >
                        <Phone className="w-3 h-3" />
                        {hasWhatsapp ? 'וואטסאפ' : 'התקשר'}
                    </a>
                )}
            </div>
        </div>
    );
}