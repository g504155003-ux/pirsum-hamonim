import React, { useState, useRef, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Bot, Send, Loader2, Plus, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { motion } from 'framer-motion';
import ChatMessage from '@/components/service-finder/ChatMessage';
import MicButton from '@/components/service-finder/MicButton';
import { groupMessagesWithBusinesses } from '@/components/service-finder/businessToolResults';
import { hasFinalAnswer } from '@/components/service-finder/resultPresentation';
import useCompleteToolResults from '@/components/service-finder/useCompleteToolResults';

// מסך מוצא השירותים — צ'אט עם סוכן החיפוש
const AGENT_NAME = 'ServiceFinderAgent';
const STORAGE_KEY = 'service_finder_conversation_id';

const SUGGESTIONS = [
    'קייטרינג לאירוע בירושלים',
    'רואה חשבון בבני ברק',
    'צלם לחתונה',
    'שיפוצים באשדוד',
    'מעצבת פאות',
];

export default function ServiceFinder() {
    const [conversation, setConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const [error, setError] = useState('');
    const scrollRef = useRef(null);
    const conversationRef = useRef(null);
    const unsubscribeRef = useRef(null);
    const awaitingAnswerRef = useRef(false);
    const expectedUserCountRef = useRef(0);
    const { messages: completeMessages, isLoadingResults, resultsError, retryResults } = useCompleteToolResults(conversation?.id, messages);
    const isBusy = isThinking || isLoadingResults;

    const attachConversation = useCallback((conv) => {
        if (unsubscribeRef.current) {
            unsubscribeRef.current();
            unsubscribeRef.current = null;
        }
        conversationRef.current = conv;
        setConversation(conv);
        setMessages(conv.messages || []);
        unsubscribeRef.current = base44.agents.subscribeToConversation(conv.id, (data) => {
            if (conversationRef.current?.id !== conv.id) return;
            const list = data.messages || [];
            conversationRef.current = data;
            setConversation(data);
            setMessages(list);
            // Ignore intermediate tool messages and replies from the preceding turn.
            if (awaitingAnswerRef.current && hasFinalAnswer(list, expectedUserCountRef.current)) {
                awaitingAnswerRef.current = false;
                setIsThinking(false);
            }
        });
    }, []);

    const createConversation = useCallback(async () => {
        const conv = await base44.agents.createConversation({
            agent_name: AGENT_NAME,
            metadata: { name: 'חיפוש שירותים', description: 'שיחת חיפוש בעלי מקצוע' },
        });
        localStorage.setItem(STORAGE_KEY, conv.id);
        attachConversation(conv);
        return conv;
    }, [attachConversation]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const savedId = localStorage.getItem(STORAGE_KEY);
                const saved = savedId
                    ? await base44.agents.getConversation(savedId).catch(() => null)
                    : null;
                if (cancelled) return;
                if (saved) attachConversation(saved);
                else await createConversation();
            } catch {
                if (!cancelled) setError('לא הצלחנו לפתוח שיחה. נסה לרענן את העמוד.');
            }
        })();
        return () => {
            cancelled = true;
            if (unsubscribeRef.current) unsubscribeRef.current();
        };
    }, [attachConversation, createConversation]);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isThinking]);

    const sendMessage = async (text) => {
        const content = (text ?? input).trim();
        if (!content || isBusy || awaitingAnswerRef.current) return;

        let conv = conversationRef.current;
        if (!conv) {
            try {
                conv = await createConversation();
            } catch {
                setError('לא הצלחנו לפתוח שיחה. נסה לרענן את העמוד.');
                return;
            }
        }

        setError('');
        setInput('');
        setIsThinking(true);
        expectedUserCountRef.current = (conv.messages || []).filter((message) => message.role === 'user').length + 1;
        awaitingAnswerRef.current = true;
        setMessages((prev) => [...prev, { role: 'user', content }]);

        try {
            await base44.agents.addMessage(conv, { role: 'user', content });
        } catch {
            awaitingAnswerRef.current = false;
            setIsThinking(false);
            setError('שליחת ההודעה נכשלה. נסה שוב.');
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const startNewChat = async () => {
        setError('');
        setIsThinking(false);
        awaitingAnswerRef.current = false;
        try {
            await createConversation();
        } catch {
            setError('לא הצלחנו לפתוח שיחה חדשה. נסה שוב.');
        }
    };

    const hasConversation = messages.length > 0;
    // מסתירים רשומות של קריאות לכלים והודעות עוזר ריקות,
    // ומצרפים את העסקים שנמצאו לתשובת הסוכן כדי להציגם ככרטיסיות
    const visibleMessages = groupMessagesWithBusinesses(completeMessages);

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-6 flex flex-col gap-4" dir="rtl">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="inline-flex items-center justify-center p-3 bg-teal-100 rounded-full">
                        <Bot className="w-7 h-7 text-teal-600" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">מוצא השירותים</h1>
                        <p className="text-slate-500 text-sm">מחפש בעל מקצוע ומעיין בפרופילים מקצועיים</p>
                    </div>
                </div>
                <Button variant="outline" size="sm" onClick={startNewChat} className="gap-1.5 text-xs">
                    <Plus className="w-3.5 h-3.5" />
                    שיחה חדשה
                </Button>
            </div>

            {(error || resultsError) && (
                <div role="alert" className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error || resultsError}
                    {!error && resultsError && <Button variant="link" size="sm" onClick={() => retryResults()}>נסה שוב</Button>}
                </div>
            )}

            {!hasConversation && (
                <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                        <button
                            key={suggestion}
                            onClick={() => sendMessage(suggestion)}
                            className="text-sm bg-white border border-slate-200 hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50 px-3 py-1.5 rounded-full transition-colors text-slate-600"
                        >
                            {suggestion}
                        </button>
                    ))}
                </div>
            )}

            <Card className="flex flex-col overflow-hidden shadow-lg border-slate-200 bg-white/50 backdrop-blur-sm">
                <div className="p-4 md:p-6 overflow-y-auto" style={{ minHeight: '260px', maxHeight: '65vh' }}>
                    {!hasConversation && !isBusy ? (
                        <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-10">
                            <div className="w-14 h-14 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center">
                                <Bot className="w-7 h-7 text-teal-600" />
                            </div>
                            <p className="font-bold text-slate-800">ספר לי איזה שירות אתה מחפש</p>
                            <p className="text-sm text-slate-500 max-w-sm">
                                למשל: "קייטרינג לשמחות בירושלים" או "מעצבת פאות". אפשר גם לשאול על עסק מסוים ולקבל את הפרופיל המלא שלו.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {visibleMessages.map(({ message, businessIds, offerEmail }, idx) => (
                                <motion.div
                                    key={`${message.id || idx}-${idx}`}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                >
                                    <ChatMessage message={message} businessIds={businessIds} offerEmail={offerEmail} />
                                </motion.div>
                            ))}

                            {isBusy && (
                                <div className="flex gap-3">
                                    <div className="w-9 h-9 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center flex-shrink-0">
                                        <Bot className="w-5 h-5 text-teal-600" />
                                    </div>
                                    <div className="bg-white border border-slate-100 rounded-2xl px-3.5 py-3 flex items-center gap-2">
                                        <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                                        <span className="text-sm text-slate-500">מחפש עסקים מתאימים...</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                    <div ref={scrollRef} />
                </div>

                <div className="p-3 bg-slate-50 border-t border-slate-200">
                    <div className="flex gap-2 relative">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="איזה שירות או בעל מקצוע אתה מחפש?"
                            className="bg-white pl-24 h-11 text-base shadow-sm"
                            disabled={isBusy || !conversation}
                        />
                        <MicButton
                            className="absolute left-11 top-1 w-9 h-9"
                            disabled={isBusy || !conversation}
                            onTranscribed={(text) => sendMessage(text)}
                            onError={setError}
                        />
                        <Button
                            onClick={() => sendMessage()}
                            disabled={isBusy || !input.trim() || !conversation}
                            className="absolute left-1 top-1 bottom-1 w-9 h-9 p-0 rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
                        >
                            {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 rtl:rotate-180" />}
                        </Button>
                    </div>
                </div>
            </Card>
        </div>
    );
}