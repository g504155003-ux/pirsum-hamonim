import React, { useState } from 'react';
import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle,
    DialogTrigger 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText, Printer, Download, X } from "lucide-react";

export default function DocumentPreview({ file, open, onOpenChange, trigger }) {
    const [localOpen, setLocalOpen] = useState(false);
    const isOpen = open ?? localOpen;
    const setIsOpen = onOpenChange ?? setLocalOpen;
    
    // Check if file is image for native display
    const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(file.url);
    
    // For all other files (PDF, DOC, etc), use Google Docs Viewer for reliable preview
    // This avoids direct PDF loading which triggers auto-download in some browsers
    const viewerUrl = isImage 
        ? file.url 
        : `https://docs.google.com/gview?url=${encodeURIComponent(file.url)}&embedded=true`;
    // Thumbnail uses the same viewer to show the first page without triggering a download
    const thumbnailViewerUrl = viewerUrl;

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
            {open === undefined && <DialogTrigger asChild>
                {trigger ?? <div className="group cursor-pointer rounded-xl overflow-hidden border border-slate-200 hover:border-teal-300 hover:shadow-lg transition-all bg-white">
                    <div className="relative w-full bg-slate-100" style={{ aspectRatio: '1 / 1.414' }}>
                        {isImage ? (
                            <img
                                src={file.url}
                                alt={file.name}
                                className="absolute inset-0 w-full h-full object-contain"
                            />
                        ) : (
                            <iframe
                                src={thumbnailViewerUrl}
                                className="absolute inset-0 w-full h-full border-0 pointer-events-none"
                                title={file.name || 'מסמך'}
                                loading="lazy"
                            />
                        )}
                        <div className="absolute inset-0 bg-teal-600/0 group-hover:bg-teal-600/10 transition-colors flex items-center justify-center">
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 rounded-full px-3 py-1.5 text-xs font-bold text-teal-700 shadow-md">
                                לחץ לצפייה
                            </div>
                        </div>
                    </div>
                    <div className="px-3 py-2 flex items-center gap-2 border-t border-slate-100">
                        <FileText className="w-4 h-4 text-teal-600 flex-shrink-0" />
                        <span className="text-xs font-bold text-slate-700 truncate flex-1 text-right">
                            {file.name || 'מסמך מצורף'}
                        </span>
                    </div>
                </div>}
            </DialogTrigger>}
            <DialogContent className="max-w-5xl h-[90vh] p-0 overflow-hidden flex flex-col bg-slate-50">
                <div className="p-4 border-b bg-white flex justify-between items-center shadow-sm z-10">
                    <div className="flex items-center gap-2">
                        <div className="bg-teal-100 p-2 rounded-lg">
                            <FileText className="w-5 h-5 text-teal-700" />
                        </div>
                        <DialogTitle className="font-bold text-lg text-slate-800">{file.name}</DialogTitle>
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