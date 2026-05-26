import React from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { TrendingUp, Star, Shield, Mail, Users } from 'lucide-react';

export default function EmailExplainDialog({ isOpen, onClose }) {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent dir="rtl" className="max-w-lg">
                <DialogHeader>
                    <div className="flex items-center justify-center mb-3">
                        <div className="bg-teal-50 p-3 rounded-2xl">
                            <Mail className="w-8 h-8 text-teal-600" />
                        </div>
                    </div>
                    <DialogTitle className="text-2xl font-black text-slate-900 text-center">
                        למה לשלוח מיילים פרסומיים / בקשת המלצה?
                    </DialogTitle>
                    <DialogDescription className="text-center text-base text-slate-600 pt-2">
                        שליחת המיילים היא הדרך היעילה ביותר לקדם את העסק שלך בקהילה
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3 mt-2 text-right">
                    <div className="bg-teal-50 border border-teal-100 rounded-xl p-4">
                        <div className="flex items-start gap-3 justify-end">
                            <div className="flex-1">
                                <p className="font-bold text-teal-900 mb-1">צמיחה ותנופה לעסק</p>
                                <p className="text-sm text-teal-800">
                                    כל מייל מגיע ישירות ללקוחות פוטנציאליים בקהילה — חשיפה אמיתית לקהל ממוקד.
                                </p>
                            </div>
                            <div className="bg-teal-100 p-2 rounded-lg flex-shrink-0">
                                <TrendingUp className="w-5 h-5 text-teal-700" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                        <div className="flex items-start gap-3 justify-end">
                            <div className="flex-1">
                                <p className="font-bold text-amber-900 mb-1">בקשת המלצות מלקוחות</p>
                                <p className="text-sm text-amber-800">
                                    המלצות אמיתיות בונות אמון ומגדילות משמעותית את הסיכוי שלקוחות חדשים יבחרו בך.
                                </p>
                            </div>
                            <div className="bg-amber-100 p-2 rounded-lg flex-shrink-0">
                                <Star className="w-5 h-5 text-amber-700" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                        <div className="flex items-start gap-3 justify-end">
                            <div className="flex-1">
                                <p className="font-bold text-blue-900 mb-1">חשיפה רחבה בקהילה</p>
                                <p className="text-sm text-blue-800">
                                    הקהילה מתחילה להכיר את העסק שלך — שם, תחום ושירות שזכורים כשצריך.
                                </p>
                            </div>
                            <div className="bg-blue-100 p-2 rounded-lg flex-shrink-0">
                                <Users className="w-5 h-5 text-blue-700" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-4">
                        <div className="flex items-start gap-3 justify-end">
                            <div className="flex-1">
                                <p className="font-bold text-purple-900 mb-1">שמירה על יחסי לקוחות</p>
                                <p className="text-sm text-purple-800">
                                    המערכת חוסמת אוטומטית שליחה חוזרת לאותה כתובת במשך 3 חודשים — כדי לא להעמיס על הלקוחות ולשמור על מוניטין העסק.
                                </p>
                            </div>
                            <div className="bg-purple-100 p-2 rounded-lg flex-shrink-0">
                                <Shield className="w-5 h-5 text-purple-700" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex justify-center mt-4">
                    <Button
                        onClick={onClose}
                        className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-8"
                    >
                        הבנתי, תודה!
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}