import React, { useState, useCallback, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress"; // Assumed existing or easy to add
import { 
    Globe, Building, ArrowRight, Phone, Mail, X, ChevronLeft, ChevronRight, 
    Maximize, MapPin, ExternalLink, FileText, MessageCircle, Share2, Star,
    CheckCircle2, Navigation, Clock, ThumbsUp, MessageSquarePlus, Filter
} from 'lucide-react';
import { Loader2 } from 'lucide-react';
import RecommendationsList from './RecommendationsList';
import { motion, AnimatePresence } from 'framer-motion';
import DocumentPreview from '@/components/business/DocumentPreview';
import BusinessMap from '@/components/business/BusinessMap';
import FavoriteButton from '@/components/FavoriteButton';

// --- Sub-components ---

// ... [ContactForm component remains unchanged] ...
// ... [FullscreenGallery component remains unchanged] ...

const ContactForm = ({ businessEmail, businessName, business }) => {
    // ... (Use existing code for ContactForm) ...
    // Placeholder to keep the example concise
    return <div>Contact Form Placeholder</div>; 
};

// --- New Innovative Reviews Section ---
const ReviewsSection = ({ business, effectiveBusiness }) => {
    // Mock data for visual demonstration - replace with real stats from your backend
    const stats = {
        average: 4.8,
        total: 124,
        distribution: [
            { stars: 5, count: 80, percent: 75 },
            { stars: 4, count: 30, percent: 20 },
            { stars: 3, count: 10, percent: 4 },
            { stars: 2, count: 2, percent: 1 },
            { stars: 1, count: 2, percent: 0 },
        ]
    };

    return (
        <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 scroll-mt-24" id="reviews">
            {/* Header & Summary Section - Modern Dashboard Style */}
            <div className="p-6 md:p-8 bg-gradient-to-b from-slate-50/80 to-white">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                            <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                            מה אומרים הלקוחות?
                        </h3>
                        <p className="text-slate-500 text-sm mt-1">מבוסס על חוות דעת מאומתות של חברי הקהילה</p>
                    </div>
                    
                    <Button className="rounded-xl bg-slate-900 text-white hover:bg-teal-600 shadow-lg shadow-slate-900/10 transition-all group">
                        <MessageSquarePlus className="w-4 h-4 ml-2 group-hover:scale-110 transition-transform" />
                        כתוב המלצה חדשה
                    </Button>
                </div>

                {/* Statistics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center bg-white rounded-2xl p-6 border border-slate-100 shadow-sm mb-8">
                    {/* Big Score */}
                    <div className="flex flex-col items-center justify-center border-l border-slate-100 pl-0 md:pl-8">
                        <div className="text-6xl font-black text-slate-900 tracking-tight flex items-center gap-1">
                            {stats.average}
                            <span className="text-2xl text-slate-300 font-medium self-start mt-2">/5</span>
                        </div>
                        <div className="flex gap-1 my-2">
                            {[1, 2, 3, 4, 5].map((s) => (
                                <Star key={s} className={`w-5 h-5 ${s <= Math.round(stats.average) ? 'text-yellow-400 fill-yellow-400' : 'text-slate-200 fill-slate-200'}`} />
                            ))}
                        </div>
                        <span className="text-slate-500 font-medium text-sm">{stats.total} דירוגים וביקורות</span>
                    </div>

                    {/* Progress Bars */}
                    <div className="md:col-span-2 space-y-2 pr-0 md:pr-4">
                        {stats.distribution.map((item) => (
                            <div key={item.stars} className="flex items-center gap-3 text-sm">
                                <div className="font-bold text-slate-700 w-3">{item.stars}</div>
                                <Star className="w-3 h-3 text-slate-300" />
                                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div 
                                        className="h-full bg-yellow-400 rounded-full transition-all duration-1000 ease-out" 
                                        style={{ width: `${item.percent}%` }}
                                    />
                                </div>
                                <div className="text-slate-400 w-8 text-left text-xs">{item.percent}%</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Filter Tags (Optional innovation) */}
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    <Button variant="outline" size="sm" className="rounded-full bg-slate-900 text-white border-slate-900 hover:bg-slate-800 hover:text-white">
                        הכל
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-full border-slate-200 text-slate-600 hover:bg-slate-50">
                        החדשים ביותר
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-full border-slate-200 text-slate-600 hover:bg-slate-50">
                        עם תמונות
                    </Button>
                    <Button variant="outline" size="sm" className="rounded-full border-slate-200 text-slate-600 hover:bg-slate-50">
                        שירות לקוחות
                    </Button>
                </div>
            </div>

            {/* List Container */}
            <div className="bg-white p-6 md:p-8 pt-0">
                <div className="relative">
                    {/* Decorative line */}
                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-100 to-transparent mb-6"></div>
                    
                    <RecommendationsList businessId={business.id} businessName={effectiveBusiness.name} />
                </div>
            </div>
        </div>
    );
};


// --- Main Component ---

export default function BusinessDetails({ business, onBack }) {
    const [galleryOpen, setGalleryOpen] = useState(false);
    const [galleryStartIndex, setGalleryStartIndex] = useState(0);
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 100);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    if (!business) return null;

    const effectiveBusiness = {
        ...business,
        ...(business.has_pending_changes && business.pending_changes ? business.pending_changes : {})
    };

    const mainImage = effectiveBusiness.image_urls?.[0];
    const galleryImages = effectiveBusiness.image_urls || [];
    const categories = effectiveBusiness.categories || [];
    const locations = effectiveBusiness.locations || [];
    const addresses = effectiveBusiness.addresses || [];
    const pdfFiles = effectiveBusiness.pdf_files || [];
    const phoneNumbers = (effectiveBusiness.phone_numbers || []).map(p => 
        typeof p === 'string' ? { number: p, has_whatsapp: false } : p
    );
    
    const acceptContact = effectiveBusiness.accept_contact_from_website || false;
    const businessOwnerEmail = acceptContact ? business.created_by : null;

    const openGallery = (index) => {
        setGalleryStartIndex(index);
        setGalleryOpen(true);
    };

    const handleShare = async () => {
        try {
            if (navigator.share) {
                await navigator.share({
                    title: effectiveBusiness.name,
                    text: `מצאתי עסק מעולה בפרסום המונים: ${effectiveBusiness.name}`,
                    url: window.location.href,
                });
            } else {
                await navigator.clipboard.writeText(window.location.href);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const getFullAddress = (business) => {
        if (!business) return '';
        if (business.addresses && business.addresses.length > 0) {
            const addr = business.addresses[0];
            return `${addr.address}, ${addr.city}`;
        }
        return business.locations && business.locations.length > 0 ? business.locations[0] : '';
    };

    return (
        <div className="min-h-screen bg-[#F8F9FA] pb-24 md:pb-12 font-sans">
            <AnimatePresence>
                {galleryOpen && (
                    <FullscreenGallery 
                        images={galleryImages} 
                        startIndex={galleryStartIndex} 
                        onClose={() => setGalleryOpen(false)} 
                    />
                )}
            </AnimatePresence>

            {/* Top Navigation Bar (Sticky) */}
            <div className={`sticky top-0 z-40 transition-all duration-300 ${isScrolled ? 'bg-white/90 backdrop-blur-md shadow-sm border-b border-slate-100 py-3' : 'bg-transparent py-4'}`}>
                <div className="container mx-auto px-4 flex justify-between items-center">
                    <Button onClick={onBack} variant="ghost" className="hover:bg-slate-100 rounded-full gap-2 text-slate-600">
                        <ArrowRight className="w-4 h-4" />
                        <span className="hidden sm:inline font-medium">חזרה לרשימה</span>
                    </Button>
                    
                    {isScrolled && (
                        <motion.h2 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="font-bold text-slate-900 text-lg truncate max-w-[200px] md:max-w-md"
                        >
                            {effectiveBusiness.name}
                        </motion.h2>
                    )}

                    <div className="flex gap-2 items-center">
                        <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-100" onClick={handleShare}>
                            <Share2 className="w-5 h-5 text-slate-600" />
                        </Button>
                        <FavoriteButton businessId={business.id} className="static p-2 hover:bg-slate-100" />
                    </div>
                </div>
            </div>

            {/* Hero / Header Section */}
            <div className="container mx-auto px-4 mb-8">
                {/* Image Gallery Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 h-[300px] md:h-[400px] rounded-3xl overflow-hidden shadow-sm mb-8 ring-1 ring-slate-100">
                    {/* Main Image */}
                    <div 
                        className="md:col-span-2 h-full bg-slate-200 relative group cursor-pointer"
                        onClick={() => mainImage && openGallery(0)}
                    >
                        {mainImage ? (
                            <>
                                <img src={mainImage} alt={effectiveBusiness.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                                <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold shadow-sm md:hidden">
                                    לחץ להגדלה
                                </div>
                            </>
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                                <Building className="w-16 h-16" />
                            </div>
                        )}
                    </div>
                    
                    {/* Side Images or Map - Same logic as before */}
                    <div className="hidden md:grid grid-rows-1 h-full md:col-span-2">
                        {galleryImages.length > 1 ? (
                            <div className="grid grid-rows-2 gap-4 h-full">
                                <div className="grid grid-cols-2 gap-4 h-full">
                                    {galleryImages.slice(1, 3).map((img, i) => (
                                        <div key={i} className="h-full bg-slate-200 relative group cursor-pointer overflow-hidden rounded-2xl" onClick={() => openGallery(i + 1)}>
                                            <img src={img} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                        </div>
                                    ))}
                                </div>
                                <div className="grid grid-cols-2 gap-4 h-full">
                                    {galleryImages.slice(3, 5).map((img, i) => (
                                        <div key={i} className="h-full bg-slate-200 relative group cursor-pointer overflow-hidden rounded-2xl" onClick={() => openGallery(i + 3)}>
                                            <img src={img} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                            {i === 1 && galleryImages.length > 5 && (
                                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-bold text-xl backdrop-blur-[2px]">
                                                    +{galleryImages.length - 5}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                             <div className="bg-slate-50 h-full rounded-2xl overflow-hidden col-span-2 row-span-2 border border-slate-100">
                                 <BusinessMap address={getFullAddress(effectiveBusiness)} />
                             </div>
                        )}
                    </div>
                </div>

                {/* Header Content */}
                <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                    <div>
                        <div className="flex flex-wrap gap-2 mb-3">
                            {categories.map((cat, i) => (
                                <Badge key={i} variant="secondary" className="bg-teal-50 text-teal-700 hover:bg-teal-100 border-teal-200 px-3 py-1">
                                    {cat}
                                </Badge>
                            ))}
                            {locations.map((loc, i) => (
                                <Badge key={i} variant="outline" className="text-slate-600 border-slate-200 px-3 py-1">
                                    <MapPin className="w-3 h-3 mr-1" /> {loc}
                                </Badge>
                            ))}
                        </div>
                        <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-3 tracking-tight">
                            {effectiveBusiness.name}
                        </h1>
                        <div className="flex items-center gap-2 text-slate-500 text-lg">
                            <MapPin className="w-5 h-5 text-slate-400" />
                            {addresses.length > 0 ? `${addresses[0].address}, ${addresses[0].city}` : (locations[0] || 'כתובת לא צוינה')}
                        </div>
                    </div>
                    
                    <div className="flex gap-3 mt-2 md:mt-0 w-full md:w-auto">
                        {/* Desktop Actions */}
                        <div className="hidden md:flex gap-3">
                             {phoneNumbers[0] && (
                                <Button size="lg" className="rounded-xl bg-slate-900 hover:bg-teal-600 transition-all shadow-lg shadow-slate-900/10 px-6 h-12">
                                    <a href={`tel:${phoneNumbers[0].number}`} className="flex items-center gap-2">
                                        <Phone className="w-4 h-4" />
                                        <span>חייג עכשיו</span>
                                    </a>
                                </Button>
                             )}
                             {acceptContact && (
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button size="lg" variant="outline" className="rounded-xl border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 h-12 px-6">
                                            <Mail className="w-4 h-4 mr-2" />
                                            שלח הודעה
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-[500px]">
                                        <DialogHeader>
                                            <DialogTitle>יצירת קשר עם {effectiveBusiness.name}</DialogTitle>
                                        </DialogHeader>
                                        <ContactForm businessEmail={businessOwnerEmail} businessName={effectiveBusiness.name} business={business} />
                                    </DialogContent>
                                </Dialog>
                             )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Layout */}
            <div className="container mx-auto px-4">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Left Column (Content) */}
                    <div className="lg:col-span-2 space-y-8">
                        
                        {/* Pending Changes Alert */}
                        {business.has_pending_changes && (
                            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-amber-800">
                                <Clock className="w-6 h-6 flex-shrink-0" />
                                <div>
                                    <h4 className="font-bold">העסק נמצא בתהליך עדכון</h4>
                                    <p className="text-sm opacity-90">חלק מהפרטים המוצגים עשויים להשתנות בקרוב לאחר אישור מנהל המערכת.</p>
                                </div>
                            </div>
                        )}

                        {/* Description */}
                        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                                <div className="bg-teal-50 p-2 rounded-lg">
                                    <FileText className="w-5 h-5 text-teal-600" />
                                </div>
                                אודות העסק
                            </h3>
                            <p className="text-lg text-slate-600 leading-relaxed whitespace-pre-wrap">
                                {effectiveBusiness.description}
                            </p>
                            
                            {effectiveBusiness.detailed_description && (
                                <div className="mt-8 pt-8 border-t border-slate-100">
                                    <div 
                                        className="prose prose-slate max-w-none prose-lg prose-headings:font-bold prose-headings:text-slate-800 prose-p:text-slate-600 prose-li:text-slate-600"
                                        dangerouslySetInnerHTML={{ __html: effectiveBusiness.detailed_description }}
                                    />
                                </div>
                            )}

                            {pdfFiles.length > 0 && (
                                <div className="mt-8 pt-6 border-t border-slate-100">
                                    <h3 className="text-lg font-bold mb-4 text-slate-800">מסמכים להורדה</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {pdfFiles.map((file, idx) => (
                                            <DocumentPreview key={idx} file={file} />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Special Offer */}
                        {effectiveBusiness.temporary_image_url && 
                         effectiveBusiness.temporary_image_expiry_date && 
                         new Date(effectiveBusiness.temporary_image_expiry_date) > new Date() && (
                            <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl p-1 border border-amber-100 shadow-lg shadow-amber-100/50">
                                <div className="bg-white/60 backdrop-blur-sm rounded-[20px] p-6">
                                    <div className="flex items-center gap-2 mb-4">
                                        <span className="bg-amber-500 text-white text-xs font-bold px-3 py-1 rounded-full animate-pulse shadow-sm">חם!</span>
                                        <h3 className="text-xl font-bold text-amber-900">מבצע מיוחד</h3>
                                    </div>
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <div className="cursor-pointer group relative rounded-xl overflow-hidden shadow-md ring-1 ring-black/5">
                                                <img 
                                                    src={effectiveBusiness.temporary_image_url} 
                                                    alt="Special Offer" 
                                                    className="w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                />
                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                                    <Maximize className="text-white opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all drop-shadow-md" />
                                                </div>
                                            </div>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-transparent border-none shadow-none">
                                            <img src={effectiveBusiness.temporary_image_url} alt="Offer Full" className="w-full h-auto rounded-xl shadow-2xl" />
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </div>
                        )}

                        {/* REVIEWS SECTION - REDESIGNED */}
                        <ReviewsSection business={business} effectiveBusiness={effectiveBusiness} />

                    </div>

                    {/* Right Column (Sidebar) */}
                    <div className="lg:col-span-1 space-y-6">
                        {/* Contact Card */}
                        <div className="bg-white rounded-3xl p-6 shadow-xl shadow-slate-200/40 border border-slate-100 sticky top-24">
                            <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                                <Phone className="w-5 h-5 text-teal-600" />
                                פרטי התקשרות
                            </h3>
                            
                            <div className="space-y-6">
                                {phoneNumbers.map((phone, i) => (
                                    <div key={i} className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                        <div className="flex items-start gap-3">
                                            <div className="flex-1">
                                                <div className="text-xs text-slate-500 font-bold mb-1 uppercase tracking-wider">טלפון {phoneNumbers.length > 1 ? i + 1 : ''}</div>
                                                <a href={`tel:${phone.number}`} className="text-slate-900 font-bold text-lg hover:text-teal-600 dir-ltr text-right block transition-colors">
                                                    {phone.number}
                                                </a>
                                            </div>
                                        </div>
                                        
                                        {phone.has_whatsapp && (
                                            <Button 
                                                variant="outline" 
                                                size="sm"
                                                className="w-full justify-center gap-2 text-green-700 bg-white border-green-200 hover:bg-green-50 hover:border-green-300 shadow-sm"
                                                onClick={() => {
                                                    const cleanNumber = phone.number.replace(/\D/g, '');
                                                    const whatsappNumber = cleanNumber.startsWith('0') ? '972' + cleanNumber.substring(1) : cleanNumber;
                                                    window.open(`https://wa.me/${whatsappNumber}`, '_blank');
                                                }}
                                            >
                                                <MessageCircle className="w-4 h-4" />
                                                הודעה בוואטסאפ
                                            </Button>
                                        )}
                                    </div>
                                ))}

                                {effectiveBusiness.website_url && (
                                    <div className="pt-2">
                                        <a 
                                            href={effectiveBusiness.website_url.startsWith('http') ? effectiveBusiness.website_url : `https://${effectiveBusiness.website_url}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block"
                                        >
                                            <Button variant="outline" className="w-full justify-between h-12 group border-slate-200 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 rounded-xl">
                                                <span className="flex items-center gap-2">
                                                    <Globe className="w-4 h-4 text-slate-400 group-hover:text-teal-600" />
                                                    אתר האינטרנט
                                                </span>
                                                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-teal-500" />
                                            </Button>
                                        </a>
                                    </div>
                                )}

                                {addresses.length > 0 && (
                                    <div className="pt-4 border-t border-slate-100 space-y-4">
                                        {addresses.map((addr, i) => (
                                            <div key={i} className="flex gap-3 items-start group">
                                                <div className="bg-white border border-slate-100 p-2 rounded-full mt-1 shadow-sm group-hover:border-teal-200 transition-colors">
                                                    <MapPin className="w-4 h-4 text-slate-400 group-hover:text-teal-600" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-xs text-slate-500 font-medium">{addr.city}</div>
                                                    <div className="text-slate-900 font-medium text-sm mb-2">{addr.address}</div>
                                                    <button 
                                                        onClick={() => {
                                                            const query = encodeURIComponent(`${addr.address}, ${addr.city}`);
                                                            window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                                                        }}
                                                        className="text-xs text-white bg-slate-900 hover:bg-teal-600 px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 w-fit"
                                                    >
                                                        <Navigation className="w-3 h-3" />
                                                        נווט
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Bottom Action Bar */}
            <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-slate-200 p-3 md:hidden z-50 flex gap-3 pb-safe-area shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.1)]">
                {phoneNumbers[0] && (
                    <a href={`tel:${phoneNumbers[0].number}`} className="flex-1">
                        <Button className="w-full rounded-2xl bg-slate-900 hover:bg-slate-800 text-white shadow-lg shadow-slate-900/20 h-14 text-lg font-bold">
                            <Phone className="w-5 h-5 ml-2" />
                            חייג לעסק
                        </Button>
                    </a>
                )}
                {phoneNumbers.some(p => p.has_whatsapp) && (
                    <Button 
                        onClick={() => {
                            const p = phoneNumbers.find(p => p.has_whatsapp) || phoneNumbers[0];
                            const cleanNumber = p.number.replace(/\D/g, '');
                            const whatsappNumber = cleanNumber.startsWith('0') ? '972' + cleanNumber.substring(1) : cleanNumber;
                            window.open(`https://wa.me/${whatsappNumber}`, '_blank');
                        }}
                        className="bg-green-500 hover:bg-green-600 text-white rounded-2xl h-14 w-14 flex items-center justify-center p-0 shadow-lg shadow-green-500/20"
                    >
                        <MessageCircle className="w-7 h-7" />
                    </Button>
                )}
                {acceptContact && (
                      <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="outline" className="h-14 w-14 rounded-2xl border-2 border-slate-100 bg-slate-50 p-0 flex items-center justify-center">
                                <Mail className="w-6 h-6 text-slate-600" />
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                             <DialogHeader>
                                <DialogTitle>יצירת קשר</DialogTitle>
                            </DialogHeader>
                            <ContactForm businessEmail={businessOwnerEmail} businessName={effectiveBusiness.name} business={business} />
                        </DialogContent>
                      </Dialog>
                )}
            </div>
            
            {/* Safe area spacer for mobile */}
            <div className="h-24 md:hidden" />
        </div>
    );
}