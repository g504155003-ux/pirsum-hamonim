import React, { useRef } from 'react';
import { Bot, X, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import ServiceFinderChat from '@/components/service-finder/ServiceFinderChat';

// חלון צד של העוזר החכם — נפתח מהאייקון בכותרת בכל עמוד
export default function AssistantDrawer({ open, onOpenChange }) {
    const chatRef = useRef(null);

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
                        className="fixed top-0 right-0 h-full w-full sm:w-[440px] bg-slate-50 shadow-2xl z-[80] flex flex-col"
                    >
                        <div className="bg-teal-600 text-white px-4 py-3 flex items-center justify-between gap-2 flex-shrink-0">
                            <div className="flex items-center gap-2">
                                <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
                                    <Bot className="w-5 h-5" />
                                </div>
                                <div>
                                    <p className="font-bold text-sm leading-tight">מוצא השירותים</p>
                                    <p className="text-[11px] opacity-85 leading-tight">מחפש בעל מקצוע ומעיין בפרופילים</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => chatRef.current?.startNewChat()}
                                    className="text-white hover:bg-white/15 hover:text-white"
                                    aria-label="שיחה חדשה"
                                >
                                    <Plus className="w-5 h-5" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => onOpenChange(false)}
                                    className="text-white hover:bg-white/15 hover:text-white"
                                    aria-label="סגירה"
                                >
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>
                        </div>

                        <div className="flex-1 min-h-0 p-3 flex flex-col">
                            <ServiceFinderChat ref={chatRef} compact />
                        </div>
                    </motion.aside>
                </>
            )}
        </AnimatePresence>
    );
}