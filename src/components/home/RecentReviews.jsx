import React from 'react';
import { motion } from 'framer-motion';
import { Star, Quote, User } from 'lucide-react';

const ReviewCard = ({ review, delay }) => (
    <motion.div 
        initial={{ opacity: 0, x: 20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay }}
        className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col h-full"
    >
        <div className="flex items-center gap-1 text-amber-400 mb-3">
            {[...Array(5)].map((_, i) => (
                <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-current' : 'text-slate-200'}`} />
            ))}
        </div>
        <p className="text-slate-600 mb-4 flex-grow line-clamp-3 leading-relaxed">
            "{review.comment}"
        </p>
        <div className="flex items-center gap-3 mt-auto pt-4 border-t border-slate-50">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                <User className="w-5 h-5" />
            </div>
            <div>
                <div className="font-bold text-slate-900 text-sm">{review.display_name || 'לקוח מרוצה'}</div>
                <div className="text-xs text-slate-500">עבור: {review.business_name}</div>
            </div>
        </div>
    </motion.div>
);

export default function RecentReviews({ reviews }) {
    if (!reviews || reviews.length === 0) return null;

    return (
        <section className="py-20 bg-[#F8F9FA] relative">
            <div className="container mx-auto px-4">
                <div className="text-center mb-12">
                    <h2 className="text-3xl font-black text-slate-900 mb-4">מה אומרים בקהילה?</h2>
                    <p className="text-slate-500 text-lg max-w-2xl mx-auto">
                        המלצות אמיתיות מלקוחות אמיתיים על בעלי המקצוע שלנו.
                    </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {reviews.slice(0, 3).map((review, i) => (
                        <ReviewCard key={review.id || i} review={review} delay={i * 0.1} />
                    ))}
                </div>
            </div>
        </section>
    );
}