import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Loader2, AlertCircle, Shield, Check, Trash2, Mail, Pencil, EyeOff, Eye, Zap, Plus, Minus, FileText, Printer, FileDown, Search, MessageSquare } from 'lucide-react';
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
import AdminAddBusinessForm from '@/components/AdminAddBusinessForm';
import BusinessRegistrationPrintForm from '@/components/BusinessRegistrationPrintForm';
import AdminSidebar from '@/components/admin/AdminSidebar';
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
    // אם התקבל כמחרוזת JSON, המר לאובייקט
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
    processingBusinesses = new Set()
}) {
    const [expandedChanges, setExpandedChanges] = useState({});
    const [updatingRecipients, setUpdatingRecipients] = useState({});

    const toggleChanges = (businessId) => {
        setExpandedChanges(prev => ({
            ...prev,
            [businessId]: !prev[businessId]
        }));
    };
    
    const getBusinessStatus = (business) => {
        if (!business.is_active) return { type: 'pending', text: 'ממתין לאישור' };
        if (!business.current_month_start_date) return { type: 'new', text: 'טרם פורסם' };

        const monthStart = new Date(business.current_month_start_date);
        const savedRecipients = business.saved_recipients_for_next_month || 0;
        
        // כל 7 נמענים שמורים = 30 ימים נוספים
        const extraDays = Math.floor(savedRecipients / 7) * 30;
        const monthEnd = addDays(monthStart, 30 + extraDays);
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
                                        <h3 className="font-bold text-lg text-gray-800">{business.name}</h3>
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

                                        {/* מקור הגעה */}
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

                                                {/* תצוגת המיילים הממתינים לשליחה */}
                                                <div className="mt-3">
                                                    <h4 className="font-semibold text-gray-800 mb-2">
                                                        📧 מיילים ממתינים לשליחה ({pendingEmailsCount})
                                                    </h4>
                                                    <div className="max-h-64 overflow-y-auto space-y-2">
                                                        {business.pending_recipients_to_send.map((email, idx) => (
                                                            <div key={idx} className="bg-yellow-50 p-3 rounded-lg border border-yellow-200 flex items-center justify-between gap-3">
                                                                <div className="flex-1 text-right">
                                                                    <div className="font-medium text-gray-800" style={{ direction: 'ltr', textAlign: 'left' }}>{email}</div>
                                                                    <div className="text-xs text-yellow-700 mt-1">
                                                                        ⏳ ממתין לשליחה לאחר אישור
                                                                    </div>
                                                                </div>
                                                                <div>
                                                                    <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
                                                                        ממתין
                                                                    </span>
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
                                        
                                        {/* מספר מיילים שנשלחו */}
                                        {/* היסטוריית מיילים שנשלחו מהמערכת */}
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
                                        
                                        {/* היסטוריית נמענים */}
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
                                                                        year: 'numeric', 
                                                                        month: 'long', 
                                                                        day: 'numeric',
                                                                        hour: '2-digit',
                                                                        minute: '2-digit'
                                                                    }) : 'תאריך לא ידוע'}
                                                                </div>
                                                            </div>
                                                            <div>
                                                                {recipient.type === 'recommendation' ? (
                                                                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
                                                                        בקשת המלצה
                                                                    </span>
                                                                ) : (
                                                                    <span className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border border-teal-100">
                                                                        מייל פרסומי
                                                                    </span>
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

                                        {onSendInquiry && business.last_push_email_sent_date && (
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                onClick={() => onSendInquiry(business)}
                                                className="border-purple-400 text-purple-700 hover:bg-purple-50"
                                            >
                                                <MessageSquare className="w-4 h-4 ml-2" />
                                                בירור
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
                                                            <>
                                                                <EyeOff className="w-4 h-4 ml-2" />
                                                                הסר מהאתר
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Eye className="w-4 h-4 ml-2" />
                                                                הפעל מחדש
                                                            </>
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

    const loadBusinesses = useCallback(async () => {
        try {
            const [allBusinesses, allInvites, settings] = await Promise.all([
                base44.entities.Business.list(),
                base44.entities.BusinessInvite.list().catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'enable_ai_onboarding' }).catch(() => [])
            ]);
            
            if (settings && settings.length > 0) {
                setAiOnboardingEnabled(settings[0].is_enabled);
            } else {
                setAiOnboardingEnabled(true); // Default to true if not set
            }
            
            const businessesArray = Array.isArray(allBusinesses) ? allBusinesses : [];
            const invitesArray = Array.isArray(allInvites) ? allInvites : [];
            
            // בדיקת מקור הגעה עבור כל עסק
            const enrichedBusinesses = businessesArray.map(business => {
                const ownerEmail = business.created_by;
                
                // בדיקה אם הגיע מהזמנה
                const fromInvite = invitesArray.some(invite => invite.email === ownerEmail);
                
                // בדיקה אם הגיע ממייל פרסומי של עסק אחר
                const fromPromotion = businessesArray.some(otherBusiness => 
                    otherBusiness.id !== business.id && 
                    Array.isArray(otherBusiness.recipients_history) &&
                    otherBusiness.recipients_history.some(recipient => recipient.email === ownerEmail)
                );
                
                return {
                    ...business,
                    source: {
                        fromInvite,
                        fromPromotion
                    }
                };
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
                const currentUser = await base44.auth.me();
                setUser(currentUser);
                if (currentUser && currentUser.role === 'admin') {
                    setIsAdmin(true);
                    await loadBusinesses();
                } else {
                    setIsAdmin(false);
                }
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
                            <div style="position: absolute; top: -20px; left: -20px; width: 100px; height: 100px; background: #14b8a6; opacity: 0.1; border-radius: 50%;"></div>
                            
                            ${businessImage ? `
                                <div style="text-align: center; margin-bottom: 20px;">
                                    <img src="${businessImage}" alt="${business.name}" style="max-width: 100%; max-height: 300px; border-radius: 12px; object-fit: cover;" />
                                </div>
                            ` : ''}
                            
                            <h2 style="color: white; margin-top: 0; font-size: 26px; border-bottom: 2px solid #14b8a6; display: inline-block; padding-bottom: 10px;">${business.name}</h2>
                            <p style="font-size: 16px; opacity: 0.9; margin: 20px 0;">${business.description}</p>
                            
                            ${business.locations && business.locations.length > 0 ? `
                                <div style="display: flex; gap: 10px; margin-top: 20px;">
                                    <span style="background: rgba(255,255,255,0.1); padding: 5px 12px; border-radius: 20px; font-size: 14px;">📍 ${business.locations.join(', ')}</span>
                                </div>
                            ` : ''}
                        </div>
                        
                        <div style="text-align: center;">
                            <a href="${businessUrl}" style="display: inline-block; background-color: #14b8a6; color: white; padding: 14px 32px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 18px; box-shadow: 0 4px 10px rgba(20, 184, 166, 0.3); transition: all 0.3s ease;">
                                לפרטים נוספים וצפייה בעסק
                            </a>
                        </div>
                        
                        <p style="text-align: center; font-size: 14px; color: #94a3b8; margin-top: 30px;">
                            "פרסום המונים" - הקהילה של העסקים החרדיים
                        </p>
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
        // מניעת לחיצה כפולה
        if (processingBusinesses.has(businessId)) {
            console.log('Business is already being processed');
            return;
        }
        
        setProcessingBusinesses(prev => new Set([...prev, businessId]));
        
        try {
            const businessToApprove = businesses.find(b => b.id === businessId);
            
            // בדיקה נוספת - אם העסק כבר מאושר, לא נאשר אותו שוב
            if (businessToApprove?.is_active) {
                console.log('Business is already approved');
                setProcessingBusinesses(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(businessId);
                    return newSet;
                });
                return;
            }
            
            const pendingRecipients = businessToApprove?.pending_recipients_to_send || [];
            const pendingRecipientsCount = pendingRecipients.length;
            
            const today = new Date().toISOString().split('T')[0];
            const currentMonth = format(new Date(), 'yyyy-MM', { locale: he });
            
            // יצירת היסטוריית נמענים עבור המיילים הראשונים
            const newHistory = pendingRecipients.map(email => ({
                email: email,
                sent_date: today,
                month: currentMonth,
                type: 'promotion'
            }));
            
            // שמירה של ה-recipients_history הקיים (אם קיים) ומיזוג עם המיילים החדשים
            const existingHistory = businessToApprove?.recipients_history || [];
            const combinedHistory = [...existingHistory, ...newHistory];
            
            // עדכון העסק לסטטוס מאושר
            await base44.entities.Business.update(businessId, { 
                is_active: true,
                current_month_start_date: today,
                current_month_recipients_count: pendingRecipientsCount,
                total_recipients_sent: pendingRecipientsCount,
                recipients_history: combinedHistory,
                pending_recipients_to_send: [] // מנקה את הרשימה אחרי השליחה
            });
            
            // שליחת המיילים הפרסומיים לנמענים (אם יש)
            if (pendingRecipientsCount > 0) {
                try {
                    await sendPendingEmails(businessToApprove, pendingRecipients);
                } catch (emailError) {
                    console.error("Failed to send pending emails:", emailError);
                    // ממשיכים גם אם שליחת המיילים נכשלה - העסק כבר אושר
                }
            }
            
            // שליחת מייל לבעל העסק (זה עובד כי זה משתמש רשום)
            if (businessToApprove) {
                await sendEmailViaResend({
                    to: businessToApprove.created_by,
                    subject: `🎉 העסק "${businessToApprove.name}" אושר ועלה לפרסום!`,
                    html: `
                        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                            <h2 style="color: #10b981;">מזל טוב! העסק שלך אושר!</h2>
                            <p>שלום,</p>
                            <p>יש לנו חדשות מעולות! העסק שלך <strong>"${businessToApprove.name}"</strong> אושר ועכשיו מופיע באתר "פרסום המונים".</p>
                            
                            ${pendingRecipientsCount > 0 ? `
                            <div style="background-color: #d1fae5; border: 2px solid #10b981; border-radius: 12px; padding: 20px; margin: 20px 0;">
                                <h3 style="color: #065f46; margin-top: 0;">✅ המיילים הפרסומיים נשלחו בהצלחה!</h3>
                                <p>שלחנו ${pendingRecipientsCount} מיילים פרסומיים לנמענים שהזנת. הם כבר יכולים לצפות בעסק שלך!</p>
                            </div>
                            ` : ''}
                            
                            <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 20px; margin: 20px 0;">
                                <h3 style="color: #15803d; margin-top: 0;">מה הלאה?</h3>
                                <p>✅ העסק שלך כעת גלוי לכל המבקרים באתר</p>
                                <p>✅ תוכל לערוך ולעדכן את פרטי העסק בכל עת</p>
                                <p>✅ המשך לשלוח פרסומים חודשיים כדי לשמור על העסק פעיל</p>
                                <p>🚀 ככל שתשלח יותר מיילים מעבר ל-7 הנדרשים - תוכל לבחור לקדם את העסק למקום גבוה יותר באתר!</p>
                                <p>⭐ יש לך אפשרות לשלוח גם <strong>בקשות המלצה</strong> ללקוחות - זה נחשב בדיוק כמו מייל פרסומי. הלקוחות יכולים לרשום המלצות על העסק שלך, מה שיבנה את המוניטין שלך באתר.</p>
                            </div>
                            
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(13, 148, 136, 0.2);">
                                    כנס ללוח הבקרה שלך
                                </a>
                            </div>
                            
                            <p>תודה שהצטרפת לקהילת "פרסום המונים"!</p>
                            <p>בהצלחה,<br>צוות פרסום המונים</p>
                        </div>
                    `,
                    from_name: 'צוות פרסום המונים',
                    reply_to: 'info@pirsum-hamonim.com'
                });
            }
            
            await loadBusinesses();
        } catch (error) {
            console.error("Failed to approve business:", error);
            alert("שגיאה באישור העסק.");
        } finally {
            setProcessingBusinesses(prev => {
                const newSet = new Set(prev);
                newSet.delete(businessId);
                return newSet;
            });
        }
    };

    const handleApproveChanges = async (businessId) => {
        // מניעת לחיצה כפולה
        if (processingBusinesses.has(businessId)) {
            console.log('Business is already being processed');
            return;
        }
        
        setProcessingBusinesses(prev => new Set([...prev, businessId]));
        
        try {
            const business = businesses.find(b => b.id === businessId);
            if (!business || !business.pending_changes) {
                alert("לא נמצאו שינויים ממתינים לאישור.");
                setProcessingBusinesses(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(businessId);
                    return newSet;
                });
                return;
            }

            let pendingChangesObj = business.pending_changes;
            // אם הנתונים שמורים כמחרוזת JSON, בצע המרה
            if (typeof pendingChangesObj === 'string') {
                try {
                    pendingChangesObj = JSON.parse(pendingChangesObj);
                } catch (e) {
                    console.error("Failed to parse pending changes for approval", e);
                    alert("שגיאה בפענוח נתוני השינויים. אנא בדוק את הנתונים בבסיס הנתונים.");
                    setProcessingBusinesses(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(businessId);
                        return newSet;
                    });
                    return;
                }
            }

            const updatedData = {
                ...pendingChangesObj,
                has_pending_changes: false,
                pending_changes: null
            };

            await base44.entities.Business.update(businessId, updatedData);

            await sendEmailViaResend({
                to: business.created_by,
                subject: `✅ השינויים לעסק "${business.name}" אושרו!`,
                html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #10b981;">השינויים אושרו בהצלחה!</h2>
                        <p>שלום,</p>
                        <p>השינויים שביקשת לעסק <strong>"${business.name}"</strong> נבדקו ואושרו על ידי צוות האתר.</p>
                        <p>השינויים כעת מוצגים באתר ויראו לכל המבקרים.</p>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${window.location.origin}${createPageUrl("Business")}?id=${businessId}" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(13, 148, 136, 0.2);">
                                צפה בעסק המעודכן
                            </a>
                        </div>
                        
                        <p>בהצלחה,<br>צוות פרסום המונים</p>
                    </div>
                `,
                from_name: 'צוות פרסום המונים',
                reply_to: 'info@pirsum-hamonim.com'
                });

                await loadBusinesses();
                } catch (error) {
                console.error("Failed to approve changes:", error);
                alert("שגיאה באישור השינויים.");
                } finally {
                setProcessingBusinesses(prev => {
                const newSet = new Set(prev);
                newSet.delete(businessId);
                return newSet;
                });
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
        if (!confirm(`האם להאריך את תוקף העסק "${business.name}" בחודש נוסף? (ללא הוספת מיילים)`)) return;

        try {
            await base44.entities.Business.update(business.id, {
                is_active: true,
                current_month_start_date: new Date().toISOString().split('T')[0],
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

    const handleExportToHTML = () => {
        const htmlContent = `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
    <meta charset="UTF-8">
    <title>טופס רישום עסק - פרסום המונים</title>
    <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@200;300;400;600;700;800&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Assistant', sans-serif; max-width: 800px; margin: 20px auto; padding: 20px; color: #0f172a; }
        h1 { color: #0f172a; text-align: center; font-size: 32px; font-weight: 800; margin-bottom: 5px; }
        h2 { color: #0d9488; font-size: 22px; margin-top: 20px; font-weight: 700; border-bottom: 2px solid #f1f5f9; padding-bottom: 10px; }
        h3 { color: #334155; font-size: 15px; margin: 15px 0 8px 0; font-weight: 600; }
        .section { background: #f8fafc; padding: 15px; margin: 15px 0; border-radius: 12px; border: 1px solid #e2e8f0; }
        .field { margin: 12px 0; }
        .field label { font-weight: 700; color: #1e293b; font-size: 13px; display: block; margin-bottom: 4px; }
        input[type="text"] { width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: white; font-size: 14px; font-family: 'Assistant', sans-serif; }
        .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 5px; }
        .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        .info-box { background: #f0fdfa; border: 1px solid #0d9488; padding: 15px; margin: 15px 0; border-radius: 12px; font-size: 12px; color: #134e4a; }
        .footer { text-align: center; margin-top: 20px; padding-top: 15px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; }
        .required { color: #ef4444; }
        .checkbox-label { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; }
    </style>
</head>
<body>
    <h1>🚀 פרסום המונים</h1>
    <p style="text-align: center; color: #6b7280; font-size: 14px;">לעסקים חרדיים - מפרסמים ומתפרסמים</p>
    
    <div class="info-box">
        <strong style="font-size: 14px; display: block; margin-bottom: 5px;">מה זה "פרסום המונים"?</strong>
        פרסום המונים הוא אתר ייחודי לפרסום עסקים למגזר החרדי.<br>
        ✅ <strong>כל עסק מפרסם עסק אחר</strong> - שולח מייל פרסומי ל-7 אנשים<br>
        ✅ <strong>מקבל בתמורה חשיפה</strong> - העסק מתפרסם באתר למשך חודש<br>
        ✅ <strong>בונים מוניטין</strong> - לקוחות ממליצים ומשתפים המלצות
    </div>
    
    <h2>טופס רישום עסק - שלב 1</h2>
    
    <div class="section">
        <h3>מייל בעל העסק <span class="required">*</span></h3>
        <input type="text" placeholder="כתובת מייל">
    </div>
    
    <div class="section">
        <h3>פרטי העסק</h3>
        <div class="field">
            <label>שם העסק <span class="required">*</span></label>
            <input type="text">
        </div>
        <div class="field">
            <label>תיאור קצר <span class="required">*</span></label>
            <input type="text">
        </div>
    </div>
    
    <div class="section">
        <h3>מיקומים</h3>
        <div class="grid">
            <input type="text" placeholder="עיר">
            <input type="text" placeholder="עיר">
            <input type="text" placeholder="עיר">
            <input type="text" placeholder="עיר">
        </div>
    </div>
    
    <div class="section">
        <h3>כתובות העסק</h3>
        <div class="grid3" style="margin-bottom: 5px;">
            <input type="text" placeholder="עיר">
            <input type="text" placeholder="רחוב">
            <input type="text" placeholder="מספר">
        </div>
        <div class="grid3">
            <input type="text" placeholder="עיר">
            <input type="text" placeholder="רחוב">
            <input type="text" placeholder="מספר">
        </div>
    </div>
    
    <div class="section">
        <h3>קטגוריות</h3>
        <div class="grid">
            <input type="text">
            <input type="text">
            <input type="text">
            <input type="text">
        </div>
    </div>
    
    <div class="section">
        <h3>פרטי התקשרות</h3>
        <div class="field">
            <label>טלפון 1</label>
            <input type="text">
        </div>
        <div class="field">
            <label>טלפון 2</label>
            <input type="text">
        </div>
        <div class="field">
            <label>אתר אינטרנט</label>
            <input type="text">
        </div>
        <div class="checkbox-label" style="margin-top: 8px;">
            <input type="checkbox"> מעוניין לקבל פניות דרך האתר
        </div>
    </div>
    
    <div class="section">
        <h3>מקור הגעה</h3>
        <input type="text" placeholder="איך שמעת עלינו?">
    </div>
    
    <div class="footer">
        <p>תודה על הרישום! נזין את הפרטים למערכת ונעדכן אותך</p>
        <p><strong>פרסום המונים</strong> | info@pirsum-hamonim.com</p>
    </div>
</body>
</html>`;

        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'טופס_רישום_עסק.html';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        alert('✅ הקובץ הורד! עכשיו: פתח ב-Google Docs דרך File > Open > Upload');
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
                // עדכון חודשי - גם ההיסטורי משתנה באותו כיוון
                newCount = Math.max(0, currentCount + delta);
                newTotal = Math.max(0, totalSent + delta);
            } else {
                // עדכון היסטורי - רק ההיסטורי משתנה, אבל חייב להישאר >= חודשי
                newTotal = Math.max(newCount, totalSent + delta);
            }

            const updateData = {
                current_month_recipients_count: newCount,
                total_recipients_sent: newTotal
            };
            
            // אם המנהל מזין מיילים לעסק פעיל, ואין לו תאריך התחלה - הוסף אותו
            if (business.is_active && !business.current_month_start_date) {
                updateData.current_month_start_date = new Date().toISOString().split('T')[0];
            }
            
            // אם הגענו ל-7 והעסק לא פעיל, נפעיל אותו עם תאריך התחלה חדש
            if (newCount >= 7 && !business.is_active) {
                updateData.is_active = true;
                updateData.current_month_start_date = new Date().toISOString().split('T')[0];
                updateData.last_warning_sent_date = null;
                updateData.last_warning_type = null;
            }
            
            // אם העסק פעיל אבל פג תוקפו והגענו ל-7 מיילים - אפס את התאריך ואת ההתראות
            if (business.is_active && newCount >= 7 && business.current_month_start_date) {
                const monthStart = new Date(business.current_month_start_date);
                const savedRecipients = business.saved_recipients_for_next_month || 0;
                
                // Credit for current month activity
                const earnedExtraDays = newCount >= 7 ? 30 : 0;

                const extraDays = (Math.floor(savedRecipients / 7) * 30) + earnedExtraDays;
                const monthEnd = addDays(monthStart, 30 + extraDays);
                const daysRemaining = differenceInDays(monthEnd, new Date());
                
                // אם העסק פג תוקפו, אפס את תאריך ההתחלה והתראות
                if (daysRemaining <= 0) {
                    updateData.current_month_start_date = new Date().toISOString().split('T')[0];
                    updateData.last_warning_sent_date = null;
                    updateData.last_warning_type = null;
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
            const monthStart = new Date(business.current_month_start_date);
            const savedRecipients = business.saved_recipients_for_next_month || 0;
            
            // Credit for current month activity
            const currentSent = business.current_month_recipients_count || 0;
            const earnedExtraDays = currentSent >= 7 ? 30 : 0;
            
            const extraDays = (Math.floor(savedRecipients / 7) * 30) + earnedExtraDays;
            const monthEnd = addDays(monthStart, 30 + extraDays);
            const daysRemaining = differenceInDays(monthEnd, new Date());
            
            const viewCount = business.view_count || 0;
            
            await sendEmailViaResend({
                to: business.created_by,
                subject: `⏰ התראה: נשארו ${daysRemaining} ימים לסיום הפרסום של "${business.name}"`,
                html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #f59e0b;">⏰ התראת תזכורת</h2>
                        <p>שלום,</p>
                        <p>זו תזכורת שחודש הפרסום של העסק שלך <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                        
                        <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                            <h3 style="color: #92400e; margin-top: 0;">נשארו רק ${daysRemaining} ימים!</h3>
                            <p style="font-size: 18px; color: #78350f;">כדי לשמור על העסק שלך פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.</p>
                        </div>
                        
                        <div style="background-color: #e0e7ff; border: 2px solid #6366f1; border-radius: 12px; padding: 20px; margin: 20px 0;">
                            <h3 style="color: #312e81; margin-top: 0;">👀 העסק שלך כבר קיבל ${viewCount} צפיות!</h3>
                            <p style="font-size: 16px; color: #4338ca;">חבל שהעסק לא ימשיך להיות גלוי באתר ויפסיד עוד צפיות ופוטנציאל ללקוחות חדשים.</p>
                        </div>
                        
                        <h3 style="color: #0d9488;">מה קורה אם לא אשלח פרסום?</h3>
                        <p>אם לא תשלח פרסום ל-7 נמענים עד תום התקופה, העסק שלך יוסר מהאתר ולא יהיה גלוי ללקוחות פוטנציאליים.</p>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #0d9488; color: white; padding: 15px 30px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(13, 148, 136, 0.2);">
                                שלח פרסום עכשיו
                            </a>
                        </div>
                        
                        <p>תודה שאתה חלק מקהילת "פרסום המונים"!</p>
                        <p>בהצלחה,<br>צוות פרסום המונים</p>
                    </div>
                `,
                from_name: 'פרסום המונים - התראה אוטומטית'
            });
            
            await base44.entities.Business.update(business.id, {
                last_warning_sent_date: new Date().toISOString(),
                last_warning_type: '3_days_left'
            });
            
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
            
            await sendEmailViaResend({
                to: business.created_by,
                subject: `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`,
                html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #dc2626;">🚨 פרסום העסק שלך הסתיים</h2>
                        <p>שלום,</p>
                        <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.</p>
                        
                        <div style="background-color: #fee2e2; border: 2px solid #dc2626; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                            <h3 style="color: #991b1b; margin-top: 0;">העסק שלך אינו מופיע יותר באתר</h3>
                            <p style="font-size: 18px; color: #7f1d1d;">לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>
                        </div>
                        
                        <div style="background-color: #e0e7ff; border: 2px solid #6366f1; border-radius: 12px; padding: 20px; margin: 20px 0;">
                            <h3 style="color: #312e81; margin-top: 0;">👀 העסק שלך כבר קיבל ${viewCount} צפיות!</h3>
                            <p style="font-size: 16px; color: #4338ca;">חבל שהעסק לא ימשיך להיות גלוי באתר ויפסיד עוד צפיות ופוטנציאל ללקוחות חדשים.</p>
                        </div>
                        
                        <h3 style="color: #0d9488;">איך אני מחזיר את העסק לאוויר?</h3>
                        <p>כדי להחזיר את העסק לאתר ולהמשיך לקבל חשיפה:</p>
                        <ol style="font-size: 16px; line-height: 2;">
                            <li>היכנס ללוח הבקרה שלך</li>
                            <li>שלח פרסום ל-7 נמענים חדשים</li>
                            <li>העסק יחזור להיות פעיל ל-30 יום נוספים</li>
                        </ol>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #dc2626; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 18px;">
                                חזור לפרסום עכשיו!
                            </a>
                        </div>
                        
                        <p style="font-size: 14px; color: #666;">💡 <strong>טיפ:</strong> כדי למנע מצב זה בעתיד, אפשר לשלוח פרסומים מוקדם יותר ולשמור נמענים נוספים לחודש הבא.</p>
                        
                        <p>אנחנו כאן לעזור!<br>צוות פרסום המונים</p>
                    </div>
                `,
                from_name: 'פרסום המונים - התראה חשובה'
            });
            
            await base44.entities.Business.update(business.id, {
                last_warning_sent_date: new Date().toISOString(),
                last_warning_type: 'expired'
            });
            
            await loadBusinesses();
            alert('✅ התראה 2 נשלחה בהצלחה!');
        } catch (error) {
            console.error('Failed to send warning 2:', error);
            alert('❌ שגיאה בשליחת ההתראה');
        }
    };

    const handleSendInquiry = async (business) => {
        if (!confirm(`האם לשלוח מייל בירור ל-${business.name}?`)) return;

        try {
            await sendEmailViaResend({
                to: business.created_by,
                subject: `🤔 הכל בסדר עם הרישום של "${business.name}"?`,
                html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #0d9488;">שלום,</h2>
                        <p>שמנו לב שהתחלת את תהליך הרישום של העסק <strong>"${business.name}"</strong> ב"פרסום המונים" אך הוא טרם הושלם.</p>
                        
                        <p>אנחנו כאן כדי לעזור! האם יש משהו שמונע ממך להתקדם?</p>
                        
                        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0;">
                            <p style="font-weight: bold; margin-top: 0; color: #334155;">אולי אחת מהסיבות הבאות?</p>
                            <ul style="margin-bottom: 0; color: #475569;">
                                <li style="margin-bottom: 8px;">האם יש קושי טכני במילוי הטופס?</li>
                                <li style="margin-bottom: 8px;">האם יש קושי בהבנת המערכת?</li>
                                <li style="margin-bottom: 8px;">האם לא ברור לך התועלת בפרסום ?</li>
                                <li>האם החלטת לוותר מסיבה אחרת?</li>
                            </ul>
                        </div>
                        
                        <p style="background-color: #f0fdfa; border-right: 4px solid #0d9488; padding: 15px; color: #0f766e;">
                            <strong>💡 אנחנו זמינים עבורך!</strong><br>
                            ניתן לענות ישירות למייל זה - אנחנו מקבלים את התשובות וממתינים למענה ממך כדי לסייע בכל שאלה או בעיה.
                            נשמח לעזור לך לסיים את הרישום ולהתחיל לקבל חשיפה!
                        </p>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="display: inline-block; background: #0f172a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                                חזרה ללוח הבקרה להמשך רישום
                            </a>
                        </div>
                        
                        <p style="color: #64748b; font-size: 14px;">בברכה,<br>צוות פרסום המונים</p>
                    </div>
                `,
                from_name: 'צוות פרסום המונים - שירות לקוחות',
                reply_to: 'info@pirsum-hamonim.com'
            });
            
            await base44.entities.Business.update(business.id, {
                last_inquiry_sent_date: new Date().toISOString()
            });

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
        
        // קבע אם זה עסק שממתין לאישור או עסק פעיל שפג תוקפו
        const isPending = !business.is_active;
        const isExpired = business.is_active && business.current_month_start_date && 
                          differenceInDays(addDays(new Date(business.current_month_start_date), 30), new Date()) <= 0;
        
        let subject, body;
        
        if (isPending) {
            // עסק שממתין לאישור - לא גמר להזין 7 נמענים
            subject = `🚀 סיים את רישום העסק "${business.name}" - רק ${remaining} נמענים נותרו!`;
            body = `
                <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                    <h2 style="color: #f59e0b;">⏰ העסק שלך כמעט מוכן לפרסום!</h2>
                    <p>שלום,</p>
                    <p>ראינו שהתחלת לרשום את העסק <strong>"${business.name}"</strong> ב"פרסום המונים", אך טרם השלמת את התהליך.</p>
                    
                    <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                        <h3 style="color: #92400e; margin-top: 0;">נשארו רק ${remaining} נמענים נוספים! 🎯</h3>
                        <p style="font-size: 18px; color: #78350f;">כבר הזנת ${currentCredits} מתוך 7 הנדרשים - כמעט שם!</p>
                    </div>
                    
                    <h3 style="color: #0d9488;">למה כדאי להשלים עכשיו?</h3>
                    <ul style="font-size: 16px; line-height: 2;">
                        <li>✅ העסק שלך יאושר ויעלה לאתר תוך זמן קצר</li>
                        <li>✅ תתחיל לקבל חשיפה ללקוחות פוטנציאליים</li>
                        <li>✅ 100 העסקים הראשונים מקבלים 3 חודשים חינם!</li>
                        <li>✅ תוכל לקבל המלצות מלקוחות שלך - מה שיבנה את המוניטין שלך באתר</li>
                        <li>✅ זה לוקח רק כמה דקות להשלים</li>
                    </ul>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #f59e0b; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 18px;">
                            השלם את הרישום עכשיו! 🚀
                        </a>
                    </div>
                    
                    <p style="font-size: 14px; color: #666;">💡 <strong>זכור:</strong> המיילים יישלחו רק לאחר שהעסק יאושר, אז אין צורך לדאוג - תוכל לשלוח בנוחות!</p>
                    
                    <hr style="margin: 30px 0; border: none; border-top: 2px solid #e0e0e0;">
                    
                    <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 20px; border-radius: 10px; margin: 20px 0; border-bottom: 4px solid #14b8a6;">
                        <h3 style="color: white; margin-top: 0; display: flex; align-items: center; gap: 10px;">
                            <span style="font-size: 32px;">🚀</span>
                            <span>מה זה „פרסום המונים"?</span>
                        </h3>
                        <p style="color: white; line-height: 1.8; margin: 15px 0;">
                            „פרסום המונים" הוא אתר לפרסום עסקים ונותני שירות לציבור החרדי, המבוסס על פרסום הדדי בין בעלי עסקים.<br>
                            כל עסק שמצטרף – נהנה מחשיפה רחבה יותר, בזכות כך שכולם מפרסמים יחד אחד את השני.
                        </p>
                    </div>
                    
                    <div style="background-color: #f0fdfa; padding: 20px; border-radius: 10px; border-right: 4px solid #0d9488; margin: 20px 0;">
                        <h3 style="color: #0f766e; margin-top: 0;">💡 איך זה עובד?</h3>
                        <ul style="list-style: none; padding: 0; margin: 0;">
                            <li style="margin: 12px 0; display: flex; align-items: start; gap: 10px;">
                                <span style="color: #0d9488; font-size: 24px; line-height: 1;">✓</span>
                                <span style="line-height: 1.6;">אתם מפרסמים את העסק שלכם באתר „פרסום המונים".</span>
                            </li>
                            <li style="margin: 12px 0; display: flex; align-items: start; gap: 10px;">
                                <span style="color: #0d9488; font-size: 24px; line-height: 1;">✓</span>
                                <span style="line-height: 1.6;">דרך מערכת האתר אתם שולחים פעם בחודש מייל פרסומי על העסק שלכם ועל המיזם ל־7 אנשי קשר.</span>
                            </li>
                            <li style="margin: 12px 0; display: flex; align-items: start; gap: 10px;">
                                <span style="color: #0d9488; font-size: 24px; line-height: 1;">✓</span>
                                <span style="line-height: 1.6;">כך נוצר מעגל מתמשך של בעלי עסקים שמפרסמים יחד זה את זה.</span>
                            </li>
                        </ul>
                        <p style="margin-top: 20px; font-weight: bold; color: #333; line-height: 1.6;">
                            השיטה הזו מאפשרת להגיע לקהלים חדשים, בלי תקציבי פרסום גבוהים, ומחזקת את הקהילה העסקית ונותני השירות לציבור החרדי.
                        </p>
                    </div>
                    
                    <p>אנחנו מחכים לראות את העסק שלך באתר! 🌟</p>
                    <p>בהצלחה,<br>צוות פרסום המונים</p>
                </div>
            `;
        } else if (isExpired) {
            // עסק פעיל שפג תוקפו
            subject = `⚠️ העסק "${business.name}" ירד מהאתר - חזור לפרסום בקלות!`;
            body = `
                <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                    <h2 style="color: #dc2626;">⚠️ העסק שלך ירד מהפרסום!</h2>
                    <p>שלום,</p>
                    <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים והוא כבר לא מופיע באתר.</p>
                    
                    <div style="background-color: #fee2e2; border: 2px solid #dc2626; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                        <h3 style="color: #991b1b; margin-top: 0;">😢 לקוחות פוטנציאליים לא יכולים למצוא אותך</h3>
                        <p style="font-size: 18px; color: #7f1d1d;">אבל אתה יכול לשנות את זה בקלות!</p>
                    </div>
                    
                    <h3 style="color: #0d9488;">איך מחזירים את העסק לאוויר?</h3>
                    <p style="font-size: 16px;">פשוט מאוד - שלח פרסום ל-7 נמענים חדשים:</p>
                    <ol style="font-size: 16px; line-height: 2;">
                        <li>היכנס ללוח הבקרה שלך</li>
                        <li>שלח פרסום ל-7 אנשי קשר (חברים, משפחה, קולגות)</li>
                        <li>העסק יחזור להיות פעיל ל-30 יום נוספים!</li>
                    </ol>
                    
                    <div style="background-color: #dbeafe; border: 1px solid #3b82f6; border-radius: 12px; padding: 16px; margin: 20px 0;">
                        <p style="color: #1e40af; font-size: 14px; margin: 0;">
                            💡 <strong>טיפ:</strong> תוכל לשלוח נמענים נוספים מעבר ל-7 ולשמור אותם לחודש הבא - כך לא תצטרך לדאוג בכל חודש!
                        </p>
                    </div>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #dc2626; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 18px;">
                            חזור לפרסום עכשיו! 🔥
                        </a>
                    </div>
                    
                    <p>אל תפספס לקוחות פוטנציאליים - זה לוקח רק כמה דקות!</p>
                    <p>בהצלחה,<br>צוות פרסום המונים</p>
                </div>
            `;
        } else {
            // במקרה אחר (לא אמור להגיע לכאן)
            alert('לא ניתן לשלוח מייל דחיפה לעסק זה.');
            return;
        }
        
        try {
            await sendEmailViaResend({
                to: business.created_by,
                subject: subject,
                html: body,
                from_name: 'צוות פרסום המונים - דחוף',
                reply_to: 'info@pirsum-hamonim.com'
            });
            
            await base44.entities.Business.update(business.id, {
                last_push_email_sent_date: new Date().toISOString()
            });
            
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
                <p className="mt-2 text-gray-600">כדי לגשת לאזור הניהול, עליך להתחבר תחילה.</p>
                <button onClick={() => base44.auth.redirectToLogin(window.location.href)} className="btn-primary mt-8 px-8 py-3 text-lg">
                    התחברות
                </button>
            </div>
        );
    }

    if (!isAdmin) {
        return (
            <div className="container mx-auto py-20 text-center">
                <AlertCircle className="h-12 w-12 mx-auto text-red-500" />
                <p className="mt-4 text-2xl font-bold text-gray-700">אין לך הרשאת גישה לעמוד זה.</p>
                <p className="mt-2 text-gray-600">רק מנהלים יכולים לגשת לאזור הניהול.</p>
            </div>
        );
    }
    
    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            {/* Header Section */}
            <div className="bg-white border-b border-slate-100 mb-12">
                <div className="container mx-auto px-4 py-12 md:py-16">
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="max-w-4xl"
                    >
                        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-4 relative inline-block">
                            לוח בקרה למנהל
                            <span className="text-teal-600 text-5xl">.</span>
                            <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: "100%" }}
                                transition={{ delay: 0.5, duration: 0.8 }}
                                className="absolute -bottom-2 right-0 h-2 bg-gradient-to-r from-teal-500 to-transparent rounded-full"
                            />
                        </h1>
                        <p className="text-xl text-slate-500 font-medium max-w-2xl mt-4">
                            ניהול עסקים, משתמשים ותוכן במקום אחד.
                        </p>
                    </motion.div>
                </div>
            </div>

            <div className="container mx-auto px-4 pb-20">
                <div className="flex flex-col lg:flex-row gap-8 items-start">
                    <AdminSidebar />
                    
                    <div className="flex-1 min-w-0 space-y-12">

            <div id="system-settings" className="mb-8">
                <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                    <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                        <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                            <div className="bg-slate-100 p-2 rounded-lg">
                                <Shield className="w-5 h-5 text-slate-600" />
                            </div>
                            הגדרות מערכת
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-8">
                        <div className="flex items-center justify-between max-w-xl p-4 bg-slate-50 rounded-xl border border-slate-100">
                            <div>
                                <h3 className="font-bold text-slate-900">אפשר הוספת עסק ע"י נציג AI</h3>
                                <p className="text-sm text-slate-500">כאשר כבוי, האפשרות תוסר מלוח הבקרה ותישאר רק הוספה ידנית.</p>
                            </div>
                            <Switch 
                                checked={aiOnboardingEnabled} 
                                onCheckedChange={handleToggleAiOnboarding} 
                            />
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div id="quick-actions">
                <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-teal-50 p-2 rounded-lg">
                            <Plus className="w-5 h-5 text-teal-600" />
                        </div>
                        פעולות מהירות
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Button 
                            onClick={() => setShowAddBusinessDialog(true)}
                            className="h-auto py-4 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6"
                        >
                            <div className="bg-teal-500/20 p-2 rounded-lg ml-3">
                                <Plus className="w-5 h-5" />
                            </div>
                            <div className="text-right">
                                <div className="font-bold">הוסף עסק</div>
                                <div className="text-xs text-teal-100 opacity-80">רישום ידני למשתמש</div>
                            </div>
                        </Button>
                        <Button 
                            onClick={() => setShowPrintForm(true)}
                            variant="outline"
                            className="h-auto py-4 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-medium rounded-xl justify-start px-6"
                        >
                            <div className="bg-slate-100 p-2 rounded-lg ml-3">
                                <Printer className="w-5 h-5 text-slate-600" />
                            </div>
                            <div className="text-right">
                                <div className="font-bold">טופס להדפסה</div>
                                <div className="text-xs text-slate-500">הורדת PDF ריק</div>
                            </div>
                        </Button>
                        <Button 
                            onClick={handleExportToHTML}
                            variant="outline"
                            className="h-auto py-4 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-medium rounded-xl justify-start px-6"
                        >
                            <div className="bg-slate-100 p-2 rounded-lg ml-3">
                                <FileDown className="w-5 h-5 text-slate-600" />
                            </div>
                            <div className="text-right">
                                <div className="font-bold">ייצוא ל-Docs</div>
                                <div className="text-xs text-slate-500">עריכה ב-Google Docs</div>
                            </div>
                        </Button>
                        <Button 
                            onClick={async () => {
                                if (confirm('לשלוח את כל הטמפלטים למייל KOBI@MEDIA-DEAL.CO.IL?')) {
                                    try {
                                        alert('מתחיל שליחה...');
                                        await base44.functions.invoke('sendAllTestEmails', { email: 'KOBI@MEDIA-DEAL.CO.IL' });
                                        alert('המיילים נשלחו בהצלחה!');
                                    } catch (e) {
                                        alert('שגיאה בשליחה: ' + e.message);
                                    }
                                }
                            }}
                            variant="outline"
                            className="h-auto py-4 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-medium rounded-xl justify-start px-6"
                        >
                            <div className="bg-slate-100 p-2 rounded-lg ml-3">
                                <Mail className="w-5 h-5 text-slate-600" />
                            </div>
                            <div className="text-right">
                                <div className="font-bold">שלח טמפלטים</div>
                                <div className="text-xs text-slate-500">בדיקת כל המיילים</div>
                            </div>
                        </Button>
                    </div>
                </CardContent>
            </Card>
            </div>

            <div id="update-sender">
                <AdminUpdateSender />
            </div>
            
            <div id="invite-sender">
                <AdminInviteSender />
            </div>

            <div id="designer-invites">
                <AdminDesignerInviteSender />
            </div>

            <div id="contact-messages">
                <AdminContactMessages />
            </div>

            <AdminPendingRecommendations />
            
            <div id="restricted-dates">
                <AdminRestrictedDates />
            </div>
            
            <div id="required-alerts">
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-orange-50 p-2 rounded-lg">
                            <AlertCircle className="w-5 h-5 text-orange-600" />
                        </div>
                        התראות נדרשות
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                    <p className="text-slate-500 mb-6 text-sm">
                        רשימת עסקים הדורשים תשומת לב (לקראת סיום או פג תוקף).
                    </p>
                    {(() => {
                        const needWarning1 = activeBusinesses.filter(b => {
                            if (!b.current_month_start_date) return false;
                            const monthStart = new Date(b.current_month_start_date);
                            const savedRecipients = b.saved_recipients_for_next_month || 0;
                            
                            // Credit for current month activity
                            const currentSent = b.current_month_recipients_count || 0;
                            const earnedExtraDays = currentSent >= 7 ? 30 : 0;

                            const extraDays = (Math.floor(savedRecipients / 7) * 30) + earnedExtraDays;
                            const monthEnd = addDays(monthStart, 30 + extraDays);
                            const daysRemaining = differenceInDays(monthEnd, new Date());
                            return daysRemaining > 0 && daysRemaining <= 3;
                        });
                        
                        const needWarning2 = activeBusinesses.filter(b => {
                            if (!b.current_month_start_date) return false;
                            const monthStart = new Date(b.current_month_start_date);
                            const savedRecipients = b.saved_recipients_for_next_month || 0;

                            // Credit for current month activity
                            const currentSent = b.current_month_recipients_count || 0;
                            const earnedExtraDays = currentSent >= 7 ? 30 : 0;

                            const extraDays = (Math.floor(savedRecipients / 7) * 30) + earnedExtraDays;
                            const monthEnd = addDays(monthStart, 30 + extraDays);
                            const daysRemaining = differenceInDays(monthEnd, new Date());
                            return daysRemaining <= 0;
                        });
                        
                        return (
                            <div className="space-y-4">
                                {needWarning1.length > 0 && (
                                    <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-4">
                                        <h4 className="font-bold text-orange-900 mb-2">⏰ התראה 1 - נשארו 3 ימים או פחות ({needWarning1.length})</h4>
                                        <ul className="space-y-2 text-orange-800">
                                            {needWarning1.map(b => (
                                                <li key={b.id} className="flex justify-between items-center gap-2 p-1 hover:bg-orange-100/50 rounded">
                                                    <button 
                                                        onClick={() => {
                                                            const el = document.getElementById(`business-${b.id}`);
                                                            if (el) {
                                                                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                                // הבהוב קצר לזיהוי
                                                                const originalTransition = el.style.transition;
                                                                const originalBg = el.style.backgroundColor;
                                                                
                                                                el.style.transition = 'background-color 0.5s ease';
                                                                el.style.backgroundColor = '#fef9c3'; // yellow-100
                                                                
                                                                setTimeout(() => {
                                                                    el.style.backgroundColor = originalBg;
                                                                    setTimeout(() => {
                                                                        el.style.transition = originalTransition;
                                                                    }, 500);
                                                                }, 1500);
                                                            }
                                                        }}
                                                        className="hover:underline text-right font-medium focus:outline-none flex-1 truncate text-sm"
                                                    >
                                                        • {b.name} ({b.created_by})
                                                    </button>
                                                    <div className="flex items-center gap-2 flex-shrink-0">
                                                        {b.last_warning_type === '3_days_left' && b.last_warning_sent_date ? (
                                                            <span className="text-[10px] text-orange-700 bg-orange-200/50 px-2 py-0.5 rounded-full border border-orange-200">
                                                                נשלח ב-{format(new Date(b.last_warning_sent_date), 'd/M HH:mm')}
                                                            </span>
                                                        ) : (
                                                            <Button 
                                                                size="sm" 
                                                                variant="outline"
                                                                onClick={() => handleSendWarning1(b)}
                                                                className="h-6 text-[10px] border-orange-400 text-orange-700 hover:bg-orange-100 px-2 bg-white"
                                                            >
                                                                <AlertCircle className="w-3 h-3 ml-1" />
                                                                שלח התראה
                                                            </Button>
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
                                                    <button 
                                                        onClick={() => {
                                                            const el = document.getElementById(`business-${b.id}`);
                                                            if (el) {
                                                                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                                // הבהוב קצר לזיהוי
                                                                const originalTransition = el.style.transition;
                                                                const originalBg = el.style.backgroundColor;
                                                                
                                                                el.style.transition = 'background-color 0.5s ease';
                                                                el.style.backgroundColor = '#fef9c3'; // yellow-100
                                                                
                                                                setTimeout(() => {
                                                                    el.style.backgroundColor = originalBg;
                                                                    setTimeout(() => {
                                                                        el.style.transition = originalTransition;
                                                                    }, 500);
                                                                }, 1500);
                                                            }
                                                        }}
                                                        className="hover:underline text-right font-medium focus:outline-none flex-1 truncate text-sm"
                                                    >
                                                        • {b.name} ({b.created_by})
                                                    </button>
                                                    <div className="flex items-center gap-2 flex-shrink-0">
                                                        {b.last_warning_type === 'expired' && b.last_warning_sent_date ? (
                                                            <span className="text-[10px] text-red-700 bg-red-200/50 px-2 py-0.5 rounded-full border border-red-200">
                                                                נשלח ב-{format(new Date(b.last_warning_sent_date), 'd/M HH:mm')}
                                                            </span>
                                                        ) : (
                                                            <Button 
                                                                size="sm" 
                                                                variant="outline"
                                                                onClick={() => handleSendWarning2(b)}
                                                                className="h-6 text-[10px] border-red-400 text-red-700 hover:bg-red-100 px-2 bg-white"
                                                            >
                                                                <AlertCircle className="w-3 h-3 ml-1" />
                                                                שלח התראה
                                                            </Button>
                                                        )}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                
                                {needWarning1.length === 0 && needWarning2.length === 0 && (
                                    <div className="bg-green-50 border border-green-100 rounded-xl p-6 text-center">
                                        <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                                            <Check className="w-6 h-6" />
                                        </div>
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
                    onUpdateRecipients={handleUpdateRecipients}
                    onExtendMonth={handleExtendMonthWithoutEmails}
                />
                </div>
            </div>
            </div>
            </div>
            
            <Dialog open={!!editingBusiness} onOpenChange={(open) => !open && setEditingBusiness(null)}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>עריכת עסק: {editingBusiness?.name}</DialogTitle>
                        <DialogDescription>
                            בצע את השינויים הנדרשים בעסק. השינויים יישמרו מיד.
                        </DialogDescription>
                    </DialogHeader>
                    {editingBusiness && (
                         <div className="max-h-[70vh] overflow-y-auto p-1 mt-4">
                            <BusinessForm 
                                business={editingBusiness} 
                                onSave={handleSaveBusiness}
                                onCancel={() => setEditingBusiness(null)}
                                isAdmin={true}
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
            
            <Dialog open={!!messagingBusiness} onOpenChange={(open) => !open && setMessagingBusiness(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>שליחת הודעה לבעל העסק</DialogTitle>
                        <DialogDescription>
                            ההודעה תישלח לכתובת המייל של המשתמש שיצר את העסק: {messagingBusiness?.created_by}
                        </DialogDescription>
                    </DialogHeader>
                    {messagingBusiness && (
                        <AdminMessageForm 
                            business={messagingBusiness} 
                            onSent={() => setMessagingBusiness(null)}
                        />
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={showAddBusinessDialog} onOpenChange={(open) => !open && setShowAddBusinessDialog(false)}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>הוספת עסק חדש עבור משתמש</DialogTitle>
                        <DialogDescription>
                            מלא את כל פרטי העסק והזן את כתובת המייל של בעל העסק
                        </DialogDescription>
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
                        <DialogDescription>
                            טופס ריק למילוי ידני. לחץ על "הדפס" כדי להדפיס או לשמור כ-PDF
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-4">
                        <BusinessRegistrationPrintForm />
                        <div className="mt-6 flex justify-center gap-3 no-print">
                            <Button 
                                onClick={() => window.print()}
                                className="bg-slate-900 hover:bg-slate-800 text-white"
                            >
                                <Printer className="w-5 h-5 ml-2" />
                                הדפס טופס
                            </Button>
                            <Button 
                                onClick={() => setShowPrintForm(false)}
                                variant="outline"
                            >
                                סגור
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
            </div>
        </div>
    );
}