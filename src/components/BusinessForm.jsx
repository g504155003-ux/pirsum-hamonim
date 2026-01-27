import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus, Trash2, Upload, ArrowUp, ArrowDown, Search, CheckCircle, MapPin, AlertCircle, Building2, FileText, Info, MapPinned, Tag, Image as ImageIcon, Phone, Globe, HelpCircle, Video, PhoneCall, Clock, MessageCircle } from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import CityAutocomplete from './CityAutocomplete';
import StreetAutocomplete from './StreetAutocomplete';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';

const REGIONS = ['מרכז', 'גוש דן', 'צפון', 'דרום', 'ארצי', 'איזור ירושלים'];

export default function BusinessForm({ business, onSave, onCancel, submitButtonText }) {
    // חישוב הנתונים להצגה - אם יש שינויים ממתינים, נציג אותם. אחרת, את הנתונים הנוכחיים.
    const effectiveBusiness = React.useMemo(() => {
        if (!business) return null;
        
        // אם יש שינויים ממתינים, נמזג אותם על גבי הנתונים הקיימים
        if (business.has_pending_changes && business.pending_changes) {
            try {
                const pending = typeof business.pending_changes === 'string' 
                    ? JSON.parse(business.pending_changes) 
                    : business.pending_changes;
                
                // מיזוג: הנתונים הממתינים דורסים את הנתונים הקיימים לתצוגה בטופס
                return { ...business, ...pending };
            } catch (e) {
                console.error("Error parsing pending changes for form display", e);
                return business;
            }
        }
        return business;
    }, [business]);

    // Load draft from localStorage if exists
    const loadDraft = () => {
        if (business) return null; // Don't load draft when editing existing business
        const saved = localStorage.getItem('businessFormDraft');
        return saved ? JSON.parse(saved) : null;
    };

    const draft = loadDraft();
    
    // שימוש ב-effectiveBusiness כמקור הנתונים הראשוני
    const sourceData = draft || effectiveBusiness;

    const [formData, setFormData] = useState({
        name: sourceData?.name || '',
        description: sourceData?.description || '',
        detailed_description: sourceData?.detailed_description || '',
        locations: sourceData?.locations || [],
        addresses: sourceData?.addresses || [],
        categories: sourceData?.categories || [],
        image_urls: sourceData?.image_urls || [],
        temporary_image_url: sourceData?.temporary_image_url || null,
        pdf_files: sourceData?.pdf_files || [],
        website_url: sourceData?.website_url || '',
        phone_numbers: (() => {
            const phones = sourceData?.phone_numbers || [{ number: '', has_whatsapp: false }];
            // המרה ממבנה ישן (מחרוזות) למבנה חדש (אובייקטים)
            return phones.map(p => 
                typeof p === 'string' ? { number: p, has_whatsapp: false } : p
            );
        })(),
        accept_contact_from_website: sourceData?.accept_contact_from_website ?? true
    });
    const [availableCategories, setAvailableCategories] = useState([]);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [categorySearch, setCategorySearch] = useState('');
    const [lastSaved, setLastSaved] = useState(null);
    
    // Pending approval dialog state
    const [showPendingApprovalDialog, setShowPendingApprovalDialog] = useState(false);
    const [savedBusinessData, setSavedBusinessData] = useState(null);

    // Phone help request state
    const [showHelpRequest, setShowHelpRequest] = useState(false);
    const [helpRequest, setHelpRequest] = useState({
        name: '',
        email: '',
        phone: '',
        timeSlot: '',
        reason: ''
    });
    const [isSubmittingHelp, setIsSubmittingHelp] = useState(false);
    const [helpSubmitSuccess, setHelpSubmitSuccess] = useState(false);

    const quillModules = {
        toolbar: [
            [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
            [{ 'font': [] }],
            [{ 'size': ['small', false, 'large', 'huge'] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ 'color': [] }, { 'background': [] }],
            [{ 'list': 'ordered'}, { 'list': 'bullet' }],
            [{ 'align': [] }],
            ['link'],
            ['clean']
        ]
    };

    const quillFormats = [
        'header', 'font', 'size',
        'bold', 'italic', 'underline', 'strike',
        'color', 'background',
        'list', 'bullet',
        'align',
        'link'
    ];

    // Auto-save draft every 3 seconds
    useEffect(() => {
        if (business) return; // Don't auto-save when editing existing business
        
        const timer = setInterval(() => {
            localStorage.setItem('businessFormDraft', JSON.stringify(formData));
            setLastSaved(new Date());
        }, 3000);
        
        return () => clearInterval(timer);
    }, [formData, business]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const cats = await base44.entities.Category.list().catch(() => []);
                setAvailableCategories((cats || []).map(c => c.name).filter(Boolean).sort());
                
                // Load user data for help request
                try {
                    const user = await base44.auth.me();
                    if (user) {
                        setHelpRequest(prev => ({
                            ...prev,
                            name: user.full_name || '',
                            email: user.email || ''
                        }));
                    }
                } catch (err) {
                    console.log("User not logged in");
                }
            } catch (err) {
                console.error("Failed to fetch categories:", err);
                setError("שגיאה בטעינת נתונים.");
            }
        };
        fetchData();
    }, []);

    // Effect to convert business.addresses (old string format) to {street, number} format for formData
    useEffect(() => {
        if (business) {
            const currentAddressesInFormData = formData.addresses; 

            if (business.addresses && business.addresses.length > 0) {
                // Determine if any address in business.addresses is in the old format (missing 'street' or 'number')
                const needsConversion = business.addresses.some(addr => addr.street === undefined || addr.number === undefined);

                if (needsConversion) {
                    const convertedAddresses = business.addresses.map(addr => {
                        // If already in new format, return as is (shouldn't happen if needsConversion is true, but as a safeguard)
                        if (addr.street !== undefined && addr.number !== undefined) {
                            return addr;
                        }

                        let street = '';
                        let number = '';
                        if (addr.address) {
                            const parts = addr.address.trim().split(/\s+/);
                            const lastPart = parts[parts.length - 1];
                            // Regex to check if the last part starts with a digit, possibly followed by non-digits
                            const isNumberLike = /^\d+(\D*)$/.test(lastPart); 

                            if (isNumberLike && parts.length > 1) {
                                street = parts.slice(0, -1).join(' ');
                                number = lastPart;
                            } else {
                                street = addr.address; // Treat whole thing as street if no clear number or single part
                            }
                        }
                        return { city: addr.city, street: street, number: number };
                    });
                    
                    // Only update if the converted addresses are actually different from what's currently in formData
                    if (JSON.stringify(convertedAddresses) !== JSON.stringify(currentAddressesInFormData)) {
                         setFormData(prev => ({ ...prev, addresses: convertedAddresses }));
                    }

                } else {
                    // If business.addresses are already in the new format and match the prop, ensure formData reflects it.
                    if (JSON.stringify(business.addresses) !== JSON.stringify(currentAddressesInFormData)) {
                         setFormData(prev => ({ ...prev, addresses: business.addresses }));
                    }
                }

            } else if (business.addresses && business.addresses.length === 0) {
                // Business exists, but has no addresses. Ensure formData also has no addresses.
                if (currentAddressesInFormData.length > 0) {
                    setFormData(prev => ({ ...prev, addresses: [] }));
                }
            }
        } else {
            // No business provided (e.g., creating a new business), ensure addresses are empty for a fresh start
            if (formData.addresses.length > 0) {
                setFormData(prev => ({ ...prev, addresses: [] }));
            }
        }
    }, [business]); // Reacts only to changes in the 'business' prop

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setSuccessMessage('');
        setError('');
    };

    const handleMultiSelectToggle = (field, value, isChecked) => {
        let currentSelection = [...(formData[field] || [])];
        if (isChecked) {
            if (!currentSelection.includes(value)) {
                currentSelection.push(value);
            }
        } else {
            currentSelection = currentSelection.filter(item => item !== value);
            if (field === 'locations') {
                // When a city is de-selected, remove all addresses associated with that city
                const updatedAddresses = (formData.addresses || []).filter(addr => addr.city !== value);
                handleChange('addresses', updatedAddresses);
            }
        }
        handleChange(field, currentSelection);
    };

    const handleAddNewItem = async (type, name, setName, getItems, setItems, onSelect) => {
        const trimmedName = name.trim();
        if (!trimmedName) {
            setError(`שם ${type} לא יכול להיות ריק`);
            return;
        }
        const currentItems = getItems();
        if (currentItems.includes(trimmedName)) {
            setError(`${type} זו כבר קיימת`);
            return;
        }

        try {
            await base44.entities.Category.create({ name: trimmedName });
            setItems(prev => [...prev, trimmedName].sort());
            onSelect(trimmedName, true);
            setName('');
            setError('');
        } catch (err) {
            setError(`שגיאה בהוספת ה${type} החדשה`);
            console.error(err);
        }
    };
    
    const handlePhoneChange = (index, field, value) => {
        const newPhones = [...formData.phone_numbers];
        newPhones[index] = { ...newPhones[index], [field]: value };
        handleChange('phone_numbers', newPhones);
    };

    const addPhone = () => handleChange('phone_numbers', [...formData.phone_numbers, { number: '', has_whatsapp: false }]);
    const removePhone = (index) => handleChange('phone_numbers', formData.phone_numbers.filter((_, i) => i !== index));

    const addAddress = () => {
        const newAddresses = [...(formData.addresses || []), { city: '', street: '', number: '' }];
        handleChange('addresses', newAddresses);
    };

    const removeAddress = (index) => {
        const newAddresses = (formData.addresses || []).filter((_, i) => i !== index);
        handleChange('addresses', newAddresses);
    };

    const handleAddressChange = (index, field, value) => {
        const newAddresses = [...(formData.addresses || [])];
        newAddresses[index] = { ...newAddresses[index], [field]: value };
        handleChange('addresses', newAddresses);
    };

    const handleImageUpload = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;
        setIsUploading(true);
        const uploadedUrls = [...formData.image_urls];
        for (const file of files) {
            try {
                const result = await base44.integrations.Core.UploadFile({ file });
                uploadedUrls.push(result.file_url);
            } catch (err) {
                console.error("Upload failed", err);
                setError("אחת מהעלאות התמונות נכשלה.");
            }
        }
        handleChange('image_urls', uploadedUrls);
        setIsUploading(false);
        e.target.value = '';
    };

    const moveImageUp = (index) => {
        if (index === 0) return;
        const newUrls = [...formData.image_urls];
        [newUrls[index], newUrls[index - 1]] = [newUrls[index - 1], newUrls[index]];
        handleChange('image_urls', newUrls);
    };

    const moveImageDown = (index) => {
        if (index === formData.image_urls.length - 1) return;
        const newUrls = [...formData.image_urls];
        [newUrls[index], newUrls[index + 1]] = [newUrls[index + 1], newUrls[index]];
        handleChange('image_urls', newUrls);
    };
    
    const handleRemoveImage = (indexToRemove) => {
        handleChange('image_urls', formData.image_urls.filter((_, index) => index !== indexToRemove));
    };

    const handlePdfUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        if (!file.type.includes('pdf')) {
            setError('ניתן להעלות רק קבצי PDF');
            return;
        }
        
        const maxSizeInMB = 15;
        const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
        if (file.size > maxSizeInBytes) {
            setError(`גודל הקובץ חורג מ-${maxSizeInMB} MB. אנא דחוס את הקובץ או בחר קובץ קטן יותר.`);
            e.target.value = '';
            return;
        }
        
        if ((formData.pdf_files || []).length >= 3) {
            setError('ניתן להעלות עד 3 קבצי PDF');
            return;
        }
        
        setIsUploading(true);
        try {
            const result = await base44.integrations.Core.UploadFile({ file });
            const newPdfs = [...(formData.pdf_files || []), { url: result.file_url, name: '', original_filename: file.name }];
            handleChange('pdf_files', newPdfs);
        } catch (err) {
            console.error("Upload failed", err);
            setError("העלאת הקובץ נכשלה.");
        } finally {
            setIsUploading(false);
            e.target.value = '';
        }
    };

    const handlePdfNameChange = (index, name) => {
        const newPdfs = [...formData.pdf_files];
        newPdfs[index] = { ...newPdfs[index], name };
        handleChange('pdf_files', newPdfs);
    };

    const handleRemovePdf = (index) => {
        handleChange('pdf_files', formData.pdf_files.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setSuccessMessage('');
        
        // בדיקת שדות חובה
        if (!formData.name || formData.name.trim() === '') {
            setError('השדה "שם העסק" הוא שדה חובה ויש למלא אותו');
            setIsLoading(false);
            return;
        }
        
        // Filter out addresses that don't have a city or street defined
        const cleanedAddresses = (formData.addresses || []).filter(addr => addr.city && addr.street && addr.street.trim() !== '');
        
        // Convert the new {city, street, number} format back to the old {city, address} format for the backend
        const formattedAddresses = cleanedAddresses.map(addr => ({
            city: addr.city,
            address: addr.number && addr.number.trim() !== '' ? `${addr.street} ${addr.number}` : addr.street
        }));
        
        const finalData = {
            ...formData,
            phone_numbers: formData.phone_numbers
                .filter(p => p && typeof p === 'object' && p.number && String(p.number).trim() !== '')
                .map(p => ({
                    number: String(p.number).trim(),
                    has_whatsapp: !!p.has_whatsapp
                })),
            addresses: formattedAddresses, // Use the converted addresses for submission
            temporary_image_url: formData.temporary_image_url || null,
            temporary_image_expiry_date: formData.temporary_image_url ? (() => {
                const expiryDate = new Date();
                expiryDate.setDate(expiryDate.getDate() + 7);
                return expiryDate.toISOString();
            })() : null
        };

        try {
            if (business) {
                // אם העסק כבר פעיל - השינויים נשמרים בהמתנה לאישור (כמחרוזת JSON כדי למנוע בעיות ולידציה)
                if (business.is_active) {
                    const updatedBusiness = await base44.entities.Business.update(business.id, { 
                        has_pending_changes: true,
                        pending_changes: JSON.stringify(finalData) // שמירה כמחרוזת JSON
                    });

                    await base44.integrations.Core.SendEmail({
                        to: 'g504155003@gmail.com',
                        subject: `עסק מאושר עודכן וממתין לאישור: ${business.name}`,
                        body: `
                            <div dir="rtl">
                                <h3>עסק מאושר עודכן על ידי בעל העסק וממתין לאישור השינויים</h3>
                                <p><strong>שם העסק:</strong> ${business.name}</p>
                                <p><strong>בעל העסק:</strong> ${business.created_by}</p>
                                <p>השינויים שמורים ומחכים לאישור. העסק ימשיך להיות מפורסם עם הפרטים הקיימים עד לאישור.</p>
                            </div>
                        `,
                        from_name: 'מערכת פרסום המונים'
                    });

                    // במקום לסגור ישר, נפתח דיאלוג אישור
                    setSavedBusinessData(updatedBusiness);
                    setShowPendingApprovalDialog(true);
                } else {
                    // עסק לא פעיל (עדיין לא אושר לראשונה) - עדכון ישיר
                    const savedBusiness = await base44.entities.Business.update(business.id, finalData);
                    setSuccessMessage('השינויים נשמרו בהצלחה!');
                    onSave(savedBusiness);
                }
            } else {
                // Clear draft after successful save
                localStorage.removeItem('businessFormDraft');
                setSuccessMessage('פרטי העסק נשמרו בהצלחה! המשך לשלב הפרסום.');
                onSave(finalData);
            }
        } catch (err) {
            setError('אירעה שגיאה בשמירת העסק: ' + (err.message || JSON.stringify(err)));
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    // חישוב אחוז השלמת הטופס
    const calculateProgress = () => {
        let filled = 0;
        let total = 8; // סה"כ קטגוריות עיקריות
        
        if (formData.name) filled++;
        if (formData.description) filled++;
        if (formData.detailed_description) filled++;
        if (formData.locations?.length > 0) filled++;
        if (formData.categories?.length > 0) filled++;
        if (formData.image_urls?.length > 0) filled++;
        if (formData.phone_numbers?.some(p => p.number && p.number.trim())) filled++;
        if (formData.website_url) filled++;
        
        return Math.round((filled / total) * 100);
    };

    const progress = calculateProgress();
    
    const handleHelpRequestSubmit = async (e) => {
        e.preventDefault();

        if (!helpRequest.name || !helpRequest.email) {
            alert('נא למלא את כל השדות');
            return;
        }

        if (!helpRequest.phone) {
            alert('נא להזין מספר טלפון');
            return;
        }

        if (!helpRequest.timeSlot) {
            alert('נא לבחור זמן נוח לחזרה');
            return;
        }
        
        setIsSubmittingHelp(true);
        
        try {
            const timeSlotText = helpRequest.timeSlot === '10-12' ? '10:00-12:00 בבוקר' :
                                helpRequest.timeSlot === '12-14' ? '12:00-14:00 בצהריים' :
                                '14:00-16:00 אחר הצהריים';
            
            const emailBody = `
                <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2 style="color: #8b5cf6;">בקשה חדשה לעזרה במילוי טופס עסק</h2>
                    <p><strong>שם:</strong> ${helpRequest.name}</p>
                    <p><strong>מייל:</strong> ${helpRequest.email}</p>
                    <p><strong>טלפון:</strong> ${helpRequest.phone}</p>
                    <p><strong>זמן מועדף לחזרה:</strong> ${timeSlotText}</p>
                    ${helpRequest.reason ? `
                        <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 15px 0;">
                            <p style="margin: 0; font-weight: bold; color: #374151;">סיבת הבקשה:</p>
                            <p style="margin: 5px 0 0 0; color: #4b5563;">${helpRequest.reason}</p>
                        </div>
                    ` : ''}
                    <hr style="margin: 20px 0; border: 1px solid #e5e7eb;">
                    <p style="color: #6b7280; font-size: 14px;">בקשה זו נשלחה מטופס הרשמת העסקים באתר פרסום המונים</p>
                </div>
            `;
            
            await sendEmailViaResend({
                to: 'perli.ga@gmail.com',
                subject: `בקשה לעזרה טלפונית - ${helpRequest.name}`,
                html: emailBody,
                from_name: 'מערכת פרסום המונים'
            });
            
            await sendEmailViaResend({
                to: 'info@pirsum-hamonim.com',
                subject: `בקשה לעזרה טלפונית - ${helpRequest.name}`,
                html: emailBody,
                from_name: 'מערכת פרסום המונים'
            });
            
            setHelpSubmitSuccess(true);
            setShowHelpRequest(false);
            
        } catch (err) {
            console.error('Failed to send help request:', err);
            alert('אירעה שגיאה בשליחת הבקשה. אנא נסו שוב.');
        } finally {
            setIsSubmittingHelp(false);
        }
    };

    return (
        <TooltipProvider>
        <div dir="rtl" className={business ? '' : ''}>
            {!business && (
                <>
                    {/* Help Request Section */}
                    {helpSubmitSuccess && (
                        <div className="mb-6 bg-green-50 border-2 border-green-400 rounded-xl p-5 shadow-lg">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="w-7 h-7 text-green-600" />
                                    <div>
                                        <p className="font-bold text-green-900 text-lg">הבקשה נשלחה בהצלחה!</p>
                                        <p className="text-green-800">נחזור אליך בזמן המבוקש</p>
                                    </div>
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={async () => {
                                        try {
                                            const cancelEmailBody = `
                                                <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
                                                    <h2 style="color: #dc2626;">ביטול בקשה לעזרה טלפונית</h2>
                                                    <p><strong>שם:</strong> ${helpRequest.name}</p>
                                                    <p><strong>מייל:</strong> ${helpRequest.email}</p>
                                                    <p><strong>טלפון:</strong> ${helpRequest.phone}</p>
                                                    <hr style="margin: 20px 0; border: 1px solid #e5e7eb;">
                                                    <p style="color: #dc2626; font-size: 16px; font-weight: bold;">המשתמש ביטל את הבקשה לעזרה טלפונית</p>
                                                    <p style="color: #6b7280; font-size: 14px;">לא צריך לחזור אליו</p>
                                                </div>
                                            `;

                                            await sendEmailViaResend({
                                                to: 'perli.ga@gmail.com',
                                                subject: `ביטול בקשה לעזרה טלפונית - ${helpRequest.name}`,
                                                html: cancelEmailBody,
                                                from_name: 'מערכת פרסום המונים'
                                            });

                                            await sendEmailViaResend({
                                                to: 'info@pirsum-hamonim.com',
                                                subject: `ביטול בקשה לעזרה טלפונית - ${helpRequest.name}`,
                                                html: cancelEmailBody,
                                                from_name: 'מערכת פרסום המונים'
                                            });
                                        } catch (err) {
                                            console.error('Failed to send cancellation emails:', err);
                                        }

                                        setHelpSubmitSuccess(false);
                                        setHelpRequest(prev => ({
                                            ...prev,
                                            phone: '',
                                            timeSlot: ''
                                        }));
                                    }}
                                    className="border-green-400 text-green-800 hover:bg-green-100 whitespace-nowrap"
                                >
                                    תודה הסדרתי, אני מבטל את העזרה הטלפונית
                                </Button>
                            </div>
                        </div>
                    )}
                    
                    {!showHelpRequest && !helpSubmitSuccess && (
                        <Card className="mb-6 border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                            <CardContent className="pt-6">
                                <div className="flex flex-col md:flex-row items-start gap-4">
                                    <div className="bg-blue-500 p-3 rounded-full flex-shrink-0">
                                        <PhoneCall className="w-6 h-6 text-white" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg md:text-xl font-bold text-blue-900 mb-2 break-words">צריכים עזרה במילוי הטופס?</h3>
                                        <p className="text-sm md:text-base text-blue-800 mb-4 break-words">הצוות שלנו ישמח לעזור לכם באופן אישי! השאירו פרטים ונחזור אליכם בטלפון בזמן שנוח לכם.</p>
                                        <Button
                                            type="button"
                                            onClick={() => setShowHelpRequest(true)}
                                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold w-full md:w-auto text-sm md:text-base"
                                        >
                                            <PhoneCall className="w-4 h-4 md:w-5 md:h-5 ml-2" />
                                            <span className="break-words">כן, אשמח לעזרה טלפונית</span>
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                    
                    {showHelpRequest && (
                        <Card className="mb-6 border-2 border-teal-200 bg-teal-50 rounded-2xl">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-teal-900">
                                    <div className="bg-white p-2 rounded-full shadow-sm">
                                        <PhoneCall className="w-5 h-5 text-teal-600" />
                                    </div>
                                    בקשה לעזרה טלפונית
                                </CardTitle>
                                <CardDescription className="text-teal-700">מלאו את הפרטים ונחזור אליכם בזמן המבוקש</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleHelpRequestSubmit} className="space-y-4">
                                    <div>
                                        <Label htmlFor="help-name">שם מלא</Label>
                                        <Input
                                            id="help-name"
                                            value={helpRequest.name}
                                            onChange={(e) => setHelpRequest({...helpRequest, name: e.target.value})}
                                            required
                                        />
                                    </div>
                                    
                                    <div>
                                        <Label htmlFor="help-email">כתובת מייל</Label>
                                        <Input
                                            id="help-email"
                                            type="email"
                                            value={helpRequest.email}
                                            onChange={(e) => setHelpRequest({...helpRequest, email: e.target.value})}
                                            required
                                            disabled
                                            style={{ direction: 'ltr', textAlign: 'left' }}
                                            className="bg-gray-100 cursor-not-allowed"
                                        />
                                    </div>
                                    
                                    <div>
                                        <Label htmlFor="help-phone">מספר טלפון</Label>
                                        <Input
                                            id="help-phone"
                                            type="tel"
                                            value={helpRequest.phone}
                                            onChange={(e) => setHelpRequest({...helpRequest, phone: e.target.value})}
                                            placeholder="050-1234567"
                                            required
                                            style={{ direction: 'ltr', textAlign: 'left' }}
                                        />
                                    </div>
                                    
                                    <div>
                                        <Label htmlFor="help-time">זמן נוח לחזרה</Label>
                                        <Select
                                            value={helpRequest.timeSlot}
                                            onValueChange={(value) => setHelpRequest({...helpRequest, timeSlot: value})}
                                            required
                                        >
                                            <SelectTrigger id="help-time">
                                                <SelectValue placeholder="בחר זמן נוח" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="10-12">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="w-4 h-4" />
                                                        10:00-12:00 בבוקר
                                                    </div>
                                                </SelectItem>
                                                <SelectItem value="12-14">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="w-4 h-4" />
                                                        12:00-14:00 בצהריים
                                                    </div>
                                                </SelectItem>
                                                <SelectItem value="14-16">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="w-4 h-4" />
                                                        14:00-16:00 אחר הצהריים
                                                    </div>
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <Label htmlFor="help-reason">במה תרצו עזרה? (לא חובה)</Label>
                                        <p className="text-xs text-gray-600 mb-2">
                                            הסיבה חשובה לנו כדי שנוכל להכין את התשובה המתאימה מראש ולעזור לכם בצורה הטובה ביותר
                                        </p>
                                        <Textarea
                                            id="help-reason"
                                            value={helpRequest.reason}
                                            onChange={(e) => setHelpRequest({...helpRequest, reason: e.target.value})}
                                            placeholder="לדוגמא: לא מצליח להעלות תמונות, לא ברור לי איך למלא את השדות..."
                                            rows={3}
                                        />
                                    </div>
                                    
                                    <div className="flex gap-3">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setShowHelpRequest(false)}
                                            className="flex-1"
                                        >
                                            ביטול
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={isSubmittingHelp}
                                            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white rounded-xl"
                                        >
                                            {isSubmittingHelp ? (
                                                <>
                                                    <Loader2 className="animate-spin ml-2" />
                                                    שולח...
                                                </>
                                            ) : (
                                                <>
                                                    <PhoneCall className="w-4 h-4 ml-2" />
                                                    שלח בקשה
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    )}
                </>
            )}
            
            {!business && !submitButtonText && (
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">פרטי העסק</h2>
                    <p className="text-gray-600">לאחר שליחת הטופס, העסק יישלח לאישור המנהל ויופיע באתר לאחר מכן.</p>
                    {lastSaved && (
                        <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            הטופס נשמר אוטומטית ב-{lastSaved.toLocaleTimeString('he-IL')}
                        </p>
                    )}

                    {/* Video Tutorial */}
                    <div className="mt-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-blue-500 p-3 rounded-full">
                                <Video className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold text-blue-900 mb-1">מדריך וידאו קצר</h3>
                                <p className="text-sm text-blue-700">צפה בסרטון הסבר של דקה אחת שמראה איך למלא את הטופס בקלות</p>
                            </div>
                            <a 
                                href="https://www.youtube.com/watch?v=YOUR_VIDEO_ID" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-bold transition-colors flex items-center gap-2 whitespace-nowrap"
                            >
                                <Video className="w-5 h-5" />
                                צפה בסרטון
                            </a>
                        </div>
                    </div>
                    
                    {/* אינדיקטור התקדמות */}
                    <div className="mt-4 bg-slate-50 border border-slate-100 rounded-xl p-4">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-bold text-slate-700">התקדמות מילוי הטופס</span>
                            <span className="text-sm font-bold text-teal-600">{progress}%</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-3">
                            <div 
                                className="bg-teal-600 h-3 rounded-full transition-all duration-500 shadow-sm"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                        {progress === 100 && (
                            <p className="text-xs text-teal-700 font-bold mt-2 flex items-center gap-1">
                                <CheckCircle className="w-4 h-4" />
                                מעולה! כל השדות מולאו
                            </p>
                        )}
                    </div>
                </div>
            )}
            
            {business && (
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">ערוך את העסק שלך</h2>
                    {business.has_pending_changes && (
                        <div className="bg-blue-50 border-r-4 border-blue-500 p-4 mt-3 rounded-lg shadow-sm">
                            <div className="flex items-start">
                                <Info className="w-5 h-5 text-blue-600 ml-3 mt-0.5" />
                                <div>
                                    <h3 className="font-bold text-blue-900">אתה צופה בגרסה הערוכה (ממתינה לאישור)</h3>
                                    <p className="text-blue-800 text-sm mt-1">
                                        השינויים שביצעת נקלטו במערכת וממתינים לאישור מנהל.
                                        <br />
                                        בטופס זה מוצגים הנתונים המעודכנים ששלחת. באתר עצמו, העסק עדיין מופיע בגרסתו הקודמת עד לאישור.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* ריבוע 1: פרטי העסק הבסיסיים */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <Building2 className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>פרטי העסק הבסיסיים</CardTitle>
                        </div>
                        <CardDescription>שם העסק ותיאוריו</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <Label htmlFor="name">שם העסק <span className="text-red-500">*</span></Label>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                            <HelpCircle className="w-5 h-5 text-blue-600" />
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p className="max-w-xs">הזן את השם המלא של העסק כפי שתרצה שיופיע ללקוחות</p>
                                    </TooltipContent>
                                </Tooltip>
                                {formData.name && (
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                )}
                            </div>
                            <Input id="name" value={formData.name} onChange={e => handleChange('name', e.target.value)} placeholder="לדוגמא: פרסום המונים" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <Label htmlFor="description">תיאור העסק (תיאור קצר שיוצג בכרטיס העסק) - לא חובה</Label>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                            <HelpCircle className="w-5 h-5 text-blue-600" />
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p className="max-w-xs">כתוב תיאור קצר ומושך של העסק (1-2 משפטים). זה מה שלקוחות יראו בתצוגת הכרטיס</p>
                                    </TooltipContent>
                                </Tooltip>
                                {formData.description && (
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                )}
                            </div>
                            <Textarea id="description" value={formData.description} onChange={e => handleChange('description', e.target.value)} placeholder="לדוגמא: אתר לפרסום עסקים ונותני שירות למגזר החרדי" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <Label htmlFor="detailed_description">מידע ותיאור מפורט של העסק - לא חובה</Label>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                            <HelpCircle className="w-5 h-5 text-blue-600" />
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p className="max-w-xs">הוסף מידע מפורט: שירותים, מחירים, שעות פעילות, מיוחדות העסק וכל פרט רלוונטי נוסף</p>
                                    </TooltipContent>
                                </Tooltip>
                                {formData.detailed_description && (
                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                )}
                            </div>
                            <p className="text-sm text-gray-500 mb-2">תיאור זה יוצג רק בדף הצפייה של העסק ויכול לכלול עיצוב טקסט עשיר</p>
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-2 text-xs text-blue-800">
                                💡 <strong>טיפ:</strong> עסקים עם תיאור מפורט מקבלים פי 2.5 יותר פניות מלקוחות!
                            </div>
                            <style>{`
                                .ql-editor {
                                    direction: rtl;
                                    text-align: right;
                                    min-height: 200px;
                                }
                                .ql-editor p {
                                    text-align: right;
                                }
                                .ql-editor.ql-blank::before {
                                    right: 15px;
                                    left: 15px;
                                    white-space: pre-wrap;
                                    word-wrap: break-word;
                                    overflow-wrap: break-word;
                                    max-width: calc(100% - 30px);
                                    max-height: 180px;
                                    overflow: hidden;
                                    display: block;
                                }
                            `}</style>
                            <div className="border rounded-md" style={{ direction: 'rtl' }} translate="no">
                                <ReactQuill
                                    theme="snow"
                                    value={formData.detailed_description}
                                    onChange={(value) => handleChange('detailed_description', value)}
                                    modules={quillModules}
                                    formats={quillFormats}
                                    placeholder={`הוסף מידע מפורט על העסק שלך - שירותים, מחירים, שעות פעילות וכו'.
לדוגמא: אתר 'פרסום המונים' מאפשר לעסקים, נותני שירות ובעלי מקצוע מהציבור החרדי לקבל חשיפה רחבה, בפלטפורמה חדשה. העיקרון פשוט: מפרסמים את העסק באתר, וכל מה שצריך לעשות הוא לפרסם את האתר עצמו – לשתף ולהעביר הלאה במייל - דרך מערכת האתר. כך נוצר גלגל צמיחה שבו כל עסק מקדם את האחרים – וכולם יחד מתפרסמים יותר ויותר! כל עסק מקבל במה מכובדת, דף נפרד לעסק שלו, הכולל - אפשרות צירוף תמונות ועבודות מהעסק, קבלת הודעות למייל האישי, הפניה לאתר אם ישנו, ועוד.`}
                                    style={{ minHeight: '200px' }}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* ריבוע 2: מיקומים - NEW VERSION */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <MapPinned className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>מיקומים - לא חובה</CardTitle>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                        <HelpCircle className="w-5 h-5 text-blue-600" />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">בחר תחילה את המיקומים בהם העסק פועל. לאחר מכן תוכל להוסיף כתובות פיזיות</p>
                                </TooltipContent>
                            </Tooltip>
                        </div>
                        <CardDescription>בחר אזורים גיאוגרפיים או ערים ספציפיות שבהן העסק פועל</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <CityAutocomplete 
                            selectedLocations={formData.locations}
                            onChange={(newLocations) => {
                                handleChange('locations', newLocations);
                                // Remove addresses for cities that are no longer selected
                                const updatedAddresses = (formData.addresses || []).filter(addr => 
                                    newLocations.includes(addr.city)
                                );
                                // Only update addresses if there's actually a change to prevent unnecessary re-renders
                                if (updatedAddresses.length !== (formData.addresses || []).length || 
                                    JSON.stringify(updatedAddresses) !== JSON.stringify(formData.addresses || [])) {
                                    handleChange('addresses', updatedAddresses);
                                }
                            }}
                        />
                    </CardContent>
                </Card>

                {/* ריבוע 3: כתובות העסק */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <MapPin className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>כתובות העסק - לא חובה</CardTitle>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                        <HelpCircle className="w-5 h-5 text-blue-600" />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">קודם יש לבחור עיר או מיקום בשדה 'מיקומים' למעלה, ורק אחר כך ניתן להוסיף כתובת פיזית</p>
                                </TooltipContent>
                            </Tooltip>
                            {formData.addresses?.length > 0 && (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                        </div>
                        <CardDescription>הוסף כתובות פיזיות של העסק - רחוב ומספר בית</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {(!formData.locations || formData.locations.length === 0) && (
                            <div className="bg-pink-50 border border-pink-300 rounded-lg p-3 text-sm text-pink-800">
                                💡 בחר תחילה בשדה 'מיקומים' לפחות עיר או מיקום אחד כדי להוסיף כתובות
                            </div>
                        )}
                        
                        {formData.locations && formData.locations.length > 0 && (
                            <>
                                {/* הצגת הודעה אם נבחרו רק אזורים ולא ערים */}
                                {formData.locations.every(loc => REGIONS.includes(loc)) && (
                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
                                        <p>💡 ניתן להוסיף כתובות רק עבור ערים ספציפיות. ולא למיקומים גאוגרפיים.</p>
                                        <p className="mt-1">אם יש לעסק מיקום בעיר ספציפית, הוסף את העיר המתאימה בשדה "מיקומים".</p>
                                    </div>
                                )}
                                
                                {formData.addresses && formData.addresses.length > 0 && (
                                    <div className="space-y-3">
                                        {formData.addresses.map((address, index) => (
                                            <div key={index} className="border rounded-lg p-4 bg-gray-50">
                                                <div className="flex items-start gap-3">
                                                    <MapPin className="w-5 h-5 text-teal-600 mt-2 flex-shrink-0" />
                                                    <div className="flex-1 space-y-3">
                                                        <div>
                                                            <Label className="text-sm">עיר</Label>
                                                            <Select 
                                                                value={address.city} 
                                                                onValueChange={(value) => handleAddressChange(index, 'city', value)}
                                                            >
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="בחר עיר" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    {formData.locations.filter(loc => !REGIONS.includes(loc)).map((city) => (
                                                                        <SelectItem key={city} value={city}>{city}</SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                        <div>
                                                            <Label className="text-sm">שם הרחוב</Label>
                                                            <StreetAutocomplete
                                                                cityName={address.city}
                                                                value={address.street || ''}
                                                                onChange={(street) => handleAddressChange(index, 'street', street)}
                                                                placeholder="התחל להקליד שם רחוב..."
                                                            />
                                                        </div>
                                                        <div>
                                                            <Label className="text-sm">מספר בית (אופציונלי)</Label>
                                                            <Input 
                                                                placeholder="למשל: 10, 15א, 20-22"
                                                                value={address.number || ''}
                                                                onChange={(e) => handleAddressChange(index, 'number', e.target.value)}
                                                            />
                                                        </div>
                                                    </div>
                                                    <Button 
                                                        type="button" 
                                                        variant="ghost" 
                                                        size="icon"
                                                        onClick={() => removeAddress(index)}
                                                        className="text-red-500 hover:text-red-700 flex-shrink-0"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                
                                {/* הצג כפתור הוספת כתובת רק אם יש ערים (לא רק אזורים) */}
                                {formData.locations.some(loc => !REGIONS.includes(loc)) && (
                                    <Button type="button" variant="outline" size="sm" onClick={addAddress} className="w-full">
                                        <Plus className="w-4 h-4 ml-2" />
                                        הוסף כתובת
                                    </Button>
                                )}
                                
                                <p className="text-xs text-gray-500">
                                    💡 טיפ: אם יש לך מספר סניפים, הוסף כתובת נפרדת לכל סניף
                                </p>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* ריבוע 4: קטגוריות */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <Tag className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>קטגוריות - לא חובה</CardTitle>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                        <HelpCircle className="w-5 h-5 text-blue-600" />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">בחר קטגוריות רלוונטיות כדי שלקוחות ימצאו אותך בחיפוש</p>
                                </TooltipContent>
                            </Tooltip>
                            {formData.categories?.length > 0 && (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                        </div>
                        <CardDescription>בחר את תחומי הפעילות של העסק</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="relative">
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="חיפוש קטגוריה..."
                                value={categorySearch}
                                onChange={e => setCategorySearch(e.target.value)}
                                className="pr-10"
                            />
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 border rounded-md max-h-48 overflow-y-auto">
                            {availableCategories.filter(item => item.toLowerCase().includes(categorySearch.toLowerCase())).map(item => (
                                <div key={item} className="flex items-center space-x-2 space-x-reverse">
                                    <Checkbox 
                                        id={`categories-${item}`}
                                        checked={(formData.categories || []).includes(item)}
                                        onCheckedChange={(checked) => handleMultiSelectToggle('categories', item, checked)}
                                    />
                                    <Label htmlFor={`categories-${item}`} className="text-sm">{item}</Label>
                                </div>
                            ))}
                        </div>
                        
                        <div className="border-t pt-3">
                            <Label className="text-sm font-medium">הוסף קטגוריה חדשה</Label>
                            <div className="flex gap-2 mt-2">
                                <Input 
                                    placeholder="שם הקטגוריה..."
                                    value={newCategoryName}
                                    onChange={e => setNewCategoryName(e.target.value)}
                                />
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={() => handleAddNewItem('קטגוריה', newCategoryName, setNewCategoryName, () => availableCategories, setAvailableCategories, (name, checked) => handleMultiSelectToggle('categories', name, checked))}
                                >
                                    <Plus className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        {(formData.categories || []).length > 0 && (
                            <div>
                                <Label className="text-sm font-medium">קטגוריות שנבחרו:</Label>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {formData.categories.map((item, index) => (
                                        <Badge key={index} variant="secondary" className="text-xs">
                                            {item}
                                            <button 
                                                type="button"
                                                onClick={() => handleMultiSelectToggle('categories', item, false)}
                                                className="mr-1 text-red-500 hover:text-red-700"
                                            >
                                                &times;
                                            </button>
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* ריבוע 5: תמונות העסק */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <ImageIcon className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>תמונות העסק - לא חובה</CardTitle>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                        <HelpCircle className="w-5 h-5 text-blue-600" />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">העלה תמונות איכותיות של העסק, מוצרים או עבודות. התמונה הראשונה תוצג בכרטיס</p>
                                </TooltipContent>
                            </Tooltip>
                            {formData.image_urls?.length > 0 && (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                        </div>
                        <CardDescription>התמונה הראשונה היא התמונה הראשית שתוצג בכרטיס העסק</CardDescription>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-2 text-xs text-blue-800">
                            💡 <strong>טיפ:</strong> עסקים עם לפחות 3+ תמונות מקבלים פי 3 יותר צפיות!, ניתן לצרף תמונות אף יותר מ-3 !
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="p-4 border-dashed border-2 rounded-lg">
                            {(formData.image_urls || []).map((url, index) => (
                                <div key={index} className="flex items-center gap-2 p-2 mb-2 bg-gray-50 rounded border">
                                    <img src={url} alt="thumbnail" className="w-16 h-16 object-cover rounded" loading="lazy" />
                                    <p className="flex-grow text-xs truncate text-gray-500">{`תמונה ${index + 1}`}</p>
                                    <div className="flex gap-1">
                                        <Button type="button" variant="ghost" size="icon" onClick={() => moveImageUp(index)} disabled={index === 0}><ArrowUp className="w-4 h-4" /></Button>
                                        <Button type="button" variant="ghost" size="icon" onClick={() => moveImageDown(index)} disabled={index === formData.image_urls.length - 1}><ArrowDown className="w-4 h-4" /></Button>
                                        <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveImage(index)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                                    </div>
                                </div>
                            ))}
                            <Label htmlFor="image-upload" className="w-full inline-flex items-center justify-center px-4 py-2 bg-gray-100 text-gray-700 rounded-md cursor-pointer hover:bg-gray-200">
                                <Upload className="w-4 h-4 mr-2" />
                                {isUploading ? 'מעלה תמונות...' : 'העלה תמונות'}
                            </Label>
                            <Input id="image-upload" type="file" multiple accept="image/*" className="hidden" onChange={handleImageUpload} disabled={isUploading} />
                        </div>
                    </CardContent>
                </Card>

                {/* ריבוע 5.5: קבצי PDF */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <FileText className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>קטלוגים וספרים (PDF) - לא חובה</CardTitle>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                        <HelpCircle className="w-5 h-5 text-blue-600" />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">העלה קטלוגים, תפריטים, ספרים שפורסמו או חומר שיווקי בפורמט PDF (עד 15MB)</p>
                                </TooltipContent>
                            </Tooltip>
                        </div>
                        <CardDescription>העלה עד 3 קבצי PDF - קטלוגים, ספרים, או חומר שיווקי (אופציונלי)</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                            <p className="text-sm text-blue-800 font-medium">
                                📄 ניתן להעלות קבצי PDF עד גודל 15 MB
                            </p>
                            <p className="text-xs text-blue-600 mt-1">
                                אם הקובץ גדול יותר, יש לדחוס אותו לפני ההעלאה
                            </p>
                        </div>
                        
                        <div className="space-y-3">
                            {(formData.pdf_files || []).map((pdf, index) => (
                                <div key={index} className="flex items-center gap-3 p-3 bg-blue-50 rounded border border-blue-200">
                                    <div className="flex-1 space-y-2">
                                        {pdf.original_filename && (
                                            <p className="text-xs text-gray-600 font-medium">
                                                📎 קובץ שהועלה: {pdf.original_filename}
                                            </p>
                                        )}
                                        <Label className="text-sm">שם הקובץ (למשל: "קטלוג קיץ 2025")</Label>
                                        <Input
                                            value={pdf.name}
                                            onChange={(e) => handlePdfNameChange(index, e.target.value)}
                                            placeholder="הזן שם לקובץ..."
                                            required
                                        />
                                    </div>
                                    <Button 
                                        type="button" 
                                        variant="ghost" 
                                        size="icon"
                                        onClick={() => handleRemovePdf(index)}
                                        className="text-red-500 hover:text-red-700 flex-shrink-0"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            ))}
                            
                            {(formData.pdf_files || []).length < 3 && (
                                <>
                                    <Label 
                                        htmlFor="pdf-upload" 
                                        className="w-full inline-flex items-center justify-center px-4 py-2 bg-blue-100 text-blue-700 rounded-md cursor-pointer hover:bg-blue-200"
                                    >
                                        <Upload className="w-4 h-4 mr-2" />
                                        {isUploading ? 'מעלה קובץ...' : 'העלה קובץ PDF'}
                                    </Label>
                                    <Input 
                                        id="pdf-upload" 
                                        type="file" 
                                        accept="application/pdf" 
                                        className="hidden" 
                                        onChange={handlePdfUpload} 
                                        disabled={isUploading} 
                                    />
                                </>
                            )}
                            
                            <p className="text-xs text-gray-500">
                                💡 טיפ: קבצי PDF מועילים להצגת קטלוגים, תפריטים, ספרים שפורסמו או חומר שיווקי
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* ריבוע 5.7: תמונה זמנית */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-orange-50 p-2 rounded-lg">
                                <ImageIcon className="w-5 h-5 text-orange-600" />
                            </div>
                            <CardTitle>תמונה זמנית למבצע/הודעה - לא חובה</CardTitle>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                        <HelpCircle className="w-5 h-5 text-blue-600" />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">העלה תמונה זמנית למבצע מיוחד או הודעה חשובה שתוצג בדף העסק למשך תקופה מוגדרת</p>
                                </TooltipContent>
                            </Tooltip>
                        </div>
                        <CardDescription>לתמונה זו תופיע כפתור מיוחד בדף העסק למשך הזמן שתבחר (1-10 ימים)</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm text-orange-800">
                            💡 <strong>טיפ:</strong> השתמש בתמונה זמנית למבצעים מיוחדים, הודעות חשובות או אירועים מוגבלים בזמן
                        </div>
                        
                        {(business?.temporary_image_url || formData.temporary_image_url) && (
                            <div className="p-4 border rounded-lg bg-gray-50">
                                <img 
                                    src={business?.temporary_image_url || formData.temporary_image_url} 
                                    alt="temporary" 
                                    className="w-full max-h-64 object-contain rounded mb-3" 
                                />
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-sm font-medium">
                                        {business?.temporary_image_expiry_date && 
                                            new Date(business.temporary_image_expiry_date) > new Date() ? (
                                            <span className="text-green-600">
                                                פעיל עד: {new Date(business.temporary_image_expiry_date).toLocaleDateString('he-IL')}
                                            </span>
                                        ) : business?.temporary_image_expiry_date ? (
                                            <span className="text-red-600">התמונה פגה תוקף</span>
                                        ) : (
                                            <span className="text-orange-700 font-semibold">יש לשמור את הטופס לצורך הצגת התמונה</span>
                                        )}
                                    </span>
                                </div>
                                
                                {business && (
                                    <div>
                                        <Label>עדכן מספר ימים להצגה</Label>
                                        <div className="flex gap-2 mt-2">
                                            <select 
                                                className="flex-1 border rounded-md px-3 py-2"
                                                onChange={async (e) => {
                                                    const days = parseInt(e.target.value);
                                                    const expiryDate = new Date();
                                                    expiryDate.setDate(expiryDate.getDate() + days);
                                                    
                                                    await base44.entities.Business.update(business.id, {
                                                        temporary_image_expiry_date: expiryDate.toISOString()
                                                    });
                                                    setSuccessMessage(`התמונה הזמנית תוצג ל-${days} ימים נוספים`);
                                                    onSave({ ...business, temporary_image_expiry_date: expiryDate.toISOString() });
                                                }}
                                                defaultValue="7"
                                            >
                                                {[...Array(10)].map((_, i) => (
                                                    <option key={i + 1} value={i + 1}>
                                                        {i + 1} {i + 1 === 1 ? 'יום' : 'ימים'}
                                                    </option>
                                                ))}
                                            </select>
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                onClick={async () => {
                                                    await base44.entities.Business.update(business.id, {
                                                        temporary_image_url: null,
                                                        temporary_image_expiry_date: null
                                                    });
                                                    setSuccessMessage('התמונה הזמנית הוסרה');
                                                    onSave({ ...business, temporary_image_url: null, temporary_image_expiry_date: null });
                                                }}
                                            >
                                                הסר תמונה
                                            </Button>
                                        </div>
                                    </div>
                                )}
                                
                                {!business && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => handleChange('temporary_image_url', null)}
                                        className="w-full"
                                    >
                                        החלף תמונה
                                    </Button>
                                )}
                            </div>
                        )}
                        
                        {!(business?.temporary_image_url || formData.temporary_image_url) && (
                            <div className="space-y-3">
                                <Label htmlFor="temp-image-upload" className="w-full inline-flex items-center justify-center px-4 py-3 bg-orange-500 text-white rounded-md cursor-pointer hover:bg-orange-600 font-semibold">
                                    <Upload className="w-4 h-4 ml-2" />
                                    {isUploading ? 'מעלה תמונה...' : 'בחירת תמונה זמנית'}
                                </Label>
                                <Input
                                    id="temp-image-upload"
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                        const file = e.target.files[0];
                                        if (!file) return;
                                        
                                        setIsUploading(true);
                                        setError('');
                                        try {
                                            const result = await base44.integrations.Core.UploadFile({ file });
                                            
                                            // שמור את התמונה ב-formData בלבד (כמו התמונות הרגילות)
                                            setFormData(prev => ({
                                                ...prev,
                                                temporary_image_url: result.file_url
                                            }));
                                            setSuccessMessage('התמונה הזמנית הועלתה בהצלחה - לא לשכוח לשמור את הטופס');
                                        } catch (err) {
                                            console.error('Upload failed', err);
                                            setError('העלאת התמונה נכשלה: ' + (err.message || 'שגיאה לא ידועה'));
                                        } finally {
                                            setIsUploading(false);
                                            e.target.value = '';
                                        }
                                    }}
                                    disabled={isUploading}
                                />
                                <p className="text-xs text-gray-500">
                                    💡 התמונה תוצג למשך 7 ימים כברירת מחדל (ניתן לשנות לאחר השמירה)
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* ריבוע 6: פרטי התקשרות */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <Phone className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>פרטי התקשרות - לא חובה</CardTitle>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                        <HelpCircle className="w-5 h-5 text-blue-600" />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">הוסף דרכי יצירת קשר: טלפון, אתר, ואפשרות לקבלת פניות דרך המערכת</p>
                                </TooltipContent>
                            </Tooltip>
                            {(formData.phone_numbers?.some(p => p.number && p.number.trim()) || formData.website_url) && (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                        </div>
                        <CardDescription>מספרי טלפון, אתר אינטרנט ואפשרות קבלת פניות מהאתר</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>מספרי טלפון</Label>
                            {(formData.phone_numbers || [{ number: '', has_whatsapp: false }]).map((phone, index) => (
                                <div key={index} className="space-y-2 p-3 bg-gray-50 rounded-lg border">
                                    <div className="flex items-center gap-2">
                                        <Input 
                                            type="tel" 
                                            value={phone.number} 
                                            onChange={e => handlePhoneChange(index, 'number', e.target.value)} 
                                            placeholder="050-1234567"
                                            className="flex-1"
                                        />
                                        {formData.phone_numbers.length > 1 && (
                                            <Button type="button" variant="ghost" size="icon" onClick={() => removePhone(index)}>
                                                <Trash2 className="w-4 h-4 text-red-500" />
                                            </Button>
                                        )}
                                    </div>
                                    <div className="flex items-center space-x-2 space-x-reverse pr-2">
                                        <Checkbox 
                                            id={`whatsapp-${index}`}
                                            checked={phone.has_whatsapp}
                                            onCheckedChange={(checked) => handlePhoneChange(index, 'has_whatsapp', checked)}
                                        />
                                        <Label htmlFor={`whatsapp-${index}`} className="text-sm cursor-pointer flex items-center gap-2">
                                            <MessageCircle className="w-4 h-4 text-green-600" />
                                            <span>למספר זה יש WhatsApp</span>
                                        </Label>
                                    </div>
                                </div>
                            ))}
                            <Button type="button" variant="outline" size="sm" onClick={addPhone}><Plus className="w-4 h-4 ml-2"/>הוסף טלפון</Button>
                        </div>
                        <div>
                            <Label htmlFor="website_url">כתובת אתר אינטרנט של העסק (לא מייל של העסק)</Label>
                            <Input id="website_url" value={formData.website_url} onChange={e => handleChange('website_url', e.target.value)} placeholder="www.mybusiness.com" />
                        </div>
                        
                        <div className="border-t pt-4">
                            <div className="flex items-start space-x-2 space-x-reverse">
                                <Checkbox 
                                    id="accept_contact"
                                    checked={formData.accept_contact_from_website}
                                    onCheckedChange={(checked) => handleChange('accept_contact_from_website', checked)}
                                />
                                <div className="flex-1">
                                    <Label htmlFor="accept_contact" className="cursor-pointer font-semibold text-gray-900">
                                        אני מעוניין לקבל פניות מלקוחות לדוא"ל שלי
                                    </Label>
                                    <p className="text-sm text-gray-600 mt-1">
                                        💡 המייל שלך אינו גלוי לציבור - הפניות נשלחות דרך המערכת בלבד לשמירה על פרטיותך.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* שדה מקור הגעה - לא חובה */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <Info className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>נשמח לדעת איך הגעת למיזם - לא חובה</CardTitle>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors cursor-help">
                                        <HelpCircle className="w-5 h-5 text-blue-600" />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="max-w-xs">ספר לנו איך שמעת על המיזם - עוזר לנו לשפר ולהגיע ליותר עסקים</p>
                                </TooltipContent>
                            </Tooltip>
                        </div>
                        <CardDescription>עוזר לנו להבין איך אנשים מגיעים למיזם ולשפר אותו (שדה אופציונלי)</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            placeholder="למשל: קיבלתי מייל מחבר, שמעתי בבית כנסת..."
                            value={formData.referral_source || ''}
                            onChange={(e) => handleChange('referral_source', e.target.value)}
                            className="resize-none"
                            rows={3}
                        />
                    </CardContent>
                </Card>

                {/* הודעת שגיאה מודגשת מעל הכפתור */}
                {error && (
                    <div className="bg-red-100 border-2 border-red-400 rounded-xl p-5 shadow-lg">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-7 h-7 text-red-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                                <p className="font-bold text-red-900 text-lg mb-1">⚠️ שגיאה בשמירת הטופס</p>
                                <p className="text-red-800 text-base">{error}</p>
                            </div>
                        </div>
                    </div>
                )}
                
                {/* הודעת הצלחה */}
                {successMessage && (
                    <div className="bg-green-100 border-2 border-green-400 rounded-xl p-4 shadow-lg">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-6 h-6 text-green-600" />
                            <p className="text-green-900 font-semibold">{successMessage}</p>
                        </div>
                    </div>
                )}
                
                {/* כפתורי שמירה */}
                <div className="flex gap-4">
                {onCancel && <Button type="button" variant="outline" onClick={onCancel} className="w-full rounded-xl">ביטול</Button>}
                <Button type="submit" disabled={isLoading || isUploading} className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-lg shadow-slate-900/10 font-bold">
                    {isLoading ? <Loader2 className="animate-spin" /> : (submitButtonText || (business ? 'שמור שינויים' : 'שלח לאישור'))}
                </Button>
                </div>
            </form>

            <Dialog open={showPendingApprovalDialog} onOpenChange={(open) => {
                if (!open) {
                    setShowPendingApprovalDialog(false);
                    if (savedBusinessData) onSave(savedBusinessData);
                }
            }}>
                <DialogContent dir="rtl" className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold flex items-center gap-2 text-teal-700">
                            <CheckCircle className="w-6 h-6" />
                            השינויים נשמרו בהצלחה!
                        </DialogTitle>
                        <DialogDescription className="text-base leading-relaxed pt-2">
                            פרטי העסק המעודכנים נקלטו במערכת והועברו לאישור מנהל האתר.
                            <br /><br />
                            <strong>חשוב לדעת:</strong> עד לקבלת האישור, העסק ימשיך להיות מוצג באתר עם הפרטים הקודמים.
                            <br />
                            אנו נשלח אליך עדכון למייל ברגע שהשינויים יאושרו.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="sm:justify-start">
                        <Button 
                            type="button" 
                            className="bg-teal-600 hover:bg-teal-700 text-white w-full sm:w-auto"
                            onClick={() => {
                                setShowPendingApprovalDialog(false);
                                if (savedBusinessData) onSave(savedBusinessData);
                            }}
                        >
                            הבנתי, תודה
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
        </TooltipProvider>
    );
}