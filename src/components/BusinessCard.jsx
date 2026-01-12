import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Building, Eye, TrendingUp, MapPin, Heart, Star, Image, FileText } from 'lucide-react';
import { createPageUrl } from '@/utils';

export default function BusinessCard({ business, onViewBusiness, recommendationCount = 0 }) {
    const navigate = useNavigate();
    const [isFavorite, setIsFavorite] = useState(false);

    // בדיקה האם העסק במועדפים
    useEffect(() => {
        const favorites = JSON.parse(localStorage.getItem('favoritesBusinesses') || '[]');
        setIsFavorite(favorites.includes(business.id));
    }, [business.id]);

    // פונקציה לניווט לעמוד צפייה ב-PDF
    const viewPdf = (pdfUrl, pdfName) => {
        const url = `${createPageUrl('PdfViewer')}?url=${encodeURIComponent(pdfUrl)}&name=${encodeURIComponent(pdfName)}&business=${encodeURIComponent(business.name)}`;
        navigate(url);
    };

    // טיפול בלחיצה על לב
    const handleFavoriteClick = (e) => {
        e.stopPropagation(); // מניעת הפעלת onViewBusiness
        
        const favorites = JSON.parse(localStorage.getItem('favoritesBusinesses') || '[]');
        
        if (isFavorite) {
            // הסרה מהמועדפים
            const newFavorites = favorites.filter(id => id !== business.id);
            localStorage.setItem('favoritesBusinesses', JSON.stringify(newFavorites));
            setIsFavorite(false);
        } else {
            // הוספה למועדפים
            const newFavorites = [...favorites, business.id];
            localStorage.setItem('favoritesBusinesses', JSON.stringify(newFavorites));
            setIsFavorite(true);
        }
    };

    if (!business) return null;
    
    const mainImage = business.image_urls && Array.isArray(business.image_urls) && business.image_urls.length > 0 ? business.image_urls[0] : null;
    const recipientsSent = business.total_recipients_sent || 0;
    const viewCount = business.view_count || 0;
    const categories = Array.isArray(business.categories) ? business.categories : [];
    const locations = Array.isArray(business.locations) ? business.locations : [];
    const pdfFiles = Array.isArray(business.pdf_files) ? business.pdf_files : [];

    // פונקציה ליצירת slug מהשם העסק
    const createBusinessSlug = (name) => {
        if (!name) return 'business';
        return name
            .trim()
            .replace(/\s+/g, '-')
            .replace(/[^\u0590-\u05FF\w-]/g, '');
    };

    const handleViewBusiness = () => {
        const slug = createBusinessSlug(business.name);
        const url = `${createPageUrl('Business')}?id=${business.id}&name=${encodeURIComponent(slug)}`;
        navigate(url);
    };

    return (
        <Card 
            className="card-modern h-full overflow-visible group cursor-pointer flex flex-col border-4 border-purple-300 hover:border-purple-500 transition-all duration-300"
            onClick={handleViewBusiness}
        >
            <CardHeader className="p-0">
                <div className="relative w-full h-56 bg-gradient-to-br from-purple-100 to-purple-200 flex items-center justify-center overflow-hidden">
                    {mainImage ? (
                        <img 
                            src={mainImage} 
                            alt={business.name || 'עסק'} 
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                        />
                    ) : (
                        <Building className="w-16 h-16 text-purple-400" />
                    )}
                    
                    {/* כפתור לב - מועדפים */}
                    <button
                        onClick={handleFavoriteClick}
                        className={`absolute top-3 left-3 p-2 rounded-full shadow-lg transition-all duration-300 ${
                            isFavorite 
                                ? 'bg-red-500 text-white hover:bg-red-600' 
                                : 'bg-white/90 text-gray-400 hover:text-red-500 hover:bg-white'
                        }`}
                        title={isFavorite ? 'הסר מהמועדפים' : 'הוסף למועדפים'}
                    >
                        <Heart 
                            className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`}
                        />
                    </button>
                    
                    <div className="absolute top-3 right-3 flex flex-col gap-2">
                        <div className="flex items-center gap-1 bg-white/90 backdrop-blur-sm text-purple-600 text-sm font-bold px-3 py-2 rounded-full shadow-lg">
                            <Eye className="w-4 h-4" />
                            {viewCount}
                        </div>
                        {business.image_urls && business.image_urls.length > 1 && (
                            <div className="flex items-center gap-1 bg-white/90 backdrop-blur-sm text-blue-600 text-sm font-bold px-3 py-2 rounded-full shadow-lg">
                                <Image className="w-4 h-4" />
                                +{business.image_urls.length - 1}
                            </div>
                        )}
                    </div>
                    <div className="absolute bottom-3 right-3 bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-900 px-3 py-2 rounded-full text-sm font-bold shadow-lg">
                        <TrendingUp className="w-4 h-4 inline ml-1" />
                        {recipientsSent}
                    </div>
                    {recommendationCount > 0 && (
                        <div className="absolute bottom-3 left-3 bg-gradient-to-r from-green-400 to-green-500 text-green-900 px-3 py-2 rounded-full text-sm font-bold shadow-lg">
                            <Star className="w-4 h-4 inline ml-1" />
                            {recommendationCount}
                        </div>
                    )}
                </div>
            </CardHeader>
            
            <div className="p-6 flex flex-col flex-1">
                {business._searchFoundInDetailed && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        <span className="text-xs text-blue-800 font-medium">נמצא במידע מפורט בדף העסק</span>
                    </div>
                )}
                <div className="flex flex-wrap gap-2 mb-4">
                    {categories.slice(0, 3).map((category, index) => (
                        <Badge key={index} className="bg-purple-100 text-purple-700 hover:bg-purple-200 text-xs font-semibold px-3 py-1 rounded-full">
                            {category}
                        </Badge>
                    ))}
                    {categories.length > 3 && (
                        <Badge className="bg-gray-100 text-gray-600 text-xs font-semibold px-3 py-1 rounded-full">
                            +{categories.length - 3}
                        </Badge>
                    )}
                </div>
                
                <CardTitle className="text-xl font-bold text-gray-800 mb-2 line-clamp-2">
                    {business.name || 'עסק ללא שם'}
                </CardTitle>
                
                {locations.length > 0 && (
                    <div className="flex items-center gap-2 text-gray-500 mb-3">
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm font-medium">{locations.join(', ')}</span>
                    </div>
                )}
                
                <CardDescription className="text-gray-600 leading-relaxed flex-1">
                    {(business.description || '').substring(0, 120)}{(business.description || '').length > 120 && '...'}
                </CardDescription>
            </div>
            
            <CardFooter className="p-6 pt-0 mt-auto">
                <div className="w-full space-y-3">
                    {pdfFiles.length > 0 && (
                        <div className="bg-gradient-to-r from-orange-50 to-red-50 border-2 border-orange-300 rounded-xl p-3 space-y-2">
                            <div className="flex items-center gap-2 mb-2">
                                <FileText className="w-5 h-5 text-orange-600" />
                                <span className="text-sm font-bold text-orange-900">קטלוגים ומודעות:</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {pdfFiles.map((pdf, index) => (
                                    <Button
                                        key={index}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            viewPdf(pdf.url, pdf.name || `קובץ ${index + 1}`);
                                        }}
                                        className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold shadow-lg hover:shadow-xl transition-all duration-300 border-0"
                                        size="sm"
                                    >
                                        <FileText className="w-4 h-4 ml-1" />
                                        {pdf.name || `קובץ ${index + 1}`}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    <Button 
                        onClick={(e) => {
                            e.stopPropagation();
                            handleViewBusiness();
                        }} 
                        className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-semibold py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                    >
                        צפה בעסק 
                        <ArrowLeft className="w-5 h-5 mr-2" />
                    </Button>
                </div>
            </CardFooter>
        </Card>
    );
}