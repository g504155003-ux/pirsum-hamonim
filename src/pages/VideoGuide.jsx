import React from 'react';
import { Link } from 'react-router-dom';
import { PlayCircle, BookOpen, ArrowRight } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';

const GUIDE_VIDEO_URL = 'https://media.base44.com/videos/public/68bc9c6dd094981d49282e0d/bcc161e23_.mp4';
const GUIDE_VIDEO_POSTER_URL = 'https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/f73415a93_Screenshot2026-09-15021042.png';

export default function VideoGuide() {
    return (
        <div dir="rtl" className="min-h-screen bg-slate-50 py-10 px-4">
            <div className="max-w-3xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight inline-block">
                        עמוד ההדרכות
                        <span className="text-teal-600 text-4xl md:text-5xl">.</span>
                    </h1>
                    <p className="text-slate-500 mt-3 text-base md:text-lg">
                        סרטון קצר שמסביר איך כל שליחה מקדמת את העסק שלך
                    </p>
                </div>

                <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
                    <video
                        src={GUIDE_VIDEO_URL}
                        poster={GUIDE_VIDEO_POSTER_URL}
                        controls
                        preload="metadata"
                        playsInline
                        className="w-full aspect-video bg-black"
                    />
                </div>

                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                    <Button asChild className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl px-6 h-14 text-lg font-bold shadow-lg shadow-teal-600/20">
                        <Link to={createPageUrl("Dashboard")}>
                            <ArrowRight className="w-5 h-5 ml-2" />
                            חזרה לאיזור האישי
                        </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-14 rounded-xl text-lg font-bold border-2 border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-teal-300 hover:text-teal-700">
                        <Link to="/UserGuide">
                            <BookOpen className="w-5 h-5 ml-2" />
                            למדריך למשתמש המלא
                        </Link>
                    </Button>
                </div>
            </div>
        </div>
    );
}