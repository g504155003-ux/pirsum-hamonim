import { useState, useEffect } from 'react';

/**
 * מחזיר את מספר העמודות בפועל של טבלת העסקים בעמוד הבית,
 * בהתאם לרוחב המסך — לחישוב מיקום ריבועי ההצטרפות (כל 3 שורות בפועל).
 * עמודת הקטגוריות (ורף הקטגוריות במובייל) תמיד גלויה — אין מצב סגירה.
 */
export default function useListColumns() {
    const [windowWidth, setWindowWidth] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth : 1280
    );

    useEffect(() => {
        const onResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    if (windowWidth >= 1024) return 3; // lg ומעלה — עם עמודת הקטגוריות הקבועה
    return 1; // מובייל/טאבלט — רף הקטגוריות פתוח תמיד
}