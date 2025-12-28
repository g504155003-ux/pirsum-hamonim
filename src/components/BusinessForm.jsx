import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus, Trash2, Upload, ArrowUp, ArrowDown, Search, CheckCircle, MapPin, AlertCircle } from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import CityAutocomplete from './CityAutocomplete';
import StreetAutocomplete from './StreetAutocomplete'; // Added new import

const REGIONS = ['מרכז', 'גוש דן', 'צפון', 'דרום', 'ארצי', 'איזור ירושלים'];

export default function BusinessForm({ business, onSave, onCancel, submitButtonText }) {
    const [formData, setFormData] = useState({
        name: business?.name || '',
        description: business?.description || '',
        detailed_description: business?.detailed_description || '',
        locations: business?.locations || [],
        addresses: business?.addresses || [],
        categories: business?.categories || [],
        image_urls: business?.image_urls || [],
        pdf_files: business?.pdf_files || [],
        website_url: business?.website_url || '',
        phone_numbers: business?.phone_numbers || [''],
        accept_contact_from_website: business?.accept_contact_from_website || false
    });
    const [availableCategories, setAvailableCategories] = useState([]);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [categorySearch, setCategorySearch] = useState('');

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
    
    const handlePhoneChange = (index, value) => {
        const newPhones = [...formData.phone_numbers];
        newPhones[index] = value;
        handleChange('phone_numbers', newPhones);
    };

    const addPhone = () => handleChange('phone_numbers', [...formData.phone_numbers, '']);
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
        
        if (!formData.description || formData.description.trim() === '') {
            setError('השדה "תיאור העסק" הוא שדה חובה ויש למלא אותו');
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
            phone_numbers: formData.phone_numbers.filter(p => p.trim() !== ''),
            addresses: formattedAddresses // Use the converted addresses for submission
        };

        try {
            if (business) {
                if (business.is_active) {
                    const updatedBusiness = await base44.entities.Business.update(business.id, { 
                        has_pending_changes: true,
                        pending_changes: finalData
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
                    
                    setSuccessMessage('השינויים נשמרו בהצלחה! העסק ימשיך להיות מפורסם עם הפרטים הנוכחיים עד לאישור המנהל.');
                    onSave(updatedBusiness);
                } else {
                    const savedBusiness = await base44.entities.Business.update(business.id, finalData);
                    setSuccessMessage('השינויים נשמרו בהצלחה!');
                    onSave(savedBusiness);
                }
            } else {
                setSuccessMessage('פרטי העסק נשמרו בהצלחה! המשך לשלב הפרסום.');
                onSave(finalData);
            }
        } catch (err) {
            setError('אירעה שגיאה בשמירת העסק. אנא נסה שוב.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div dir="rtl" className={business ? '' : ''}>
            {!business && !submitButtonText && (
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">פרטי העסק</h2>
                    <p className="text-gray-600">לאחר שליחת הטופס, העסק יישלח לאישור המנהל ויופיע באתר לאחר מכן.</p>
                </div>
            )}
            
            {business && (
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">ערוך את העסק שלך</h2>
                    {business.has_pending_changes && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-3">
                            <p className="text-yellow-800 text-sm">
                                ⏳ יש שינויים ממתינים לאישור המנהל. העסק מוצג כרגע עם הפרטים הקודמים.
                            </p>
                        </div>
                    )}
                </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* ריבוע 1: פרטי העסק הבסיסיים */}
                <Card>
                    <CardHeader>
                        <CardTitle>פרטי העסק הבסיסיים</CardTitle>
                        <CardDescription>שם העסק ותיאוריו</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label htmlFor="name">שם העסק <span className="text-red-500">*</span></Label>
                            <Input id="name" value={formData.name} onChange={e => handleChange('name', e.target.value)} placeholder="לדוגמא: פרסום המונים" />
                        </div>
                        <div>
                            <Label htmlFor="description">תיאור העסק (תיאור קצר שיוצג בכרטיס העסק) <span className="text-red-500">*</span></Label>
                            <Textarea id="description" value={formData.description} onChange={e => handleChange('description', e.target.value)} placeholder="לדוגמא: אתר לפרסום עסקים ונותני שירות למגזר החרדי" />
                        </div>
                        <div>
                            <Label htmlFor="detailed_description">מידע ותיאור מפורט של העסק</Label>
                            <p className="text-sm text-gray-500 mb-2">תיאור זה יוצג רק בדף הצפייה של העסק ויכול לכלול עיצוב טקסט עשיר</p>
                            <style>{`
                                .ql-editor {
                                    direction: rtl;
                                    text-align: right;
                                }
                                .ql-editor p {
                                    text-align: right;
                                }
                            `}</style>
                            <div className="border rounded-md" style={{ direction: 'rtl' }}>
                                <ReactQuill
                                    theme="snow"
                                    value={formData.detailed_description}
                                    onChange={(value) => handleChange('detailed_description', value)}
                                    modules={quillModules}
                                    formats={quillFormats}
                                    placeholder="הוסף מידע מפורט על העסק שלך - שירותים, מחירים, שעות פעילות וכו'..."
                                    style={{ minHeight: '200px' }}
                                />
                            </div>
                            <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <p className="text-sm text-blue-900 font-semibold mb-2">💡 דוגמה למילוי:</p>
                                <p className="text-sm text-blue-800 leading-relaxed">
                                    אתר "פרסום המונים" מאפשר לעסקים, נותני שירות ובעלי מקצוע מהציבור החרדי לקבל חשיפה רחבה, בפלטפורמה חדשה.
                                    העיקרון פשוט: מפרסמים את העסק באתר, וכל מה שצריך לעשות הוא לפרסם את האתר עצמו – לשתף ולהעביר הלאה במייל - דרך מערכת האתר.
                                    כך נוצר גלגל צמיחה שבו כל עסק מקדם את האחרים – וכולם יחד מתפרסמים יותר ויותר!
                                    כל עסק מקבל במה מכובדת, דף נפרד לעסק שלו, הכולל - אפשרות צירוף תמונות ועבודות מהעסק, קבלת הודעות למייל האישי, הפניה לאתר אם ישנו, ועוד.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* ריבוע 2: מיקומים - NEW VERSION */}
                <Card>
                    <CardHeader>
                        <CardTitle>מיקומים</CardTitle>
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
                <Card>
                    <CardHeader>
                        <CardTitle>כתובות העסק</CardTitle>
                        <CardDescription>הוסף כתובות פיזיות של העסק - רחוב ומספר בית</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {(!formData.locations || formData.locations.length === 0) && (
                            <div className="bg-pink-50 border border-pink-300 rounded-lg p-3 text-sm text-pink-800">
                                💡 בחר תחילה מיקום אחד או יותר כדי להוסיף כתובות
                            </div>
                        )}
                        
                        {formData.locations && formData.locations.length > 0 && (
                            <>
                                {/* הצגת הודעה אם נבחרו רק אזורים ולא ערים */}
                                {formData.locations.every(loc => REGIONS.includes(loc)) && (
                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
                                        💡 ניתן להוסיף כתובות רק עבור ערים ספציפיות. אם יש לך מיקום פיזי, הוסף את העיר המתאימה בשדה "מיקומים".
                                    </div>
                                )}
                                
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
                <Card>
                    <CardHeader>
                        <CardTitle>קטגוריות</CardTitle>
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
                <Card>
                    <CardHeader>
                        <CardTitle>תמונות העסק</CardTitle>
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

                {/* ריבוע 5.5: קבצי PDF */}
                <Card>
                    <CardHeader>
                        <CardTitle>קטלוגים וספרים (PDF)</CardTitle>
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

                {/* ריבוע 6: פרטי התקשרות */}
                <Card>
                    <CardHeader>
                        <CardTitle>פרטי התקשרות</CardTitle>
                        <CardDescription>מספרי טלפון, אתר אינטרנט ואפשרות קבלת פניות מהאתר</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>מספרי טלפון</Label>
                            {(formData.phone_numbers || ['']).map((phone, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <Input type="tel" value={phone} onChange={e => handlePhoneChange(index, e.target.value)} placeholder="050-1234567"/>
                                    {formData.phone_numbers.length > 1 && (
                                        <Button type="button" variant="ghost" size="icon" onClick={() => removePhone(index)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                                    )}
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
                <Card>
                    <CardHeader>
                        <CardTitle>נשמח לדעת איך הגעת למיזם</CardTitle>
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
                                <p className="font-bold text-red-900 text-lg mb-1">⚠️ נדרש למלא שדה חובה</p>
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
                    {onCancel && <Button type="button" variant="outline" onClick={onCancel} className="w-full">ביטול</Button>}
                    <Button type="submit" disabled={isLoading || isUploading} className="w-full">
                        {isLoading ? <Loader2 className="animate-spin" /> : (submitButtonText || (business ? 'שמור שינויים' : 'שלח לאישור'))}
                    </Button>
                </div>
            </form>
        </div>
    );
}