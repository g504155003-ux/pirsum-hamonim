import { isTopicCover, topicCoverFor } from '@/lib/topicCovers';
import React, { useState, useEffect, useImperativeHandle } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus, Trash2, Upload, ArrowUp, ArrowDown, Search, CheckCircle, AlertCircle, Building2, FileText, Info, MapPinned, Tag, PhoneCall, Clock, MessageCircle, FileImage, Contact, Sparkles, X, Download, Eye, EyeOff, ZoomIn, ChevronRight } from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger } from
"@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter } from
"@/components/ui/dialog";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import CityAutocomplete from './CityAutocomplete';
import StreetAutocomplete from './StreetAutocomplete';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import OpeningHoursEditor from '@/components/business/OpeningHoursEditor';
import BusinessVideoCard from '@/components/business/BusinessVideoCard';
import { normalizeOpeningHours, DEFAULT_OPENING_HOURS } from '@/lib/openingHoursUtils';

const REGIONS = ['מרכז', 'גוש דן', 'צפון', 'דרום', 'ארצי', 'איזור ירושלים'];
const MAX_PAGE_IMAGES = 10; // page images, besides the cover (image_urls[0])

const isVideoUrl = (url) => {
  if (!url) return false;
  const lower = url.toLowerCase().split('?')[0];
  return /\.(mp4|webm|mov|m4v|ogv|avi|mkv)$/.test(lower);
};

const parsePending = (b) => {
  if (!b?.has_pending_changes || !b.pending_changes) return {};
  try {
    return typeof b.pending_changes === 'string' ? JSON.parse(b.pending_changes) : b.pending_changes;
  } catch {
    return {};
  }
};

// Embedded mode (the 8-step business setup): `sections` lists the cards to show; everything else
// (sidebar, progress, tab buttons, action bar) is hidden and the step shell saves through `formRef`.
const EmbeddedTabs = ({ children }) => <div className="flex w-full flex-col gap-6">{children}</div>;
const EmbeddedPane = ({ children }) => <div className="contents">{children}</div>;

export default function BusinessForm({ business, onSave, onCancel, submitButtonText, isAdmin, isWizardDraft, sections, formRef, onDataChange }) {
  const embedded = Array.isArray(sections);
  const show = (k) => !embedded || sections.includes(k);
  const TabsRoot = embedded ? EmbeddedTabs : Tabs;
  const Pane = embedded ? EmbeddedPane : TabsContent;
  // חישוב הנתונים להצגה - אם יש שינויים ממתינים, נציג אותם. אחרת, את הנתונים הנוכחיים.
  const effectiveBusiness = React.useMemo(() => {
    if (!business) return null;
    if (business.has_pending_changes && business.pending_changes) {
      try {
        const pending = typeof business.pending_changes === 'string' ?
        JSON.parse(business.pending_changes) :
        business.pending_changes;
        return { ...business, ...pending };
      } catch (e) {
        return business;
      }
    }
    return business;
  }, [business]);

  // Load draft from localStorage if exists (only for brand new businesses with no id)
  const loadDraft = () => {
    if (business) return null;
    if (isAdmin) return null;
    const saved = localStorage.getItem('businessFormDraft');
    return saved ? JSON.parse(saved) : null;
  };

  const draft = loadDraft();
  const sourceData = draft || effectiveBusiness;

  const [formData, setFormData] = useState({
    name: sourceData?.name || '',
    description: sourceData?.description || '',
    detailed_description: sourceData?.detailed_description || '',
    locations: sourceData?.locations || [],
    addresses: sourceData?.addresses || [],
    categories: sourceData?.categories || [],
    main_category: sourceData?.main_category || sourceData?.categories?.[0] || '',
    sub_category: sourceData?.sub_category || '',
    image_urls: sourceData?.image_urls || [],
    hidden_image_urls: sourceData?.hidden_image_urls || [],
    temporary_image_url: sourceData?.temporary_image_url || null,
    temporary_image_hidden: sourceData?.temporary_image_hidden || false,
    temporary_image_expiry_days: sourceData?.temporary_image_url && sourceData?.temporary_image_expiry_date ?
    Math.max(1, Math.round((new Date(sourceData.temporary_image_expiry_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))) :
    7,
    pdf_files: sourceData?.pdf_files || [],
    business_video_url: sourceData?.business_video_url || null,
    website_url: sourceData?.website_url || '',
    phone_numbers: (() => {
      const phones = sourceData?.phone_numbers || [{ number: '', has_whatsapp: false }];
      return phones.map((p) =>
      typeof p === 'string' ? { number: p, has_whatsapp: false } : p
      );
    })(),
    accept_contact_from_website: sourceData?.accept_contact_from_website ?? true,
    referral_source: sourceData?.referral_source || '',
    opening_hours: sourceData?.opening_hours ? normalizeOpeningHours(sourceData.opening_hours) : { ...DEFAULT_OPENING_HOURS }
  });
  const [availableCategories, setAvailableCategories] = useState([]);
  const [superCategories, setSuperCategories] = useState([]);
  // יאותחל ל-ID הנכון אחרי טעינת superCategories (ראה useEffect למטה)
  const [selectedSuperCategory, setSelectedSuperCategory] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isTempImageUploading, setIsTempImageUploading] = useState(false);
  const [isVideoUploading, setIsVideoUploading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [lastSaved, setLastSaved] = useState(null);
  const [activeTab, setActiveTab] = useState("general");

  // קישור ישיר ממייל: ?field=... פותח את הלשונית המתאימה וגולל לשדה החסר
  useEffect(() => {
    const target = {
      description: ['general', '#description'],
      detailed_description: ['general', '.ql-container'],
      images: ['media', '#business-images-upload'],
      phone: ['contact', '[placeholder="050-1234567"]']
    }[new URLSearchParams(window.location.search).get('field')];
    if (!target) return;
    const [tab, selector] = target;
    setActiveTab(tab);
    const timer = setTimeout(() => {
      const el = document.querySelector(selector);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus?.({ preventScroll: true });
    }, 700);
    return () => clearTimeout(timer);
  }, []);

  const [showPendingApprovalDialog, setShowPendingApprovalDialog] = useState(false);
  const [savedBusinessData, setSavedBusinessData] = useState(null);

  const [showHelpRequest, setShowHelpRequest] = useState(false);
  const [helpRequest, setHelpRequest] = useState({ name: '', email: '', phone: '', timeSlot: '', reason: '' });
  const [isSubmittingHelp, setIsSubmittingHelp] = useState(false);
  const [helpSubmitSuccess, setHelpSubmitSuccess] = useState(false);
  const [draftNotificationSent, setDraftNotificationSent] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState({});
  const [aiMessages, setAiMessages] = useState({});
  const [isGeneratingTags, setIsGeneratingTags] = useState(false);
  const [tagsMessage, setTagsMessage] = useState(null);
  const [isGeneratingLogo, setIsGeneratingLogo] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [draftBusinessId, setDraftBusinessId] = useState(null);
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);

  const handleDownload = async (url, filename = 'image.jpg') => {
    const nameFromUrl = (() => {
      try {
        const path = new URL(url, window.location.href).pathname;
        return decodeURIComponent(path.split('/').pop() || '');
      } catch {
        return '';
      }
    })();
    const extFromUrl = nameFromUrl.match(/\.(jpe?g|png|webp|gif|avif|svg)$/i)?.[0]?.toLowerCase();
    const baseName = filename.replace(/\.\w+$/, '') || 'image';
    const finalName = `${baseName}${extFromUrl || '.jpg'}`;

    const triggerSave = (href, revoke) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = finalName;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (revoke) setTimeout(() => URL.revokeObjectURL(href), 15000);
    };

    try {
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) throw new Error('fetch failed');
      const blob = await res.blob();
      triggerSave(URL.createObjectURL(blob), true);
    } catch {
      // אם הדפדפן חוסם שליפת הבתים (CORS) — מורידים דרך קישור ישיר
      triggerSave(url, false);
    }
  };

  const [dragOverTemp, setDragOverTemp] = useState(false);
  const [shortDescLimitError, setShortDescLimitError] = useState(false);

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

  const [dragOverPdf, setDragOverPdf] = useState(false);
  const [dragOverImages, setDragOverImages] = useState(false);
  const [dragOverVideo, setDragOverVideo] = useState(false);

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
      if ((formData.image_urls || []).length >= MAX_PAGE_IMAGES + 1) { setError(`אפשר להעלות עד ${MAX_PAGE_IMAGES} תמונות לדף העסק.`); return; }
      handleChange('image_urls', [...(formData.image_urls || []), tempUrl]);
      handleChange('temporary_image_url', null);
    }
  };

  const handleVideoDropFromTemp = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverVideo(false);
    const tempUrl = e.dataTransfer.getData('tempUrl') || e.dataTransfer.getData('text/plain');
    if (tempUrl && isVideoUrl(tempUrl)) {
      handleChange('business_video_url', tempUrl);
      handleChange('temporary_image_url', null);
      handleChange('temporary_image_expiry_days', 7);
      handleChange('temporary_image_hidden', false);
    }
  };

  const handleGenerateLogo = async () => {
    if (!formData.name) {setError('נא להזין שם עסק לפני יצירת לוגו');return;}
    setIsGeneratingLogo(true);
    try {
      const res = await base44.functions.invoke('generateBusinessLogo', { name: formData.name, description: formData.description });
      if (res.data?.url) {
        handleChange('image_urls', [res.data.url, ...formData.image_urls]);
        setSuccessMessage('לוגו נוצר והוסף בהצלחה!');
      } else throw new Error("No URL returned");
    } catch (err) {
      setError('שגיאה ביצירת לוגו');
    } finally {
      setIsGeneratingLogo(false);
    }
  };

  const handleAiGenerate = async (field) => {
    setAiMessages((prev) => ({ ...prev, [field]: null }));
    if (!formData.name) {
      setAiMessages((prev) => ({ ...prev, [field]: { type: 'error', text: 'נא להזין שם עסק לפני השימוש ב-AI' } }));
      return;
    }
    const baseInput = field === 'description' ? formData.description : formData.detailed_description;
    setIsAiGenerating((prev) => ({ ...prev, [field]: true }));
    try {
      const res = await base44.functions.invoke('generateBusinessContent', { name: formData.name, base_description: baseInput, type: field === 'description' ? 'short' : 'detailed' });
      if (res.data?.content) {
        let content = res.data.content;
        if (content.startsWith('"') && content.endsWith('"')) content = content.slice(1, -1);
        handleChange(field, content);
        setAiMessages((prev) => ({ ...prev, [field]: { type: 'success', text: 'התוכן נוצר בהצלחה ע"י AI!' } }));
      }
    } catch (err) {
      setAiMessages((prev) => ({ ...prev, [field]: { type: 'error', text: 'שגיאה ביצירת תוכן AI' } }));
    } finally {
      setIsAiGenerating((prev) => ({ ...prev, [field]: false }));
    }
  };

  const handleGenerateTags = async () => {
    if (!formData.name?.trim() || !formData.description?.trim() || !formData.detailed_description?.trim()) {
      setTagsMessage({ type: 'error', text: 'כדי ליצור תגיות עם AI, יש למלא קודם את שם העסק, התיאור הקצר והתיאור המפורט' });
      return;
    }
    setTagsMessage(null);
    setIsGeneratingTags(true);
    try {
      const res = await base44.functions.invoke('generateBusinessTags', {
        name: formData.name,
        description: formData.description,
        detailed_description: formData.detailed_description,
        existing_categories: availableCategories
      });
      if (res.data?.tags) {
        const newTags = res.data.tags;
        const currentCats = formData.categories || [];
        const merged = [...currentCats];
        for (const tag of newTags) {
          if (!merged.includes(tag)) merged.push(tag);
        }
        handleChange('categories', merged);
        setAvailableCategories((prev) => {
          const set = new Set(prev);
          for (const tag of newTags) set.add(tag);
          return Array.from(set).sort();
        });
        setTagsMessage({ type: 'success', text: `נוספו ${newTags.length} תגיות על ידי AI!` });
      } else {
        setTagsMessage({ type: 'error', text: 'שגיאה ביצירת תגיות AI' });
      }
    } catch (err) {
      setTagsMessage({ type: 'error', text: 'שגיאה ביצירת תגיות AI' });
    } finally {
      setIsGeneratingTags(false);
    }
  };

  const quillModules = {
    toolbar: [
    [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
    [{ 'font': [] }],
    [{ 'size': ['small', false, 'large', 'huge'] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'color': [] }, { 'background': [] }],
    [{ 'list': 'ordered' }, { 'list': 'bullet' }],
    [{ 'align': [] }],
    ['link'],
    ['clean']]

  };

  const quillFormats = ['header', 'font', 'size', 'bold', 'italic', 'underline', 'strike', 'color', 'background', 'list', 'bullet', 'align', 'link'];

  // Auto-save draft on every change (only for truly new businesses with no id)
  useEffect(() => {
    if (business) return;
    if (isAdmin) return;
    localStorage.setItem('businessFormDraft', JSON.stringify(formData));
    setLastSaved(new Date());
  }, [formData, business, isAdmin]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, supers] = await Promise.all([
        base44.entities.Category.list().catch(() => []),
        base44.entities.SuperCategory.list('order', 100).catch(() => [])]
        );
        setAvailableCategories((cats || []).map((c) => c.name).filter(Boolean).sort());
        setSuperCategories(supers || []);

        // אם עסק קיים עם main_category — מצא ואתחל את הסופר-קטגוריה המתאימה
        if (effectiveBusiness?.main_category && supers?.length > 0) {
          const matchingSc = supers.find((sc) =>
          sc.sub_categories?.some((sub) => sub.name === effectiveBusiness.main_category) ||
          sc.name === effectiveBusiness.main_category
          );
          if (matchingSc) setSelectedSuperCategory(matchingSc.id);
        }
        try {
          const user = await base44.auth.me();
          if (user) setHelpRequest((prev) => ({ ...prev, name: user.full_name || '', email: user.email || '' }));
        } catch (err) {}
      } catch (err) {
        setError("שגיאה בטעינת נתונים.");
      }
    };
    fetchData();
  }, []);

  // סנכרון categories מהעסק כשהוא נטען או כשמגיעים נתונים מלאים יותר
  useEffect(() => {
    if (business && effectiveBusiness) {
      const newCategories = effectiveBusiness.categories || [];
      if (JSON.stringify(newCategories) !== JSON.stringify(formData.categories)) {
        setFormData((prev) => ({
          ...prev,
          categories: newCategories,
          main_category: effectiveBusiness.main_category || newCategories[0] || '',
          sub_category: effectiveBusiness.sub_category || prev.sub_category || ''
        }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(effectiveBusiness?.categories)]);

  useEffect(() => {
    if (business) {
      const currentAddressesInFormData = formData.addresses;
      if (business.addresses && business.addresses.length > 0) {
        const needsConversion = business.addresses.some((addr) => addr.street === undefined || addr.number === undefined);
        if (needsConversion) {
          const convertedAddresses = business.addresses.map((addr) => {
            if (addr.street !== undefined && addr.number !== undefined) return addr;
            let street = '',number = '';
            if (addr.address) {
              const parts = addr.address.trim().split(/\s+/);
              const lastPart = parts[parts.length - 1];
              const isNumberLike = /^\d+(\D*)$/.test(lastPart);
              if (isNumberLike && parts.length > 1) {street = parts.slice(0, -1).join(' ');number = lastPart;} else
              street = addr.address;
            }
            return { city: addr.city, street, number };
          });
          if (JSON.stringify(convertedAddresses) !== JSON.stringify(currentAddressesInFormData)) {
            setFormData((prev) => ({ ...prev, addresses: convertedAddresses }));
          }
        } else {
          if (JSON.stringify(business.addresses) !== JSON.stringify(currentAddressesInFormData)) {
            setFormData((prev) => ({ ...prev, addresses: business.addresses }));
          }
        }
      } else if (business.addresses && business.addresses.length === 0) {
        if (currentAddressesInFormData.length > 0) setFormData((prev) => ({ ...prev, addresses: [] }));
      }
    } else {
      if (formData.addresses.length > 0) setFormData((prev) => ({ ...prev, addresses: [] }));
    }
  }, [business]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSuccessMessage('');
    setError('');
  };

  const handleMultiSelectToggle = (field, value, isChecked) => {
    let currentSelection = [...(formData[field] || [])];
    if (isChecked) {
      if (!currentSelection.includes(value)) {
        currentSelection.push(value);
        if (field === 'categories' && currentSelection.length === 1) handleChange('main_category', value);
      }
    } else {
      currentSelection = currentSelection.filter((item) => item !== value);
      if (field === 'locations') {
        const updatedAddresses = (formData.addresses || []).filter((addr) => addr.city !== value);
        handleChange('addresses', updatedAddresses);
      }
      if (field === 'categories' && formData.main_category === value) {
        handleChange('main_category', currentSelection.length > 0 ? currentSelection[0] : '');
      }
    }
    handleChange(field, currentSelection);
  };

  const handleAddNewItem = async (type, name, setName, getItems, setItems, onSelect) => {
    const trimmedName = name.trim();
    if (!trimmedName) {setError(`שם ${type} לא יכול להיות ריק`);return;}
    const currentItems = getItems();
    if (currentItems.includes(trimmedName)) {setError(`${type} זו כבר קיימת`);return;}
    try {
      await base44.entities.Category.create({ name: trimmedName });
      setItems((prev) => [...prev, trimmedName].sort());
      onSelect(trimmedName, true);
      setName('');
      setError('');
    } catch (err) {
      setError(`שגיאה בהוספת ה${type} החדשה`);
    }
  };

  const handlePhoneChange = (index, field, value) => {
    const newPhones = [...formData.phone_numbers];
    newPhones[index] = { ...newPhones[index], [field]: value };
    handleChange('phone_numbers', newPhones);
  };

  const addPhone = () => handleChange('phone_numbers', [...formData.phone_numbers, { number: '', has_whatsapp: false }]);
  const removePhone = (index) => handleChange('phone_numbers', formData.phone_numbers.filter((_, i) => i !== index));

  const addAddress = () => handleChange('addresses', [...(formData.addresses || []), { city: '', street: '', number: '' }]);
  const removeAddress = (index) => handleChange('addresses', (formData.addresses || []).filter((_, i) => i !== index));
  const handleAddressChange = (index, field, value) => {
    const newAddresses = [...(formData.addresses || [])];
    newAddresses[index] = { ...newAddresses[index], [field]: value };
    handleChange('addresses', newAddresses);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    // cover + up to MAX_PAGE_IMAGES page images
    const room = Math.max(0, MAX_PAGE_IMAGES + 1 - (formData.image_urls || []).length);
    if (room === 0) { setError(`אפשר להעלות עד ${MAX_PAGE_IMAGES} תמונות לדף העסק.`); e.target.value = ''; return; }
    if (files.length > room) setError(`אפשר להעלות עד ${MAX_PAGE_IMAGES} תמונות לדף העסק, ולכן הועלו רק ${room} מהן.`);
    setIsUploading(true);
    const uploadedUrls = [...formData.image_urls];
    for (const file of files.slice(0, room)) {
      try {
        const result = await base44.integrations.Core.UploadFile({ file });
        uploadedUrls.push(result.file_url);
      } catch (err) {
        setError("אחת מהעלאות התמונות נכשלה.");
      }
    }
    handleChange('image_urls', uploadedUrls);
    setIsUploading(false);
    e.target.value = '';
  };

  // the cover is image_urls[0] (the business card shows it). A new cover goes first; the old one stays as a page image.
  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      const cur = formData.image_urls || [];
      // the old cover moves to the page images, unless they're already full
      const replace = cur.length >= MAX_PAGE_IMAGES + 1 || isTopicCover(cur[0]);
      handleChange('image_urls', replace ? [result.file_url, ...cur.slice(1)] : [result.file_url, ...cur]);
    } catch (err) {
      setError("העלאת תמונת הקאבר נכשלה.");
    }
    setIsUploading(false);
    e.target.value = '';
  };

  // "no suitable image" tick: the field's default cover becomes image_urls[0]; unticking brings the previous images back
  const usesTopicCover = isTopicCover(formData.image_urls?.[0]);
  const topicCover = topicCoverFor(formData);
  const toggleTopicCover = (on) => {
    const own = (formData.image_urls || []).filter((u) => !isTopicCover(u));
    handleChange('image_urls', on ? [topicCover, ...own] : own);
  };

  // the default cover follows the field when the owner changes it
  useEffect(() => {
    setFormData((prev) => {
      const first = prev.image_urls?.[0];
      if (!isTopicCover(first) || first === topicCover) return prev;
      return { ...prev, image_urls: [topicCover, ...prev.image_urls.slice(1)] };
    });
  }, [topicCover]);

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
    handleChange('hidden_image_urls', (formData.hidden_image_urls || []).filter((u) => u !== urlToRemove));
  };

  const toggleImageVisibility = (url) => {
    const hidden = formData.hidden_image_urls || [];
    if (hidden.includes(url)) handleChange('hidden_image_urls', hidden.filter((u) => u !== url));else
    handleChange('hidden_image_urls', [...hidden, url]);
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.includes('pdf')) {setError('ניתן להעלות רק קבצי PDF');return;}
    if ((formData.pdf_files || []).length >= 3) {setError('ניתן להעלות עד 3 קבצי PDF');return;}
    setIsUploading(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      handleChange('pdf_files', [...(formData.pdf_files || []), { url: result.file_url, name: '', original_filename: file.name }]);
    } catch (err) {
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

  const handleRemovePdf = (index) => handleChange('pdf_files', formData.pdf_files.filter((_, i) => i !== index));

  const handleVideoUpload = async (file) => {
    setIsVideoUploading(true);
    setError('');
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      handleChange('business_video_url', result.file_url);
    } catch (err) {
      setError('העלאת הסרטון נכשלה.');
    } finally {
      setIsVideoUploading(false);
    }
  };

  const handleRemoveVideo = () => handleChange('business_video_url', null);

  // בונה את ה-payload לשמירה — שדות הטופס בלבד, ללא שדות פנימיים
  const buildSavePayload = () => {
    const cleanedAddresses = (formData.addresses || []).filter((addr) => addr.city && addr.street && addr.street.trim() !== '');
    const formattedAddresses = cleanedAddresses.map((addr) => ({
      city: addr.city,
      address: addr.number && addr.number.trim() !== '' ? `${addr.street} ${addr.number}` : addr.street
    }));

    // רק שדות שמשתמשי הטופס יכולים לשנות — ללא שדות פנימיים שלא מוצגים בטופס
    return {
      name: formData.name,
      description: formData.description,
      detailed_description: formData.detailed_description,
      locations: formData.locations,
      addresses: formattedAddresses,
      categories: formData.categories,
      main_category: formData.main_category,
      sub_category: formData.sub_category,
      image_urls: formData.image_urls,
      hidden_image_urls: formData.hidden_image_urls,
      temporary_image_url: formData.temporary_image_url || null,
      temporary_image_hidden: formData.temporary_image_hidden || false,
      temporary_image_expiry_date: formData.temporary_image_url ? (() => {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + (formData.temporary_image_expiry_days || 7));
        return expiryDate.toISOString();
      })() : null,
      pdf_files: formData.pdf_files,
      business_video_url: formData.business_video_url || null,
      website_url: formData.website_url,
      phone_numbers: (formData.phone_numbers || []).
      filter((p) => p && typeof p === 'object' && p.number && String(p.number).trim() !== '').
      map((p) => ({ number: String(p.number).trim(), has_whatsapp: !!p.has_whatsapp })),
      accept_contact_from_website: formData.accept_contact_from_website,
      referral_source: formData.referral_source,
      opening_hours: formData.opening_hours
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccessMessage('');

    if (!formData.name || formData.name.trim() === '') {
      setError('השדה "שם העסק" הוא שדה חובה ויש למלא אותו');
      setIsLoading(false);
      return;
    }

    if (!business && !privacyConsent && !isWizardDraft) {
      setError('יש לאשר את מדיניות הפרטיות לפני שמירת העסק.');
      setIsLoading(false);
      return;
    }

    // בדיקת כפילות שם עסק — נעשית רק לבעלי עסקים, לא למנהלים
    // מנהל רשאי לערוך ולשמור עסק גם אם קיימים עסקים נוספים עם אותו שם
    if (!isAdmin) {
      try {
        const existingBusinesses = await base44.entities.Business.list();
        const duplicate = existingBusinesses.find((b) => {
          if (business && b.id === business.id) return false;
          if (draftBusinessId && b.id === draftBusinessId) return false;
          if (b.is_draft) return false;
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
    }

    const finalData = buildSavePayload();

    try {
      if (business) {
        // אם זה אשף יצירת עסק — מחזיר ישירות ל-NewBusinessWizard שמטפל בשמירה
        if (isWizardDraft) {
          onSave(finalData);
          return;
        }
        // אם העסק כבר פעיל וזה לא מנהל - השינויים נשמרים בהמתנה לאישור
        if (business.is_active && !isAdmin) {
          const updatedBusiness = await base44.functions.invoke('updateOwnBusiness', {
            businessId: business.id,
            // keep pending edits made elsewhere (e.g. the page-design editor) that this form doesn't contain
            data: { has_pending_changes: true, pending_changes: JSON.stringify({ ...parsePending(business), ...finalData }) }
          });

          const updateBody = `<div dir="rtl"><h3>עסק מאושר עודכן על ידי בעל העסק וממתין לאישור השינויים</h3><p><strong>שם העסק:</strong> ${business.name}</p><p><strong>בעל העסק:</strong> ${business.created_by}</p><p>השינויים שמורים ומחכים לאישור. העסק ימשיך להיות מפורסם עם הפרטים הקיימים עד לאישור.</p></div>`;
          const { getAdminNotificationEmails } = await import('@/lib/adminRecipients');
          const adminEmailsList = await getAdminNotificationEmails();
          for (const adminEmail of adminEmailsList) {
            await sendEmailViaResend({ to: adminEmail, subject: `עסק מאושר עודכן וממתין לאישור: ${business.name}`, html: updateBody, from_name: 'מערכת מ׳חדש', raw_html: true }).catch(() => {});
          }
          setSavedBusinessData(updatedBusiness);
          setShowPendingApprovalDialog(true);
        } else {
          // עסק לא פעיל או עריכת מנהל - עדכון ישיר
          // מיזוג עם נתוני העסק הקיים כדי לא לדרוס שדות שלא נגע בהם הטופס
          const updatePayload = { ...finalData };
          if (isAdmin) {updatePayload.has_pending_changes = false;updatePayload.pending_changes = null;}
          const savedBusiness = await base44.functions.invoke('updateOwnBusiness', { businessId: business.id, data: updatePayload });
          setSuccessMessage('השינויים נשמרו בהצלחה!');
          onSave(savedBusiness);
        }
      } else {
        localStorage.removeItem('businessFormDraft');
        setSuccessMessage('פרטי העסק נשמרו בהצלחה! המשך לשלב הפרסום.');
        onSave(finalData, draftBusinessId);
      }
    } catch (err) {
      setError('אירעה שגיאה בשמירת העסק: ' + (err.message || JSON.stringify(err)));
    } finally {
      setIsLoading(false);
    }
  };

  const calculateProgress = () => {
    let filled = 0;
    const total = 8;
    if (formData.name) filled++;
    if (formData.description) filled++;
    if (formData.detailed_description) filled++;
    if (formData.locations?.length > 0) filled++;
    if (formData.categories?.length > 0) filled++;
    if (formData.image_urls?.length > 0) filled++;
    if (formData.phone_numbers?.some((p) => p.number && p.number.trim())) filled++;
    if (formData.website_url) filled++;
    return Math.round(filled / total * 100);
  };

  const progress = calculateProgress();

  useEffect(() => { onDataChange?.(formData); }, [formData]); // eslint-disable-line react-hooks/exhaustive-deps

  // the step shell reads the form through this handle
  useImperativeHandle(formRef, () => ({
    getPayload: buildSavePayload,
    getData: () => formData,
    getDraftId: () => draftBusinessId,
    // same duplicate-name rule as handleSubmit; returns an error message or null
    checkName: async () => {
      if (!formData.name || formData.name.trim() === '') return 'השדה "שם העסק" הוא שדה חובה ויש למלא אותו';
      if (isAdmin) return null;
      try {
        const existing = await base44.entities.Business.list();
        const dup = existing.find((b) => {
          if (business && b.id === business.id) return false;
          if (draftBusinessId && b.id === draftBusinessId) return false;
          if (b.is_draft) return false;
          return b.name?.trim().toLowerCase() === formData.name.trim().toLowerCase();
        });
        return dup ? `עסק בשם "${formData.name}" כבר קיים במערכת. אנא בחר שם אחר או צור קשר אם מדובר בטעות.` : null;
      } catch { return null; }
    },
  }));

  const handleNameBlur = async (name) => {
    if (business || isAdmin || draftNotificationSent || !name || name.trim().length < 2) return;
    setDraftNotificationSent(true);
    try {
      let userEmail = 'לא ידוע';
      try {const u = await base44.auth.me();userEmail = u?.email || 'לא ידוע';} catch (_) {}
      const createdDraft = await base44.entities.Business.create({ name: name.trim(), is_active: false, is_draft: true, draft_started_at: new Date().toISOString(), owner_email: userEmail, current_month_recipients_count: 0, total_recipients_sent: 0, recipients_history: [], pending_recipients_to_send: [] }).catch(() => null);
      if (createdDraft?.id) setDraftBusinessId(createdDraft.id);
      const { getAdminNotificationEmails } = await import('@/lib/adminRecipients');
      const admins = await getAdminNotificationEmails();
      const body = `<div dir="rtl"><h3>🖊️ משתמש פתח טיוטת עסק חדש</h3><p><strong>שם עסק:</strong> ${name.trim()}</p><p><strong>מייל:</strong> ${userEmail}</p><p><strong>זמן:</strong> ${new Date().toLocaleString('he-IL')}</p><hr/><p style="color:#f59e0b;font-weight:bold;">⚠️ הטופס עדיין פתוח — המשתמש טרם לחץ שמור.</p></div>`;
      for (const a of admins) {await sendEmailViaResend({ to: a, subject: `🖊️ טיוטה חדשה: "${name.trim()}" (${userEmail})`, html: body, from_name: 'מערכת מ׳חדש', raw_html: true }).catch(() => {});}
    } catch (_) {}
  };

  const handleHelpRequestSubmit = async (e) => {
    e.preventDefault();
    if (!helpRequest.name || !helpRequest.email || !helpRequest.phone || !helpRequest.timeSlot) {
      alert('נא למלא את כל השדות');
      return;
    }
    setIsSubmittingHelp(true);
    try {
      const timeSlotText = helpRequest.timeSlot === '10-12' ? '10:00-12:00 בבוקר' : helpRequest.timeSlot === '12-14' ? '12:00-14:00 בצהריים' : '14:00-16:00 אחר הצהריים';
      const emailBody = `<div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;"><h2 style="color: #8b5cf6;">בקשה חדשה לעזרה במילוי טופס עסק</h2><p><strong>שם:</strong> ${helpRequest.name}</p><p><strong>מייל:</strong> ${helpRequest.email}</p><p><strong>טלפון:</strong> ${helpRequest.phone}</p><p><strong>זמן מועדף לחזרה:</strong> ${timeSlotText}</p>${helpRequest.reason ? `<div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 15px 0;"><p style="margin: 0; font-weight: bold; color: #374151;">סיבת הבקשה:</p><p style="margin: 5px 0 0 0; color: #4b5563;">${helpRequest.reason}</p></div>` : ''}</div>`;
      await sendEmailViaResend({ to: 'perli.ga@gmail.com', subject: `בקשה לעזרה טלפונית - ${helpRequest.name}`, html: emailBody, from_name: 'מערכת מ׳חדש' });
      await sendEmailViaResend({ to: 'info@pirsum-hamonim.com', subject: `בקשה לעזרה טלפונית - ${helpRequest.name}`, html: emailBody, from_name: 'מערכת מ׳חדש' });
      setHelpSubmitSuccess(true);
      setShowHelpRequest(false);
    } catch (err) {
      alert('אירעה שגיאה בשליחת הבקשה. אנא נסו שוב.');
    } finally {
      setIsSubmittingHelp(false);
    }
  };

  return (
    <TooltipProvider>
        <div dir="rtl" className="w-full text-right">
            {/* Progress Indicator - only for new businesses */}
            {!business && !embedded &&
        <>
                    <div className="mt-4 bg-slate-50 border border-slate-100 rounded-xl p-4 mb-6">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-bold text-slate-700">התקדמות מילוי הטופס</span>
                            <span className="text-sm font-bold text-teal-600">{progress}%</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-3">
                            <div className="bg-teal-600 h-3 rounded-full transition-all duration-500 shadow-sm" style={{ width: `${progress}%` }} />
                        </div>
                        {lastSaved &&
            <p className="text-xs text-green-600 mt-3 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" />
                                הטופס נשמר אוטומטית ב-{lastSaved.toLocaleTimeString('he-IL')}
                            </p>
            }
                    </div>
                    <div className="md:hidden mb-6 flex gap-2 justify-between">
                        {['general', 'location', 'media', 'contact'].map((tab) =>
            <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-2 px-2 text-xs font-bold rounded-lg transition-all ${activeTab === tab ? 'bg-teal-600 text-white shadow-md' : 'bg-slate-100 text-slate-600'}`}>
                                {tab === 'general' && '1️⃣'}{tab === 'location' && '2️⃣'}{tab === 'media' && '3️⃣'}{tab === 'contact' && '4️⃣'}
                            </button>
            )}
                    </div>
                </>
        }
            
            {/* Header for existing business */}
            {business && !isWizardDraft && !embedded &&
        <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">ערוך את העסק שלך</h2>
                    {business.has_pending_changes &&
          <div className="bg-blue-50 border-r-4 border-blue-500 p-4 mt-3 rounded-lg shadow-sm">
                            <div className="flex items-start">
                                <Info className="w-5 h-5 text-blue-600 ml-3 mt-0.5" />
                                <div>
                                    <h3 className="font-bold text-blue-900">אתה צופה בגרסה הערוכה (ממתינה לאישור)</h3>
                                    <p className="text-blue-800 text-sm mt-1">השינויים שביצעת נקלטו במערכת וממתינים לאישור מנהל.<br />בטופס זה מוצגים הנתונים המעודכנים ששלחת. באתר עצמו, העסק עדיין מופיע בגרסתו הקודמת עד לאישור.</p>
                                </div>
                            </div>
                        </div>
          }
                </div>
        }
            
            {!business && !submitButtonText && !embedded &&
        <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">הוספת עסק חדש</h2>
                    <p className="text-gray-600">לאחר שליחת הטופס, העסק יישלח לאישור המנהל ויופיע באתר לאחר מכן.</p>
                </div>
        }
            
            <form onSubmit={embedded ? (e) => e.preventDefault() : handleSubmit} className="flex flex-col md:flex-row gap-6 items-start h-full text-right" dir="rtl">
                {/* Sidebar Navigation */}
                <div hidden={embedded} className="w-full md:w-64 flex-shrink-0 bg-white md:bg-transparent rounded-xl md:sticky md:top-[var(--area-side-top,1rem)] z-10 md:max-h-[calc(90vh-var(--area-side-top,2rem))] md:overflow-y-auto md:overscroll-contain">
                    <div className="hidden md:block">
                        <Accordion type="multiple" defaultValue={["general"]} className="w-full bg-white border border-slate-200 rounded-xl p-2">
                            <AccordionItem value="general" className="border-none">
                                <AccordionTrigger className="hover:no-underline hover:bg-slate-50 px-3 py-2 rounded-lg data-[state=open]:bg-teal-50 data-[state=open]:text-teal-700">
                                    <div className="flex items-center gap-2"><Building2 className="w-4 h-4" /><span className="text-base font-bold">פרטים כלליים</span></div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-1 pb-0">
                                    <div className="space-y-1 pr-2">
                                        {[
                      { id: 'name', label: 'שם העסק', field: 'name', selector: '#name' },
                      { id: 'description', label: 'תיאור קצר', field: 'description', selector: '#description' },
                      { id: 'detailed', label: 'תיאור מפורט', field: 'detailed_description', selector: '.ql-container' },
                      { id: 'categories', label: 'קטגוריות', field: 'categories', selector: '[placeholder="חפש או צור תגית חדשה..."]' },
                      { id: 'referral', label: 'מקור הגעה', field: 'referral_source', selector: '[placeholder="איך שמעת עלינו?"]' }].
                      map((item) =>
                      <button key={item.id} type="button" onClick={() => {setActiveTab("general");setTimeout(() => document.querySelector(item.selector)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${item.field === 'categories' ? formData.categories?.length > 0 ? 'bg-green-500' : 'bg-slate-300' : formData[item.field] ? 'bg-green-500' : 'bg-slate-300'}`} />
                                                {item.label}
                                            </button>
                      )}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                            <AccordionItem value="location" className="border-none">
                                <AccordionTrigger className="hover:no-underline hover:bg-slate-50 px-3 py-2 rounded-lg data-[state=open]:bg-teal-50 data-[state=open]:text-teal-700">
                                    <div className="flex items-center gap-2"><MapPinned className="w-4 h-4" /><span className="text-base font-bold">מיקום וכתובת</span></div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-1 pb-0">
                                    <div className="space-y-1 pr-2">
                                        <button type="button" onClick={() => {setActiveTab("location");setTimeout(() => document.querySelector('[placeholder="חפש עיר או אזור..."]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.locations?.length > 0 ? 'bg-green-500' : 'bg-slate-300'}`} />אזורי פעילות וערים
                                        </button>
                                        <button type="button" onClick={() => {setActiveTab("location");setTimeout(() => document.querySelector('[placeholder="בחר עיר"]')?.closest('.border.rounded-lg')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.addresses?.some((a) => a.street) ? 'bg-green-500' : 'bg-slate-300'}`} />כתובות פיזיות
                                        </button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                            <AccordionItem value="media" className="border-none">
                                <AccordionTrigger className="hover:no-underline hover:bg-slate-50 px-3 py-2 rounded-lg data-[state=open]:bg-teal-50 data-[state=open]:text-teal-700">
                                    <div className="flex items-center gap-2"><FileImage className="w-4 h-4" /><span className="text-base font-bold">מדיה וקבצים</span></div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-1 pb-0">
                                    <div className="space-y-1 pr-2">
                                        <button type="button" onClick={() => {setActiveTab("media");}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.image_urls?.length > 0 ? 'bg-green-500' : 'bg-slate-300'}`} />תמונות העסק
                                        </button>
                                        <button type="button" onClick={() => {setActiveTab("media");}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.business_video_url ? 'bg-green-500' : 'bg-slate-300'}`} />סרטון העסק
                                        </button>
                                        <button type="button" onClick={() => {setActiveTab("media");}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.pdf_files?.length > 0 ? 'bg-green-500' : 'bg-slate-300'}`} />קבצי PDF
                                        </button>
                                        <button type="button" onClick={() => {setActiveTab("media");}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.temporary_image_url ? 'bg-green-500' : 'bg-slate-300'}`} />תמונה זמנית למבצע
                                        </button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                            <AccordionItem value="contact" className="border-none">
                                <AccordionTrigger className="hover:no-underline hover:bg-slate-50 px-3 py-2 rounded-lg data-[state=open]:bg-teal-50 data-[state=open]:text-teal-700">
                                    <div className="flex items-center gap-2"><Contact className="w-4 h-4" /><span className="text-base font-bold">יצירת קשר</span></div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-1 pb-0">
                                    <div className="space-y-1 pr-2">
                                        <button type="button" onClick={() => {setActiveTab("contact");setTimeout(() => document.querySelector('[placeholder="050-1234567"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.phone_numbers?.some((p) => p.number) ? 'bg-green-500' : 'bg-slate-300'}`} />מספרי טלפון
                                        </button>
                                        <button type="button" onClick={() => {setActiveTab("contact");setTimeout(() => document.getElementById('website_url')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.website_url ? 'bg-green-500' : 'bg-slate-300'}`} />אתר אינטרנט
                                        </button>
                                        <button type="button" onClick={() => {setActiveTab("contact");setTimeout(() => document.getElementById('accept_contact')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.accept_contact_from_website ? 'bg-green-500' : 'bg-slate-300'}`} />קבלת פניות מהאתר
                                        </button>
                                        <button type="button" onClick={() => {setActiveTab("contact");setTimeout(() => document.getElementById('opening_hours_section')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);}} className="w-full text-right px-3 py-3 text-xl text-slate-700 hover:text-teal-700 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${formData.opening_hours ? 'bg-green-500' : 'bg-slate-300'}`} />שעות פתיחה ושירות
                                        </button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 w-full space-y-6">
                    <TabsRoot value={activeTab} className="w-full">
                        {/* Tab 1: General Info */}
                        <Pane value="general" className="mt-0 space-y-6">
                            <div hidden={!show('basic')}>
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">פרטי העסק הבסיסיים</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">שם העסק, תיאור וקטגוריות</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            {formData.name && <CheckCircle className="w-4 h-4 text-green-500" />}
                                            <Label htmlFor="name" className="text-base md:text-2xl font-bold text-slate-800">שם העסק <span className="text-red-500">*</span></Label>
                                        </div>
                                        <Input id="name" value={formData.name} onChange={(e) => handleChange('name', e.target.value)} onBlur={(e) => handleNameBlur(e.target.value)} placeholder="לדוגמא: פרסום המונים" className="text-sm md:text-xl text-right" dir="rtl" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            <Button type="button" variant="ghost" size="sm" className="h-6 text-xs text-purple-600 hover:text-purple-700 hover:bg-purple-50 hidden" onClick={() => handleAiGenerate('description')} disabled={isAiGenerating['description']}>
                                                {isAiGenerating['description'] ? <Loader2 className="w-3 h-3 animate-spin ml-1" /> : <Sparkles className="w-3 h-3 ml-1" />}AI נסח עבורי עם
                                            </Button>
                                            <Label htmlFor="description" className="text-base md:text-2xl font-bold text-slate-800">תיאור קצר (יוצג בכרטיס)</Label>
                                        </div>
                                        <p className="text-xs text-slate-500 mb-2">התיאור הקצר מיועד להסביר בקצרה את מהות העסק. לתיאור מפורט ומלא השתמשו בשדה 'תיאור העסק' – ללא הגבלת אורך.</p>
                                        <Textarea id="description" value={formData.description} onChange={(e) => {
                                          const MAX_WORDS = 10;
                                          const words = e.target.value.trim().split(/\s+/).filter(Boolean);
                                          if (words.length > MAX_WORDS) {
                                            handleChange('description', words.slice(0, MAX_WORDS).join(' '));
                                            setShortDescLimitError(true);
                                          } else {
                                            handleChange('description', e.target.value);
                                            if (shortDescLimitError) setShortDescLimitError(false);
                                          }
                                        }} placeholder="תיאור קצר ומושך..." rows={2} className="text-sm md:text-2xl text-right" dir="rtl" />
                                        <div className="flex items-center justify-between mt-2">
                                          <span className={`text-base md:text-lg font-bold px-3 py-1 rounded-lg ${(formData.description || '').trim().split(/\s+/).filter(Boolean).length >= 10 ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
                                            {(formData.description || '').trim().split(/\s+/).filter(Boolean).length}/10 מילים
                                          </span>
                                          {shortDescLimitError && (
                                            <span className="text-base md:text-lg font-bold text-red-600 bg-red-50 border-2 border-red-300 px-3 py-1 rounded-lg animate-pulse">⚠ הגעת למקסימום 10 מילים – לא ניתן להוסיף מילים נוספות. לתיאור מפורט השתמשו בשדה 'תיאור מפורט'.</span>
                                          )}
                                        </div>
                                        {aiMessages['description'] &&
                      <div dir="rtl" className={`mt-2 p-3 rounded-lg text-sm flex items-start gap-2 text-right ${aiMessages['description'].type === 'error' ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'}`}>
                                                {aiMessages['description'].type === 'error' ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                                                <span className="flex-1">{aiMessages['description'].text}</span>
                                            </div>
                      }
                                    </div>
                                    <div>
                                        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                            <Label className="text-base md:text-2xl font-bold text-slate-800">תיאור מפורט על העסק</Label>
                                            <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-sm text-purple-600 hover:text-purple-700 hover:bg-purple-50" onClick={() => handleAiGenerate('detailed_description')} disabled={isAiGenerating['detailed_description']}>
                                                {isAiGenerating['detailed_description'] ? <Loader2 className="w-3 h-3 animate-spin ml-1" /> : <Sparkles className="w-3 h-3 ml-1" />}כתוב תיאור מלא עם AI
                                            </Button>
                                        </div>
                                        <div className="border rounded-md" dir="rtl" translate="no">
                                            <ReactQuill theme="snow" value={formData.detailed_description} onChange={(value) => handleChange('detailed_description', value)} modules={quillModules} formats={quillFormats} placeholder="הוסף מידע מפורט על העסק..." style={{ minHeight: '200px', textAlign: 'right', direction: 'rtl' }} className="[direction:rtl] [&_.ql-container]:text-right [&_.ql-editor]:text-right" />
                                        </div>
                                        {aiMessages['detailed_description'] &&
                      <div dir="rtl" className={`mt-2 p-3 rounded-lg text-sm flex items-start gap-2 text-right ${aiMessages['detailed_description'].type === 'error' ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'}`}>
                                                {aiMessages['detailed_description'].type === 'error' ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                                                <span className="flex-1">{aiMessages['detailed_description'].text}</span>
                                            </div>
                      }
                                    </div>
                                </CardContent>
                            </Card>
                            </div>

                            <div hidden={!show('category')}>
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">קטגוריה ותגיות</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">בחר קטגוריה ראשית ותת-קטגוריה, ולאחר מכן הוסף תגיות רלוונטיות לחשיפה מרבית</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    {/* שלב 1+2: קטגוריות ותת-קטגוריות — מוצג בהיררכיה */}
                                    <div>
                                        {!selectedSuperCategory ?
                      <>
                                                <Label className="text-base md:text-xl font-bold text-slate-800 mb-2 block">
                                                    1. בחר קטגוריה ראשית <span className="text-red-500">*</span>
                                                </Label>
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2" dir="rtl">
                                                    {[...superCategories].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he')).map((sc) =>
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => {
                              setSelectedSuperCategory(sc.id);
                              handleChange('sub_category', '');
                            }}
                            className="p-3 rounded-xl border-2 border-slate-200 bg-white hover:border-teal-300 text-slate-700 text-sm font-medium text-right transition-all">
                            
                                                            {sc.name}
                                                        </button>
                          )}
                                                </div>
                                            </> :
                      (() => {
                        const sc = superCategories.find((s) => s.id === selectedSuperCategory);
                        const subs = sc?.sub_categories || [];
                        return (
                          <div>
                                                    <button
                              type="button"
                              onClick={() => {
                                setSelectedSuperCategory(null);
                                handleChange('sub_category', '');
                              }}
                              className="flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-900 mb-3 bg-teal-50 border border-teal-200 rounded-lg px-3 py-1.5 transition-all hover:bg-teal-100">
                              
                                                        <ChevronRight className="w-4 h-4" />
                                                        חזור לקטגוריות ראשיות
                                                        <span className="text-slate-500 font-normal">| נבחר: {sc?.name}</span>
                                                    </button>
                                                    {subs.length > 0 &&
                            <>
                                                            <Label className="text-base md:text-xl font-bold text-slate-800 mb-2 block">
                                                                2. בחר תת-קטגוריה <span className="text-red-500">*</span> <span className="text-slate-400 font-normal text-sm">(אפשר לבחור כמה)</span>
                                                            </Label>
                                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2" dir="rtl">
                                                                {[...subs].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he')).map((sub, idx) =>
                                <button
                                  key={idx}
                                  type="button"
                                  aria-pressed={formData.sub_category === sub.name || (formData.categories || []).includes(sub.name)}
                                  onClick={() => {
                                    // several sub-categories: the first stays in sub_category, the rest go into categories (her call, 21.11.2026)
                                    const cats = formData.categories || [];
                                    const on = formData.sub_category === sub.name || cats.includes(sub.name);
                                    if (on) {
                                      const restCats = cats.filter((c) => c !== sub.name);
                                      handleChange('categories', restCats);
                                      if (formData.sub_category === sub.name) {
                                        const subNames = subs.map((x) => x.name);
                                        handleChange('sub_category', restCats.find((c) => subNames.includes(c)) || '');
                                      }
                                    } else {
                                      handleChange('categories', [...cats, sub.name]);
                                      if (!formData.sub_category || formData.main_category !== sc.name) handleChange('sub_category', sub.name);
                                      handleChange('main_category', sc.name);
                                    }
                                  }}
                                  className={`p-3 rounded-xl border-2 text-sm font-medium text-right transition-all ${formData.sub_category === sub.name || (formData.categories || []).includes(sub.name) ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white hover:border-teal-300 text-slate-700'}`}>
                                  
                                                                        {sub.name}
                                                                    </button>
                                )}
                                                            </div>
                                                        </>
                            }
                                                </div>);

                      })()}
                                    </div>

                                    {/* שלב 2: תגיות */}
                                    <div>
                                        <div className="flex items-center gap-3 my-2">
                                            <div className="flex-1 h-px bg-slate-200" />
                                            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest whitespace-nowrap">שלב 2</span>
                                            <div className="flex-1 h-px bg-slate-200" />
                                        </div>
                                        <div className="mb-2 flex flex-col-reverse items-start gap-2 sm:mb-1 sm:flex-row sm:items-center sm:justify-between">
                                            <Button type="button" className="h-9 shrink-0 px-4 text-sm font-bold bg-gradient-to-l from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white shadow-md hover:shadow-lg transition-all rounded-lg" onClick={handleGenerateTags} disabled={isGeneratingTags}>
                                                {isGeneratingTags ? <Loader2 className="w-4 h-4 animate-spin ml-1" /> : <Sparkles className="w-4 h-4 ml-1" />} צור תגיות עם AI
                                            </Button>
                                            <Label className="text-base md:text-xl font-bold text-slate-800 block">
                                                בחירת תגיות <span className="text-slate-400 font-normal text-sm">(מומלץ לבחור כמה שיותר לחשיפה טובה יותר)</span>
                                            </Label>
                                        </div>
                                        <p className="text-xs text-slate-500 mb-3" dir="rtl">הקלד לחיפוש תגית קיימת, או לחץ <kbd className="px-1 py-0.5 bg-slate-100 border border-slate-300 rounded text-xs font-mono">Enter</kbd> ליצירת תגית חדשה</p>
                                        {tagsMessage &&
                      <div dir="rtl" className={`mb-3 p-3 rounded-lg text-sm flex items-start gap-2 ${tagsMessage.type === 'error' ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'}`}>
                                                {tagsMessage.type === 'error' ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}{tagsMessage.text}
                                            </div>
                      }
                                        <div className="relative mb-2">
                                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                            <Input
                          placeholder="חפש או צור תגית חדשה..."
                          value={categorySearch}
                          onChange={(e) => setCategorySearch(e.target.value)}
                          onKeyDown={async (e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const trimmed = categorySearch.trim();
                              if (!trimmed) return;
                              if (!availableCategories.includes(trimmed)) {
                                await base44.entities.Category.create({ name: trimmed }).catch(() => {});
                                setAvailableCategories((prev) => [...prev, trimmed].sort());
                              }
                              handleMultiSelectToggle('categories', trimmed, true);
                              setCategorySearch('');
                            }
                          }}
                          className="pr-10 text-sm text-right"
                          dir="rtl" />
                        
                                        </div>
                                        {categorySearch.trim() &&
                      <div className="border rounded-xl bg-white shadow-sm max-h-48 overflow-y-auto mb-2" dir="rtl">
                                                {availableCategories.filter((item) => item.includes(categorySearch.trim()) && !(formData.categories || []).includes(item)).length === 0 ?
                        <div className="p-3 text-sm text-slate-500 flex items-center gap-2">
                                                        <Plus className="w-4 h-4 text-teal-600" />
                                                        לחץ Enter ליצירת תגית: <strong className="text-teal-700">{categorySearch.trim()}</strong>
                                                    </div> :

                        availableCategories.filter((item) => item.includes(categorySearch.trim()) && !(formData.categories || []).includes(item)).map((item) =>
                        <button
                          key={item}
                          type="button"
                          onClick={() => {handleMultiSelectToggle('categories', item, true);setCategorySearch('');}}
                          className="w-full text-right px-4 py-2.5 text-sm hover:bg-teal-50 hover:text-teal-800 transition-colors border-b border-slate-50 last:border-0">
                          
                                                            {item}
                                                        </button>
                        )
                        }
                                            </div>
                      }
                                        {formData.categories && formData.categories.length > 0 &&
                      <div className="flex flex-wrap gap-2 mt-2">
                                                {formData.categories.map((cat, i) =>
                        <Badge key={i} variant="outline" className="bg-teal-50 text-teal-800 border-teal-200 flex items-center gap-1 py-1 px-2">
                                                        <Tag className="w-3 h-3" />{cat}
                                                        <button type="button" onClick={() => handleMultiSelectToggle('categories', cat, false)} className="mr-1 hover:text-red-500"><X className="w-3 h-3" /></button>
                                                    </Badge>
                        )}
                                            </div>
                      }
                                    </div>
                                </CardContent>
                            </Card>
                            </div>

                            <div hidden={!show('referral')}>
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader><CardTitle className="text-lg md:text-3xl font-bold">איך שמעת על האתר שלנו ? (אופציונלי)</CardTitle></CardHeader>
                                <CardContent>
                                    <Textarea placeholder="איך שמעת עלינו?" value={formData.referral_source || ''} onChange={(e) => handleChange('referral_source', e.target.value)} rows={2} className="text-2xl text-right" dir="rtl" />
                                </CardContent>
                            </Card>
                            </div>
                            
                            <div className={embedded ? "hidden" : "flex justify-start"}>
                                <Button type="button" onClick={() => setActiveTab("location")} className="bg-teal-600 hover:bg-teal-700 text-white text-lg md:text-xl px-6 py-3 h-auto">
                                    המשך למיקום <ArrowDown className="w-4 h-4 mr-2 rotate-90" />
                                </Button>
                            </div>
                        </Pane>

                        {/* Tab 2: Location */}
                        <Pane value="location" className="mt-0 space-y-6">
                            <div hidden={!show('locations')}>
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">אזורי פעילות וערים</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">בחר היכן העסק פועל</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <CityAutocomplete selectedLocations={formData.locations} onChange={(newLocations) => {
                      handleChange('locations', newLocations);
                      const updatedAddresses = (formData.addresses || []).filter((addr) => newLocations.includes(addr.city));
                      if (updatedAddresses.length !== (formData.addresses || []).length) handleChange('addresses', updatedAddresses);
                    }} />
                                </CardContent>
                            </Card>
                            </div>

                            <div hidden={!show('addresses')}>
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">כתובות פיזיות</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">הוסף כתובת מדויקת (רחוב ומספר) עבור הערים שנבחרו</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {(!formData.locations || formData.locations.length === 0) &&
                    <div className="bg-pink-50 border border-pink-300 rounded-lg p-3 text-sm text-pink-800">💡 בחר תחילה עיר או מיקום בשדה למעלה</div>
                    }
                                    {formData.locations && formData.locations.length > 0 &&
                    <>
                                            {formData.locations.every((loc) => REGIONS.includes(loc)) &&
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700"><p>💡 ניתן להוסיף כתובות רק עבור ערים ספציפיות, לא אזורים כלליים.</p></div>
                      }
                                            {formData.addresses && formData.addresses.length > 0 &&
                      <div className="space-y-3">
                                                    {formData.addresses.map((address, index) =>
                        <div key={index} className="border rounded-lg p-4 bg-gray-50 flex flex-col md:flex-row gap-4 items-start md:items-center">
                                                            <div className="flex-1 w-full md:w-auto">
                                                                <Label className="text-sm md:text-xl font-semibold text-gray-700">עיר</Label>
                                                                <Select value={address.city} onValueChange={(value) => handleAddressChange(index, 'city', value)}>
                                                                    <SelectTrigger className="bg-white text-sm md:text-xl"><SelectValue placeholder="בחר עיר" /></SelectTrigger>
                                                                    <SelectContent>
                                                                        {formData.locations.filter((loc) => !REGIONS.includes(loc)).map((city) => <SelectItem key={city} value={city}>{city}</SelectItem>)}
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                            <div className="flex-[2] w-full md:w-auto">
                                                                <Label className="text-sm md:text-xl font-semibold text-gray-700">רחוב</Label>
                                                                <StreetAutocomplete cityName={address.city} value={address.street || ''} onChange={(street) => handleAddressChange(index, 'street', street)} placeholder="שם רחוב" className="text-sm md:text-xl" />
                                                            </div>
                                                            <div className="w-full md:w-24">
                                                                <Label className="text-sm md:text-xl font-semibold text-gray-700">מספר</Label>
                                                                <Input placeholder="מס'" value={address.number || ''} onChange={(e) => handleAddressChange(index, 'number', e.target.value)} className="bg-white text-sm md:text-xl" dir="rtl" />
                                                            </div>
                                                            <Button type="button" variant="ghost" size="icon" onClick={() => removeAddress(index)} className="text-red-500 hover:text-red-700 mt-4 md:mt-0"><Trash2 className="w-4 h-4" /></Button>
                                                        </div>
                        )}
                                                </div>
                      }
                                            {formData.locations.some((loc) => !REGIONS.includes(loc)) &&
                      <Button type="button" variant="outline" size="sm" onClick={addAddress} className="w-full border-dashed">
                                                    <Plus className="w-4 h-4 ml-2" />הוסף כתובת חדשה
                                                </Button>
                      }
                                        </>
                    }
                                </CardContent>
                            </Card>
                            </div>
                            
                            <div className={embedded ? "hidden" : "flex justify-between"}>
                                <Button type="button" onClick={() => setActiveTab("media")} className="bg-teal-600 hover:bg-teal-700 text-white text-lg md:text-xl px-6 py-3 h-auto">המשך למדיה <ArrowDown className="w-4 h-4 mr-2 rotate-90" /></Button>
                                <Button type="button" variant="outline" onClick={() => setActiveTab("general")} className="text-lg md:text-xl px-6 py-3 h-auto">חזור</Button>
                            </div>
                        </Pane>

                        {/* Tab 3: Media */}
                        <Pane value="media" className="mt-0 space-y-6">
                            <div hidden={!show('images')}>
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-[rgba(251,196,3,0.55)] bg-[#fffbeb] px-4 py-3.5 text-right" dir="rtl">
                                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--ds-yellow,#fbc403)] text-[var(--ds-blue,#11457a)]"><EyeOff className="h-4 w-4" /></span>
                                        <div className="min-w-0">
                                            <p className="text-[15px] font-bold text-[var(--ds-blue,#11457a)]">אילו תמונות אפשר להעלות</p>
                                            <p className="mt-0.5 text-sm leading-relaxed text-slate-600">האתר משרת את הקהילה החרדית, ולכן <b className="text-[var(--ds-blue,#11457a)]">אין להעלות תמונות שמופיעות בהן נשים או ילדות מעל גיל 3</b>. תמונות כאלה גורמות לחסימת האתר ברשתות המסוננות, ויוסרו מהדף.</p>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <div className="text-right">
                                            <CardTitle className="text-lg md:text-3xl font-bold">תמונות</CardTitle>
                                            <CardDescription className="text-sm md:text-lg">תמונת קאבר לכרטיס העסק, ותמונות לדף העסק.</CardDescription>
                                        </div>
                                        {!embedded && <Button type="button" variant="outline" size="sm" className="text-purple-600 border-purple-200 hover:bg-purple-50" onClick={handleGenerateLogo} disabled={isGeneratingLogo}>
                                            {isGeneratingLogo ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <Sparkles className="w-4 h-4 ml-2" />}צור לוגו עם AI
                                        </Button>}
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {isUploading &&
                    <div className="flex flex-col items-center justify-center gap-3 bg-teal-50 border-2 border-teal-300 rounded-xl p-6 mb-4 text-center">
                                            <Loader2 className="w-10 h-10 text-teal-600 animate-spin" />
                                            <p className="text-teal-800 font-bold text-base">מעלה את התמונה לשרת...</p>
                                            <p className="text-teal-600 text-sm">זה עשוי לקחת מספר שניות — נא להמתין ולא לסגור את הדף</p>
                                        </div>
                    }
                                    {/* right: the cover (image_urls[0], shown on the business card) · left: the page images */}
                                    <div className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" dir="rtl">
                                        <section className="flex flex-col gap-3 self-start rounded-xl bg-[var(--ds-surface-blue,#eef3f9)] p-4">
                                            <div>
                                                <h4 className="text-base md:text-xl font-bold text-[var(--ds-blue,#11457a)]">תמונת קאבר</h4>
                                                <p className="mt-1 text-sm text-slate-600">התמונה הזו תופיע בכרטיס החיצוני של העסק.</p>
                                                <p className="mt-2.5 rounded-lg border border-[rgba(251,196,3,0.55)] bg-[#fffbeb] px-3 py-2 text-[15px] font-bold leading-snug text-[var(--ds-blue,#11457a)]">יש להעלות תמונת אווירה רוחבית, <span className="underline decoration-[#fbc403] decoration-2 underline-offset-4">ולא תמונת פרסום</span>.</p>
                                                <p className="mt-1 text-xs font-semibold text-slate-500">גודל מומלץ: 1600×1000 פיקסלים (יחס 8:5)</p>
                                            </div>
                                            {(formData.image_urls || []).length > 0
                                              ? [formData.image_urls[0]].map((url, index) => {
                        const isHidden = (formData.hidden_image_urls || []).includes(url);
                        return (
                          <div key={url + index} className={`relative group ${index === 0 ? 'aspect-[8/5]' : 'aspect-[210/297]'} rounded-lg overflow-hidden border-2 ${isHidden ? 'border-orange-400 opacity-60' : 'border-slate-200'}`}>
                                                    <img src={url} alt={index === 0 ? 'תמונת קאבר' : `תמונה ${index}`} className="w-full h-full object-cover cursor-zoom-in" onClick={() => setLightboxUrl(url)} />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 flex-wrap p-1">
                                                        {index > 1 && <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => moveImageUp(index)}><ArrowUp className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">הקדמה בסדר</TooltipContent></Tooltip>}
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => setLightboxUrl(url)}><ZoomIn className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">תצוגה מלאה</TooltipContent></Tooltip>
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => handleDownload(url, `image-${index + 1}.jpg`)}><Download className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">הורד תמונה</TooltipContent></Tooltip>
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" className={`h-7 w-7 ${isHidden ? 'bg-orange-500 hover:bg-orange-600 text-white' : 'bg-white hover:bg-slate-100 text-slate-700'}`} onClick={() => toggleImageVisibility(url)}>{isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}</Button></TooltipTrigger><TooltipContent side="bottom">{isHidden ? 'הצג בדף העסק' : 'הסתר מדף העסק'}</TooltipContent></Tooltip>
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="destructive" className="h-7 w-7" onClick={() => handleRemoveImage(index)}><Trash2 className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">מחק תמונה</TooltipContent></Tooltip>
                                                    </div>
                                                    {isHidden && <div className="absolute bottom-1 right-1 bg-orange-500 text-white text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1"><EyeOff className="w-2.5 h-2.5" /> מוסתר</div>}
                                                </div>);
                      })
                                              : (
                                            <Label className="relative aspect-[8/5] flex flex-col items-center justify-center overflow-hidden border-2 border-dashed border-slate-300 bg-white rounded-lg cursor-pointer hover:border-[var(--ds-blue,#11457a)] transition-colors">
                                                <img src={topicCover} alt="" className="absolute inset-0 h-full w-full object-cover" />
                                                <span className="relative inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-[var(--ds-blue,#11457a)] shadow-md"><Upload className="w-4 h-4" />{isUploading ? 'מעלה...' : 'העלאת תמונת קאבר'}</span>
                                                <Input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} disabled={isUploading} />
                                            </Label>
                                              )}
                                            {(formData.image_urls || []).length > 0 && (
                                            <Label className="inline-flex cursor-pointer items-center gap-2 self-start rounded-full bg-white px-4 py-2 text-sm font-bold text-[var(--ds-blue,#11457a)] ring-1 ring-slate-200 hover:ring-[var(--ds-blue,#11457a)]">
                                                <Upload className="w-4 h-4" />{isUploading ? 'מעלה...' : 'החלפת הקאבר'}
                                                <Input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} disabled={isUploading} />
                                            </Label>
                                            )}
                                            {(formData.image_urls || []).length === 0 && <p className="text-sm leading-snug text-slate-600">עד שתעלו תמונה, תופיע כאן אוטומטית תמונת הנושא של התחום שלכם.</p>}
                                            {(formData.image_urls || []).length > 0 && <label className={`flex cursor-pointer items-start gap-3 rounded-lg border bg-white p-3 transition-colors ${usesTopicCover ? 'border-[var(--ds-blue,#11457a)]' : 'border-slate-200 hover:border-[rgba(17,69,122,0.4)]'}`}>
                                                <input type="checkbox" checked={usesTopicCover} onChange={(e) => toggleTopicCover(e.target.checked)} disabled={isUploading}
                                                  className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[#11457a]" />
                                                <span className="min-w-0 flex-1 text-sm leading-snug text-slate-600">
                                                    <b className="block text-[var(--ds-blue,#11457a)]">אין לכם תמונה מתאימה?</b>
                                                    סמנו וי ותופיע תמונת נושא ברירת מחדל המתאימה לתחומכם.
                                                </span>
                                                {!usesTopicCover && <img src={topicCover} alt="" className="aspect-[8/5] w-[88px] shrink-0 rounded-md object-cover" />}
                                            </label>}
                                        </section>

                                        {/* the ?field=images deep link from the reminder emails scrolls here */}
                                        <section id="business-images-upload" className="flex flex-col gap-3">
                                            <div>
                                                <h4 className="text-base md:text-xl font-bold text-[var(--ds-blue,#11457a)]">תמונות העסק</h4>
                                                <p className="mt-1 text-sm text-slate-600">מומלץ להעלות תמונות של מוצרים, תמונות אווירה וכדומה.</p>
                                                <p className="mt-1 text-xs font-semibold text-slate-500">גודל מומלץ: A4 לאורך (1240×1754 פיקסלים) · עד {MAX_PAGE_IMAGES} תמונות <span className="text-[var(--ds-blue,#11457a)]">({Math.max(0, (formData.image_urls || []).length - 1)}/{MAX_PAGE_IMAGES})</span></p>
                                            </div>
                                            <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg transition-colors ${dragOverImages ? 'outline-dashed outline-2 outline-teal-400 bg-teal-50/30 p-1' : ''}`} onDragOver={(e) => {e.preventDefault();setDragOverImages(true);}} onDragEnter={(e) => {e.preventDefault();setDragOverImages(true);}} onDragLeave={() => setDragOverImages(false)} onDrop={handleImagesDropFromTemp}>
                                                {(formData.image_urls || []).map((url, index) => {
                        const isHidden = (formData.hidden_image_urls || []).includes(url);
                        return (
                          <div key={url + index} className={`relative group ${index === 0 ? 'aspect-[8/5]' : 'aspect-[210/297]'} rounded-lg overflow-hidden border-2 ${isHidden ? 'border-orange-400 opacity-60' : 'border-slate-200'}`}>
                                                    <img src={url} alt={index === 0 ? 'תמונת קאבר' : `תמונה ${index}`} className="w-full h-full object-cover cursor-zoom-in" onClick={() => setLightboxUrl(url)} />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 flex-wrap p-1">
                                                        {index > 1 && <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => moveImageUp(index)}><ArrowUp className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">הקדמה בסדר</TooltipContent></Tooltip>}
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => setLightboxUrl(url)}><ZoomIn className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">תצוגה מלאה</TooltipContent></Tooltip>
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => handleDownload(url, `image-${index + 1}.jpg`)}><Download className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">הורד תמונה</TooltipContent></Tooltip>
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" className={`h-7 w-7 ${isHidden ? 'bg-orange-500 hover:bg-orange-600 text-white' : 'bg-white hover:bg-slate-100 text-slate-700'}`} onClick={() => toggleImageVisibility(url)}>{isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}</Button></TooltipTrigger><TooltipContent side="bottom">{isHidden ? 'הצג בדף העסק' : 'הסתר מדף העסק'}</TooltipContent></Tooltip>
                                                        <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="destructive" className="h-7 w-7" onClick={() => handleRemoveImage(index)}><Trash2 className="w-3 h-3" /></Button></TooltipTrigger><TooltipContent side="bottom">מחק תמונה</TooltipContent></Tooltip>
                                                    </div>
                                                    {isHidden && <div className="absolute bottom-1 right-1 bg-orange-500 text-white text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1"><EyeOff className="w-2.5 h-2.5" /> מוסתר</div>}
                                                </div>);
                      }).slice(1)}
                                                {(formData.image_urls || []).length < MAX_PAGE_IMAGES + 1 && (
                                                <Label className="aspect-[210/297] flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                                                    <Upload className="w-8 h-8 text-slate-400 mb-2" />
                                                    <span className="text-sm text-slate-500">{isUploading ? 'מעלה...' : 'הוספת תמונה'}</span>
                                                    <Input type="file" multiple accept="image/*" className="hidden" onChange={handleImageUpload} disabled={isUploading} />
                                                </Label>
                                                )}
                                            </div>
                                        </section>
                                    </div>
                                </CardContent>
                            </Card>
                            </div>

                            <div hidden={!show('video')}
                              onDragOver={(e) => { e.preventDefault(); setDragOverVideo(true); }}
                              onDragEnter={(e) => { e.preventDefault(); setDragOverVideo(true); }}
                              onDragLeave={() => setDragOverVideo(false)}
                              onDrop={handleVideoDropFromTemp}
                              className={`rounded-2xl transition-colors ${dragOverVideo ? 'ring-4 ring-teal-400 ring-offset-2 bg-teal-50/60' : ''}`}
                              title="גרור לכאן סרטון מהמבצע הזמני"
                            >
                              <BusinessVideoCard videoUrl={formData.business_video_url} isUploading={isVideoUploading} onUpload={handleVideoUpload} onRemove={handleRemoveVideo} />
                            </div>

                            <div hidden={!show('pdfs')}>
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold text-right" dir="rtl">קבצי PDF (מודעת פרסום/קטלוגים)</CardTitle>
                                    <CardDescription className="text-sm md:text-lg text-right" dir="rtl">עד 3 קבצים</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div onDragOver={(e) => {e.preventDefault();setDragOverPdf(true);}} onDragEnter={(e) => {e.preventDefault();setDragOverPdf(true);}} onDragLeave={() => setDragOverPdf(false)} onDrop={handlePdfDropFromTemp} className={`space-y-2 rounded-lg transition-colors ${dragOverPdf ? 'outline-dashed outline-2 outline-blue-400 bg-blue-50/50 p-1' : ''}`}>
                                        {(formData.pdf_files || []).map((pdf, index) =>
                      <div key={index} draggable="true" onDragStart={(e) => handlePdfDragToTemp(e, pdf.url)} onMouseDown={(e) => {e.currentTarget.setAttribute('draggable', 'true');}} className={`flex items-center gap-3 p-3 rounded border cursor-grab active:cursor-grabbing ${pdf.hidden ? 'bg-orange-50 border-orange-200 opacity-70' : 'bg-blue-50 border-blue-100'}`}>
                                                <div className="flex-1 text-right" onMouseDown={(e) => e.stopPropagation()}>
                                                    <Input value={pdf.name} onChange={(e) => handlePdfNameChange(index, e.target.value)} placeholder="שם לקובץ (חובה)" className="bg-white h-8 text-sm md:text-xl" dir="rtl" onMouseDown={(e) => e.stopPropagation()} />
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <p className="text-xs text-slate-500 truncate">{pdf.original_filename}</p>
                                                        {pdf.hidden && <span className="text-xs text-orange-600 font-medium flex items-center gap-0.5"><EyeOff className="w-3 h-3" /> מוסתר</span>}
                                                    </div>
                                                </div>
                                                <FileText className={`w-8 h-8 flex-shrink-0 ${pdf.hidden ? 'text-orange-400' : 'text-blue-500'}`} />
                                                <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" onClick={() => setPdfPreviewUrl(pdf.url)} className="text-blue-600 hover:text-blue-800"><Eye className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="top">צפה בקובץ</TooltipContent></Tooltip>
                                                <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" onClick={() => handleDownload(pdf.url, pdf.name || pdf.original_filename || 'file.pdf')} className="text-teal-600 hover:text-teal-800"><Download className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="top">הורד קובץ</TooltipContent></Tooltip>
                                                <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" onClick={() => togglePdfVisibility(index)} className={pdf.hidden ? 'text-orange-500 hover:text-orange-700' : 'text-slate-400 hover:text-slate-600'}>{pdf.hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</Button></TooltipTrigger><TooltipContent side="top">{pdf.hidden ? 'הצג בדף העסק' : 'הסתר מדף העסק'}</TooltipContent></Tooltip>
                                                <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" onClick={() => handleRemovePdf(index)} className="text-red-500"><Trash2 className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="top">מחק קובץ</TooltipContent></Tooltip>
                                            </div>
                      )}
                                    </div>
                                    {(formData.pdf_files || []).length < 3 &&
                    <div className="flex justify-start">
                                            {isUploading ?
                      <div className="flex flex-col items-center gap-2 bg-blue-50 border-2 border-blue-300 rounded-xl px-6 py-4 text-center">
                                                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                                                    <p className="text-blue-800 font-bold text-sm">מעלה את הקובץ לשרת...</p>
                                                </div> :

                      <Label className="cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-9 px-4 py-2">
                                                    <Upload className="w-4 h-4 ml-2" /> העלה PDF
                                                    <Input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} disabled={isUploading} />
                                                </Label>
                      }
                                        </div>
                    }
                                </CardContent>
                            </Card>
                            </div>

                            <div hidden={!show('promo')}>
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">תמונה זמנית למבצע/ הודעה או מכירה מיוחדת</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">מיועד למבצעים, הנחות או הודעות מיוחדות בלבד. הקובץ יוצג בכפתור בולט בדף העסק, וישלח לנרשמי הניוזלטר של פרסום המונים. מוסר אוטומטית בתום הזמן שתבחר.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {formData.temporary_image_url ?
                    <div className="space-y-3">
                                            <div className="relative group aspect-video rounded-lg overflow-hidden border border-slate-200 cursor-grab active:cursor-grabbing" draggable onDragStart={handleTempDragToPdf} title="גרור לאזור תמונות העסק, לאזור קבצי PDF או לאזור סרטון העסק">
                                                {formData.temporary_image_url.includes('.pdf') ?
                        <div className="w-full h-full bg-blue-50 flex flex-col items-center justify-center gap-2"><FileText className="w-16 h-16 text-blue-400" /><span className="text-sm text-blue-600 font-medium">קובץ PDF</span></div> :

                        isVideoUrl(formData.temporary_image_url) ? <video src={formData.temporary_image_url} className="w-full h-full object-cover bg-black" controls preload="metadata" playsInline /> : <img src={formData.temporary_image_url} alt="Temporary promotion" className="w-full h-full object-cover cursor-zoom-in" onClick={() => setLightboxUrl(formData.temporary_image_url)} />
                        }
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 flex-wrap p-2">
                                                    {!formData.temporary_image_url.includes('.pdf') && !isVideoUrl(formData.temporary_image_url) && <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" onClick={() => setLightboxUrl(formData.temporary_image_url)}><ZoomIn className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="bottom">תצוגה מלאה</TooltipContent></Tooltip>}
                                                    {formData.temporary_image_url.includes('.pdf') && <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" onClick={() => setPdfPreviewUrl(formData.temporary_image_url)}><Eye className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="bottom">צפה בקובץ</TooltipContent></Tooltip>}
                                                    <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="secondary" onClick={() => handleDownload(formData.temporary_image_url, 'promo')}><Download className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="bottom">הורד קובץ</TooltipContent></Tooltip>
                                                    <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" className={`${formData.temporary_image_hidden ? 'bg-orange-500 hover:bg-orange-600 text-white' : 'bg-white hover:bg-slate-100 text-slate-700'}`} onClick={() => handleChange('temporary_image_hidden', !formData.temporary_image_hidden)}>{formData.temporary_image_hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</Button></TooltipTrigger><TooltipContent side="bottom">{formData.temporary_image_hidden ? 'הצג בדף העסק' : 'הסתר מדף העסק'}</TooltipContent></Tooltip>
                                                    <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="destructive" onClick={() => {handleChange('temporary_image_url', null);handleChange('temporary_image_expiry_days', 7);handleChange('temporary_image_hidden', false);}}><Trash2 className="w-4 h-4" /></Button></TooltipTrigger><TooltipContent side="bottom">הסר תמונה זמנית</TooltipContent></Tooltip>
                                                </div>
                                                <div className="absolute top-2 right-2 bg-orange-500 text-white text-xs px-3 py-1 rounded-full font-bold">{isVideoUrl(formData.temporary_image_url) ? 'סרטון מבצע' : 'תמונת מבצע'}</div>
                                                {formData.temporary_image_hidden && <div className="absolute bottom-2 right-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1"><EyeOff className="w-3 h-3" /> מוסתר מדף העסק</div>}
                                            </div>
                                            {effectiveBusiness?.temporary_image_expiry_date && (
                                                <div className="flex items-center gap-2 text-xs text-teal-700 bg-teal-50 border border-teal-100 rounded-lg px-3 py-2">
                                                    <Clock className="w-3.5 h-3.5 text-teal-600" />
                                                    <span>תוקף נוכחי: <strong>{new Date(effectiveBusiness.temporary_image_expiry_date).toLocaleString('he-IL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</strong></span>
                                                </div>
                                            )}
                                            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                                                <Clock className="w-5 h-5 text-slate-600" />
                                                <Label className="font-medium text-sm">תפוגה בעוד:</Label>
                                                <Select value={String(formData.temporary_image_expiry_days)} onValueChange={(value) => handleChange('temporary_image_expiry_days', Number(value))}>
                                                    <SelectTrigger className="w-32 bg-white text-sm md:text-xl"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        {[1,2,3,4,5,6,7,8,9,10,14,30].map(d => <SelectItem key={d} value={String(d)}>{d} {d === 1 ? 'יום' : 'ימים'}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div> :

                    <>
                                            <input id="temp-image-file-input" type="file" accept="image/*,application/pdf,video/*" className="hidden" disabled={isTempImageUploading} onChange={async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        setIsTempImageUploading(true);
                        try {
                          const result = await base44.integrations.Core.UploadFile({ file });
                          handleChange('temporary_image_url', result.file_url);
                          handleChange('temporary_image_expiry_days', 7);
                        } catch (err) {setError("העלאת תמונה זמנית נכשלה.");} finally
                        {setIsTempImageUploading(false);e.target.value = '';}
                      }} />
                                            {isTempImageUploading ?
                      <div className="aspect-video flex flex-col items-center justify-center gap-3 bg-orange-50 border-2 border-orange-300 rounded-xl text-center">
                                                    <Loader2 className="w-10 h-10 text-orange-500 animate-spin" />
                                                    <p className="text-orange-800 font-bold text-base">מעלה את הקובץ לשרת...</p>
                                                </div> :

                      <div className={`aspect-video flex flex-col items-center justify-center border-2 border-dashed rounded-lg cursor-pointer transition-colors ${dragOverTemp ? 'border-orange-500 bg-orange-100' : 'border-orange-300 bg-orange-50/50 hover:bg-orange-100/50'}`} onClick={() => document.getElementById('temp-image-file-input').click()} onDragOver={(e) => {e.preventDefault();e.stopPropagation();setDragOverTemp(true);}} onDragEnter={(e) => {e.preventDefault();e.stopPropagation();setDragOverTemp(true);}} onDragLeave={(e) => {e.stopPropagation();setDragOverTemp(false);}} onDrop={(e) => {e.preventDefault();e.stopPropagation();setDragOverTemp(false);const pdfUrl = e.dataTransfer.getData('pdfUrl') || e.dataTransfer.getData('text/plain');if (pdfUrl) {handleChange('temporary_image_url', pdfUrl);handleChange('temporary_image_expiry_days', 7);}}}>
                                                    <Upload className="w-8 h-8 text-orange-500 mb-2" />
                                                    <span className="text-sm text-orange-700 font-medium">הוסף תמונה, מסמך או סרטון זמני למבצע</span>
                                                    <span className="text-xs text-slate-500 mt-1">העלה תמונה, מסמך או סרטון</span>
                                                </div>
                      }
                                        </>
                    }
                                </CardContent>
                            </Card>
                            </div>

                            <div className={embedded ? "hidden" : "flex justify-between"}>
                                <Button type="button" onClick={() => setActiveTab("contact")} className="bg-teal-600 hover:bg-teal-700 text-white text-lg md:text-xl px-6 py-3 h-auto">המשך לפרטי קשר <ArrowDown className="w-4 h-4 mr-2 rotate-90" /></Button>
                                <Button type="button" variant="outline" onClick={() => setActiveTab("location")} className="text-lg md:text-xl px-6 py-3 h-auto">חזור</Button>
                            </div>
                        </Pane>

                        {/* Tab 4: Contact */}
                        <Pane value="contact" className="mt-0 space-y-6">
                            <div hidden={!show('contact')}>
                            <Card className="rounded-2xl shadow-sm border-slate-100">
                                <CardHeader>
                                    <CardTitle className="text-lg md:text-3xl font-bold">יצירת קשר</CardTitle>
                                    <CardDescription className="text-sm md:text-lg">איך הלקוחות יפנו אליכם?</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-3">
                                        <Label className="text-base md:text-2xl font-bold text-slate-800">מספרי טלפון</Label>
                                        {(formData.phone_numbers || [{ number: '', has_whatsapp: false }]).map((phone, index) =>
                      <div key={index} className="flex flex-wrap items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100" dir="rtl">
                                                <div className="min-w-[180px] flex-1">
                                                    <Input type="tel" value={phone.number} onChange={(e) => handlePhoneChange(index, 'number', e.target.value)} placeholder="050-1234567" className="bg-white text-sm md:text-2xl !text-right [direction:ltr] placeholder:text-right" />
                                                </div>
                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={!!phone.has_whatsapp}
                                                    onClick={() => handlePhoneChange(index, 'has_whatsapp', !phone.has_whatsapp)}
                                                    className="flex items-center gap-2.5 rounded-full py-1 text-sm font-semibold text-[var(--ds-blue,#11457a)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-yellow,#fbc403)]"
                                                >
                                                    <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${phone.has_whatsapp ? 'bg-[var(--ds-green,#4fbf26)]' : 'bg-slate-300'}`}>
                                                        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${phone.has_whatsapp ? 'right-[22px]' : 'right-0.5'}`} />
                                                    </span>
                                                    <span className="flex items-center gap-1"><MessageCircle className={`w-4 h-4 ${phone.has_whatsapp ? 'text-[var(--ds-green,#4fbf26)]' : 'text-slate-400'}`} />יש וואטסאפ במספר הזה</span>
                                                </button>
                                                {formData.phone_numbers.length > 1 && <Button type="button" variant="ghost" size="icon" onClick={() => removePhone(index)} className="text-red-500"><Trash2 className="w-4 h-4" /></Button>}
                                            </div>
                      )}
                                        <Button type="button" variant="outline" size="sm" onClick={addPhone}><Plus className="w-4 h-4 ml-2" /> הוסף טלפון</Button>
                                    </div>
                                    <div className="pt-4 border-t border-slate-100">
                                        <Label htmlFor="website_url" className="text-base md:text-2xl font-bold text-slate-800">אתר אינטרנט של העסק (לא כתובת אימייל)</Label>
                                        <Input id="website_url" value={formData.website_url} onChange={(e) => handleChange('website_url', e.target.value)} placeholder="www.example.co.il" className="mt-1 text-sm md:text-2xl !text-right [direction:ltr] placeholder:text-right" />
                                    </div>
                                    <div className="pt-4 border-t border-slate-100">
                                        <div className="flex items-start gap-3 p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                                            <Checkbox id="accept_contact" checked={formData.accept_contact_from_website} onCheckedChange={(checked) => handleChange('accept_contact_from_website', checked)} className="mt-1" />
                                            <div className="text-right">
                                                <Label htmlFor="accept_contact" className="text-base md:text-2xl font-bold text-slate-800 cursor-pointer block">קבלת פניות מהאתר</Label>
                                                <p className="text-sm text-gray-500">מאפשר ללקוחות לשלוח הודעה דרך טופס באתר. ההודעה תגיע למייל שלך. המייל שלך נשאר חסוי.</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div id="opening_hours_section" className="pt-4 border-t border-slate-100">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Clock className="w-4 h-4 text-teal-600" />
                                            <Label className="text-base md:text-2xl font-bold text-slate-800">שעות פתיחה ושירות</Label>
                                        </div>
                                        <p className="text-sm text-gray-500 mb-3">ברירת המחדל: א'-ה' 08:00–17:00, ו' 08:00–13:00, שבת סגור. ניתן לערוך כל יום, להוסיף עד שני טווחי שעות ולסמן יום כסגור.</p>
                                        <OpeningHoursEditor value={formData.opening_hours} onChange={(val) => handleChange('opening_hours', val)} />
                                    </div>
                                </CardContent>
                            </Card>
                            </div>
                            <div className={embedded ? "hidden" : "flex justify-between"}>
                                <Button type="button" variant="outline" onClick={() => setActiveTab("media")} className="text-lg md:text-xl px-6 py-3 h-auto">חזור</Button>
                            </div>
                        </Pane>
                    </TabsRoot>

                    {/* Action Bar */}
                    <div hidden={embedded} className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-sm border-t border-slate-200 p-4 -mx-4 md:mx-0 md:rounded-xl md:border md:shadow-sm mt-6">
                        {error &&
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />{error}
                            </div>
              }
                        {successMessage &&
              <div className="mb-4 bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg text-sm flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />{successMessage}
                            </div>
              }
                        
                        {/* Privacy Consent - only for new businesses without wizard, only on contact tab */}
                        {!business && activeTab === 'contact' &&
              <div className="flex items-start gap-3 mb-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
                                <Checkbox id="business-privacy-consent" checked={privacyConsent} onCheckedChange={setPrivacyConsent} className="mt-0.5 flex-shrink-0" />
                                <label htmlFor="business-privacy-consent" className="text-sm text-slate-600 leading-relaxed cursor-pointer">
                                    קראתי ואני מסכים/ה ל<Link to={createPageUrl("PrivacyPolicy")} className="text-teal-600 underline underline-offset-2 hover:text-teal-700" target="_blank">מדיניות הפרטיות</Link> ול<Link to={createPageUrl("TermsOfService")} className="text-teal-600 underline underline-offset-2 hover:text-teal-700" target="_blank">תקנון האתר</Link>. אני מאשר/ת שמסרתי את הפרטים מרצון חופשי לצורך פרסום העסק בלבד.
                                </label>
                            </div>
              }

                        <div className="flex gap-3 items-center justify-end">
                            {onCancel && <Button type="button" variant="ghost" onClick={onCancel} className="text-lg md:text-xl px-6 py-3 h-auto">ביטול</Button>}
                            {!(submitButtonText === 'שמור והמשך לשלב הפרסום' && activeTab !== 'contact') &&
                <TooltipProvider delayDuration={100}>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <span className="inline-block">
                                <Button onClick={handleSubmit} disabled={isLoading || isUploading || !business && !privacyConsent} className="bg-slate-900 hover:bg-slate-800 text-white shadow-lg font-bold px-8 text-lg md:text-xl py-3 h-auto">
                                    {isLoading ? <Loader2 className="animate-spin w-4 h-4 ml-2" /> : <CheckCircle className="w-4 h-4 ml-2" />}
                                    {submitButtonText || (business ? 'שמור שינויים' : 'שמור והמשך')}
                                </Button>
                            </span>
                        </TooltipTrigger>
                        {!business && !privacyConsent &&
                            <TooltipContent side="top" className="max-w-xs text-center font-medium">
                                כדי לשמור, יש לסמן תחילה את תיבת ההסכמה למדיניות הפרטיות ולתקנון האתר
                            </TooltipContent>
                        }
                    </Tooltip>
                </TooltipProvider>
                }
                        </div>
                    </div>
                </div>
            </form>

            <Dialog open={showPendingApprovalDialog} onOpenChange={(open) => {if (!open) {setShowPendingApprovalDialog(false);if (savedBusinessData) onSave(savedBusinessData);}}}>
                <DialogContent dir="rtl" className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold flex items-center gap-2 text-teal-700"><CheckCircle className="w-6 h-6" />השינויים נשמרו בהצלחה!</DialogTitle>
                        <DialogDescription className="text-base leading-relaxed pt-2">
                            פרטי העסק המעודכנים נקלטו במערכת והועברו לאישור מנהל האתר.<br /><br />
                            <strong>חשוב לדעת:</strong> עד לקבלת האישור, העסק ימשיך להיות מוצג באתר עם הפרטים הקודמים.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="sm:justify-start">
                        <Button type="button" className="bg-teal-600 hover:bg-teal-700 text-white w-full sm:w-auto" onClick={() => {setShowPendingApprovalDialog(false);if (savedBusinessData) onSave(savedBusinessData);}}>הבנתי, תודה</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {showHelpRequest &&
        <Dialog open={showHelpRequest} onOpenChange={setShowHelpRequest}>
                    <DialogContent dir="rtl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2"><PhoneCall className="w-5 h-5 text-teal-600" />בקשה לעזרה טלפונית</DialogTitle>
                            <DialogDescription>השאר פרטים ונחזור אליך בהקדם לעזרה במילוי הטופס</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleHelpRequestSubmit} className="space-y-4 py-4">
                            <div><Label>שם מלא</Label><Input value={helpRequest.name} onChange={(e) => setHelpRequest({ ...helpRequest, name: e.target.value })} required /></div>
                            <div><Label>טלפון לחזרה</Label><Input type="tel" value={helpRequest.phone} onChange={(e) => setHelpRequest({ ...helpRequest, phone: e.target.value })} required /></div>
                            <div>
                                <Label>זמן נוח</Label>
                                <Select value={helpRequest.timeSlot} onValueChange={(value) => setHelpRequest({ ...helpRequest, timeSlot: value })}>
                                    <SelectTrigger className="text-xl"><SelectValue placeholder="מתי לחזור אליך?" /></SelectTrigger>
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
        }
        </div>

        {lightboxUrl &&
      <div className="fixed inset-0 z-[9999] bg-black/90 flex items-center justify-center p-4" onClick={() => setLightboxUrl(null)}>
                <button className="absolute top-4 left-4 text-white bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors" onClick={() => setLightboxUrl(null)}><X className="w-6 h-6" /></button>
                <button className="absolute top-4 right-4 text-white bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors" onClick={(e) => {e.stopPropagation();handleDownload(lightboxUrl, 'image.jpg');}}><Download className="w-6 h-6" /></button>
                <img src={lightboxUrl} alt="תצוגה מלאה" className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" onClick={(e) => e.stopPropagation()} />
            </div>
      }

        {pdfPreviewUrl &&
      <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4" onClick={() => setPdfPreviewUrl(null)}>
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-between p-3 border-b border-slate-200">
                        <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleDownload(pdfPreviewUrl, 'file.pdf')}><Download className="w-4 h-4 ml-1" /> הורד</Button>
                            <Button size="sm" variant="ghost" onClick={() => setPdfPreviewUrl(null)}><X className="w-4 h-4 ml-1" /> סגור</Button>
                        </div>
                        <span className="text-sm font-medium text-slate-600">תצוגת PDF</span>
                    </div>
                    <iframe src={`https://docs.google.com/gview?url=${encodeURIComponent(pdfPreviewUrl)}&embedded=true`} className="flex-1 w-full rounded-b-xl" title="PDF Preview" />
                </div>
            </div>
      }
        </TooltipProvider>);

}
// 8-step setup (21.11.2026)