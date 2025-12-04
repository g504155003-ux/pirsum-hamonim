import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, addMonths, differenceInDays } from 'date-fns';
import { he } from 'date-fns/locale';
import { Mail, Clock, CheckCircle, AlertCircle } from 'lucide-react';

export default function RecipientsHistory({ business }) {
    const recipientsHistory = business?.recipients_history || [];
    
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
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Mail className="w-5 h-5" />
                    היסטוריית נמענים
                </CardTitle>
                <CardDescription>
                    מעקב אחר כל הנמענים שנשלחו אליהם מיילים. לא ניתן לשלוח שוב לאותו נמען במשך 3 חודשים.
                </CardDescription>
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
                <div className="space-y-3 max-h-96 overflow-y-auto">
                    {processedRecipients.map((recipient, index) => (
                        <div 
                            key={index} 
                            className={`p-4 rounded-lg border ${
                                recipient.isExpired 
                                    ? 'bg-green-50 border-green-200' 
                                    : recipient.isExpiringSoon 
                                        ? 'bg-yellow-50 border-yellow-200'
                                        : 'bg-red-50 border-red-200'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Mail className="w-4 h-4 text-gray-600" />
                                        <span className="font-semibold text-gray-900">{recipient.email}</span>
                                        {recipient.isExpired ? (
                                            <Badge className="bg-green-600 text-white">
                                                <CheckCircle className="w-3 h-3 ml-1" />
                                                זמין
                                            </Badge>
                                        ) : recipient.isExpiringSoon ? (
                                            <Badge className="bg-yellow-600 text-white">
                                                <Clock className="w-3 h-3 ml-1" />
                                                יפוג בקרוב
                                            </Badge>
                                        ) : (
                                            <Badge className="bg-red-600 text-white">
                                                <AlertCircle className="w-3 h-3 ml-1" />
                                                חסום
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="text-sm space-y-1">
                                        <div className="text-gray-600">
                                            <span className="font-medium">תאריך שליחה:</span>{' '}
                                            {format(recipient.sentDate, 'd בMMMM yyyy', { locale: he })}
                                        </div>
                                        <div className="text-gray-600">
                                            <span className="font-medium">תאריך פקיעה (3 חודשים):</span>{' '}
                                            {format(recipient.expiryDate, 'd בMMMM yyyy', { locale: he })}
                                        </div>
                                        {!recipient.isExpired && (
                                            <div className={`font-semibold ${
                                                recipient.isExpiringSoon ? 'text-yellow-800' : 'text-red-800'
                                            }`}>
                                                ⏳ נשארו {recipient.daysUntilExpiry} ימים עד שניתן יהיה לשלוח שוב
                                            </div>
                                        )}
                                        {recipient.isExpired && (
                                            <div className="font-semibold text-green-800">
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