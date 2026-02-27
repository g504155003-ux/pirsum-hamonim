import React, { useState } from 'react';
import { format, differenceInDays, addDays } from 'date-fns';
import { he } from 'date-fns/locale';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Trash2, Mail, Pencil, EyeOff, Eye, Zap, Plus, Minus, AlertCircle, MessageSquare } from 'lucide-react';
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

function PendingChangesDisplay({ originalData, pendingChanges }) {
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
            name: 'שם העסק', description: 'תיאור קצר', detailed_description: 'תיאור מפורט',
            locations: 'מיקומים', addresses: 'כתובות', categories: 'קטגוריות',
            image_urls: 'תמונות', website_url: 'אתר אינטרנט', phone_numbers: 'טלפונים',
            contact_email: 'אימייל ליצירת קשר'
        };
        return labels[key] || key;
    };

    if (!pendingChanges) return null;

    let changesObj = pendingChanges;
    if (typeof pendingChanges === 'string') {
        try { changesObj = JSON.parse(pendingChanges); }
        catch (e) { return <p className="text-red-500">שגיאה בטעינת נתוני השינויים</p>; }
    }

    const changedFields = [];
    Object.keys(changesObj).forEach(key => {
        const isDifferent = JSON.stringify(originalData[key]) !== JSON.stringify(changesObj[key]);
        if (isDifferent) {
            changedFields.push({ field: getFieldLabel(key), oldValue: formatValue(key, originalData[key]), newValue: formatValue(key, changesObj[key]) });
        }
    });

    if (changedFields.length === 0) return <p className="text-sm text-gray-500">לא נמצאו שינויים</p>;

    return (
        <div className="space-y-3">
            {changedFields.map((change, index) => (
                <div key={index} className="bg-white p-3 rounded-lg border">
                    <div className="font-semibold text-gray-800 mb-2">{change.field}</div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                        <div><div className="text-xs text-gray-500 mb-1">ערך נוכחי:</div><div className="text-red-600 line-through">{change.oldValue}</div></div>
                        <div><div className="text-xs text-gray-500 mb-1">ערך חדש:</div><div className="text-green-600 font-medium">{change.newValue}</div></div>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function AdminBusinessList({ 
    title, businesses, onApprove, onApproveChanges, onDelete, onEdit, onSendMessage, 
    onToggleActive, onSendPushEmail, onSendWarning1, onSendWarning2, onUpdateRecipients,
    onSendInquiry, onExtendMonth, showApproveButton = false, showApproveChangesButton = false,
    processingBusinesses = new Set()
}) {
    const [expandedChanges, setExpandedChanges] = useState({});
    const [updatingRecipients, setUpdatingRecipients] = useState({});

    const getBusinessStatus = (business) => {
        if (!business.is_active) return { type: 'pending', text: 'ממתין לאישור' };
        if (!business.current_month_start_date) return { type: 'new', text: 'טרם פורסם' };

        const monthStart = new Date(business.current_month_start_date);
        // כל 7 מיילים = חודש פרסום. אם יש recipients_history - נשתמש בו, אחרת ב-total_recipients_sent
        const historyCount = business.recipients_history?.length || 0;
        const totalSentValid = historyCount > 0 ? historyCount : (business.total_recipients_sent || 0);
        const monthsEarned = Math.floor(totalSentValid / 7);
        const monthEnd = addDays(monthStart, monthsEarned * 30);
        const daysRemaining = differenceInDays(monthEnd, new Date());
        
        if (daysRemaining <= 0) return { type: 'expired', text: `❌ העסק ירד מהאתר (פג תוקפו לפני ${Math.abs(daysRemaining)} ימים)` };
        if (daysRemaining <= 7) return { type: 'expiring', text: `⚠️ נשארו ${daysRemaining} ימים - יורד מהאתר בקרוב` };
        return { type: 'active', text: `✅ פעיל עד ${format(monthEnd, 'd בMMMM yyyy', { locale: he })} (${daysRemaining} ימים)` };
    };

    if (!businesses || businesses.length === 0) {
        return (
            <Card>
                <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
                <CardContent><p className="text-gray-500 text-center py-8">אין עסקים להצגה</p></CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-0 shadow-sm bg-white overflow-hidden rounded-3xl">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-3 text-slate-900 text-xl font-bold">
                    <div className="w-1 h-8 bg-teal-500 rounded-full"></div>
                    {title}
                    <span className="bg-slate-900 text-white text-sm px-3 py-1 rounded-full font-bold">{businesses.length}</span>
                </CardTitle>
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
                                            {business.locations?.map((loc, idx) => <Badge key={idx} variant="outline" className="text-xs">{loc}</Badge>)}
                                            {business.categories?.map((cat, idx) => <Badge key={idx} className="text-xs bg-teal-50 text-teal-700 border-teal-100">{cat}</Badge>)}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-2">
                                            נוצר על ידי: {business.created_by} | 
                                            תאריך יצירה: {format(new Date(business.created_date), 'd בMMMM yyyy', { locale: he })}
                                        </p>

                                        <div className="mt-2 flex flex-wrap gap-2">
                                            {business.source?.fromInvite && <div className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full font-semibold">📧 הגיע מהזמנה של המנהל</div>}
                                            {business.source?.fromPromotion && <div className="bg-green-100 text-green-800 text-xs px-3 py-1 rounded-full font-semibold">🚀 הגיע ממייל פרסומי של עסק אחר</div>}
                                            {business.referral_source && <div className="bg-slate-100 text-slate-700 text-xs px-3 py-1 rounded-full font-semibold border border-slate-200">💬 {business.referral_source}</div>}
                                        </div>
                                        
                                        {pendingEmailsCount > 0 && !business.is_active && (
                                            <>
                                                <div className="mt-3 p-3 rounded-lg font-semibold bg-green-100 text-green-800 border border-green-300">
                                                    ✅ בעל העסק הזין {pendingEmailsCount} כתובות מייל לפרסום - המיילים יישלחו אוטומטית כשתאשר!
                                                </div>
                                                <div className="mt-3">
                                                    <h4 className="font-semibold text-gray-800 mb-2">📧 מיילים ממתינים לשליחה ({pendingEmailsCount})</h4>
                                                    <div className="max-h-64 overflow-y-auto space-y-2">
                                                        {business.pending_recipients_to_send.map((email, idx) => (
                                                            <div key={idx} className="bg-yellow-50 p-3 rounded-lg border border-yellow-200 flex items-center justify-between gap-3">
                                                                <div className="flex-1 text-right">
                                                                    <div className="font-medium text-gray-800" style={{ direction: 'ltr', textAlign: 'left' }}>{email}</div>
                                                                    <div className="text-xs text-yellow-700 mt-1">⏳ ממתין לשליחה לאחר אישור</div>
                                                                </div>
                                                                <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">ממתין</span>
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
                                        }`}>{status.text}</div>
                                        
                                        {(business.last_warning_sent_date || business.last_push_email_sent_date || business.last_inquiry_sent_date) && (
                                            <div className="mt-3 p-3 rounded-lg bg-blue-50 border border-blue-200">
                                                <div className="font-semibold text-blue-800 mb-2">📧 היסטוריית מיילים אוטומטיים:</div>
                                                <div className="space-y-1 text-sm">
                                                    {business.last_warning_type === '3_days_left' && business.last_warning_sent_date && <div className="text-orange-700">⏰ התראה: נשארו 3 ימים - {format(new Date(business.last_warning_sent_date), 'd בMMMM HH:mm', { locale: he })}</div>}
                                                    {business.last_warning_type === 'expired' && business.last_warning_sent_date && <div className="text-red-700">🚨 התראה: העסק פג - {format(new Date(business.last_warning_sent_date), 'd בMMMM HH:mm', { locale: he })}</div>}
                                                    {business.last_push_email_sent_date && <div className="text-yellow-700">⚡ מייל דחיפה - {format(new Date(business.last_push_email_sent_date), 'd בMMMM HH:mm', { locale: he })}</div>}
                                                    {business.last_inquiry_sent_date && <div className="text-purple-700">🤔 מייל בירור - {format(new Date(business.last_inquiry_sent_date), 'd בMMMM HH:mm', { locale: he })}</div>}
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
                                                        <Button size="sm" variant="outline" className="h-8 w-8 p-0 border-red-300 text-red-600 hover:bg-red-50"
                                                            disabled={updatingRecipients[business.id] || (business.current_month_recipients_count || 0) <= 0}
                                                            onClick={async () => { setUpdatingRecipients(p => ({...p, [business.id]: true})); await onUpdateRecipients(business.id, -1, true); setUpdatingRecipients(p => ({...p, [business.id]: false})); }}>
                                                            <Minus className="w-4 h-4" />
                                                        </Button>
                                                        <Button size="sm" variant="outline" className="h-8 w-8 p-0 border-green-300 text-green-600 hover:bg-green-50"
                                                            disabled={updatingRecipients[business.id]}
                                                            onClick={async () => { setUpdatingRecipients(p => ({...p, [business.id]: true})); await onUpdateRecipients(business.id, 1, true); setUpdatingRecipients(p => ({...p, [business.id]: false})); }}>
                                                            <Plus className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <span className="font-semibold text-slate-700">סה"כ היסטורי: </span>
                                                        <span className="text-lg font-bold text-slate-900">{business.total_recipients_sent || 0}</span>
                                                        <span className="text-xs text-slate-400 mr-2">(history: {business.recipients_history?.length || 0})</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Button size="sm" variant="outline" className="h-8 w-8 p-0 border-red-300 text-red-600 hover:bg-red-50"
                                                            disabled={updatingRecipients[business.id] || (business.total_recipients_sent || 0) <= (business.current_month_recipients_count || 0)}
                                                            onClick={async () => { setUpdatingRecipients(p => ({...p, [business.id]: true})); await onUpdateRecipients(business.id, -1, false); setUpdatingRecipients(p => ({...p, [business.id]: false})); }}>
                                                            <Minus className="w-4 h-4" />
                                                        </Button>
                                                        <Button size="sm" variant="outline" className="h-8 w-8 p-0 border-green-300 text-green-600 hover:bg-green-50"
                                                            disabled={updatingRecipients[business.id]}
                                                            onClick={async () => { setUpdatingRecipients(p => ({...p, [business.id]: true})); await onUpdateRecipients(business.id, 1, false); setUpdatingRecipients(p => ({...p, [business.id]: false})); }}>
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
                                            <h4 className="font-semibold text-gray-800 mb-2">📧 היסטוריית שליחת מיילים ({business.recipients_history?.length || 0})</h4>
                                            {business.recipients_history && business.recipients_history.length > 0 ? (
                                                <div className="max-h-64 overflow-y-auto space-y-2">
                                                    {business.recipients_history.slice().reverse().map((recipient, idx) => (
                                                        <div key={idx} className="bg-gray-50 p-3 rounded-lg border border-gray-200 flex items-center justify-between gap-3">
                                                            <div className="flex-1 text-right">
                                                                <div className="font-medium text-gray-800" style={{ direction: 'ltr', textAlign: 'left' }}>{recipient.email}</div>
                                                                <div className="text-xs text-gray-500 mt-1">
                                                                    {recipient.sent_date ? new Date(recipient.sent_date).toLocaleDateString('he-IL', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'תאריך לא ידוע'}
                                                                </div>
                                                            </div>
                                                            <div>
                                                                {recipient.email?.includes('@system') ? (
                                                                    <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border border-slate-200">הארכה ידנית</span>
                                                                ) : recipient.type === 'recommendation' ? (
                                                                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">בקשת המלצה</span>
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
                                                <Button variant="ghost" size="sm" onClick={() => setExpandedChanges(p => ({...p, [business.id]: !p[business.id]}))} className="text-yellow-700 hover:text-yellow-800">
                                                    {expandedChanges[business.id] ? '▼' : '◄'} הצג שינויים ממתינים
                                                </Button>
                                                {expandedChanges[business.id] && (
                                                    <div className="mt-3 p-4 bg-yellow-50 border-2 border-yellow-300 rounded-lg">
                                                        <h4 className="font-semibold text-yellow-900 mb-3">שינויים ממתינים לאישור:</h4>
                                                        <PendingChangesDisplay originalData={business} pendingChanges={business.pending_changes} />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-col gap-2 flex-shrink-0">
                                        {showApproveButton && onApprove && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" disabled={processingBusinesses.has(business.id)}>
                                                        <Check className="w-4 h-4 ml-2" />
                                                        {processingBusinesses.has(business.id) ? 'מעבד...' : 'אשר'}
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent dir="rtl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>אישור עסק</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            האם אתה בטוח שברצונך לאשר את העסק {business.name}?
                                                            {pendingEmailsCount > 0 && <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded text-sm"><strong>✅ מעולה!</strong> בעל העסק הזין {pendingEmailsCount} כתובות מייל. כשתאשר את העסק, המיילים יישלחו אוטומטית!</div>}
                                                            <br />העסק יהיה גלוי לכולם באתר לאחר האישור.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onApprove(business.id)} className="bg-green-600 hover:bg-green-700">אשר עסק</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                        
                                        {showApproveChangesButton && onApproveChanges && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" disabled={processingBusinesses.has(business.id)}>
                                                        <Check className="w-4 h-4 ml-2" />
                                                        {processingBusinesses.has(business.id) ? 'מעבד...' : 'אשר שינויים'}
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent dir="rtl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>אישור שינויים</AlertDialogTitle>
                                                        <AlertDialogDescription>האם אתה בטוח שברצונך לאשר את השינויים לעסק {business.name}?</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onApproveChanges(business.id)} className="bg-blue-600 hover:bg-blue-700">אשר שינויים</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}

                                        {onEdit && <Button size="sm" variant="outline" onClick={() => onEdit(business)}><Pencil className="w-4 h-4 ml-2" />ערוך</Button>}
                                        {onSendMessage && <Button size="sm" variant="outline" onClick={() => onSendMessage(business)}><Mail className="w-4 h-4 ml-2" />שלח הודעה</Button>}
                                        
                                        {onSendWarning1 && status.type === 'expiring' && (
                                            <Button size="sm" variant="outline" onClick={() => onSendWarning1(business)} className="border-orange-400 text-orange-700 hover:bg-orange-50">
                                                <AlertCircle className="w-4 h-4 ml-2" />התראה 1
                                            </Button>
                                        )}
                                        
                                        {onSendWarning2 && status.type === 'expired' && (
                                            <Button size="sm" variant="outline" onClick={() => onSendWarning2(business)} className="border-red-400 text-red-700 hover:bg-red-50">
                                                <AlertCircle className="w-4 h-4 ml-2" />התראה 2
                                            </Button>
                                        )}

                                        {onExtendMonth && status.type === 'expired' && (
                                            <Button size="sm" variant="outline" onClick={() => onExtendMonth(business)} className="border-blue-400 text-blue-700 hover:bg-blue-50">
                                                <Zap className="w-4 h-4 ml-2" />הארך בחודש (מתנה)
                                            </Button>
                                        )}
                                        
                                        {onSendPushEmail && (
                                            <Button size="sm" variant="outline" onClick={() => onSendPushEmail(business)} className="border-yellow-400 text-yellow-700 hover:bg-yellow-50">
                                                <Zap className="w-4 h-4 ml-2" />מייל דחיפה
                                            </Button>
                                        )}

                                        {onSendInquiry && business.last_push_email_sent_date && (
                                            <Button size="sm" variant="outline" onClick={() => onSendInquiry(business)} className="border-purple-400 text-purple-700 hover:bg-purple-50">
                                                <MessageSquare className="w-4 h-4 ml-2" />בירור
                                            </Button>
                                        )}
                                        
                                        {onToggleActive && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="sm" variant="outline" className={business.is_active ? "border-orange-300 text-orange-700 hover:bg-orange-50" : "border-green-300 text-green-700 hover:bg-green-50"}>
                                                        {business.is_active ? <><EyeOff className="w-4 h-4 ml-2" />הסר מהאתר</> : <><Eye className="w-4 h-4 ml-2" />הפעל מחדש</>}
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent dir="rtl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>{business.is_active ? 'הסרת עסק מהפרסום' : 'הפעלת עסק מחדש'}</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            {business.is_active ? `האם אתה בטוח שברצונך להסיר את העסק "${business.name}" מהאתר?` : `האם אתה בטוח שברצונך להפעיל מחדש את העסק "${business.name}"?`}
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onToggleActive(business.id, business.is_active)} className={business.is_active ? "bg-orange-600 hover:bg-orange-700" : "bg-green-600 hover:bg-green-700"}>
                                                            {business.is_active ? 'הסר מהאתר' : 'הפעל מחדש'}
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                        
                                        {onDelete && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button size="sm" variant="destructive"><Trash2 className="w-4 h-4 ml-2" />מחק</Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent dir="rtl">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>מחיקת עסק</AlertDialogTitle>
                                                        <AlertDialogDescription>האם אתה בטוח שברצונך למחוק את העסק {business.name}? פעולה זו בלתי הפיכה.</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onDelete(business.id)} className="bg-red-600 hover:bg-red-700">מחק</AlertDialogAction>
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