import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mail, Trash2 } from 'lucide-react';
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";

export default function AdminDraftBusinesses({ draftBusinesses, onDelete, onSendMessage }) {
    if (!draftBusinesses || draftBusinesses.length === 0) {
        return (
            <div id="draft-businesses">
                <Card className="border-0 shadow-sm bg-white overflow-hidden rounded-3xl" style={{ borderRight: '4px solid #f59e0b' }}>
                    <CardHeader className="border-b border-amber-100 pb-4 bg-amber-50/60">
                        <CardTitle className="flex items-center gap-3 text-amber-900 text-xl font-bold">
                            <div className="w-1 h-8 bg-amber-400 rounded-full"></div>
                            🖊️ טיוטות פעילות
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="py-8 text-center text-slate-400 text-sm">
                        אין טיוטות פעילות כרגע
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div id="draft-businesses">
            <Card className="border-0 shadow-sm bg-white overflow-hidden rounded-3xl" style={{ borderRight: '4px solid #f59e0b' }}>
                <CardHeader className="border-b border-amber-100 pb-4 bg-amber-50/60">
                    <CardTitle className="flex items-center gap-3 text-amber-900 text-xl font-bold">
                        <div className="w-1 h-8 bg-amber-400 rounded-full"></div>
                        🖊️ טיוטות פעילות — בעלי עסקים שפתחו טופס אך לא לחצו שמור
                        <span className="bg-amber-500 text-white text-sm px-3 py-1 rounded-full font-bold">{draftBusinesses.length}</span>
                    </CardTitle>
                    <p className="text-amber-700 text-sm mt-1">
                        אלו משתמשים שהתחילו למלא את הטופס אך עדיין לא השלימו. שקול לפנות אליהם ולהציע עזרה.
                    </p>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="divide-y divide-amber-100">
                        {draftBusinesses.map(b => (
                            <div key={b.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-amber-50/40 transition-colors">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="font-bold text-slate-800 text-base">{b.name}</h3>
                                        <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-2 py-0.5 rounded-full border border-amber-200">
                                            טיוטה — טרם נשמר
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-500 mt-1">
                                        <span className="font-medium">מייל:</span> {b.owner_email || b.created_by || 'לא ידוע'}
                                    </p>
                                    {b.draft_started_at && (
                                        <p className="text-xs text-amber-600 mt-1">
                                            ⏱️ נפתח: {new Date(b.draft_started_at).toLocaleString('he-IL')}
                                            {' '}({Math.round((Date.now() - new Date(b.draft_started_at)) / 60000)} דקות לפני כן)
                                        </p>
                                    )}
                                </div>
                                <div className="flex gap-2 flex-shrink-0">
                                    <Button size="sm" variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-50"
                                        onClick={() => onSendMessage(b)}>
                                        <Mail className="w-4 h-4 ml-1" /> שלח עזרה
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button size="sm" variant="outline" className="border-red-200 text-red-600 hover:bg-red-50">
                                                <Trash2 className="w-4 h-4 ml-1" /> מחק
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent dir="rtl">
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>מחיקת טיוטה</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    האם למחוק את הטיוטה של "{b.name}"? הפעולה אינה הפיכה.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => onDelete(b.id)} className="bg-red-600 hover:bg-red-700">
                                                    מחק
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}