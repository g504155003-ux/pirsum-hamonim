import React from 'react';
import { Phone, Globe, MessageCircle, ExternalLink, Star, Images } from 'lucide-react';

export default function AlephonBusinessHalf({ business, recommendationCount = 0 }) {
    const images = business.image_urls || [];
    const mainImage = images.length > 0 ? images[0] : null;
    const extraImagesCount = images.length > 1 ? images.length - 1 : 0;

    const primaryPhone = business.phone_numbers && business.phone_numbers.length > 0
        ? business.phone_numbers[0]
        : null;
    const hasWhatsapp = primaryPhone?.has_whatsapp;

    const mainCategory = business.main_category || (business.categories && business.categories[0]) || '';
    const subCategories = (business.categories || []).filter(c => c !== mainCategory);

    const shortDescription = business.description || '';
    const longDescription = business.detailed_description
        ? business.detailed_description.replace(/<[^>]*>/g, '').substring(0, 220)
        : '';

    const businessPageUrl = `${window.location.origin}/Business?id=${business.id}`;

    return (
        <div className="flex gap-0 p-0 h-full" style={{ minHeight: '130mm' }}>

            {/* Left: Large Image Block */}
            <div className="flex-shrink-0 flex flex-col" style={{ width: '175px', padding: '10px 8px 10px 4px' }}>
                {mainImage ? (
                    <div className="relative rounded-xl overflow-hidden border-2 border-slate-200 shadow-md" style={{ width: '163px', height: '163px' }}>
                        <img
                            src={mainImage}
                            alt={business.name}
                            className="w-full h-full object-cover"
                            onError={(e) => { e.target.parentElement.innerHTML = '<div style="width:100%;height:100%;background:linear-gradient(135deg,#f0fdfa,#ccfbf1);display:flex;align-items:center;justify-content:center;font-size:40px">🏢</div>'; }}
                        />
                        {/* Extra images badge */}
                        {extraImagesCount > 0 && (
                            <div className="absolute bottom-1.5 left-1.5 bg-black/70 text-white text-xs font-bold px-1.5 py-0.5 rounded-lg flex items-center gap-1">
                                <Images className="w-3 h-3" />
                                <span>+{extraImagesCount}</span>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="rounded-xl border-2 border-teal-200 bg-gradient-to-br from-teal-50 to-teal-100 flex items-center justify-center" style={{ width: '163px', height: '163px' }}>
                        <span style={{ fontSize: '48px' }}>🏢</span>
                    </div>
                )}

                {/* Recommendation count under image */}
                {recommendationCount > 0 && (
                    <div className="flex items-center justify-center gap-1 mt-2 bg-amber-50 border border-amber-200 rounded-lg py-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                        <span className="text-amber-700 font-bold text-xs">{recommendationCount} המלצות</span>
                    </div>
                )}
            </div>

            {/* Right: Content */}
            <div className="flex-1 flex flex-col text-right pr-4 pl-3 py-3 border-r border-slate-100">

                {/* Categories */}
                <div className="flex flex-wrap gap-1 justify-start flex-row-reverse mb-1">
                    {mainCategory && (
                        <span className="bg-teal-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
                            {mainCategory}
                        </span>
                    )}
                    {subCategories.map(cat => (
                        <span key={cat} className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full border border-slate-200">
                            {cat}
                        </span>
                    ))}
                </div>

                {/* Business Name */}
                <h3 className="text-2xl font-black text-slate-900 leading-tight mb-1">{business.name}</h3>

                {/* Short description */}
                {shortDescription && (
                    <p className="text-sm text-slate-600 font-medium leading-snug mb-1.5 line-clamp-2">
                        {shortDescription}
                    </p>
                )}

                {/* Long description */}
                {longDescription && (
                    <p className="text-xs text-slate-500 leading-relaxed mb-2 line-clamp-3">
                        {longDescription}{longDescription.length >= 220 ? '...' : ''}
                    </p>
                )}

                {/* Divider */}
                <div className="h-px bg-slate-100 my-2" />

                {/* Contact info */}
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 justify-end mt-auto">

                    {primaryPhone && (
                        <a href={`tel:${primaryPhone.number}`}
                            className="flex items-center gap-1.5 text-slate-700 text-sm font-semibold hover:text-teal-600">
                            <Phone className="w-3.5 h-3.5 text-teal-500 flex-shrink-0" />
                            <span dir="ltr">{primaryPhone.number}</span>
                        </a>
                    )}

                    {hasWhatsapp && primaryPhone && (
                        <a href={`https://wa.me/${primaryPhone.number.replace(/\D/g, '')}`}
                            target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-green-700 text-sm font-semibold hover:text-green-600">
                            <MessageCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>וואטסאפ</span>
                        </a>
                    )}

                    {business.accept_contact_from_website && (
                        <a href={businessPageUrl} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-blue-600 text-sm font-semibold hover:text-blue-700">
                            <MessageCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>שלח הודעה</span>
                        </a>
                    )}

                    {business.website_url && (
                        <a href={business.website_url.startsWith('http') ? business.website_url : `https://${business.website_url}`}
                            target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-slate-500 text-xs hover:text-teal-600">
                            <Globe className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="underline">{business.website_url}</span>
                        </a>
                    )}

                    <a href={businessPageUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-teal-600 text-sm font-bold hover:text-teal-700">
                        <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>לדף העסק</span>
                    </a>
                </div>
            </div>
        </div>
    );
}