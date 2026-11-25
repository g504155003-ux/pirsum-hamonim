import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Printer, FileText } from "lucide-react";
import EmailDesignerBackButton from "@/components/email-designer/EmailDesignerBackButton";

export default function UserGuide() {
  const contentRef = useRef(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownloadPdf = async () => {
    if (!contentRef.current) return;
    setIsGenerating(true);
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(contentRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });
      const imgData = canvas.toDataURL("image/jpeg", 0.92);
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const usableWidth = pageWidth - margin * 2;
      const imgHeightMm = (canvas.height * usableWidth) / canvas.width;

      let heightLeft = imgHeightMm;
      let position = margin;
      pdf.addImage(imgData, "JPEG", margin, position, usableWidth, imgHeightMm);
      heightLeft -= pageHeight - margin * 2;

      while (heightLeft > 0) {
        position = margin - (imgHeightMm - heightLeft);
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", margin, position, usableWidth, imgHeightMm);
        heightLeft -= pageHeight - margin * 2;
      }
      pdf.save("מדריך-למשתמש-פרסום-המונים.pdf");
    } catch (e) {
      console.error(e);
      alert("שגיאה ביצירת ה-PDF. ניתן להשתמש בכפתור ההדפסה ולבחור 'שמור כ-PDF'.");
    } finally {
      setIsGenerating(false);
    }
  };

  const Section = ({ id, icon: Icon, title, children }) => (
    <section id={id} className="mb-8 break-inside-avoid">
      <div className="flex items-center gap-3 mb-4 pb-2 border-b-2 border-teal-500">
        <div className="w-10 h-10 rounded-lg bg-teal-600 text-white flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">{title}</h2>
      </div>
      <div className="text-slate-700 leading-relaxed space-y-3">{children}</div>
    </section>
  );

  const Card = ({ title, children }) => (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 break-inside-avoid">
      <h3 className="font-bold text-teal-700 mb-2">{title}</h3>
      <div className="text-sm text-slate-600 space-y-1.5">{children}</div>
    </div>
  );

  const Bullet = ({ children }) => (
    <div className="flex gap-2">
      <span className="text-teal-500 font-bold mt-0.5">›</span>
      <span>{children}</span>
    </div>
  );

  return (
    <div dir="rtl" className="min-h-screen bg-slate-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Action bar (not printed) */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden sticky top-0 z-10 bg-slate-100 py-2">
          <EmailDesignerBackButton />
          <div className="flex gap-2">
            <Button onClick={handleDownloadPdf} disabled={isGenerating}
              className="bg-teal-600 hover:bg-teal-700 text-white gap-2">
              <Download className="w-4 h-4" />
              {isGenerating ? "מכין PDF..." : "הורד כ-PDF"}
            </Button>
            <Button variant="outline" onClick={() => window.print()} className="gap-2">
              <Printer className="w-4 h-4" /> הדפס
            </Button>
          </div>
        </div>

        {/* PDF content */}
        <div ref={contentRef} className="bg-white rounded-xl shadow-lg p-8 md:p-12">
          {/* Cover */}
          <div className="text-center mb-10 pb-8 border-b-4 border-teal-500">
            <div className="inline-flex w-16 h-16 rounded-2xl bg-teal-600 text-white items-center justify-center mb-4">
              <FileText className="w-8 h-8" />
            </div>
            <h1 className="text-4xl font-black text-slate-900 mb-2">מדריך למשתמש</h1>
            <p className="text-xl text-teal-600 font-bold">פרסום המונים — כל היכולות של האתר</p>
            <p className="text-sm text-slate-400 mt-3">גרסה 1.0 · {new Date().toLocaleDateString("he-IL")}</p>
          </div>

          {/* Intro */}
          <div className="bg-teal-50 border-r-4 border-teal-500 rounded-lg p-5 mb-8">
            <p className="text-slate-700 leading-relaxed">
              "פרסום המונים" היא הפלטפורמה המובילה לעסקים ובעלי מקצוע במגזר החרדי.
              המדריך מרכז את כל יכולות האתר לשלוש קהלי יעד:{" "}
              <strong>מבקרים</strong>, <strong>בעלי עסקים</strong> ו-<strong>מנהלי מערכת</strong>.
            </p>
          </div>

          {/* TOC */}
          <div className="mb-10">
            <h2 className="text-lg font-bold text-slate-900 mb-3">תוכן עניינים</h2>
            <ol className="list-decimal mr-5 space-y-1 text-teal-700 text-sm">
              <li>מבוא ותפקידי משתמש</li>
              <li>חלק א׳ — למבקרים</li>
              <li>חלק ב׳ — לבעלי עסקים</li>
              <li>חלק ג׳ — למנהלי מערכת</li>
              <li>שאלות נפוצות ותמיכה</li>
            </ol>
          </div>

          {/* PART A — Visitors */}
          <div className="bg-slate-900 text-white rounded-lg p-4 mb-6">
            <h2 className="text-2xl font-black">חלק א׳ — למבקרים</h2>
            <p className="text-slate-300 text-sm mt-1">כלים ויכולות זמינים לכל גולש ללא הרשמה.</p>
          </div>

          <Section id="search" icon={FileText} title="1. חיפוש וגילוי עסקים">
            <Card title="חיפוש ראשי">
              <Bullet>תיבת חיפוש בראש האתר מאפשרת חיפוש חופשי לפי שם עסק, תחום, מילות מפתח ומיקום.</Bullet>
              <Bullet>תוצאות חיפוש חכמות כוללות תיאום מילות מפתח ותוכן מועשר.</Bullet>
            </Card>
            <Card title="סינון ודפי קטגוריה-עיר">
              <Bullet>דפי SEO ייעודיים לכל שילוב של קטגוריה ועיר (לדוגמה: "מסעדות בירושלים").</Bullet>
              <Bullet>ניווט דרך תפריט-על (MegaMenu) וקטגוריות מובנות.</Bullet>
            </Card>
          </Section>

          <Section id="agent" icon={FileText} title="2. העוזר החכם (AI)">
            <Card title="חיפוש מונחה AI">
              <Bullet>כפתור "העוזר החכם" בתפריט פותח צ'אט עם מודל AI המכיר את כל עסקי המאגר.</Bullet>
              <Bullet>ניתן לתאר את הצורך בשפה טבעית ולקבל המלצות מותאמות.</Bullet>
            </Card>
          </Section>

          <Section id="business-page" icon={FileText} title="3. דף עסק">
            <Card title="תוכן הדף">
              <Bullet>תיאור מלא, תמונות, קבצי PDF, שעות פתיחה, מספרי טלפון וכתובות.</Bullet>
              <Bullet>כפתור WhatsApp ישיר עם הודעה מותאמת לדף.</Bullet>
              <Bullet>חישוב מרחק מבית העסק (בלחיצה על "איתור המרחק שלך").</Bullet>
              <Bullet>המלצות וביקורות של לקוחות, עם אפשרות להוסיף המלצה.</Bullet>
            </Card>
          </Section>

          <Section id="favorites" icon={FileText} title="4. מועדפים">
            <Bullet>שמירת עסקים לרשימת מועדפים אישית (דורש הרשמה).</Bullet>
            <Bullet>גישה מהירה מהאזור האישי.</Bullet>
          </Section>

          <Section id="alephon" icon={FileText} title="5. אלפון עסקים">
            <Bullet>דפדוף באלפון מלא של עסקים מסודר לפי אותיות וקטגוריות.</Bullet>
          </Section>

          <Section id="grocery" icon={FileText} title="6. השוואת מחירי מזון ורשימת קניות">
            <Card title="השוואת מחירים">
              <Bullet>השוואת מחירי מוצרים בין רשתות וסניפים, מתעדכן אוטומטית.</Bullet>
              <Bullet>חישוב סל הקניות הזול ביותר.</Bullet>
            </Card>
            <Card title="רשימת קניות">
              <Bullet>בניית רשימת קניות אישית ושמירתה.</Bullet>
            </Card>
          </Section>

          <Section id="newsletter" icon={FileText} title="7. הרשמה לניוזלטר">
            <Bullet>הרשמה לעדכונות במייל או ב-WhatsApp עם אימות כתובת.</Bullet>
          </Section>

          {/* PART B — Business owners */}
          <div className="bg-slate-900 text-white rounded-lg p-4 mb-6 mt-10">
            <h2 className="text-2xl font-black">חלק ב׳ — לבעלי עסקים</h2>
            <p className="text-slate-300 text-sm mt-1">ניהול נוכחות, פרסום ושיווק. דורש הרשמה ואימות מייל.</p>
          </div>

          <Section id="register" icon={FileText} title="8. פרסום עסק בחינם">
            <Card title="הרשמה">
              <Bullet>כפתור "פרסם עסק בחינם!" מוביל לאזור האישי / אשף הוספת עסק.</Bullet>
              <Bullet>ניתן להוסיף עסק ידנית או בעזרת אשף AI.</Bullet>
              <Bullet>אימות כתובת המייל של בעל העסק.</Bullet>
            </Card>
          </Section>

          <Section id="manage-business" icon={FileText} title="9. ניהול פרטי העסק">
            <Card title="עריכת כרטיס העסק">
              <Bullet>עדכון תיאור, תמונות, קטגוריות, כתובות, טלפונים, שעות פתיחה וקבצים.</Bullet>
              <Bullet>הגדרת קבלת פניות מהאתר.</Bullet>
              <Bullet>תגי SEO וכותרות מותאמות אישית.</Bullet>
            </Card>
          </Section>

          <Section id="landing" icon={FileText} title="10. דף נחיתה אישי">
            <Card title="עורך דף נחיתה">
              <Bullet>בניית דף נחיתה בעזרת בלוקים דינמיים (טקסט, תמונה, כפתור, FAQ, גלריה ועוד).</Bullet>
              <Bullet>עריכה ישיטה בתצוגה מקדימה — גרירה, בחירה ועריכה.</Bullet>
              <Bullet>הפעלה/כיבוי של דף נחיתה פעיל לגולשים.</Bullet>
              <Bullet>קישור ישיר לדף הנחיתה לשיתוף ולפרסום.</Bullet>
            </Card>
          </Section>

          <Section id="promotion" icon={FileText} title="11. שליחת פרסום והמלצות">
            <Card title="שליחה ללקוחות">
              <Bullet>שליחת פרסום/המלצות לרשימת נמענים במייל או ב-WhatsApp.</Bullet>
              <Bullet>בחירת יעד הקישור: דף העסק או דף נחיתה אישי.</Bullet>
              <Bullet>תצוגה מקדימה לפני שליחה ושמירת נמענים לחודש הבא.</Bullet>
            </Card>
            <Card title="חיבור Gmail אישי">
              <Bullet>שליחת מיילים דרך כתובת ה-Gmail האישית של בעל העסק.</Bullet>
              <Bullet>הגדרת העדפת שיטת שליחה במערכת.</Bullet>
            </Card>
          </Section>

          <Section id="email-designer" icon={FileText} title="12. מעצב המיילים">
            <Card title="מערכת העיצוב">
              <Bullet>כפתור "מעצב המיילים" בתפריט העליון פותח את מרכז העיצוב.</Bullet>
              <Bullet>עורך בלוקים חזותי (גרירה, עריכה, ייצוא HTML תקין למייל).</Bullet>
              <Bullet>תבניות מוכנות, טיוטות שמירה אוטומטית, רשימת נשלחו.</Bullet>
            </Card>
            <Card title="אנשי קשר">
              <Bullet>ניהול רשימת תפוצה אישית (כל משתמש רואה רק את שלו).</Bullet>
              <Bullet>הוספה ידנית, ייבוא קובץ/הדבקת רשימה.</Bullet>
              <Bullet>ייבוא אנשי קשר מ-Google (זמין למנהלים בלבד כרגע).</Bullet>
            </Card>
          </Section>

          <Section id="recommendations" icon={FileText} title="13. ניהול המלצות">
            <Bullet>צפייה בהמלצות ממתינות ואישור/דחייה.</Bullet>
            <Bullet>שליחת הודעת תודה לממליץ.</Bullet>
          </Section>

          <Section id="notifications" icon={FileText} title="14. העדפות התראות">
            <Card title="שליטה בסוגי המיילים מהמערכת">
              <Bullet>מתג ראשי להשתקה מוחלטת של מיילים.</Bullet>
              <Bullet>התראות על המלצות חדשות, ניהול עסק, תזכורות קידום.</Bullet>
              <Bullet>ניתן לעדכן גם דרך קישור במייל.</Bullet>
            </Card>
          </Section>

          <Section id="plans" icon={FileText} title="15. תוכניות פרסום ותשלום">
            <Card title="מסלולים">
              <Bullet>מסלול קהילתי (חינם) ומסלול פרימיום.</Bullet>
              <Bullet>תשלום מאובטח דרך טרנזילה; רכישת באנרים (ראשי/משני).</Bullet>
              <Bullet>תקופת פרסום, הארכה ידנית, והיסטוריית תשלומים.</Bullet>
            </Card>
          </Section>

          <Section id="log" icon={FileText} title="16. יומן תקשורת">
            <Bullet>תיעוד מלא של כל מייל שנשלח לבעל העסק ומצבו (נשלח/נפתח/נלחץ).</Bullet>
            <Bullet>סינון לפי סוג ולפי שיטת שליחה (Gmail/Resend).</Bullet>
          </Section>

          <Section id="summary" icon={FileText} title="17. סיכום חודשי אוטומטי">
            <Bullet>מייל סיכום חודשי אוטומטי עם נתוני צפיות ופעילות.</Bullet>
          </Section>

          {/* PART C — Admins */}
          <div className="bg-slate-900 text-white rounded-lg p-4 mb-6 mt-10">
            <h2 className="text-2xl font-black">חלק ג׳ — למנהלי מערכת</h2>
            <p className="text-slate-300 text-sm mt-1">ניהול תוכן, קטגוריות, קידום, אנליטיקה וסנכרון. נגיש למנהלים בלבד.</p>
          </div>

          <Section id="admin-panel" icon={FileText} title="18. לוח ניהול">
            <Card title="ניהול עסקים">
              <Bullet>צפייה, עריכה ומחיקת עסקים; ניהול טיוטות אוטומטיות.</Bullet>
              <Bullet>המלצות ממתינות, פניות מהאתר, הזמנות משתמשים/גרפיקאים.</Bullet>
            </Card>
            <Card title="קידום ובאנרים">
              <Bullet>קידום ידני של עסקים (boost) בעמוד הבית.</Bullet>
              <Bullet>ניהול באנרים מומלצים וקרוסלת עמוד הבית.</Bullet>
            </Card>
          </Section>

          <Section id="seo-pages" icon={FileText} title="19. ניהול תוכן ו-SEO">
            <Card title="קטגוריות ודפי SEO">
              <Bullet>ניהול קטגוריות-על ותתי-קטגוריות, ערים, דפי קטגוריה-עיר.</Bullet>
              <Bullet>יצירה/רענון אוטומטי של דפי SEO לעסקים.</Bullet>
              <Bullet>איכלוס תוכן חכם לחיפוש (BusinessSearchIndex).</Bullet>
            </Card>
          </Section>

          <Section id="gmail-admin" icon={FileText} title="20. ניהול מחברי Gmail">
            <Bullet>הקצאת עסקים לקבוצות שליחת Gmail (ניהול עומס).</Bullet>
            <Bullet>ניהול כתובות ה-Gmail המחוברות במערכת.</Bullet>
          </Section>

          <Section id="admin-system" icon={FileText} title="21. הגדרות מערכת">
            <Bullet>הגדרות כלליות, נמעני התראות מערכת, תאריכים חסומים.</Bullet>
            <Bullet>עיצוב תפריט הניווט והודעות מערכת.</Bullet>
          </Section>

          <Section id="analytics" icon={FileText} title="22. אנליטיקה וסנכרון">
            <Card title="נתונים">
              <Bullet>אנליטיקת עסקים, Google Analytics ו-Search Console.</Bullet>
              <Bullet>יומן תקשורת מלא של כל המערכת.</Bullet>
            </Card>
            <Card title="סנכרון מחירים">
              <Bullet>לוח סנכרון מחירי מזון וסניפים אוטומטי.</Bullet>
            </Card>
          </Section>

          {/* FAQ */}
          <div className="bg-teal-600 text-white rounded-lg p-4 mb-6 mt-10">
            <h2 className="text-2xl font-black">שאלות נפוצות ותמיכה</h2>
          </div>

          <Section id="faq" icon={FileText} title="שאלות נפוצות">
            <Card title="האם הפרסום בחינם?">
              <Bullet>כן, ניתן לפרסם עסק בחינם במסלול הקהילתי. מסלול פרימיום ובאנרים בתשלום.</Bullet>
            </Card>
            <Card title="איך מחברים Gmail אישי?">
              <Bullet>ממסך שליחת פרסום או מעצב המיילים, לוחצים על "חבר Gmail" ומאשרים את הגישה.</Bullet>
            </Card>
            <Card title="למי מיועד מעצב המיילים?">
              <Bullet>לכל משתמשי האתר — כל אחד רואה רק את התבניות והטיוטות שלו.</Bullet>
            </Card>
            <Card title="איך יוצרים קשר?">
              <Bullet>דף "צור קשר" בתפריט הראשי.</Bullet>
            </Card>
          </Section>

          <div className="text-center text-slate-400 text-xs mt-10 pt-6 border-t border-slate-200">
            © {new Date().getFullYear()} פרסום המונים · מדריך זה מתעדכן עם התפתחות המערכת.
          </div>
        </div>
      </div>
    </div>
  );
}