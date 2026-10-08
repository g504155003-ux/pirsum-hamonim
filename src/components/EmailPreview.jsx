import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { Button } from '@/components/ui/button';
import { Palette, Save, Wand2 } from 'lucide-react';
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

export default function EmailPreview({ isOpen, onClose, user, business, emailType = 'promotion', linkUrlOverride = null, landingHtmlOverride = null, savedDesignHtml = null, onDesign = null }) {
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [selectedTheme, setSelectedTheme] = useState(0);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!business) return;
        if (business.email_theme_index !== undefined && business.email_theme_index !== null) {
            setSelectedTheme(business.email_theme_index);
        }
    }, [business]);

    if (!business || !user) return null;

    const businessUrl = linkUrlOverride || `${window.location.origin}${createBusinessUrl(business.id, business.name)}`;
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
                        <DialogTitle>תצוגה מקדימה - {landingHtmlOverride ? 'מייל דף הנחיתה' : (emailType === 'recommendation' ? 'מייל בקשת המלצה' : 'מייל פרסומי')}</DialogTitle>
                        {!landingHtmlOverride &&
                        <div className="flex items-center gap-2">
                            {onDesign &&
                            <Button
                                onClick={onDesign}
                                className="gap-2 bg-teal-600 hover:bg-teal-700"
                            >
                                <Wand2 className="w-4 h-4" />
                                עצב
                            </Button>}
                            <Button
                                onClick={() => setShowColorPicker(!showColorPicker)}
                                variant="outline"
                                className="gap-2"
                            >
                                <Palette className="w-4 h-4" />
                                התאמת עיצוב
                            </Button>
                        </div>}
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
                            {/* Body - ללא Header */}
                            <div style={{ padding: '40px 30px', color: '#334155', fontSize: '16px', backgroundColor: '#ffffff' }}>
                                {landingHtmlOverride ? (
                                <div dangerouslySetInnerHTML={{ __html: landingHtmlOverride }} />
                            ) : savedDesignHtml ? (
                                <div dangerouslySetInnerHTML={{ __html: savedDesignHtml }} />
                            ) : emailType === 'recommendation' ? (
                            <>
                                <h1 style={{ color: '#0f172a', fontSize: '28px', fontWeight: 800, margin: '0 0 16px 0', lineHeight: 1.2 }}>שלום יקר/ה!</h1>
                                <p>אני בעל/ת העסק <strong>"{business.name}"</strong>.</p>
                                <p>שמחתי מאוד לשרת אותך ומקווה שהשירות עמד בציפיותיך!</p>
                                
                                <div style={{ 
                                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                                    borderRadius: '16px', 
                                    padding: '30px', 
                                    color: 'white', 
                                    boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                    margin: '24px 0',
                                    textAlign: 'center' 
                                }}>
                                    {businessImage && (
                                        <div style={{ marginBottom: '20px' }}>
                                            <img src={businessImage} alt={business.name} style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '12px', objectFit: 'cover' }} />
                                        </div>
                                    )}
                                    <h3 style={{ marginTop: 0, fontSize: '24px', color: 'white' }}>💜 נשמח מאוד להמלצה שלך</h3>
                                    <p style={{ fontSize: '16px', margin: '16px 0', opacity: 0.9 }}>ההמלצות שלך עוזרות לנו להמשיך לצמוח ולשפר את השירות</p>
                                </div>
                                
                                <div style={{ textAlign: 'center', margin: '32px 0' }}>
                                    <a href={businessUrl} style={{ display: 'inline-block', backgroundColor: '#14b8a6', color: 'white', padding: '14px 32px', borderRadius: '50px', textDecoration: 'none', fontWeight: 700, fontSize: '18px', boxShadow: '0 4px 10px rgba(20, 184, 166, 0.3)', transition: 'all 0.3s ease' }}>
                                        👉 לחץ כאן להמליץ
                                    </a>
                                </div>
                                
                                <div style={{ padding: '20px', borderRadius: '12px', margin: '24px 0', borderRight: '4px solid #f59e0b', backgroundColor: '#fffbeb' }}>
                                    <p style={{ color: '#92400e', fontSize: '13px', margin: 0, lineHeight: 1.5 }}>
                                        💬 <strong>יש לך שאלות?</strong> תשובה למייל זה תגיע ישירות אליי.
                                    </p>
                                </div>
                            </>
                        ) : (
                            <>
                                <h1 style={{ textAlign: 'center', color: '#0f172a', fontSize: '28px', fontWeight: 800, margin: '0 0 16px 0' }}>המלצה חמה בשבילך ✨</h1>
                                <p style={{ textAlign: 'center', marginBottom: '30px' }}>{business.name} חושב/ת שהעסק הזה בדיוק בשבילך:</p>
                                
                                <div style={{ 
                                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                                    borderRadius: '16px', 
                                    padding: '30px', 
                                    color: 'white', 
                                    boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                    position: 'relative',
                                    overflow: 'hidden',
                                    marginBottom: '30px'
                                }}>
                                    <div style={{ position: 'absolute', top: '-20px', left: '-20px', width: '100px', height: '100px', background: '#14b8a6', opacity: 0.1, borderRadius: '50%' }}></div>
                                    
                                    {businessImage && (
                                        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                                            <img src={businessImage} alt={business.name} style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '12px', objectFit: 'cover' }} />
                                        </div>
                                    )}
                                    
                                    <h2 style={{ color: 'white', marginTop: 0, fontSize: '26px', borderBottom: '2px solid #14b8a6', display: 'inline-block', paddingBottom: '10px' }}>{business.name}</h2>
                                    <p style={{ fontSize: '16px', opacity: 0.9, margin: '20px 0' }}>{business.description}</p>
                                    
                                    {business.locations && business.locations.length > 0 && (
                                        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                                            <span style={{ background: 'rgba(255,255,255,0.1)', padding: '5px 12px', borderRadius: '20px', fontSize: '14px' }}>📍 {business.locations.join(', ')}</span>
                                        </div>
                                    )}
                                </div>
                                
                                <div style={{ textAlign: 'center' }}>
                                    <a href={businessUrl} style={{ display: 'inline-block', backgroundColor: '#14b8a6', color: 'white', padding: '14px 32px', borderRadius: '50px', textDecoration: 'none', fontWeight: 700, fontSize: '18px', boxShadow: '0 4px 10px rgba(20, 184, 166, 0.3)', transition: 'all 0.3s ease' }}>
                                        לפרטים נוספים וצפייה בעסק
                                    </a>
                                </div>
                                
                                <p style={{ textAlign: 'center', fontSize: '14px', color: '#94a3b8', marginTop: '30px' }}>
                                    "פרסום המונים" - הקהילה של העסקים החרדיים
                                </p>
                            </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}