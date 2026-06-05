import React, { useState, useCallback } from 'react';

// סקשנים שתמיד גלויים (גלילה בלבד, לא מוסתרים)
export const ALWAYS_VISIBLE = new Set([
    'system-settings', 'quick-actions',
    'required-alerts', 'draft-businesses', 'pending-businesses', 'pending-changes', 'active-businesses',
    'menu-config', 'category-manager'
]);

export function useAdminSections() {
    const [activeSection, setActiveSection] = useState(null);

    const handleSidebarClick = useCallback((id) => {
        if (ALWAYS_VISIBLE.has(id)) {
            const el = document.getElementById(id);
            if (el) {
                const top = el.getBoundingClientRect().top + window.pageYOffset - 100;
                window.scrollTo({ top, behavior: 'smooth' });
            }
        } else {
            setActiveSection(prev => {
                const next = prev === id ? null : id;
                setTimeout(() => {
                    const el = document.getElementById(id);
                    if (el && next === id) {
                        const top = el.getBoundingClientRect().top + window.pageYOffset - 100;
                        window.scrollTo({ top, behavior: 'smooth' });
                    }
                }, 50);
                return next;
            });
        }
    }, []);

    const isSectionVisible = useCallback((id) => {
        if (ALWAYS_VISIBLE.has(id)) return true;
        return activeSection === id;
    }, [activeSection]);

    return { activeSection, handleSidebarClick, isSectionVisible };
}

// Wrapper component - מציג ילדים רק אם הסקשן גלוי
export function AdminSection({ id, children, visible }) {
    if (!visible) return null;
    return <div id={id}>{children}</div>;
}