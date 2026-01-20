import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Loader2, Download, ExternalLink } from 'lucide-react';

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

    const viewerUrl = pdfUrl ? `https://docs.google.com/viewer?url=${encodeURIComponent(pdfUrl)}&embedded=true` : '';

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
            <div className="container mx-auto py-6 px-4">
                <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-orange-500 to-red-500 p-6 text-white">
                        <div className="flex items-center justify-between gap-4 mb-4">
                            <Button
                                variant="ghost"
                                onClick={() => navigate(-1)}
                                className="text-white hover:bg-white/20"
                            >
                                <ArrowRight className="w-5 h-5 ml-2" />
                                חזור
                            </Button>
                            <div className="flex gap-2">
                                <Button
                                    variant="ghost"
                                    onClick={() => window.open(`https://docs.google.com/viewer?url=${encodeURIComponent(pdfUrl)}`, '_blank')}
                                    className="text-white hover:bg-white/20"
                                    title="פתח בחלון חדש"
                                >
                                    <ExternalLink className="w-5 h-5" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    onClick={() => {
                                        const link = document.createElement('a');
                                        link.href = pdfUrl;
                                        link.download = pdfName;
                                        link.click();
                                    }}
                                    className="text-white hover:bg-white/20"
                                    title="הורד קובץ"
                                >
                                    <Download className="w-5 h-5" />
                                </Button>
                            </div>
                        </div>
                        <div className="space-y-2">
                            {businessName && (
                                <p className="text-white/90 text-sm font-medium">עסק: {businessName}</p>
                            )}
                            <h1 className="text-2xl md:text-3xl font-bold">{pdfName}</h1>
                        </div>
                    </div>

                    {/* PDF Viewer */}
                    <div className="relative w-full bg-gray-100" style={{ height: 'calc(100vh - 200px)', minHeight: '800px' }}>
                        {isLoading && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white z-10">
                                <Loader2 className="w-12 h-12 animate-spin text-orange-500 mb-4" />
                                <p className="text-gray-600 font-medium">טוען את המסמך...</p>
                            </div>
                        )}
                        {viewerUrl && (
                            <iframe
                                src={viewerUrl}
                                className="w-full h-full border-0"
                                onLoad={() => setIsLoading(false)}
                                title={pdfName}
                            />
                        )}
                    </div>

                    {/* Footer Info */}
                    <div className="bg-gray-50 p-4 border-t">
                        <p className="text-sm text-gray-600 text-center">
                            💡 ניתן להשתמש בגלגלת העכבר או במקשי החצים לגלילה במסמך
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}