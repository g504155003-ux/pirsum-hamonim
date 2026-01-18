import React, { useState, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Globe, Building, ArrowRight, Phone, Mail, X, ChevronLeft, ChevronRight, Maximize, MapPin, ExternalLink, FileText, MessageCircle } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import RecommendationsList from './RecommendationsList';

// קומפוננטה פנימית לטופס יצירת קשר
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
            // שמירת ההודעה לאישור מנהל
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

            setStatus({ type: 'success', message: 'ההודעה התקבלה ותישלח לבעל העסק לאחר אישור. תודה!' });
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
            <div className="text-right">
                <Label htmlFor="senderName" className="text-right">השם שלך</Label>
                <Input id="senderName" value={senderName} onChange={e => setSenderName(e.target.value)} required className="text-right" />
            </div>
            <div className="text-right">
                <Label htmlFor="senderEmail" className="text-right">האימייל שלך</Label>
                <Input type="email" id="senderEmail" value={senderEmail} onChange={e => setSenderEmail(e.target.value)} required className="text-left" dir="ltr" />
            </div>
            <div className="text-right">
                <Label htmlFor="message" className="text-right">ההודעה שלך</Label>
                <Textarea id="message" value={message} onChange={e => setMessage(e.target.value)} required rows={5} className="text-right" />
            </div>
            {status.message && (
                <p className={`text-sm text-right ${status.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>{status.message}</p>
            )}
            <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin" /> : 'שלח הודעה'}
            </Button>
        </form>
    );
};

// קומפוננטה פנימית להצגת גלריית תמונות במסך מלא
const FullscreenGallery = ({ images, startIndex, onClose }) => {
    const [currentIndex, setCurrentIndex] = useState(startIndex);
    const [loadedImages, setLoadedImages] = useState(new Set([startIndex]));

    const goToPrevious = useCallback(() => setCurrentIndex(prev => (prev === 0 ? images.length - 1 : prev - 1)), [images.length]);
    const goToNext = useCallback(() => setCurrentIndex(prev => (prev === images.length - 1 ? 0 : prev + 1)), [images.length]);
    
    // טעינה מוקדמת של התמונות הסמוכות
    React.useEffect(() => {
        const nextIndex = currentIndex === images.length - 1 ? 0 : currentIndex + 1;
        const prevIndex = currentIndex === 0 ? images.length - 1 : currentIndex - 1;
        
        // טען את התמונות הסמוכות בצורה אסינכרונית
        [nextIndex, prevIndex].forEach(index => {
            if (!loadedImages.has(index)) {
                const img = new Image();
                img.src = images[index];
                img.onload = () => {
                    setLoadedImages(prev => new Set([...prev, index]));
                };
            }
        });
    }, [currentIndex, images, loadedImages]);
    
    // סגירה עם מקש Escape
    React.useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') goToPrevious();
            if (e.key === 'ArrowRight') goToNext();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose, goToPrevious, goToNext]);


    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <button onClick={onClose} className="absolute top-4 right-4 text-white z-50"><X size={32} /></button>
            
            <button onClick={goToPrevious} className="absolute left-4 top-1/2 -translate-y-1/2 text-white bg-black/30 p-2 rounded-full"><ChevronLeft size={32} /></button>
            <button onClick={goToNext} className="absolute right-4 top-1/2 -translate-y-1/2 text-white bg-black/30 p-2 rounded-full"><ChevronRight size={32} /></button>

            <div className="w-full h-full flex items-center justify-center">
                 <img 
                    src={images[currentIndex]} 
                    alt="fullscreen" 
                    className="max-w-full max-h-full object-contain"
                    fetchPriority="high"
                 />
            </div>
        </div>
    );
};


export default function BusinessDetails({ business, onBack }) {
    const [visiblePhones, setVisiblePhones] = useState({});
    const [galleryOpen, setGalleryOpen] = useState(false);
    const [galleryStartIndex, setGalleryStartIndex] = useState(0);

    // פונקציה לפתיחת PDF בכרטיסייה חדשה
    const openPdfInNewTab = (pdfUrl, pdfName) => {
        const viewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(pdfUrl)}&embedded=true`;
        window.open(viewerUrl, '_blank');
    };

    const closeGallery = useCallback(() => {
        setGalleryOpen(false);
    }, []);

    React.useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    if (!business) return null;

    const effectiveBusiness = {
        ...business,
        ...(business.has_pending_changes && business.pending_changes ? business.pending_changes : {})
    };

    const mainImage = effectiveBusiness.image_urls && effectiveBusiness.image_urls.length > 0 ? effectiveBusiness.image_urls[0] : null;
    const galleryImages = effectiveBusiness.image_urls || [];
    const categories = effectiveBusiness.categories || [];
    const locations = effectiveBusiness.locations || [];
    const addresses = effectiveBusiness.addresses || [];
    const phoneNumbers = (effectiveBusiness.phone_numbers || []).map(p => 
        typeof p === 'string' ? { number: p, has_whatsapp: false } : p
    );
    const pdfFiles = effectiveBusiness.pdf_files || [];
    
    // בעל העסק מוכן לקבל פניות רק אם סימן את הסימון
    const acceptContact = effectiveBusiness.accept_contact_from_website || false;
    const businessOwnerEmail = acceptContact ? business.created_by : null;

    console.log('BusinessDetails - accept_contact_from_website:', acceptContact);
    console.log('BusinessDetails - businessOwnerEmail:', businessOwnerEmail);

    const togglePhoneVisibility = (index) => {
        setVisiblePhones(prev => ({ ...prev, [index]: !prev[index] }));
    };

    const openGallery = (index) => {
        setGalleryStartIndex(index);
        setGalleryOpen(true);
    };

    const openGoogleMaps = (address) => {
        const query = encodeURIComponent(`${address.address}, ${address.city}`);
        window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
    };

    return (
        <>
            {galleryOpen && (
                <FullscreenGallery 
                    images={galleryImages} 
                    startIndex={galleryStartIndex} 
                    onClose={closeGallery} 
                />
            )}
            <div className="max-w-4xl mx-auto">
                <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg">
                    <Button onClick={onBack} variant="ghost" className="mb-6 text-blue-600 hover:text-blue-800">
                        <ArrowRight className="w-4 h-4 ml-2" />
                        חזרה לכל העסקים
                    </Button>
                    
                    {business.has_pending_changes && (
                        <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                            <p className="text-yellow-800 text-sm">
                                ⏳ העסק כולל שינויים ממתינים לאישור המנהל. המידע המוצג כאן משקף את השינויים החדשים.
                            </p>
                        </div>
                    )}
                    
                    <div className="flex flex-col md:flex-row gap-8 items-start">
                        {/* גלריית תמונות */}
                        <div className="w-full md:w-64 space-y-3 flex-shrink-0">
                            <div 
                                className="w-full h-48 bg-gray-100 flex items-center justify-center rounded-lg shadow-md border overflow-hidden cursor-pointer group relative"
                                onClick={() => mainImage && openGallery(0)}
                            >
                                {mainImage ? (
                                    <>
                                        <img 
                                            src={mainImage} 
                                            alt={effectiveBusiness.name} 
                                            className="w-full h-full object-cover"
                                            loading="eager"
                                            fetchPriority="high"
                                        />
                                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <Maximize className="text-white" size={32} />
                                        </div>
                                    </>
                                ) : (
                                    <Building className="w-16 h-16 text-gray-400" />
                                )}
                            </div>
                            {galleryImages.length > 1 && (
                                <div className="grid grid-cols-4 gap-2">
                                    {galleryImages.slice(1).map((img, index) => (
                                        <div 
                                            key={index} 
                                            className="h-14 bg-gray-100 rounded-md border overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                                            onClick={() => openGallery(index + 1)}
                                        >
                                            <img 
                                                src={img} 
                                                alt={`thumbnail ${index+1}`} 
                                                className="w-full h-full object-cover"
                                                loading="lazy"
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        
                        {/* תוכן ראשי */}
                        <div className="flex-1 space-y-6">
                            {/* קטגוריות */}
                            {categories.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {categories.map((category, index) => (
                                        <Badge key={index} className="bg-purple-100 text-purple-700 text-sm font-medium px-3 py-1">
                                            {category}
                                        </Badge>
                                    ))}
                                </div>
                            )}
                            
                            {/* שם העסק */}
                            <div>
                                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">{effectiveBusiness.name}</h1>
                                {/* הצגת מיקומים */}
                                {locations.length > 0 && (
                                    <div className="flex items-center gap-2 text-base text-gray-600">
                                        <MapPin className="w-4 h-4" />
                                        <span>{locations.join(', ')}</span>
                                    </div>
                                )}
                            </div>
                            
                            {/* תיאור העסק */}
                            <div>
                                <p className="text-base text-gray-700 leading-relaxed">{effectiveBusiness.description}</p>
                            </div>
                            
                            {/* מידע נוסף - תיאור מפורט */}
                            {effectiveBusiness.detailed_description && (
                                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                                    <h3 className="text-xl font-bold text-gray-900 mb-3">מידע נוסף</h3>
                                    <div 
                                        className="prose prose-sm max-w-none text-gray-700 leading-relaxed"
                                        style={{ direction: 'rtl' }}
                                        dangerouslySetInnerHTML={{ __html: effectiveBusiness.detailed_description }}
                                    />
                                </div>
                            )}
                            
                            {/* כתובות העסק */}
                            {addresses.length > 0 && (
                                <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                                    <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center gap-2">
                                        <MapPin className="w-5 h-5 text-purple-600" />
                                        {addresses.length === 1 ? 'כתובת העסק' : 'כתובות העסק'}
                                    </h3>
                                    <div className="space-y-3">
                                        {addresses.map((addr, index) => (
                                            <div key={index} className="bg-white p-3 rounded-md border border-purple-100 flex items-start justify-between gap-3">
                                                <div className="flex-1">
                                                    <div className="font-semibold text-gray-900">{addr.city}</div>
                                                    <div className="text-gray-700">{addr.address}</div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => openGoogleMaps(addr)}
                                                    className="text-purple-600 hover:text-purple-800 hover:bg-purple-100 flex-shrink-0"
                                                    title="פתח ב-Google Maps"
                                                >
                                                    <ExternalLink className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            {/* קבצי PDF */}
                            {pdfFiles.length > 0 && (
                                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                                    <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                                        <FileText className="w-5 h-5 text-blue-600" />
                                        קטלוגים וחומרים
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {pdfFiles.map((pdf, index) => (
                                            <Button
                                                key={index}
                                                variant="outline"
                                                onClick={() => openPdfInNewTab(pdf.url, pdf.name || `קובץ ${index + 1}`)}
                                                className="border-blue-300 text-blue-700 hover:bg-blue-100"
                                            >
                                                <FileText className="w-4 h-4 ml-2" />
                                                {pdf.name || `קובץ ${index + 1}`}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            {/* תמונה זמנית */}
                            {effectiveBusiness.temporary_image_url && 
                             effectiveBusiness.temporary_image_expiry_date && 
                             new Date(effectiveBusiness.temporary_image_expiry_date) > new Date() && (
                                <div className="p-4 bg-gradient-to-r from-orange-50 to-yellow-50 rounded-lg border-2 border-orange-300 shadow-lg">
                                    <h3 className="text-lg font-bold text-orange-900 mb-3 flex items-center gap-2">
                                        🔥 מבצע מיוחד / הודעה חשובה
                                    </h3>
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <div className="cursor-pointer hover:opacity-90 transition-opacity">
                                                <img 
                                                    src={effectiveBusiness.temporary_image_url} 
                                                    alt="temporary offer" 
                                                    className="w-full rounded-lg shadow-md"
                                                />
                                            </div>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-3xl">
                                            <DialogHeader>
                                                <DialogTitle>מבצע מיוחד - {effectiveBusiness.name}</DialogTitle>
                                            </DialogHeader>
                                            <img 
                                                src={effectiveBusiness.temporary_image_url} 
                                                alt="temporary offer fullsize" 
                                                className="w-full"
                                            />
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            )}
                            
                            {/* כפתורי פעולה */}
                            <div className="space-y-3 pt-2">
                                {effectiveBusiness.website_url && (
                                    <a 
                                        href={effectiveBusiness.website_url.startsWith('http') ? effectiveBusiness.website_url : `https://${effectiveBusiness.website_url}`} 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        className="block"
                                    >
                                        <Button className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white">
                                            <Globe className="w-5 h-5 ml-2" />
                                            ביקור באתר העסק
                                        </Button>
                                    </a>
                                )}
                                
                                {/* כפתורי יצירת קשר */}
                                <div className="flex flex-wrap gap-2">
                                    {phoneNumbers.map((phone, index) => (
                                        <div key={index} className="flex gap-1">
                                            <Button 
                                                variant="outline" 
                                                onClick={() => togglePhoneVisibility(index)}
                                                className="border-gray-300 text-gray-700 hover:bg-gray-100"
                                            >
                                                <Phone className="w-4 h-4 ml-2" />
                                                {visiblePhones[index] ? (
                                                    <a href={`tel:${phone.number}`}>{phone.number}</a>
                                                ) : (
                                                    `הצג טלפון ${phoneNumbers.length > 1 ? index + 1 : ''}`
                                                )}
                                            </Button>
                                            {phone.has_whatsapp && visiblePhones[index] && (
                                                <Button
                                                    variant="outline"
                                                    onClick={() => {
                                                        const cleanNumber = phone.number.replace(/\D/g, '');
                                                        const whatsappNumber = cleanNumber.startsWith('0') ? '972' + cleanNumber.substring(1) : cleanNumber;
                                                        window.open(`https://wa.me/${whatsappNumber}`, '_blank');
                                                    }}
                                                    className="border-green-500 text-green-700 hover:bg-green-50 px-3"
                                                    title="פתח שיחה בוואטסאפ"
                                                >
                                                    <MessageCircle className="w-5 h-5 fill-green-500" />
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                    
                                    {businessOwnerEmail && (
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-100">
                                                    <Mail className="w-4 h-4 ml-2" />
                                                    שלח הודעה לעסק
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent className="sm:max-w-[425px]">
                                                <DialogHeader>
                                                    <DialogTitle>שליחת הודעה ל{effectiveBusiness.name}</DialogTitle>
                                                </DialogHeader>
                                                <ContactForm businessEmail={businessOwnerEmail} businessName={effectiveBusiness.name} business={business} />
                                            </DialogContent>
                                        </Dialog>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* המלצות */}
                <div className="mt-8">
                    <RecommendationsList businessId={business.id} businessName={effectiveBusiness.name} />
                </div>
            </div>
        </>
    );
}