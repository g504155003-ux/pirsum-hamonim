import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Plus, Minus, MessageCircle, HelpCircle, Rocket, Mail, TrendingUp, Building, Calendar, Users, Shield, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Highlight } from '@/components/ds';

// FAQ in the מ'חדש language (24.11.2026). The answers' text is unchanged; their leading emoji markers
// are rendered as typographic list items / tip notes instead of being shown as emoji.

const faqData = [
    {
        category: "מידע כללי",
        items: [
            {
                icon: Rocket,
                question: "מה זה 'פרסום המונים'?",
                answer: `"פרסום המונים" היא פלטפורמה ייחודית לעסקים חרדיים עם שני מסלולי פרסום:

✅ מסלול חינמי — הצטרפות ופרסום ללא עלות, וללא חובה לשלוח מיילים. העסק מופיע באתר ומקבל חשיפה. מי שרוצה לשפר את מיקומו — יכול לשלוח מיילים פרסומיים או בקשות המלצה מעוצבים דרך האתר, וכל שליחה מקדמת את הדירוג.

💜 מסלול פרמיום — בתשלום חודשי קבוע. מיקום מועדף בעמוד הבית וחשיפה גבוהה יותר, ללא צורך בשום פעולה נוספת.

🖼️ פרסום בבאנר — אפשרות נוספת לרכוש באנר בולט בעמוד הבית, בתשלום חודשי, לבידול מקסימלי.`
            },
            {
                icon: Building,
                question: "למי מיועד האתר?",
                answer: `האתר מיועד לשני סוגי משתמשים:

🏪 בעלי עסקים חרדיים - שרוצים לפרסם את העסק שלהם ולקבל חשיפה
👥 צרכנים - שמחפשים עסקים ונותני שירות מהציבור החרדי

כל סוג של עסק יכול להצטרף: חנויות, נותני שירות, בעלי מקצוע, יועצים, מלמדים ועוד.`
            },
            {
                icon: Star,
                question: "כמה עולה להשתתף?",
                answer: `יש כמה אפשרויות:

🟢 מסלול חינמי — חינם לחלוטין, ללא שום תנאי. העסק מופיע באתר מבלי לשלוח ולו מייל אחד. שליחת מיילים היא אופציונלית בלבד — ומי ששולח משפר את מיקומו בתוצאות האתר.

💜 מסלול פרמיום — בתשלום חודשי (מחיר מעודכן בשלב בחירת המסלול). מיקום מועדף בעמוד הבית וחשיפה גבוהה יותר.

🖼️ פרסום בבאנר (אופציונלי) — באנר ראשי או משני בעמוד הבית, לחודש אחד בתשלום נפרד.`
            }
        ]
    },
    {
        category: "איך זה עובד",
        items: [
            {
                icon: Mail,
                question: "כיצד שליחת מיילים מקדמת את העסק?",
                answer: `הפרסום חינמי ללא שום צורך בשליחת מיילים. אבל מי שרוצה לשפר את מיקומו בתוצאות האתר — שליחת מיילים היא הדרך לעשות זאת.

כל מייל שנשלח — אפילו אחד בודד — תורם לדירוג העסק. אין מינימום. יש שתי אפשרויות:

📢 מייל פרסומי — מציג את העסק שלך לאנשי קשר חדשים. מעוצב, כולל מידע על העסק וקישור ישיר לדף שלו.

⭐ בקשת המלצה — מיועד ללקוחות קיימים ומרוצים. מכיל בקשה מעוצבת לכתוב המלצה עם קישור לטופס.

💡 אתה רק מזין כתובת ובוחר את הסוג — המערכת שולחת מייל מעוצב בלחיצה אחת!`
            },
            {
                icon: Calendar,
                question: "האם שליחת מיילים היא חובה?",
                answer: `לא. הפרסום חינמי ולא מחייב שליחת מיילים כלל. העסק יופיע באתר ללא שום פעולה נוספת לאחר ההרשמה.

שליחת מיילים היא כלי אופציונלי לקידום — כל מייל שנשלח מוסיף לדירוג העסק בתוצאות האתר. כמה שיותר — כך תופיע גבוה יותר.

💡 אפשר לשלוח מייל אחד, חמישה, או עשרה — כל אחד תורם. אין מינימום ואין חובה.`
            },
            {
                icon: Shield,
                question: "האם אפשר לשלוח לאותם אנשים כל חודש?",
                answer: `לא, יש הגבלה של 3 חודשים.

לא ניתן לשלוח לאותה כתובת מייל יותר מפעם אחת ב-3 חודשים. המערכת בודקת אוטומטית ומונעת שליחה כפולה.

הסיבה: אנחנו רוצים להבטיח שכל נמען מקבל תוכן רלוונטי ולא ספאם.

💡 טיפ: בנה רשימה של אנשי קשר שונים - משפחה, חברים, קולגות, לקוחות - כך תמיד יהיו לך כתובות חדשות.`
            },
            {
                icon: Users,
                question: "מה זה 'נמענים שמורים לחודש הבא'?",
                answer: `כשאתה שולח מיילים, יש לך שתי אפשרויות לגבי ניצול הנמענים:

1️⃣ שמירה לחודש הבא — הנמענים ייחשבו כיתרה שתורם לדירוג בחודש הבא.

2️⃣ שימוש לקידום מיידי — הנמענים ישמשו לקידום הדירוג שלך כבר עכשיו (דירוג גבוה יותר באתר).

⚠️ שים לב: לאחר שבחרת, לא ניתן לשנות את ההחלטה.`
            }
        ]
    },
    {
        category: "קידום ודירוג",
        items: [
            {
                icon: TrendingUp,
                question: "איך הדירוג באתר עובד?",
                answer: `העסקים מדורגים לפי מספר הנמענים הכולל שנשלח אליהם פרסום לאורך כל תקופת הפעילות.

כל מייל שנשלח — פרסומי או בקשת המלצה — נספר ומשפיע על הדירוג. אין הבדל בין שליחת מייל אחד לעשרה — כל אחד תורם.

ככל שתהיה פעיל יותר לאורך זמן, כך העסק שלך יופיע גבוה יותר בתוצאות ויקבל חשיפה רחבה יותר.

💡 הפרסום חינמי גם ללא שליחה — אבל שליחה היא הדרך לבלוט מעל השאר.`
            },
            {
                icon: Star,
                question: "מה הסימונים שמופיעים על כרטיס העסק?",
                answer: `על כל כרטיס עסק מופיעים שלושה סימונים:

👁️ מספר הצפיות - כמה אנשים לחצו לצפות בפרטי העסק

📈 מספר הנמענים - כמה מיילים בעל העסק שלח סה"כ (משפיע על הדירוג)

⭐ מספר ההמלצות - כמה המלצות מאושרות יש לעסק מלקוחות מרוצים

הסימונים עוזרים למבקרים להבין איזה עסקים פופולריים, פעילים ובעלי מוניטין טוב.`
            }
        ]
    },
    {
        category: "ניהול העסק",
        items: [
            {
                icon: Building,
                question: "אילו פרטים אני יכול להציג על העסק שלי?",
                answer: `תוכל להציג מגוון רחב של פרטים:

📝 מידע בסיסי:
• שם העסק
• תיאור קצר (מוצג בכרטיס)
• תיאור מפורט עם עיצוב טקסט עשיר

📍 מיקום:
• אזורים גיאוגרפיים (מרכז, צפון, דרום וכו')
• ערים ספציפיות
• כתובות פיזיות מלאות

🏷️ קטגוריות:
• בחירה מרשימת קטגוריות קיימות
• אפשרות להוסיף קטגוריה חדשה

📸 תמונות:
• העלאת מספר תמונות
• התמונה הראשונה היא הראשית

📞 פרטי התקשרות:
• מספרי טלפון
• אתר אינטרנט
• אפשרות לקבלת פניות דרך האתר`
            },
            {
                icon: Shield,
                question: "האם הפרטים שלי מאובטחים?",
                answer: `כן, הפרטיות שלך מוגנת:

🔒 כתובות המייל של הנמענים:
• נשמרות באופן מוצפן
• לא גלויות לאף אחד
• משמשות רק למניעת שליחה כפולה

📧 המייל האישי שלך:
• לא מוצג באתר
• אם בחרת לקבל פניות, הן נשלחות דרך המערכת
• המבקרים לא רואים את הכתובת שלך

✅ כל עסק חדש עובר אישור מנהל לפני פרסום.`
            },
            {
                icon: HelpCircle,
                question: "מה קורה אם אני רוצה לערוך את פרטי העסק?",
                answer: `אם העסק שלך כבר מאושר ופעיל:
• תוכל לערוך את הפרטים בכל עת
• השינויים יישלחו לאישור המנהל
• בזמן ההמתנה, העסק ימשיך להופיע עם הפרטים הקודמים
• לאחר האישור, הפרטים החדשים יעודכנו

אם העסק עדיין בשלב הטיוטה (לפני אישור):
• תוכל לערוך את הפרטים חופשי
• השינויים יישמרו מיד`
            }
        ]
    },
    {
        category: "המלצות",
        items: [
            {
                icon: Star,
                question: "איך עובד מערך ההמלצות?",
                answer: `מערך ההמלצות מאפשר לבעלי עסקים לקבל חוות דעת אמיתיות מלקוחות:

1️⃣ בעל העסק יכול לשלוח מייל ללקוחות מרוצים בבקשה להמליץ עליו

2️⃣ הלקוח לוחץ על הקישור במייל ומגיע לדף העסק באתר

3️⃣ הלקוח כותב המלצה, נותן דירוג (1-5 כוכבים) ובוחר אם לאפשר קבלת הודעות

4️⃣ ההמלצה נשלחת תחילה לאישור בעל העסק

5️⃣ לאחר מכן, ההמלצה עוברת לאישור המנהל

6️⃣ רק לאחר שני האישורים, ההמלצה מתפרסמת באתר

זה מבטיח שההמלצות אמיתיות, רלוונטיות ובעלות איכות גבוהה.`
            },
            {
                icon: Shield,
                question: "למה צריך אישור כפול להמלצות?",
                answer: `תהליך האישור הכפול מגן על כולם:

🔒 אישור בעל העסק:
• מאפשר לבעל העסק לסנן תוכן לא הולם או לא רלוונטי
• מונע פרסום ביקורת שלילית ללא הזדמנות לתקן תחילה את הבעיה
• מאפשר לבעל העסק לשמור על תדמית נאותה

🔒 אישור המנהל:
• מונע פרסום המלצות פיקטיביות או משופרות
• בודק שההמלצה אמיתית ועומדת בתקנון האתר
• שומר על איכות ואמינות המלצות באתר

התוצאה: לקוחות יכולים לסמוך על ההמלצות שהם רואים!`
            },
            {
                icon: Mail,
                question: "האם מייל בקשת המלצה גם תורם לדירוג?",
                answer: `כן! בקשת המלצה תורמת לדירוג בדיוק כמו מייל פרסומי רגיל.

כל מייל שנשלח — מכל סוג — נספר ומשפר את מיקום העסק בתוצאות האתר.

💡 אסטרטגיה מומלצת:
• שלח מיילים פרסומיים לאנשי קשר חדשים — לחשיפה לקהל רחב
• שלח בקשות המלצה ללקוחות מרוצים — לבניית מוניטין ואמינות
• כל שליחה, בכל כמות, תורמת!`
            }
        ]
    },
    {
        category: "רישום עסק חדש",
        items: [
            {
                icon: Rocket,
                question: "איך אני מתחיל לפרסם את העסק שלי?",
                answer: `התהליך פשוט ומהיר:

1️⃣ הרשמה — לחץ על "פרסם עסק" והתחבר למערכת

2️⃣ מילוי פרטי העסק — שם, תיאור, מיקום, תמונות ועוד

3️⃣ בחירת מסלול — חינמי (ללא תנאים) או פרמיום (בתשלום, עם מיקום מועדף בעמוד הבית)

4️⃣ אישור מנהל — העסק יישלח לאישור ויופיע באתר

5️⃣ רוצה לשפר את המיקום? — שלח מיילים פרסומיים או בקשות המלצה מעוצבים דרך האתר בכל עת

💡 ניתן גם לרכוש באנר בולט בעמוד הבית לחשיפה מקסימלית.`
            },
            {
                icon: Mail,
                question: "מה קורה אם כתובת מייל לא תקינה?",
                answer: `המערכת בודקת כל כתובת מייל לפני השליחה:

✅ אם הכתובת תקינה — המייל נשלח ותורם לדירוג העסק

❌ אם הכתובת לא תקינה — תקבל הודעה ותצטרך להזין כתובת אחרת

המערכת משתמשת בשירות אימות מיילים מתקדם כדי לוודא שהמיילים באמת מגיעים ליעד.

💡 טיפ: ודא שהכתובות שאתה מזין נכונות ופעילות.`
            }
        ]
    }
];


const EMOJI_LEAD = /^(?:[0-9]️?⃣|\p{Extended_Pictographic})(?:️|‍\p{Extended_Pictographic})*\s*/u;

function Answer({ text }) {
    const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    return (
        <div className="flex flex-col gap-3 text-[15.5px] leading-[1.75] text-[#2b3f55]">
            {blocks.map((block, i) => {
                const m = block.match(EMOJI_LEAD);
                if (!m) return <p key={i} className="whitespace-pre-line">{block}</p>;
                const mark = m[0].trim();
                const body = block.slice(m[0].length);
                if (mark.startsWith('💡') || mark.startsWith('⚠')) {
                    return (
                        <div key={i} className="ds-notice px-4 py-3 text-[14.5px]">
                            <span className="font-bold">{mark.startsWith('💡') ? 'טיפ: ' : 'שימו לב: '}</span>
                            <span className="whitespace-pre-line">{body.replace(/^(טיפ|שים לב|שימו לב)\s*:\s*/, '')}</span>
                        </div>
                    );
                }
                const num = mark.match(/^[0-9]/)?.[0];
                return (
                    <div key={i} className="flex gap-3">
                        {num
                            ? <span className="mt-[3px] flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#11457a] text-[12px] font-bold text-white">{num}</span>
                            : <span className="mt-[11px] h-2 w-2 shrink-0 rounded-full bg-[#fbc403]" />}
                        <p className="min-w-0 whitespace-pre-line">{body}</p>
                    </div>
                );
            })}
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
                    <Answer text={answer} />
                </div>
            )}
        </div>
    );
}

export default function FAQPage() {
    const [openItems, setOpenItems] = useState({ '0-0': true });
    const toggle = (key) => setOpenItems((p) => ({ ...p, [key]: !p[key] }));
    const goTo = (i) => document.getElementById(`faq-cat-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    return (
        <div dir="rtl" className="ds-root bg-white">
            <section className="bg-[var(--ds-surface-cream)]">
                <div className="mx-auto max-w-[1100px] px-4 py-14 lg:py-20">
                    <h1 className="text-[38px] font-black leading-[1.2] text-[#11457a] sm:text-[48px] lg:text-[56px]">
                        שאלות <Highlight>ותשובות</Highlight>
                    </h1>
                    <p className="mt-5 max-w-[860px] text-[17px] leading-relaxed text-[var(--ds-ink-subtle)] lg:text-[19px]">
                        כל מה שצריך לדעת על "פרסום המונים" - איך זה עובד, איך מצטרפים, ואיך מקדמים את העסק שלכם
                    </p>
                    <div className="mt-8 flex flex-wrap gap-2">
                        {faqData.map((c, i) => (
                            <button key={c.category} type="button" onClick={() => goTo(i)}
                                className="inline-flex h-10 items-center gap-2 rounded-full border border-[rgba(17,69,122,0.15)] bg-white px-4 text-[14.5px] font-bold text-[#11457a] transition-colors hover:border-[#11457a]">
                                <span className="text-[12px] text-[#9fb2c8]">{String(i + 1).padStart(2, '0')}</span>
                                {c.category}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            <div className="mx-auto flex max-w-[1100px] flex-col gap-14 px-4 py-14 lg:gap-20 lg:py-20">
                {faqData.map((cat, ci) => (
                    <section key={cat.category} id={`faq-cat-${ci}`} className="grid scroll-mt-28 gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
                        <div className="lg:sticky lg:top-28 lg:self-start">
                            <div className="text-[44px] font-black leading-none text-[#fbc403] lg:text-[56px]">{String(ci + 1).padStart(2, '0')}</div>
                            <h2 className="mt-2 text-[24px] font-black text-[#11457a] lg:text-[28px]">{cat.category}</h2>
                            <p className="mt-1 text-[14px] text-[#5b7593]">{cat.items.length} שאלות</p>
                        </div>
                        <div className="flex flex-col gap-3">
                            {cat.items.map((item, ii) => {
                                const key = `${ci}-${ii}`;
                                return <FAQItem key={key} id={`faq-${key}`} question={item.question} answer={item.answer} isOpen={openItems[key]} onToggle={() => toggle(key)} />;
                            })}
                        </div>
                    </section>
                ))}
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
