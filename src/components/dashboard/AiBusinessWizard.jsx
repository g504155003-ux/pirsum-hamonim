import React, { useState, useRef, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Bot, Send, User, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAdminNotificationEmails } from '@/lib/adminRecipients';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';

const MAX_DESC_WORDS = 10;

export default function AiBusinessWizard({ onComplete, onCancel }) {
    const [messages, setMessages] = useState([
        { role: 'assistant', content: 'שלום! אני העוזר החכם של פרסום המונים. אשמח לעזור לך להוסיף את העסק שלך במהירות ובקלות. איך קוראים לעסק שלך?' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [businessData, setBusinessData] = useState({});
    const [descriptionOptions, setDescriptionOptions] = useState([]);
    const [isComplete, setIsComplete] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async (manualInput = null) => {
        const textToSend = typeof manualInput === 'string' ? manualInput : input;
        if (!textToSend?.trim()) return;

        const userMessage = { role: 'user', content: textToSend };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            // Send history + current data to backend
            // History excluding the just added user message for the API call? No, include it.
            // But 'setMessages' is async. So use local var.
            const newHistory = [...messages, userMessage];

            const { data } = await base44.functions.invoke('businessOnboardingAgent', {
                history: newHistory,
                currentData: businessData
            });

            // Parse response (it comes as extracted_data, message, is_complete)
            // Note: invoke returns { data, logs... }. The function returns Response.json(llmResponse). 
            // So data IS the llmResponse object directly (assuming InvokeLLM returns the dict).
            
            // Check if data needs parsing (sometimes InvokeLLM returns string if schema fail, but here we forced schema)
            const result = typeof data === 'string' ? JSON.parse(data) : data;

            if (result.extracted_data) {
                setBusinessData(prev => ({ ...prev, ...result.extracted_data }));
            }

            setMessages(prev => [...prev, { role: 'assistant', content: result.message }]);
            
            if (result.description_options && result.description_options.length > 0) {
                setDescriptionOptions(result.description_options);
            }

            if (result.is_complete) {
                setIsComplete(true);
            }

        } catch (error) {
            console.error("Agent error:", error);
            setMessages(prev => [...prev, { role: 'assistant', content: 'סליחה, נתקלתי בבעיה. אנא נסה שוב.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateBusiness = async () => {
        try {
            setIsLoading(true);

            // 🔒 הגבלת תיאור קצר ל-10 מילים — זהה למנגנון ב-BusinessForm
            const descWords = (businessData.description || '').trim().split(/\s+/).filter(Boolean);
            const truncatedDescription = descWords.length > MAX_DESC_WORDS
                ? descWords.slice(0, MAX_DESC_WORDS).join(' ')
                : businessData.description;

            const createdBusiness = await base44.entities.Business.create({
                name: businessData.name,
                description: truncatedDescription,
                main_category: businessData.main_category,
                categories: [businessData.main_category],
                addresses: [{ city: businessData.city, address: businessData.city }],
                locations: [businessData.city],
                phone_numbers: [{ number: businessData.phone, has_whatsapp: false }],
                is_active: false,
                current_month_start_date: null // Pending state
            });

            // ניקוי טיוטות שנפתחו באותו שם בטופס הרגיל
            base44.functions.invoke('deleteOwnDraft', { keepBusinessId: createdBusiness.id })
                .catch(err => console.error('Failed to clean duplicate drafts:', err));

            // 📧 שליחת הודעה למנהל על עסק חדש שממתין לאישור
            try {
                const currentUser = await base44.auth.me().catch(() => null);
                const ownerName = currentUser?.full_name || 'משתמש';
                const ownerEmail = currentUser?.email || 'לא ידוע';

                const notifyBody = `<div dir="rtl">
                    <h3>עסק חדש ממתין לאישור (נוצר דרך אשף ה-AI)</h3>
                    <p><strong>שם העסק:</strong> ${businessData.name}</p>
                    <p><strong>קטגוריה:</strong> ${businessData.main_category || 'לא צוין'}</p>
                    <p><strong>עיר:</strong> ${businessData.city || 'לא צוין'}</p>
                    <p><strong>תיאור:</strong> ${truncatedDescription}</p>
                    <p><strong>נוצר על ידי:</strong> ${ownerName} (${ownerEmail})</p>
                    <p style="color: #d97706; font-weight: bold;">⏳ העסק ממתין לאישור המנהל.</p>
                </div>`;

                const adminEmailsList = await getAdminNotificationEmails();
                for (const adminEmail of adminEmailsList) {
                    await sendEmailViaResend({
                        to: adminEmail,
                        subject: `🔔 עסק חדש ממתין לאישור (AI): ${businessData.name}`,
                        html: notifyBody,
                        from_name: 'מערכת פרסום המונים',
                        raw_html: true
                    }).catch(err => console.error(`Failed to notify ${adminEmail}:`, err));
                }
            } catch (notifyErr) {
                console.error('Failed to send admin notification:', notifyErr);
            }

            onComplete();
        } catch (error) {
            console.error("Create error:", error);
            alert("שגיאה ביצירת העסק");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-[400px] max-h-[80vh] bg-slate-50 rounded-xl overflow-hidden shadow-2xl border border-slate-200">
            {/* Header */}
            <div className="bg-slate-900 p-4 flex items-center justify-between text-white shrink-0">
                <div className="flex items-center gap-3">
                    <div className="bg-teal-500 p-2 rounded-full">
                        <Bot className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h3 className="font-bold text-lg">אשף הוספת עסק</h3>
                        <p className="text-xs text-slate-300">אני כאן כדי לעזור לך להקים את העסק שלב אחר שלב</p>
                    </div>
                </div>
                <Button variant="ghost" size="sm" onClick={onCancel} className="text-slate-300 hover:text-white">
                    סגור
                </Button>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, idx) => (
                    <motion.div 
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                    >
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            msg.role === 'user' ? 'bg-slate-200' : 'bg-teal-100'
                        }`}>
                            {msg.role === 'user' ? <User className="w-5 h-5 text-slate-600" /> : <Sparkles className="w-5 h-5 text-teal-600" />}
                        </div>
                        <div className={`max-w-[80%] p-3 rounded-2xl ${
                            msg.role === 'user' 
                                ? 'bg-slate-800 text-white rounded-tr-none' 
                                : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                        }`}>
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        </div>
                    </motion.div>
                ))}
                {isLoading && (
                    <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center shrink-0">
                            <Bot className="w-5 h-5 text-teal-600" />
                        </div>
                        <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                            <span className="text-xs text-slate-400">חושב...</span>
                        </div>
                    </div>
                )}
                {descriptionOptions.length > 0 && (
                    <div className="flex flex-col gap-2 ml-11 mr-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <p className="text-xs text-slate-500 font-medium mr-1">אפשרויות מוצעות:</p>
                        {descriptionOptions.map((option, idx) => (
                            <button
                                key={idx}
                                onClick={() => handleSend(option)}
                                className="bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-200 p-3 rounded-xl text-right text-sm text-slate-700 hover:text-teal-800 transition-all shadow-sm hover:shadow text-right"
                            >
                                {option}
                            </button>
                        ))}
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Collected Data Preview (Optional, helpful for trust) */}
            {Object.keys(businessData).length > 0 && !isComplete && (
                <div className="bg-white border-t border-slate-100 p-2 px-4 flex gap-2 overflow-x-auto text-xs shrink-0">
                    {businessData.name && <span className="bg-slate-100 px-2 py-1 rounded border">🏢 {businessData.name}</span>}
                    {businessData.main_category && <span className="bg-slate-100 px-2 py-1 rounded border">🏷️ {businessData.main_category}</span>}
                    {businessData.city && <span className="bg-slate-100 px-2 py-1 rounded border">📍 {businessData.city}</span>}
                </div>
            )}

            {/* Input / Action Area */}
            <div className="p-4 bg-white border-t border-slate-200 shrink-0">
                {isComplete ? (
                    <div className="space-y-3">
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                            <div>
                                <h4 className="font-bold text-green-800">הפרטים מוכנים!</h4>
                                <p className="text-sm text-green-700">אספנו את כל המידע הדרוש. האם ליצור את העסק?</p>
                                <div className="mt-2 text-xs text-green-800 opacity-80 grid grid-cols-2 gap-x-4 gap-y-1">
                                    <span>שם: {businessData.name}</span>
                                    <span>קטגוריה: {businessData.main_category}</span>
                                    <span>עיר: {businessData.city}</span>
                                    <span>טלפון: {businessData.phone}</span>
                                </div>
                            </div>
                        </div>
                        <Button onClick={handleCreateBusiness} className="w-full bg-teal-600 hover:bg-teal-700 text-white h-12 text-lg font-bold shadow-lg shadow-teal-600/20">
                            🚀 צור עסק עכשיו
                        </Button>
                    </div>
                ) : (
                    <div className="flex gap-2">
                        <Input 
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="הקלד תשובה..."
                            className="flex-1"
                            autoFocus
                        />
                        <Button onClick={handleSend} disabled={isLoading || !input.trim()} className="bg-slate-900 text-white">
                            <Send className="w-4 h-4" />
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}