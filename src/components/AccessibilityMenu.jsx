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

export default function AccessibilityMenu() {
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
            {/* כפתור צף */}
            <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="fixed right-2 top-1/2 -translate-y-1/2 z-50"
            >
                <Button
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-2xl hover:shadow-blue-500/50 transition-all p-1"
                    aria-label="תפריט נגישות"
                >
                    <Accessibility className="w-full h-full text-white" strokeWidth={2.5} />
                </Button>
            </motion.div>

            {/* תפריט נגישות */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* רקע כהה */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/50 z-40"
                            onClick={() => setIsOpen(false)}
                        />
                        
                        {/* פאנל צדדי */}
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25 }}
                            className="fixed right-0 top-0 bottom-0 w-80 bg-white shadow-2xl z-50 overflow-y-auto"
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
                /* ניגודיות גבוהה - כללים חזקים מאוד */
                .high-contrast * {
                    background-color: #ffffff !important;
                    background-image: none !important;
                    background: #ffffff !important;
                    color: #000000 !important;
                    border-color: #000000 !important;
                    box-shadow: none !important;
                }
                
                /* כפתורים, קישורים ואלמנטים אינטראקטיביים - שחור עם טקסט לבן */
                .high-contrast button,
                .high-contrast a,
                .high-contrast [role="button"],
                .high-contrast input[type="submit"],
                .high-contrast input[type="button"] {
                    background-color: #000000 !important;
                    background-image: none !important;
                    background: #000000 !important;
                    color: #ffffff !important;
                    border: 2px solid #000000 !important;
                }
                
                /* טקסט בתוך כפתורים - לבן תמיד */
                .high-contrast button *,
                .high-contrast a *,
                .high-contrast [role="button"] * {
                    color: #ffffff !important;
                }
                
                .high-contrast button:hover,
                .high-contrast a:hover {
                    background: #333333 !important;
                    background-color: #333333 !important;
                }
                
                /* שדות קלט */
                .high-contrast input,
                .high-contrast textarea,
                .high-contrast select {
                    background: #ffffff !important;
                    background-color: #ffffff !important;
                    color: #000000 !important;
                    border: 2px solid #000000 !important;
                }
                
                /* תמונות וסמלים */
                .high-contrast img {
                    filter: grayscale(100%) contrast(1.5);
                    border: 2px solid #000000 !important;
                }
                
                .high-contrast svg {
                    filter: invert(0);
                }
                
                /* גרדיאנטים */
                .high-contrast [class*="gradient"],
                .high-contrast [class*="bg-gradient"] {
                    background: #ffffff !important;
                    background-color: #ffffff !important;
                    background-image: none !important;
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