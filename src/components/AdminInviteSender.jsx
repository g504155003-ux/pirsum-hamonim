import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, Plus, Trash2, Send, CheckCircle, AlertCircle, Mail, History, ChevronDown, ChevronUp, Phone, Download, Ban, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export default function AdminInviteSender() {
    const [invites, setInvites] = useState([{ businessName: '', email: '', phone: '', alreadySent: false, isBlocked: false }]);
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState([]);
    const [sentInvites, setSentInvites] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadSentInvites();
    }, []);

    const loadSentInvites = async () => {
        const invitesList = await base44.entities.BusinessInvite.list('-sent_date');
        setSentInvites(invitesList || []);
    };

    const sendFollowUpEmail = async (invite) => {
        try {
            await sendEmailViaResend({
                to: invite.email,
                subject: `${invite.business_name} - פנייה מצוות פרסום המונים`,
                html: `
                    <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.8; max-width: 600px; margin: 0 auto; background: white; padding: 40px; border: 1px solid #e5e7eb; border-radius: 12px;">
                        <h2 style="color: #0f172a; margin-top: 0; border-bottom: 2px solid #0d9488; padding-bottom: 10px;">
                            שלום ${invite.business_name},
                        </h2>
                        
                        <p style="color: #4b5563; font-size: 16px; margin-top: 20px;">
                            שלחנו אליכם לאחרונה הזמנה להצטרף למיזם "פרסום המונים" ונראה שטרם הצטרפתם.
                        </p>
                        
                        <p style="color: #4b5563; font-size: 16px;">
                            כצוות המיזם, חשוב לנו להבין ולשפר, ולכן נשמח אם תוכלו לשתף אותנו:
                        </p>
                        
                        <ul style="color: #4b5563; font-size: 16px; padding-right: 25px; line-height: 1.8;">
                            <li style="margin-bottom: 10px;">מה הסיבה שטרם הצטרפתם?</li>
                            <li style="margin-bottom: 10px;">האם יש משהו שלא היה ברור לגבי המיזם?</li>
                            <li style="margin-bottom: 10px;">איך נוכל לעזור או להסיר חסמים?</li>
                        </ul>
                        
                        <p style="color: #4b5563; font-size: 16px;">
                            <strong>המשוב שלכם חשוב לנו מאוד ויעזור לנו לשפר את השירות ולסייע לעסקים נוספים.</strong>
                        </p>
                        
                        <div style="background: #f0fdfa; border: 2px solid #0d9488; border-radius: 12px; padding: 20px; margin: 25px 0;">
                            <h3 style="color: #0f766e; margin-top: 0; font-size: 18px;">💡 מהו פרסום המונים?</h3>
                            <p style="color: #115e59; font-size: 15px; line-height: 1.7; margin: 10px 0;">
                                פרסום המונים היא קהילה של עסקים חרדיים שמפרסמים אחד את השני. 
                                אתם שולחים פרסום ל-7 אנשי קשר בחודש, ובתמורה - העסק שלכם מוצג באתר ומקבל חשיפה רחבה.
                            </p>
                            <p style="color: #115e59; font-size: 15px; line-height: 1.7; margin: 10px 0;">
                                <strong>כך המיזם מקדם את העסק שלכם:</strong>
                            </p>
                            <ul style="color: #115e59; font-size: 14px; padding-right: 20px; margin: 10px 0;">
                                <li style="margin-bottom: 8px;">דף עסק מעוצב ומפורט באתר</li>
                                <li style="margin-bottom: 8px;">חשיפה לקהל היעד הרלוונטי</li>
                                <li style="margin-bottom: 8px;">אפשרות קבלת פניות ישירות מלקוחות</li>
                                <li style="margin-bottom: 8px;">עלות מינימלית (רק 13₪ לחודש לאחר 3 חודשים חינם)</li>
                            </ul>
                            <div style="text-align: center; margin-top: 15px;">
                                <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold; font-size: 16px;">
                                    הצטרפו עכשיו בחינם! 🚀
                                </a>
                            </div>
                        </div>
                        
                        <p style="color: #64748b; font-size: 15px; font-style: italic; background: #f8fafc; padding: 15px; border-right: 3px solid #0d9488; border-radius: 4px; margin: 20px 0;">
                            תודה מראש על כל תשובה שתסייע להצלחת המיזם ולשיפור השירות שלנו.
                        </p>
                        
                        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
                            <p style="color: #64748b; font-size: 14px; margin: 0;">
                                בברכה,<br>
                                <strong style="color: #0d9488;">צוות פרסום המונים</strong>
                            </p>
                            <p style="color: #94a3b8; font-size: 13px; margin-top: 10px;">
                                לפרטים נוספים: <a href="${window.location.origin}${createPageUrl("Home")}" style="color: #0d9488; text-decoration: none;">אתר פרסום המונים</a>
                            </p>
                        </div>
                    </div>
                `,
                from_name: 'צוות פרסום המונים'
            });
            
            // שמור תאריך שליחת המעקב
            await base44.entities.BusinessInvite.update(invite.id, {
                follow_up_sent_date: new Date().toISOString()
            });
            
            await loadSentInvites(); // רענן את ההיסטוריה
            alert(`✅ נשלח מייל מעקב ל-${invite.business_name} (${invite.email})`);
        } catch (error) {
            console.error('Failed to send follow-up email:', error);
            alert(`❌ שגיאה בשליחת מייל מעקב ל-${invite.email}`);
        }
    };

    const checkIfAlreadySent = (email) => {
        const invite = sentInvites.find(inv => inv.email.toLowerCase() === email.toLowerCase());
        return invite ? { sent: true, blocked: invite.is_blocked || false } : { sent: false, blocked: false };
    };

    const toggleBlockEmail = async (invite) => {
        try {
            await base44.entities.BusinessInvite.update(invite.id, {
                is_blocked: !invite.is_blocked
            });
            await loadSentInvites();
        } catch (error) {
            console.error('Failed to toggle block status:', error);
            alert('❌ שגיאה בעדכון סטטוס החסימה');
        }
    };

    const downloadAsCSV = () => {
        if (sentInvites.length === 0) return;
        
        const headers = ['שם העסק', 'כתובת מייל', 'טלפון', 'תאריך שליחה'];
        const rows = sentInvites.map(inv => [
            inv.business_name,
            inv.email,
            inv.phone || '',
            format(new Date(inv.sent_date), 'dd/MM/yyyy HH:mm', { locale: he })
        ]);
        
        const csvContent = '\uFEFF' + [headers, ...rows].map(row => row.join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `היסטוריית_הזמנות_${format(new Date(), 'dd-MM-yyyy')}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleChange = (index, field, value) => {
        const newInvites = [...invites];
        newInvites[index][field] = value;
        
        if (field === 'email') {
            const checkResult = checkIfAlreadySent(value);
            newInvites[index].alreadySent = checkResult.sent;
            newInvites[index].isBlocked = checkResult.blocked;
        }
        
        setInvites(newInvites);
    };

    const addRow = () => {
        setInvites([...invites, { businessName: '', email: '', phone: '', alreadySent: false, isBlocked: false }]);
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

        const validInvites = invites.filter(inv => inv.businessName.trim() && inv.email.trim() && !inv.isBlocked);
        
        const blockedInvites = invites.filter(inv => inv.isBlocked && inv.email.trim());
        
        if (validInvites.length === 0) {
            const msg = blockedInvites.length > 0 ? 'כל המיילים שהוזנו חסומים ולא ניתן לשלוח להם' : 'לא הוזנו פרטים תקינים';
            setResults([{ success: false, message: msg }]);
            setIsLoading(false);
            return;
        }

        const newResults = [];
        const unsubscribedInvites = [];

        for (const invite of validInvites) {
            try {
                const result = await sendEmailViaResend({
                    to: invite.email,
                    subject: `${invite.businessName} - הזמנה להצטרף לאתר פרסום עסקים ונותני שירות לציבור החרדי`,
                    html: `
                        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.8; max-width: 800px; margin: 0 auto; background: linear-gradient(to bottom, #f9fafb 0%, #f3f4f6 100%); padding: 40px 20px;">
                            <!-- תצוגת מסך מחשב -->
                            <div style="background: white; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.15); max-width: 700px; margin: 0 auto;">
                                <!-- הדר עם תמונה -->
                                <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 50px 30px; text-align: center; position: relative; border-bottom: 4px solid #14b8a6;">
                                    <div style="background: rgba(255,255,255,0.1); border-radius: 16px; padding: 30px 40px; display: inline-block; box-shadow: 0 8px 25px rgba(0,0,0,0.2); text-align: center; backdrop-filter: blur(10px);">
                                            <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68bc9c6dd094981d49282e0d/2d66c4ee2_-removebg-preview.png" alt="פרסום המונים" style="max-width: 400px; height: auto; display: block; margin: 0 auto;" />
                                            <p style="margin: 15px 0 0 0; font-size: 17px; color: white; font-weight: 600;">מאגר עסקים ונותני שירות למגזר החרדי</p>
                                        </div>
                                </div>
                                
                                <!-- תוכן המייל -->
                                <div style="background: white; padding: 40px 35px;">
                                    <h2 style="color: #1f2937; margin-top: 0; font-size: 24px;">שלום ${invite.businessName}! 👋</h2>
                                    
                                    <p style="color: #4b5563; font-size: 17px; line-height: 1.7;">
                                        אנחנו שמחים להזמין אתכם להצטרף ל<strong>"פרסום המונים"</strong> - אתר חדשני לפרסום עסקים ונותני שירות לציבור החרדי.
                                    </p>
                                    
                                    <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 16px; margin: 24px 0;">
                                        <p style="color: #92400e; font-size: 16px; margin: 0; font-weight: bold; text-align: center;">
                                            🎁 100 העסקים הראשונים מקבלים 3 חודשים חינם!
                                        </p>
                                    </div>
                                    
                                    <!-- מה תקבלו - החלק המודגש -->
                                    <div style="background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%); border: 3px solid #0d9488; border-radius: 20px; padding: 30px; margin: 30px 0; box-shadow: 0 8px 25px rgba(13, 148, 136, 0.15);">
                                        <h3 style="color: #0f766e; margin-top: 0; font-size: 24px; text-align: center; margin-bottom: 25px;">✨ מה תקבלו?</h3>
                                        <div style="color: #115e59; font-size: 16px; line-height: 2;">
                                            <div style="display: flex; align-items: start; margin-bottom: 15px; padding: 12px; background: white; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                                                <span style="font-size: 24px; margin-left: 15px; flex-shrink: 0;">🎨</span>
                                                <span><strong>דף עסק מעוצב באתר</strong> - פרופיל מקצועי המציג את העסק שלכם</span>
                                            </div>
                                            <div style="display: flex; align-items: start; margin-bottom: 15px; padding: 12px; background: white; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                                                <span style="font-size: 24px; margin-left: 15px; flex-shrink: 0;">🎯</span>
                                                <span><strong>חשיפה לקהל היעד שלכם</strong> - הגעה ממוקדת לציבור הרלוונטי</span>
                                            </div>
                                            <div style="display: flex; align-items: start; margin-bottom: 15px; padding: 12px; background: white; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                                                <span style="font-size: 24px; margin-left: 15px; flex-shrink: 0;">📧</span>
                                                <span><strong>אפשרות קבלת פניות מלקוחות</strong> - ממשק פשוט לתקשורת עם לקוחות</span>
                                            </div>
                                            <div style="display: flex; align-items: start; margin-bottom: 15px; padding: 12px; background: white; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                                                <span style="font-size: 24px; margin-left: 15px; flex-shrink: 0;">⭐</span>
                                                <span><strong>איסוף המלצות מלקוחות</strong> - בניית מוניטין דרך המלצות אמיתיות</span>
                                            </div>
                                            <div style="display: flex; align-items: start; padding: 12px; background: white; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                                                <span style="font-size: 24px; margin-left: 15px; flex-shrink: 0;">🔍</span>
                                                <span><strong>הופעה בחיפוש בגוגל</strong> - כשמחפשים את "${invite.businessName}" בגוגל, העסק שלכם יופיע כאתר מקצועי (יהיה זמין בתקופה הקרובה)</span>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- מה זה פרסום המונים -->
                                    <div style="background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%); border-radius: 20px; padding: 30px; margin: 30px 0; border: 3px solid #0d9488; box-shadow: 0 8px 25px rgba(13, 148, 136, 0.15);">
                                        <h3 style="color: #0f766e; margin-top: 0; font-size: 24px; text-align: center; margin-bottom: 20px;">🚀 מה זה „פרסום המונים"?</h3>
                                        <p style="color: #115e59; font-size: 17px; line-height: 1.8; text-align: center; margin: 0;">
                                            „פרסום המונים" הוא אתר לפרסום עסקים ונותני שירות לציבור החרדי, המבוסס על פרסום הדדי בין בעלי עסקים.<br>
                                            כל עסק שמצטרף – נהנה מחשיפה רחבה יותר, בזכות כך שכולם מפרסמים יחד אחד את השני.
                                        </p>
                                    </div>
                                    
                                    <!-- איך זה עובד -->
                                    <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 20px; padding: 30px; margin: 30px 0; box-shadow: 0 8px 25px rgba(15, 23, 42, 0.2); border-bottom: 4px solid #14b8a6;">
                                        <h3 style="color: white; margin-top: 0; font-size: 24px; text-align: center; margin-bottom: 25px;">💡 איך זה עובד?</h3>
                                        <div style="background: white; border-radius: 12px; padding: 20px;">
                                            <ul style="color: #334155; padding-right: 20px; margin: 0; font-size: 16px; line-height: 2; list-style: none;">
                                                <li style="margin-bottom: 15px; display: flex; align-items: start; gap: 12px;">
                                                    <span style="color: #0d9488; font-size: 20px; flex-shrink: 0; font-weight: bold;">●</span>
                                                    <span>אתם מפרסמים את העסק שלכם באתר „פרסום המונים".</span>
                                                </li>
                                                <li style="margin-bottom: 15px; display: flex; align-items: start; gap: 12px;">
                                                    <span style="color: #0d9488; font-size: 20px; flex-shrink: 0; font-weight: bold;">●</span>
                                                    <span>דרך מערכת האתר אתם שולחים פעם בחודש מייל פרסומי על העסק שלכם ועל המיזם ל־7 אנשי קשר.</span>
                                                </li>
                                                <li style="margin-bottom: 0; display: flex; align-items: start; gap: 12px;">
                                                    <span style="color: #0d9488; font-size: 20px; flex-shrink: 0; font-weight: bold;">●</span>
                                                    <span>כך נוצר מעגל מתמשך של בעלי עסקים שמפרסמים יחד זה את זה.</span>
                                                </li>
                                            </ul>
                                        </div>
                                        <div style="background: rgba(255,255,255,0.15); border-radius: 10px; padding: 18px; margin-top: 20px;">
                                            <p style="color: white; font-size: 15px; font-weight: bold; line-height: 1.8; margin: 0; text-align: center;">
                                                השיטה הזו מאפשרת להגיע לקהלים חדשים, בלי תקציבי פרסום גבוהים, ומחזקת את הקהילה העסקית ונותני השירות לציבור החרדי.
                                            </p>
                                        </div>
                                    </div>
                                    
                                    <!-- כפתור הצטרפות -->
                                    <div style="text-align: center; margin: 35px 0;">
                                        <a href="${window.location.origin}${createPageUrl("Dashboard")}" style="background: #0d9488; color: white; padding: 20px 50px; text-decoration: none; border-radius: 15px; display: inline-block; font-weight: 800; font-size: 20px; box-shadow: 0 8px 25px rgba(13, 148, 136, 0.4); transition: all 0.3s;">
                                            הצטרפו עכשיו בחינם! 🎉
                                        </a>
                                    </div>
                                    
                                    <!-- כפתור צפייה בעסקים -->
                                    <div style="text-align: center; margin: 25px 0;">
                                        <a href="${window.location.origin}${createPageUrl("Home")}" style="background: #f1f5f9; border: 2px solid #0f172a; color: #0f172a; padding: 15px 35px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 16px; box-shadow: 0 4px 15px rgba(15, 23, 42, 0.1);">
                                            👀 לחצו כאן לצפייה בעסקים שכבר הצטרפו
                                        </a>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- טקסט סיום מודגש -->
                            <div style="text-align: center; margin-top: 40px;">
                                <h2 style="color: #1f2937; font-size: 28px; font-weight: bold; margin: 0; text-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                                    הצטרפו לקהילת העסקים ונותני השירות לציבור החרדי
                                </h2>
                            </div>
                            
                            <!-- פוטר -->
                            <div style="text-align: center; margin-top: 30px;">
                                <p style="color: #9ca3af; font-size: 13px; margin: 0;">
                                    פרסום המונים - מאגר עסקים ונותני שירות למגזר החרדי<br>
                                    <a href="${window.location.origin}${createPageUrl("About")}" style="color: #0d9488; text-decoration: none;">קראו עוד</a> | 
                                    <a href="${window.location.origin}${createPageUrl("Contact")}" style="color: #0d9488; text-decoration: none;">צרו קשר</a>
                                </p>
                            </div>
                        </div>
                    `,
                    from_name: 'פרסום המונים'
                });

                // בדיקה אם המייל ביטל הרשמה
                if (result?.data?.status === 'unsubscribed') {
                    unsubscribedInvites.push(invite);
                    newResults.push({ 
                        success: false, 
                        message: `⚠️ ${invite.businessName} (${invite.email}) - ביטל הרשמה, המייל לא נשלח` 
                    });
                    continue;
                }

                // שמור בהיסטוריה רק אם המייל נשלח בהצלחה
                await base44.entities.BusinessInvite.create({
                    business_name: invite.businessName,
                    email: invite.email,
                    phone: invite.phone || '',
                    sent_date: new Date().toISOString()
                });
                
                newResults.push({ 
                    success: true, 
                    message: `✅ נשלח בהצלחה ל-${invite.businessName} (${invite.email})` 
                });
            } catch (err) {
                console.error(`Failed to send to ${invite.email}:`, err);
                newResults.push({ 
                    success: false, 
                    message: `❌ שגיאה בשליחה ל-${invite.businessName} (${invite.email})` 
                });
            }
        }

        setResults(newResults);
        
        // הוסף הודעות על מיילים חסומים שדולגו
        blockedInvites.forEach(inv => {
            newResults.push({
                success: false,
                message: `🚫 ${inv.businessName} (${inv.email}) - מייל חסום, לא נשלח`
            });
        });
        
        setResults(newResults);
        
        // נקה את הטופס אם כל השליחות הצליחו
        const allSuccess = newResults.every(r => r.success);
        if (allSuccess) {
            setInvites([{ businessName: '', email: '', phone: '', alreadySent: false, isBlocked: false }]);
        }
        
        // רענן את ההיסטוריה
        await loadSentInvites();
        
        setIsLoading(false);
    };

    return (
        <Card>
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                <CardTitle className="flex items-center gap-3 text-slate-900">
                    <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm">
                        <Mail className="w-5 h-5 text-teal-600" />
                    </div>
                    שליחת הזמנות לעסקים
                </CardTitle>
                <CardDescription>
                    שלח הזמנות מעוצבות לעסקים ונותני שירות להצטרף לפרסום המונים
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-3">
                        <div className="grid grid-cols-12 gap-2 text-sm font-semibold text-gray-700">
                            <div className="col-span-4">שם העסק</div>
                            <div className="col-span-4">כתובת מייל</div>
                            <div className="col-span-3">טלפון (לבירורים)</div>
                            <div className="col-span-1"></div>
                        </div>
                        
                        {invites.map((invite, index) => (
                            <div key={index} className="space-y-1">
                                <div className="grid grid-cols-12 gap-2 items-center">
                                    <Input
                                        placeholder="שם העסק..."
                                        value={invite.businessName}
                                        onChange={(e) => handleChange(index, 'businessName', e.target.value)}
                                        className="col-span-4"
                                        disabled={isLoading}
                                    />
                                    <div className="col-span-4 relative">
                                        <Input
                                            type="email"
                                            placeholder="email@example.com"
                                            value={invite.email}
                                            onChange={(e) => handleChange(index, 'email', e.target.value)}
                                            className={`${invite.isBlocked ? 'border-red-500 bg-red-50' : invite.alreadySent ? 'border-orange-400 bg-orange-50' : ''}`}
                                            style={{ direction: 'ltr', textAlign: 'left' }}
                                            disabled={isLoading}
                                        />
                                    </div>
                                    <Input
                                        type="tel"
                                        placeholder="050-1234567"
                                        value={invite.phone}
                                        onChange={(e) => handleChange(index, 'phone', e.target.value)}
                                        className="col-span-3"
                                        style={{ direction: 'ltr', textAlign: 'left' }}
                                        disabled={isLoading}
                                    />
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
                                {invite.isBlocked ? (
                                    <p className="text-red-600 text-xs flex items-center gap-1 font-semibold">
                                        <Ban className="w-3 h-3" />
                                        מייל זה חסום - לא ניתן לשלוח הזמנה
                                    </p>
                                ) : invite.alreadySent ? (
                                    <p className="text-orange-600 text-xs flex items-center gap-1">
                                        <AlertCircle className="w-3 h-3" />
                                        כתובת זו כבר קיבלה הזמנה בעבר
                                    </p>
                                ) : null}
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
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl shadow-lg shadow-slate-900/10"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="animate-spin ml-2" />
                                שולח הזמנות...
                            </>
                        ) : (
                            <>
                                <Send className="w-5 h-5 ml-2" />
                                שלח הזמנות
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

                {/* היסטוריית שליחות */}
                <div className="mt-6 border-t pt-4">
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            onClick={() => setShowHistory(!showHistory)}
                            className="flex-1 flex items-center justify-between"
                        >
                            <div className="flex items-center gap-2">
                                <History className="w-5 h-5" />
                                <span>היסטוריית הזמנות ({sentInvites.length})</span>
                            </div>
                            {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </Button>
                        {sentInvites.length > 0 && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={downloadAsCSV}
                                className="flex items-center gap-1"
                            >
                                <Download className="w-4 h-4" />
                                הורד כ-Excel
                            </Button>
                        )}
                    </div>
                    
                    {showHistory && (
                        <div className="mt-4 space-y-3">
                            {/* שורת חיפוש */}
                            <div className="relative">
                                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <Input
                                    placeholder="חיפוש לפי שם עסק, מייל או טלפון..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pr-10"
                                />
                            </div>
                            
                            <div className="space-y-2 max-h-64 overflow-y-auto">
                                {sentInvites.length === 0 ? (
                                    <p className="text-gray-500 text-center text-sm py-4">אין הזמנות שנשלחו עדיין</p>
                                ) : (
                                    sentInvites
                                        .filter(inv => {
                                            if (!searchTerm.trim()) return true;
                                            const search = searchTerm.toLowerCase();
                                            return inv.business_name.toLowerCase().includes(search) ||
                                                   inv.email.toLowerCase().includes(search) ||
                                                   (inv.phone && inv.phone.includes(search));
                                        })
                                        .map((inv, index) => (
                                    <div key={index} className={`flex justify-between items-center gap-3 p-3 rounded-lg ${inv.is_blocked ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
                                        <div className="flex items-start gap-3 flex-1">
                                            <div className="pt-1">
                                                <Checkbox
                                                    checked={inv.is_blocked || false}
                                                    onCheckedChange={() => toggleBlockEmail(inv)}
                                                    className={inv.is_blocked ? 'border-red-500' : ''}
                                                />
                                            </div>
                                            <div className="flex-1">
                                                <p className={`font-medium ${inv.is_blocked ? 'text-red-800 line-through' : 'text-gray-800'}`}>
                                                    {inv.business_name}
                                                    {inv.is_blocked && <span className="text-red-600 text-xs mr-2">🚫 חסום</span>}
                                                </p>
                                                <p className={`text-sm ${inv.is_blocked ? 'text-red-600' : 'text-gray-500'}`} style={{ direction: 'ltr', textAlign: 'left' }}>{inv.email}</p>
                                                {inv.phone && (
                                                    <p className={`text-sm flex items-center gap-1 mt-1 ${inv.is_blocked ? 'text-red-600' : 'text-purple-600'}`}>
                                                        <Phone className="w-3 h-3" />
                                                        <span style={{ direction: 'ltr' }}>{inv.phone}</span>
                                                    </p>
                                                )}
                                                {inv.follow_up_sent_date && (
                                                    <p className={`text-xs mt-1 ${inv.is_blocked ? 'text-red-600' : 'text-blue-600'}`}>
                                                        ✉️ מייל מעקב נשלח: {format(new Date(inv.follow_up_sent_date), 'd MMM yyyy', { locale: he })}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <Badge variant="outline" className="text-xs">
                                                {format(new Date(inv.sent_date), 'd MMM yyyy', { locale: he })}
                                            </Badge>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => sendFollowUpEmail(inv)}
                                                disabled={inv.is_blocked}
                                                className={inv.is_blocked ? 'border-gray-300 text-gray-400 cursor-not-allowed' : 'border-blue-300 text-blue-700 hover:bg-blue-50'}
                                            >
                                                <Mail className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                        ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}