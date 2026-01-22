import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Palette, Save } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const COLOR_THEMES = [
    {
        name: 'סגול קלאסי',
        gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        button: '#8b5cf6',
        pattern: ''
    },
    {
        name: 'כחול אלגנטי',
        gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        button: '#0ea5e9',
        pattern: ''
    },
    {
        name: 'ירוק טבעי',
        gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        button: '#10b981',
        pattern: ''
    },
    {
        name: 'כתום חם',
        gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        button: '#f97316',
        pattern: ''
    },
    {
        name: 'ורוד עדין',
        gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
        button: '#ec4899',
        pattern: ''
    },
    {
        name: 'אדום אנרגטי',
        gradient: 'linear-gradient(135deg, #ff6b6b 0%, #feca57 100%)',
        button: '#ef4444',
        pattern: ''
    },
    {
        name: 'טורקיז מרענן',
        gradient: 'linear-gradient(135deg, #13547a 0%, #80d0c7 100%)',
        button: '#06b6d4',
        pattern: ''
    },
    {
        name: 'זהב מלכותי',
        gradient: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
        button: '#d97706',
        pattern: ''
    },
    {
        name: 'כחול-סגול',
        gradient: 'linear-gradient(135deg, #8e2de2 0%, #4a00e0 100%)',
        button: '#7c3aed',
        pattern: ''
    },
    {
        name: 'ורוד-סגול',
        gradient: 'linear-gradient(135deg, #c471f5 0%, #fa71cd 100%)',
        button: '#d946ef',
        pattern: ''
    },
    {
        name: 'סגול + כוכבים',
        gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        button: '#8b5cf6',
        pattern: 'radial-gradient(circle at 20% 50%, white 2px, transparent 2px), radial-gradient(circle at 60% 20%, white 1px, transparent 1px), radial-gradient(circle at 80% 70%, white 2px, transparent 2px), radial-gradient(circle at 30% 80%, white 1px, transparent 1px)'
    },
    {
        name: 'כחול + נקודות',
        gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        button: '#0ea5e9',
        pattern: 'radial-gradient(circle at 10% 20%, rgba(255,255,255,0.3) 1px, transparent 1px), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.3) 1px, transparent 1px), radial-gradient(circle at 50% 50%, rgba(255,255,255,0.2) 2px, transparent 2px)'
    }
];

export default function EmailPreview({ isOpen, onClose, user, business, emailType = 'promotion' }) {
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [selectedTheme, setSelectedTheme] = useState(0);
    const [isSaving, setIsSaving] = useState(false);

    if (!business || !user) return null;

    useEffect(() => {
        if (business.email_theme_index !== undefined && business.email_theme_index !== null) {
            setSelectedTheme(business.email_theme_index);
        }
    }, [business]);

    const createBusinessSlug = (name) => {
        if (!name) return 'business';
        return name.trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FF\w-]/g, '');
    };
    const slug = createBusinessSlug(business.name);
    const businessUrl = `${window.location.origin}${createPageUrl("Business")}?id=${business.id}&name=${encodeURIComponent(slug)}`;
    const businessImage = business.image_urls && business.image_urls.length > 0 ? business.image_urls[0] : '';

    const currentTheme = COLOR_THEMES[selectedTheme];

    const handleSaveTheme = async () => {
        setIsSaving(true);
        try {
            await base44.entities.Business.update(business.id, {
                email_theme_index: selectedTheme
            });
            alert('✅ הצבעים נשמרו בהצלחה! המיילים הבאים ישתמשו בעיצוב החדש');
        } catch (error) {
            console.error('Failed to save theme:', error);
            alert('שגיאה בשמירת העיצוב');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <DialogTitle>תצוגה מקדימה - {emailType === 'recommendation' ? 'מייל בקשת המלצה' : 'מייל פרסומי'}</DialogTitle>
                        <Button
                            onClick={() => setShowColorPicker(!showColorPicker)}
                            variant="outline"
                            className="gap-2"
                        >
                            <Palette className="w-4 h-4" />
                            התאמת עיצוב
                        </Button>
                    </div>
                </DialogHeader>
                
                <div className="flex gap-6">
                    {/* Color Picker Sidebar */}
                    {showColorPicker && (
                        <div className="w-64 flex-shrink-0 border-l pl-4">
                            <h3 className="font-bold text-lg mb-4 text-right">בחר עיצוב למייל</h3>
                            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                                {COLOR_THEMES.map((theme, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setSelectedTheme(index)}
                                        className={`w-full text-right p-3 rounded-lg border-2 transition-all ${
                                            selectedTheme === index ? 'border-purple-500 shadow-lg' : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div 
                                                className="w-12 h-12 rounded-lg flex-shrink-0" 
                                                style={{ 
                                                    background: theme.gradient,
                                                    backgroundImage: theme.pattern ? `${theme.pattern}, ${theme.gradient}` : theme.gradient,
                                                    backgroundSize: theme.pattern ? '100px 100px, 100%' : '100%'
                                                }}
                                            />
                                            <div className="flex-1">
                                                <p className="font-semibold text-sm">{theme.name}</p>
                                                <div 
                                                    className="w-full h-2 rounded mt-1" 
                                                    style={{ background: theme.button }}
                                                />
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                            <Button
                                onClick={handleSaveTheme}
                                disabled={isSaving}
                                className="w-full mt-4 bg-purple-600 hover:bg-purple-700"
                            >
                                <Save className="w-4 h-4 ml-2" />
                                {isSaving ? 'שומר...' : 'שמור עיצוב'}
                            </Button>
                            <p className="text-xs text-gray-500 mt-2 text-right">
                                העיצוב ישמר וישתמש בכל המיילים הבאים
                            </p>
                        </div>
                    )}
                    
                    {/* Email Preview */}
                    <div className="flex-1 bg-gray-100 p-8 rounded-xl overflow-y-auto max-h-[70vh]">
                        <div dir="rtl" style={{ 
                            fontFamily: "'Heebo', 'Assistant', Arial, sans-serif", 
                            textAlign: 'right', 
                            lineHeight: 1.6,
                            maxWidth: '600px',
                            margin: '0 auto',
                            backgroundColor: '#ffffff',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
                        }}>
                            {/* Header */}
                            <div style={{ backgroundColor: '#0f172a', padding: '20px', textAlign: 'center' }}>
                                <div style={{ color: 'white', fontSize: '24px', fontWeight: '800', letterSpacing: '1px' }}>פרסום המונים</div>
                            </div>

                            {/* Body */}
                            <div style={{ padding: '40px 30px', color: '#334155', fontSize: '16px' }}>
                                {emailType === 'recommendation' ? (
                            <>
                                <h2 style={{ color: '#8b5cf6', marginTop: 0 }}>שלום יקר/ה!</h2>
                                <p>אני בעל/ת העסק <strong>{business.name}</strong>.</p>
                                <p>שמחתי מאוד לשרת אותך ומקווה שהשירות עמד בציפיותיך!</p>
                                
                                <div style={{ 
                                    background: currentTheme.gradient,
                                    backgroundImage: currentTheme.pattern ? `${currentTheme.pattern}, ${currentTheme.gradient}` : currentTheme.gradient,
                                    backgroundSize: currentTheme.pattern ? '100px 100px, 100%' : '100%',
                                    borderRadius: '16px', 
                                    padding: '24px', 
                                    margin: '24px 0', 
                                    color: 'white', 
                                    textAlign: 'center' 
                                }}>
                                    {businessImage && (
                                        <div style={{ marginBottom: '20px' }}>
                                            <img src={businessImage} alt={business.name} style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '12px', objectFit: 'cover' }} />
                                        </div>
                                    )}
                                    <h3 style={{ marginTop: 0, fontSize: '24px' }}>💜 נשמח מאוד להמלצה שלך</h3>
                                    <p style={{ fontSize: '16px', margin: '16px 0' }}>ההמלצות שלך עוזרות לנו להמשיך לצמוח ולשפר את השירות</p>
                                </div>
                                
                                <div style={{ textAlign: 'center', margin: '32px 0' }}>
                                    <a href={businessUrl} style={{ background: currentTheme.button, color: 'white', padding: '16px 32px', textDecoration: 'none', borderRadius: '12px', display: 'inline-block', fontWeight: 'bold', fontSize: '18px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                                        👉 לחץ כאן להמליץ על {business.name}
                                    </a>
                                </div>
                                
                                <div style={{ backgroundColor: '#f3f4f6', borderRadius: '12px', padding: '20px', margin: '24px 0' }}>
                                    <h4 style={{ color: '#4b5563', marginTop: 0 }}>איך זה עובד?</h4>
                                    <ol style={{ color: '#6b7280', fontSize: '14px', lineHeight: 1.8 }}>
                                        <li>לחץ על הכפתור למעלה</li>
                                        <li>תגיע לדף העסק שלנו באתר "פרסום המונים"</li>
                                        <li>כתוב כמה מילים על החוויה שלך</li>
                                        <li>זהו! זה לוקח פחות מדקה 😊</li>
                                    </ol>
                                </div>
                                
                                <div style={{ backgroundColor: '#e0e7ff', borderRadius: '12px', padding: '20px', margin: '24px 0' }}>
                                    <h4 style={{ color: '#4338ca', marginTop: 0 }}>💡 מה זה "פרסום המונים"?</h4>
                                    <p style={{ color: '#4338ca', fontSize: '14px', lineHeight: 1.6 }}>
                                        פרסום המונים הוא אתר חדש שמרכז עסקים חרדיים איכותיים במקום אחד. 
                                        כשאתם כותבים המלצה, אתם עוזרים לעסקים מהקהילה לצמוח ולהתפתח!
                                    </p>
                                    <p style={{ color: '#4338ca', fontSize: '14px', marginTop: '12px' }}>
                                        <strong>גם אתם בעלי עסק?</strong> תוכלו להצטרף ולפרסם את העסק שלכם בחינם!
                                    </p>
                                    <div style={{ textAlign: 'center', margin: '12px 0' }}>
                                        <a href={`${window.location.origin}${createPageUrl("Home")}`} style={{ color: '#4338ca', textDecoration: 'none', fontWeight: 'bold' }}>
                                            🏪 גלו עסקים נוספים באתר
                                        </a>
                                    </div>
                                </div>
                                
                                <div style={{ backgroundColor: '#fef3c7', border: '2px solid #f59e0b', borderRadius: '12px', padding: '16px', margin: '24px 0' }}>
                                    <p style={{ color: '#92400e', fontSize: '13px', margin: 0, lineHeight: 1.5 }}>
                                        💬 <strong>יש לך שאלות או הערות?</strong> תשובה למייל זה תגיע ישירות אליי - אשמח לשמוע!
                                    </p>
                                </div>
                                
                                <p style={{ marginTop: '24px' }}>תודה רבה על התמיכה שלך! 🙏</p>
                                <p style={{ fontWeight: 'bold' }}>{business.name}</p>
                                
                                <p style={{ color: '#9ca3af', fontSize: '12px', marginTop: '32px', borderTop: '1px solid #e5e7eb', paddingTop: '16px' }}>
                                    קיבלת מייל זה כי השתמשת בשירותי {business.name}. 
                                    אם יש בעיה או שאלה, פשוט תענה למייל זה.
                                </p>
                            </>
                        ) : (
                            <>
                                <h2 style={{ color: '#8b5cf6', marginTop: 0 }}>שלום!</h2>
                                <p>{business.name} חושב/ת שהעסק שלו יכול לעניין אותך:</p>
                                
                                <div style={{ 
                                    background: currentTheme.gradient,
                                    backgroundImage: currentTheme.pattern ? `${currentTheme.pattern}, ${currentTheme.gradient}` : currentTheme.gradient,
                                    backgroundSize: currentTheme.pattern ? '100px 100px, 100%' : '100%',
                                    borderRadius: '16px', 
                                    padding: '24px', 
                                    margin: '24px 0', 
                                    color: 'white' 
                                }}>
                                    {businessImage && (
                                        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                                            <img src={businessImage} alt={business.name} style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '12px', objectFit: 'cover' }} />
                                        </div>
                                    )}
                                    <h3 style={{ marginTop: 0, fontSize: '24px' }}>{business.name}</h3>
                                    <p style={{ fontSize: '16px', margin: '16px 0' }}>{business.description}</p>
                                    {business.locations && business.locations.length > 0 && (
                                        <p style={{ fontSize: '14px', opacity: 0.9 }}>📍 {business.locations.join(', ')}</p>
                                    )}
                                </div>
                                
                                <div style={{ textAlign: 'center', margin: '32px 0' }}>
                                    <a href={businessUrl} style={{ background: currentTheme.button, color: 'white', padding: '16px 32px', textDecoration: 'none', borderRadius: '12px', display: 'inline-block', fontWeight: 'bold', fontSize: '18px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                                        לחץ כאן לצפייה בעסק
                                    </a>
                                </div>
                                
                                <div style={{ backgroundColor: '#e0e7ff', border: '2px solid #8b5cf6', borderRadius: '12px', padding: '16px', margin: '20px 0', textAlign: 'center' }}>
                                    <p style={{ color: '#5b21b6', fontSize: '16px', fontWeight: 'bold', margin: 0, lineHeight: 1.5 }}>
                                        העסק {business.name} מפורסם ב"פרסום המונים" - פלטפורמת פרסום עסקים ונותני שירות למגזר החרדי
                                    </p>
                                </div>
                                
                                <div style={{ backgroundColor: '#f3f4f6', borderRadius: '12px', padding: '20px', margin: '24px 0' }}>
                                    <h4 style={{ color: '#4b5563', marginTop: 0 }}>💡 מה זה "פרסום המונים"?</h4>
                                    <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: 1.6 }}>
                                        "פרסום המונים" היא קהילה של עסקים חרדיים שמפרסמים אחד את השני. 
                                        כל בעל עסק מקדם את הפלטפורמה ל-7 אנשי קשר בחודש, ובתמורה - העסק שלו מופיע באתר ומקבל חשיפה.
                                    </p>
                                    <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '12px' }}>
                                        <strong>✨ מיזם חדש!</strong> זהו פרויקט חדש שמתחיל עכשיו, ואנחנו שמחים שאתם חלק ממנו.
                                    </p>
                                    <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '12px' }}>
                                        <strong>אם אתם בעלי עסק:</strong> תוכלו לפרסם את העסק שלכם בחינם (100 העסקים הראשונים) ולקבל חשיפה.
                                    </p>
                                    <div style={{ textAlign: 'center', margin: '12px 0' }}>
                                        <a href={`${window.location.origin}${createPageUrl("Dashboard")}`} style={{ color: '#8b5cf6', textDecoration: 'none', fontWeight: 'bold' }}>
                                            👉 לחץ כאן להצטרפות לפרסום המונים
                                        </a>
                                    </div>
                                    <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '12px' }}>
                                        <strong>אם אתם צרכנים:</strong> תוכלו למצוא מגוון עסקים חרדיים איכותיים במקום אחד, לגלות שירותים חדשים ולתמוך בעסקים מהקהילה.
                                    </p>
                                    <div style={{ textAlign: 'center', margin: '12px 0' }}>
                                        <a href={`${window.location.origin}${createPageUrl("Home")}`} style={{ color: '#8b5cf6', textDecoration: 'none', fontWeight: 'bold' }}>
                                            🏪 לחץ כאן לצפייה בכל העסקים
                                        </a>
                                    </div>
                                </div>
                                
                                <div style={{ backgroundColor: '#fef3c7', border: '2px solid #f59e0b', borderRadius: '12px', padding: '16px', margin: '24px 0' }}>
                                    <p style={{ color: '#92400e', fontSize: '13px', margin: 0, lineHeight: 1.5 }}>
                                        💬 <strong>רוצה לענות?</strong> לחיצה על כפתור "תשובה" במייל תשלח את התגובה ישירות ל-{business.name}, ולא לצוות "פרסום המונים".
                                    </p>
                                </div>
                                
                                <p style={{ color: '#9ca3af', fontSize: '12px', marginTop: '32px', borderTop: '1px solid #e5e7eb', paddingTop: '16px' }}>
                                    קיבלת מייל זה כי {business.name} חשב שזה יעניין אותך. 
                                    אם אינך מעוניין לקבל מיילים נוספים, אנא עדכן את {business.name}.
                                </p>
                            </>
                                )}
                            </div>

                            {/* Footer */}
                            <div style={{ backgroundColor: '#f8fafc', padding: '20px', textAlign: 'center', fontSize: '13px', color: '#94a3b8', borderTop: '1px solid #e2e8f0' }}>
                                <p style={{ margin: 0 }}>הודעה זו נשלחה באופן אוטומטי ממערכת פרסום המונים</p>
                                <p style={{ margin: '10px 0' }}>
                                    <span style={{ color: '#14b8a6', fontWeight: '600', cursor: 'pointer' }}>הסרה מרשימת התפוצה</span>
                                </p>
                                <p style={{ margin: '5px 0 0 0' }}>© {new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
                            </div>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}