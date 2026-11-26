import { Link } from "react-router-dom";
import {
  ShoppingCart, ArrowLeft, Database, Search, SlidersHorizontal, LayoutGrid, Scale, ListChecks, Split,
  FileDown, Lightbulb, MessageCircle, LogIn, Layers, Flag, Tag
} from "lucide-react";
import { openFeedback, FeedbackHost } from "@/components/pricecomparison/Feedback";

// Explains everything the price comparison pages can do, with a way in at the top and at the bottom.
const SECTIONS = [
  {
    icon: Database, title: "מאיפה המחירים?",
    text: "רשתות המזון מחויבות בחוק לפרסם לציבור את המחירים והמבצעים בכל סניף. האתר אוסף את הקבצים האלה מדי יום, כך שהמחירים מתעדכנים כל הזמן, ממאות סניפים ברחבי הארץ.",
  },
  {
    icon: Search, title: "חיפוש מוצר",
    text: "מקלידים שם מוצר או ברקוד. כבר מהאות השלישית נפתחת רשימת הצעות. לוחצים על מוצר כדי לראות אותו, או על \"הצג את כל התוצאות ככרטיסיות\" כדי לראות את כל המוצרים המתאימים יחד, עם המחירים בכל הרשתות. אפשר גם ללחוץ על המיקרופון ולומר את שם המוצר, או על כפתור הסריקה ולכוון את המצלמה לברקוד שעל המוצר, בנייד, בטאבלט או במחשב. אפשר גם להעלות תמונה של הברקוד.",
  },
  {
    icon: SlidersHorizontal, title: "סינון לפי רשתות, ערים וסניפים",
    points: [
      "בוחרים רשת אחת או כמה רשתות, ורואים רק את המוצרים שהן מוכרות.",
      "בוחרים עיר או כמה ערים, ואפילו סניפים מסוימים, כדי לראות מחירים של המקומות שבהם אתם קונים בפועל.",
      "מסננים לפי תחום: מוצרי חלב, בשר ודגים, מזווה, ניקיון ועוד.",
      "תצוגת \"מוצרים במבצע\" מראה רק מוצרים שיש עליהם מבצע כרגע.",
    ],
  },
  {
    icon: LayoutGrid, title: "כרטיס המוצר",
    points: [
      "המחיר בכל רשת, והרשת הזולה ביותר מודגשת.",
      "בכמה הרשת הזולה זולה מהיקרה, בשקלים ובאחוזים.",
      "מבצעים ותנאיהם (כמות, מועדון, תוקף), והסניפים שבהם המחיר תקף.",
      "אפשר לבחור בין אילו רשתות להשוות בכרטיסים, בלי לשנות את רשימת המוצרים.",
    ],
  },
  {
    icon: Scale, title: "מחיר לק\"ג ולליטר",
    text: "כשאותו מוצר נמכר באריזות בגדלים שונים, ההשוואה נעשית לפי מחיר לק\"ג או לליטר, כדי שתדעו מה באמת משתלם. מוצר עם ברקוד זהה בכל הרשתות מושווה פשוט לפי מחיר האריזה.",
  },
  {
    icon: Layers, title: "מוצרים דומים",
    text: "לכל מוצר יש כפתור \"מוצרים דומים\": אותו מוצר של יצרנים אחרים ובגדלים אחרים, וגם חלופות מאותו סוג. הכול ממוין לפי המחיר לליטר או לק\"ג, והמשתלם ביותר מסומן.",
  },
  {
    icon: Tag, title: "השוואת משנת יוסף מול כל הרשתות",
    text: "בוחרים רשת, למשל משנת יוסף, ורואים בראש העמוד כמה הסל שלה זול או יקר יותר מכל רשת אחרת, על המוצרים ששתיהן מוכרות. אפשר לבדוק את זה גם לפי תחום, למשל רק מוצרי חלב. פירות וירקות מושווים בנפרד.",
  },
  {
    icon: ListChecks, title: "רשימת קניות",
    points: [
      "מוסיפים מוצרים לרשימה בלחיצה, ובוחרים כמה יחידות מכל מוצר.",
      "לוחצים \"מצא\" ורואים כמה עולה כל הרשימה בכל רשת, מהזולה ליקרה, ואת החיסכון.",
      "בוחרים עיר, ומקבלים את הסניף הזול ביותר של כל רשת בעיר, עם שם וכתובת.",
      "רשת שחסרים בה מוצרים מופיעה בנפרד, עם פירוט מה חסר.",
    ],
  },
  {
    icon: Split, title: "פיצול קנייה",
    text: "לפעמים משתלם לקנות חלק מהרשימה ברשת אחת וחלק ברשת אחרת. האתר מחשב את החלוקה הזולה ביותר בין 2 או 3 רשתות או סניפים, ומראה מה לקנות בכל מקום וכמה חוסכים. בבחירת עיר אפשר להחליט אם לפצל רק בתוך אותה עיר.",
  },
  {
    icon: FileDown, title: "הורדה כ־PDF",
    text: "ליד כל רשת וליד כל פיצול יש כפתור להורדת רשימת קניות מוכנה להדפסה: מוצר, כמות, ברקוד, מחיר ליחידה, סכום, ותיבת סימון לכל שורה. בפיצול מתקבלת רשימה נפרדת לכל רשת.",
  },
  {
    icon: LogIn, title: "האם צריך להתחבר?",
    text: "את עמוד השוואת המחירים אפשר לראות ולחפש בו בחופשיות, בלי חשבון. כדי לשמור מוצרים ברשימת קניות ולהיכנס לעמוד רשימת הקניות, צריך להתחבר לחשבון באתר. ההתחברות פשוטה ומהירה.",
  },
  {
    icon: Lightbulb, title: "טיפים",
    points: [
      "קראו את תנאי המבצע: לפעמים הוא דורש כמות מינימלית או חברות במועדון.",
      "באריזות בגדלים שונים, הסתכלו על המחיר לק\"ג או לליטר.",
      "המחירים מגיעים מהרשתות, וייתכנו טעויות. המחיר הקובע הוא המחיר בקופה.",
    ],
  },
];

function Cta({ className = "" }) {
  return (
    <Link to="/PriceComparison"
      className={"inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#FF7A1A] px-8 text-lg font-extrabold text-[#1B0F05] shadow-lg transition-colors hover:bg-[#FF8D3A] " + className}>
      <ShoppingCart className="h-5 w-5" aria-hidden="true" /> לעמוד השוואת המחירים <ArrowLeft className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}

export default function PriceComparisonGuide() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#F4F8F7]">
      <section className="bg-[#0E2A2F] text-white">
        <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:py-16">
          <span className="inline-block rounded-full bg-[#FFF8E6] px-3 py-1 text-xs font-bold text-[#5C4300]">חדש באתר</span>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">השוואת מחירי רשתות המזון</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#B8D6D2] sm:text-lg">
            כל מה שאפשר לעשות בעמוד השוואת המחירים: למצוא איפה כל מוצר הכי זול, להשוות את משנת יוסף מול כל הרשתות,
            לבנות רשימת קניות ולדעת בדיוק איפה הסל שלכם יוצא הכי משתלם.
          </p>
          <Cta className="mt-8" />
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <div className="grid gap-4 sm:grid-cols-2">
          {SECTIONS.map(({ icon: Icon, title, text, points }) => (
            <article key={title} className="rounded-3xl border border-[#DCE5E3] bg-white p-6 shadow-sm">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E6F6F3] text-[#0B7F70]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                <h2 className="text-lg font-black text-[#0E2A2F]">{title}</h2>
              </div>
              {text && <p className="leading-relaxed text-slate-600">{text}</p>}
              {points && (
                <ul className="space-y-2 text-slate-600">
                  {points.map(p => <li key={p} className="flex gap-2 leading-relaxed"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B7F70]" />{p}</li>)}
                </ul>
              )}
            </article>
          ))}
        </div>

        <div className="mt-8 rounded-3xl border border-[#F5D58A] bg-[#FFF8E6] p-6 text-center">
          <h2 className="flex items-center justify-center gap-2 text-lg font-black text-[#5C4300]"><MessageCircle className="h-5 w-5" /> העמוד חדש, ונשמח לשמוע מכם</h2>
          <p className="mt-2 text-[#5C4300]">יש לכם רעיון לשיפור, או שמצאתם מחיר שגוי? בכל עמוד יש כפתור "משוב", ובכל כרטיס מוצר יש קישור <Flag className="inline h-3.5 w-3.5" /> "דווחו על טעות".</p>
          <button type="button" onClick={() => openFeedback()} className="mt-4 rounded-xl bg-[#0B7F70] px-5 py-2.5 font-bold text-white hover:bg-[#096B5F]">שליחת משוב</button>
        </div>

        <div className="mt-10 text-center">
          <Cta />
        </div>
      </section>
      <FeedbackHost page="הסבר על השוואת המחירים" getContext={() => ""} />
    </main>
  );
}
