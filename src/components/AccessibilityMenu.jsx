import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { 
    Accessibility, 
    ZoomIn, 
    ZoomOut, 
    Contrast, 
    Type, 
    Link as LinkIcon, 
    Sparkles,
    X,
    RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AccessibilityMenu({ className }) {
    const [isOpen, setIsOpen] = useState(false);
    const [settings, setSettings] = useState({
        fontSize: 100,
        highContrast: false,
        dyslexicFont: false,
        highlightLinks: false,
        reduceAnimations: false
    });

    // טעינת הגדרות מ-localStorage
    useEffect(() => {
        const savedSettings = localStorage.getItem('accessibilitySettings');
        if (savedSettings) {
            setSettings(JSON.parse(savedSettings));
        }
    }, []);

    // שמירת הגדרות ב-localStorage והחלתן
    useEffect(() => {
        localStorage.setItem('accessibilitySettings', JSON.stringify(settings));
        applySettings();
    }, [settings]);

    const applySettings = () => {
        const root = document.documentElement;
        
        // גודל גופן
        root.style.fontSize = `${settings.fontSize}%`;
        
        // ניגודיות גבוהה
        if (settings.highContrast) {
            root.classList.add('high-contrast');
        } else {
            root.classList.remove('high-contrast');
        }
        
        // פונט לדיסלקטים
        if (settings.dyslexicFont) {
            root.classList.add('dyslexic-font');
        } else {
            root.classList.remove('dyslexic-font');
        }
        
        // הדגשת קישורים
        if (settings.highlightLinks) {
            root.classList.add('highlight-links');
        } else {
            root.classList.remove('highlight-links');
        }
        
        // הפחתת אנימציות
        if (settings.reduceAnimations) {
            root.classList.add('reduce-animations');
        } else {
            root.classList.remove('reduce-animations');
        }
    };

    const resetSettings = () => {
        setSettings({
            fontSize: 100,
            highContrast: false,
            dyslexicFont: false,
            highlightLinks: false,
            reduceAnimations: false
        });
    };

    const increaseFontSize = () => {
        setSettings(prev => ({
            ...prev,
            fontSize: Math.min(prev.fontSize + 10, 150)
        }));
    };

    const decreaseFontSize = () => {
        setSettings(prev => ({
            ...prev,
            fontSize: Math.max(prev.fontSize - 10, 80)
        }));
    };

    const toggleSetting = (key) => {
        setSettings(prev => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    return (
        <>
            {/* כפתור נגישות */}
            <Button
                onClick={() => setIsOpen(!isOpen)}
                variant="ghost"
                size="icon"
                className={`rounded-full hover:bg-slate-100 text-slate-700 ${className || ''}`}
                aria-label="תפריט נגישות"
            >
                <Accessibility className="w-5 h-5" />
            </Button>

            {/* תפריט נגישות */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* רקע כהה */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/50 accessibility-overlay"
                            style={{ zIndex: 2147483646 }}
                            onClick={() => setIsOpen(false)}
                        />
                        
                        {/* פאנל צדדי */}
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25 }}
                            className="fixed right-0 top-0 bottom-0 w-80 bg-white shadow-2xl overflow-y-auto accessibility-menu-panel"
                            style={{ zIndex: 2147483647 }}
                            dir="rtl"
                        >
                            <div className="p-6 space-y-6">
                                {/* כותרת */}
                                <div className="flex items-center justify-between border-b pb-4">
                                    <div className="flex items-center gap-3">
                                        <Accessibility className="w-6 h-6 text-blue-600" />
                                        <h2 className="text-xl font-bold text-gray-800">הגדרות נגישות</h2>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setIsOpen(false)}
                                        className="hover:bg-gray-100"
                                    >
                                        <X className="w-5 h-5" />
                                    </Button>
                                </div>

                                {/* גודל גופן */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="font-semibold text-gray-700">גודל טקסט</span>
                                        <span className="text-sm text-gray-500">{settings.fontSize}%</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Button
                                            onClick={decreaseFontSize}
                                            variant="outline"
                                            size="icon"
                                            disabled={settings.fontSize <= 80}
                                            className="hover:bg-gray-100"
                                        >
                                            <ZoomOut className="w-5 h-5" />
                                        </Button>
                                        <div className="flex-1 bg-gray-200 h-2 rounded-full overflow-hidden">
                                            <div
                                                className="bg-blue-600 h-full transition-all"
                                                style={{ width: `${((settings.fontSize - 80) / 70) * 100}%` }}
                                            />
                                        </div>
                                        <Button
                                            onClick={increaseFontSize}
                                            variant="outline"
                                            size="icon"
                                            disabled={settings.fontSize >= 150}
                                            className="hover:bg-gray-100"
                                        >
                                            <ZoomIn className="w-5 h-5" />
                                        </Button>
                                    </div>
                                </div>

                                {/* ניגודיות גבוהה */}
                                <div className="space-y-2">
                                    <Button
                                        onClick={() => toggleSetting('highContrast')}
                                        className={`w-full justify-start gap-3 h-auto py-4 ${
                                            settings.highContrast
                                                ? 'bg-blue-100 border-2 border-blue-600 text-blue-900 hover:bg-blue-200'
                                                : 'bg-gray-50 border-2 border-gray-200 text-gray-700 hover:bg-gray-100'
                                        }`}
                                        variant="outline"
                                    >
                                        <Contrast className="w-5 h-5" />
                                        <div className="flex-1 text-right">
                                            <div className="font-semibold">ניגודיות גבוהה</div>
                                            <div className="text-xs opacity-80">מצב צבעים שחור-לבן</div>
                                        </div>
                                    </Button>
                                </div>

                                {/* פונט לדיסלקטים */}
                                <div className="space-y-2">
                                    <Button
                                        onClick={() => toggleSetting('dyslexicFont')}
                                        className={`w-full justify-start gap-3 h-auto py-4 ${
                                            settings.dyslexicFont
                                                ? 'bg-blue-100 border-2 border-blue-600 text-blue-900 hover:bg-blue-200'
                                                : 'bg-gray-50 border-2 border-gray-200 text-gray-700 hover:bg-gray-100'
                                        }`}
                                        variant="outline"
                                    >
                                        <Type className="w-5 h-5" />
                                        <div className="flex-1 text-right">
                                            <div className="font-semibold">פונט לדיסלקטים</div>
                                            <div className="text-xs opacity-80">גופן קריא יותר</div>
                                        </div>
                                    </Button>
                                </div>

                                {/* הדגשת קישורים */}
                                <div className="space-y-2">
                                    <Button
                                        onClick={() => toggleSetting('highlightLinks')}
                                        className={`w-full justify-start gap-3 h-auto py-4 ${
                                            settings.highlightLinks
                                                ? 'bg-blue-100 border-2 border-blue-600 text-blue-900 hover:bg-blue-200'
                                                : 'bg-gray-50 border-2 border-gray-200 text-gray-700 hover:bg-gray-100'
                                        }`}
                                        variant="outline"
                                    >
                                        <LinkIcon className="w-5 h-5" />
                                        <div className="flex-1 text-right">
                                            <div className="font-semibold">הדגשת קישורים</div>
                                            <div className="text-xs opacity-80">קישורים ברורים וצבעוניים</div>
                                        </div>
                                    </Button>
                                </div>

                                {/* הפחתת אנימציות */}
                                <div className="space-y-2">
                                    <Button
                                        onClick={() => toggleSetting('reduceAnimations')}
                                        className={`w-full justify-start gap-3 h-auto py-4 ${
                                            settings.reduceAnimations
                                                ? 'bg-blue-100 border-2 border-blue-600 text-blue-900 hover:bg-blue-200'
                                                : 'bg-gray-50 border-2 border-gray-200 text-gray-700 hover:bg-gray-100'
                                        }`}
                                        variant="outline"
                                    >
                                        <Sparkles className="w-5 h-5" />
                                        <div className="flex-1 text-right">
                                            <div className="font-semibold">הפחתת אנימציות</div>
                                            <div className="text-xs opacity-80">עצור תנועות מהבהבות</div>
                                        </div>
                                    </Button>
                                </div>

                                {/* איפוס */}
                                <Button
                                    onClick={resetSettings}
                                    variant="outline"
                                    className="w-full gap-2 border-2 border-red-300 text-red-700 hover:bg-red-50"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                    איפוס להגדרות ברירת מחדל
                                </Button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* CSS גלובלי */}
            <style>{`
                /* תפריט נגישות - תמיד גלוי ולא מושפע */
                .accessibility-menu-panel {
                    position: fixed !important;
                    z-index: 2147483647 !important;
                    background-color: white !important;
                }
                
                .accessibility-menu-panel,
                .accessibility-menu-panel *,
                .accessibility-overlay {
                    background-color: initial !important;
                    color: initial !important;
                    border-color: initial !important;
                    filter: none !important;
                }
                
                .accessibility-overlay {
                    z-index: 2147483646 !important;
                }
                
                /* ניגודיות גבוהה - לא משפיע על תפריט הנגישות */
                .high-contrast:not(.accessibility-menu-panel):not(.accessibility-overlay) {
                    background-color: #ffffff !important;
                }
                
                .high-contrast *:not(.accessibility-menu-panel):not(.accessibility-menu-panel *):not(.accessibility-overlay):not(button):not([role="button"]):not(a) {
                    background-color: #ffffff !important;
                    color: #000000 !important;
                }
                
                .high-contrast button:not(.accessibility-menu-panel *):not(.accessibility-overlay),
                .high-contrast [role="button"]:not(.accessibility-menu-panel *):not(.accessibility-overlay),
                .high-contrast a:not(.accessibility-menu-panel *):not(.accessibility-overlay) {
                    background-color: #000000 !important;
                    color: #ffffff !important;
                    border: 2px solid #000000 !important;
                }
                
                .high-contrast button:hover:not(.accessibility-menu-panel *),
                .high-contrast a:hover:not(.accessibility-menu-panel *) {
                    background-color: #333333 !important;
                }
                
                .high-contrast img:not(.accessibility-menu-panel *) {
                    filter: grayscale(100%) contrast(1.2);
                }
                
                .high-contrast *:not(.accessibility-menu-panel):not(.accessibility-menu-panel *):not(.accessibility-overlay) {
                    border-color: #000000 !important;
                }

                /* פונט לדיסלקטים */
                .dyslexic-font * {
                    font-family: 'Arial', 'Helvetica', sans-serif !important;
                    letter-spacing: 0.05em !important;
                    line-height: 1.8 !important;
                }

                /* הדגשת קישורים */
                .highlight-links a {
                    background-color: yellow !important;
                    color: black !important;
                    text-decoration: underline !important;
                    font-weight: bold !important;
                    padding: 2px 4px !important;
                }

                /* הפחתת אנימציות */
                .reduce-animations * {
                    animation: none !important;
                    transition: none !important;
                }
            `}</style>
        </>
    );
}