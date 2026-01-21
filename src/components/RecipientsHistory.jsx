import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, addMonths, differenceInDays } from 'date-fns';
import { he } from 'date-fns/locale';
import { Mail, Clock, CheckCircle, AlertCircle } from 'lucide-react';

export default function RecipientsHistory({ business }) {
    const recipientsHistory = business?.recipients_history || [];
    const pendingRecipients = business?.pending_recipients_to_send || [];
    
    const processedRecipients = useMemo(() => {
        const now = new Date();
        const threeMonthsAgo = addMonths(now, -3);
        
        return recipientsHistory.map(recipient => {
            const sentDate = new Date(recipient.sent_date);
            const expiryDate = addMonths(sentDate, 3);
            const daysUntilExpiry = differenceInDays(expiryDate, now);
            const isExpired = daysUntilExpiry <= 0;
            const isExpiringSoon = daysUntilExpiry > 0 && daysUntilExpiry <= 30;
            
            return {
                ...recipient,
                sentDate,
                expiryDate,
                daysUntilExpiry,
                isExpired,
                isExpiringSoon
            };
        }).sort((a, b) => b.sentDate - a.sentDate);
    }, [recipientsHistory]);
    
    const blockedRecipients = processedRecipients.filter(r => !r.isExpired);
    const availableRecipients = processedRecipients.filter(r => r.isExpired);
    
    // אם אין היסטוריה אבל יש מיילים ממתינים לשליחה (עסק שממתין לאישור)
    if (recipientsHistory.length === 0 && pendingRecipients.length > 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-orange-600" />
                        מיילים ממתינים לשליחה
                    </CardTitle>
                    <CardDescription>
                        המיילים הבאים יישלחו אוטומטית לאחר אישור המנהל
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <AlertCircle className="w-5 h-5 text-orange-600" />
                            <span className="font-bold text-orange-900">ממתין לאישור מנהל</span>
                        </div>
                        <p className="text-sm text-orange-800">
                            המיילים יישלחו רק לאחר שהמנהל יאשר את העסק שלך. תקבל עדכון במייל כשהעסק יאושר והמיילים יישלחו.
                        </p>
                    </div>
                    
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="text-2xl font-bold text-blue-900 mb-1">{pendingRecipients.length}</div>
                        <div className="text-sm text-blue-700">מיילים ממתינים לשליחה</div>
                    </div>
                    
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                        {pendingRecipients.map((email, index) => (
                            <div key={index} className="flex items-center gap-2 p-3 bg-white border border-gray-200 rounded-lg">
                                <Mail className="w-4 h-4 text-gray-600" />
                                <span className="font-medium text-gray-900" style={{ direction: 'ltr', textAlign: 'left' }}>{email}</span>
                                <Badge className="bg-orange-500 text-white mr-auto">
                                    <Clock className="w-3 h-3 ml-1" />
                                    ממתין
                                </Badge>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        );
    }
    
    if (recipientsHistory.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>היסטוריית נמענים</CardTitle>
                    <CardDescription>עדיין לא נשלחו מיילים פרסומיים</CardDescription>
                </CardHeader>
            </Card>
        );
    }
    
    return (
        <Card className="border-0 shadow-sm bg-white/50 backdrop-blur-sm">
            <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-xl font-bold text-slate-800">
                            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                                <Mail className="w-5 h-5" />
                            </div>
                            היסטוריית נמענים
                        </CardTitle>
                        <CardDescription className="mt-2 text-slate-500">
                            מעקב אחר נמענים. חסימה אוטומטית ל-3 חודשים למניעת ספאם.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* סטטיסטיקות */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="text-2xl font-bold text-blue-900">{processedRecipients.length}</div>
                        <div className="text-sm text-blue-700">סה"כ נמענים</div>
                    </div>
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                        <div className="text-2xl font-bold text-red-900">{blockedRecipients.length}</div>
                        <div className="text-sm text-red-700">חסומים לשימוש</div>
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="text-2xl font-bold text-green-900">{availableRecipients.length}</div>
                        <div className="text-sm text-green-700">זמינים לשימוש חוזר</div>
                    </div>
                </div>
                
                {/* רשימת נמענים */}
                <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                    {processedRecipients.map((recipient, index) => (
                        <div 
                            key={index} 
                            className={`p-4 rounded-xl border transition-all hover:shadow-md ${
                                recipient.isExpired 
                                    ? 'bg-white border-green-100 hover:border-green-300' 
                                    : recipient.isExpiringSoon 
                                        ? 'bg-white border-yellow-100 hover:border-yellow-300'
                                        : 'bg-white border-slate-100 hover:border-red-200'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                   <div className="flex flex-col md:flex-row md:items-center gap-2 mb-2">
                                       <div className="flex items-center gap-2 min-w-0">
                                           <Mail className="w-4 h-4 text-gray-600 flex-shrink-0" />
                                           <span className="font-semibold text-gray-900 text-sm md:text-base truncate">{recipient.email}</span>
                                       </div>
                                       {recipient.isExpired ? (
                                           <Badge className="bg-green-600 text-white text-xs whitespace-nowrap">
                                               <CheckCircle className="w-3 h-3 ml-1" />
                                               זמין
                                           </Badge>
                                       ) : recipient.isExpiringSoon ? (
                                           <Badge className="bg-yellow-600 text-white text-xs whitespace-nowrap">
                                               <Clock className="w-3 h-3 ml-1" />
                                               יפוג בקרוב
                                           </Badge>
                                       ) : (
                                           <Badge className="bg-red-600 text-white text-xs whitespace-nowrap">
                                               <AlertCircle className="w-3 h-3 ml-1" />
                                               חסום
                                           </Badge>
                                       )}
                                   </div>
                                    <div className="text-xs md:text-sm space-y-1">
                                        <div className="text-gray-600 break-words">
                                            <span className="font-medium">תאריך שליחה:</span>{' '}
                                            {format(recipient.sentDate, 'd בMMMM yyyy', { locale: he })}
                                        </div>
                                        <div className="text-gray-600 break-words">
                                            <span className="font-medium">תאריך פקיעה (3 חודשים):</span>{' '}
                                            {format(recipient.expiryDate, 'd בMMMM yyyy', { locale: he })}
                                        </div>
                                        {!recipient.isExpired && (
                                            <div className={`font-semibold break-words ${
                                                recipient.isExpiringSoon ? 'text-yellow-800' : 'text-red-800'
                                            }`}>
                                                ⏳ נשארו {recipient.daysUntilExpiry} ימים עד שניתן יהיה לשלוח שוב
                                            </div>
                                        )}
                                        {recipient.isExpired && (
                                            <div className="font-semibold text-green-800 break-words">
                                                ✅ ניתן לשלוח לכתובת זו שוב
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2">💡 מידע חשוב</h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                        <li>• לא ניתן לשלוח לאותה כתובת מייל פעמיים תוך 3 חודשים</li>
                        <li>• נמענים "חסומים" יהפכו ל"זמינים" אוטומטית לאחר 3 חודשים</li>
                        <li>• הנמענים משמשים לפרסום החודשי הנדרש להחזקת העסק באתר</li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}