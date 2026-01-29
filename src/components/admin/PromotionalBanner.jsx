import React from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import html2canvas from "html2canvas";
import { toast } from "sonner";

export default function PromotionalBanner() {
  const bannerRef = React.useRef(null);
  const [isDownloading, setIsDownloading] = React.useState(false);

  const handleDownload = async () => {
    if (!bannerRef.current) return;
    
    setIsDownloading(true);
    toast.loading("מייצר את הקובץ...");

    try {
      const canvas = await html2canvas(bannerRef.current, {
        scale: 2,
        backgroundColor: '#0f172a',
        logging: false,
      });

      const link = document.createElement('a');
      link.download = 'פרסום-המונים-באנר.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      toast.dismiss();
      toast.success("הקובץ הורד בהצלחה!");
    } catch (error) {
      toast.dismiss();
      toast.error("שגיאה בהורדת הקובץ");
      console.error(error);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-slate-900">באנר פרסומי</h3>
          <p className="text-sm text-slate-600 mt-1">הורד באנר פרסומי לשיתוף ברשתות החברתיות</p>
        </div>
        <Button 
          onClick={handleDownload}
          disabled={isDownloading}
          className="bg-teal-600 hover:bg-teal-700 text-white"
        >
          <Download className="w-4 h-4 ml-2" />
          הורד באנר
        </Button>
      </div>

      {/* Banner Preview */}
      <div 
        ref={bannerRef}
        className="relative overflow-hidden rounded-2xl shadow-2xl"
        style={{ width: '1200px', height: '630px', maxWidth: '100%' }}
      >
        {/* Background Gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900"></div>
        
        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-600/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-teal-600/10 rounded-full blur-3xl"></div>

        {/* Content */}
        <div className="relative h-full flex flex-col items-center justify-center px-16 text-center">
          {/* Logo/Title */}
          <div className="mb-8">
            <h1 className="text-7xl font-black text-white tracking-tight mb-2">
              פרסום המונים
              <span className="text-teal-500 text-8xl">.</span>
            </h1>
            {/* Teal Line under title */}
            <div className="h-2 w-64 bg-teal-600 rounded-full mx-auto mt-4"></div>
          </div>

          {/* Main Message */}
          <div className="space-y-6 mb-10">
            <h2 className="text-5xl font-bold text-white leading-tight">
              העסק שלך מגיע ל-<span className="text-teal-400">7 אנשים</span>
            </h2>
            <p className="text-3xl text-slate-300 font-medium">
              רק ב-13 ₪ לחודש!
            </p>
          </div>

          {/* Features */}
          <div className="grid grid-cols-3 gap-8 mb-10 w-full max-w-4xl">
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
              <div className="text-4xl mb-3">📢</div>
              <p className="text-white font-bold text-lg">פרסום ממוקד</p>
              <p className="text-slate-400 text-sm mt-1">לקהל הרלוונטי</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
              <div className="text-4xl mb-3">💰</div>
              <p className="text-white font-bold text-lg">מחיר משתלם</p>
              <p className="text-slate-400 text-sm mt-1">13 ₪ בלבד</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
              <div className="text-4xl mb-3">⚡</div>
              <p className="text-white font-bold text-lg">תוצאות מיידיות</p>
              <p className="text-slate-400 text-sm mt-1">מקבלים חשיפה מהר</p>
            </div>
          </div>

          {/* Call to Action */}
          <div className="bg-teal-600 text-white px-12 py-4 rounded-2xl shadow-2xl transform hover:scale-105 transition-transform">
            <p className="text-3xl font-black">הצטרף עכשיו!</p>
            <p className="text-lg mt-1 font-medium opacity-90">www.parsum-hamonim.co.il</p>
          </div>
        </div>

        {/* Bottom decoration */}
        <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-teal-600 via-teal-500 to-teal-600"></div>
      </div>

      {/* Small Preview for mobile */}
      <div className="lg:hidden">
        <p className="text-sm text-slate-500 text-center">
          תצוגה מקדימה - הקובץ שיורד יהיה באיכות גבוהה
        </p>
      </div>
    </div>
  );
}