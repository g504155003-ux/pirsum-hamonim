import React, { useState, useCallback, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
    Globe, Building, ArrowRight, Phone, Mail, X, ChevronLeft, ChevronRight, 
    Maximize, MapPin, ExternalLink, FileText, MessageCircle, Share2, Star,
    CheckCircle2, Navigation, Clock
} from 'lucide-react';
import { Loader2 } from 'lucide-react';
import RecommendationsList from './RecommendationsList';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

// --- Sub-components ---

const ContactForm = ({ businessEmail, businessName, business }) => {
    const [senderName, setSenderName] = useState('');
    const [senderEmail, setSenderEmail] = useState('');
    const [message, setMessage] = useState('');
    const [status, setStatus] = useState({ type: '', message: '' });
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setStatus({ type: '', message: '' });

        try {
            await base44.entities.ContactMessage.create({
                business_id: business.id,
                business_name: businessName,
                business_owner_email: businessEmail,
                sender_name: senderName,
                sender_email: senderEmail,
                message: message,
                status: 'pending',
                sent_date: new Date().toISOString()
            });

            setStatus({ type: 'success', message: 'ההודעה נשלחה בהצלחה! בעל העסק יחזור אליך בהקדם.' });
            setSenderName('');
            setSenderEmail('');
            setMessage('');
        } catch (error) {
            console.error("Failed to save message:", error);
            setStatus({ type: 'error', message: 'אירעה שגיאה בשליחת ההודעה. אנא נסה שוב.' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4" dir="rtl">
            <div className="space-y-2">
                <Label htmlFor="senderName">שם מלא</Label>
                <Input id="senderName" value={senderName} onChange={e => setSenderName(e.target.value)} required className="bg-slate-50 border-slate-200" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="senderEmail">אימייל לחזרה</Label>
                <Input type="email" id="senderEmail" value={senderEmail} onChange={e => setSenderEmail(e.target.value)} required className="bg-slate-50 border-slate-200 text-left" dir="ltr" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="message">תוכן ההודעה</Label>
                <Textarea id="message" value={message} onChange={e => setMessage(e.target.value)} required rows={4} className="bg-slate-50 border-slate-200 resize-none" />
            </div>
            
            {status.message && (
                <div className={`p-3 rounded-lg text-sm font-medium ${status.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {status.message}
                </div>
            )}
            
            <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800" disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin w-4 h-4" /> : 'שלח הודעה'}
            </Button>
        </form>
    );
};

const FullscreenGallery = ({ images, startIndex, onClose }) => {
    const [currentIndex, setCurrentIndex] = useState(startIndex);
    const [loadedImages, setLoadedImages] = useState(new Set([startIndex]));

    const goToPrevious = useCallback(() => setCurrentIndex(prev => (prev === 0 ? images.length - 1 : prev - 1)), [images.length]);
    const goToNext = useCallback(() => setCurrentIndex(prev => (prev === images.length - 1 ? 0 : prev + 1)), [images.length]);
    
    useEffect(() => {
        const nextIndex = currentIndex === images.length - 1 ? 0 : currentIndex + 1;
        const prevIndex = currentIndex === 0 ? images.length - 1 : currentIndex - 1;
        
        [nextIndex, prevIndex].forEach(index => {
            if (!loadedImages.has(index)) {
                const img = new Image();
                img.src = images[index];
                img.onload = () => setLoadedImages(prev => new Set([...prev, index]));
            }
        });
    }, [currentIndex, images, loadedImages]);
    
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') goToPrevious();
            if (e.key === 'ArrowRight') goToNext();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose, goToPrevious, goToNext]);


    return (
        <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center p-4 backdrop-blur-sm"
        >
            <button onClick={onClose} className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors bg-white/10 p-2 rounded-full"><X size={24} /></button>
            
            <button onClick={goToPrevious} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors bg-white/10 p-3 rounded-full hover:bg-white/20"><ChevronLeft size={32} /></button>
            <button onClick={goToNext} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors bg-white/10 p-3 rounded-full hover:bg-white/20"><ChevronRight size={32} /></button>

            <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                 <img 
                    src={images[currentIndex]} 
                    alt="fullscreen" 
                    className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
                 />
                 <div className="text-white/50 text-sm font-medium tracking-widest">
                    {currentIndex + 1} / {images.length}
                 </div>
            </div>
        </motion.div>
    );
};

// --- Main Component ---

export default function BusinessDetails({ business, onBack }) {
    const [galleryOpen, setGalleryOpen] = useState(false);
    const [galleryStartIndex, setGalleryStartIndex] = useState(0);
    const [activeTab, setActiveTab] = useState('about'); // 'about', 'reviews'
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
                // Could add a toast here
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8F9FA] pb-24 md:pb-12">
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
                    <Button onClick={onBack} variant="ghost" className="hover:bg-slate-100 rounded-full gap-2">
                        <ArrowRight className="w-4 h-4" />
                        <span className="hidden sm:inline">חזרה לרשימה</span>
                    </Button>
                    
                    {isScrolled && (
                        <h2 className="font-bold text-slate-900 text-lg truncate max-w-[200px] md:max-w-md">
                            {effectiveBusiness.name}
                        </h2>
                    )}

                    <div className="flex gap-2">
                        <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-100" onClick={handleShare}>
                            <Share2 className="w-5 h-5 text-slate-600" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Hero / Header Section */}
            <div className="container mx-auto px-4 mb-8">
                {/* Image Gallery Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 h-[300px] md:h-[400px] rounded-2xl overflow-hidden shadow-sm mb-8">
                    {/* Main Image */}
                    <div 
                        className="md:col-span-2 h-full bg-slate-200 relative group cursor-pointer"
                        onClick={() => mainImage && openGallery(0)}
                    >
                        {mainImage ? (
                            <>
                                <img src={mainImage} alt={effectiveBusiness.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                            </>
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                                <Building className="w-16 h-16" />
                            </div>
                        )}
                    </div>
                    
                    {/* Side Images */}
                    <div className="hidden md:grid grid-rows-2 gap-4 h-full md:col-span-2">
                         {galleryImages.length > 1 ? (
                             <>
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
                                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-bold text-xl">
                                                    +{galleryImages.length - 5}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                             </>
                         ) : (
                             <div className="bg-slate-50 h-full rounded-2xl flex items-center justify-center text-slate-400 col-span-2 row-span-2">
                                 <Building className="w-12 h-12 opacity-20" />
                             </div>
                         )}
                    </div>
                </div>

                {/* Header Content */}
                <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                    <div>
                        <div className="flex flex-wrap gap-2 mb-3">
                            {categories.map((cat, i) => (
                                <Badge key={i} variant="secondary" className="bg-teal-50 text-teal-700 hover:bg-teal-100 border-teal-200">
                                    {cat}
                                </Badge>
                            ))}
                            {locations.map((loc, i) => (
                                <Badge key={i} variant="outline" className="text-slate-600 border-slate-200">
                                    <MapPin className="w-3 h-3 mr-1" /> {loc}
                                </Badge>
                            ))}
                        </div>
                        <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-2">
                            {effectiveBusiness.name}
                        </h1>
                        <div className="flex items-center gap-2 text-slate-500 text-lg">
                            <MapPin className="w-5 h-5" />
                            {addresses.length > 0 ? `${addresses[0].address}, ${addresses[0].city}` : (locations[0] || 'כתובת לא צוינה')}
                        </div>
                    </div>
                    
                    <div className="flex gap-3 mt-2 md:mt-0">
                        {/* Desktop Actions */}
                        <div className="hidden md:flex gap-3">
                             {phoneNumbers[0] && (
                                <Button size="lg" className="rounded-xl bg-slate-900 hover:bg-teal-600 transition-colors shadow-lg shadow-slate-900/10">
                                    <a href={`tel:${phoneNumbers[0].number}`} className="flex items-center gap-2">
                                        <Phone className="w-5 h-5" />
                                        <span>חייג עכשיו</span>
                                    </a>
                                </Button>
                             )}
                             {acceptContact && (
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button size="lg" variant="outline" className="rounded-xl border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50">
                                            <Mail className="w-5 h-5 mr-2" />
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
                        <Card className="rounded-2xl border-slate-100 shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-teal-600" />
                                    אודות העסק
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6 md:p-8 pt-0 md:pt-0">
                                <p className="text-lg text-slate-600 leading-relaxed whitespace-pre-wrap">
                                    {effectiveBusiness.description}
                                </p>
                                
                                {effectiveBusiness.detailed_description && (
                                    <div className="mt-6 pt-6 border-t border-slate-100">
                                        <div 
                                            className="prose prose-slate max-w-none prose-lg"
                                            dangerouslySetInnerHTML={{ __html: effectiveBusiness.detailed_description }}
                                        />
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Special Offer / Temporary Image */}
                        {effectiveBusiness.temporary_image_url && 
                         effectiveBusiness.temporary_image_expiry_date && 
                         new Date(effectiveBusiness.temporary_image_expiry_date) > new Date() && (
                            <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-1 border border-amber-100 shadow-lg shadow-amber-100/50">
                                <div className="bg-white/50 backdrop-blur-sm rounded-xl p-6">
                                    <div className="flex items-center gap-2 mb-4">
                                        <span className="bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded-full animate-pulse">חם!</span>
                                        <h3 className="text-xl font-bold text-amber-900">מבצע מיוחד</h3>
                                    </div>
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <div className="cursor-pointer group relative rounded-xl overflow-hidden shadow-md">
                                                <img 
                                                    src={effectiveBusiness.temporary_image_url} 
                                                    alt="Special Offer" 
                                                    className="w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                />
                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                                    <Maximize className="text-white opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all" />
                                                </div>
                                            </div>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-transparent border-none shadow-none">
                                            <img src={effectiveBusiness.temporary_image_url} alt="Offer Full" className="w-full h-auto rounded-xl" />
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </div>
                        )}

                        {/* PDF Downloads */}
                        {pdfFiles.length > 0 && (
                            <Card className="rounded-2xl border-blue-100 bg-blue-50/50 shadow-sm">
                                <CardHeader>
                                    <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                        <FileText className="w-5 h-5 text-blue-600" />
                                        קטלוגים ומסמכים
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-6 md:p-8 pt-0 md:pt-0">
                                    <div className="grid sm:grid-cols-2 gap-3">
                                    {pdfFiles.map((pdf, index) => (
                                        <Link 
                                            key={index}
                                            to={`${createPageUrl('PdfViewer')}?url=${encodeURIComponent(pdf.url)}&name=${encodeURIComponent(pdf.name || `מסמך ${index + 1}`)}&business=${encodeURIComponent(effectiveBusiness.name)}`}
                                            className="flex items-center gap-3 p-4 bg-white rounded-xl border border-blue-100 hover:border-blue-300 hover:shadow-md transition-all group"
                                        >
                                            <div className="bg-blue-100 p-2 rounded-lg text-blue-600 group-hover:scale-110 transition-transform">
                                                <FileText className="w-5 h-5" />
                                            </div>
                                            <div className="flex flex-col min-w-0">
                                                <span className="font-medium text-slate-700 truncate">{pdf.name || `מסמך ${index + 1}`}</span>
                                                <span className="text-xs text-slate-400">לחץ לצפייה והדפסה</span>
                                            </div>
                                            <ArrowRight className="w-4 h-4 text-slate-300 mr-auto group-hover:text-blue-500 transform group-hover:-translate-x-1 transition-transform" />
                                        </Link>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                        )}

                        {/* Reviews Section */}
                        <Card className="rounded-2xl border-slate-100 shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                    <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                                    המלצות מהקהילה
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6 md:p-8 pt-0 md:pt-0">
                                <RecommendationsList businessId={business.id} businessName={effectiveBusiness.name} />
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column (Sidebar) */}
                    <div className="lg:col-span-1 space-y-6">
                        {/* Contact Card */}
                        <Card className="rounded-2xl shadow-lg shadow-slate-200/50 border-slate-100 sticky top-24">
                            <CardHeader>
                                <CardTitle className="text-lg font-bold text-slate-900">פרטי התקשרות</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4 p-6 pt-0">
                                {phoneNumbers.map((phone, i) => (
                                    <div key={i} className="space-y-2">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-slate-100 p-2 rounded-full">
                                                <Phone className="w-4 h-4 text-slate-600" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="text-xs text-slate-500 font-medium">טלפון {phoneNumbers.length > 1 ? i + 1 : ''}</div>
                                                <a href={`tel:${phone.number}`} className="text-slate-900 font-bold hover:text-teal-600 dir-ltr text-right block">
                                                    {phone.number}
                                                </a>
                                            </div>
                                        </div>
                                        
                                        {phone.has_whatsapp && (
                                            <Button 
                                                variant="outline" 
                                                className="w-full justify-center gap-2 text-green-600 border-green-100 hover:bg-green-50 hover:border-green-200"
                                                onClick={() => {
                                                    const cleanNumber = phone.number.replace(/\D/g, '');
                                                    const whatsappNumber = cleanNumber.startsWith('0') ? '972' + cleanNumber.substring(1) : cleanNumber;
                                                    window.open(`https://wa.me/${whatsappNumber}`, '_blank');
                                                }}
                                            >
                                                <MessageCircle className="w-4 h-4" />
                                                שלח הודעה בוואטסאפ
                                            </Button>
                                        )}
                                    </div>
                                ))}

                                {effectiveBusiness.website_url && (
                                    <div className="pt-4 border-t border-slate-100">
                                        <a 
                                            href={effectiveBusiness.website_url.startsWith('http') ? effectiveBusiness.website_url : `https://${effectiveBusiness.website_url}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <Button variant="outline" className="w-full justify-between group hover:border-teal-200 hover:bg-teal-50">
                                                <span className="flex items-center gap-2 text-slate-700 group-hover:text-teal-700">
                                                    <Globe className="w-4 h-4" />
                                                    אתר האינטרנט
                                                </span>
                                                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-teal-500" />
                                            </Button>
                                        </a>
                                    </div>
                                )}

                                {addresses.length > 0 && (
                                    <div className="pt-4 border-t border-slate-100 space-y-3">
                                        {addresses.map((addr, i) => (
                                            <div key={i} className="flex gap-3 items-start">
                                                <div className="bg-slate-100 p-2 rounded-full mt-1">
                                                    <MapPin className="w-4 h-4 text-slate-600" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-xs text-slate-500 font-medium">{addr.city}</div>
                                                    <div className="text-slate-900 font-medium text-sm mb-1">{addr.address}</div>
                                                    <button 
                                                        onClick={() => {
                                                            const query = encodeURIComponent(`${addr.address}, ${addr.city}`);
                                                            window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                                                        }}
                                                        className="text-xs text-teal-600 font-bold hover:underline flex items-center gap-1"
                                                    >
                                                        <Navigation className="w-3 h-3" />
                                                        נווט עכשיו
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Mobile Bottom Action Bar */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 md:hidden z-50 flex gap-3 pb-safe-area">
                {phoneNumbers[0] && (
                    <a href={`tel:${phoneNumbers[0].number}`} className="flex-1">
                        <Button className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-lg h-12 text-lg">
                            <Phone className="w-5 h-5 ml-2" />
                            חייג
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
                        className="bg-green-500 hover:bg-green-600 text-white rounded-xl h-12 w-12 flex items-center justify-center p-0 shadow-lg"
                    >
                        <MessageCircle className="w-6 h-6" />
                    </Button>
                )}
                {acceptContact && (
                     <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="outline" className="h-12 w-12 rounded-xl border-slate-200 p-0 flex items-center justify-center">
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
            <div className="h-20 md:hidden" />
        </div>
    );
}