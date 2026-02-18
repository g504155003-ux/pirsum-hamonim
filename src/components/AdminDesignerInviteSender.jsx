import React, { useState } from 'react';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Plus, Trash2, Send, CheckCircle, AlertCircle, Palette, Eye } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export default function AdminDesignerInviteSender() {
    const [invites, setInvites] = useState([{ name: '', email: '' }]);
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState([]);
    const [showPreview, setShowPreview] = useState(false);

    const getDesignerInviteHtml = (name) => {
        const displayName = name || 'שם הגרפיקאי/ת';
        return `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6; max-width: 600px; margin: 0 auto; color: #333;">
                <h2 style="color: #0d9488;">שלום ${displayName},</h2>
                
                <p>אנו מהמיזם החדש "פרסום המונים" – אינדקס עסקים ייעודי למגזר החרדי.</p>
                <p>במסגרת עבודתך עם בעלי עסקים, אנו מציעים לך כלי שיעניק להם ערך נוסף, ויחזק את החשיפה שלך:</p>
                
                <div style="background-color: #f0fdfa; border-right: 4px solid #0d9488; padding: 15px; margin: 20px 0;">
                    <p style="margin: 0; font-weight: bold;">המטרה שלנו היא להגיע ל-250 עסקים ראשונים, ולכן כרגע הפרסום באתר הוא חינמי לחלוטין.</p>
                    <p style="margin: 10px 0 0 0;">אני מזמין אותך להציע ללקוחות שלך להירשם לאתר.</p>
                </div>

                <h3 style="color: #0f766e;">מה יוצא לך מזה?</h3>
                
                <ul style="list-style-type: none; padding: 0;">
                    <li style="margin-bottom: 15px;">
                        <strong>🎁 שירות אקסטרה ללקוח:</strong><br>
                        אתה מעניק ללקוח שלך בונוס של פרסום דיגיטלי חינם, שירות שמוסיף לך נקודות זכות אצלו.
                    </li>
                    <li style="margin-bottom: 15px;">
                        <strong>📢 קרדיט בולט ומיתוג:</strong><br>
                        בכל דף עסק שיגיע דרכך, תופיע שורה בולטת: "מיתוג/פרסום ע"י: [שם המשרד שלך] + טלפון/קישור". זוהי חשיפה קבועה וממוקדת עבורך מול בעלי עסקים אחרים שנכנסים לאתר.
                    </li>
                </ul>

                <p>אשמח לשמוע ממך ולצרף את העסקים המובחרים שלך.</p>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="https://pirsum-hamonim.com" style="background-color: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">למעבר לאתר פרסום המונים</a>
                </div>

                <p style="color: #666; font-size: 14px; margin-top: 30px;">
                    בברכה,<br>
                    צוות 'פרסום המונים'
                </p>
                <p style="color: #0d9488; font-size: 14px; font-weight: bold; margin-top: 10px;">
                    נשמח לשמוע מכם! ניתן להשיב ישירות למייל זה.
                </p>
            </div>
        `;
    };

    const handleChange = (index, field, value) => {
        const newInvites = [...invites];
        newInvites[index][field] = value;
        setInvites(newInvites);
    };

    const addRow = () => {
        setInvites([...invites, { name: '', email: '' }]);
    };

    const removeRow = (index) => {
        if (invites.length > 1) {
            setInvites(invites.filter((_, i) => i !== index));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setResults([]);

        const validInvites = invites.filter(inv => inv.name.trim() && inv.email.trim());
        
        if (validInvites.length === 0) {
            setResults([{ success: false, message: 'לא הוזנו פרטים תקינים' }]);
            setIsLoading(false);
            return;
        }

        const newResults = [];

        for (const invite of validInvites) {
            try {
                await sendEmailViaResend({
                    to: invite.email,
                    subject: "הצעה לשיתוף פעולה (ללא עלות) – מיזם 'פרסום המונים'",
                    html: getDesignerInviteHtml(invite.name),
                    from_name: 'צוות פרסום המונים',
                    reply_to: 'info@pirsum-hamonim.com',
                    hide_automated_message: true
                });
                
                newResults.push({ 
                    success: true, 
                    message: `✅ נשלח בהצלחה ל-${invite.name} (${invite.email})` 
                });
            } catch (err) {
                console.error(`Failed to send to ${invite.email}:`, err);
                newResults.push({ 
                    success: false, 
                    message: `❌ שגיאה בשליחה ל-${invite.name} (${invite.email})` 
                });
            }
        }

        setResults(newResults);
        
        const allSuccess = newResults.every(r => r.success);
        if (allSuccess) {
            setInvites([{ name: '', email: '' }]);
        }
        
        setIsLoading(false);
    };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                <CardTitle className="flex items-center gap-3 text-slate-900">
                    <div className="bg-purple-50 p-2 rounded-lg border border-purple-100 shadow-sm">
                        <Palette className="w-5 h-5 text-purple-600" />
                    </div>
                    הצעת שת"פ לגרפיקאים/פרסומאים
                </CardTitle>
                <div className="flex items-center justify-between">
                    <CardDescription>
                        שליחת הצעה לשיתוף פעולה לגרפיקאים ומשרדי פרסום
                    </CardDescription>
                    <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setShowPreview(true)}
                        className="text-purple-600 border-purple-200 hover:bg-purple-50"
                    >
                        <Eye className="w-4 h-4 ml-2" />
                        תצוגה מקדימה
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-3">
                        <div className="grid grid-cols-12 gap-2 text-sm font-semibold text-gray-700">
                            <div className="col-span-5">שם מלא / שם העסק</div>
                            <div className="col-span-6">כתובת מייל</div>
                            <div className="col-span-1"></div>
                        </div>
                        
                        {invites.map((invite, index) => (
                            <div key={index} className="space-y-1">
                                <div className="grid grid-cols-12 gap-2 items-center">
                                    <Input
                                        placeholder="שם הגרפיקאי/ת..."
                                        value={invite.name}
                                        onChange={(e) => handleChange(index, 'name', e.target.value)}
                                        className="col-span-5"
                                        disabled={isLoading}
                                    />
                                    <div className="col-span-6">
                                        <Input
                                            type="email"
                                            placeholder="email@example.com"
                                            value={invite.email}
                                            onChange={(e) => handleChange(index, 'email', e.target.value)}
                                            style={{ direction: 'ltr', textAlign: 'left' }}
                                            disabled={isLoading}
                                        />
                                    </div>
                                    <div className="col-span-1 flex justify-center">
                                        {invites.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => removeRow(index)}
                                                disabled={isLoading}
                                            >
                                                <Trash2 className="w-4 h-4 text-red-500" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addRow}
                        disabled={isLoading}
                        className="w-full"
                    >
                        <Plus className="w-4 h-4 ml-2" />
                        הוסף שורה
                    </Button>
                    
                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-purple-900/10"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="animate-spin ml-2" />
                                שולח הצעות...
                            </>
                        ) : (
                            <>
                                <Send className="w-5 h-5 ml-2" />
                                שלח הצעות לשת"פ
                            </>
                        )}
                    </Button>
                    
                    {results.length > 0 && (
                        <div className="space-y-2 mt-4">
                            {results.map((result, index) => (
                                <div 
                                    key={index} 
                                    className={`p-3 rounded-lg flex items-center gap-2 ${
                                        result.success 
                                            ? 'bg-green-50 border border-green-200 text-green-800' 
                                            : 'bg-red-50 border border-red-200 text-red-800'
                                    }`}
                                >
                                    {result.success ? (
                                        <CheckCircle className="w-5 h-5 flex-shrink-0" />
                                    ) : (
                                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                    )}
                                    <span className="text-sm">{result.message}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </form>
            </CardContent>
            
            <Dialog open={showPreview} onOpenChange={setShowPreview}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>תצוגה מקדימה של המייל</DialogTitle>
                        <DialogDescription>
                            כך יראה המייל שישלח לגרפיקאים (השם יוחלף אוטומטית)
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-4 p-4 border rounded-lg bg-gray-50 overflow-hidden">
                        <div 
                            className="bg-white p-4 rounded shadow-sm"
                            dangerouslySetInnerHTML={{ __html: getDesignerInviteHtml('ישראל ישראלי') }} 
                        />
                    </div>
                </DialogContent>
            </Dialog>
        </Card>
    );
}