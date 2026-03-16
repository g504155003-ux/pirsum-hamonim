import React from 'react';
import { Phone, Globe, MessageCircle, ExternalLink } from 'lucide-react';

export default function AlephonBusinessCard({ business }) {
    const mainImage = business.image_urls && business.image_urls.length > 0
        ? business.image_urls[0]
        : null;

    const primaryPhone = business.phone_numbers && business.phone_numbers.length > 0
        ? business.phone_numbers[0]
        : null;

    const hasWhatsapp = primaryPhone?.has_whatsapp;
    const mainCategory = business.main_category || (business.categories && business.categories[0]) || '';
    const subCategories = (business.categories || []).filter(c => c !== mainCategory);
    const businessPageUrl = `${window.location.origin}/Business?id=${business.id}`;

    const description = business.description ||
        (business.detailed_description
            ? business.detailed_description.replace(/<[^>]*>/g, '').substring(0, 160)
            : '');

    return (
        <div
            className="flex gap-4 rounded-xl border-2 border-slate-200 bg-gradient-to-bl from-white to-slate-50 shadow-sm overflow-hidden"
            style={{ flex: '1 1 0', minHeight: '76mm', maxHeight: '82mm' }}
        >
            {/* Right accent bar */}
            <div className="w-1.5 bg-gradient-to-b from-teal-500 to-teal-700 flex-shrink-0 rounded-r-xl" />

            {/* Image */}
            <div className="flex-shrink-0 flex items-center py-4 pl-1">
                <div style={{ width: '80px', height: '80px' }}>
                    {mainImage ? (
                        <img
                            src={mainImage}
                            alt={business.name}
                            className="w-full h-full object-cover rounded-xl border-2 border-slate-200 shadow"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />
                    ) : (
                        <div className="w-full h-full bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl border-2 border-teal-200 flex items-center justify-center">
                            <span className="text-3xl">🏢</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 flex flex-col text-right py-4 pr-4 pl-2 gap-1.5 overflow-hidden">
                {/* Name & Category */}
                <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 text-right">
                        <h3 className="text-lg font-black text-slate-900 leading-tight">{business.name}</h3>
                        <div className="flex flex-wrap gap-1 mt-1 justify-end">
                            {mainCategory && (
                                <span className="bg-teal-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                                    {mainCategory}
                                </span>
                            )}
                            {subCategories.slice(0, 2).map(c => (
                                <span key={c} className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full">
                                    {c}
                                </span>
                            ))}
                        </div>
                    </div>
                    <a
                        href={businessPageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-shrink-0 flex items-center gap-1 text-teal-600 hover:text-teal-700 text-xs font-bold border border-teal-200 bg-teal-50 rounded-lg px-2 py-1 mt-0.5"
                    >
                        <ExternalLink className="w-3 h-3" />
                        <span>לדף העסק</span>
                    </a>
                </div>

                {/* Description */}
                {description && (
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2 flex-1">{description}</p>
                )}

                {/* Contact Row */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-slate-200 mt-auto">
                    {primaryPhone && (
                        <a
                            href={`tel:${primaryPhone.number}`}
                            className="flex items-center gap-1.5 text-slate-700 text-sm font-semibold"
                        >
                            <Phone className="w-3.5 h-3.5 text-teal-500 flex-shrink-0" />
                            <span dir="ltr">{primaryPhone.number}</span>
                        </a>
                    )}

                    {hasWhatsapp && primaryPhone && (
                        <a
                            href={`https://wa.me/${primaryPhone.number.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-green-700 text-sm font-medium"
                        >
                            <MessageCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>וואטסאפ</span>
                        </a>
                    )}

                    {business.website_url && (
                        <a
                            href={business.website_url.startsWith('http') ? business.website_url : `https://${business.website_url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-slate-500 text-xs"
                        >
                            <Globe className="w-3 h-3 flex-shrink-0" />
                            <span className="underline truncate max-w-[140px]">{business.website_url}</span>
                        </a>
                    )}

                    {business.accept_contact_from_website && (
                        <a
                            href={businessPageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-blue-600 text-sm font-medium"
                        >
                            <MessageCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>שלח הודעה</span>
                        </a>
                    )}
                </div>
            </div>
        </div>
    );
}