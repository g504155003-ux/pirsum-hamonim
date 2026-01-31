import React from 'react';
import { motion } from 'framer-motion';
import { Star, Quote, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const ReviewCard = ({ review, delay, onClick }) => (
    <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay }}
        onClick={onClick}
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

export default function RecentReviews({ reviews }) {
    const navigate = useNavigate();
    
    if (!reviews || reviews.length === 0) return null;

    const handleReviewClick = (businessId) => {
        navigate(createPageUrl('Business') + `?businessId=${businessId}`);
    };

    return (
        <section className="py-24 bg-gradient-to-b from-[#F8F9FA] to-white relative overflow-hidden">
            {/* Background Decorations */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-teal-50 rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/3"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-50 rounded-full blur-3xl opacity-50 translate-y-1/2 -translate-x-1/3"></div>

            <div className="container mx-auto px-4 relative z-10">
                <div className="text-center mb-16">
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100 mb-6"
                    >
                        <span className="flex h-2 w-2 rounded-full bg-teal-500 animate-pulse"></span>
                        <span className="text-sm font-bold text-slate-600">המלצות טריות מהשטח</span>
                    </motion.div>
                    
                    <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight">
                        מה אומרים בקהילה
                        <span className="text-teal-600 text-5xl">.</span>
                    </h2>
                    <p className="text-slate-500 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
                        אלפי בעלי עסקים ולקוחות כבר נהנים מהפלטפורמה. הנה מה שיש להם להגיד על החוויה.
                    </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {reviews.slice(0, 3).map((review, i) => (
                        <ReviewCard 
                            key={review.id || i} 
                            review={review} 
                            delay={i * 0.1}
                            onClick={() => handleReviewClick(review.business_id)}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}