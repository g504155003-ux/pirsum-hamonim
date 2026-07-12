import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import FingerprintJS from '@fingerprintjs/fingerprintjs';
import { trackWhatsAppClick } from '@/functions/trackWhatsAppClick';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function WhatsAppTrack() {
    const { shortId } = useParams();
    const [error, setError] = useState(false);

    useEffect(() => {
        const trackAndRedirect = async () => {
            // נסה לייצר fingerprint לזיהוי ייחודי של הנמען
            let fingerprint = null;
            try {
                const fp = await FingerprintJS.load();
                const result = await fp.get();
                fingerprint = result.visitorId;
            } catch (e) {
                console.warn('FingerprintJS failed:', e);
            }

            // שלח את הנתונים לשרת לרישום הלחיצה
            try {
                await trackWhatsAppClick({ shortId, fingerprint });
            } catch (e) {
                console.error('Tracking failed:', e);
            }

            // העבר לדף העסק — תמיד, גם אם המעקב נכשל
            window.location.href = `/b/${shortId}`;
        };

        // timeout קצר כדי לאפשר לדף להיטען לפני ההעברה
        const timer = setTimeout(() => {
            trackAndRedirect();
        }, 100);

        // אם אחרי 5 שניות עדיין לא הועברנו, הצג שגיאה
        const errorTimer = setTimeout(() => {
            setError(true);
        }, 5000);

        return () => {
            clearTimeout(timer);
            clearTimeout(errorTimer);
        };
    }, [shortId]);

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50" dir="rtl">
            <LoadingSpinner />
            <p className="mt-4 text-slate-600 font-medium text-sm">מעביר לדף העסק...</p>
            {error && (
                <a
                    href={`/b/${shortId}`}
                    className="mt-4 text-teal-600 hover:text-teal-700 font-bold text-sm underline"
                >
                    לחץ כאן להמשך
                </a>
            )}
        </div>
    );
}