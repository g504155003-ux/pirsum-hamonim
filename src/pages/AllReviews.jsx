import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star, Quote, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';

const ReviewCard = ({ review, delay }) => {
    const navigate = useNavigate();

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: delay * 0.05 }}
            onClick={() => navigate(createPageUrl('Business') + `?id=${review.business_id}`)}
            className="bg-white p-8 rounded-3xl border border-slate-100 shadow-lg hover:shadow-xl transition-all duration-300 flex flex-col h-full relative group overflow-hidden cursor-pointer"
        >
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                <Quote className="w-16 h-16 text-teal-600 rotate-180" />
            </div>

            <div className="relative z-10 flex flex-col h-full">
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-1 bg-amber-50 px-3 py-1 rounded-full border border-amber-100">
                        {[...Array(5)].map((_, i) => (
                            <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                        ))}
                    </div>
                    <div className="text-xs font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded-lg">
                        {new Date(review.created_date || Date.now()).toLocaleDateString('he-IL')}
                    </div>
                </div>

                <blockquote className="text-slate-700 text-lg leading-relaxed mb-8 flex-grow font-medium">
                    "{review.comment}"
                </blockquote>

                <div className="flex items-center gap-4 mt-auto pt-6 border-t border-slate-50">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-50 to-teal-100 flex items-center justify-center text-teal-600 border border-teal-200 shadow-sm">
                        <User className="w-6 h-6" />
                    </div>
                    <div>
                        <div className="font-bold text-slate-900">{review.display_name || 'לקוח מרוצה'}</div>
                        <div className="text-sm text-slate-500 flex items-center gap-1">
                            המלצה על: <span className="text-teal-600 font-medium">{review.business_name}</span>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default function AllReviews() {
    const [reviews, setReviews] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        base44.entities.Recommendation.filter({ admin_approved: true }, '-created_date', 200)
            .then(setReviews)
            .finally(() => setIsLoading(false));
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-b from-[#F8F9FA] to-white py-16" dir="rtl">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100 mb-6"
                    >
                        <span className="flex h-2 w-2 rounded-full bg-teal-500 animate-pulse"></span>
                        <span className="text-sm font-bold text-slate-600">כל ההמלצות המאומתות</span>
                    </motion.div>

                    <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight">
                        מה אומרים בקהילה
                        <span className="text-teal-600 text-5xl">.</span>
                    </h1>
                    <p className="text-slate-500 text-lg max-w-2xl mx-auto">
                        {isLoading ? 'טוען...' : `${reviews.length} המלצות מאומתות מבעלי עסקים ולקוחות`}
                    </p>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="bg-white rounded-3xl h-64 animate-pulse border border-slate-100" />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {reviews.map((review, i) => (
                            <ReviewCard key={review.id} review={review} delay={i} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}