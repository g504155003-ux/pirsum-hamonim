import { Link } from "react-router-dom";
import { Info } from "lucide-react";
import { createPageUrl } from "@/utils";

// The disclaimer for price data: a short line on the price pages and in the PDFs, the full text in the site terms.
export const PRICE_DISCLAIMER =
  "המחירים והמבצעים מבוססים על הקבצים שהרשתות מפרסמות לפי חוק קידום התחרות בענף המזון, ומוצגים לצורכי מידע בלבד. " +
  "ייתכנו טעויות, עיכובים בעדכון והבדלים בין סניפים. המחיר הקובע הוא המחיר בקופה. " +
  "האתר אינו אחראי לכל נזק שייגרם מהסתמכות על המידע.";

export const PRICE_TERMS = [
  ["מקור המידע", "המידע מבוסס על נתונים שהרשתות מפרסמות לציבור לפי חוק קידום התחרות בענף המזון, התשע״ד–2014. האתר אינו קשור לרשתות ואינו מוסמך מטעמן."],
  ["אין התחייבות לדיוק", "ייתכנו טעויות, השמטות, עיכובים בעדכון או אי־התאמה בין המוצג באתר לבין המחיר, המלאי או תנאי המבצע בסניף בפועל. המחיר הקובע הוא המחיר שנגבה בקופה, לפי מדיניות הרשת."],
  ["מבצעים", "תנאי המבצעים (כמות מינימלית, מועדון לקוחות, תוקף, סניפים משתתפים) נקבעים על ידי הרשת. יש לבדוק אותם במקום."],
  ["חישובי סל ופיצול קנייה", "החישובים הם הערכה בלבד. הם אינם כוללים עלויות נסיעה, משלוח, זמינות מלאי או הנחות אישיות."],
  ["תמונות ושמות מוצרים", "מוצגים להמחשה בלבד, וייתכן שאינם זהים למוצר בפועל."],
  ["הגבלת אחריות", "השימוש באתר הוא באחריות המשתמש בלבד. בעלי האתר לא יישאו באחריות לכל נזק, ישיר או עקיף, שייגרם בעקבות השימוש במידע או הסתמכות עליו."],
  ["שינויים", "האתר רשאי לעדכן את המידע ואת התנאים בכל עת וללא הודעה מוקדמת."],
];

export default function PriceDisclaimer({ className = "" }) {
  return (
    <div dir="rtl" className={`flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500 ${className}`}>
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      <p>
        {PRICE_DISCLAIMER}{" "}
        <Link to={`${createPageUrl("TermsOfService")}#price-comparison`} className="font-semibold text-[#0B6F62] underline underline-offset-2">
          לתנאי השימוש המלאים
        </Link>
      </p>
    </div>
  );
}
