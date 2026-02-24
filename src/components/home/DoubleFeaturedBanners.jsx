import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Globe } from 'lucide-react';
import { motion } from 'framer-motion';

const PASTEL_COLORS = [
    'bg-teal-50 border-teal-100',
    'bg-blue-50 border-blue-100',
    'bg-amber-50 border-amber-100',
    'bg-purple-50 border-purple-100',
];

function FeaturedBannerCard({ business, colorIndex = 0 }) {
    if (!business) return null;

    const imageUrl = business.image_urls?.[0];
    const colorClass = PASTEL_COLORS[colorIndex % PASTEL_COLORS.length];

    return (
        <motion.div
            whileHover={{ y: -6, boxShadow: '0 20px 40px rgba(0,0,0,0.10)' }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className={`rounded-2xl border ${colorClass} bg-white shadow-sm overflow-hidden flex flex-col h-full`}
            style={{ borderRadius: 16 }}
        >
            <Link to={createPageUrl('Business') + `?id=${business.id}&name=${encodeURIComponent((business.name || '').replace(/\s+/g, '-'))}`} className="flex flex-col h-full group">
                {/* Image */}
                {imageUrl && (
                    <div className="w-full h-48 overflow-hidden flex-shrink-0">
                        <img
                            src={imageUrl}
                            alt={business.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                    </div>
                )}

                <div className="flex flex-col flex-grow p-6">
                    {/* Logo / Icon placeholder */}
                    <div className="flex items-center gap-3 mb-3">
                        {imageUrl ? (
                            <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-100 flex-shrink-0 shadow-sm">
                                <img src={imageUrl} alt={business.name} className="w-full h-full object-cover" />
                            </div>
                        ) : (
                            <div className="w-12 h-12 rounded-xl bg-teal-100 flex items-center justify-center flex-shrink-0">
                                <span className="text-2xl font-black text-teal-600">{business.name?.charAt(0)}</span>
                            </div>
                        )}
                        <div>
                            <span className="text-xs font-semibold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
                                ✨ מומלץ
                            </span>
                        </div>
                    </div>

                    {/* Name */}
                    <h3 className="text-xl font-black text-slate-900 mb-2 group-hover:text-teal-600 transition-colors leading-tight">
                        {business.name}
                    </h3>

                    {/* Description */}
                    <p className="text-slate-500 text-sm leading-relaxed flex-grow line-clamp-3 mb-4">
                        {business.description}
                    </p>

                    {/* CTA */}
                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                        <span className="text-teal-600 font-bold text-sm flex items-center gap-1 group-hover:gap-2 transition-all">
                            צפייה בפרטים
                            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                        </span>
                        {business.website_url && (
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                                <Globe className="w-3.5 h-3.5" />
                                אתר
                            </span>
                        )}
                    </div>
                </div>
            </Link>
        </motion.div>
    );
}

export default function DoubleFeaturedBanners() {
    // Fetch featured banner settings
    const { data: settings = [] } = useQuery({
        queryKey: ['featuredBannersSettings'],
        queryFn: () => base44.entities.SystemSetting.filter({ key: 'featured_banners' }),
        staleTime: 1000 * 60 * 5,
    });

    const { data: allBusinesses = [] } = useQuery({
        queryKey: ['activeBusinessesForBanners'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }),
        staleTime: 1000 * 60 * 5,
    });

    if (!settings.length || !allBusinesses.length) return null;

    let bannerIds = [];
    try {
        bannerIds = JSON.parse(settings[0].value || '[]');
    } catch {
        return null;
    }

    const bannerBusinesses = bannerIds
        .map(id => allBusinesses.find(b => b.id === id))
        .filter(Boolean)
        .slice(0, 2);

    if (bannerBusinesses.length === 0) return null;

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {bannerBusinesses.map((business, idx) => (
                    <FeaturedBannerCard key={business.id} business={business} colorIndex={idx} />
                ))}
            </div>
        </div>
    );
}