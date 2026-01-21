import React, { useState } from 'react';
import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle,
    DialogTrigger 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText, Printer, Download, Eye, X } from "lucide-react";

export default function DocumentPreview({ file }) {
    const [isOpen, setIsOpen] = useState(false);
    
    // Check if file is image or PDF for native display
    const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(file.url);
    const isPdf = /\.pdf$/i.test(file.url);
    
    // For other files, use Google Docs Viewer
    const viewerUrl = isImage || isPdf 
        ? file.url 
        : `https://docs.google.com/gview?url=${encodeURIComponent(file.url)}&embedded=true`;

    const handlePrint = () => {
        const printWindow = window.open(file.url, '_blank');
        if (printWindow) {
            printWindow.onload = () => {
                printWindow.print();
            };
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl hover:bg-white hover:border-teal-200 hover:shadow-md transition-all cursor-pointer group">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-teal-100 text-teal-600 rounded-lg flex items-center justify-center">
                            <FileText className="w-5 h-5" />
                        </div>
                        <div className="text-right">
                            <div className="font-bold text-slate-800 text-sm group-hover:text-teal-700 transition-colors">
                                {file.name || 'מסמך מצורף'}
                            </div>
                            <div className="text-xs text-slate-500">לחץ לצפייה מהירה</div>
                        </div>
                    </div>
                    <Eye className="w-4 h-4 text-slate-400 group-hover:text-teal-500" />
                </div>
            </DialogTrigger>
            <DialogContent className="max-w-5xl h-[90vh] p-0 overflow-hidden flex flex-col bg-slate-50">
                <div className="p-4 border-b bg-white flex justify-between items-center shadow-sm z-10">
                    <div className="flex items-center gap-2">
                        <div className="bg-teal-100 p-2 rounded-lg">
                            <FileText className="w-5 h-5 text-teal-700" />
                        </div>
                        <span className="font-bold text-lg text-slate-800">{file.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={handlePrint}
                            className="hidden md:flex gap-2"
                        >
                            <Printer className="w-4 h-4" />
                            הדפסה
                        </Button>
                        <a 
                            href={file.url} 
                            download 
                            target="_blank" 
                            rel="noopener noreferrer"
                        >
                            <Button size="sm" className="bg-teal-600 hover:bg-teal-700 gap-2">
                                <Download className="w-4 h-4" />
                                <span className="hidden md:inline">הורדה</span>
                            </Button>
                        </a>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => setIsOpen(false)}
                            className="mr-2"
                        >
                            <X className="w-5 h-5" />
                        </Button>
                    </div>
                </div>
                
                <div className="flex-1 bg-slate-100 relative w-full h-full">
                    {isImage ? (
                        <div className="w-full h-full flex items-center justify-center overflow-auto p-4">
                            <img src={file.url} alt={file.name} className="max-w-full max-h-full object-contain shadow-lg rounded" />
                        </div>
                    ) : (
                        <iframe 
                            src={viewerUrl} 
                            className="w-full h-full border-0" 
                            title="Preview"
                            allowFullScreen
                        />
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}