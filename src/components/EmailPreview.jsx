import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createPageUrl } from '@/utils';

export default function EmailPreview({ isOpen, onClose, user, business, emailType = 'promotion' }) {
    if (!business || !user) return null;

    const createBusinessSlug = (name) => {
        if (!name) return 'business';
        return name.trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FF\w-]/g, '');
    };
    const slug = createBusinessSlug(business.name);
    const businessUrl = `${window.location.origin}${createPageUrl("Business")}?id=${business.id}&name=${encodeURIComponent(slug)}`;
    const businessImage = business.image_urls && business.image_urls.length > 0 ? business.image_urls[0] : '';

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>תצוגה מקדימה - {emailType === 'recommendation' ? 'מייל בקשת המלצה' : 'מייל פרסומי'}</DialogTitle>
                </DialogHeader>
                <div dir="rtl" style={{ fontFamily: 'Arial, sans-serif', textAlign: 'right', lineHeight: 1.6 }}>
                    <div style={{ background: '#f9fafb', padding: '20px', borderRadius: '8px' }}>
                        {emailType === 'recommendation' ? (
                            <>
                                <h2 style={{ color: '#8b5cf6', marginTop: 0 }}>שלום יקר/ה!</h2>
                                <p>אני בעל/ת העסק <strong>{business.name}</strong>.</p>
                                <p>שמחתי מאוד לשרת אותך ומקווה שהשירות עמד בציפיותיך!</p>
                                
                                <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '16px', padding: '24px', margin: '24px 0', color: 'white', textAlign: 'center' }}>
                                    {businessImage && (
                                        <div style={{ marginBottom: '20px' }}>
                                            <img src={businessImage} alt={business.name} style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '12px', objectFit: 'cover' }} />
                                        </div>
                                    )}
                                    <h3 style={{ marginTop: 0, fontSize: '24px' }}>💜 נשמח מאוד להמלצה שלך</h3>
                                    <p style={{ fontSize: '16px', margin: '16px 0' }}>ההמלצות שלך עוזרות לנו להמשיך לצמוח ולשפר את השירות</p>
                                </div>
                                
                                <div style={{ textAlign: 'center', margin: '32px 0' }}>
                                    <a href={businessUrl} style={{ background: '#8b5cf6', color: 'white', padding: '16px 32px', textDecoration: 'none', borderRadius: '12px', display: 'inline-block', fontWeight: 'bold', fontSize: '18px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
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
                                
                                <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '16px', padding: '24px', margin: '24px 0', color: 'white' }}>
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
                                    <a href={businessUrl} style={{ background: '#8b5cf6', color: 'white', padding: '16px 32px', textDecoration: 'none', borderRadius: '12px', display: 'inline-block', fontWeight: 'bold', fontSize: '18px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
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
                </div>
            </DialogContent>
        </Dialog>
    );
}