import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus, Trash2, Upload, ArrowUp, ArrowDown, Search, CheckCircle, MapPin, AlertCircle, Building2, FileText, MapPinned, Tag, Image as ImageIcon, Phone, Globe, HelpCircle, Mail, MessageCircle } from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import CityAutocomplete from './CityAutocomplete';
import StreetAutocomplete from './StreetAutocomplete';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { createPageUrl } from '@/utils';

const REGIONS = ['מרכז', 'גוש דן', 'צפון', 'דרום', 'ארצי', 'איזור ירושלים'];

export default function AdminAddBusinessForm({ onSave, onCancel, freeWithoutEmailsEnabled = false }) {
    const [formData, setFormData] = useState({
        business_owner_email: '',
        name: '',
        description: '',
        detailed_description: '',
        locations: [],
        addresses: [],
        categories: [],
        image_urls: [],
        pdf_files: [],
        website_url: '',
        phone_numbers: [{ number: '', has_whatsapp: false }],
        accept_contact_from_website: false
    });
    const [availableCategories, setAvailableCategories] = useState([]);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState('');
    const [categorySearch, setCategorySearch] = useState('');
    const [initialRecipients, setInitialRecipients] = useState([{ email: '' }]);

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

    useEffect(() => {
        const fetchData = async () => {
            try {
                const cats = await base44.entities.Category.list().catch(() => []);
                setAvailableCategories((cats || []).map(c => c.name).filter(Boolean).sort());
            } catch (err) {
                console.error("Failed to fetch categories:", err);
                setError("שגיאה בטעינת נתונים.");
            }
        };
        fetchData();
    }, []);

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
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

    const handleRecipientChange = (index, value) => {
        const newRecipients = [...initialRecipients];
        newRecipients[index].email = value;
        setInitialRecipients(newRecipients);
    };

    const addRecipientField = () => {
        setInitialRecipients([...initialRecipients, { email: '' }]);
    };

    const removeRecipientField = (index) => {
        if (initialRecipients.length === 1) return;
        const newRecipients = [...initialRecipients];
        newRecipients.splice(index, 1);
        setInitialRecipients(newRecipients);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        
        // בדיקת שדות חובה
        if (!formData.business_owner_email || formData.business_owner_email.trim() === '') {
            setError('שדה "מייל בעל העסק" הוא שדה חובה');
            setIsLoading(false);
            return;
        }
        
        if (!formData.name || formData.name.trim() === '') {
            setError('השדה "שם העסק" הוא שדה חובה');
            setIsLoading(false);
            return;
        }
        
        if (!formData.description || formData.description.trim() === '') {
            setError('השדה "תיאור העסק" הוא שדה חובה');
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
        
        const validRecipients = initialRecipients
            .map(r => r.email.trim())
            .filter(email => email !== '');
        
        // אם מצב "פרסום חינמי ללא שליחת מיילים" דלוק - יוצרים את העסק עם 21 נמענים וירטואליים
        // (3 חודשי פרסום בחינם, זהה למסלול שבעל עסק מקבל ביצירה עצמאית)
        const today = new Date().toISOString().split('T')[0];
        const currentMonth = today.substring(0, 7);
        const virtualRecipients = freeWithoutEmailsEnabled 
            ? Array.from({ length: 21 }, (_, i) => ({
                email: `free-virtual-${Date.now()}-${i}@system`,
                sent_date: today,
                month: currentMonth,
                type: 'promotion'
            }))
            : [];
        
        const newBusinessData = {
            name: formData.name,
            description: formData.description,
            detailed_description: formData.detailed_description,
            locations: formData.locations,
            addresses: formattedAddresses,
            categories: formData.categories,
            image_urls: formData.image_urls,
            pdf_files: formData.pdf_files,
            website_url: formData.website_url,
            phone_numbers: formData.phone_numbers.filter(p => p.number && p.number.trim() !== ''),
            accept_contact_from_website: formData.accept_contact_from_website,
            owner_email: formData.business_owner_email,
            is_active: false,
            current_month_recipients_count: freeWithoutEmailsEnabled ? 21 : 0,
            total_recipients_sent: freeWithoutEmailsEnabled ? 21 : 0,
            recipients_history: virtualRecipients,
            pending_recipients_to_send: validRecipients,
            has_pending_changes: false,
            pending_changes: null
        };

        try {
            const newBusiness = await base44.entities.Business.create(newBusinessData);

            // שליחת מייל לבעל העסק
            await sendEmailViaResend({
                to: newBusiness.owner_email,
                subject: `🎉 העסק שלך "${newBusiness.name}" נוצר בהצלחה בפרסום המונים!`,
                html: `
                    <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #0f172a;">העסק שלך נוצר!</h2>
                        <p>שלום,</p>
                        <p>ברכות! צוות "פרסום המונים" יצר עבורך את העסק <strong>"${newBusiness.name}"</strong> באתר.</p>
                        
                        <div style="background-color: #f1f5f9; border: 2px solid #0f172a; border-radius: 12px; padding: 20px; margin: 20px 0;">
                            <h3 style="color: #0f172a; margin-top: 0;">📋 העסק ממתין לאישור</h3>
                            <p style="color: #334155;">העסק שלך נוצר ונמצא בתהליך אישור. לאחר שהמנהל יאשר אותו, הוא יעלה לאתר ויהיה גלוי לכל המבקרים.</p>
                        </div>
                        
                        <div style="background-color: #f0fdfa; border: 2px solid #0d9488; border-radius: 12px; padding: 20px; margin: 20px 0;">
                            <h3 style="color: #0f766e; margin-top: 0;">🎯 מה עושים עכשיו?</h3>
                            <p style="font-size: 16px; color: #115e59;">
                                תוכל להיכנס ללוח הבקרה האישי שלך באתר, שם תוכל:
                            </p>
                            <ul style="color: #115e59; line-height: 2;">
                                <li>✅ לצפות בפרטי העסק</li>
                                <li>✅ לשלוח נמענים נוספים לפרסום (יעזור לך להגיע להפעלה מהירה יותר)</li>
                                <li>✅ לערוך ולעדכן פרטים בעתיד</li>
                            </ul>
                        </div>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(13, 148, 136, 0.2);">
                                כנס ללוח הבקרה שלך
                            </a>
                        </div>
                        
                        <p>ברוכים הבאים לקהילת "פרסום המונים"!</p>
                        <p>בהצלחה,<br>צוות פרסום המונים</p>
                    </div>
                `,
                from_name: 'צוות פרסום המונים',
                reply_to: 'info@pirsum-hamonim.com'
            });

            // שליחת מייל למנהל
            await sendEmailViaResend({
                to: 'g504155003@gmail.com',
                subject: `✅ עסק חדש נוצר על ידי מנהל: ${newBusiness.name}`,
                html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #10b981;">עסק חדש נוצר על ידי מנהל</h2>
                        <p>שלום,</p>
                        <p>עסק חדש בשם <strong>"${newBusiness.name}"</strong> נוצר עבור המשתמש <strong>${newBusiness.owner_email}</strong>.</p>
                        <p><strong>נמענים ראשוניים:</strong> ${validRecipients.length > 0 ? validRecipients.length : 'אין'}</p>
                        <p>העסק ממתין לאישור סופי שלך כדי לעלות לאתר.</p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${window.location.origin}${createPageUrl("Admin")}" style="background: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">
                                לחץ כאן לאישור העסק
                            </a>
                        </div>
                    </div>
                `,
                from_name: 'מערכת פרסום המונים - התראה אוטומטית'
            });

            onSave(newBusiness);
        } catch (err) {
            setError('שגיאה ביצירת העסק. אנא וודא שהמייל של בעל העסק תקין ונסה שוב.');
            console.error("Failed to create business:", err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <TooltipProvider>
        <div dir="rtl">
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* שדה מייל בעל העסק */}
                <Card className="border-2 border-slate-200 bg-slate-50 rounded-2xl">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
                                <Mail className="w-5 h-5 text-slate-700" />
                            </div>
                            <CardTitle className="text-slate-900">מייל בעל העסק</CardTitle>
                        </div>
                        <CardDescription>הזן את כתובת המייל של בעל העסק - הוא יוכל לנהל את העסק דרך חשבונו</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <Label htmlFor="business_owner_email">כתובת מייל <span className="text-red-500">*</span></Label>
                            <Input
                                id="business_owner_email"
                                type="email"
                                value={formData.business_owner_email}
                                onChange={e => handleChange('business_owner_email', e.target.value)}
                                placeholder="example@example.com"
                                style={{ direction: 'ltr', textAlign: 'left' }}
                                className="text-lg"
                            />
                            <p className="text-xs text-gray-600">
                                💡 העסק יקושר לחשבון המשתמש עם המייל הזה. בעל העסק יוכל לנהל אותו דרך לוח הבקרה שלו.
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* פרטי העסק הבסיסיים */}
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
                            <Label htmlFor="name">שם העסק <span className="text-red-500">*</span></Label>
                            <Input id="name" value={formData.name} onChange={e => handleChange('name', e.target.value)} placeholder="לדוגמא: פרסום המונים" />
                        </div>
                        <div>
                            <Label htmlFor="description">תיאור העסק (תיאור קצר) <span className="text-red-500">*</span></Label>
                            <Textarea id="description" value={formData.description} onChange={e => handleChange('description', e.target.value)} placeholder="לדוגמא: אתר לפרסום עסקים ונותני שירות למגזר החרדי" />
                        </div>
                        <div>
                            <Label htmlFor="detailed_description">מידע ותיאור מפורט של העסק</Label>
                            <style>{`
                                .ql-editor {
                                    direction: rtl;
                                    text-align: right;
                                    min-height: 200px;
                                }
                                .ql-editor p {
                                    text-align: right;
                                }
                            `}</style>
                            <div className="border rounded-md" style={{ direction: 'rtl' }} translate="no">
                                <ReactQuill
                                    theme="snow"
                                    value={formData.detailed_description}
                                    onChange={(value) => handleChange('detailed_description', value)}
                                    modules={quillModules}
                                    formats={quillFormats}
                                    placeholder="הוסף מידע מפורט על העסק..."
                                    style={{ minHeight: '200px' }}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* מיקומים */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <MapPinned className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>מיקומים</CardTitle>
                        </div>
                        <CardDescription>בחר אזורים גיאוגרפיים או ערים ספציפיות שבהן העסק פועל</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <CityAutocomplete 
                            selectedLocations={formData.locations}
                            onChange={(newLocations) => {
                                handleChange('locations', newLocations);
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

                {/* כתובות העסק */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <MapPin className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>כתובות העסק</CardTitle>
                        </div>
                        <CardDescription>הוסף כתובות פיזיות של העסק</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {(!formData.locations || formData.locations.length === 0) && (
                            <div className="bg-pink-50 border border-pink-300 rounded-lg p-3 text-sm text-pink-800">
                                💡 בחר תחילה בשדה 'מיקומים' לפחות עיר או מיקום אחד
                            </div>
                        )}
                        
                        {formData.locations && formData.locations.length > 0 && (
                            <>
                                {formData.addresses && formData.addresses.length > 0 && (
                                    <div className="space-y-3">
                                        {formData.addresses.map((address, index) => (
                                            <div key={index} className="border rounded-lg p-4 bg-gray-50">
                                                <div className="flex items-start gap-3">
                                                    <MapPin className="w-5 h-5 text-purple-600 mt-2 flex-shrink-0" />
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
                                                                placeholder="למשל: 10, 15א"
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
                                
                                {formData.locations.some(loc => !REGIONS.includes(loc)) && (
                                    <Button type="button" variant="outline" size="sm" onClick={addAddress} className="w-full">
                                        <Plus className="w-4 h-4 ml-2" />
                                        הוסף כתובת
                                    </Button>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* קטגוריות */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <Tag className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>קטגוריות</CardTitle>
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

                {/* תמונות העסק */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <ImageIcon className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>תמונות העסק</CardTitle>
                        </div>
                        <CardDescription>התמונה הראשונה היא התמונה הראשית שתוצג בכרטיס העסק</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="p-4 border-dashed border-2 rounded-lg">
                            {(formData.image_urls || []).map((url, index) => (
                                <div key={index} className="flex items-center gap-2 p-2 mb-2 bg-gray-50 rounded border">
                                    <img src={url} alt="thumbnail" className="w-16 h-16 object-cover rounded" />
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

                {/* קבצי PDF */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <FileText className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>קטלוגים וספרים (PDF)</CardTitle>
                        </div>
                        <CardDescription>העלה עד 3 קבצי PDF (עד 15MB לקובץ)</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {(formData.pdf_files || []).map((pdf, index) => (
                                <div key={index} className="flex items-center gap-3 p-3 bg-blue-50 rounded border border-blue-200">
                                    <div className="flex-1 space-y-2">
                                        {pdf.original_filename && (
                                            <p className="text-xs text-gray-600 font-medium">
                                                📎 קובץ: {pdf.original_filename}
                                            </p>
                                        )}
                                        <Label className="text-sm">שם הקובץ</Label>
                                        <Input
                                            value={pdf.name}
                                            onChange={(e) => handlePdfNameChange(index, e.target.value)}
                                            placeholder="הזן שם לקובץ..."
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
                        </div>
                    </CardContent>
                </Card>

                {/* פרטי התקשרות */}
                <Card className="rounded-2xl shadow-sm border-slate-100">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <div className="bg-teal-50 p-2 rounded-lg">
                                <Phone className="w-5 h-5 text-teal-600" />
                            </div>
                            <CardTitle>פרטי התקשרות</CardTitle>
                        </div>
                        <CardDescription>מספרי טלפון, אתר אינטרנט ואפשרות קבלת פניות</CardDescription>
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
                                            style={{ direction: 'ltr', textAlign: 'left' }}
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
                                            id={`whatsapp-admin-${index}`}
                                            checked={phone.has_whatsapp}
                                            onCheckedChange={(checked) => handlePhoneChange(index, 'has_whatsapp', checked)}
                                        />
                                        <Label htmlFor={`whatsapp-admin-${index}`} className="text-sm cursor-pointer flex items-center gap-2">
                                            <MessageCircle className="w-4 h-4 text-green-600" />
                                            <span>למספר זה יש WhatsApp</span>
                                        </Label>
                                    </div>
                                </div>
                            ))}
                            <Button type="button" variant="outline" size="sm" onClick={addPhone}><Plus className="w-4 h-4 ml-2"/>הוסף טלפון</Button>
                        </div>
                        <div>
                            <Label htmlFor="website_url">כתובת אתר אינטרנט</Label>
                            <Input id="website_url" value={formData.website_url} onChange={e => handleChange('website_url', e.target.value)} placeholder="www.mybusiness.com" style={{ direction: 'ltr', textAlign: 'left' }}/>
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
                                        בעל העסק מעוניין לקבל פניות דרך האתר
                                    </Label>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* נמענים ראשוניים */}
                <Card className="border-2 border-green-300 bg-green-50">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Mail className="w-5 h-5 text-green-600" />
                            <CardTitle>נמענים ראשוניים (אופציונלי)</CardTitle>
                        </div>
                        <CardDescription>
                            הזן כתובות מייל של נמענים לשליחת מייל פרסומי. המיילים יישלחו רק לאחר שתאשר את העסק.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {initialRecipients.map((recipient, index) => (
                            <div key={index} className="flex gap-2 items-center">
                                <Input
                                    type="email"
                                    placeholder="כתובת מייל של נמען"
                                    value={recipient.email}
                                    onChange={(e) => handleRecipientChange(index, e.target.value)}
                                    className="flex-1"
                                    style={{ direction: 'ltr', textAlign: 'left' }}
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeRecipientField(index)}
                                    disabled={initialRecipients.length === 1}
                                    className="text-red-500 hover:text-red-700"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                        <Button
                            type="button"
                            variant="outline"
                            onClick={addRecipientField}
                            className="w-full"
                        >
                            <Plus className="h-4 w-4 ml-2" />
                            הוסף נמען
                        </Button>
                        <p className="text-xs text-green-700">
                            💡 נמענים אלו יוסיפו נקודות זיכוי לבעל העסק ויעזרו לו להגיע להפעלה מהירה יותר
                        </p>
                    </CardContent>
                </Card>

                {/* הודעת שגיאה */}
                {error && (
                    <div className="bg-red-100 border-2 border-red-400 rounded-xl p-5 shadow-lg">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-7 h-7 text-red-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                                <p className="font-bold text-red-900 text-lg mb-1">⚠️ שגיאה</p>
                                <p className="text-red-800 text-base">{error}</p>
                            </div>
                        </div>
                    </div>
                )}
                
                {/* כפתורי שמירה */}
                <div className="flex gap-4">
                    <Button type="button" variant="outline" onClick={onCancel} className="w-full rounded-xl">ביטול</Button>
                    <Button type="submit" disabled={isLoading || isUploading} className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl">
                        {isLoading ? (
                            <>
                                <Loader2 className="animate-spin ml-2" />
                                יוצר עסק...
                            </>
                        ) : (
                            <>
                                <CheckCircle className="ml-2" />
                                צור עסק
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
        </TooltipProvider>
    );
}