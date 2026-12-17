import { coverOf } from '@/lib/topicCovers';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, ExternalLink, Gift, BadgeCheck } from 'lucide-react';
import { createBusinessUrl } from '@/components/business/businessSlug';
import PromoModal from '@/components/PromoModal';

export default function BusinessCard({ biz, match }) {
    const [isPromoOpen, setIsPromoOpen] = useState(false);
    const phone = biz.phone_numbers?.[0];
    const hasWhatsapp = phone?.has_whatsapp;
    const promo = biz.active_promotion;
    const offerUrl = typeof promo?.url === 'string' && /^https:\/\//i.test(promo.url) &&
        new Date(promo.expires_at).getTime() > Date.now() ? promo.url : null;
    const hasPromo = Boolean(offerUrl);
    const hasRecommendation = biz.has_recommendation === true;
    const isHighlighted = hasPromo || hasRecommendation;

    return (
        <div className={`w-64 bg-white rounded-xl overflow-hidden hover:shadow-md transition-all flex flex-col flex-shrink-0 ${
            isHighlighted ? 'border-2 border-amber-400 ring-2 ring-amber-100 shadow-md' : 'border border-slate-200'
        }`}>
            <div className="relative h-28 bg-slate-100 overflow-hidden">
                {coverOf(biz) ? (
                    <img 
                        src={coverOf(biz)} 
                        alt={biz.name}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-100 p-3 overflow-hidden">
                        <span className="text-slate-400 font-black text-xl text-center leading-tight select-none break-words line-clamp-3">
                            {biz.name}
                        </span>
                    </div>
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
                <h3 className="font-bold text-slate-900 line-clamp-1 text-sm">{biz.name}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 flex-grow">{biz.description}</p>
                {match?.reason && match.reason !== biz.name && match.reason !== biz.description && (
                    <p className="text-xs text-teal-800 line-clamp-3">מתוך פרופיל העסק — {match.reason}</p>
                )}
                {match?.unverified?.length > 0 && (
                    <p className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">כדאי לברר מול העסק — {match.unverified.join(' · ')}</p>
                )}
                {biz.locations?.length > 0 && (
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{biz.locations.join(', ')}</span>
                    </div>
                )}
            </div>
            {offerUrl && (
                <div className="ds-notice mx-3 mb-3 p-2 text-xs">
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