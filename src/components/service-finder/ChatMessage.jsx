import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, User } from 'lucide-react';
import ToolCallDisplay from '@/components/service-finder/ToolCallDisplay';

export default function ChatMessage({ message }) {
    const isUser = message.role === 'user';

    return (
        <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 border ${
                isUser ? 'bg-slate-100 border-slate-200' : 'bg-teal-50 border-teal-100'
            }`}>
                {isUser
                    ? <User className="w-5 h-5 text-slate-600" />
                    : <Bot className="w-5 h-5 text-teal-600" />}
            </div>

            <div className={`max-w-[88%] min-w-0 rounded-2xl px-3.5 py-3 text-sm leading-relaxed shadow-sm break-words ${
                isUser ? 'bg-slate-800 text-white' : 'bg-white border border-slate-100 text-slate-800'
            }`}>
                {message.content && (
                    <ReactMarkdown
                        components={{
                            p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                            a: ({ node, href, ...props }) => (
                                <a
                                    href={href}
                                    target={href?.startsWith('http') ? '_blank' : undefined}
                                    rel="noopener noreferrer"
                                    className="underline font-medium text-teal-600"
                                    {...props}
                                />
                            ),
                            strong: ({ node, ...props }) => <strong className="font-bold" {...props} />,
                            ul: ({ node, ...props }) => <ul className="list-disc mr-4 mb-2 space-y-1" {...props} />,
                            ol: ({ node, ...props }) => <ol className="list-decimal mr-4 mb-2 space-y-1" {...props} />,
                        }}
                    >
                        {message.content}
                    </ReactMarkdown>
                )}

                {message.tool_calls?.map((toolCall, idx) => (
                    <ToolCallDisplay key={idx} toolCall={toolCall} />
                ))}
            </div>
        </div>
    );
}