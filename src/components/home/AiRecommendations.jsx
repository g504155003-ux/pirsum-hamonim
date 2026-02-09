import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import BusinessCard from '@/components/BusinessCard';
import { Sparkles, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AiRecommendations() {
    const [recommendations, setRecommendations] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const fetchRecommendations = async () => {
            try {
                // Only fetch if user is logged in
                const user = await base44.auth.me().catch(() => null);
                if (!user) {
                    setIsLoading(false);
                    return;
                }

                const response = await base44.functions.invoke('getAiRecommendations');
                if (response.data && response.data.recommendations && response.data.recommendations.length > 0) {
                    setRecommendations(response.data.recommendations);
                    setIsVisible(true);
                }
            } catch (error) {
                console.error("Failed to fetch AI recommendations", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchRecommendations();
    }, []);

    if (!isVisible) return null;

    return (
        <section className="py-12 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white relative overflow-hidden">
            {/* Background Decorations */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

            <div className="container mx-auto px-4 relative z-10">
                <div className="flex items-center gap-3 mb-8">
                    <div className="p-2 bg-gradient-to-br from-teal-400 to-teal-600 rounded-lg shadow-lg shadow-teal-500/20">
                        <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-300">
                            מומלץ במיוחד עבורך
                        </h2>
                        <p className="text-slate-400 text-sm md:text-base">
                            עסקים שנבחרו בקפידה על בסיס ההעדפות שלך
                        </p>
                    </div>
                </div>

                {isLoading ? (
                    <div className="flex justify-center items-center h-48">
                        <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {recommendations.map((business, index) => (
                            <motion.div
                                key={business.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <BusinessCard business={business} />
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}