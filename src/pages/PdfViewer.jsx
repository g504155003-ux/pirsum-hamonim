import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Loader2, Download, Printer, Share2, FileText } from 'lucide-react';

export default function PdfViewer() {
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(true);
    const [pdfUrl, setPdfUrl] = useState('');
    const [pdfName, setPdfName] = useState('');
    const [businessName, setBusinessName] = useState('');

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const url = urlParams.get('url');
        const name = urlParams.get('name');
        const business = urlParams.get('business');
        
        if (url) {
            setPdfUrl(url);
            setPdfName(name || 'מסמך');
            setBusinessName(business || '');
        } else {
            navigate('/');
        }
    }, [navigate]);

    const handlePrint = () => {
        // Opening PDF in new window is the most reliable way to print
        window.open(pdfUrl, '_blank');
    };

    const handleShare = async () => {
        try {
            await navigator.share({
                title: pdfName,
                text: `מסמך "${pdfName}" של ${businessName}`,
                url: window.location.href
            });
        } catch (err) {
            navigator.clipboard.writeText(window.location.href);
            alert('הקישור הועתק ללוח');
        }
    };

    const viewerUrl = pdfUrl ? `https://docs.google.com/viewer?url=${encodeURIComponent(pdfUrl)}&embedded=true` : '';

    return (
        <div className="min-h-screen bg-slate-900 flex flex-col h-screen" dir="rtl">
            {/* Top Bar */}
            <div className="bg-slate-900 text-white p-4 shadow-md z-10 flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        onClick={() => navigate(-1)}
                        className="text-slate-300 hover:text-white hover:bg-slate-800 rounded-full"
                    >
                        <ArrowRight className="w-5 h-5" />
                    </Button>
                    <div>
                        <h1 className="font-bold text-lg md:text-xl flex items-center gap-2">
                            <FileText className="w-5 h-5 text-teal-500" />
                            {pdfName}
                        </h1>
                        {businessName && (
                            <p className="text-xs text-slate-400">{businessName}</p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleShare}
                        className="text-slate-300 hover:text-white hover:bg-slate-800 rounded-full"
                        title="שתף"
                    >
                        <Share2 className="w-5 h-5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handlePrint}
                        className="text-slate-300 hover:text-white hover:bg-slate-800 rounded-full hidden md:flex"
                        title="הדפס"
                    >
                        <Printer className="w-5 h-5" />
                    </Button>
                    <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                            const link = document.createElement('a');
                            link.href = pdfUrl;
                            link.download = pdfName;
                            link.click();
                        }}
                        className="bg-teal-600 hover:bg-teal-700 text-white rounded-full gap-2 px-4"
                    >
                        <Download className="w-4 h-4" />
                        <span className="hidden md:inline">הורד</span>
                    </Button>
                </div>
            </div>

            {/* Viewer Area */}
            <div className="flex-1 relative bg-slate-800 overflow-hidden">
                {isLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                        <Loader2 className="w-10 h-10 animate-spin mb-4" />
                        <p>טוען תצוגה מקדימה...</p>
                    </div>
                )}
                {viewerUrl && (
                    <iframe
                        src={viewerUrl}
                        className="w-full h-full border-0"
                        onLoad={() => setIsLoading(false)}
                        title={pdfName}
                        allowFullScreen
                    />
                )}
            </div>
        </div>
    );
}