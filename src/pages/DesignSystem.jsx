import React, { useState } from 'react';
import {
  Button, Badge, Chip, Card, ItemCard, Bubble, SectionHead, Highlight,
  Stars, RatingPill, RatingSummary, ReviewCard, Bag, Smile, Dot, LogoMark,
} from '@/components/ds';

// Living reference of the מ'חדש design system — source of truth while migrating screens.
const COLORS = [
  ['--ds-blue', 'כחול חיוך', 'טקסט ראשי, כפתור ראשי'],
  ['--ds-yellow', 'צהוב שקית', 'הדגשה, טרפז, כפתור משני'],
  ['--ds-green', 'ירוק עדכון', 'נקודת עדכון, וואטסאפ'],
  ['--ds-green-text', 'ירוק טקסט', 'ירוק על רקע בהיר'],
  ['--ds-danger', 'אדום', 'סגור, שגיאה'],
  ['--ds-ink-muted', 'טקסט משני', 'תתי-כותרות, מטא'],
  ['--ds-ink-neutral', 'טקסט ניטרלי', 'גוף בכרטיסים'],
  ['--ds-surface-blue', 'משטח כחול', 'צ׳יפים, מקומות לתמונה'],
  ['--ds-surface-cream', 'משטח קרם', 'רצועות סקשן'],
  ['--ds-border', 'קו', 'שדות טופס'],
];

const TYPE = [
  ['ds-display', 'Display · 44/900', 'מה חדש? יש חדש!'],
  ['ds-h1', 'H1 · 37/900 — כותרת סקשן', 'מוצרים ושירותים חדשים'],
  ['ds-h2', 'H2 · 30/900', 'נשמח לחזור אליכם'],
  ['ds-h3', 'H3 · 22/900 — כותרת כרטיס', 'החבילה הבסיסית'],
  ['ds-h4', 'H4 · 18/800', 'הבידול הראשון'],
  ['ds-body-lg', 'Body L · 16/400', 'לורם איפסום דולור סיט אמט, קונסקטורר אדיפיסינג אלית.'],
  ['ds-body', 'Body · 15/400', 'לורם איפסום דולור סיט אמט, קונסקטורר אדיפיסינג אלית.'],
  ['ds-sm', 'Small · 13', 'א׳-ה׳ 09:00 – 18:00'],
  ['ds-xs', 'XS · 12', '· כל מה שנוסף לאינדקס לאחרונה'],
];

function Block({ title, children }) {
  return (
    <section className="border-t border-[var(--ds-border-soft)] py-10">
      <h2 className="ds-h3 mb-6">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignSystem() {
  const [tab, setTab] = useState('הכול');
  return (
    <div dir="rtl" className="ds-root min-h-screen bg-white">
      <header className="bg-[var(--ds-surface-cream)] py-14">
        <div className="ds-container flex items-center gap-6">
          <LogoMark className="h-16 w-20" />
          <div>
            <h1 className="ds-display">סיסטם <Highlight>דיזיין</Highlight></h1>
            <p className="ds-body-lg mt-2 text-[var(--ds-ink-muted)]">שפת העיצוב של מ׳חדש: שקית, חיוך ונקודה בתנועה</p>
          </div>
        </div>
      </header>

      <main className="ds-container pb-24">
        <Block title="צבעים">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {COLORS.map(([v, name, use]) => (
              <div key={v}>
                <div className="h-20 rounded-[var(--ds-r-md)] border border-[var(--ds-border-soft)]" style={{ background: `var(${v})` }} />
                <p className="ds-sm mt-2 font-bold">{name}</p>
                <p className="ds-xs text-[var(--ds-ink-muted)]">{use}</p>
                <code className="ds-xs text-[var(--ds-ink-subtle)]" dir="ltr">{v}</code>
              </div>
            ))}
          </div>
        </Block>

        <Block title="טיפוגרפיה · OZMaadim">
          <div className="flex flex-col gap-5">
            {TYPE.map(([cls, label, sample]) => (
              <div key={cls} className="grid gap-1 sm:grid-cols-[220px_1fr] sm:items-baseline">
                <span className="ds-xs text-[var(--ds-ink-muted)]">{label}</span>
                <span className={cls}>{sample}</span>
              </div>
            ))}
          </div>
        </Block>

        <Block title="מוטיבים">
          <div className="flex flex-wrap items-end gap-12">
            <div className="text-center"><Bag className="h-24 w-28" /><p className="ds-sm mt-2">שקית</p></div>
            <div className="text-center"><Smile className="w-28" /><p className="ds-sm mt-2">חיוך</p></div>
            <div className="text-center"><Dot pulse /><p className="ds-sm mt-2">נקודה בתנועה</p></div>
            <div className="text-center"><LogoMark className="h-20 w-24" /><p className="ds-sm mt-2">סמל</p></div>
            <div className="text-center"><img src="/ds/update-to-smile.svg" alt="" className="h-24" /><p className="ds-sm mt-2">אנימציית לוגו</p></div>
          </div>
        </Block>

        <Block title="כותרת סקשן">
          <div className="flex flex-col gap-10">
            <SectionHead title="מוצרים ושירותים" highlight="חדשים" subtitle="כל מה שנוסף לאינדקס לאחרונה — מוצר, שירות או בעל מקצוע" link="#" linkLabel="לכל החדשים" />
            <SectionHead title="מה" highlight="חדש?" subtitle="מתעדכן בכל כניסה" />
            <p className="ds-display">מה <Highlight>חדש?</Highlight> יש <Highlight dot={false}>חדש!</Highlight></p>
          </div>
        </Block>

        <Block title="כפתורים">
          <div className="flex flex-wrap items-center gap-3">
            <Button arrow>רוצה לשמוע פרטים</Button>
            <Button variant="yellow" arrow>לתפוס את ההצעה</Button>
            <Button variant="whatsapp">וואטסאפ</Button>
            <Button variant="outline">שיתוף בקהילה</Button>
            <Button variant="soft" pill={false}>+ הוספה</Button>
            <Button variant="ghost">יש לי שאלה</Button>
            <Button size="sm">הוספת עסק חינם</Button>
            <Button size="lg" pill={false}>הוספת העסק שלי</Button>
          </div>
        </Block>

        <Block title="צ׳יפים ותגיות">
          <div className="flex flex-wrap gap-2">
            {['הכול', 'מוצרים', 'שירותים', 'חבילות'].map((t) => <Chip key={t} active={tab === t} onClick={() => setTab(t)}>{t}</Chip>)}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge>מבצע</Badge><Badge tone="green">חדש</Badge><Badge tone="blue">הכי נבחר</Badge><Badge tone="soft">תקף עד 30.10</Badge><Badge tone="danger">אחרונים</Badge>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 rounded-[var(--ds-r-lg)] bg-[var(--ds-blue)] p-6">
            <Bubble status="open">פתוח עכשיו · א׳-ה׳ 09:00 – 18:00</Bubble>
            <Bubble status="closed">סגור · נפתח מחר ב-09:00</Bubble>
            <RatingPill average={4.9} count={128} />
          </div>
        </Block>

        <Block title="כרטיסי פריט">
          <div className="grid gap-6 md:grid-cols-3">
            <ItemCard title="החבילה הבסיסית" description="לורם איפסום דולור סיט אמט, קונסקטורר אדיפיסינג אלית." tags={['זמין היום', 'משלוח חינם']} price={490} onCta={() => {}} />
            <ItemCard title="החבילה המומלצת" badge="הכי נבחר" description="לורם איפסום דולור סיט אמט." price={890} was={990} onCta={() => {}} />
            <ItemCard title="שירות משלים" badge="חדש" description="לורם איפסום דולור סיט אמט." price={null} onCta={() => {}} />
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <ItemCard variant="compact" title="החבילה הבסיסית" description="לורם איפסום דולור סיט אמט, קונסקטורר אדיפיסינג אלית." price={490} onCta={() => {}} />
            <ItemCard variant="compact" title="פריט נוסף" badge="1+1" price={149} onCta={() => {}} />
          </div>
        </Block>

        <Block title="המלצות">
          <div className="grid gap-6 md:grid-cols-[300px_1fr_1fr]">
            <RatingSummary ratings={[5, 5, 5, 5, 4, 5, 3, 5, 5, 4]} onWrite={() => {}} />
            <ReviewCard name="שם הלקוח" rating={5} verified meta="לפני שבוע" text="לורם איפסום דולור סיט אמט, קונסקטורר אדיפיסינג אלית. סת אלמנקום ניסי נון ניבאה." />
            <ReviewCard name="שם הלקוחה" rating={4} meta="לפני חודש" text="לורם איפסום דולור סיט אמט, קונסקטורר אדיפיסינג אלית." />
          </div>
          <p className="ds-xs mt-3 text-[var(--ds-ink-muted)]">כוכבים בודדים: <Stars value={4} /></p>
        </Block>

        <Block title="משטחים">
          <div className="grid gap-4 sm:grid-cols-4">
            <Card className="p-6">לבן + צל</Card>
            <Card tone="blue" className="p-6">כחול</Card>
            <Card tone="soft" className="p-6">כחול בהיר</Card>
            <Card tone="cream" className="p-6">קרם</Card>
          </div>
        </Block>

        <Block title="אייקוני תחומים (מונפשים)">
          <div className="grid grid-cols-3 gap-6 sm:grid-cols-6">
            {['food', 'clothing', 'renovation', 'health', 'education', 'events', 'finance', 'computers', 'vehicles', 'cleaning', 'judaica', 'chesed'].map((n) => (
              <div key={n} className="flex flex-col items-center gap-2 rounded-[var(--ds-r-md)] bg-[var(--ds-surface-blue)] p-4">
                <img src={`/ds/categories/${n}.svg`} alt="" className="h-14 w-14" />
                <code className="ds-xs" dir="ltr">{n}</code>
              </div>
            ))}
          </div>
        </Block>
      </main>
    </div>
  );
}
