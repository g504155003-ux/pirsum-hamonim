import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, MessageSquare, ChevronLeft } from 'lucide-react';
import { CHAT_STORAGE_KEY } from '@/components/service-finder/ServiceFinderChat';

const AGENT_NAME = 'ServiceFinderAgent';

const conversationTitle = (conv) => {
    if (conv.title && conv.title.trim()) return conv.title.trim();
    const firstUser = (conv.messages || []).find((m) => m.role === 'user' && (m.content || '').trim());
    return firstUser?.content?.trim() || 'שיחה ללא הודעות';
};

const formatDate = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('he-IL', { day: 'numeric', month: 'short', year: 'numeric' });
};

// רשימת השיחות הקודמות של העוזר החכם
export default function ChatHistoryPanel({ onSelect, onClose }) {
    const [items, setItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const currentId = localStorage.getItem(CHAT_STORAGE_KEY);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const list = await base44.agents.listConversations({
                    agent_name: AGENT_NAME,
                    limit: 50,
                });
                const conversations = (Array.isArray(list) ? list : []).filter((conv) => (conv.messages || []).length > 0);
                if (!cancelled) setItems(conversations);
            } catch {
                if (!cancelled) setError('לא הצלחנו לטעון את היסטוריית השיחות.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    return (
        <div className="absolute inset-0 bg-slate-50 z-10 flex flex-col">
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-white flex-shrink-0">
                <button
                    type="button"
                    onClick={onClose}
                    className="flex items-center gap-1 text-teal-700 hover:text-teal-800 text-[15px] font-bold"
                >
                    <ChevronLeft className="w-4 h-4 rotate-180" />
                    חזרה לצ'אט
                </button>
                <span className="text-[15px] font-extrabold text-slate-800">היסטוריית שיחות</span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
                {isLoading && (
                    <div role="status" className="flex items-center justify-center gap-2 text-[15px] text-slate-500 py-8">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        טוען שיחות...
                    </div>
                )}

                {!isLoading && error && (
                    <p role="alert" className="text-[15px] text-red-600 text-center py-8">{error}</p>
                )}

                {!isLoading && !error && !items.length && (
                    <p className="text-[15px] text-slate-500 text-center py-8">עדיין אין שיחות קודמות.</p>
                )}

                {!isLoading && !error && items.map((conv) => {
                    const isCurrent = conv.id === currentId;
                    return (
                        <button
                            key={conv.id}
                            type="button"
                            onClick={() => onSelect(conv.id)}
                            className={`w-full text-right rounded-xl border px-3 py-2.5 transition-colors flex items-start gap-2.5 ${
                                isCurrent
                                    ? 'border-teal-300 bg-teal-50'
                                    : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-teal-50/50'
                            }`}
                        >
                            <span className="w-8 h-8 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center flex-shrink-0">
                                <MessageSquare className="w-4 h-4 text-teal-600" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[15px] font-bold text-slate-800 truncate">
                                    {conversationTitle(conv)}
                                </span>
                                <span className="block text-[13px] text-slate-500 mt-0.5">
                                    {formatDate(conv.updated_date || conv.created_date)}
                                    {isCurrent ? ' · השיחה הנוכחית' : ''}
                                </span>
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}