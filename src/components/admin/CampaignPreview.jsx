import React from 'react';
import { addUnsubscribeFooter } from '@/lib/campaignHtmlImport';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';

const STYLES = {
  container: `max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); font-family: 'Heebo', 'Assistant', Arial, sans-serif;`,
  header: `background: linear-gradient(to bottom right, #1a1a1a, #000000); padding: 30px 20px; text-align: center;`,
  logo: `color: white; font-size: 24px; font-weight: 800; text-decoration: none; letter-spacing: 1px;`,
  body: `padding: 40px 30px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.6;`,
  footer: `background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;`,
  unsubscribe: `color: #14b8a6; text-decoration: none; font-weight: 600;`,
};

export function buildPreviewHtml(subject, bodyHtml) {
  const unsubscribeUrl = 'https://pirsum-hamonim.com/unsubscribe?email=preview@example.com';
  return `<!DOCTYPE html><html dir="rtl" lang="he"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${subject}</title></head><body style="margin:0;padding:20px;background-color:#f1f5f9;font-family:'Heebo','Assistant',Arial,sans-serif;"><div style="${STYLES.container}"><div style="${STYLES.header}"><div style="${STYLES.logo}">פרסום המונים</div><div style="color:#cbd5e1;font-size:14px;margin-top:8px;letter-spacing:0.5px;">אתר לפרסום עסקים ובעלי מקצוע למגזר החרדי</div></div><div style="${STYLES.body}">${bodyHtml}</div><div style="${STYLES.footer}"><p style="margin:0;">הודעה זו נשלחה ממערכת פרסום המונים</p><p style="margin:10px 0;"><a href="${unsubscribeUrl}" style="${STYLES.unsubscribe}">הסרה מרשימת התפוצה</a></p><p style="margin:5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p></div></div></body></html>`;
}

export default function CampaignPreview({ open, onClose, subject, bodyHtml, isRawHtml }) {
  const fullHtml = isRawHtml
    ? addUnsubscribeFooter(bodyHtml || '', 'preview@example.com')
    : buildPreviewHtml(subject || '', bodyHtml || '');
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>תצוגה מקדימה</DialogTitle>
          <DialogDescription>כך ייראה המייל אצל בעל העסק</DialogDescription>
        </DialogHeader>
        <iframe
          srcDoc={fullHtml}
          title="תצוגה מקדימה"
          sandbox="allow-popups"
          className="w-full h-[60vh] rounded-lg border border-slate-200"
        />
      </DialogContent>
    </Dialog>
  );
}