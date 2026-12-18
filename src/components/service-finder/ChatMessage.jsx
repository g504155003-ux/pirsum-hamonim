import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, User } from 'lucide-react';
import BusinessResultsRow from '@/components/service-finder/BusinessResultsRow';

export default function ChatMessage({ message, businessIds = [], offerEmail = false }) {
    const isUser = message.role === 'user';
    const content = (message.content || '').trim();

    // קריאות כלים והודעות ריקות של העוזר אינן מוצגות למשתמש
    if (!content && !businessIds.length) return null;

    return (
        <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 border ${
                isUser ? 'bg-slate-100 border-slate-200' : 'bg-teal-50 border-teal-100'
            }`}>
                {isUser
                    ? <User className="w-5 h-5 text-slate-600" />
                    : <Bot className="w-5 h-5 text-teal-600" />}
            </div>

            <div className="flex flex-col gap-2 max-w-[88%] min-w-0 items-start">
                {content && <div className={`w-full rounded-2xl px-3.5 py-3 text-sm leading-relaxed shadow-sm break-words ${
                    isUser ? 'bg-slate-800 text-white' : 'bg-white border border-slate-100 text-slate-800'
                }`}>
                    {content && (
                        <ReactMarkdown
                            components={{
                                p: ({ node: _node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                                a: ({ node: _node, href, ...props }) => (
                                    <a
                                        href={href}
                                        target={href?.startsWith('http') ? '_blank' : undefined}
                                        rel="noopener noreferrer"
                                        className="underline font-medium text-teal-600"
                                        {...props}
                                    />
                                ),
                                strong: ({ node: _node, ...props }) => <strong className="font-bold" {...props} />,
                                ul: ({ node: _node, ...props }) => <ul className="list-disc mr-4 mb-2 space-y-1" {...props} />,
                                ol: ({ node: _node, ...props }) => <ol className="list-decimal mr-4 mb-2 space-y-1" {...props} />,
                            }}
                        >
                            {content}
                        </ReactMarkdown>
                    )}
                </div>}

                {!isUser && <BusinessResultsRow ids={businessIds} matches={message.matches} partial={message.partial} checking={message.checking} offerEmail={offerEmail} />}
            </div>
        </div>
    );
}
