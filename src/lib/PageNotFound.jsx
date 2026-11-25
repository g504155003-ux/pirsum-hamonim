import { Link } from 'react-router-dom';
import { Button, Highlight, Smile } from '@/components/ds';

export default function PageNotFound() {
    return (
        <div dir="rtl" className="ds-root flex min-h-screen flex-col items-center justify-center gap-5 bg-[var(--ds-surface-cream)] px-4 py-16 text-center">
            <Smile className="w-[150px]" />
            <h1 className="ds-h1 text-[var(--ds-ink)]">העמוד <Highlight>לא נמצא</Highlight></h1>
            <p className="max-w-[420px] text-[17px] leading-[1.6] text-[var(--ds-ink-subtle)]">יכול להיות שהקישור השתנה או שהעמוד הוסר. אפשר לחפש את העסק מחדש או לחזור לדף הבית.</p>
            <div className="flex flex-wrap justify-center gap-3">
                <Button as={Link} to="/" size="lg">לדף הבית</Button>
                <Button as={Link} to="/Search" variant="outline" size="lg">חיפוש עסקים</Button>
            </div>
        </div>
    );
}
