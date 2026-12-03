import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Plus, Minus, MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Highlight } from '@/components/ds';

// FAQ for businesses and freelancers, one tab per topic. Content from her Google Doc
// "דף שו"ת לעסקים ועצמאיים" (03.12.2026). An answer is a string, or a list of blocks:
// a string is a paragraph, { title, text } a labelled item.

const faqData = [
    {
        category: 'לייקים ותחרויות',
        items: [
            {
                question: 'איך עובדות תחרויות הלייקים?',
                answer: 'עסקים מתחרים מדי שבוע וחודש לפי תחומים ואזורים. הלייקים מקדמים את הדירוג, והזוכים מקבלים חשיפה נוספת. לצד התחרויות, העסק יכול לבנות נוכחות וקידום לאורך זמן.',
            },
            {
                question: 'איך גם עסק קטן יכול להצליח?',
                answer: "במ'חדש לא חייבים להיות הכי גדולים. עסק שמציע משהו מיוחד בתחום, באזור או בקהילה שלו יכול להתבלט, לצבור לייקים ולקבל פניות איכותיות מהקהל המתאים לו.",
            },
            {
                question: 'האם כל מבצע יכול להצליח בפני עצמו?',
                answer: 'כן. לצד הדירוג המתמשך של העסק, כל מוצר, שירות או מבצע חדש ומעניין יכול לצבור תאוצה בפני עצמו, בלי קשר לגודל העסק או לוותק שלו.',
            },
            {
                question: 'איך נותנים לפרסום דחיפה ראשונית?',
                answer: 'משתפים את החידוש עם חברים, לקוחות ואנשי קשר ומעודדים אותם להיכנס ולתת לייק. כך אפשר לצבור עניין ראשוני ולהתקדם בתחרות.',
            },
        ],
    },
    {
        category: 'חשיפה וגילוי',
        items: [
            {
                question: "למה כדאי לפרסם במ'חדש?",
                answer: "במ'חדש לא מחכים שהלקוחות יחפשו אתכם. מעלים מבצע, מוצר או שירות חדש, צוברים לייקים ומתקדמים בתחרויות שמעניקות חשיפה אורגנית בתוך הפלטפורמה ומחוצה לה. מבצע מוצלח יכול להביא פניות כבר מהפרסום הראשון, גם לעסק קטן.",
            },
            {
                question: "במה מ'חדש שונה מאינדקס עסקים?",
                answer: "אינדקס עוזר למצוא עסק שכבר מחפשים. מ'חדש מאפשרת ללקוחות לגלות חידושים שלא הכירו, ולעסקים להגיע לקהל הנכון לפי תחום, מיקום וקהילה, עוד לפני שהלקוחות מתחילים לחפש.",
            },
        ],
    },
    {
        category: 'מיני סייט והמלצות',
        items: [
            {
                question: 'מה זה מיני סייט מקצועי?',
                answer: 'אתר מקצועי בדף אחד, שמציג את העסק בצורה ברורה ומרשימה: מה אתם מציעים, מה מיוחד בכם, תמונות, סרטונים, קטלוג, המלצות ודרכי התקשרות.',
            },
            {
                question: 'למה צריך מיני סייט אם כבר מפרסמים מודעות?',
                answer: 'מודעה מושכת תשומת לב. המיני סייט מאפשר ללקוח להבין בדיוק מה אתם מציעים, לראות עבודות ומוצרים, לקבל ביטחון ולפנות אליכם. אפשר גם לשתף אותו ישירות עם לקוחות.',
            },
            {
                question: 'איך המלצות עוזרות לעסק?',
                answer: 'המלצות מלקוחות קודמים מחזקות את האמון ועוזרות ללקוחות חדשים לבחור בכם. אפשר לבקש המלצות ולהציג אותן במיני סייט.',
            },
        ],
    },
    {
        category: 'מסלולים ותשלום',
        items: [
            {
                question: "כמה עולה להצטרף למ'חדש?",
                answer: [
                    'אפשר להצטרף בחינם, לשדרג לפרמיום או לרכוש פרסום בבאנר.',
                    { title: 'מסלול חינמי', text: 'הצטרפות ופרסום ללא עלות וללא חובה לשלוח מיילים. העסק מופיע באתר ומקבל חשיפה. לשיפור הדירוג אפשר לשלוח דרך האתר מיילים פרסומיים או בקשות המלצה מעוצבות. כל שליחה מקדמת את המיקום.' },
                    { title: 'מסלול פרמיום', text: 'בתשלום חודשי קבוע מקבלים מיקום מועדף בעמוד הבית וחשיפה גבוהה יותר, ללא צורך בפעולות נוספות.' },
                    { title: 'פרסום בבאנר', text: 'אפשר לרכוש באנר בולט בעמוד הבית בתשלום חודשי, לקבלת נראות מרבית.' },
                ],
            },
        ],
    },
    {
        category: 'מעצב המיילים החדשני',
        items: [
            {
                question: 'מהו מעצב המיילים החדשני?',
                answer: 'כלי ליצירת מיילים פרסומיים ובקשות המלצה מעוצבות, גם בלי ידע בעיצוב.',
            },
            {
                question: 'מה אפשר לעשות בו?',
                answer: 'ליצור מיילים מקצועיים, להשתמש בתבניות, לשמור טיוטות ולנהל אנשי קשר ושליחות.',
            },
            {
                question: 'איך הוא עוזר לקידום העסק?',
                answer: 'במסלול החינמי, כל שליחת מייל פרסומי או בקשת המלצה דרך האתר מקדמת את דירוג העסק, בלי לשלם על קידום.',
            },
        ],
    },
];

function Answer({ answer }) {
    const blocks = Array.isArray(answer) ? answer : [answer];
    return (
        <div className="flex flex-col gap-3 text-[15.5px] leading-[1.75] text-[#2b3f55]">
            {blocks.map((b, i) => (typeof b === 'string'
                ? <p key={i}>{b}</p>
                : (
                    <div key={i} className="flex gap-3">
                        <span className="mt-[11px] h-2 w-2 shrink-0 rounded-full bg-[#fbc403]" />
                        <p className="min-w-0"><span className="font-bold text-[#11457a]">{b.title}: </span>{b.text}</p>
                    </div>
                )))}
        </div>
    );
}

function FAQItem({ question, answer, isOpen, onToggle, id }) {
    return (
        <div className={cn('rounded-[18px] border bg-white transition-[border-color,box-shadow] duration-200',
            isOpen ? 'border-[rgba(251,196,3,0.7)] shadow-[0_10px_30px_rgba(17,69,122,0.08)]' : 'border-[rgba(17,69,122,0.12)] hover:border-[rgba(17,69,122,0.3)]')}>
            <button type="button" onClick={onToggle} aria-expanded={!!isOpen} aria-controls={id}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right sm:px-6 sm:py-5">
                <h3 className="text-[17px] font-bold leading-snug text-[#11457a] sm:text-[18px]">{question}</h3>
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors',
                    isOpen ? 'bg-[#fbc403] text-[#11457a]' : 'bg-[#eef3f9] text-[#11457a]')}>
                    {isOpen ? <Minus className="h-4 w-4" strokeWidth={2.5} /> : <Plus className="h-4 w-4" strokeWidth={2.5} />}
                </span>
            </button>
            {isOpen && (
                <div id={id} className="px-5 pb-6 sm:px-6">
                    <div className="mb-5 h-px bg-[rgba(17,69,122,0.1)]" />
                    <Answer answer={answer} />
                </div>
            )}
        </div>
    );
}

export default function FAQPage() {
    const [tab, setTab] = useState(0);
    const [openItems, setOpenItems] = useState({ '0-0': true });
    const toggle = (key) => setOpenItems((p) => ({ ...p, [key]: !p[key] }));
    // first question of a tab opens on its first visit
    const pick = (i) => {
        setTab(i);
        setOpenItems((p) => (Object.keys(p).some((k) => k.startsWith(`${i}-`)) ? p : { ...p, [`${i}-0`]: true }));
    };
    const cat = faqData[tab];

    return (
        <div dir="rtl" className="ds-root bg-white">
            <section className="bg-[var(--ds-surface-cream)]">
                <div className="mx-auto max-w-[1100px] px-4 pb-10 pt-14 lg:pb-12 lg:pt-20">
                    <h1 className="text-[38px] font-black leading-[1.2] text-[#11457a] sm:text-[48px] lg:text-[56px]">
                        שאלות <Highlight>ותשובות</Highlight>
                    </h1>
                    <p className="mt-5 max-w-[860px] text-[17px] leading-relaxed text-[var(--ds-ink-subtle)] lg:text-[19px]">
                        כל מה שעסקים ועצמאיים צריכים לדעת על מ'חדש
                    </p>
                    {/* topic tabs: one row that scrolls sideways on phones */}
                    <div role="tablist" aria-label="נושאים"
                        className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
                        {faqData.map((c, i) => (
                            <button key={c.category} type="button" role="tab" id={`faq-tab-${i}`} aria-selected={tab === i} aria-controls="faq-panel"
                                onClick={() => pick(i)}
                                className={cn('inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-5 text-[15px] font-bold transition-colors',
                                    tab === i
                                        ? 'border-[#11457a] bg-[#11457a] text-white'
                                        : 'border-[rgba(17,69,122,0.15)] bg-white text-[#11457a] hover:border-[#11457a]')}>
                                {c.category}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            <div id="faq-panel" role="tabpanel" aria-labelledby={`faq-tab-${tab}`} className="mx-auto max-w-[1100px] px-4 py-12 lg:py-16">
                <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
                    <div className="lg:sticky lg:top-28 lg:self-start">
                        <h2 className="text-[24px] font-black text-[#11457a] lg:text-[28px]">{cat.category}</h2>
                        <p className="mt-1 text-[14px] text-[#5b7593]">{cat.items.length === 1 ? 'שאלה אחת' : `${cat.items.length} שאלות`}</p>
                    </div>
                    <div className="flex flex-col gap-3">
                        {cat.items.map((item, ii) => {
                            const key = `${tab}-${ii}`;
                            return <FAQItem key={key} id={`faq-${key}`} question={item.question} answer={item.answer} isOpen={openItems[key]} onToggle={() => toggle(key)} />;
                        })}
                    </div>
                </div>
            </div>

            <section className="px-4 pb-16 lg:pb-24">
                <div className="mx-auto flex max-w-[1100px] flex-col items-start justify-between gap-6 rounded-[24px] bg-[#11457a] p-8 text-white md:flex-row md:items-center md:p-10">
                    <div>
                        <h3 className="text-[26px] font-black leading-tight lg:text-[30px]">יש לך שאלה נוספת?</h3>
                        <p className="mt-2 text-[16px] text-white/80">אנחנו כאן לעזור! צור איתנו קשר ונשמח לענות על כל שאלה.</p>
                    </div>
                    <Link to={createPageUrl('Contact')}
                        className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#fbc403] px-7 text-[16px] font-black text-[#11457a] transition-transform hover:-translate-y-0.5">
                        <MessageCircle className="h-5 w-5" />
                        צור קשר
                    </Link>
                </div>
            </section>
        </div>
    );
}
