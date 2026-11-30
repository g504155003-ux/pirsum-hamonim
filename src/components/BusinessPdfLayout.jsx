import { coverOf } from '@/lib/topicCovers';
import React from 'react';
import { Phone, Globe, MapPin } from 'lucide-react';

export default function BusinessPdfLayout({ businesses, filters, sortOption, title }) {
    const displayTitle = title || 'רשימת עסקים';
    
    const getSortOptionText = (option) => {
        switch(option) {
            case 'recipients': return 'נמענים רבים ביותר';
            case 'newest': return 'מהחדש לישן';
            case 'oldest': return 'מהישן לחדש';
            case 'most_viewed': return 'הכי נצפים';
            case 'least_viewed': return 'הכי פחות נצפים';
            default: return '';
        }
    };

    return (
        <div dir="rtl" style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
            <style>{`
                @media print {
                    body { margin: 0; padding: 0; }
                    .page-break { page-break-after: always; }
                    .no-print { display: none; }
                }
                
                .business-card {
                    border: 2px solid #e5e7eb;
                    border-radius: 12px;
                    padding: 16px;
                    margin-bottom: 20px;
                    background: white;
                    page-break-inside: avoid;
                }
                
                .business-header {
                    display: flex;
                    align-items: start;
                    gap: 16px;
                    margin-bottom: 12px;
                }
                
                .business-image {
                    width: 80px;
                    height: 80px;
                    object-fit: cover;
                    border-radius: 8px;
                    flex-shrink: 0;
                }
                
                .business-title {
                    font-size: 20px;
                    font-weight: bold;
                    color: #1f2937;
                    margin-bottom: 8px;
                }
                
                .business-categories {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 6px;
                    margin-bottom: 8px;
                }
                
                .category-badge {
                    background: #f3e8ff;
                    color: #7c3aed;
                    padding: 4px 12px;
                    border-radius: 12px;
                    font-size: 12px;
                    font-weight: 600;
                }
                
                .business-location {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    color: #6b7280;
                    font-size: 14px;
                    margin-bottom: 8px;
                }
                
                .business-description {
                    color: #4b5563;
                    line-height: 1.6;
                    margin-bottom: 12px;
                }
                
                .business-contacts {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 12px;
                    font-size: 14px;
                }
                
                .contact-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    color: #7c3aed;
                }
                
                .header-section {
                    text-align: center;
                    margin-bottom: 30px;
                    padding-bottom: 20px;
                    border-bottom: 3px solid #8b5cf6;
                }
                
                .main-title {
                    font-size: 32px;
                    font-weight: bold;
                    color: #7c3aed;
                    margin-bottom: 10px;
                }
                
                .filter-summary {
                    background: #f9fafb;
                    padding: 16px;
                    border-radius: 8px;
                    margin-bottom: 24px;
                    border: 1px solid #e5e7eb;
                }
                
                .filter-title {
                    font-weight: bold;
                    color: #374151;
                    margin-bottom: 8px;
                }
            `}</style>

            {/* כותרת ראשית */}
            <div className="header-section">
                <h1 className="main-title">{displayTitle}</h1>
                <p style={{ color: '#6b7280', fontSize: '14px' }}>
                    נוצר ב: {new Date().toLocaleDateString('he-IL', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                    })}
                </p>
            </div>

            {/* סיכום סינונים - רק אם יש סינונים או מיון */}
            {(filters?.searchTerm || filters?.selectedCities?.length > 0 || filters?.selectedCategories?.length > 0 || sortOption) && (
                <div className="filter-summary">
                    <div className="filter-title">פרטי הסינון:</div>
                    {filters?.searchTerm && (
                        <div style={{ marginBottom: '4px' }}>
                            <strong>חיפוש:</strong> {filters.searchTerm}
                        </div>
                    )}
                    {filters?.selectedCities && filters.selectedCities.length > 0 && (
                        <div style={{ marginBottom: '4px' }}>
                            <strong>ערים:</strong> {filters.selectedCities.join(', ')}
                        </div>
                    )}
                    {filters?.selectedCategories && filters.selectedCategories.length > 0 && (
                        <div style={{ marginBottom: '4px' }}>
                            <strong>קטגוריות:</strong> {filters.selectedCategories.join(', ')}
                        </div>
                    )}
                    {sortOption && (
                        <div>
                            <strong>מיון:</strong> {getSortOptionText(sortOption)}
                        </div>
                    )}
                </div>
            )}

            {/* סה"כ עסקים */}
            <div style={{ marginBottom: '20px', fontSize: '16px', fontWeight: 'bold', color: '#374151' }}>
                סה"כ {businesses.length} עסקים
            </div>

            {/* רשימת העסקים */}
            {businesses.map((business, index) => (
                <div key={business.id} className="business-card">
                    <div className="business-header">
                        {coverOf(business) && (
                            <img 
                                src={coverOf(business)} 
                                alt={business.name}
                                className="business-image"
                            />
                        )}
                        <div style={{ flex: 1 }}>
                            <div className="business-title">{business.name}</div>
                            
                            {business.categories && business.categories.length > 0 && (
                                <div className="business-categories">
                                    {business.categories.map((cat, i) => (
                                        <span key={i} className="category-badge">{cat}</span>
                                    ))}
                                </div>
                            )}
                            
                            {business.locations && business.locations.length > 0 && (
                                <div className="business-location">
                                    <MapPin size={16} />
                                    <span>{business.locations.join(', ')}</span>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {business.description && (
                        <div className="business-description">
                            {business.description}
                        </div>
                    )}
                    
                    <div className="business-contacts">
                        {business.phone_numbers && business.phone_numbers.length > 0 && (
                            <div className="contact-item">
                                <Phone size={16} />
                                <span>{business.phone_numbers.map(p => typeof p === 'string' ? p : p.number).join(' | ')}</span>
                            </div>
                        )}
                        
                        {business.website_url && (
                            <div className="contact-item">
                                <Globe size={16} />
                                <span>{business.website_url}</span>
                            </div>
                        )}
                    </div>
                </div>
            ))}
            
            {/* כותרת תחתונה */}
            <div style={{ 
                marginTop: '40px', 
                paddingTop: '20px', 
                borderTop: '2px solid #e5e7eb',
                textAlign: 'center',
                color: '#6b7280',
                fontSize: '12px'
            }}>
                <p>פרסום המונים - לעסקים חרדיים</p>
                <p>מפרסמים ומתפרסמים</p>
            </div>
        </div>
    );
}