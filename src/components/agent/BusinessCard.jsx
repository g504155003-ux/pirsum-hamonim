import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, ExternalLink } from 'lucide-react';
import { createBusinessUrl } from '@/components/business/businessSlug';

export default function BusinessCard({ biz }) {
    const phone = biz.phone_numbers?.[0];
    const hasWhatsapp = phone?.has_whatsapp;

    return (
        <div className="w-64 bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-all flex flex-col flex-shrink-0">
            <div className="h-28 bg-slate-100 overflow-hidden">
                <img 
                    src={biz.image_urls?.[0] || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=400&q=80'} 
                    alt={biz.name}
                    className="w-full h-full object-cover"
                />
            </div>
            <div className="p-3 flex flex-col gap-1 flex-grow">
                <h3 className="font-bold text-slate-900 line-clamp-1 text-sm">{biz.name}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 flex-grow">{biz.description}</p>
                {biz.locations?.length > 0 && (
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{biz.locations.join(', ')}</span>
                    </div>
                )}
            </div>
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