import { useState, useEffect } from 'react';

/**
 * מחזיר את מספר העמודות בפועל של טבלת העסקים בעמוד הבית,
 * בהתאם לרוחב המסך ולמצב עמודת הקטגוריות — לחישוב מיקום ריבועי ההצטרפות (כל 3 שורות בפועל).
 */
export default function useListColumns({ categorySidebarOpen, mobileRailOpen }) {
    const [windowWidth, setWindowWidth] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth : 1280
    );

    useEffect(() => {
        const onResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    if (windowWidth >= 1280) return categorySidebarOpen ? 3 : 4; // xl
    if (windowWidth >= 1024) return 3; // lg
    return mobileRailOpen ? 1 : 2; // מובייל/טאבלט
}