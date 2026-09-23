import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import NewsletterSignupModal from '@/components/home/NewsletterSignupModal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Share2, Bell, FileText, CheckCircle2 } from 'lucide-react';

export default function NewsletterViewer() {
    const urlParams = new URLSearchParams(window.location.search);
    const issueId = window.location.pathname.split('/')[2];
    const [issue, setIssue] = useState(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [joinOpen, setJoinOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        // פתיחה אוטומטית של חלון ההצטרפות כשמגיעים מכפתור "הצטרפות" במייל
        if (urlParams.get('join') === '1') {
            setJoinOpen(true);
        }
    }, []);

    useEffect(() => {
        if (!issueId) { setNotFound(true); setLoading(false); return; }
        base44.entities.NewsletterIssue.get(issueId)
            .then((rec) => { if (!rec || !rec.pdf_url) setNotFound(true); else setIssue(rec); })
            .catch(() => setNotFound(true))
            .finally(() => setLoading(false));
    }, [issueId]);

    const share = async () => {
        const shareData = {
            title: issue ? `ניוזלטר המבצעים – גיליון ${issue.issue_number}` : 'ניוזלטר המבצעים',
            text: '🔥 כל המבצעים של השבוע מהעסקים של הקהילה, במקום אחד',
            url: window.location.href,
        };
        if (navigator.share) {
            try { await navigator.share(shareData); return; } catch {}
        }
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {}
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-24">
                <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
            </div>
        );
    }

    if (notFound || !issue) {
        return (
            <div className="max-w-md mx-auto mt-24 text-center">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h1 className="text-xl font-bold text-slate-900">הגיליון לא נמצא</h1>
                <p className="text-slate-500 mt-2 text-sm">ייתכן שהקישור שגוי או שהגיליון הוסר.</p>
                <Link to="/"><Button className="mt-6 bg-teal-600 hover:bg-teal-700 text-white font-bold">לעמוד הבית</Button></Link>
            </div>
        );
    }

    return (
        <div dir="rtl" className="container mx-auto px-4 py-8 max-w-4xl">

            {/* כותרת הגיליון */}
            <div className="bg-gradient-to-l from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl p-8 md:p-10 text-center shadow-lg relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-l from-teal-400 to-teal-600" />
                <div className="text-sm font-bold text-teal-300 mb-2">פרסום המונים מציג</div>
                <div className="flex items-center justify-center gap-3 flex-wrap">
                    <h1 className="text-2xl md:text-4xl font-black">{issue.title}</h1>
                    <Badge className="bg-teal-500 text-white text-sm px-3 py-1">גיליון {issue.issue_number}</Badge>
                </div>
                {issue.date_text && <p className="text-slate-300 mt-3">{issue.date_text}</p>}

                <div className="flex items-center justify-center gap-3 mt-7 flex-wrap">
                    <Button
                        onClick={() => setJoinOpen(true)}
                        className="bg-teal-500 hover:bg-teal-600 text-white font-bold px-6"
                    >
                        <Bell className="w-4 h-4 ml-2" />
                        הצטרפות לניוזלטר
                    </Button>
                    <Button
                        onClick={share}
                        variant="outline"
                        className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white font-bold px-6"
                    >
                        {copied ? <><CheckCircle2 className="w-4 h-4 ml-2" /> הקישור הועתק</> : <><Share2 className="w-4 h-4 ml-2" /> שיתוף</>}
                    </Button>
                    <Link to="/">
                        <Button variant="link" className="text-slate-300 hover:text-white font-bold">לכל העסקים באתר ←</Button>
                    </Link>
                </div>
            </div>

            {/* הגיליון עצמו */}
            <div className="mt-6 rounded-3xl overflow-hidden border-2 border-slate-200 bg-slate-100 shadow-sm" style={{ height: '78vh' }}>
                <iframe src={issue.pdf_url} title={`ניוזלטר המבצעים – גיליון ${issue.issue_number}`} className="w-full h-full" />
            </div>

            <p className="text-center text-xs text-slate-400 mt-5">
                נערך ועוצב במערכת <a href="https://pirsum-hamonim.com" className="text-teal-600 font-bold">פרסום המונים</a> — העסקים של הקהילה
            </p>

            <NewsletterSignupModal open={joinOpen} onClose={() => setJoinOpen(false)} />
        </div>
    );
}