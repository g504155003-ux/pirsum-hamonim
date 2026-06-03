import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Loader2, AlertCircle, Shield, Check, Trash2, Mail, Pencil, EyeOff, Eye, Zap, Plus, Minus, FileText, Printer, FileDown, Search, MessageSquare, DollarSign, RefreshCw, BarChart2 } from 'lucide-react';
import BusinessInsightsModal from '@/components/analytics/BusinessInsightsModal';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import BusinessForm from '@/components/BusinessForm';
import AdminMessageForm from '@/components/AdminMessageForm';
import AdminInviteSender from '@/components/AdminInviteSender';
import AdminDesignerInviteSender from '@/components/AdminDesignerInviteSender';
import AdminUpdateSender from '@/components/AdminUpdateSender';
import AdminContactMessages from '@/components/AdminContactMessages';
import AdminPendingRecommendations from '@/components/AdminPendingRecommendations';
import AdminRestrictedDates from '@/components/AdminRestrictedDates';
import AdminFeaturedBanners from '@/components/admin/AdminFeaturedBanners';
import AdminBoostBusinesses from '@/components/admin/AdminBoostBusinesses';
import AdminHeroCarousel from '@/components/admin/AdminHeroCarousel';
import BulkCreateCategoryPages from '@/components/admin/BulkCreateCategoryPages';
import BulkCreateBusinessSeoPages from '@/components/admin/BulkCreateBusinessSeoPages';
import AdminMenuConfig from '@/components/admin/AdminMenuConfig';
import AdminCategoryManager from '@/components/admin/AdminCategoryManager';
import AdminAddBusinessForm from '@/components/AdminAddBusinessForm';
import BusinessRegistrationPrintForm from '@/components/BusinessRegistrationPrintForm';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminEmailHistory from '@/components/admin/AdminEmailHistory';
import AdminNotificationRecipients from '@/components/admin/AdminNotificationRecipients';
import AdminNewsletterManager from '@/components/admin/AdminNewsletterManager';
import AdminSystemSettings from '@/components/admin/AdminSystemSettings';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { motion } from 'framer-motion';
import { format, differenceInDays, addDays } from 'date-fns';
import { he } from 'date-fns/locale';
import { createPageUrl } from '@/utils';
import { getBusinessMonthEnd, getBusinessDaysRemaining, getBusinessOwnerEmail } from '@/lib/businessSubscriptionUtils';

// שומר רשומת AdminEmail לאחר שליחה מוצלחת
async function saveAdminEmail(business, emailType, subject, resendEmailId) {
    try {
        await base44.entities.AdminEmail.create({
            business_id: business.id,
            business_name: business.name,
            to_email: getBusinessOwnerEmail(business),
            subject,
            email_type: emailType,
            resend_email_id: resendEmailId || null,
            sent_at: new Date().toISOString(),
        });
    } catch (e) {
        console.error('Failed to save AdminEmail record:', e);
    }
}

function PendingChangesDisplay({ originalData, pendingChanges }) {
    const changedFields = [];
    
    const formatValue = (key, value) => {
        if (value === null || value === undefined) return 'ריק';
        if (Array.isArray(value)) {
            if (key === 'addresses' && value.length > 0 && value[0].city) {
                return value.map(addr => `${addr.city}: ${addr.address}`).join(', ');
            }
            return value.length > 0 ? value.join(', ') : 'ריק';
        }
        if (typeof value === 'boolean') return value ? 'כן' : 'לא';
        if (key === 'detailed_description' && value) {
            const textOnly = value.replace(/<[^>]*>/g, '');
            return textOnly.length > 100 ? textOnly.substring(0, 100) + '...' : textOnly;
        }
        return String(value);
    };

    const getFieldLabel = (key) => {
        const labels = {
            name: 'שם העסק',
            description: 'תיאור קצר',
            detailed_description: 'תיאור מפורט',
            locations: 'מיקומים',
            addresses: 'כתובות',
            categories: 'קטגוריות',
            image_urls: 'תמונות',
            website_url: 'אתר אינטרנט',
            phone_numbers: 'טלפונים',
            contact_email: 'אימייל ליצירת קשר'
        };
        return labels[key] || key;
    };

    if (!pendingChanges) return null;

    let changesObj = pendingChanges;
    if (typeof pendingChanges === 'string') {
        try {
            changesObj = JSON.parse(pendingChanges);
        } catch (e) {
            console.error('Failed to parse pending changes JSON', e);
            return <p className="text-red-500">שגיאה בטעינת נתוני השינויים</p>;
        }
    }

    Object.keys(changesObj).forEach(key => {
        const oldValue = originalData[key];
        const newValue = changesObj[key];
        const isDifferent = JSON.stringify(oldValue) !== JSON.stringify(newValue);
        if (isDifferent) {
            changedFields.push({
                field: getFieldLabel(key),
                oldValue: formatValue(key, oldValue),
                newValue: formatValue(key, newValue)
            });
        }
    });

    if (changedFields.length === 0) {
        return <p className="text-sm text-gray-500">לא נמצאו שינויים</p>;
    }

    return (
        <div className="space-y-3">
            {changedFields.map((change, index) => (
                <div key={index} className="bg-white p-3 rounded-lg border">
                    <div className="font-semibold text-gray-800 mb-2">{change.field}</div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                            <div className="text-xs text-gray-500 mb-1">ערך נוכחי:</div>
                            <div className="text-red-600 line-through">{change.oldValue}</div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 mb-1">ערך חדש:</div>
                            <div className="text-green-600 font-medium">{change.newValue}</div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

function AdminBusinessList({ 
    title, 
    businesses, 
    onApprove, 
    onApproveChanges,
    onDelete, 
    onEdit, 
    onSendMessage, 
    onToggleActive,
    onSendPushEmail,
    onSendWarning1,
    onSendWarning2,
    onUpdateRecipients,
    onSendInquiry,
    onExtendMonth,
    showApproveButton = false,
    showApproveChangesButton = false,
    processingBusinesses = new Set(),
    allAdminEmails = []
}) {
    const [expandedChanges, setExpandedChanges] = useState({});
    const [updatingRecipients, setUpdatingRecipients] = useState({});
    const [insightsBusiness, setInsightsBusiness] = useState(null);

    const toggleChanges = (businessId) => {
        setExpandedChanges(prev => ({
            ...prev,
            [businessId]: !prev[businessId]
        }));
    };
    
    const getBusinessStatus = (business) => {
        if (!business.is_active) return { type: 'pending', text: 'ממתין לאישור' };
        if (!business.current_month_start_date) return { type: 'new', text: 'טרם פורסם' };

        const monthEnd = getBusinessMonthEnd(business);
        const daysRemaining = differenceInDays(monthEnd, new Date());

        if (daysRemaining <= 0) {
            return { 
                type: 'expired', 
                text: `❌ העסק ירד מהאתר (פג תוקפו לפני ${Math.abs(daysRemaining)} ימים)` 
            };
        }
        
        if (daysRemaining <= 7) {
            return { 
                type: 'expiring', 
                text: `⚠️ נשארו ${daysRemaining} ימים - יורד מהאתר בקרוב` 
            };
        }
        
        return { 
            type: 'active', 
            text: `✅ פעיל עד ${format(monthEnd, 'd בMMMM yyyy', { locale: he })} (${daysRemaining} ימים)` 
        };
    };

    if (!businesses || businesses.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-gray-500 text-center py-8">אין עסקים להצגה</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div>
        <Card className="border-0 shadow-sm bg-white overflow-hidden rounded-3xl">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-3 text-slate-900 text-xl font-bold">
                        <div className="w-1 h-8 bg-teal-500 rounded-full"></div>
                        {title}
                        <span className="bg-slate-900 text-white text-sm px-3 py-1 rounded-full font-bold">{businesses.length}</span>
                    </CardTitle>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <div className="divide-y divide-slate-100">
                    {businesses.map(business => {
                        const status = getBusinessStatus(business);
                        const pendingEmailsCount = business.pending_recipients_to_send?.length || 0;
                        
                        return (
                            <div id={`business-${business.id}`} key={business.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                                <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="font-bold text-lg text-gray-800">{business.name}</h3>
                                            {business.payment_plan === 'premium' && (
                                                <span className="inline-flex items-center gap-1 bg-gradient-to-r from-violet-600 to-purple-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
                                                    ✨ פרמיום
                                                    {business.payment_months && <span className="opacity-80 font-normal">· {business.payment_months} חודשים</span>}
                                                    {business.payment_amount && <span className="opacity-80 font-normal">· {business.payment_amount}₪</span>}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm text-gray-600 mt-1">{business.description?.substring(0, 100)}...</p>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {business.locations?.map((loc, idx) => (
                                                <Badge key={idx} variant="outline" className="text-xs">{loc}</Badge>
                                            ))}
                                            {business.categories?.map((cat, idx) => (
                                                <Badge key={idx} className="text-xs bg-teal-50 text-teal-700 border-teal-100 hover:bg-teal-100">{cat}</Badge>
                                            ))}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-2">
                                            נוצר על ידי: {business.created_by} | 
                                            תאריך יצירה: {format(new Date(business.created_date), 'd בMMMM yyyy', { locale: he })}
                                        </p>

                                        <div className="mt-2 flex flex-wrap gap-2">
                                            {business.source && business.source.fromInvite && (
                                                <div className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full font-semibold">
                                                    📧 הגיע מהזמנה של המנהל
                                                </div>
                                            )}
                                            {business.source && business.source.fromPromotion && (
                                                <div className="bg-green-100 text-green-800 text-xs px-3 py-1 rounded-full font-semibold">
                                                    🚀 הגיע ממייל פרסומי של עסק אחר
                                                </div>
                                            )}
                                            {business.referral_source && (
                                                <div className="bg-slate-100 text-slate-700 text-xs px-3 py-1 rounded-full font-semibold border border-slate-200">
                                                    💬 {business.referral_source}
                                                </div>
                                            )}
                                        </div>
                                        
                                        {pendingEmailsCount > 0 && !business.is_active && (
                                            <>
                                                <div className="mt-3 p-3 rounded-lg font-semibold bg-green-100 text-green-800 border border-green-300">
                                                    ✅ בעל העסק הזין {pendingEmailsCount} כתובות מייל לפרסום - המיילים יישלחו אוטומטית כשתאשר!
                                                </div>
                                                <div className="mt-3">
                                                    <h4 className="font-semibold text-gray-800 mb-2">
                                                        📧 מיילים ממתינים לשליחה ({pendingEmailsCount})
                                                    </h4>
                                                    <div className="max-h-64 overflow-y-auto space-y-2">
                                                        {business.pending_recipients_to_send.map((email, idx) => (
                                                            <div key={idx} className="bg-yellow-50 p-3 rounded-lg border border-yellow-200 flex items-center justify-between gap-3">
                                                                <div className="flex-1 text-right">
                                                                    <div className="font-medium text-gray-800" style={{ direction: 'ltr', textAlign: 'left' }}>{email}</div>
                                                                    <div className="text-xs text-yellow-700 mt-1">⏳ ממתין לשליחה לאחר אישור</div>
                                                                </div>
                                                                <div>
                                                                    <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">ממתין</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                        
                                        <div className={`mt-3 p-3 rounded-lg font-semibold ${
                                            status.type === 'expired' ? 'bg-red-100 text-red-800 border border-red-300' :
                                            status.type === 'expiring' ? 'bg-yellow-100 text-yellow-800 border border-yellow-300' :
                                            status.type === 'active' ? 'bg-green-100 text-green-800 border border-green-300' :
                                            status.type === 'pending' ? 'bg-orange-100 text-orange-800 border border-orange-300' :
                                            'bg-blue-100 text-blue-800 border border-blue-300'
                                        }`}>
                                            {status.text}
                                        </div>
                                        
                                        <AdminEmailHistory businessId={business.id} allEmails={allAdminEmails} />

                                        {(business.last_warning_sent_date || business.last_push_email_sent_date || business.last_inquiry_sent_date) && (
                                            <div className="mt-3 p-3 rounded-lg bg-blue-50 border border-blue-200">
                                                <div className="font-semibold text-blue-800 mb-2">📧 היסטוריית מיילים אוטומטיים:</div>
                                                <div className="space-y-1 text-sm">
                                                    {business.last_warning_type === '3_days_left' && business.last_warning_sent_date && (
                                                        <div className="text-orange-700">
                                                            ⏰ התראה: נשארו 3 ימים - {format(new Date(business.last_warning_sent_date), 'd בMMMM HH:mm', { locale: he })}
                                                        </div>
                                                    )}
                                                    {business.last_warning_type === 'expired' && business.last_warning_sent_date && (
                                                        <div className="text-red-700">
                                                            🚨 התראה: העסק פג - {format(new Date(business.last_warning_sent_date), 'd בMMMM HH:mm', { locale: he })}
                                                        </div>
                                                    )}
                                                    {business.last_push_email_sent_date && (
                                                        <div className="text-yellow-700">
                                                            ⚡ מייל דחיפה - {format(new Date(business.last_push_email_sent_date), 'd בMMMM HH:mm', { locale: he })}
                                                        </div>
                                                    )}
                                                    {business.last_inquiry_sent_date && (
                                                        <div className="text-purple-700">
                                                            🤔 מייל בירור - {format(new Date(business.last_inquiry_sent_date), 'd בMMMM HH:mm', { locale: he })}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                        
                                        <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <span className="font-semibold text-slate-700">מיילים חודש נוכחי: </span>
                                                        <span className="text-lg font-bold text-slate-900">{business.current_month_recipients_count || 0}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-8 w-8 p-0 border-red-300 text-red-600 hover:bg-red-50"
                                                            disabled={updatingRecipients[business.id] || (business.current_month_recipients_count || 0) <= 0}
                                                            onClick={async () => {
                                                                setUpdatingRecipients(prev => ({ ...prev, [business.id]: true }));
                                                                await onUpdateRecipients(business.id, -1, true);
                                                                setUpdatingRecipients(prev => ({ ...prev, [business.id]: false }));
                                                            }}
                                                        >
                                                            <Minus className="w-4 h-4" />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-8 w-8 p-0 border-green-300 text-green-600 hover:bg-green-50"
                                                            disabled={updatingRecipients[business.id]}
                                                            onClick={async () => {
                                                                setUpdatingRecipients(prev => ({ ...prev, [business.id]: true }));
                                                                await onUpdateRecipients(business.id, 1, true);
                                                                setUpdatingRecipients(prev => ({ ...prev, [business.id]: false }));
                                                            }}
                                                        >
                                                            <Plus className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <span className="font-semibold text-slate-700">סה"כ היסטורי: </span>
                                                        <span className="text-lg font-bold text-slate-900">{business.total_recipients_sent || 0}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-8 w-8 p-0 border-red-300 text-red-600 hover:bg-red-50"
                                                            disabled={updatingRecipients[business.id] || (business.total_recipients_sent || 0) <= (business.current_month_recipients_count || 0)}
                                                            onClick={async () => {
                                                                setUpdatingRecipients(prev => ({ ...prev, [business.id]: true }));
                                                                await onUpdateRecipients(business.id, -1, false);
                                                                setUpdatingRecipients(prev => ({ ...prev, [business.id]: false }));
                                                            }}
                                                        >
                                                            <Minus className="w-4 h-4" />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-8 w-8 p-0 border-green-300 text-green-600 hover:bg-green-50"
                                                            disabled={updatingRecipients[business.id]}
                                                            onClick={async () => {
                                                                setUpdatingRecipients(prev => ({ ...prev, [business.id]: true }));
                                                                await onUpdateRecipients(business.id, 1, false);
                                                                setUpdatingRecipients(prev => ({ ...prev, [business.id]: false }));
                                                            }}
                                                        >
                                                            <Plus className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                            {(business.current_month_recipients_count || 0) < 7 && (
                                                <p className="text-sm text-orange-600 mt-1">⚠️ חסרים {7 - (business.current_month_recipients_count || 0)} מיילים להפעלה</p>
                                            )}
                                        </div>
                                        
                                        <div className="mt-3">
                                            <h4 className="font-semibold text-gray-800 mb-2">
                                                📧 היסטוריית שליחת מיילים ({business.recipients_history?.length || 0})
                                            </h4>
                                            {business.recipients_history && business.recipients_history.length > 0 ? (
                                                <div className="max-h-64 overflow-y-auto space-y-2">
                                                    {business.recipients_history.slice().reverse().map((recipient, idx) => (
                                                        <div key={idx} className="bg-gray-50 p-3 rounded-lg border border-gray-200 flex items-center justify-between gap-3">
                                                            <div className="flex-1 text-right">
                                                                <div className="font-medium text-gray-800" style={{ direction: 'ltr', textAlign: 'left' }}>{recipient.email}</div>
                                                                <div className="text-xs text-gray-500 mt-1">
                                                                    {recipient.sent_date ? new Date(recipient.sent_date).toLocaleDateString('he-IL', { 
                                                                        year: 'numeric', month: 'long', day: 'numeric',
                                                                        hour: '2-digit', minute: '2-digit'
                                                                    }) : 'תאריך לא ידוע'}
                                                                </div>
                                                            </div>
                                                            <div>
                                                                {recipient.type === 'recommendation' ? (
                                                                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">בקשת המלצה</span>
                                                                ) : recipient.type === 'gift' ? (
                                                                    <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">🎁 מתנה</span>
                                                                ) : (
                                                                    <span className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border border-teal-100">מייל פרסומי</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-gray-500 text-sm">עדיין לא נשלחו מיילים</p>
                                            )}
                                        </div>
                                        
                                        {business.has_pending_changes && business.pending_changes && (
                                            <div className="mt-3">
                                                <Button 
                                                    variant="ghost" 
                                                    size="sm"
                                                    onClick={() => toggleChanges(business.id)}
                                                    className="text-yellow-700 hover:text-yellow-800"
                                                >
                                                    {expandedChanges[business.id] ? '▼' : '◄'} הצג שינויים ממתינים
                                                </Button>
                                                {expandedChanges[business.id] && (
                                                    <div className="mt-3 p-4 bg-yellow-50 border-2 border-yellow-300 rounded-lg">
                                                        <h4 className="font-semibold text-yellow-900 mb-3">שינויים ממתינים לאישור:</h4>
                                                        <PendingChangesDisplay 
                                                            originalData={business}
                                                            pendingChanges={business.pending_changes}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-col gap-2 flex-shrink-0">
                                        {showApproveButton && onApprove && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button 
                                                        size="sm" 
                                                        className="bg-green-600 hover:bg-green-700 text-white"
                                                        disabled={processingBusinesses.has(business.id)}
                                                    >
                                                        <Check className="w-4 h-4 ml-2" />
                                                        {processingBusinesses.has(business.id) ? 'מעבד...' : 'אשר'}
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent dir="rtl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>אישור עסק</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            האם אתה בטוח שברצונך לאשר את העסק {business.name}?
                                                            {pendingEmailsCount > 0 && (
                                                                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded text-sm">
                                                                    <strong>✅ מעולה!</strong> בעל העסק הזין {pendingEmailsCount} כתובות מייל. 
                                                                    כשתאשר את העסק, המיילים יישלחו אוטומטית לכל הנמענים באמצעות Resend!
                                                                </div>
                                                            )}
                                                            <br />העסק יהיה גלוי לכולם באתר לאחר האישור.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onApprove(business.id)} className="bg-green-600 hover:bg-green-700">
                                                            אשר עסק
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                        
                                        {showApproveChangesButton && onApproveChanges && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button 
                                                        size="sm" 
                                                        className="bg-blue-600 hover:bg-blue-700 text-white"
                                                        disabled={processingBusinesses.has(business.id)}
                                                    >
                                                        <Check className="w-4 h-4 ml-2" />
                                                        {processingBusinesses.has(business.id) ? 'מעבד...' : 'אשר שינויים'}
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent dir="rtl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>אישור שינויים</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            האם אתה בטוח שברצונך לאשר את השינויים לעסק {business.name}?
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onApproveChanges(business.id)} className="bg-blue-600 hover:bg-blue-700">
                                                            אשר שינויים
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}

                                        {onEdit && (
                                            <Button size="sm" variant="outline" onClick={() => onEdit(business)}>
                                                <Pencil className="w-4 h-4 ml-2" />
                                                ערוך
                                            </Button>
                                        )}
                                        
                                        {onSendMessage && (
                                            <Button size="sm" variant="outline" onClick={() => onSendMessage(business)}>
                                                <Mail className="w-4 h-4 ml-2" />
                                                שלח הודעה
                                            </Button>
                                        )}
                                        
                                        {onSendWarning1 && status.type === 'expiring' && (
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => onSendWarning1(business)}
                                                className="border-orange-400 text-orange-700 hover:bg-orange-50"
                                            >
                                                <AlertCircle className="w-4 h-4 ml-2" />
                                                התראה 1
                                            </Button>
                                        )}
                                        
                                        {onSendWarning2 && status.type === 'expired' && (
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => onSendWarning2(business)}
                                                className="border-red-400 text-red-700 hover:bg-red-50"
                                            >
                                                <AlertCircle className="w-4 h-4 ml-2" />
                                                התראה 2
                                            </Button>
                                        )}

                                        {onExtendMonth && status.type === 'expired' && (
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => onExtendMonth(business)}
                                                className="border-blue-400 text-blue-700 hover:bg-blue-50"
                                            >
                                                <Zap className="w-4 h-4 ml-2" />
                                                הארך בחודש (מתנה)
                                            </Button>
                                        )}
                                        
                                        {onSendPushEmail && (
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => onSendPushEmail(business)}
                                                className="border-yellow-400 text-yellow-700 hover:bg-yellow-50"
                                            >
                                                <Zap className="w-4 h-4 ml-2" />
                                                מייל דחיפה
                                            </Button>
                                        )}

                                        {onSendInquiry && !['expired'].includes(status.type) && (
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => onSendInquiry(business, false)}
                                                className="border-purple-400 text-purple-700 hover:bg-purple-50"
                                            >
                                                <MessageSquare className="w-4 h-4 ml-2" />
                                                בירור
                                            </Button>
                                        )}

                                        {onSendInquiry && status.type === 'expired' && (
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => onSendInquiry(business, true)}
                                                className="border-amber-500 text-amber-700 hover:bg-amber-50 font-semibold"
                                            >
                                                <MessageSquare className="w-4 h-4 ml-2" />
                                                בירור חידוש
                                            </Button>
                                        )}
                                        
                                        {onToggleActive && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button 
                                                        size="sm" 
                                                        variant="outline"
                                                        className={business.is_active ? "border-orange-300 text-orange-700 hover:bg-orange-50" : "border-green-300 text-green-700 hover:bg-green-50"}
                                                    >
                                                        {business.is_active ? (
                                                            <><EyeOff className="w-4 h-4 ml-2" />הסר מהאתר</>
                                                        ) : (
                                                            <><Eye className="w-4 h-4 ml-2" />הפעל מחדש</>
                                                        )}
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent dir="rtl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>
                                                            {business.is_active ? 'הסרת עסק מהפרסום' : 'הפעלת עסק מחדש'}
                                                        </AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            {business.is_active 
                                                                ? `האם אתה בטוח שברצונך להסיר את העסק "${business.name}" מהאתר? העסק לא יהיה גלוי למשתמשים אבל הנתונים יישמרו.`
                                                                : `האם אתה בטוח שברצונך להפעיל מחדש את העסק "${business.name}"? העסק יחזור להיות גלוי באתר.`
                                                            }
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                        <AlertDialogAction 
                                                            onClick={() => onToggleActive(business.id, business.is_active)} 
                                                            className={business.is_active ? "bg-orange-600 hover:bg-orange-700" : "bg-green-600 hover:bg-green-700"}
                                                        >
                                                            {business.is_active ? 'הסר מהאתר' : 'הפעל מחדש'}
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                        
                                        <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => setInsightsBusiness(business)}
                                                className="border-teal-200 text-teal-700 hover:bg-teal-50"
                                            >
                                                <BarChart2 className="w-4 h-4 ml-2" />
                                                נתוני חשיפה
                                            </Button>

                                         {onDelete && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="sm" variant="destructive">
                                                        <Trash2 className="w-4 h-4 ml-2" />
                                                        מחק
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent dir="rtl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>מחיקת עסק</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            האם אתה בטוח שברצונך למחוק את העסק {business.name}? פעולה זו בלתי הפיכה.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onDelete(business.id)} className="bg-red-600 hover:bg-red-700">
                                                            מחק
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>

        {insightsBusiness && (
            <BusinessInsightsModal
                open={!!insightsBusiness}
                onClose={() => setInsightsBusiness(null)}
                businessId={insightsBusiness.id}
                businessName={insightsBusiness.name}
                viewCount={insightsBusiness.view_count || 0}
            />
        )}
        </div>
    );
}

export default function AdminPage() {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);
    const [businesses, setBusinesses] = useState([]);
    const [pendingBusinesses, setPendingBusinesses] = useState([]);
    const [activeBusinesses, setActiveBusinesses] = useState([]);
    const [businessesWithPendingChanges, setBusinessesWithPendingChanges] = useState([]);
    const [editingBusiness, setEditingBusiness] = useState(null);
    const [messagingBusiness, setMessagingBusiness] = useState(null);
    const [isSendingWarnings, setIsSendingWarnings] = useState(false);
    const [processingBusinesses, setProcessingBusinesses] = useState(new Set());
    const [showAddBusinessDialog, setShowAddBusinessDialog] = useState(false);
    const [showPrintForm, setShowPrintForm] = useState(false);
    const [aiOnboardingEnabled, setAiOnboardingEnabled] = useState(true);
    const [paymentPlanEnabled, setPaymentPlanEnabled] = useState(false);
    const [useGmailForPromotion, setUseGmailForPromotion] = useState(false);
    const [hideBusinessCounts, setHideBusinessCounts] = useState(false);
    const [freeWithoutEmailsEnabled, setFreeWithoutEmailsEnabled] = useState(false);
    const [premiumMonthlyPrice, setPremiumMonthlyPrice] = useState(29);
    const [isSavingPrice, setIsSavingPrice] = useState(false);
    const [bannerPrimaryPrice, setBannerPrimaryPrice] = useState(425);
    const [bannerSecondaryPrice, setBannerSecondaryPrice] = useState(285);
    const [isSavingBannerPrices, setIsSavingBannerPrices] = useState(false);
    const [pendingContactMessages, setPendingContactMessages] = useState(0);
    const [pendingRecommendations, setPendingRecommendations] = useState(0);
    const [allAdminEmails, setAllAdminEmails] = useState([]);
    const [whatsappFloatingEnabled, setWhatsappFloatingEnabled] = useState(false);

    const loadBusinesses = useCallback(async () => {
        try {
            const [allBusinesses, allInvites, settings, paymentSettings, contactMsgs, recs, adminEmails] = await Promise.all([
                base44.entities.Business.list(),
                base44.entities.BusinessInvite.list().catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'enable_ai_onboarding' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'enable_payment_plan' }).catch(() => []),
                base44.entities.ContactMessage.filter({ status: 'pending' }).catch(() => []),
                base44.entities.Recommendation.filter({ admin_approved: false, business_owner_approved: true }).catch(() => []),
                base44.entities.AdminEmail.list('-sent_at', 500).catch(() => [])
            ]);
            setAllAdminEmails(adminEmails || []);
            setPendingContactMessages(contactMsgs.length);
            setPendingRecommendations(recs.length);
            
            if (settings && settings.length > 0) {
                setAiOnboardingEnabled(settings[0].is_enabled);
            } else {
                setAiOnboardingEnabled(true);
            }

            if (paymentSettings && paymentSettings.length > 0) {
                setPaymentPlanEnabled(paymentSettings[0].is_enabled);
            } else {
                setPaymentPlanEnabled(false);
            }

            const priceSettings = await base44.entities.SystemSetting.filter({ key: 'premium_monthly_price' }).catch(() => []);
            if (priceSettings?.[0]?.value) setPremiumMonthlyPrice(parseInt(priceSettings[0].value));
            else setPremiumMonthlyPrice(29);

            const gmailSettings = await base44.entities.SystemSetting.filter({ key: 'use_gmail_for_promotion' }).catch(() => []);
            setUseGmailForPromotion(gmailSettings?.[0]?.is_enabled === true);

            const hideBusinessCountsSettings = await base44.entities.SystemSetting.filter({ key: 'hide_business_counts' }).catch(() => []);
            setHideBusinessCounts(hideBusinessCountsSettings?.[0]?.is_enabled === true);

            const freeWithoutEmailsSettings = await base44.entities.SystemSetting.filter({ key: 'enable_free_without_emails' }).catch(() => []);
            setFreeWithoutEmailsEnabled(freeWithoutEmailsSettings?.[0]?.is_enabled === true);

            const whatsappSettings = await base44.entities.SystemSetting.filter({ key: 'whatsapp_floating_enabled' }).catch(() => []);
            setWhatsappFloatingEnabled(whatsappSettings?.[0]?.is_enabled === true);
            
            const businessesArray = Array.isArray(allBusinesses) ? allBusinesses : [];
            const invitesArray = Array.isArray(allInvites) ? allInvites : [];
            
            const enrichedBusinesses = businessesArray.map(business => {
                const ownerEmail = business.created_by;
                const fromInvite = invitesArray.some(invite => invite.email === ownerEmail);
                const fromPromotion = businessesArray.some(otherBusiness => 
                    otherBusiness.id !== business.id && 
                    Array.isArray(otherBusiness.recipients_history) &&
                    otherBusiness.recipients_history.some(recipient => recipient.email === ownerEmail)
                );
                return { ...business, source: { fromInvite, fromPromotion } };
            });
            
            setBusinesses(enrichedBusinesses);
            setPendingBusinesses(enrichedBusinesses.filter(b => !b.is_active));
            setActiveBusinesses(enrichedBusinesses.filter(b => b.is_active && !b.has_pending_changes));
            setBusinessesWithPendingChanges(enrichedBusinesses.filter(b => b.is_active && b.has_pending_changes));
        } catch (error) {
            console.error("Failed to load businesses:", error);
        }
    }, []);

    useEffect(() => {
        const checkUserRole = async () => {
            setIsLoading(true);
            try {
                // וידוא טרי מהשרת — לא מסתמך על קאש או state
                const currentUser = await base44.auth.me();
                if (!currentUser || currentUser.role !== 'admin') {
                    setUser(currentUser || null);
                    setIsAdmin(false);
                    setIsLoading(false);
                    return;
                }
                setUser(currentUser);
                setIsAdmin(true);
                await loadBusinesses();
            } catch (error) {
                console.error("Authentication error:", error);
                setIsAdmin(false);
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        };
        checkUserRole();
    }, [loadBusinesses]);

    const sendPendingEmails = async (business, pendingRecipients) => {
        const createBusinessSlug = (name) => {
            if (!name) return 'business';
            return name.trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FF\w-]/g, '');
        };
        const slug = createBusinessSlug(business.name);
        const businessUrl = `${window.location.origin}${createPageUrl("Business")}?id=${business.id}&name=${encodeURIComponent(slug)}`;
        const businessImage = business.image_urls && business.image_urls.length > 0 ? business.image_urls[0] : '';
        
        for (const email of pendingRecipients) {
            try {
                await sendEmailViaResend({
                    to: email,
                    subject: `${business.name} - המלצה על עסק מעולה`,
                    html: `
                        <h1 style="text-align: center; color: #0f172a; font-size: 28px; font-weight: 800; margin: 0 0 16px 0;">המלצה חמה בשבילך ✨</h1>
                        <p style="text-align: center; margin-bottom: 30px;">${business.name} חושב/ת שהעסק הזה בדיוק בשבילך:</p>
                        <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; padding: 30px; color: white; box-shadow: 0 10px 25px rgba(0,0,0,0.15); position: relative; overflow: hidden; margin-bottom: 30px;">
                            ${businessImage ? `<div style="text-align: center; margin-bottom: 20px;"><img src="${businessImage}" alt="${business.name}" style="max-width: 100%; max-height: 300px; border-radius: 12px; object-fit: cover;" /></div>` : ''}
                            <h2 style="color: white; margin-top: 0; font-size: 26px; border-bottom: 2px solid #14b8a6; display: inline-block; padding-bottom: 10px;">${business.name}</h2>
                            <p style="font-size: 16px; opacity: 0.9; margin: 20px 0;">${business.description}</p>
                            ${business.locations && business.locations.length > 0 ? `<div style="display: flex; gap: 10px; margin-top: 20px;"><span style="background: rgba(255,255,255,0.1); padding: 5px 12px; border-radius: 20px; font-size: 14px;">📍 ${business.locations.join(', ')}</span></div>` : ''}
                        </div>
                        <div style="text-align: center;">
                            <a href="${businessUrl}" style="display: inline-block; background-color: #14b8a6; color: white; padding: 14px 32px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 18px;">לפרטים נוספים וצפייה בעסק</a>
                        </div>
                        <p style="text-align: center; font-size: 14px; color: #94a3b8; margin-top: 30px;">"פרסום המונים" - הקהילה של העסקים החרדיים</p>
                    `,
                    from_name: business.name,
                    reply_to: business.created_by
                });
            } catch (emailError) {
                console.error(`Failed to send email to ${email}:`, emailError);
            }
        }
    };

    const handleApprove = async (businessId) => {
        if (processingBusinesses.has(businessId)) return;
        setProcessingBusinesses(prev => new Set([...prev, businessId]));
        
        try {
            const businessToApprove = businesses.find(b => b.id === businessId);
            if (businessToApprove?.is_active) {
                setProcessingBusinesses(prev => { const s = new Set(prev); s.delete(businessId); return s; });
                return;
            }
            
            const isPremium = businessToApprove?.payment_plan === 'premium' && businessToApprove?.payment_status === 'paid';
            const pendingRecipients = isPremium ? [] : (businessToApprove?.pending_recipients_to_send || []);
            const pendingRecipientsCount = pendingRecipients.length;
            const today = new Date().toISOString().split('T')[0];
            const currentMonth = format(new Date(), 'yyyy-MM', { locale: he });
            
            const newHistory = pendingRecipients.map(email => ({
                email, sent_date: today, month: currentMonth, type: 'promotion'
            }));
            const existingHistory = businessToApprove?.recipients_history || [];
            const combinedHistory = isPremium ? existingHistory : [...existingHistory, ...newHistory];
            
            const approveData = { 
                is_active: true,
                current_month_start_date: today,
                pending_recipients_to_send: []
            };
            if (!isPremium) {
                approveData.current_month_recipients_count = pendingRecipientsCount;
                approveData.total_recipients_sent = pendingRecipientsCount;
                approveData.recipients_history = combinedHistory;
            }
            
            await base44.entities.Business.update(businessId, approveData);
            
            if (!isPremium && pendingRecipientsCount > 0) {
                try { await sendPendingEmails(businessToApprove, pendingRecipients); } catch (e) {}
            }
            
            if (businessToApprove) {
                const months = businessToApprove.payment_months || 1;
                const expiryDate = new Date();
                expiryDate.setMonth(expiryDate.getMonth() + months);
                const expiryStr = expiryDate.toLocaleDateString('he-IL', { year: 'numeric', month: 'long', day: 'numeric' });

                await sendEmailViaResend({
                    to: getBusinessOwnerEmail(businessToApprove),
                    subject: `🎉 העסק "${businessToApprove.name}" אושר ועלה לפרסום!`,
                    html: `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #10b981;">מזל טוב! העסק שלך אושר!</h2>
                        <p>יש לנו חדשות מעולות! העסק שלך <strong>"${businessToApprove.name}"</strong> אושר ועכשיו מופיע באתר "פרסום המונים".</p>
                        ${isPremium ? `
                        <div style="background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%); border-radius: 12px; padding: 20px; margin: 20px 0; color: white;">
                            <h3 style="margin-top: 0; color: white;">✨ מסלול פרמיום — פעיל!</h3>
                            <p style="opacity: 0.9; margin: 0;">העסק שלך מפורסם למשך <strong>${months} ${months === 1 ? 'חודש' : 'חודשים'}</strong> עד <strong>${expiryStr}</strong>.</p>
                        </div>
                        <div style="background-color: #f0fdf4; border: 2px solid #10b981; border-radius: 12px; padding: 18px; margin: 20px 0;">
                            <h3 style="color: #065f46; margin-top: 0; font-size: 15px;">💡 הגדל את החשיפה שלך עוד יותר!</h3>
                            <ul style="color: #047857; font-size: 14px; line-height: 2; margin: 0; padding-right: 20px;">
                                <li>שלח <strong>מיילים לבקשת המלצות</strong> — מגביר אמינות ומקדם בדירוג</li>
                                <li>שלח <strong>מיילים פרסומיים</strong> — כל שליחה מקדמת אותך למעלה</li>
                                <li>כל 7 מיילים = חודש פרסום נוסף שנחסך!</li>
                            </ul>
                        </div>
                        ` : `${pendingRecipientsCount > 0 ? `<div style="background-color: #d1fae5; border: 2px solid #10b981; border-radius: 12px; padding: 20px; margin: 20px 0;"><h3 style="color: #065f46; margin-top: 0;">✅ המיילים הפרסומיים נשלחו!</h3><p>שלחנו ${pendingRecipientsCount} מיילים פרסומיים לנמענים שהזנת.</p></div>` : ''}`}
                        <div style="background-color: #f8fafc; border: 2px solid #0d9488; border-radius: 12px; padding: 22px; margin: 24px 0;">
                            <h3 style="color: #0f766e; margin-top: 0; font-size: 18px;">🚀 מה הלאה?</h3>
                            <p style="color: #334155; margin: 8px 0 14px;">מעכשיו לוח הבקרה האישי שלך הוא מרכז הפעילות — נכנסים אליו בלחיצה אחת ומקבלים שליטה מלאה על העסק:</p>
                            <ul style="list-style: none; padding: 0; margin: 0; color: #1e293b; line-height: 1.9;">
                                <li style="margin-bottom: 10px;">✅ <strong>עריכה ועדכון מלאים</strong> של פרטי העסק, התמונות, הקטלוגים, מיקום העסק ודרכי יצירת הקשר — בכל זמן ובאופן עצמאי.</li>
                                <li style="margin-bottom: 10px;">✅ <strong>הארכה ועדכון של תקופת הפרסום</strong> באתר — מעבר לתקופה שכבר קיבלת, כדי להישאר חשופים לקהל שלך לאורך זמן.</li>
                                <li>✅ <strong>חידוש משמעותי:</strong> שליחת <strong>מיילים פרסומיים מעוצבים</strong> על העסק שלך, וכן <strong>מיילים מעוצבים לבקשת המלצות</strong> מלקוחות מרוצים — ישירות מתוך האתר.</li>
                            </ul>
                        </div>
                        <div style="text-align: center; margin: 30px 0;"><a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">כנס ללוח הבקרה שלך</a></div>
                        <p>תודה שהצטרפת לקהילת "פרסום המונים"!<br>צוות פרסום המונים</p>
                    </div>`,
                    from_name: 'צוות פרסום המונים',
                    reply_to: 'info@pirsum-hamonim.com'
                });
            }
            
            await loadBusinesses();
        } catch (error) {
            console.error("Failed to approve business:", error);
            alert("שגיאה באישור העסק.");
        } finally {
            setProcessingBusinesses(prev => { const s = new Set(prev); s.delete(businessId); return s; });
        }
    };

    const handleApproveChanges = async (businessId) => {
        if (processingBusinesses.has(businessId)) return;
        setProcessingBusinesses(prev => new Set([...prev, businessId]));
        
        try {
            const business = businesses.find(b => b.id === businessId);
            if (!business || !business.pending_changes) {
                alert("לא נמצאו שינויים ממתינים לאישור.");
                setProcessingBusinesses(prev => { const s = new Set(prev); s.delete(businessId); return s; });
                return;
            }

            let pendingChangesObj = business.pending_changes;
            if (typeof pendingChangesObj === 'string') {
                try { pendingChangesObj = JSON.parse(pendingChangesObj); } catch (e) {
                    alert("שגיאה בפענוח נתוני השינויים.");
                    setProcessingBusinesses(prev => { const s = new Set(prev); s.delete(businessId); return s; });
                    return;
                }
            }

            await base44.entities.Business.update(businessId, { ...pendingChangesObj, has_pending_changes: false, pending_changes: null });

            await sendEmailViaResend({
                to: getBusinessOwnerEmail(business),
                subject: `✅ השינויים לעסק "${business.name}" אושרו!`,
                html: `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                    <h2 style="color: #10b981;">השינויים אושרו בהצלחה!</h2>
                    <p>השינויים שביקשת לעסק <strong>"${business.name}"</strong> נבדקו ואושרו.</p>
                    <div style="text-align: center; margin: 30px 0;"><a href="${window.location.origin}${createPageUrl("Business")}?id=${businessId}" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">צפה בעסק המעודכן</a></div>
                    <p>בהצלחה,<br>צוות פרסום המונים</p>
                </div>`,
                from_name: 'צוות פרסום המונים',
                reply_to: 'info@pirsum-hamonim.com'
            });

            await loadBusinesses();
        } catch (error) {
            console.error("Failed to approve changes:", error);
            alert("שגיאה באישור השינויים.");
        } finally {
            setProcessingBusinesses(prev => { const s = new Set(prev); s.delete(businessId); return s; });
        }
    };

    const handleToggleActive = async (businessId, currentlyActive) => {
        try {
            await base44.entities.Business.update(businessId, { is_active: !currentlyActive });
            await loadBusinesses();
        } catch (error) {
            console.error("Failed to toggle business active status:", error);
            alert("שגיאה בשינוי סטטוס העסק.");
        }
    };

    const handleExtendMonthWithoutEmails = async (business) => {
        if (!confirm(`האם להאריך את תוקף העסק "${business.name}" בחודש נוסף? (מתנה - ללא שליחת מיילים בפועל)`)) return;

        try {
            // מוסיפים 7 רשומות פיקטיביות מסוג 'gift' - כל 7 = חודש אחד
            // רשומות gift נספרות לחישוב תאריך הסיום, אך לא לדירוג (total_recipients_sent לא משתנה)
            const today = new Date().toISOString().split('T')[0];
            const currentHistory = business.recipients_history || [];
            const giftEntries = Array.from({ length: 7 }, (_, i) => ({
                email: `gift-${Date.now()}-${i}@system`,
                sent_date: today,
                month: today.substring(0, 7),
                type: 'gift'
            }));

            // בדיקה אם החודש הנוכחי פג — אם כן, מאפסים את תאריך תחילת החודש
            const existingStartDate = business.current_month_start_date;
            let newStartDate = existingStartDate;
            if (!existingStartDate) {
                newStartDate = today;
            } else {
                const monthStartDate = new Date(existingStartDate);
                // סופרים רק רשומות מאז תאריך תחילת החודש הנוכחי (עקבי עם getBusinessStatus)
                const historyFromStart = (business.recipients_history || []).filter(r => r.sent_date && new Date(r.sent_date) >= monthStartDate);
                const monthsEarned = Math.floor(historyFromStart.length / 7);
                const existingMonthEnd = addDays(monthStartDate, monthsEarned * 30);
                if (differenceInDays(existingMonthEnd, new Date()) <= 0) {
                    newStartDate = today;
                }
            }

            await base44.entities.Business.update(business.id, {
                is_active: true,
                current_month_start_date: newStartDate,
                recipients_history: [...currentHistory, ...giftEntries],
                last_warning_sent_date: null,
                last_warning_type: null
            });
            await loadBusinesses();
            alert('תוקף העסק הוארך בחודש בהצלחה! ✅');
        } catch (error) {
            console.error("Failed to extend business month:", error);
            alert("שגיאה בהארכת התוקף.");
        }
    };

    const handleDelete = async (businessId) => {
        try {
            await base44.entities.Business.delete(businessId);
            await loadBusinesses();
        } catch (error) {
            console.error("Failed to delete business:", error);
            alert("שגיאה במחיקת העסק.");
        }
    };
    
    const handleSaveBusiness = async () => {
        await loadBusinesses();
        setEditingBusiness(null);
    };

    const handleAddBusinessSave = async () => {
        await loadBusinesses();
        setShowAddBusinessDialog(false);
    };

    const handleToggleAiOnboarding = async (checked) => {
        try {
            const settings = await base44.entities.SystemSetting.filter({ key: 'enable_ai_onboarding' });
            if (settings && settings.length > 0) {
                await base44.entities.SystemSetting.update(settings[0].id, { is_enabled: checked });
            } else {
                await base44.entities.SystemSetting.create({ key: 'enable_ai_onboarding', is_enabled: checked });
            }
            setAiOnboardingEnabled(checked);
        } catch (error) {
            console.error("Failed to update AI onboarding setting:", error);
            alert("שגיאה בעדכון הגדרות מערכת.");
        }
    };

    const handleSavePremiumPrice = async () => {
        setIsSavingPrice(true);
        try {
            const settings = await base44.entities.SystemSetting.filter({ key: 'premium_monthly_price' });
            if (settings && settings.length > 0) {
                await base44.entities.SystemSetting.update(settings[0].id, { value: String(premiumMonthlyPrice) });
            } else {
                await base44.entities.SystemSetting.create({ key: 'premium_monthly_price', value: String(premiumMonthlyPrice) });
            }
            alert(`✅ המחיר עודכן ל-${premiumMonthlyPrice} ₪/חודש`);
        } catch (error) {
            alert("שגיאה בעדכון המחיר.");
        } finally {
            setIsSavingPrice(false);
        }
    };

    const handleTogglePaymentPlan = async (checked) => {
        try {
            const settings = await base44.entities.SystemSetting.filter({ key: 'enable_payment_plan' });
            if (settings && settings.length > 0) {
                await base44.entities.SystemSetting.update(settings[0].id, { is_enabled: checked });
            } else {
                await base44.entities.SystemSetting.create({ key: 'enable_payment_plan', is_enabled: checked });
            }
            setPaymentPlanEnabled(checked);
        } catch (error) {
            console.error("Failed to update payment plan setting:", error);
            alert("שגיאה בעדכון הגדרות מערכת.");
        }
    };

    const handleToggleHideBusinessCounts = async (checked) => {
        try {
            const settings = await base44.entities.SystemSetting.filter({ key: 'hide_business_counts' });
            if (settings && settings.length > 0) {
                await base44.entities.SystemSetting.update(settings[0].id, { is_enabled: checked });
            } else {
                await base44.entities.SystemSetting.create({ key: 'hide_business_counts', is_enabled: checked });
            }
            setHideBusinessCounts(checked);
        } catch (error) {
            console.error("Failed to update hide business counts setting:", error);
            alert("שגיאה בעדכון הגדרות מערכת.");
        }
    };

    const handleToggleFreeWithoutEmails = async (checked) => {
        try {
            const settings = await base44.entities.SystemSetting.filter({ key: 'enable_free_without_emails' });
            if (settings && settings.length > 0) {
                await base44.entities.SystemSetting.update(settings[0].id, { is_enabled: checked });
            } else {
                await base44.entities.SystemSetting.create({ key: 'enable_free_without_emails', is_enabled: checked });
            }
            setFreeWithoutEmailsEnabled(checked);
        } catch (error) {
            console.error("Failed to update free without emails setting:", error);
            alert("שגיאה בעדכון הגדרות מערכת.");
        }
    };

    const handleToggleWhatsappFloating = async (checked) => {
        try {
            const settings = await base44.entities.SystemSetting.filter({ key: 'whatsapp_floating_enabled' });
            if (settings && settings.length > 0) {
                await base44.entities.SystemSetting.update(settings[0].id, { is_enabled: checked });
            } else {
                await base44.entities.SystemSetting.create({ key: 'whatsapp_floating_enabled', is_enabled: checked });
            }
            setWhatsappFloatingEnabled(checked);
        } catch (error) {
            console.error("Failed to update WhatsApp floating setting:", error);
            alert("שגיאה בעדכון הגדרות מערכת.");
        }
    };

    const handleToggleGmailForPromotion = async (checked) => {
        try {
            const settings = await base44.entities.SystemSetting.filter({ key: 'use_gmail_for_promotion' });
            if (settings && settings.length > 0) {
                await base44.entities.SystemSetting.update(settings[0].id, { is_enabled: checked });
            } else {
                await base44.entities.SystemSetting.create({ key: 'use_gmail_for_promotion', is_enabled: checked });
            }
            setUseGmailForPromotion(checked);
        } catch (error) {
            console.error("Failed to update Gmail promotion setting:", error);
            alert("שגיאה בעדכון הגדרות מערכת.");
        }
    };

    const handleExportToHTML = () => {
        const htmlContent = `<!DOCTYPE html><html dir="rtl" lang="he"><head><meta charset="UTF-8"><title>טופס רישום עסק</title></head><body><h1>פרסום המונים - טופס רישום</h1></body></html>`;
        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'טופס_רישום_עסק.html';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        alert('✅ הקובץ הורד!');
    };

    const handleUpdateRecipients = async (businessId, delta, isMonthly = true) => {
        try {
            const business = businesses.find(b => b.id === businessId);
            if (!business) return;

            const currentCount = business.current_month_recipients_count || 0;
            const totalSent = business.total_recipients_sent || 0;

            let newCount = currentCount;
            let newTotal = totalSent;

            if (isMonthly) {
                newCount = Math.max(0, currentCount + delta);
                newTotal = Math.max(0, totalSent + delta);
            } else {
                newTotal = Math.max(newCount, totalSent + delta);
            }

            // עדכון recipients_history כדי שחישוב הסטטוס יהיה מדויק
            let newHistory = [...(business.recipients_history || [])];
            const today = new Date().toISOString().split('T')[0];
            const currentMonth = today.substring(0, 7);
            if (delta > 0) {
                // הוסף רשומה ידנית
                for (let i = 0; i < delta; i++) {
                    newHistory.push({ email: `manual-${Date.now()}-${i}@admin`, sent_date: today, month: currentMonth, type: 'promotion' });
                }
            } else if (delta < 0) {
                // הסר את הרשומה האחרונה
                newHistory = newHistory.slice(0, newHistory.length + delta);
            }

            const updateData = {
                current_month_recipients_count: newCount,
                total_recipients_sent: newTotal,
                recipients_history: newHistory
            };
            
            if (business.is_active && !business.current_month_start_date) {
                updateData.current_month_start_date = new Date().toISOString().split('T')[0];
            }
            
            if (newCount >= 7) {
                const todayStr = new Date().toISOString().split('T')[0];
                const shouldResetDate = !business.is_active || (() => {
                    // בדיקה אם החודש הנוכחי פג
                    if (!business.current_month_start_date) return true;
                    const monthsEarned = Math.floor((business.recipients_history?.length || 0) / 7);
                    const monthEnd = addDays(new Date(business.current_month_start_date), monthsEarned * 30);
                    return differenceInDays(monthEnd, new Date()) <= 0;
                })();

                if (shouldResetDate) {
                    updateData.current_month_start_date = todayStr;
                    updateData.last_warning_sent_date = null;
                    updateData.last_warning_type = null;
                }
                if (!business.is_active) {
                    updateData.is_active = true;
                }
            }
            
            await base44.entities.Business.update(businessId, updateData);
            await loadBusinesses();
        } catch (error) {
            console.error("Failed to update recipients:", error);
            alert("שגיאה בעדכון מספר המיילים.");
        }
    };

    const handleSendWarning1 = async (business) => {
        try {
            // שימוש בלוגיקה המאוחדת — זהה לחישוב שמוצג בכרטיסיית העסק
            const daysRemaining = getBusinessDaysRemaining(business) ?? 0;
            const viewCount = business.view_count || 0;
            const w1Res = await sendEmailViaResend({
                to: getBusinessOwnerEmail(business),
                subject: `⏰ התראה: נשארו ${daysRemaining} ימים לסיום הפרסום של "${business.name}"`,
                html: `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6; max-width: 600px; margin: 0 auto; color: #1e293b;">
                    <h2 style="color: #f59e0b;">⏰ תזכורת: נשארו ${daysRemaining} ימים בלבד!</h2>
                    <p>שלום,<br>חודש הפרסום של <strong>"${business.name}"</strong> עומד להסתיים בקרוב.</p>

                    ${viewCount > 0 ? `<div style="background:#e0e7ff;border:2px solid #6366f1;border-radius:12px;padding:16px;margin:20px 0;text-align:center;"><strong style="color:#312e81;">👀 העסק שלך כבר קיבל ${viewCount} צפיות!</strong><p style="color:#4338ca;margin:4px 0 0;">חבל לאבד את החשיפה הזו.</p></div>` : ''}

                    <p style="font-size:16px;font-weight:700;margin:24px 0 12px;">יש לך 2 דרכים להמשיך:</p>

                    <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:18px;margin-bottom:14px;">
                        <h3 style="color:#15803d;margin:0 0 8px;">✉️ אפשרות 1 — שליחת 7 מיילים (חינם)</h3>
                        <p style="margin:0;font-size:14px;color:#166534;">שלח את כרטיס הביקור של העסק ל-7 חברים, מכרים או לקוחות — וחודש פרסום נוסף מתווסף אוטומטית.</p>
                    </div>

                    <div style="background:#faf5ff;border:1px solid #c4b5fd;border-radius:10px;padding:18px;margin-bottom:24px;">
                        <h3 style="color:#6d28d9;margin:0 0 8px;">💳 אפשרות 2 — מסלול פרימיום (רק ב -  ${Math.round(premiumMonthlyPrice * 0.83)} ₪/חודש בתשלום שנתי)</h3>
                        <p style="margin:0;font-size:14px;color:#5b21b6;">שלם ותיהנה מחשיפה מלאה ללא צורך בשליחת מיילים — מתאים לעסקים שרוצים נוכחות קבועה.</p>
                    </div>

                    <div style="text-align:center;margin:28px 0;">
                        <a href="${window.location.origin}${createPageUrl('Dashboard')}" style="background:#f59e0b;color:white;padding:14px 36px;text-decoration:none;border-radius:12px;display:inline-block;font-weight:800;font-size:17px;box-shadow:0 4px 12px rgba(245,158,11,0.3);">לבחירת אפשרות המשך ←</a>
                    </div>
                    <p>תודה שאתה חלק מקהילת "פרסום המונים"!<br>צוות פרסום המונים</p>
                </div>`,
                from_name: 'פרסום המונים - התראה אוטומטית'
            });
            
            await base44.entities.Business.update(business.id, { last_warning_sent_date: new Date().toISOString(), last_warning_type: '3_days_left' });
            await saveAdminEmail(business, 'warning1', `⏰ התראה: נשארו ${daysRemaining} ימים לסיום הפרסום של "${business.name}"`, w1Res?.data?.messageId || null);
            await loadBusinesses();
            alert('✅ התראה 1 נשלחה בהצלחה!');
        } catch (error) {
            console.error('Failed to send warning 1:', error);
            alert('❌ שגיאה בשליחת ההתראה');
        }
    };

    const handleSendWarning2 = async (business) => {
        try {
            const viewCount = business.view_count || 0;
            const w2Res = await sendEmailViaResend({
                to: getBusinessOwnerEmail(business),
                subject: `🚨 העסק "${business.name}" הוסר מהאתר - כך מחזירים אותו`,
                html: `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6; max-width: 600px; margin: 0 auto; color: #1e293b;">
                    <h2 style="color: #dc2626;">🛑 הפרסום של "${business.name}" הסתיים</h2>
                    <p>שלום,<br>לצערנו, תקופת הפרסום של העסק שלך פגה — ולקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>

                    ${viewCount > 0 ? `<div style="background:#e0e7ff;border:2px solid #6366f1;border-radius:12px;padding:16px;margin:20px 0;text-align:center;"><strong style="color:#312e81;">👀 העסק שלך צבר ${viewCount} צפיות!</strong><p style="color:#4338ca;margin:4px 0 0;">השקעת את הזמן לבנות נוכחות — חבל לאבד את כל החשיפה הזו.</p></div>` : ''}

                    <p style="font-size:16px;font-weight:700;margin:24px 0 12px;">יש לעסק — 2 דרכים לחזור לאוויר:</p>

                    <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:18px;margin-bottom:14px;">
                        <h3 style="color:#15803d;margin:0 0 8px;">✉️ אפשרות 1 — שליחת 7 מיילים (חינם)</h3>
                        <p style="margin:0;font-size:14px;color:#166534;">שלח את כרטיס הביקור של העסק ל-7 חברים, מכרים או לקוחות — ו-30 ימי פרסום יתווספו אוטומטית מיד לאחר אישור.</p>
                    </div>

                    <div style="background:#faf5ff;border:1px solid #c4b5fd;border-radius:10px;padding:18px;margin-bottom:24px;">
                        <h3 style="color:#6d28d9;margin:0 0 8px;">💳 אפשרות 2 — מסלול פרימיום (רק ב -  ${Math.round(premiumMonthlyPrice * 0.83)} ₪/חודש בתשלום שנתי)</h3>
                        <p style="margin:0;font-size:14px;color:#5b21b6;">שלם ותיהנה מחשיפה מלאה ורציפה ללא הגבלה — ללא שליחת מיילים. אפשרות נוחה לעסקים פעילים.</p>
                    </div>

                    <div style="text-align:center;margin:28px 0;">
                        <a href="${window.location.origin}${createPageUrl('Dashboard')}" style="background:#dc2626;color:white;padding:14px 36px;text-decoration:none;border-radius:12px;display:inline-block;font-weight:800;font-size:17px;box-shadow:0 4px 12px rgba(220,38,38,0.3);">החזר את העסק לאוויר עכשיו ←</a>
                    </div>
                    <p>נשמח לראות אותך חוזר!<br>צוות פרסום המונים</p>
                </div>`,
                from_name: 'פרסום המונים - התראה חשובה'
            });
            
            await base44.entities.Business.update(business.id, { last_warning_sent_date: new Date().toISOString(), last_warning_type: 'expired' });
            await saveAdminEmail(business, 'warning2', `🚨 העסק "${business.name}" הוסר מהאתר - כך מחזירים אותו`, w2Res?.data?.messageId || null);
            await loadBusinesses();
            alert('✅ התראה 2 נשלחה בהצלחה!');
        } catch (error) {
            console.error('Failed to send warning 2:', error);
            alert('❌ שגיאה בשליחת ההתראה');
        }
    };

    const handleSendInquiry = async (business, isExpired = false) => {
        const confirmMsg = isExpired
            ? `האם לשלוח מייל בירור על חידוש הפרסום ל-${business.name}?`
            : `האם לשלוח מייל בירור ל-${business.name}?`;
        if (!confirm(confirmMsg)) return;

        const subject = isExpired
            ? `🤔 רצינו להבין — מה קרה עם הפרסום של "${business.name}"?`
            : `💬 רצינו לשמוע ממך - "${business.name}"`;

        const html = isExpired
            ? `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.8; max-width: 600px; margin: 0 auto; color: #1e293b;">
                <h2 style="color: #0d9488; border-bottom: 2px solid #ccfbf1; padding-bottom: 10px;">שלום,</h2>
                
                <p style="font-size: 16px;">שמנו לב שחודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים — והעסק ירד מהאתר.</p>
                <p style="font-size: 16px;">מאז לא חידשת את הפרסום, וזה הפתיע אותנו — הרי ראינו שהיה לך פרסום פעיל וגולשים שצפו בעסק שלך.</p>

                <div style="background: #fef3c7; border-right: 4px solid #f59e0b; border-radius: 8px; padding: 20px; margin: 24px 0;">
                    <p style="margin: 0; font-size: 15px; color: #92400e; font-weight: 600;">רצינו פשוט לשאול:</p>
                    <ul style="margin: 12px 0 0 0; font-size: 15px; color: #78350f; line-height: 2.2;">
                        <li>האם נתקלת בקושי טכני בשליחת המיילים?</li>
                        <li>האם אין לך כרגע 7 אנשי קשר מתאימים לשלוח אליהם?</li>
                        <li>האם יש משהו שלא הבנת או שנראה מסורבל מדי?</li>
                        <li>או שפשוט הפסקת להיות מעוניין בפרסום?</li>
                    </ul>
                    <p style="margin: 12px 0 0 0; font-size: 15px; color: #92400e;">
                        <strong>כל תשובה תעזור לנו לשפר ולאפשר לנו לעזור לך — פשוט ענה על מייל זה.</strong>
                    </p>
                </div>

                <p style="font-size: 16px;">אם תרצה לחזור לפרסום — זה פשוט וקל:</p>
                <ol style="font-size: 16px; line-height: 2.4; color: #334155;">
                    <li>היכנס ללוח הבקרה שלך</li>
                    <li>שלח מייל פרסומי ל-7 אנשי קשר</li>
                    <li>העסק חוזר לאתר ל-30 יום נוספים 🎉</li>
                </ol>

                <div style="text-align: center; margin: 28px 0;">
                    <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="display: inline-block; background: #0d9488; color: white; padding: 14px 32px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 17px; box-shadow: 0 4px 12px rgba(13,148,136,0.25);">
                        חזור לפרסום ›
                    </a>
                </div>

                <p style="font-size: 14px; color: #64748b; background: #f8fafc; padding: 14px; border-radius: 8px; border: 1px solid #e2e8f0;">
                    💡 <strong>לא חייב לעשות הכל לבד:</strong> אם יש קושי כלשהו — צור עמנו קשר ונשמח לעזור ביחד.
                </p>

                <p style="margin-top: 28px; color: #475569; font-size: 15px;">
                    נשמח לשמוע ממך,<br>
                    <strong style="color: #0d9488;">צוות פרסום המונים</strong>
                </p>
            </div>`
            : `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.8; max-width: 600px; margin: 0 auto; color: #1e293b;">
                <h2 style="color: #0d9488; border-bottom: 2px solid #ccfbf1; padding-bottom: 10px;">שלום,</h2>
                
                <p style="font-size: 16px;">ראינו שנרשמת לפרסום המונים עם העסק <strong>"${business.name}"</strong> — ואנחנו שמחים על כך!</p>

                <p style="font-size: 16px;">עם זאת, שמנו לב שתהליך הרישום טרם הושלם, ואנחנו ממתינים לך.</p>

                <div style="background: #f0fdfa; border-right: 4px solid #0d9488; border-radius: 8px; padding: 20px; margin: 24px 0;">
                    <p style="margin: 0; font-size: 15px; color: #115e59;">
                        רצינו לשאול — האם נתקלת בקושי כלשהו בתהליך? 
                        האם משהו לא היה ברור? האם יש משהו שמונע ממך להשלים את הרישום?
                    </p>
                    <p style="margin: 12px 0 0 0; font-size: 15px; color: #115e59;">
                        <strong>נשמח מאוד לעזור בכל שאלה, ספק, או חסם — פשוט ענה על מייל זה ונשמח לעזור.</strong>
                    </p>
                </div>

                <p style="font-size: 16px;">אם הכל בסדר ואתה רק צריך לחזור ולסיים — הנה הקישור ישירות ללוח הבקרה:</p>

                <div style="text-align: center; margin: 28px 0;">
                    <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="display: inline-block; background: #0d9488; color: white; padding: 14px 32px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 17px; box-shadow: 0 4px 12px rgba(13,148,136,0.25);">
                        להשלמת הרישום ›
                    </a>
                </div>

                <p style="font-size: 14px; color: #64748b; background: #f8fafc; padding: 14px; border-radius: 8px; border: 1px solid #e2e8f0;">
                    💡 <strong>תזכורת קצרה:</strong> כדי שהעסק יופיע באתר, יש להזין 7 כתובות מייל של אנשים שייהנו לקבל פרסום שלך.
                </p>

                <p style="margin-top: 28px; color: #475569; font-size: 15px;">
                    בברכה ובציפייה לשמוע ממך,<br>
                    <strong style="color: #0d9488;">צוות פרסום המונים</strong>
                </p>
            </div>`;

        try {
            const inquiryRes = await sendEmailViaResend({
                to: getBusinessOwnerEmail(business),
                subject,
                html,
                from_name: 'צוות פרסום המונים - שירות לקוחות',
                reply_to: 'info@pirsum-hamonim.com'
            });
            
            await base44.entities.Business.update(business.id, { last_inquiry_sent_date: new Date().toISOString() });
            await saveAdminEmail(business, isExpired ? 'inquiry_renewal' : 'inquiry', subject, inquiryRes?.data?.messageId || null);
            await loadBusinesses();
            alert('מייל בירור נשלח בהצלחה! ✅');
        } catch (error) {
            console.error('Failed to send inquiry email:', error);
            alert('שגיאה בשליחת המייל.');
        }
    };

    const handleSendPushEmail = async (business) => {
        const currentCredits = business.current_month_recipients_count || 0;
        const remaining = 7 - currentCredits;
        const isPending = !business.is_active;
        const isExpired = business.is_active && business.current_month_start_date && 
                          differenceInDays(addDays(new Date(business.current_month_start_date), 30), new Date()) <= 0;
        
        let subject, body;
        
        if (isPending) {
            subject = `🚀 סיים את רישום העסק "${business.name}" - רק ${remaining} נמענים נותרו!`;
            body = `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                <h2 style="color: #f59e0b;">⏰ העסק שלך כמעט מוכן לפרסום!</h2>
                <p>ראינו שהתחלת לרשום את העסק <strong>"${business.name}"</strong>, אך טרם השלמת את התהליך.</p>
                <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                    <h3 style="color: #92400e; margin-top: 0;">נשארו רק ${remaining} נמענים נוספים! 🎯</h3>
                    <p style="font-size: 18px; color: #78350f;">כבר הזנת ${currentCredits} מתוך 7 הנדרשים - כמעט שם!</p>
                </div>
                <div style="text-align: center; margin: 30px 0;"><a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #f59e0b; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 18px;">השלם את הרישום עכשיו! 🚀</a></div>
                <p>בהצלחה,<br>צוות פרסום המונים</p>
            </div>`;
        } else if (isExpired) {
            subject = `⚠️ העסק "${business.name}" ירד מהאתר - חזור לפרסום בקלות!`;
            body = `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                <h2 style="color: #dc2626;">⚠️ העסק שלך ירד מהפרסום!</h2>
                <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים והוא כבר לא מופיע באתר.</p>
                <div style="text-align: center; margin: 30px 0;"><a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #dc2626; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 18px;">חזור לפרסום עכשיו! 🔥</a></div>
                <p>בהצלחה,<br>צוות פרסום המונים</p>
            </div>`;
        } else {
            alert('לא ניתן לשלוח מייל דחיפה לעסק זה.');
            return;
        }
        
        try {
            const pushRes = await sendEmailViaResend({
                to: getBusinessOwnerEmail(business), subject, html: body,
                from_name: 'צוות פרסום המונים - דחוף',
                reply_to: 'info@pirsum-hamonim.com'
            });
            await base44.entities.Business.update(business.id, { last_push_email_sent_date: new Date().toISOString() });
            await saveAdminEmail(business, 'push', subject, pushRes?.data?.messageId || null);
            await loadBusinesses();
            alert('מייל הדחיפה נשלח בהצלחה! ✅');
        } catch (error) {
            console.error('Failed to send push email:', error);
            alert('שגיאה בשליחת המייל.');
        }
    };

    if (isLoading) {
        return <div className="flex justify-center items-center h-screen"><LoadingSpinner size="lg" /></div>;
    }

    if (!user) {
        return (
            <div className="container mx-auto py-20 text-center">
                <AlertCircle className="h-12 w-12 mx-auto text-purple-500" />
                <p className="mt-4 text-2xl font-bold text-gray-700">נדרשת התחברות</p>
                <button onClick={() => base44.auth.redirectToLogin(window.location.href)} className="btn-primary mt-8 px-8 py-3 text-lg">התחברות</button>
            </div>
        );
    }

    if (!isAdmin) {
        return (
            <div className="container mx-auto py-20 text-center">
                <AlertCircle className="h-12 w-12 mx-auto text-red-500" />
                <p className="mt-4 text-2xl font-bold text-gray-700">אין לך הרשאת גישה לעמוד זה.</p>
                <p className="mt-2 text-gray-500">דף זה מיועד למנהלי המערכת בלבד.</p>
            </div>
        );
    }
    
    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <div className="bg-white border-b border-slate-100 mb-12">
                <div className="container mx-auto px-4 py-12 md:py-16">
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-4xl">
                        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-4 relative inline-block">
                            לוח בקרה למנהל
                            <span className="text-teal-600 text-5xl">.</span>
                            <motion.div initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ delay: 0.5, duration: 0.8 }} className="absolute -bottom-2 right-0 h-2 bg-gradient-to-r from-teal-500 to-transparent rounded-full" />
                        </h1>
                        <p className="text-xl text-slate-500 font-medium max-w-2xl mt-4">ניהול עסקים, משתמשים ותוכן במקום אחד.</p>
                    </motion.div>
                </div>
            </div>

            <div className="container mx-auto px-4 pb-20">
                <div className="flex flex-col lg:flex-row gap-8 items-start">
                    <AdminSidebar counts={{
                        contactMessages: pendingContactMessages,
                        pendingRecommendations: pendingRecommendations,
                        pendingBusinesses: pendingBusinesses.length,
                        pendingChanges: businessesWithPendingChanges.length,
                        requiredAlerts: activeBusinesses.filter(b => {
                            const days = getBusinessDaysRemaining(b);
                            return days !== null && days <= 3;
                        }).length,
                    }} />
                    
                    <div className="flex-1 min-w-0 space-y-12">

            <div id="system-settings" className="mb-8">
                <AdminSystemSettings />
                {false && <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                    <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                        <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                            <div className="bg-slate-100 p-2 rounded-lg"><Shield className="w-5 h-5 text-slate-600" /></div>
                            הגדרות מערכת
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-8">
                        <div className="space-y-4 max-w-xl">
                            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                                <div>
                                    <h3 className="font-bold text-slate-900">אפשר הוספת עסק ע"י נציג AI</h3>
                                    <p className="text-sm text-slate-500">כאשר כבוי, האפשרות תוסר מלוח הבקרה ותישאר רק הוספה ידנית.</p>
                                </div>
                                <Switch checked={aiOnboardingEnabled} onCheckedChange={handleToggleAiOnboarding} />
                            </div>
                            <div className="flex items-center justify-between p-4 bg-purple-50 rounded-xl border border-purple-200">
                                <div>
                                    <h3 className="font-bold text-purple-900 flex items-center gap-2">
                                        💳 הפעל מסלול פרסום בתשלום
                                    </h3>
                                    <p className="text-sm text-purple-700">כאשר מופעל, יופיע מסלול פרמיום לצד המסלול הקהילתי בשלב הרישום.</p>
                                    <p className="text-xs text-purple-500 mt-1">מסלול זה אינו דורש שליחת מיילים — תשלום מחליף את הדרישה.</p>
                                </div>
                                <Switch 
                                    checked={paymentPlanEnabled} 
                                    onCheckedChange={handleTogglePaymentPlan}
                                    className="data-[state=checked]:bg-purple-600"
                                />
                            </div>

                            <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-xl border-2 border-emerald-300">
                                <div className="flex-1">
                                    <h3 className="font-bold text-emerald-900 flex items-center gap-2">
                                        🎁 פרסום חינמי ללא שליחת מיילים
                                    </h3>
                                    <p className="text-sm text-emerald-700 mt-1">כאשר מופעל, מסלול הפרסום החינמי בשלב 2 של הרישום יוצע <strong>ללא דרישת 7 מיילים</strong> - העסקים יקבלו 3 חודשי פרסום במתנה לאחר אישור המנהל.</p>
                                    <ul className="text-xs text-emerald-600 mt-2 space-y-0.5 list-disc pr-4">
                                        <li>כל העסקים יוצגו בעמוד הבית (ללא תנאי 7 מיילים)</li>
                                        <li>בעת אישור המנהל, העסק יסומן אוטומטית כאילו נשלחו 7 מיילים</li>
                                        <li>התראות יסתמכו על תקופת 3 חודשים / מנוי בתשלום</li>
                                        <li>שליחת מיילים תישאר זמינה ותמשיך להשפיע על הדירוג</li>
                                    </ul>
                                </div>
                                <Switch
                                    checked={freeWithoutEmailsEnabled}
                                    onCheckedChange={handleToggleFreeWithoutEmails}
                                    className="data-[state=checked]:bg-emerald-600"
                                />
                            </div>

                            <div className="flex items-center justify-between p-4 bg-amber-50 rounded-xl border border-amber-200">
                                <div>
                                    <h3 className="font-bold text-amber-900 flex items-center gap-2">
                                        🙈 הסתר מספרי עסקים בעמוד הבית
                                    </h3>
                                    <p className="text-sm text-amber-700">כאשר מופעל, יוסתרו הריבועים "עסקים פעילים" (סטטיסטיקה) ו"כבר X+ עסקים הצטרפו" מעמוד הבית.</p>
                                    <p className="text-xs text-amber-500 mt-1">שימושי כשמספר העסקים עדיין קטן ולא רוצים להציג אותו.</p>
                                </div>
                                <Switch
                                    checked={hideBusinessCounts}
                                    onCheckedChange={handleToggleHideBusinessCounts}
                                    className="data-[state=checked]:bg-amber-600"
                                />
                            </div>

                            <div className="flex items-center justify-between p-4 bg-[#25D366]/10 rounded-xl border-2 border-[#25D366]/30">
                                <div>
                                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                                        💬 הצג כפתור צף לוואטסאפ בכל האתר
                                    </h3>
                                    <p className="text-sm text-slate-700">כאשר מופעל, יוצג כפתור וואטסאפ צף ירוק בפינה הימנית-תחתונה של כל עמודי האתר (מלבד עמוד "צור קשר" שבו ממילא קיים כפתור ייעודי).</p>
                                    <p className="text-xs text-slate-500 mt-1">המספר: 053-522-0700</p>
                                </div>
                                <Switch
                                    checked={whatsappFloatingEnabled}
                                    onCheckedChange={handleToggleWhatsappFloating}
                                    className="data-[state=checked]:bg-[#25D366]"
                                />
                            </div>

                            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border border-blue-200">
                                <div>
                                    <h3 className="font-bold text-blue-900 flex items-center gap-2">
                                        📧 שלח מיילים פרסומיים דרך Gmail של בעל העסק
                                    </h3>
                                    <p className="text-sm text-blue-700">כאשר מופעל, מיילים פרסומיים ובקשות המלצה יישלחו דרך חשבון Gmail האישי של כל בעל עסק (נדרש חיבור Gmail בלוח הבקרה שלו).</p>
                                    <p className="text-xs text-blue-500 mt-1">⚠️ אם בעל עסק לא חיבר Gmail — המייל לא יישלח.</p>
                                </div>
                                <Switch
                                    checked={useGmailForPromotion}
                                    onCheckedChange={handleToggleGmailForPromotion}
                                    className="data-[state=checked]:bg-blue-600"
                                />
                            </div>

                            {/* הגדרת מחיר פרמיום */}
                            <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                                <h3 className="font-bold text-purple-900 flex items-center gap-2 mb-3">
                                    <DollarSign className="w-4 h-4" />
                                    מחיר מסלול פרמיום (לחודש)
                                </h3>
                                <p className="text-xs text-purple-600 mb-3">המחיר לחודש אחד. מחירי 3/6/12 חודשים יחושבו אוטומטית עם הנחות.</p>
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-2 flex-1 max-w-xs">
                                        <Input
                                            type="number"
                                            min="1"
                                            value={premiumMonthlyPrice}
                                            onChange={e => setPremiumMonthlyPrice(Math.max(1, parseInt(e.target.value) || 29))}
                                            className="w-24 text-center font-bold text-lg"
                                        />
                                        <span className="text-purple-700 font-semibold">₪/חודש</span>
                                    </div>
                                    <div className="text-xs text-slate-500 flex-1">
                                        <div>3 חודשים: <strong>{Math.round(premiumMonthlyPrice * 3 * 0.95)} ₪</strong> (5% הנחה)</div>
                                        <div>6 חודשים: <strong>{Math.round(premiumMonthlyPrice * 6 * 0.88)} ₪</strong> (12% הנחה)</div>
                                        <div>שנה: <strong>{Math.round(premiumMonthlyPrice * 12 * 0.83)} ₪</strong> (17% הנחה)</div>
                                    </div>
                                    <Button
                                        onClick={handleSavePremiumPrice}
                                        disabled={isSavingPrice}
                                        className="bg-purple-600 hover:bg-purple-700 text-white"
                                        size="sm"
                                    >
                                        {isSavingPrice ? <Loader2 className="w-4 h-4 animate-spin" /> : 'שמור'}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>}
            </div>

            <div id="quick-actions">
                <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-teal-50 p-2 rounded-lg"><Plus className="w-5 h-5 text-teal-600" /></div>
                        פעולות מהירות
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Button onClick={() => setShowAddBusinessDialog(true)} className="h-auto py-4 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6">
                            <div className="bg-teal-500/20 p-2 rounded-lg ml-3"><Plus className="w-5 h-5" /></div>
                            <div className="text-right"><div className="font-bold">הוסף עסק</div><div className="text-xs text-teal-100 opacity-80">רישום ידני למשתמש</div></div>
                        </Button>
                        <Button onClick={() => setShowPrintForm(true)} variant="outline" className="h-auto py-4 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-medium rounded-xl justify-start px-6">
                            <div className="bg-slate-100 p-2 rounded-lg ml-3"><Printer className="w-5 h-5 text-slate-600" /></div>
                            <div className="text-right"><div className="font-bold">טופס להדפסה</div><div className="text-xs text-slate-500">הורדת PDF ריק</div></div>
                        </Button>
                        <Button onClick={handleExportToHTML} variant="outline" className="h-auto py-4 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-medium rounded-xl justify-start px-6">
                            <div className="bg-slate-100 p-2 rounded-lg ml-3"><FileDown className="w-5 h-5 text-slate-600" /></div>
                            <div className="text-right"><div className="font-bold">ייצוא ל-Docs</div><div className="text-xs text-slate-500">עריכה ב-Google Docs</div></div>
                        </Button>
                        <Button onClick={async () => { if (confirm('לשלוח את כל הטמפלטים למייל KOBI@MEDIA-DEAL.CO.IL?')) { try { alert('מתחיל שליחה...'); await base44.functions.invoke('sendAllTestEmails', { email: 'KOBI@MEDIA-DEAL.CO.IL' }); alert('המיילים נשלחו בהצלחה!'); } catch (e) { alert('שגיאה בשליחה: ' + e.message); } } }} variant="outline" className="h-auto py-4 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-medium rounded-xl justify-start px-6">
                            <div className="bg-slate-100 p-2 rounded-lg ml-3"><Mail className="w-5 h-5 text-slate-600" /></div>
                            <div className="text-right"><div className="font-bold">שלח טמפלטים</div><div className="text-xs text-slate-500">בדיקת כל המיילים</div></div>
                        </Button>
                        <Button onClick={() => window.location.href = '/PriceComparison'} variant="outline" className="h-auto py-4 border-teal-200 text-teal-700 hover:border-teal-300 hover:bg-teal-50 font-medium rounded-xl justify-start px-6">
                            <div className="bg-teal-50 p-2 rounded-lg ml-3"><Search className="w-5 h-5 text-teal-600" /></div>
                            <div className="text-right"><div className="font-bold">השוואת מחירים</div><div className="text-xs text-teal-500">מחירי שופרסל לפי סניף</div></div>
                        </Button>
                        <Button onClick={() => window.location.href = '/SyncDashboard'} variant="outline" className="h-auto py-4 border-indigo-200 text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50 font-medium rounded-xl justify-start px-6">
                            <div className="bg-indigo-50 p-2 rounded-lg ml-3"><RefreshCw className="w-5 h-5 text-indigo-600" /></div>
                            <div className="text-right"><div className="font-bold">לוח סנכרון</div><div className="text-xs text-indigo-500">מצב סנכרון שופרסל</div></div>
                        </Button>
                        <Button onClick={() => window.location.href = '/AdminAnalytics'} className="h-auto py-4 bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6 col-span-1 md:col-span-3">
                            <div className="bg-teal-500/20 p-2 rounded-lg ml-3"><BarChart2 className="w-5 h-5" /></div>
                            <div className="text-right"><div className="font-bold">נתוני חשיפה וקליקים — כל העסקים</div><div className="text-xs text-teal-100 opacity-80">טבלה מרכזית עם מיון לפי כל עמודה</div></div>
                        </Button>
                    </div>
                </CardContent>
            </Card>
            </div>

            <div id="admin-notification-recipients"><AdminNotificationRecipients /></div>
            <div id="update-sender"><AdminUpdateSender /></div>
            <div id="invite-sender"><AdminInviteSender /></div>
            <div id="designer-invites"><AdminDesignerInviteSender /></div>
            <div id="contact-messages"><AdminContactMessages /></div>
            <div id="pending-recommendations"><AdminPendingRecommendations /></div>
            <div id="newsletter-manager"><AdminNewsletterManager /></div>
            <div id="featured-banners"><AdminFeaturedBanners /></div>
            <div id="boost-businesses"><AdminBoostBusinesses /></div>
            <div id="hero-carousel"><AdminHeroCarousel /></div>
            <div id="restricted-dates"><AdminRestrictedDates /></div>
            <div id="bulk-category-pages"><BulkCreateCategoryPages /></div>
            <div id="bulk-business-seo-pages"><BulkCreateBusinessSeoPages /></div>
            
            <div id="required-alerts">
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-orange-50 p-2 rounded-lg"><AlertCircle className="w-5 h-5 text-orange-600" /></div>
                        התראות נדרשות
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                    <p className="text-slate-500 mb-6 text-sm">רשימת עסקים הדורשים תשומת לב (לקראת סיום או פג תוקף).</p>
                    {(() => {
                        const needWarning1 = activeBusinesses.filter(b => {
                            const days = getBusinessDaysRemaining(b);
                            return days !== null && days > 0 && days <= 3;
                        });
                        
                        const needWarning2 = activeBusinesses.filter(b => {
                            const days = getBusinessDaysRemaining(b);
                            return days !== null && days <= 0;
                        });
                        
                        return (
                            <div className="space-y-4">
                                {needWarning1.length > 0 && (
                                    <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-4">
                                        <h4 className="font-bold text-orange-900 mb-2">⏰ התראה 1 - נשארו 3 ימים או פחות ({needWarning1.length})</h4>
                                        <ul className="space-y-2 text-orange-800">
                                            {needWarning1.map(b => (
                                                <li key={b.id} className="flex justify-between items-center gap-2 p-1 hover:bg-orange-100/50 rounded">
                                                    <button onClick={() => { const el = document.getElementById(`business-${b.id}`); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.style.transition = 'background-color 0.5s ease'; el.style.backgroundColor = '#fef9c3'; setTimeout(() => { el.style.backgroundColor = ''; }, 1500); } }} className="hover:underline text-right font-medium focus:outline-none flex-1 truncate text-sm">
                                                        • {b.name} ({b.created_by})
                                                    </button>
                                                    <div className="flex items-center gap-2 flex-shrink-0">
                                                        {b.last_warning_type === '3_days_left' && b.last_warning_sent_date ? (
                                                            <span className="text-[10px] text-orange-700 bg-orange-200/50 px-2 py-0.5 rounded-full border border-orange-200">נשלח ב-{format(new Date(b.last_warning_sent_date), 'd/M HH:mm')}</span>
                                                        ) : (
                                                            <Button size="sm" variant="outline" onClick={() => handleSendWarning1(b)} className="h-6 text-[10px] border-orange-400 text-orange-700 hover:bg-orange-100 px-2 bg-white"><AlertCircle className="w-3 h-3 ml-1" />שלח התראה</Button>
                                                        )}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                
                                {needWarning2.length > 0 && (
                                    <div className="bg-red-50 border-2 border-red-300 rounded-lg p-4">
                                        <h4 className="font-bold text-red-900 mb-2">🚨 התראה 2 - העסק פג תוקפו ({needWarning2.length})</h4>
                                        <ul className="space-y-2 text-red-800">
                                            {needWarning2.map(b => (
                                                <li key={b.id} className="flex justify-between items-center gap-2 p-1 hover:bg-red-100/50 rounded">
                                                    <button onClick={() => { const el = document.getElementById(`business-${b.id}`); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.style.transition = 'background-color 0.5s ease'; el.style.backgroundColor = '#fef9c3'; setTimeout(() => { el.style.backgroundColor = ''; }, 1500); } }} className="hover:underline text-right font-medium focus:outline-none flex-1 truncate text-sm">
                                                        • {b.name} ({b.created_by})
                                                    </button>
                                                    <div className="flex items-center gap-2 flex-shrink-0">
                                                        {b.last_warning_type === 'expired' && b.last_warning_sent_date ? (
                                                            <span className="text-[10px] text-red-700 bg-red-200/50 px-2 py-0.5 rounded-full border border-red-200">נשלח ב-{format(new Date(b.last_warning_sent_date), 'd/M HH:mm')}</span>
                                                        ) : (
                                                            <Button size="sm" variant="outline" onClick={() => handleSendWarning2(b)} className="h-6 text-[10px] border-red-400 text-red-700 hover:bg-red-100 px-2 bg-white"><AlertCircle className="w-3 h-3 ml-1" />שלח התראה</Button>
                                                        )}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                
                                {needWarning1.length === 0 && needWarning2.length === 0 && (
                                    <div className="bg-green-50 border border-green-100 rounded-xl p-6 text-center">
                                        <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3"><Check className="w-6 h-6" /></div>
                                        <p className="text-green-800 font-medium">הכל תקין - אין צורך בהתראות כרגע</p>
                                    </div>
                                )}
                            </div>
                        );
                    })()}
                </CardContent>
            </Card>
            </div>

            <div className="space-y-8">
                <div id="pending-businesses">
                    <AdminBusinessList 
                        title="עסקים ממתינים לאישור"
                        businesses={pendingBusinesses}
                        onApprove={handleApprove}
                        onDelete={handleDelete}
                        onEdit={setEditingBusiness}
                        onSendMessage={setMessagingBusiness}
                        onToggleActive={handleToggleActive}
                        onSendPushEmail={handleSendPushEmail}
                        onSendInquiry={handleSendInquiry}
                        onSendWarning1={handleSendWarning1}
                        onSendWarning2={handleSendWarning2}
                        onUpdateRecipients={handleUpdateRecipients}
                        showApproveButton={true}
                        processingBusinesses={processingBusinesses}
                        allAdminEmails={allAdminEmails}
                    />
                </div>

                <div id="pending-changes">
                    <AdminBusinessList 
                        title="עסקים עם שינויים ממתינים לאישור"
                        businesses={businessesWithPendingChanges}
                        onApproveChanges={handleApproveChanges}
                        onDelete={handleDelete}
                        onEdit={setEditingBusiness}
                        onSendMessage={setMessagingBusiness}
                        onToggleActive={handleToggleActive}
                        onSendWarning1={handleSendWarning1}
                        onSendWarning2={handleSendWarning2}
                        onUpdateRecipients={handleUpdateRecipients}
                        showApproveChangesButton={true}
                        processingBusinesses={processingBusinesses}
                        allAdminEmails={allAdminEmails}
                    />
                </div>
                
                <div id="active-businesses">
                    <AdminBusinessList 
                        title="עסקים פעילים"
                        businesses={activeBusinesses}
                        onDelete={handleDelete}
                        onEdit={setEditingBusiness}
                        onSendMessage={setMessagingBusiness}
                        onToggleActive={handleToggleActive}
                        onSendPushEmail={handleSendPushEmail}
                        onSendWarning1={handleSendWarning1}
                        onSendWarning2={handleSendWarning2}
                        onSendInquiry={handleSendInquiry}
                        onUpdateRecipients={handleUpdateRecipients}
                        onExtendMonth={handleExtendMonthWithoutEmails}
                        allAdminEmails={allAdminEmails}
                    />
                </div>

                <div id="menu-config">
                    <AdminMenuConfig />
                </div>
                <div id="category-manager">
                    <AdminCategoryManager />
                </div>
            </div>
            </div>
            </div>
            
            <Dialog open={!!editingBusiness} onOpenChange={(open) => !open && setEditingBusiness(null)}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>עריכת עסק: {editingBusiness?.name}</DialogTitle>
                        <DialogDescription>בצע את השינויים הנדרשים בעסק. השינויים יישמרו מיד.</DialogDescription>
                    </DialogHeader>
                    {editingBusiness && (
                        <div className="max-h-[70vh] overflow-y-auto p-1 mt-4">
                            <BusinessForm business={editingBusiness} onSave={handleSaveBusiness} onCancel={() => setEditingBusiness(null)} isAdmin={true} />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
            
            <Dialog open={!!messagingBusiness} onOpenChange={(open) => !open && setMessagingBusiness(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>שליחת הודעה לבעל העסק</DialogTitle>
                        <DialogDescription>ההודעה תישלח לכתובת המייל: {messagingBusiness?.created_by}</DialogDescription>
                    </DialogHeader>
                    {messagingBusiness && <AdminMessageForm business={messagingBusiness} onSent={() => setMessagingBusiness(null)} />}
                </DialogContent>
            </Dialog>

            <Dialog open={showAddBusinessDialog} onOpenChange={(open) => !open && setShowAddBusinessDialog(false)}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>הוספת עסק חדש עבור משתמש</DialogTitle>
                        <DialogDescription>מלא את כל פרטי העסק והזן את כתובת המייל של בעל העסק</DialogDescription>
                    </DialogHeader>
                    <div className="mt-4">
                        <AdminAddBusinessForm 
                            onSave={handleAddBusinessSave} 
                            onCancel={() => setShowAddBusinessDialog(false)}
                        />
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={showPrintForm} onOpenChange={(open) => !open && setShowPrintForm(false)}>
                <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>טופס רישום עסק להדפסה</DialogTitle>
                        <DialogDescription>טופס ריק למילוי ידני. לחץ על "הדפס" כדי להדפיס או לשמור כ-PDF</DialogDescription>
                    </DialogHeader>
                    <div className="mt-4">
                        <BusinessRegistrationPrintForm />
                        <div className="mt-6 flex justify-center gap-3 no-print">
                            <Button onClick={() => window.print()} className="bg-slate-900 hover:bg-slate-800 text-white">
                                <Printer className="w-5 h-5 ml-2" />הדפס טופס
                            </Button>
                            <Button onClick={() => setShowPrintForm(false)} variant="outline">סגור</Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
            </div>
        </div>
    );
}