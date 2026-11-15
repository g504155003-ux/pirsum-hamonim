import React, { useEffect, useRef } from 'react';

/**
 * באנר Easy-click — הסקריפט החיצוני מזריק את הבאנר שלו מיד אחרי תגית הסקריפט,
 * ולכן הוא נטען בתוך מכל ייעודי באזור שבו מוצגים הבאנרים הרגילים.
 */
export default function EasyClickBanner({ scriptUrl }) {
    const hostRef = useRef(null);

    useEffect(() => {
        const host = hostRef.current;
        if (!host || !scriptUrl) return;

        host.innerHTML = '';
        const script = document.createElement('script');
        script.src = scriptUrl;
        script.async = true;
        host.appendChild(script);

        return () => {
            host.innerHTML = '';
        };
    }, [scriptUrl]);

    return (
        <div className="container mx-auto px-4 py-0">
            <div ref={hostRef} className="w-full overflow-hidden rounded-2xl" />
        </div>
    );
}