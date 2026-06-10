import React from 'react';
import { Phone, Globe, MapPin } from 'lucide-react';

export default function BusinessSinglePdfLayout({ business }) {
    const today = new Date().toLocaleDateString('he-IL', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    return (
        <div dir="rtl" style={{ padding: '30px', fontFamily: 'Arial, sans-serif', maxWidth: '800px', margin: '0 auto' }}>
            <style>{`
                @media print {
                    body { margin: 0; padding: 0; }
                    .no-print { display: none !important; }
                    @page { margin: 15mm; }
                }
                .pdf-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding-bottom: 20px;
                    border-bottom: 3px solid #0d9488;
                    margin-bottom: 28px;
                }
                .logo-text {
                    font-size: 26px;
                    font-weight: 900;
                    color: #0f172a;
                    letter-spacing: -0.5px;
                }
                .logo-dot { color: #0d9488; }
                .site-url {
                    color: #0d9488;
                    font-size: 13px;
                    text-decoration: none;
                }
                .business-name {
                    font-size: 30px;
                    font-weight: 900;
                    color: #0f172a;
                    margin-bottom: 10px;
                }
                .category-badge {
                    display: inline-block;
                    background: #f0fdfa;
                    color: #0d9488;
                    border: 1px solid #99f6e4;
                    padding: 3px 12px;
                    border-radius: 20px;
                    font-size: 13px;
                    font-weight: 600;
                    margin-left: 6px;
                    margin-bottom: 6px;
                }
                .info-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    color: #374151;
                    font-size: 14px;
                    margin-bottom: 8px;
                }
                .info-icon { color: #0d9488; flex-shrink: 0; }
                .section-title {
                    font-size: 16px;
                    font-weight: 700;
                    color: #0f172a;
                    border-bottom: 2px solid #e5e7eb;
                    padding-bottom: 6px;
                    margin-bottom: 12px;
                    margin-top: 24px;
                }
                .description-text {
                    color: #4b5563;
                    line-height: 1.8;
                    font-size: 15px;
                    white-space: pre-wrap;
                }
                .images-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 10px;
                    margin-top: 12px;
                }
                .business-img {
                    width: 100%;
                    aspect-ratio: 4/3;
                    object-fit: cover;
                    border-radius: 8px;
                    border: 1px solid #e5e7eb;
                }
                .footer {
                    margin-top: 40px;
                    padding-top: 16px;
                    border-top: 2px solid #e5e7eb;
                    text-align: center;
                    color: #9ca3af;
                    font-size: 12px;
                }
            `}</style>

            {/* Header - לוגו + תאריך */}
            <div className="pdf-header">
                <div>
                    <div className="logo-text">
                        פרסום המונים<span className="logo-dot">.</span>
                    </div>
                    <div style={{ color: '#6b7280', fontSize: '12px', marginTop: '2px' }}>
                        הפלטפורמה המובילה לעסקים בקהילה
                    </div>
                </div>
                <div style={{ textAlign: 'left' }}>
                    <a href="https://pirsum-hamonim.com" className="site-url">
                        pirsum-hamonim.com
                    </a>
                    <div style={{ color: '#9ca3af', fontSize: '11px', marginTop: '4px' }}>
                        הופק ב: {today}
                    </div>
                </div>
            </div>

            {/* שם עסק + קטגוריות */}
            <div className="business-name">{business.name}</div>

            {business.categories && business.categories.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                    {business.categories.map((cat, i) => (
                        <span key={i} className="category-badge">{cat}</span>
                    ))}
                </div>
            )}

            {/* מיקום */}
            {business.locations && business.locations.length > 0 && (
                <div className="info-row">
                    <MapPin size={16} className="info-icon" />
                    <span>{business.locations.join(', ')}</span>
                </div>
            )}

            {/* כתובות */}
            {business.addresses && business.addresses.length > 0 && (
                <div className="info-row">
                    <MapPin size={16} className="info-icon" />
                    <span>
                        {business.addresses.map(a =>
                            a.address || [a.street, a.number, a.city].filter(Boolean).join(' ')
                        ).join(' | ')}
                    </span>
                </div>
            )}

            {/* טלפונים */}
            {business.phone_numbers && business.phone_numbers.length > 0 && (
                <div className="info-row">
                    <Phone size={16} className="info-icon" />
                    <span>
                        {business.phone_numbers.map(p =>
                            typeof p === 'string' ? p : p.number
                        ).join(' | ')}
                    </span>
                </div>
            )}

            {/* אתר */}
            {business.website_url && (
                <div className="info-row">
                    <Globe size={16} className="info-icon" />
                    <a href={business.website_url} style={{ color: '#0d9488' }}>{business.website_url}</a>
                </div>
            )}

            {/* תיאור */}
            {business.description && (
                <>
                    <div className="section-title">אודות העסק</div>
                    <div className="description-text">{business.description}</div>
                </>
            )}

            {/* תמונות */}
            {business.image_urls && business.image_urls.length > 0 && (
                <>
                    <div className="section-title">תמונות</div>
                    <div className="images-grid">
                        {business.image_urls.map((url, i) => (
                            <img key={i} src={url} alt={`${business.name} ${i + 1}`} className="business-img" />
                        ))}
                    </div>
                </>
            )}

            {/* Footer */}
            <div className="footer">
                <div style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '4px' }}>
                    פרסום המונים — לעסקים בקהילה
                </div>
                <div>לצפייה בפרטים המלאים ועסקים נוספים: <strong>pirsum-hamonim.com</strong></div>
            </div>
        </div>
    );
}