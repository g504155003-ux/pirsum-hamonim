import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Download, Printer, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default function PdfViewer() {
    const navigate = useNavigate();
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
        window.open(pdfUrl, '_blank');
    };

    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = pdfUrl;
        link.download = pdfName;
        link.click();
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir="rtl">
            <Card className="w-full max-w-md shadow-lg border-0 bg-white">
                <CardHeader className="text-center pb-2">
                    <div className="mx-auto bg-teal-50 w-20 h-20 rounded-full flex items-center justify-center mb-6">
                        <FileText className="w-10 h-10 text-teal-600" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-slate-900">{pdfName}</CardTitle>
                    {businessName && (
                        <CardDescription className="text-lg mt-2 text-slate-500">
                            מאת: {businessName}
                        </CardDescription>
                    )}
                </CardHeader>
                <CardContent className="space-y-4 pt-6">
                    <Button 
                        onClick={handleDownload}
                        className="w-full h-14 text-lg font-bold bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-md hover:shadow-lg transition-all"
                    >
                        <Download className="w-6 h-6 ml-3" />
                        הורד מסמך
                    </Button>
                    
                    <Button 
                        onClick={handlePrint}
                        variant="outline"
                        className="w-full h-14 text-lg font-medium border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl"
                    >
                        <Printer className="w-6 h-6 ml-3" />
                        הדפס מסמך
                    </Button>

                    <Button 
                        onClick={() => navigate(-1)}
                        variant="ghost"
                        className="w-full mt-4 text-slate-400 hover:text-slate-600"
                    >
                        <ArrowRight className="w-4 h-4 ml-2" />
                        חזור לעסק
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}