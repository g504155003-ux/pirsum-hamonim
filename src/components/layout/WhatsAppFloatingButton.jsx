import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';

const WHATSAPP_NUMBER = '972535220700'; // 053-522-0700 בפורמט בינלאומי

const PAGE_LABELS = [
    { match: /^\/$/, label: 'פרסום המונים' },
    { match: /^\/EmailDesignerHome$/i, label: 'מעצב המיילים' },
    { match: /^\/EmailDesigner$/i, label: 'מעצב המיילים' },
    { match: /^\/EmailTemplates$/i, label: 'תבניות המיילים' },
    { match: /^\/EmailDrafts$/i, label: 'טיוטות המיילים' },
    { match: /^\/EmailSent$/i, label: 'מיילים שנשלחו' },
    { match: /^\/EmailContacts$/i, label: 'אנשי הקשר במעצב המיילים' },
    { match: /^\/About$/i, label: 'אודות פרסום המונים' },
    { match: /^\/FAQ$/i, label: 'שאלות ותשובות' },
    { match: /^\/JoinUs/i, label: 'הצטרפות כעסק' },
    { match: /^\/Dashboard$/i, label: 'האיזור האישי' },
    { match: /^\/Favorites$/i, label: 'המועדפים שלי' },
    { match: /^\/AgentSearch$/i, label: 'העוזר החכם' },
    { match: /^\/SiteIndex$/i, label: 'מפת האתר' },
    { match: /^\/AllReviews$/i, label: 'ביקורות המשתמשים' },
    { match: /^\/category\//i, label: 'דף קטגוריה' },
    { match: /^\/c\//i, label: 'עסקים לפי עיר' },
    { match: /^\/b\//i, label: 'דף עסק' },
];

function getPageLabel(pathname) {
    for (const { match, label } of PAGE_LABELS) {
        if (match.test(pathname)) return label;
    }
    return 'פרסום המונים';
}

export default function WhatsAppFloatingButton() {
    const [isEnabled, setIsEnabled] = useState(false);
    const location = useLocation();

    const pageLabel = getPageLabel(location.pathname);
    const message = `שלום, אשמח לשמוע פרטים על ${pageLabel}`;

    useEffect(() => {
        let mounted = true;
        base44.entities.SystemSetting.filter({ key: 'whatsapp_floating_enabled' })
            .then(settings => {
                if (mounted && settings?.[0]?.is_enabled === true) {
                    setIsEnabled(true);
                }
            })
            .catch(() => {});
        return () => { mounted = false; };
    }, []);

    // לא להציג בעמוד צור קשר (שם יש כפתור גדול ייעודי)
    const isContactPage = location.pathname === '/Contact' || location.pathname.toLowerCase() === '/contact';
    
    if (!isEnabled || isContactPage) return null;

    return (
        <motion.a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="צור קשר בוואטסאפ"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 1, type: 'spring', stiffness: 200 }}
            className="fixed z-40 bg-[#25D366] hover:bg-[#1ebe5b] text-white rounded-full shadow-2xl flex items-center justify-center transition-transform hover:scale-110"
            style={{
                width: '56px',
                height: '56px',
                right: '20px',
                bottom: 'calc(80px + env(safe-area-inset-bottom, 0px))', // מעל ה-MobileBottomNav במובייל
            }}
        >
            {/* WhatsApp Icon (SVG) */}
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
        </motion.a>
    );
}