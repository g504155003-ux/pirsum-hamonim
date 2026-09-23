import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Copy, MessageCircle, Users, CheckCircle2 } from 'lucide-react';
import { NEWSLETTER_SITE_URL } from '@/lib/newsletterPdf';

export default function WhatsAppSendDialog({ open, onOpenChange, issue, whatsappNumbers = [] }) {
    const [message, setMessage] = useState('');
    const [copiedMessage, setCopiedMessage] = useState(false);
    const [copiedNumbers, setCopiedNumbers] = useState(false);

    const viewerUrl = issue ? `${NEWSLETTER_SITE_URL}/newsletter/${issue.id}` : '';

    useEffect(() => {
        if (open && issue) {
            setMessage(
                `🔥 ניוזלטר המבצעים של פרסום המונים – גיליון ${issue.issue_number}\n` +
                `${issue.date_text}\n\n` +
                `כל המבצעים של השבוע מהעסקים של הקהילה, במקום אחד:\n${viewerUrl}\n\n` +
                `פרסום המונים – העסקים של הקהילה 💙`
            );
            setCopiedMessage(false);
            setCopiedNumbers(false);
        }
    }, [open, issue?.id]);

    const copy = async (text, setFlag) => {
        try {
            await navigator.clipboard.writeText(text);
            setFlag(true);
            setTimeout(() => setFlag(false), 2500);
        } catch {}
    };

    const numbersText = whatsappNumbers.join('\n');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent dir="rtl" className="max-w-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-xl font-black text-slate-900 flex items-center gap-2">
                        <MessageCircle className="w-5 h-5 text-green-600" />
                        שליחת הניוזלטר בוואטסאפ
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-5">
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800 leading-relaxed">
                        שליחה אוטומטית לכולם בוואטסאפ אינה אפשרית ללא אינטגרציה רשמית של WhatsApp Business.
                        לכן הוכן עבורך מסלול ידני מסודר: העתק את ההודעה המוכנה, ואז את רשימת המספרים, והדבק בכל שיחה בוואטסאפ.
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-bold text-slate-700">ההודעה המוכנה (ניתנת לעריכה)</label>
                            <Button
                                size="sm"
                                onClick={() => copy(message, setCopiedMessage)}
                                className="bg-green-600 hover:bg-green-700 text-white font-bold"
                            >
                                {copiedMessage ? <><CheckCircle2 className="w-4 h-4 ml-1" /> הועתק!</> : <><Copy className="w-4 h-4 ml-1" /> העתק הודעה</>}
                            </Button>
                        </div>
                        <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={8} className="text-sm leading-relaxed" />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                                <Users className="w-4 h-4 text-slate-400" />
                                מנויי הוואטסאפ ({whatsappNumbers.length})
                            </label>
                            {whatsappNumbers.length > 0 && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => copy(numbersText, setCopiedNumbers)}
                                    className="font-bold"
                                >
                                    {copiedNumbers ? <><CheckCircle2 className="w-4 h-4 ml-1 text-green-600" /> הועתק!</> : <><Copy className="w-4 h-4 ml-1" /> העתק את כל המספרים</>}
                                </Button>
                            )}
                        </div>
                        <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-slate-50">
                            {whatsappNumbers.length === 0 ? (
                                <p className="text-sm text-slate-400 text-center py-6">אין מנויי וואטסאפ</p>
                            ) : (
                                whatsappNumbers.map((num, i) => (
                                    <div key={i} dir="ltr" className="px-4 py-2 text-sm text-slate-700 font-medium">{num}</div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}