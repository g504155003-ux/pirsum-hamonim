import React from 'react';
import { Phone, Globe, MessageCircle, ExternalLink } from 'lucide-react';

export default function AlephonBusinessHalf({ business }) {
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

    return (
        <div className="flex gap-4 p-5 h-full" style={{ minHeight: '120mm' }}>
            {/* Image */}
            <div className="flex-shrink-0" style={{ width: '90px', height: '90px', marginTop: '4px' }}>
                {mainImage ? (
                    <img
                        src={mainImage}
                        alt={business.name}
                        className="w-full h-full object-cover rounded-xl border-2 border-slate-200 shadow-sm"
                        style={{ width: '90px', height: '90px' }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                    />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl border-2 border-teal-200 flex items-center justify-center">
                        <span className="text-3xl">🏢</span>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="flex-1 flex flex-col gap-2 text-right">
                {/* Name & Category */}
                <div>
                    <h3 className="text-xl font-black text-slate-900 leading-tight">{business.name}</h3>
                    {mainCategory && (
                        <span className="inline-block bg-teal-600 text-white text-xs font-bold px-2 py-0.5 rounded-full mt-1">
                            {mainCategory}
                        </span>
                    )}
                    {subCategories.length > 0 && (
                        <span className="mr-1 text-xs text-slate-500">{subCategories.join(' • ')}</span>
                    )}
                </div>

                {/* Description */}
                {business.description && (
                    <p className="text-sm text-slate-700 leading-relaxed line-clamp-2">{business.description}</p>
                )}
                {business.detailed_description && !business.description && (
                    <p className="text-sm text-slate-700 leading-relaxed line-clamp-2">
                        {business.detailed_description.replace(/<[^>]*>/g, '').substring(0, 150)}
                    </p>
                )}

                {/* Contact Row */}
                <div className="flex flex-wrap gap-3 mt-auto pt-2 border-t border-slate-100">
                    {/* Phone */}
                    {primaryPhone && (
                        <a
                            href={`tel:${primaryPhone.number}`}
                            className="flex items-center gap-1.5 text-slate-700 hover:text-teal-600 text-sm font-medium"
                        >
                            <Phone className="w-3.5 h-3.5 text-teal-500 flex-shrink-0" />
                            <span dir="ltr">{primaryPhone.number}</span>
                        </a>
                    )}

                    {/* WhatsApp */}
                    {hasWhatsapp && primaryPhone && (
                        <a
                            href={`https://wa.me/${primaryPhone.number.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-green-700 hover:text-green-600 text-sm font-medium"
                        >
                            <MessageCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>וואטסאפ</span>
                        </a>
                    )}

                    {/* Contact via site */}
                    {business.accept_contact_from_website && (
                        <a
                            href={businessPageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                            <MessageCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>שלח הודעה</span>
                        </a>
                    )}

                    {/* Website */}
                    {business.website_url && (
                        <a
                            href={business.website_url.startsWith('http') ? business.website_url : `https://${business.website_url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-slate-500 hover:text-teal-600 text-sm"
                        >
                            <Globe className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="text-xs underline">{business.website_url}</span>
                        </a>
                    )}

                    {/* Business page link */}
                    <a
                        href={businessPageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-teal-600 hover:text-teal-700 text-sm font-bold mr-auto"
                    >
                        <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>לדף העסק</span>
                    </a>
                </div>
            </div>
        </div>
    );
}