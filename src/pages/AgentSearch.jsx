import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Send, Bot, User, Loader2, Trash2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';
import BusinessCard from '@/components/agent/BusinessCard';

const INITIAL_MESSAGE = {
    role: 'assistant',
    content: 'שלום! אני העוזר החכם של פרסום המונים 👋\n\nבמה אוכל לעזור לך היום?'
};

const SUGGESTED_QUESTIONS = [
    'רואה חשבון בבני ברק',
    'קייטרינג לשמחות בירושלים',
    'בוני אתרים',
    'גן ילדים בתל אביב',
    'משלוחי פרחים',
    'עורך דין משפחה',
];

const HISTORY_KEY = 'agent_search_history';

function loadHistory() {
    try {
        const saved = localStorage.getItem(HISTORY_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch { return []; }
}

function saveHistory(conversations) {
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(conversations.slice(0, 10)));
    } catch {}
}

export default function AgentSearchPage() {
    const [messages, setMessages] = useState([INITIAL_MESSAGE]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [history, setHistory] = useState(loadHistory);
    const [showHistory, setShowHistory] = useState(false);
    const [mode, setMode] = useState(null); // null = not chosen yet, 'search' or 'publish'
    const scrollRef = useRef(null);
    const location = useLocation();
    const initialSearchHandled = useRef(false);
    useEffect(() => {
        if (initialSearchHandled.current) return;
        const fromSearch = new URLSearchParams(location.search).get('q');
        if (fromSearch?.trim()) {
            initialSearchHandled.current = true;
            setMode('search');
            setInput(fromSearch.trim().slice(0, 300));
        }
    }, [location.search]);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const chooseMode = (selectedMode) => {
        setMode(selectedMode);
        // Mode selection must not trigger a model call before a real user request.
        const modeMsg = selectedMode === 'search'
            ? 'איזה שירות או בעל מקצוע אוכל לעזור לך למצוא?'
            : 'אשמח לעזור לך לפרסם עסק. מה תרצה לדעת על התהליך?';
        setMessages(prev => [...prev, {role: 'assistant', content: modeMsg}]);
    };

    const handleSend = async (text, selectedMode) => {
        const query = text || input;
        if (!query.trim() || isLoading) return;

        const userMsg = { role: 'user', content: query };
        const updatedMessages = [...messages, userMsg];
        setMessages(updatedMessages);
        setInput('');
        setIsLoading(true);

        const activeMode = selectedMode || mode;

        try {
            const history = updatedMessages.map(m => ({ role: m.role, content: m.content }));
            const res = await base44.functions.invoke('agentSearch', { messages: history, mode: activeMode });
            
            if (res.data) {
                const assistantMsg = { 
                    role: 'assistant', 
                    content: res.data.content,
                    related_businesses: res.data.related_businesses,
                    follow_up_suggestions: res.data.follow_up_suggestions
                };
                const newMessages = [...updatedMessages, assistantMsg];
                setMessages(newMessages);

                // Save to history (save first user message as title)
                const firstUserMsg = newMessages.find(m => m.role === 'user');
                if (firstUserMsg) {
                    const newHistory = [
                        { title: firstUserMsg.content.slice(0, 50), messages: newMessages, date: new Date().toISOString() },
                        ...loadHistory().filter((_, i) => i < 9)
                    ];
                    saveHistory(newHistory);
                    setHistory(newHistory);
                }
            }
        } catch (error) {
            setMessages(prev => [...prev, { role: 'assistant', content: 'סליחה, נתקלתי בבעיה. אנא נסה שוב.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
    };

    const clearConversation = () => {
        setMessages([INITIAL_MESSAGE]);
        setInput('');
        setMode(null);
    };

    const loadConversation = (conv) => {
        setMessages(conv.messages);
        setShowHistory(false);
    };

    const hasConversation = messages.length > 1;

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-6 min-h-[calc(100vh-80px)] flex flex-col gap-4" dir="rtl">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="inline-flex items-center justify-center p-3 bg-teal-100 rounded-full">
                        <Bot className="w-7 h-7 text-teal-600" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">העוזר החכם</h1>
                        <p className="text-slate-500 text-sm">מצא עסקים בהתאמה אישית</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {history.length > 0 && (
                        <Button variant="outline" size="sm" onClick={() => setShowHistory(!showHistory)} className="gap-1.5 text-xs">
                            <RotateCcw className="w-3.5 h-3.5" />
                            שיחות קודמות
                        </Button>
                    )}
                    {hasConversation && (
                        <Button variant="outline" size="sm" onClick={clearConversation} className="gap-1.5 text-xs text-red-500 hover:text-red-600 hover:border-red-200">
                            <Trash2 className="w-3.5 h-3.5" />
                            נקה
                        </Button>
                    )}
                </div>
            </div>

            {/* History Panel */}
            <AnimatePresence>
                {showHistory && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                        className="bg-white border border-slate-200 rounded-xl p-4 overflow-hidden">
                        <h3 className="font-semibold text-slate-700 mb-3 text-sm">שיחות קודמות</h3>
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                            {history.map((conv, i) => (
                                <button key={i} onClick={() => loadConversation(conv)}
                                    className="w-full text-right text-sm px-3 py-2 rounded-lg bg-slate-50 hover:bg-teal-50 hover:text-teal-700 transition-colors truncate">
                                    {conv.title}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Suggested Questions (only after choosing 'search' mode and no conversation yet) */}
            {mode === 'search' && !hasConversation && (
                <div className="flex flex-wrap gap-2">
                    {SUGGESTED_QUESTIONS.map((q) => (
                        <button key={q} onClick={() => handleSend(q)}
                            className="text-sm bg-white border border-slate-200 hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50 px-3 py-1.5 rounded-full transition-colors text-slate-600">
                            {q}
                        </button>
                    ))}
                </div>
            )}

            {/* Chat */}
            <Card className="flex flex-col overflow-hidden shadow-lg border-slate-200 bg-white/50 backdrop-blur-sm">
                <div className="p-4 md:p-6 overflow-y-auto" style={{ minHeight: '200px', maxHeight: '65vh' }}>
                    <div className="space-y-6">
                        {messages.map((msg, idx) => (
                            <motion.div key={idx} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                className="flex gap-3 flex-row">
                                <Avatar className={`w-9 h-9 flex-shrink-0 border ${msg.role === 'assistant' ? 'bg-teal-50 border-teal-100' : 'bg-slate-100 border-slate-200'}`}>
                                    {msg.role === 'assistant'
                                        ? <Bot className="w-5 h-5 text-teal-600 m-auto" />
                                        : <User className="w-5 h-5 text-slate-600 m-auto" />
                                    }
                                </Avatar>
                                
                                <div className="flex flex-col gap-2 max-w-[88%] min-w-0 items-start">
                                    <div className={`p-3.5 rounded-2xl shadow-sm text-sm leading-relaxed break-words w-full ${
                                        msg.role === 'user' 
                                            ? 'bg-slate-800 text-white rounded-tr-sm' 
                                            : 'bg-white border border-slate-100 text-slate-800 rounded-tr-sm'
                                    }`}>
                                        <ReactMarkdown components={{
                                            p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                                            a: ({node, ...props}) => <a className="underline text-teal-500" {...props} />,
                                            ul: ({node, ...props}) => <ul className="list-disc mr-4 mb-2" {...props} />,
                                            ol: ({node, ...props}) => <ol className="list-decimal mr-4 mb-2" {...props} />,
                                        }}>
                                            {msg.content}
                                        </ReactMarkdown>

                                        {/* Mode buttons inside first assistant message */}
                                        {idx === 0 && !mode && (
                                            <div className="grid grid-cols-2 gap-2 mt-3">
                                                <button onClick={() => chooseMode('search')}
                                                    className="flex flex-col items-center gap-1.5 p-3 bg-slate-50 border-2 border-slate-200 hover:border-teal-400 hover:bg-teal-50 rounded-xl transition-all group">
                                                    <span className="text-2xl">🔍</span>
                                                    <span className="font-bold text-slate-800 group-hover:text-teal-700 text-sm">מחפש עסק</span>
                                                    <span className="text-xs text-slate-500 text-center leading-tight">רוצה למצוא עסק</span>
                                                </button>
                                                <button onClick={() => chooseMode('publish')}
                                                    className="flex flex-col items-center gap-1.5 p-3 bg-slate-50 border-2 border-slate-200 hover:border-teal-400 hover:bg-teal-50 rounded-xl transition-all group">
                                                    <span className="text-2xl">📢</span>
                                                    <span className="font-bold text-slate-800 group-hover:text-teal-700 text-sm">מפרסם עסק</span>
                                                    <span className="text-xs text-slate-500 text-center leading-tight">רוצה להצטרף לאתר</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Business Cards */}
                                    {msg.related_businesses?.length > 0 && (
                                        <div className="flex gap-3 overflow-x-auto pb-2 w-full">
                                            {msg.related_businesses.map((biz) => (
                                                <BusinessCard key={biz.id} biz={biz} />
                                            ))}
                                        </div>
                                    )}

                                    {/* Follow-up suggestions */}
                                    {msg.follow_up_suggestions?.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mt-1">
                                            {msg.follow_up_suggestions.map((s, i) => (
                                                <button key={i} onClick={() => handleSend(s)}
                                                    className="text-xs bg-teal-50 border border-teal-200 hover:bg-teal-100 text-teal-700 px-2.5 py-1 rounded-full transition-colors">
                                                    {s}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                        
                        {isLoading && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                                <Avatar className="w-9 h-9 bg-teal-50 border border-teal-100">
                                    <Bot className="w-5 h-5 text-teal-600 m-auto" />
                                </Avatar>
                                <div className="bg-white border border-slate-100 p-3.5 rounded-2xl flex items-center gap-2">
                                    <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                                    <span className="text-sm text-slate-500">מחפש עבורך...</span>
                                </div>
                            </motion.div>
                        )}
                        <div ref={scrollRef} />
                    </div>
                </div>

                <div className="p-3 bg-slate-50 border-t border-slate-200">
                    <div className="flex gap-2 relative">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={mode === 'publish' ? 'שאל שאלה על תהליך הפרסום...' : mode === 'search' ? 'מה אתה מחפש?' : 'בחר אפשרות למעלה...'}
                            className="bg-white pl-12 h-11 text-base shadow-sm"
                            disabled={isLoading || !mode}
                        />
                        <Button 
                            onClick={() => handleSend()}
                            disabled={isLoading || !input.trim() || !mode}
                            className="absolute left-1 top-1 bottom-1 w-9 h-9 p-0 rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
                        >
                            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 rtl:rotate-180" />}
                        </Button>
                    </div>
                </div>
            </Card>
        </div>
    );
}