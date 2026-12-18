import React, { useState, useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Bot, Send, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { motion } from 'framer-motion';
import ChatMessage from '@/components/service-finder/ChatMessage';
import MicButton from '@/components/service-finder/MicButton';
import { groupMessagesWithBusinesses } from '@/components/service-finder/businessToolResults';
import { hasFinalAnswer } from '@/components/service-finder/resultPresentation';
import useCompleteToolResults from '@/components/service-finder/useCompleteToolResults';
import useBusinessResults from '@/components/service-finder/useBusinessResults';
import { buildSeedContext, findSeed, isFollowUp, loadSearches, saveSearches } from '@/components/service-finder/heroSeed';

import { findBusinesses, searchKey, completeSearch } from '@/components/service-finder/findBusinesses';
import { refine, isRefinement, compareOrDiscuss } from '@/components/service-finder/searchContext';
import { useQueryClient } from '@tanstack/react-query';

const AGENT_NAME = 'ServiceFinderAgent';
export const CHAT_STORAGE_KEY = 'service_finder_conversation_id';
const STORAGE_KEY = CHAT_STORAGE_KEY;

const SUGGESTIONS = [
    'קייטרינג לאירוע בירושלים',
    'רואה חשבון בבני ברק',
    'צלם לחתונה',
    'שיפוצים באשדוד',
    'מעצבת פאות',
];

// ליבת הצ'אט של מוצא השירותים — משמשת גם בעמוד וגם בחלון הצד
const ServiceFinderChat = forwardRef(function ServiceFinderChat({ compact = false, initialQuery = '', initialIds, onInitialQuerySent }, ref) {
    const [conversation, setConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const [error, setError] = useState('');
    const [searching, setSearching] = useState('');
    const searchingRef = useRef(false);
    const { isAuthenticated } = useAuth();
    const queryClient = useQueryClient();
    const scrollRef = useRef(null);
    const conversationRef = useRef(null);
    const unsubscribeRef = useRef(null);
    const awaitingAnswerRef = useRef(false);
    const expectedUserCountRef = useRef(0);
    // results already found by the home search are shown as they are, without asking the agent again
    const [handedSeed] = useState(() => {
        if (!initialQuery || !initialIds?.length) return null;
        const cached = queryClient.getQueryData(searchKey(initialQuery));
        return { query: initialQuery, ids: initialIds, ...cached };
    });
    const [storedSearches, setStoredSearches] = useState(() => (handedSeed ? [{ ...handedSeed, after: 0 }] : []));
    const initialQueryRef = useRef(handedSeed ? '' : initialQuery);
    const firstSeed = storedSearches.length ? null : findSeed(messages);
    const searches = firstSeed ? [{ ...firstSeed, after: 0 }] : storedSearches;
    const lastSearch = searches[searches.length - 1];
    const { data: lastBusinesses } = useBusinessResults(lastSearch?.ids || []);
    const { messages: completeMessages, isLoadingResults, resultsError, retryResults } = useCompleteToolResults(conversation?.id, messages);
    const isBusy = isThinking || isLoadingResults || Boolean(searching);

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
                // a request handed in from outside starts a fresh conversation
                const savedId = handedSeed || initialQueryRef.current ? null : localStorage.getItem(STORAGE_KEY);
                const saved = savedId
                    ? await base44.agents.getConversation(savedId).catch(() => null)
                    : null;
                if (cancelled) return;
                if (saved) {
                    attachConversation(saved);
                    setStoredSearches(loadSearches(saved.id));
                } else {
                    const created = await createConversation();
                    if (handedSeed && !cancelled) {
                        saveSearches(created.id, [{ ...handedSeed, after: 0 }]);
                        onInitialQuerySent?.();
                    }
                }
            } catch {
                if (!cancelled) setError('לא הצלחנו לפתוח שיחה. נסה לרענן את העמוד.');
            }
        })();
        return () => {
            cancelled = true;
            if (unsubscribeRef.current) unsubscribeRef.current();
        };
    }, [attachConversation, createConversation]);

    // גיבוי לעדכון החי: אם הוא לא מגיע, מושכים את התשובה מהשרת
    useEffect(() => {
        const id = conversation?.id;
        if (!isThinking || !id) return undefined;
        let cancelled = false;
        const timer = setInterval(async () => {
            const data = await base44.agents.getConversation(id).catch(() => null);
            if (cancelled || !data || !awaitingAnswerRef.current || conversationRef.current?.id !== id) return;
            const list = data.messages || [];
            if (!hasFinalAnswer(list, expectedUserCountRef.current)) return;
            awaitingAnswerRef.current = false;
            conversationRef.current = data;
            setConversation(data);
            setMessages(list);
            setIsThinking(false);
        }, 3000);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [isThinking, conversation?.id]);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isThinking, searching, storedSearches.length]);

    useEffect(() => {
        const id = conversation?.id;
        if (!id || !storedSearches.length) return;
        saveSearches(id, storedSearches);
        let active = true;
        for (const entry of storedSearches) {
            if (!entry.pending) continue;
            completeSearch(queryClient, entry.query, entry).then((finished) => {
                if (!active || conversationRef.current?.id !== id) return;
                setStoredSearches(old => old.map(s => s === entry ? {...s, ...finished} : s));
            });
        }
        return () => { active = false; };
    }, [conversation?.id, storedSearches, queryClient]);

    // returns true when there is nothing left to ask the agent
    const searchDirectly = async (query, conversationId, userCount) => {
        try {
            const narrowing = !!lastSearch && isRefinement(query);
            const answerToQuestion = lastSearch?.clarification && !lastSearch.ids?.length;
            const newRequest = /(?:מחפש|צריך|צריכ|תמצא|תמצאי|איך מחלקים|איפה מוכר|איפה שוכר|מי יכול|רוצה לקנות|אני רוצה)/.test(query);
            if (!narrowing && !newRequest && (compareOrDiscuss(query) || ((lastSearch || userCount) && isFollowUp(query, lastBusinesses)))) return false;
            const term = answerToQuestion && !narrowing && !newRequest
                ? lastSearch.query + ' — הבהרה: ' + query
                : refine(lastSearch?.query, query);
            if (term.length > 500) {
                setError('הבקשה ארוכה מדי. אפשר לקצר אותה או לפתוח שיחה חדשה.');
                setInput(query);
                return true;
            }
            const result = await queryClient.fetchQuery({
                queryKey: searchKey(term),
                queryFn: () => findBusinesses(term),
                staleTime: 60000,
                retry: false,
            });
            if (conversationRef.current?.id !== conversationId) return true;
            setStoredSearches(old => [...(old.length ? old : searches), { ...result, query: term, display: query, after: userCount }]);
            return true;
        } catch {
            if (conversationRef.current?.id === conversationId) {
                setInput(query);
                setError('החיפוש לא הושלם. אפשר לנסות שוב.');
            }
            return true;
        }
    };

    const sendMessage = async (text) => {
        const content = (text ?? input).trim();
        if (!content || isBusy || awaitingAnswerRef.current || searchingRef.current) return;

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
        const userCount = (conv.messages || []).filter((message) => message.role === 'user').length;

        // Share retrieval for guests and members. Conversation and actions stay with the agent.
        {
            searchingRef.current = true;
            setSearching(content);
            const found = await searchDirectly(content, conv.id, userCount);
            searchingRef.current = false;
            setSearching('');
            if (found || conversationRef.current?.id !== conv.id) return;
        }

        setIsThinking(true);
        expectedUserCountRef.current = userCount + 1;
        awaitingAnswerRef.current = true;
        // the first message after a search tells the agent what is already on screen
        const notes = lastSearch && lastSearch.after === userCount && lastSearch.ids?.length ? buildSeedContext(lastSearch, lastBusinesses) : [];
        if (!isAuthenticated) notes.push({ type: 'guest', message: 'הגולש אינו מחובר. אל תשמור דבר בזיכרון.', data: {} });
        const context = notes.length ? { custom_context: notes } : {};
        setMessages((prev) => [...prev, { role: 'user', content }]);

        try {
            await base44.agents.addMessage(conv, { role: 'user', content, ...context });
        } catch {
            awaitingAnswerRef.current = false;
            setIsThinking(false);
            setError('שליחת ההודעה נכשלה. נסה שוב.');
        }
    };

    useEffect(() => {
        const first = initialQueryRef.current;
        if (!first || !conversation) return;
        initialQueryRef.current = '';
        sendMessage(first);
        onInitialQuerySent?.();
    }, [conversation]);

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
        setStoredSearches([]);
        try {
            await createConversation();
        } catch {
            setError('לא הצלחנו לפתוח שיחה חדשה. נסה שוב.');
        }
    };

    // טעינת שיחה קודמת מההיסטוריה
    const openConversation = async (conversationId) => {
        if (!conversationId) return;
        setError('');
        setIsThinking(false);
        awaitingAnswerRef.current = false;
        const conv = await base44.agents.getConversation(conversationId).catch(() => null);
        if (!conv) {
            setError('השיחה לא נמצאה.');
            return;
        }
        localStorage.setItem(STORAGE_KEY, conv.id);
        setStoredSearches(loadSearches(conv.id));
        attachConversation(conv);
    };

    useImperativeHandle(ref, () => ({ startNewChat, openConversation }), [startNewChat]);

    const hasConversation = messages.length > 0 || searches.length > 0 || Boolean(searching);
    // מסתירים רשומות של קריאות לכלים והודעות עוזר ריקות,
    // ומצרפים את העסקים שנמצאו לתשובת הסוכן כדי להציגם ככרטיסיות
    const visibleMessages = groupMessagesWithBusinesses(completeMessages);

    // direct searches are placed between the agent's turns, in the order they happened
    const timeline = [];
    let userTurns = 0;
    let nextSearch = 0;
    const addSearchesUpTo = (count) => {
        while (nextSearch < searches.length && searches[nextSearch].after <= count) {
            const search = searches[nextSearch];
            const key = `search-${nextSearch}`;
            timeline.push({ key: `${key}-query`, message: { role: 'user', content: search.display || search.query } });
            timeline.push({ key: `${key}-results`, message: { role: 'assistant', content: search.ids.length ? '' : search.clarification || 'לא נמצאו עסקים לפי התנאים החדשים. אפשר להרחיב את החיפוש.', matches: search.matches, partial: search.partial, checking: search.pending }, businessIds: search.ids, offerEmail: true });
            nextSearch += 1;
        }
    };
    visibleMessages.forEach((item, idx) => {
        if (item.message.role === 'user') {
            addSearchesUpTo(userTurns);
            userTurns += 1;
        }
        timeline.push({ ...item, key: `${item.message.id || idx}-${idx}` });
    });
    addSearchesUpTo(Infinity);

    return (
        <div className={compact ? 'flex flex-col flex-1 min-h-0 gap-2' : 'flex flex-col gap-4'} dir="rtl">
            {(error || resultsError) && (
                <div role="alert" className={`flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 ${compact ? 'text-[15px]' : 'text-sm'}`}>
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error || resultsError}
                    {!error && resultsError && <Button variant="link" size="sm" onClick={() => retryResults()}>נסה שוב</Button>}
                </div>
            )}

            {!hasConversation && (
                <div className={compact ? 'flex flex-wrap gap-2 px-1' : 'flex flex-wrap gap-2'}>
                    {SUGGESTIONS.map((suggestion) => (
                        <button
                            key={suggestion}
                            onClick={() => sendMessage(suggestion)}
                            className={`bg-white border border-slate-200 hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50 rounded-full transition-colors text-slate-600 ${
                                compact ? 'text-[15px] px-4 py-2' : 'text-sm px-3 py-1.5'
                            }`}
                        >
                            {suggestion}
                        </button>
                    ))}
                </div>
            )}

            <Card className={
                compact
                    ? 'flex flex-col flex-1 min-h-0 overflow-hidden border-slate-200 bg-white'
                    : 'flex flex-col overflow-hidden shadow-lg border-slate-200 bg-white/50 backdrop-blur-sm'
            }>
                <div
                    className={compact ? 'flex-1 min-h-0 p-3 overflow-y-auto' : 'p-4 md:p-6 overflow-y-auto'}
                    style={compact ? undefined : { minHeight: '260px', maxHeight: '65vh' }}
                >
                    {!hasConversation && !isBusy ? (
                        <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-10">
                            <div className="w-14 h-14 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center">
                                <Bot className="w-7 h-7 text-teal-600" />
                            </div>
                            <p className={compact ? 'text-lg font-bold text-slate-800' : 'font-bold text-slate-800'}>ספר לי איזה שירות אתה מחפש</p>
                            <p className={`text-slate-500 max-w-sm ${compact ? 'text-[15px] leading-relaxed' : 'text-sm'}`}>
                                למשל: "קייטרינג לשמחות בירושלים" או "מעצבת פאות". אפשר גם לשאול על עסק מסוים ולקבל את הפרופיל המלא שלו.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {timeline.map(({ key, message, businessIds, offerEmail }) => (
                                <motion.div key={key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                                    <ChatMessage message={message} businessIds={businessIds} offerEmail={offerEmail} />
                                </motion.div>
                            ))}
                            {searching && <ChatMessage message={{ role: 'user', content: searching }} />}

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

                <div className={compact ? 'px-3 py-4 bg-teal-50 border-t-2 border-teal-100' : 'p-3 bg-slate-50 border-t border-slate-200'}>
                    <div className="flex gap-2 relative">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="איזה שירות או בעל מקצוע אתה מחפש?"
                            className={compact
                                ? 'bg-white pl-[7.5rem] h-16 text-[17px] font-bold text-teal-700 rounded-2xl border-2 border-teal-500 shadow-md ring-4 ring-teal-500/15 focus-visible:ring-teal-500/30 placeholder:text-teal-700 placeholder:font-bold placeholder:opacity-100'
                                : 'bg-white pl-24 h-11 text-base font-bold text-teal-700 shadow-sm border-2 border-teal-400 placeholder:text-teal-700 placeholder:font-bold placeholder:opacity-100'}
                            disabled={isBusy || !conversation}
                        />
                        <MicButton
                            className={compact
                                ? 'absolute left-[3.9rem] top-3 w-11 h-11 rounded-xl bg-teal-600 border-2 border-teal-600 text-white shadow-md hover:bg-teal-700 hover:border-teal-700 hover:text-white'
                                : 'absolute left-11 top-1 w-9 h-9 bg-teal-50 border-teal-400 text-teal-700 hover:bg-teal-100 hover:text-teal-800 hover:border-teal-500'}
                            iconClassName={compact ? 'w-5 h-5' : 'w-4 h-4'}
                            disabled={isBusy || !conversation}
                            onTranscribed={(text) => sendMessage(text)}
                            onError={setError}
                        />
                        <Button
                            onClick={() => sendMessage()}
                            disabled={isBusy || !input.trim() || !conversation}
                            className={`absolute bg-teal-600 hover:bg-teal-700 text-white p-0 shadow-md ${compact ? 'left-2.5 top-3 w-11 h-11 rounded-xl' : 'left-1.5 top-1.5 bottom-1.5 w-9 h-9 rounded-lg'}`}
                        >
                            {isBusy ? <Loader2 className={`animate-spin ${compact ? 'w-5 h-5' : 'w-4 h-4'}`} /> : <Send className={`rtl:rotate-180 ${compact ? 'w-5 h-5' : 'w-4 h-4'}`} />}
                        </Button>
                    </div>
                </div>
            </Card>
        </div>
    );
});

export default ServiceFinderChat;
