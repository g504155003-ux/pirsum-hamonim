import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Printer, FileDown, Mail, Search, RefreshCw, BarChart2, ScrollText, Users, Bell, Calendar } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function AdminQuickActions({ onAddBusiness, onShowPrintForm, onExportToHTML }) {
    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                    <div className="bg-teal-50 p-2 rounded-lg"><Plus className="w-5 h-5 text-teal-600" /></div>
                    פעולות מהירות
                </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Button onClick={onAddBusiness} className="h-auto whitespace-normal py-4 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6">
                        <div className="bg-teal-500/20 p-2 rounded-lg ml-3"><Plus className="w-5 h-5" /></div>
                        <div className="text-right"><div className="font-bold">הוסף עסק</div><div className="text-xs text-teal-100 opacity-80">רישום ידני למשתמש</div></div>
                    </Button>
                    <Button onClick={onShowPrintForm} variant="outline" className="h-auto whitespace-normal py-4 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-medium rounded-xl justify-start px-6">
                        <div className="bg-slate-100 p-2 rounded-lg ml-3"><Printer className="w-5 h-5 text-slate-600" /></div>
                        <div className="text-right"><div className="font-bold">טופס להדפסה</div><div className="text-xs text-slate-500">הורדת PDF ריק</div></div>
                    </Button>
                    <Button onClick={onExportToHTML} variant="outline" className="h-auto whitespace-normal py-4 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-medium rounded-xl justify-start px-6">
                        <div className="bg-slate-100 p-2 rounded-lg ml-3"><FileDown className="w-5 h-5 text-slate-600" /></div>
                        <div className="text-right"><div className="font-bold">ייצוא ל-Docs</div><div className="text-xs text-slate-500">עריכה ב-Google Docs</div></div>
                    </Button>
                    <Button onClick={async () => { const email = prompt('הקלד כתובת מייל אליה יישלחו כל הטמפלטים:', ''); if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { try { alert('מתחיל שליחה...'); await base44.functions.invoke('sendAllTestEmails', { email: email.trim() }); alert('המיילים נשלחו בהצלחה!'); } catch (e) { alert('שגיאה בשליחה: ' + e.message); } } else if (email !== null) { alert('כתובת המייל אינה תקינה'); } }} variant="outline" className="h-auto whitespace-normal py-4 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 font-medium rounded-xl justify-start px-6">
                        <div className="bg-slate-100 p-2 rounded-lg ml-3"><Mail className="w-5 h-5 text-slate-600" /></div>
                        <div className="text-right"><div className="font-bold">שלח טמפלטים</div><div className="text-xs text-slate-500">בדיקת כל המיילים</div></div>
                    </Button>
                    <Button onClick={() => window.location.href = '/PriceComparison'} variant="outline" className="h-auto whitespace-normal py-4 border-teal-200 text-teal-700 hover:border-teal-300 hover:bg-teal-50 font-medium rounded-xl justify-start px-6">
                        <div className="bg-teal-50 p-2 rounded-lg ml-3"><Search className="w-5 h-5 text-teal-600" /></div>
                        <div className="text-right"><div className="font-bold">השוואת מחירים</div><div className="text-xs text-teal-500">מחירי שופרסל לפי סניף</div></div>
                    </Button>
                    <Button onClick={() => window.location.href = '/SyncDashboard'} variant="outline" className="h-auto whitespace-normal py-4 border-indigo-200 text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50 font-medium rounded-xl justify-start px-6">
                        <div className="bg-indigo-50 p-2 rounded-lg ml-3"><RefreshCw className="w-5 h-5 text-indigo-600" /></div>
                        <div className="text-right"><div className="font-bold">לוח סנכרון</div><div className="text-xs text-indigo-500">מצב סנכרון שופרסל</div></div>
                    </Button>
                    <Button onClick={() => window.location.href = '/AdminAnalytics'} className="h-auto whitespace-normal py-4 bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6 col-span-1 md:col-span-3">
                        <div className="bg-teal-500/20 p-2 rounded-lg ml-3"><BarChart2 className="w-5 h-5" /></div>
                        <div className="text-right"><div className="font-bold">נתוני חשיפה וקליקים — כל העסקים</div><div className="text-xs text-teal-100 opacity-80">טבלה מרכזית עם מיון לפי כל עמודה</div></div>
                    </Button>
                    <Button onClick={() => window.location.href = '/GoogleAnalytics'} className="h-auto whitespace-normal py-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6 col-span-1 md:col-span-3">
                        <div className="bg-orange-400/20 p-2 rounded-lg ml-3"><BarChart2 className="w-5 h-5" /></div>
                        <div className="text-right"><div className="font-bold">Google Analytics</div><div className="text-xs text-orange-100 opacity-80">תנועה, משתמשים וצפיות מ-GA4</div></div>
                    </Button>
                    <Button onClick={() => window.location.href = '/GmailConnectors'} className="h-auto whitespace-normal py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6 col-span-1 md:col-span-3">
                        <div className="bg-white/10 p-2 rounded-lg ml-3"><Users className="w-5 h-5" /></div>
                        <div className="text-right"><div className="font-bold">ניהול Gmail Connectors</div><div className="text-xs text-blue-100 opacity-80">חלוקת בעלי העסקים לקבוצות של 98 לכל OAuth Client</div></div>
                    </Button>
                    <Button onClick={() => window.location.href = '/GoogleCalendarConnect'} className="h-auto whitespace-normal py-4 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6 col-span-1 md:col-span-3">
                        <div className="bg-white/10 p-2 rounded-lg ml-3"><Calendar className="w-5 h-5" /></div>
                        <div className="text-right"><div className="font-bold">חיבור יומן Google אישי</div><div className="text-xs text-emerald-100 opacity-80">כל משתמש מחבר את היומן הפרטי שלו וצופה באירועים הקרובים</div></div>
                    </Button>
                    <Button onClick={() => window.location.href = '/CommunicationLog'} className="h-auto whitespace-normal py-4 bg-gradient-to-r from-slate-700 to-slate-900 hover:from-slate-800 hover:to-slate-950 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6 col-span-1 md:col-span-3">
                        <div className="bg-white/10 p-2 rounded-lg ml-3"><ScrollText className="w-5 h-5" /></div>
                        <div className="text-right"><div className="font-bold">יומן תקשורת מלא</div><div className="text-xs text-slate-300 opacity-80">כל המיילים וההודעות שנשלחו מהמערכת</div></div>
                    </Button>
                    <Button onClick={() => window.location.href = '/AdminNotificationMatrix'} className="h-auto whitespace-normal py-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-medium rounded-xl shadow-sm hover:shadow-md transition-all justify-start px-6 col-span-1 md:col-span-3">
                        <div className="bg-white/10 p-2 rounded-lg ml-3"><Bell className="w-5 h-5" /></div>
                        <div className="text-right"><div className="font-bold">מצב התראות מערכת</div><div className="text-xs text-amber-100 opacity-80">מטריצת מתגים לכל העסקים — מי כיבה ומי השאיר דלוק</div></div>
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}