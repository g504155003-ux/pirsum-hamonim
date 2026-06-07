import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus, Trash2, Upload, ArrowUp, ArrowDown, Search, CheckCircle, MapPin, AlertCircle, Building2, FileText, Info, MapPinned, Tag, Image as ImageIcon, Phone, Globe, HelpCircle, Video, PhoneCall, Clock, MessageCircle, LayoutGrid, FileImage, Contact, Sparkles, X, Star, Download, Eye, EyeOff, ZoomIn } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import CityAutocomplete from './CityAutocomplete';
import StreetAutocomplete from './StreetAutocomplete';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const REGIONS = ['מרכז', 'גוש דן', 'צפון', 'דרום', 'ארצי', 'איזור ירושלים'];

export default function BusinessForm({ business, onSave, onCancel, submitButtonText, isAdmin }) {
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
        if (isAdmin) return null; // Don't load draft for admin forms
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
        main_category: sourceData?.main_category || (sourceData?.categories?.[0] || ''),
        image_urls: sourceData?.image_urls || [],
        hidden_image_urls: sourceData?.hidden_image_urls || [],
        temporary_image_url: sourceData?.temporary_image_url || null,
        temporary_image_hidden: sourceData?.temporary_image_hidden || false,
        temporary_image_expiry_days: sourceData?.temporary_image_url && sourceData?.temporary_image_expiry_date 
            ? Math.max(1, Math.round((new Date(sourceData.temporary_image_expiry_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))) 
            : 7,
        pdf_files: sourceData?.pdf_files || [],
        website_url: sourceData?.website_url || '',
        phone_numbers: (() => {
            const phones = sourceData?.phone_numbers || [{ number: '', has_whatsapp: false }];
            // המרה ממבנה ישן (מחרוזות) למבנה חדש (אובייקטים)
            return phones.map(p => 
                typeof p === 'string' ? { number: p, has_whatsapp: false } : p
            );
        })(),
        accept_contact_from_website: sourceData?.accept_contact_from_website ?? true,
        referral_source: sourceData?.referral_source || ''
    });
    const [availableCategories, setAvailableCategories] = useState([]);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isTempImageUploading, setIsTempImageUploading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [categorySearch, setCategorySearch] = useState('');
    const [lastSaved, setLastSaved] = useState(null);
    const [activeTab, setActiveTab] = useState("general");
    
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
    const [draftNotificationSent, setDraftNotificationSent] = useState(false);
    const [isAiGenerating, setIsAiGenerating] = useState({});
    const [aiMessages, setAiMessages] = useState({}); // { [field]: { type: 'error'|'success', text: string } }
    const [isGeneratingLogo, setIsGeneratingLogo] = useState(false);
    const [privacyConsent, setPrivacyConsent] = useState(false);
    const [draftBusinessId, setDraftBusinessId] = useState(null);
    const [lightboxUrl, setLightboxUrl] = useState(null);
    const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);

    const handleDownload = (url, filename) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'download';
        a.target = '_blank';
        a.click();
    };

    // Drag PDF to temp image slot
    const [dragOverTemp, setDragOverTemp] = useState(false);

    const handlePdfDragToTemp = (e, pdfUrl) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', pdfUrl);
        e.dataTransfer.setData('pdfUrl', pdfUrl);
    };

    const handleTempDropFromPdf = async (e) => {
        e.preventDefault();
        setDragOverTemp(false);
        const pdfUrl = e.dataTransfer.getData('pdfUrl');
        if (pdfUrl) {
            handleChange('temporary_image_url', pdfUrl);
            handleChange('temporary_image_expiry_days', 7);
        }
    };

    // Drag state for PDF drop zone and images drop zone
    const [dragOverPdf, setDragOverPdf] = useState(false);
    const [dragOverImages, setDragOverImages] = useState(false);

    // Drag temp image back to PDF list
    const handleTempDragToPdf = (e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('tempUrl', formData.temporary_image_url || '');
        e.dataTransfer.setData('text/plain', formData.temporary_image_url || '');
    };

    const handlePdfDropFromTemp = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOverPdf(false);
        const tempUrl = e.dataTransfer.getData('tempUrl') || e.dataTransfer.getData('text/plain');
        if (tempUrl && (formData.pdf_files || []).length < 3) {
            const newPdfs = [...(formData.pdf_files || []), { url: tempUrl, name: '', original_filename: 'קובץ מהמבצע הזמני' }];
            handleChange('pdf_files', newPdfs);
            handleChange('temporary_image_url', null);
        }
    };

    const handleImagesDropFromTemp = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOverImages(false);
        const tempUrl = e.dataTransfer.getData('tempUrl') || e.dataTransfer.getData('text/plain');
        if (tempUrl && !tempUrl.toLowerCase().includes('.pdf')) {
            handleChange('image_urls', [...(formData.image_urls || []), tempUrl]);
            handleChange('temporary_image_url', null);
        }
    };

    const handleGenerateLogo = async () => {
        if (!formData.name) {
            setError('נא להזין שם עסק לפני יצירת לוגו');
            return;
        }

        setIsGeneratingLogo(true);
        try {
            const res = await base44.functions.invoke('generateBusinessLogo', {
                name: formData.name,
                description: formData.description
            });

            if (res.data?.url) {
                handleChange('image_urls', [res.data.url, ...formData.image_urls]);
                setSuccessMessage('לוגו נוצר והוסף בהצלחה!');
            } else {
                throw new Error("No URL returned");
            }
        } catch (err) {
            console.error(err);
            setError('שגיאה ביצירת לוגו');
        } finally {
            setIsGeneratingLogo(false);
        }
    };

    const handleAiGenerate = async (field) => {
        setAiMessages(prev => ({ ...prev, [field]: null }));
        if (!formData.name) {
            setAiMessages(prev => ({ ...prev, [field]: { type: 'error', text: 'נא להזין שם עסק לפני השימוש ב-AI' } }));
            return;
        }
        
        const baseInput = field === 'description' ? formData.description : formData.detailed_description;
        
        setIsAiGenerating(prev => ({ ...prev, [field]: true }));
        try {
            const res = await base44.functions.invoke('generateBusinessContent', {
                name: formData.name,
                base_description: baseInput,
                type: field === 'description' ? 'short' : 'detailed'
            });
            
            if (res.data?.content) {
                let content = res.data.content;
                // Remove surrounding quotes if present
                if (content.startsWith('"') && content.endsWith('"')) {
                    content = content.slice(1, -1);
                }
                handleChange(field, content);
                setAiMessages(prev => ({ ...prev, [field]: { type: 'success', text: 'התוכן נוצר בהצלחה ע"י AI!' } }));
            }
        } catch (err) {
            console.error(err);
            setAiMessages(prev => ({ ...prev, [field]: { type: 'error', text: 'שגיאה ביצירת תוכן AI' } }));
        } finally {
            setIsAiGenerating(prev => ({ ...prev, [field]: false }));
        }
    };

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

    // Auto-save draft on every change
    useEffect(() => {
        if (business) return; // Don't auto-save when editing existing business
        if (isAdmin) return; // Don't auto-save for admin forms
        
        localStorage.setItem('businessFormDraft', JSON.stringify(formData));
        setLastSaved(new Date());
    }, [formData, business, isAdmin]);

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
                // אם זו הקטגוריה הראשונה שנבחרת, נגדיר אותה כראשית אוטומטית
                if (field === 'categories' && currentSelection.length === 1) {
                    handleChange('main_category', value);
                }
            }
        } else {
            currentSelection = currentSelection.filter(item => item !== value);
            if (field === 'locations') {
                // When a city is de-selected, remove all addresses associated with that city
                const updatedAddresses = (formData.addresses || []).filter(addr => addr.city !== value);
                handleChange('addresses', updatedAddresses);
            }
            // אם הסרנו את הקטגוריה הראשית, נגדיר את הראשונה ברשימה כחדשה (או ריק)
            if (field === 'categories' && formData.main_category === value) {
                handleChange('main_category', currentSelection.length > 0 ? currentSelection[0] : '');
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
        const urlToRemove = formData.image_urls[indexToRemove];
        handleChange('image_urls', formData.image_urls.filter((_, index) => index !== indexToRemove));
        // Remove from hidden list if was hidden
        handleChange('hidden_image_urls', (formData.hidden_image_urls || []).filter(u => u !== urlToRemove));
    };

    const toggleImageVisibility = (url) => {
        const hidden = formData.hidden_image_urls || [];
        if (hidden.includes(url)) {
            handleChange('hidden_image_urls', hidden.filter(u => u !== url));
        } else {
            handleChange('hidden_image_urls', [...hidden, url]);
        }
    };

    const handlePdfUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        if (!file.type.includes('pdf')) {
            setError('ניתן להעלות רק קבצי PDF');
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

    const togglePdfVisibility = (index) => {
        const newPdfs = [...formData.pdf_files];
        newPdfs[index] = { ...newPdfs[index], hidden: !newPdfs[index].hidden };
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

        // בדיקת הסכמה לתנאים (רק עסק חדש)
        if (!business && !privacyConsent) {
            setError('יש לאשר את מדיניות הפרטיות לפני שמירת העסק.');
            setIsLoading(false);
            return;
        }

        // בדיקת כפילות שם עסק
        try {
            const existingBusinesses = await base44.entities.Business.list();
            const duplicate = existingBusinesses.find(b => {
                if (business && b.id === business.id) return false; // אל תסמן את עצמו ככפול בעת עריכה
                if (draftBusinessId && b.id === draftBusinessId) return false; // הטיוטה שנוצרה אוטומטית בשדה השם
                if (b.is_draft) return false; // טיוטות אוטומטיות לא נחשבות ככפולות
                return b.name.trim().toLowerCase() === formData.name.trim().toLowerCase();
            });
            if (duplicate) {
                setError(`עסק בשם "${formData.name}" כבר קיים במערכת. אנא בחר שם אחר או צור קשר אם מדובר בטעות.`);
                setActiveTab("general");
                setIsLoading(false);
                return;
            }
        } catch (err) {
            console.error("Failed to check duplicate business name", err);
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
                expiryDate.setDate(expiryDate.getDate() + (formData.temporary_image_expiry_days || 7));
                return expiryDate.toISOString();
            })() : null
        };

        try {
            if (business) {
                // אם העסק כבר פעיל וזה לא מנהל - השינויים נשמרים בהמתנה לאישור
                if (business.is_active && !isAdmin) {
                    const updatedBusiness = await base44.functions.invoke('updateOwnBusiness', {
                        businessId: business.id,
                        data: { 
                            has_pending_changes: true,
                            pending_changes: JSON.stringify(finalData)
                        }
                    });

                    const updateBody = `
                        <div dir="rtl">
                            <h3>עסק מאושר עודכן על ידי בעל העסק וממתין לאישור השינויים</h3>
                            <p><strong>שם העסק:</strong> ${business.name}</p>
                            <p><strong>בעל העסק:</strong> ${business.created_by}</p>
                            <p>השינויים שמורים ומחכים לאישור. העסק ימשיך להיות מפורסם עם הפרטים הקיימים עד לאישור.</p>
                        </div>
                    `;
                    const { getAdminNotificationEmails } = await import('@/lib/adminRecipients');
                    const adminEmailsList = await getAdminNotificationEmails();
                    for (const adminEmail of adminEmailsList) {
                        await base44.integrations.Core.SendEmail({
                            to: adminEmail,
                            subject: `עסק מאושר עודכן וממתין לאישור: ${business.name}`,
                            body: updateBody,
                            from_name: 'מערכת פרסום המונים'
                        }).catch(err => console.error(`Failed to notify ${adminEmail}:`, err));
                    }

                    // במקום לסגור ישר, נפתח דיאלוג אישור
                    setSavedBusinessData(updatedBusiness);
                    setShowPendingApprovalDialog(true);
                } else {
                    // עסק לא פעיל או עריכת מנהל - עדכון ישיר
                    const updatePayload = { ...finalData };
                    
                    // אם זה מנהל, ננקה את דגלי ההמתנה לאישור (כי המנהל מאשר בעצם את השינויים)
                    if (isAdmin) {
                        updatePayload.has_pending_changes = false;
                        updatePayload.pending_changes = null;
                    }

                    const savedBusiness = await base44.functions.invoke('updateOwnBusiness', {
                        businessId: business.id,
                        data: updatePayload
                    });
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
    
    const handleNameBlur = async (name) => {
        if (business || isAdmin || draftNotificationSent || !name || name.trim().length < 2) return;
        setDraftNotificationSent(true);
        try {
            let userEmail = 'לא ידוע';
            try { const u = await base44.auth.me(); userEmail = u?.email || 'לא ידוע'; } catch (_) {}
            const createdDraft = await base44.entities.Business.create({ name: name.trim(), is_active: false, is_draft: true, draft_started_at: new Date().toISOString(), owner_email: userEmail, current_month_recipients_count: 0, total_recipients_sent: 0, recipients_history: [], pending_recipients_to_send: [] }).catch(() => null);
            if (createdDraft?.id) setDraftBusinessId(createdDraft.id);
            const { getAdminNotificationEmails } = await import('@/lib/adminRecipients');
            const admins = await getAdminNotificationEmails();
            const body = `<div dir="rtl"><h3>🖊️ משתמש פתח טיוטת עסק חדש</h3><p><strong>שם עסק:</strong> ${name.trim()}</p><p><strong>מייל:</strong> ${userEmail}</p><p><strong>זמן:</strong> ${new Date().toLocaleString('he-IL')}</p><hr/><p style="color:#f59e0b;font-weight:bold;">⚠️ הטופס עדיין פתוח — המשתמש טרם לחץ שמור.</p><p style="color:#64748b;font-size:13px;">ניתן לעקוב בלוח הניהול תחת "טיוטות פעילות".</p></div>`;
            for (const a of admins) { await base44.integrations.Core.SendEmail({ to: a, subject: `🖊️ טיוטה חדשה: "${name.trim()}" (${userEmail})`, body, from_name: 'מערכת פרסום המונים' }).catch(() => {}); }
        } catch (_) {}
    };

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
        <div dir="rtl" className="w-full text-right">
            {/* Header / Info Section */}
            {!business && (
                <>
                    {/* Progress Indicator */}
                    <div className="mt-4 bg-slate-50 border border-slate-100 rounded-xl p-4 mb-6">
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
                        {lastSaved && (
                            <p className="text-xs text-green-600 mt-3 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" />
                                הטופס נשמר אוטומטית ב-{lastSaved.toLocaleTimeString('he-IL')}
                            </p>
                        )}
                    </div>

                    {/* Mobile Steps Indicator */}
                    <div className="md:hidden mb-6 flex gap-2 justify-between">
                        {['general', 'location', 'media', 'contact'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`flex-1 py-2 px-2 text-xs font-bold rounded-lg transition-all ${
                                    activeTab === tab
                                        ? 'bg-teal-600 text-white shadow-md'
                                        : 'bg-slate-100 text-slate-600'
                                }`}
                            >
                                {tab === 'general' && '1️⃣'}
                                {tab === 'location' && '2️⃣'}
                                {tab === 'media' && '3️⃣'}
                                {tab === 'contact' && '4️⃣'}
                            </button>
                        ))}
                    </div>
                </>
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
            
            {!business && !submitButtonText && (
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">הוספת עסק חדש</h2>
                    <p className="text-gray-600">לאחר שליחת הטופס, העסק יישלח לאישור המנהל ויופיע באתר לאחר מכן.</p>
                </div>
            )}
            
            <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-6 items-start h-full text-right" dir="rtl">
                {/* Sidebar Navigation */}
                <div className="w-full md:w-64 flex-shrink-0 bg-white md:bg-transparent rounded-xl md:sticky md:top-20 z-10">
                    <div className="hidden md:block">
                        <Accordion type="multiple" defaultValue={["general"]} className="w-full bg-white border border-slate-200 rounded-xl p-2">
                            <AccordionItem value="general" className="border-none">
                                <AccordionTrigger className="hover:no-underline hover:bg-slate-50 px-3 py-2 rounded-lg data-[state=open]:bg-teal-50 data-[state=open]:text-teal-700">
                                    <div className="flex items-center gap-2">
                                        <Building2 className="w-4 h-4" />
                                        <span className="text-base font-bold">פרטים כלליים</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-1 pb-0">
                                    <div className="space-y-1 pr-2">
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("general");
                                                document.getElementById('name')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.name ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            שם העסק
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("general");
                                                document.getElementById('description')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.description ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            תיאור קצר
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("general");
                                                document.querySelector('.ql-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.detailed_description ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            תיאור מפורט
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("general");
                                                document.querySelector('[placeholder="חיפוש קטגוריה..."]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.categories?.length > 0 ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            קטגוריות
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("general");
                                                document.querySelector('[placeholder="איך שמעת עלינו?"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.referral_source ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            מקור הגעה
                                        </button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                            
                            <AccordionItem value="location" className="border-none">
                                <AccordionTrigger className="hover:no-underline hover:bg-slate-50 px-3 py-2 rounded-lg data-[state=open]:bg-teal-50 data-[state=open]:text-teal-700">
                                    <div className="flex items-center gap-2">
                                        <MapPinned className="w-4 h-4" />
                                        <span className="text-base font-bold">מיקום וכתובת</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-1 pb-0">
                                    <div className="space-y-1 pr-2">
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("location");
                                                setTimeout(() => {
                                                    document.querySelector('[placeholder="חפש עיר או אזור..."]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                }, 100);
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.locations?.length > 0 ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            אזורי פעילות וערים
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("location");
                                                setTimeout(() => {
                                                    const addressCard = document.querySelector('[placeholder="בחר עיר"]')?.closest('.border.rounded-lg');
                                                    addressCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                }, 100);
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.addresses?.some(a => a.street) ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            כתובות פיזיות
                                        </button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                            
                            <AccordionItem value="media" className="border-none">
                                <AccordionTrigger className="hover:no-underline hover:bg-slate-50 px-3 py-2 rounded-lg data-[state=open]:bg-teal-50 data-[state=open]:text-teal-700">
                                    <div className="flex items-center gap-2">
                                        <FileImage className="w-4 h-4" />
                                        <span className="text-base font-bold">מדיה וקבצים</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-1 pb-0">
                                    <div className="space-y-1 pr-2">
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("media");
                                                setTimeout(() => {
                                                    const imagesCard = document.querySelector('.grid.grid-cols-2.md\\:grid-cols-4');
                                                    imagesCard?.closest('.rounded-2xl')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                                }, 100);
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.image_urls?.length > 0 ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            תמונות העסק
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("media");
                                                setTimeout(() => {
                                                    const pdfSection = Array.from(document.querySelectorAll('.rounded-2xl')).find(el => 
                                                        el.textContent.includes('קבצי PDF')
                                                    );
                                                    pdfSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                }, 100);
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.pdf_files?.length > 0 ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            קבצי PDF
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("media");
                                                setTimeout(() => {
                                                    const tempImageSection = Array.from(document.querySelectorAll('.rounded-2xl')).find(el => 
                                                        el.textContent.includes('תמונה זמנית למבצעים')
                                                    );
                                                    tempImageSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                }, 100);
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.temporary_image_url ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            תמונה זמנית למבצע
                                        </button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                            
                            <AccordionItem value="contact" className="border-none">
                                <AccordionTrigger className="hover:no-underline hover:bg-slate-50 px-3 py-2 rounded-lg data-[state=open]:bg-teal-50 data-[state=open]:text-teal-700">
                                    <div className="flex items-center gap-2">
                                        <Contact className="w-4 h-4" />
                                        <span className="text-base font-bold">יצירת קשר</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-1 pb-0">
                                    <div className="space-y-1 pr-2">
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("contact");
                                                setTimeout(() => {
                                                    document.querySelector('[placeholder="050-1234567"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                }, 100);
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.phone_numbers?.some(p => p.number) ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            מספרי טלפון
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("contact");
                                                setTimeout(() => {
                                                    document.getElementById('website_url')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                }, 100);
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.website_url ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            אתר אינטרנט
                                        </button>
                                        <button 
                                            type="button"
                                            onClick={() => {
                                                setActiveTab("contact");
                                                setTimeout(() => {
                                                    document.getElementById('accept_contact')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                }, 100);
                                            }}
                                            className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2"
                                        >
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.accept_contact_from_website ? 'bg-green-500' : 'bg-slate-300'}`} />
                                            קבלת פניות מהאתר
                                        </button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    </div>


                </div>

                {/* Main Content Area */}
                <div className="flex-1 w-full space-y-6">
                    <Tabs value={activeTab} className="w-full">
                        {/* Tab 1: General Info */}
                        <TabsContent value="general" className="mt-0 space-y-6">
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">פרטי העסק הבסיסיים</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">שם העסק, תיאור וקטגוריות</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2 flex-row-reverse">
                                            {formData.name && <CheckCircle className="w-4 h-4 text-green-500" />}
                                            <Label htmlFor="name" className="text-base md:text-2xl font-bold text-slate-800">שם העסק <span className="text-red-500">*</span></Label>
                                        </div>
                                        <Input id="name" value={formData.name} onChange={e => handleChange('name', e.target.value)} onBlur={e => handleNameBlur(e.target.value)} placeholder="לדוגמא: פרסום המונים" className="text-sm md:text-xl text-right" dir="rtl" />
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 text-xs text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                                                onClick={() => handleAiGenerate('description')}
                                                disabled={isAiGenerating['description']}
                                            >
                                                {isAiGenerating['description'] ? <Loader2 className="w-3 h-3 animate-spin ml-1" /> : <Sparkles className="w-3 h-3 ml-1" />}
                                               AI נסח עבורי עם
                                            </Button>
                                            <Label htmlFor="description" className="text-base md:text-2xl font-bold text-slate-800">תיאור קצר (יוצג בכרטיס)</Label>
                                        </div>
                                        <Textarea id="description" value={formData.description} onChange={e => handleChange('description', e.target.value)} placeholder="תיאור קצר ומושך..." rows={2} className="text-sm md:text-2xl text-right" dir="rtl" />
                                        {aiMessages['description'] && (
                                            <div dir="rtl" className={`mt-2 p-3 rounded-lg text-sm flex items-start gap-2 text-right ${
                                                aiMessages['description'].type === 'error' 
                                                    ? 'bg-red-50 border border-red-200 text-red-700' 
                                                    : 'bg-green-50 border border-green-200 text-green-700'
                                            }`}>
                                                {aiMessages['description'].type === 'error' 
                                                    ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                                    : <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                                }
                                                <span className="flex-1">{aiMessages['description'].text}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 text-xs text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                                                onClick={() => handleAiGenerate('detailed_description')}
                                                disabled={isAiGenerating['detailed_description']}
                                            >
                                                {isAiGenerating['detailed_description'] ? <Loader2 className="w-3 h-3 animate-spin ml-1" /> : <Sparkles className="w-3 h-3 ml-1" />}
                                               AI כתוב תיאור מלא עם
                                            </Button>
                                            <Label className="text-base md:text-2xl font-bold text-slate-800">תיאור מפורט על העסק</Label>
                                        </div>
                                        <div className="border rounded-md" dir="rtl" translate="no">
                                            <ReactQuill
                                                theme="snow"
                                                value={formData.detailed_description}
                                                onChange={(value) => handleChange('detailed_description', value)}
                                                modules={quillModules}
                                                formats={quillFormats}
                                                placeholder="הוסף מידע מפורט על העסק..."
                                                                                                 style={{ minHeight: '200px', textAlign: 'right', direction: 'rtl' }}
                                                className="[direction:rtl] [&_.ql-container]:text-right [&_.ql-editor]:text-right"
                                            />
                                        </div>
                                        {aiMessages['detailed_description'] && (
                                            <div dir="rtl" className={`mt-2 p-3 rounded-lg text-sm flex items-start gap-2 text-right ${
                                                aiMessages['detailed_description'].type === 'error' 
                                                    ? 'bg-red-50 border border-red-200 text-red-700' 
                                                    : 'bg-green-50 border border-green-200 text-green-700'
                                            }`}>
                                                {aiMessages['detailed_description'].type === 'error' 
                                                    ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                                    : <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                                }
                                                <span className="flex-1">{aiMessages['detailed_description'].text}</span>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">קטגוריות</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">בחר את תחומי הפעילות של העסק</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="relative">
                                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <Input
                                            placeholder="חיפוש קטגוריה..."
                                            value={categorySearch}
                                            onChange={e => setCategorySearch(e.target.value)}
                                            className="pr-10 text-sm md:text-2xl text-right"
                                            dir="rtl"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 border rounded-md max-h-48 overflow-y-auto bg-slate-50" dir="rtl">
                                        {availableCategories.filter(item => item.toLowerCase().includes(categorySearch.toLowerCase())).map(item => (
                                            <div key={item} className="flex items-center space-x-2 space-x-reverse bg-white p-2 rounded border border-slate-100">
                                                <Label htmlFor={`categories-${item}`} className="text-sm cursor-pointer w-full">{item}</Label>
                                                <Checkbox 
                                                    id={`categories-${item}`}
                                                    checked={(formData.categories || []).includes(item)}
                                                    onCheckedChange={(checked) => handleMultiSelectToggle('categories', item, checked)}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex gap-2 items-center flex-row-reverse">
                                        <Button 
                                            type="button" 
                                            variant="outline" 
                                            onClick={() => handleAddNewItem('קטגוריה', newCategoryName, setNewCategoryName, () => availableCategories, setAvailableCategories, (name, checked) => handleMultiSelectToggle('categories', name, checked))}
                                        >
                                            <Plus className="w-4 h-4" />
                                        </Button>
                                        <Input 
                                            placeholder="הוסף קטגוריה חדשה..."
                                            value={newCategoryName}
                                            onChange={e => setNewCategoryName(e.target.value)}
                                            className="max-w-xs text-sm md:text-2xl text-right"
                                            dir="rtl"
                                        />
                                    </div>

                                    {/* Selected Categories Display */}
                                    {formData.categories && formData.categories.length > 0 && (
                                        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 mt-4" dir="rtl">
                                            <div className="flex flex-col gap-2 mb-4">
                                                <Label className="text-sm font-bold text-slate-800 block flex items-center gap-2">
                                                    <Tag className="w-4 h-4 text-teal-600" />
                                                    קטגוריות שנבחרו ({formData.categories.length})
                                                </Label>
                                                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 leading-relaxed">
                                                    <strong>שים לב:</strong> עליך לסמן בכוכב <Star className="w-3 h-3 inline text-amber-500 fill-amber-500" /> את הקטגוריה הראשית.
                                                    <br />
                                                    הקטגוריה הראשית היא היחידה שתופיע בכרטיס העסק. שאר הקטגוריות יופיעו רק בתוך דף העסק המלא.
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {formData.categories.map((category, index) => {
                                                    const isMain = formData.main_category === category;
                                                    return (
                                                        <Badge
                                                            key={index}
                                                            variant="outline"
                                                            className={`pl-1 pr-3 py-1.5 text-sm font-medium rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
                                                                isMain 
                                                                    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 shadow-sm' 
                                                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                                            }`}
                                                            onClick={() => handleChange('main_category', category)}
                                                        >
                                                            {isMain ? (
                                                                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                                            ) : (
                                                                <Star className="w-3.5 h-3.5 text-slate-300 hover:text-amber-400 transition-colors" />
                                                            )}
                                                            {category}
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleMultiSelectToggle('categories', category, false);
                                                                }}
                                                                className={`w-5 h-5 rounded-full flex items-center justify-center mr-1 transition-colors ${
                                                                    isMain ? 'hover:bg-amber-200/50 text-amber-700' : 'hover:bg-slate-200 text-slate-500'
                                                                }`}
                                                            >
                                                                <X className="w-3 h-3" />
                                                            </button>
                                                        </Badge>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">מקור הגעה (אופציונלי)</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <Textarea
                                        placeholder="איך שמעת עלינו?"
                                        value={formData.referral_source || ''}
                                        onChange={(e) => handleChange('referral_source', e.target.value)}
                                        rows={2}
                                        className="text-2xl text-right"
                                        dir="rtl"
                                    />
                                </CardContent>
                            </Card>
                            
                            <div className="flex justify-start">
                                <Button type="button" onClick={() => setActiveTab("location")} className="bg-teal-600 hover:bg-teal-700 text-white text-lg md:text-xl px-6 py-3 h-auto">
                                    המשך למיקום <ArrowDown className="w-4 h-4 mr-2 rotate-90" />
                                </Button>
                            </div>
                        </TabsContent>

                        {/* Tab 2: Location */}
                        <TabsContent value="location" className="mt-0 space-y-6">
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">אזורי פעילות וערים</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">בחר היכן העסק פועל</CardDescription>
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
                                            if (updatedAddresses.length !== (formData.addresses || []).length) {
                                                handleChange('addresses', updatedAddresses);
                                            }
                                        }}
                                    />
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">כתובות פיזיות</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">הוסף כתובת מדויקת (רחוב ומספר) עבור הערים שנבחרו</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {(!formData.locations || formData.locations.length === 0) && (
                                        <div className="bg-pink-50 border border-pink-300 rounded-lg p-3 text-sm text-pink-800">
                                            💡 בחר תחילה עיר או מיקום בשדה למעלה
                                        </div>
                                    )}
                                    
                                    {formData.locations && formData.locations.length > 0 && (
                                        <>
                                            {formData.locations.every(loc => REGIONS.includes(loc)) && (
                                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
                                                    <p>💡 ניתן להוסיף כתובות רק עבור ערים ספציפיות, לא אזורים כלליים.</p>
                                                </div>
                                            )}
                                            
                                            {formData.addresses && formData.addresses.length > 0 && (
                                                <div className="space-y-3">
                                                    {formData.addresses.map((address, index) => (
                                                        <div key={index} className="border rounded-lg p-4 bg-gray-50 flex flex-col md:flex-row gap-4 items-start md:items-center">
                                                            <div className="flex-1 w-full md:w-auto">
                                                                <Label className="text-sm md:text-xl font-semibold text-gray-700">עיר</Label>
                                                                <Select 
                                                                    value={address.city} 
                                                                    onValueChange={(value) => handleAddressChange(index, 'city', value)}
                                                                >
                                                                    <SelectTrigger className="bg-white text-sm md:text-xl">
                                                                        <SelectValue placeholder="בחר עיר" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {formData.locations.filter(loc => !REGIONS.includes(loc)).map((city) => (
                                                                            <SelectItem key={city} value={city}>{city}</SelectItem>
                                                                        ))}
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                            <div className="flex-[2] w-full md:w-auto">
                                                                <Label className="text-sm md:text-xl font-semibold text-gray-700">רחוב</Label>
                                                                <StreetAutocomplete
                                                                    cityName={address.city}
                                                                    value={address.street || ''}
                                                                    onChange={(street) => handleAddressChange(index, 'street', street)}
                                                                    placeholder="שם רחוב" className="text-sm md:text-xl"
                                                                />
                                                            </div>
                                                            <div className="w-full md:w-24">
                                                                <Label className="text-sm md:text-xl font-semibold text-gray-700">מספר</Label>
                                                                <Input 
                                                                    placeholder="מס'"
                                                                                                                        value={address.number || ''}
                                                                                                                        onChange={(e) => handleAddressChange(index, 'number', e.target.value)}
                                                                                                                        className="bg-white text-sm md:text-xl"
                                                                    dir="rtl"
                                                                />
                                                            </div>
                                                            <Button 
                                                                type="button" 
                                                                variant="ghost" 
                                                                size="icon"
                                                                onClick={() => removeAddress(index)}
                                                                className="text-red-500 hover:text-red-700 mt-4 md:mt-0"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            
                                            {formData.locations.some(loc => !REGIONS.includes(loc)) && (
                                                <Button type="button" variant="outline" size="sm" onClick={addAddress} className="w-full border-dashed">
                                                    <Plus className="w-4 h-4 ml-2" />
                                                    הוסף כתובת חדשה
                                                </Button>
                                            )}
                                        </>
                                    )}
                                </CardContent>
                            </Card>
                            
                            <div className="flex justify-between">
                                <Button type="button" onClick={() => setActiveTab("media")} className="bg-teal-600 hover:bg-teal-700 text-white text-lg md:text-xl px-6 py-3 h-auto">
                                    המשך למדיה <ArrowDown className="w-4 h-4 mr-2 rotate-90" />
                                </Button>
                                <Button type="button" variant="outline" onClick={() => setActiveTab("general")} className="text-lg md:text-xl px-6 py-3 h-auto">
                                    חזור
                                </Button>
                            </div>
                        </TabsContent>

                        {/* Tab 3: Media */}
                        <TabsContent value="media" className="mt-0 space-y-6">
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-xl mb-4 text-right" dir="rtl">
                                        <span className="text-amber-500 text-xl mt-0.5 flex-shrink-0">⚠️</span>
                                        <div>
                                            <p className="font-bold text-amber-800 text-base mb-1">שימו לב — אתר לקהילה החרדית</p>
                                                <p className="text-amber-700 text-base leading-relaxed">
                                               בהתאם לערכי המשתמשים, <strong>אין לפרסם תמונות שמופיעות בהן נשים, או ילדות מעל גיל 3.</strong> תמונות כאלו גם יגרמו לחסימת האתר ברשתות המסוננות, נאלץ להסיר תמונות אלו. אנא הקפידו על כך.
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="text-purple-600 border-purple-200 hover:bg-purple-50"
                                            onClick={handleGenerateLogo}
                                            disabled={isGeneratingLogo}
                                        >
                                            {isGeneratingLogo ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <Sparkles className="w-4 h-4 ml-2" />}
                                            צור לוגו עם AI
                                        </Button>
                                        <div className="text-right">
                                            <CardTitle className="text-lg md:text-3xl font-bold">תמונות העסק</CardTitle>
                                            <CardDescription className="text-sm md:text-lg">.העלה תמונות איכותיות. התמונה הראשונה היא הראשית</CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                   {isUploading && (
                                       <div className="flex flex-col items-center justify-center gap-3 bg-teal-50 border-2 border-teal-300 rounded-xl p-6 mb-4 text-center">
                                           <Loader2 className="w-10 h-10 text-teal-600 animate-spin" />
                                           <p className="text-teal-800 font-bold text-base">מעלה את התמונה לשרת...</p>
                                           <p className="text-teal-600 text-sm">זה עשוי לקחת מספר שניות — נא להמתין ולא לסגור את הדף</p>
                                       </div>
                                   )}
                                   <div
                                       className={`grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 rounded-lg transition-colors ${dragOverImages ? 'outline-dashed outline-2 outline-teal-400 bg-teal-50/30 p-1' : ''}`}
                                        onDragOver={(e) => { e.preventDefault(); setDragOverImages(true); }}
                                        onDragEnter={(e) => { e.preventDefault(); setDragOverImages(true); }}
                                        onDragLeave={() => setDragOverImages(false)}
                                        onDrop={handleImagesDropFromTemp}
                                    >
                                       {(formData.image_urls || []).map((url, index) => {
                                           const isHidden = (formData.hidden_image_urls || []).includes(url);
                                           return (
                                           <div key={index} className={`relative group aspect-square rounded-lg overflow-hidden border-2 ${isHidden ? 'border-orange-400 opacity-60' : 'border-slate-200'}`}>
                                               <img src={url} alt={`Business ${index}`} className="w-full h-full object-cover cursor-zoom-in" onClick={() => setLightboxUrl(url)} />
                                               <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 flex-wrap p-1">
                                                                   <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => moveImageUp(index)} disabled={index === 0}><ArrowUp className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">הזז שמאלה</TooltipContent></Tooltip>
                                                                   <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => setLightboxUrl(url)}><ZoomIn className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">תצוגה מלאה</TooltipContent></Tooltip>
                                                                   <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => handleDownload(url, `image-${index + 1}.jpg`)}><Download className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">הורד תמונה</TooltipContent></Tooltip>
                                                                   <Tooltip><TooltipTrigger asChild>
                                                                   <Button
                                                                       type="button" size="icon"
                                                                       className={`h-7 w-7 ${isHidden ? 'bg-orange-500 hover:bg-orange-600 text-white' : 'bg-white hover:bg-slate-100 text-slate-700'}`}
                                                                       onClick={() => toggleImageVisibility(url)}
                                                                   >
                                                                       {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                                                   </Button>
                                                                   </TooltipTrigger><TooltipContent side="bottom">{isHidden ? 'הצג בדף העסק' : 'הסתר מדף העסק'}</TooltipContent></Tooltip>
                                                                   <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="destructive" className="h-7 w-7" onClick={() => handleRemoveImage(index)}><Trash2 className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">מחק תמונה</TooltipContent></Tooltip>
                                                               </div>
                                               <div className="absolute top-1 right-1 bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
                                                   {index === 0 ? 'ראשי' : index + 1}
                                               </div>
                                               {isHidden && (
                                                   <div className="absolute bottom-1 right-1 bg-orange-500 text-white text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1">
                                                       <EyeOff className="w-2.5 h-2.5" /> מוסתר
                                                   </div>
                                               )}
                                           </div>
                                           );
                                       })}
                                        <Label className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                                            <Upload className="w-8 h-8 text-slate-400 mb-2" />
                                            <span className="text-sm text-slate-500">{isUploading ? 'מעלה...' : 'הוסף תמונה'}</span>
                                            <Input type="file" multiple accept="image/*" className="hidden" onChange={handleImageUpload} disabled={isUploading} />
                                        </Label>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold text-right" dir="rtl">קבצי PDF (מודעת פרסום/קטלוגים)</CardTitle>
                                    <CardDescription className="text-sm md:text-lg text-right" dir="rtl">עד 3 קבצים</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div
                                        onDragOver={(e) => { e.preventDefault(); setDragOverPdf(true); }}
                                        onDragEnter={(e) => { e.preventDefault(); setDragOverPdf(true); }}
                                        onDragLeave={() => setDragOverPdf(false)}
                                        onDrop={handlePdfDropFromTemp}
                                        className={`space-y-2 rounded-lg transition-colors ${dragOverPdf ? 'outline-dashed outline-2 outline-blue-400 bg-blue-50/50 p-1' : ''}`}
                                    >
                                    {(formData.pdf_files || []).map((pdf, index) => (
                                       <div
                                           key={index}
                                           draggable="true"
                                           onDragStart={(e) => handlePdfDragToTemp(e, pdf.url)}
                                           onMouseDown={(e) => { e.currentTarget.setAttribute('draggable', 'true'); }}
                                           className={`flex items-center gap-3 p-3 rounded border flex-row-reverse cursor-grab active:cursor-grabbing ${pdf.hidden ? 'bg-orange-50 border-orange-200 opacity-70' : 'bg-blue-50 border-blue-100'}`}
                                       >
                                            <div className="flex-1 text-right" onMouseDown={(e) => e.stopPropagation()}>
                                               <Input 
                                                   value={pdf.name} 
                                                   onChange={(e) => handlePdfNameChange(index, e.target.value)}
                                                   placeholder="שם לקובץ (חובה)"
                                                                                                       className="bg-white h-8 text-sm md:text-xl"
                                                   dir="rtl"
                                                   onMouseDown={(e) => e.stopPropagation()}
                                               />
                                                <div className="flex items-center gap-2 mt-1">
                                                    <p className="text-xs text-slate-500 truncate">{pdf.original_filename}</p>
                                                    {pdf.hidden && <span className="text-xs text-orange-600 font-medium flex items-center gap-0.5"><EyeOff className="w-3 h-3" /> מוסתר</span>}
                                                </div>
                                            </div>
                                            <FileText className={`w-8 h-8 flex-shrink-0 ${pdf.hidden ? 'text-orange-400' : 'text-blue-500'}`} />
                                            <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" onClick={() => setPdfPreviewUrl(pdf.url)} className="text-blue-600 hover:text-blue-800"><Eye className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="top">צפה בקובץ</TooltipContent></Tooltip>
                                            <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" onClick={() => handleDownload(pdf.url, pdf.name || pdf.original_filename || 'file.pdf')} className="text-teal-600 hover:text-teal-800"><Download className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="top">הורד קובץ</TooltipContent></Tooltip>
                                            <Tooltip><TooltipTrigger asChild>
                                            <Button
                                                type="button" variant="ghost" size="icon"
                                                onClick={() => togglePdfVisibility(index)}
                                                className={pdf.hidden ? 'text-orange-500 hover:text-orange-700' : 'text-slate-400 hover:text-slate-600'}
                                            >
                                                {pdf.hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </Button>
                                            </TooltipTrigger><TooltipContent side="top">{pdf.hidden ? 'הצג בדף העסק' : 'הסתר מדף העסק'}</TooltipContent></Tooltip>
                                            <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" onClick={() => handleRemovePdf(index)} className="text-red-500"><Trash2 className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="top">מחק קובץ</TooltipContent></Tooltip>
                                        </div>
                                    ))}
                                    </div>
                                    {(formData.pdf_files || []).length < 3 && (
                                        <div className="flex justify-center">
                                            {isUploading ? (
                                                <div className="flex flex-col items-center gap-2 bg-blue-50 border-2 border-blue-300 rounded-xl px-6 py-4 text-center">
                                                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                                                    <p className="text-blue-800 font-bold text-sm">מעלה את הקובץ לשרת...</p>
                                                    <p className="text-blue-600 text-xs">נא להמתין ולא לסגור את הדף</p>
                                                </div>
                                            ) : (
                                            <Label className="cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-9 px-4 py-2">
                                                <Upload className="w-4 h-4 ml-2" /> העלה PDF
                                                <Input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} disabled={isUploading} />
                                            </Label>
                                            )}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                 <CardHeader>
                                     <CardTitle className="text-lg md:text-3xl font-bold">תמונה זמנית למבצע/ הודעה או מכירה מיוחדת</CardTitle>
                                     <CardDescription className="text-sm md:text-lg">מיועד למבצעים, הנחות או הודעות מיוחדות בלבד. הקובץ יוצג בכפתור בולט בדף העסק, וישלח לנרשמי הניוזלטר של פרסום המונים. מוסר אוטומטית בתום הזמן שתבחר.</CardDescription>
                                 </CardHeader>
                                <CardContent>
                                    {formData.temporary_image_url ? (
                                        <div className="space-y-3">
                                            <div
                                                className="relative group aspect-video rounded-lg overflow-hidden border border-slate-200 cursor-grab active:cursor-grabbing"
                                                draggable
                                                onDragStart={handleTempDragToPdf}
                                                title="גרור לאזור תמונות העסק או לאזור קבצי PDF"
                                            >
                                                {formData.temporary_image_url.includes('.pdf') ? (
                                                    <div className="w-full h-full bg-blue-50 flex flex-col items-center justify-center gap-2">
                                                        <FileText className="w-16 h-16 text-blue-400" />
                                                        <span className="text-sm text-blue-600 font-medium">קובץ PDF</span>
                                                    </div>
                                                ) : (
                                                    <img src={formData.temporary_image_url} alt="Temporary promotion" className="w-full h-full object-cover cursor-zoom-in" onClick={() => setLightboxUrl(formData.temporary_image_url)} />
                                                )}
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 flex-wrap p-2">
                                                    {!formData.temporary_image_url.includes('.pdf') && (
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" onClick={() => setLightboxUrl(formData.temporary_image_url)}><ZoomIn className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="bottom">תצוגה מלאה</TooltipContent></Tooltip>
                                                    )}
                                                    {formData.temporary_image_url.includes('.pdf') && (
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" onClick={() => setPdfPreviewUrl(formData.temporary_image_url)}><Eye className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="bottom">צפה בקובץ</TooltipContent></Tooltip>
                                                    )}
                                                    <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" onClick={() => handleDownload(formData.temporary_image_url, 'promo')}><Download className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="bottom">הורד קובץ</TooltipContent></Tooltip>
                                                    <Tooltip><TooltipTrigger asChild>
                                                    <Button
                                                        type="button" size="icon"
                                                        className={`${formData.temporary_image_hidden ? 'bg-orange-500 hover:bg-orange-600 text-white' : 'bg-white hover:bg-slate-100 text-slate-700'}`}
                                                        onClick={() => handleChange('temporary_image_hidden', !formData.temporary_image_hidden)}
                                                    >
                                                        {formData.temporary_image_hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                    </Button>
                                                    </TooltipTrigger><TooltipContent side="bottom">{formData.temporary_image_hidden ? 'הצג בדף העסק' : 'הסתר מדף העסק'}</TooltipContent></Tooltip>
                                                    <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="destructive" onClick={() => {
                                                        handleChange('temporary_image_url', null);
                                                        handleChange('temporary_image_expiry_days', 7);
                                                        handleChange('temporary_image_hidden', false);
                                                    }}><Trash2 className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="bottom">הסר תמונה זמנית</TooltipContent></Tooltip>
                                                </div>
                                                <div className="absolute top-2 right-2 bg-orange-500 text-white text-xs px-3 py-1 rounded-full font-bold">
                                                    תמונת מבצע
                                                </div>
                                                {formData.temporary_image_hidden && (
                                                    <div className="absolute bottom-2 right-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
                                                        <EyeOff className="w-3 h-3" /> מוסתר מדף העסק
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                                                <Clock className="w-5 h-5 text-slate-600" />
                                                <Label className="font-medium text-sm">תפוגה בעוד:</Label>
                                                <Select
                                                    value={String(formData.temporary_image_expiry_days)}
                                                    onValueChange={(value) => handleChange('temporary_image_expiry_days', Number(value))}
                                                >
                                                    <SelectTrigger className="w-32 bg-white text-sm md:text-xl">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {[...Array(10)].map((_, i) => (
                                                            <SelectItem key={i + 1} value={String(i + 1)}>
                                                                {i + 1} {i === 0 ? 'יום' : 'ימים'}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <input
                                                id="temp-image-file-input"
                                                type="file"
                                                accept="image/*,application/pdf"
                                                className="hidden"
                                                disabled={isTempImageUploading}
                                                onChange={async (e) => {
                                                    const file = e.target.files[0];
                                                    if (!file) return;
                                                    setIsTempImageUploading(true);
                                                    try {
                                                        const result = await base44.integrations.Core.UploadFile({ file });
                                                        handleChange('temporary_image_url', result.file_url);
                                                        handleChange('temporary_image_expiry_days', 7);
                                                    } catch (err) {
                                                        console.error("Temporary image upload failed", err);
                                                        setError("העלאת תמונה זמנית נכשלה.");
                                                    } finally {
                                                        setIsTempImageUploading(false);
                                                        e.target.value = '';
                                                    }
                                                }}
                                            />
                                            {isTempImageUploading ? (
                                                <div className="aspect-video flex flex-col items-center justify-center gap-3 bg-orange-50 border-2 border-orange-300 rounded-xl text-center">
                                                    <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
                                                    <p className="text-orange-800 font-bold text-base">מעלה את הקובץ לשרת...</p>
                                                    <p className="text-orange-600 text-sm">זה עשוי לקחת מספר שניות — נא להמתין ולא לסגור את הדף</p>
                                                </div>
                                            ) : (
                                             <div
                                                className={`aspect-video flex flex-col items-center justify-center border-2 border-dashed rounded-lg cursor-pointer transition-colors ${dragOverTemp ? 'border-orange-500 bg-orange-100' : 'border-orange-300 bg-orange-50/50 hover:bg-orange-100/50'}`}
                                                onClick={() => document.getElementById('temp-image-file-input').click()}
                                                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragOverTemp(true); }}
                                                onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setDragOverTemp(true); }}
                                                onDragLeave={(e) => { e.stopPropagation(); setDragOverTemp(false); }}
                                                onDrop={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    setDragOverTemp(false);
                                                    const pdfUrl = e.dataTransfer.getData('pdfUrl') || e.dataTransfer.getData('text/plain');
                                                    if (pdfUrl) {
                                                        handleChange('temporary_image_url', pdfUrl);
                                                        handleChange('temporary_image_expiry_days', 7);
                                                    }
                                                }}
                                            >
                                                 <Upload className="w-8 h-8 text-orange-500 mb-2" />
                                                 <span className="text-sm text-orange-700 font-medium">הוסף תמונה/מסמך זמני למבצע</span>
                                                 <span className="text-xs text-slate-500 mt-1">העלה קובץ תמונה או מסמך</span>
                                             </div>
                                            )}
                                        </>
                                    )}
                                </CardContent>
                            </Card>

                            <div className="flex justify-between">
                                <Button type="button" onClick={() => setActiveTab("contact")} className="bg-teal-600 hover:bg-teal-700 text-white text-lg md:text-xl px-6 py-3 h-auto">
                                    המשך לפרטי קשר <ArrowDown className="w-4 h-4 mr-2 rotate-90" />
                                </Button>
                                <Button type="button" variant="outline" onClick={() => setActiveTab("location")} className="text-lg md:text-xl px-6 py-3 h-auto">
                                    חזור
                                </Button>
                            </div>
                        </TabsContent>

                        {/* Tab 4: Contact */}
                        <TabsContent value="contact" className="mt-0 space-y-6">
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">יצירת קשר</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">?איך הלקוחות יפנו אליך</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-3">
                                        <Label className="text-base md:text-2xl font-bold text-slate-800">מספרי טלפון</Label>
                                        {(formData.phone_numbers || [{ number: '', has_whatsapp: false }]).map((phone, index) => (
                                            <div key={index} className="flex flex-wrap items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100 flex-row-reverse" dir="rtl">
                                                <div className="flex-1 min-w-[200px]">
                                                    <Input 
                                                        type="tel" 
                                                        value={phone.number} 
                                                        onChange={e => handlePhoneChange(index, 'number', e.target.value)} 
                                                        placeholder="050-1234567"
                                                        className="bg-white text-sm md:text-2xl text-right [direction:ltr]"
                                                    />
                                                </div>
                                                <div className="flex items-center gap-2 flex-row-reverse">
                                                    <Label htmlFor={`whatsapp-${index}`} className="text-sm flex items-center gap-1 cursor-pointer">
                                                        וואטסאפ
                                                        <MessageCircle className="w-3 h-3 text-green-600" />
                                                    </Label>
                                                    <Checkbox 
                                                        id={`whatsapp-${index}`}
                                                        checked={phone.has_whatsapp}
                                                        onCheckedChange={(checked) => handlePhoneChange(index, 'has_whatsapp', checked)}
                                                    />
                                                </div>
                                                {formData.phone_numbers.length > 1 && (
                                                    <Button type="button" variant="ghost" size="icon" onClick={() => removePhone(index)} className="text-red-500">
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                        <Button type="button" variant="outline" size="sm" onClick={addPhone}>
                                            <Plus className="w-4 h-4 ml-2"/> הוסף טלפון
                                        </Button>
                                    </div>

                                    <div className="pt-4 border-t border-slate-100">
                                        <Label htmlFor="website_url" className="text-base md:text-2xl font-bold text-slate-800">אתר אינטרנט של העסק (לא כתובת אימייל)</Label>
                                        <Input id="website_url" value={formData.website_url} onChange={e => handleChange('website_url', e.target.value)} placeholder="www.example.co.il" className="mt-1 text-sm md:text-2xl text-right [direction:ltr]" />
                                    </div>

                                    <div className="pt-4 border-t border-slate-100">
                                        <div className="flex items-start gap-3 p-3 bg-blue-50/50 rounded-lg border border-blue-100 flex-row-reverse">
                                            <div className="text-right">
                                                <Label htmlFor="accept_contact" className="text-base md:text-2xl font-bold text-slate-800 cursor-pointer block">
                                                    קבלת פניות מהאתר
                                                </Label>
                                                <p className="text-sm text-gray-500">
                                                    מאפשר ללקוחות לשלוח הודעה דרך טופס באתר. ההודעה תגיע למייל שלך. המייל שלך נשאר חסוי.
                                                </p>
                                            </div>
                                            <Checkbox 
                                                id="accept_contact"
                                                checked={formData.accept_contact_from_website}
                                                onCheckedChange={(checked) => handleChange('accept_contact_from_website', checked)}
                                                className="mt-1"
                                            />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <div className="flex justify-between">
                                <Button type="button" variant="outline" onClick={() => setActiveTab("media")} className="text-lg md:text-xl px-6 py-3 h-auto">
                                    חזור
                                </Button>
                            </div>
                        </TabsContent>
                    </Tabs>

                    {/* Action Bar - Sticky Bottom on Mobile or just bottom block */}
                    <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-sm border-t border-slate-200 p-4 -mx-4 md:mx-0 md:rounded-xl md:border md:shadow-sm mt-6">
                        {error && (
                            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                {error}
                            </div>
                        )}
                        {successMessage && (
                            <div className="mb-4 bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg text-sm flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                {successMessage}
                            </div>
                        )}
                        
                        {/* Privacy Consent - only for new businesses, only on contact tab */}
                        {!business && activeTab === 'contact' && (
                            <div className="flex items-start gap-3 mb-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
                                <Checkbox
                                    id="business-privacy-consent"
                                    checked={privacyConsent}
                                    onCheckedChange={setPrivacyConsent}
                                    className="mt-0.5 flex-shrink-0"
                                />
                                <label htmlFor="business-privacy-consent" className="text-sm text-slate-600 leading-relaxed cursor-pointer">
                                    קראתי ואני מסכים/ה ל<Link to={createPageUrl("PrivacyPolicy")} className="text-teal-600 underline underline-offset-2 hover:text-teal-700" target="_blank">מדיניות הפרטיות</Link> ול<Link to={createPageUrl("TermsOfService")} className="text-teal-600 underline underline-offset-2 hover:text-teal-700" target="_blank">תקנון האתר</Link>. אני מאשר/ת שמסרתי את הפרטים מרצון חופשי לצורך פרסום העסק בלבד.
                                </label>
                            </div>
                        )}

                        <div className="flex gap-3 items-center justify-end">
                            {onCancel && (
                                <Button type="button" variant="ghost" onClick={onCancel} className="text-lg md:text-xl px-6 py-3 h-auto">
                                    ביטול
                                </Button>
                            )}
                            {!(submitButtonText === 'שמור והמשך לשלב הפרסום' && activeTab !== 'contact') && (
                                <Button 
                                    onClick={handleSubmit} 
                                    disabled={isLoading || isUploading || (!business && !privacyConsent)} 
                                    className="bg-slate-900 hover:bg-slate-800 text-white shadow-lg font-bold px-8 text-lg md:text-xl py-3 h-auto"
                                >
                                    {isLoading ? <Loader2 className="animate-spin w-4 h-4 ml-2" /> : <CheckCircle className="w-4 h-4 ml-2" />}
                                    {submitButtonText || (business ? 'שמור שינויים' : 'שמור והמשך')}
                                </Button>
                            )}
                        </div>
                    </div>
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

            {/* Help Request Dialog */}
            {showHelpRequest && (
                <Dialog open={showHelpRequest} onOpenChange={setShowHelpRequest}>
                    <DialogContent dir="rtl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <PhoneCall className="w-5 h-5 text-teal-600" />
                                בקשה לעזרה טלפונית
                            </DialogTitle>
                            <DialogDescription>
                                השאר פרטים ונחזור אליך בהקדם לעזרה במילוי הטופס
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleHelpRequestSubmit} className="space-y-4 py-4">
                            <div>
                                <Label>שם מלא</Label>
                                <Input 
                                    value={helpRequest.name}
                                    onChange={(e) => setHelpRequest({...helpRequest, name: e.target.value})}
                                    required
                                />
                            </div>
                            <div>
                                <Label>טלפון לחזרה</Label>
                                <Input 
                                    type="tel"
                                    value={helpRequest.phone}
                                    onChange={(e) => setHelpRequest({...helpRequest, phone: e.target.value})}
                                    required
                                />
                            </div>
                            <div>
                                <Label>זמן נוח</Label>
                                <Select
                                    value={helpRequest.timeSlot}
                                    onValueChange={(value) => setHelpRequest({...helpRequest, timeSlot: value})}
                                >
                                    <SelectTrigger className="text-xl">
                                                                                         <SelectValue placeholder="מתי לחזור אליך?" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="10-12">10:00 - 12:00</SelectItem>
                                        <SelectItem value="12-14">12:00 - 14:00</SelectItem>
                                        <SelectItem value="14-16">14:00 - 16:00</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 text-white" disabled={isSubmittingHelp}>
                                {isSubmittingHelp ? <Loader2 className="animate-spin w-4 h-4" /> : 'שלח בקשה'}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            )}
        </div>

        {/* Lightbox - Image Fullscreen */}
        {lightboxUrl && (
            <div
                className="fixed inset-0 z-[9999] bg-black/90 flex items-center justify-center p-4"
                onClick={() => setLightboxUrl(null)}
            >
                <button
                    className="absolute top-4 left-4 text-white bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors"
                    onClick={() => setLightboxUrl(null)}
                >
                    <X className="w-6 h-6" />
                </button>
                <button
                    className="absolute top-4 right-4 text-white bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors"
                    onClick={(e) => { e.stopPropagation(); handleDownload(lightboxUrl, 'image.jpg'); }}
                >
                    <Download className="w-6 h-6" />
                </button>
                <img
                    src={lightboxUrl}
                    alt="תצוגה מלאה"
                    className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                />
            </div>
        )}

        {/* PDF Preview Modal */}
        {pdfPreviewUrl && (
            <div
                className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4"
                onClick={() => setPdfPreviewUrl(null)}
            >
                <div
                    className="bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex items-center justify-between p-3 border-b border-slate-200">
                        <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleDownload(pdfPreviewUrl, 'file.pdf')}>
                                <Download className="w-4 h-4 ml-1" /> הורד
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setPdfPreviewUrl(null)}>
                                <X className="w-4 h-4 ml-1" /> סגור
                            </Button>
                        </div>
                        <span className="text-sm font-medium text-slate-600">תצוגת PDF</span>
                    </div>
                    <iframe
                        src={`https://docs.google.com/gview?url=${encodeURIComponent(pdfPreviewUrl)}&embedded=true`}
                        className="flex-1 w-full rounded-b-xl"
                        title="PDF Preview"
                    />
                </div>
            </div>
        )}

        </TooltipProvider>
    );
}