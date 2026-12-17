import React, { useRef, useState } from 'react';
import { Bot, X, Plus, History } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import ServiceFinderChat from '@/components/service-finder/ServiceFinderChat';
import ChatHistoryPanel from '@/components/service-finder/ChatHistoryPanel';

// חלון צד של העוזר החכם — נפתח מהאייקון בכותרת בכל עמוד
export default function AssistantDrawer({ open, onOpenChange, user, initialQuery, initialIds, onInitialQuerySent }) {
    const chatRef = useRef(null);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    const openHistoryConversation = (conversationId) => {
        setIsHistoryOpen(false);
        chatRef.current?.openConversation(conversationId);
    };

    return (
        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => onOpenChange(false)}
                        className="fixed inset-0 bg-slate-900/30 z-[70]"
                    />
                    <motion.aside
                        initial={{ x: 40, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: 40, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                        dir="rtl"
                        className="fixed top-0 right-0 h-full w-full sm:w-[470px] bg-slate-50 shadow-2xl z-[80] flex flex-col"
                    >
                        <div className="bg-gradient-to-l from-teal-700 to-teal-600 text-white px-4 py-3 sm:px-5 sm:py-4 flex items-center justify-between gap-2 flex-shrink-0 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                                    <Bot className="w-6 h-6" />
                                </div>
                                <div>
                                    <p className="font-extrabold text-[17px] sm:text-lg leading-tight whitespace-nowrap">מוצא השירותים</p>
                                    <p className="max-sm:hidden text-[13px] opacity-90 leading-tight mt-0.5">מחפש בעל מקצוע ומעיין בפרופילים</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                {user && (
                                    <Button
                                        variant="ghost"
                                        onClick={() => setIsHistoryOpen(true)}
                                        className="text-white hover:bg-white/20 hover:text-white h-10 px-2 sm:px-3 text-[13px] sm:text-sm font-bold gap-1 sm:gap-1.5"
                                        aria-label="היסטוריית שיחות"
                                    >
                                        <History className="w-4 h-4 sm:w-5 sm:h-5" />
                                        <span className="max-sm:sr-only">היסטוריה</span>
                                    </Button>
                                )}
                                <Button
                                    variant="ghost"
                                    onClick={() => {
                                        setIsHistoryOpen(false);
                                        chatRef.current?.startNewChat();
                                    }}
                                    className="text-white hover:bg-white/20 hover:text-white h-10 px-3 text-sm font-bold gap-1.5"
                                    aria-label="שיחה חדשה"
                                >
                                    <Plus className="w-5 h-5" />
                                    <span className="max-sm:sr-only">חדש</span>
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => onOpenChange(false)}
                                    className="text-white hover:bg-white/20 hover:text-white w-10 h-10"
                                    aria-label="סגירה"
                                >
                                    <X className="w-6 h-6" />
                                </Button>
                            </div>
                        </div>

                        <div className="flex-1 min-h-0 p-4 flex flex-col assistant-chat relative">
                            {isHistoryOpen && (
                                <ChatHistoryPanel
                                    onSelect={openHistoryConversation}
                                    onClose={() => setIsHistoryOpen(false)}
                                    onCurrentDeleted={() => chatRef.current?.startNewChat()}
                                />
                            )}
                            <style>{`
                                .assistant-chat .text-sm { font-size: 16px; line-height: 1.75; }
                                .assistant-chat .text-xs { font-size: 13.5px; line-height: 1.65; }
                                .assistant-chat .text-base { font-size: 16px; }
                            `}</style>
                            <ServiceFinderChat ref={chatRef} compact initialQuery={initialQuery} initialIds={initialIds} onInitialQuerySent={onInitialQuerySent} />
                        </div>
                    </motion.aside>
                </>
            )}
        </AnimatePresence>
    );
}