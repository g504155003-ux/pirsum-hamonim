import React, { useState, useRef, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Send, Bot, User, Sparkles, Loader2, MapPin, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function AgentSearchPage() {
    const [messages, setMessages] = useState([
        { 
            role: 'assistant', 
            content: 'שלום! אני העוזר החכם של פרסום המונים. \nאני כאן כדי לעזור לך למצוא את העסק המדויק עבורך.\n\nספר לי מה אתה מחפש? (לדוגמה: "אני צריך רואה חשבון בבני ברק להתמחות בהחזרי מס", "מי עושה משלוחי פרחים בירושלים?")' 
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim()) return;

        const userMsg = { role: 'user', content: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            const history = [...messages, userMsg].map(m => ({ role: m.role, content: m.content }));
            
            const res = await base44.functions.invoke('agentSearch', { messages: history });
            
            if (res.data) {
                setMessages(prev => [...prev, { 
                    role: 'assistant', 
                    content: res.data.content,
                    related_businesses: res.data.related_businesses 
                }]);
            }
        } catch (error) {
            console.error("Agent Error:", error);
            setMessages(prev => [...prev, { role: 'assistant', content: 'סליחה, נתקלתי בבעיה. אנא נסה שוב מאוחר יותר.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-6 min-h-[calc(100vh-80px)] flex flex-col gap-4">
            <div className="space-y-2 mb-4 text-right">
                <div className="flex items-center gap-3 mb-2">
                    <div className="inline-flex items-center justify-center p-3 bg-teal-100 rounded-full">
                        <Bot className="w-8 h-8 text-teal-600" />
                    </div>
                    <h1 className="text-3xl font-bold text-slate-900">העוזר החכם</h1>
                </div>
                <p className="text-slate-500 max-w-lg">
                    התייעץ עם ה-AI שלנו כדי למצוא עסקים, בעלי מקצוע ושירותים בהתאמה אישית מלאה.
                </p>
            </div>

            <Card className="flex flex-col overflow-hidden shadow-lg border-slate-200 bg-white/50 backdrop-blur-sm">
                <ScrollArea className="p-4 md:p-6" style={{ minHeight: '300px', height: `${Math.min(75, 30 + messages.length * 8)}vh` }} dir="rtl">
                    <div className="space-y-6">
                        {messages.map((msg, idx) => (
                            <motion.div 
                                key={idx}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex gap-4 flex-row"
                            >
                                <Avatar className={`w-10 h-10 flex-shrink-0 border ${msg.role === 'assistant' ? 'bg-teal-50 border-teal-100' : 'bg-slate-100 border-slate-200'}`}>
                                    {msg.role === 'assistant' ? (
                                        <Bot className="w-6 h-6 text-teal-600 m-auto" />
                                    ) : (
                                        <User className="w-6 h-6 text-slate-600 m-auto" />
                                    )}
                                </Avatar>
                                
                                <div className="flex flex-col gap-2 max-w-[85%] min-w-0 items-start">
                                    <div className={`p-4 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed break-words w-fit ${
                                        msg.role === 'user' 
                                            ? 'bg-slate-800 text-white rounded-tr-sm' 
                                            : 'bg-white border border-slate-100 text-slate-800 rounded-tr-sm'
                                    }`}>
                                        <ReactMarkdown 
                                            components={{
                                                p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                                                a: ({node, ...props}) => <a className="underline text-teal-500 hover:text-teal-600" {...props} />,
                                                ul: ({node, ...props}) => <ul className="list-disc mr-4 mb-2" {...props} />,
                                                ol: ({node, ...props}) => <ol className="list-decimal mr-4 mb-2" {...props} />,
                                            }}
                                        >
                                            {msg.content}
                                        </ReactMarkdown>
                                    </div>

                                    {/* Display Related Businesses Cards if available */}
                                    {msg.related_businesses && msg.related_businesses.length > 0 && (
                                        <div className="flex gap-3 overflow-x-auto pb-2 w-full pr-1">
                                            {msg.related_businesses.map((biz) => (
                                                <Link key={biz.id} to={createPageUrl('Business') + `?id=${biz.id}`} className="flex-shrink-0">
                                                    <div className="w-60 bg-white border border-slate-200 rounded-xl p-3 hover:shadow-md transition-all cursor-pointer group h-full flex flex-col">
                                                        <div className="h-32 bg-slate-100 rounded-lg mb-3 overflow-hidden">
                                                            <img 
                                                                src={biz.image_urls?.[0] || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=400&q=80'} 
                                                                alt={biz.name}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                            />
                                                        </div>
                                                        <h3 className="font-bold text-slate-900 line-clamp-1 group-hover:text-teal-600">{biz.name}</h3>
                                                        <p className="text-xs text-slate-500 line-clamp-2 mt-1 mb-2 flex-grow">{biz.description}</p>
                                                        <div className="flex items-center gap-1 text-xs text-slate-400 mt-auto">
                                                            <MapPin className="w-3 h-3" />
                                                            <span className="truncate">{biz.locations?.join(', ') || 'כל הארץ'}</span>
                                                        </div>
                                                    </div>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                        
                        {isLoading && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
                                <Avatar className="w-10 h-10 bg-teal-50 border border-teal-100">
                                    <Bot className="w-6 h-6 text-teal-600 m-auto" />
                                </Avatar>
                                <div className="bg-white border border-slate-100 p-4 rounded-2xl rounded-tl-sm flex items-center gap-2">
                                    <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                                    <span className="text-sm text-slate-500">מקליד...</span>
                                </div>
                            </motion.div>
                        )}
                        <div ref={scrollRef} />
                    </div>
                </ScrollArea>

                <div className="p-4 bg-slate-50 border-t border-slate-200">
                    <div className="flex gap-2 relative">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="שאל אותי משהו..."
                            className="bg-white pl-12 h-12 text-lg shadow-sm"
                            disabled={isLoading}
                        />
                        <Button 
                            onClick={handleSend} 
                            disabled={isLoading || !input.trim()}
                            className="absolute left-1 top-1 bottom-1 w-10 h-10 p-0 rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
                        >
                            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 rtl:rotate-180" />}
                        </Button>
                    </div>
                </div>
            </Card>
        </div>
    );
}