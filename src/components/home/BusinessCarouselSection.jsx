import React from 'react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import BusinessCard from '@/components/BusinessCard';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BusinessCarouselSection({ title, businesses, recommendationCounts, onViewAll, onCategoryClick }) {
    if (!businesses || businesses.length === 0) return null;

    return (
        <div className="py-8 border-b border-slate-100 last:border-0">
            <div className="flex justify-between items-end mb-6 px-1">
                <h3 className="text-3xl font-black text-slate-900 tracking-tight">
                    {title}
                    <span className="text-teal-600 text-3xl">.</span>
                </h3>
                {onViewAll && (
                    <button 
                        onClick={onViewAll}
                        className="flex items-center gap-1 text-teal-600 font-bold hover:text-teal-700 hover:gap-2 transition-all text-sm"
                    >
                        צפה בכולם
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                )}
            </div>

            <Carousel
                opts={{
                    align: "start",
                    direction: "rtl",
                    loop: false,
                }}
                className="w-full relative group"
            >
                <CarouselContent className="-ml-4 pb-4">
                    {businesses.map((business) => (
                        <CarouselItem key={business.id} className="pl-4 basis-full sm:basis-1/2 lg:basis-1/3 xl:basis-1/4 h-auto">
                            <div className="h-full p-1">
                                <BusinessCard 
                                    business={business} 
                                    recommendationCount={recommendationCounts[business.id] || 0}
                                    onCategoryClick={onCategoryClick}
                                />
                            </div>
                        </CarouselItem>
                    ))}
                </CarouselContent>
                
                {/* Navigation Buttons - Visible on hover or always visible on desktop */}
                <div className="hidden md:block opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <CarouselPrevious className="-left-4 bg-white/90 shadow-lg border-slate-100 hover:bg-teal-50 hover:text-teal-600" />
                    <CarouselNext className="-right-4 bg-white/90 shadow-lg border-slate-100 hover:bg-teal-50 hover:text-teal-600" />
                </div>
            </Carousel>
        </div>
    );
}