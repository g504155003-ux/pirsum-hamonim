import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { resolveBusinessDeletion } from '@/functions/resolveBusinessDeletion';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { Check, X, Trash2, Clock, Mail, HelpCircle, Send } from 'lucide-react';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { toast } from 'sonner';

export default function AdminDeletionRequests() {
  const queryClient = useQueryClient();
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [inquiryConfirmId, setInquiryConfirmId] = useState(null);
  const [sendingInquiryId, setSendingInquiryId] = useState(null);

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['businessDeletionRequests'],
    queryFn: async () => {
      const all = await base44.entities.BusinessDeletionRequest.list('-requested_at');
      return all || [];
    },
    staleTime: 0,
    refetchOnWindowFocus: true
  });

  const pending = requests.filter(r => r.status === 'pending');
  const resolved = requests.filter(r => r.status !== 'pending');

  const handleApprove = async (req) => {
    setProcessingId(req.id);
    try {
      const res = await resolveBusinessDeletion({ request_id: req.id, action: 'approve' });
      if (res?.data?.success) {
        toast.success(`העסק "${req.business_name}" נמחק בהצלחה`);
        queryClient.invalidateQueries(['businessDeletionRequests']);
        queryClient.invalidateQueries(['userBusinesses']);
        queryClient.invalidateQueries({ queryKey: ['businesses'] });
      } else {
        toast.error(res?.data?.error || 'שגיאה באישור המחיקה');
      }
    } catch (e) {
      toast.error(e?.response?.data?.error || 'שגיאה באישור המחיקה');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (req) => {
    setProcessingId(req.id);
    try {
      const res = await resolveBusinessDeletion({ request_id: req.id, action: 'reject', rejection_reason: rejectReason || null });
      if (res?.data?.success) {
        toast.success(`בקשת המחיקה ל"${req.business_name}" נדחתה`);
        queryClient.invalidateQueries(['businessDeletionRequests']);
        queryClient.invalidateQueries(['userBusinesses']);
        setRejectingId(null);
        setRejectReason('');
      } else {
        toast.error(res?.data?.error || 'שגיאה בדחיית הבקשה');
      }
    } catch (e) {
      toast.error(e?.response?.data?.error || 'שגיאה בדחיית הבקשה');
    } finally {
      setProcessingId(null);
    }
  };

  const handleSendInquiry = async (req) => {
    setSendingInquiryId(req.id);
    try {
      const subject = `לפני שנמחיק את "${req.business_name}" — נשמח להבין למה`;
      const html = `
        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right;">
          <h2>שלום,</h2>
          <p>ראינו שהוגשה בקשה למחיקת העסק <strong>${req.business_name}</strong> מהאתר שלנו.</p>
          <p>לפני שנמחיק, נשמח מאוד להבין את הסיבה. האם היה משהו שלא סיפק אותך? משהו בשירות, בתנאים או באופן הפרסום שהפריע לך?</p>
          <p>כל מילה ממך תעזור לנו לשפר ולהתאים את עצמנו טוב יותר.</p>
          <p><strong>אם ברצונך להגיב — פשוט לחץ על כפתור ה"תשובה" במייל זה וספר לנו בכמה מילים, אנחנו קוראים כל תשובה.</strong></p>
        </div>
      `;
      const res = await sendEmailViaResend({
        to: req.owner_email,
        subject,
        html,
        from_name: 'פרסום המונים',
        reply_to: 'info@pirsum-hamonim.com',
        business_id: req.business_id,
        business_name: req.business_name,
        email_type: 'inquiry',
      });
      if (res?.data?.success === false) {
        toast.error(res?.data?.error || 'שליחת הבירור נכשלה');
        return;
      }
      await base44.entities.BusinessDeletionRequest.update(req.id, { inquiry_sent_at: new Date().toISOString() });
      toast.success(`בירור נשלח ל-${req.owner_email}`);
      setInquiryConfirmId(null);
      queryClient.invalidateQueries(['businessDeletionRequests']);
    } catch (e) {
      toast.error(e?.response?.data?.error || 'שליחת הבירור נכשלה');
    } finally {
      setSendingInquiryId(null);
    }
  };

  if (isLoading) {
    return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
  }

  const formatDate = (d) => d ? new Date(d).toLocaleString('he-IL') : '—';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
          <Trash2 className="w-6 h-6 text-red-600" />
          בקשות מחיקת עסק
        </h2>
        <p className="text-slate-500 text-sm">אישור או דחייה של בקשות מחיקה מבעלי עסקים. העסק מוסתר עד לטיפול.</p>
      </div>

      {pending.length === 0 && resolved.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-slate-500">
            אין בקשות מחיקה.
          </CardContent>
        </Card>
      )}

      {pending.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" />
            ממתינות לטיפול ({pending.length})
          </h3>
          {pending.map(req => (
            <Card key={req.id} className="border-amber-200 bg-amber-50/30">
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-bold text-slate-900 text-lg">{req.business_name}</div>
                    <div className="text-sm text-slate-600 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" />
                      {req.owner_email}
                    </div>
                    <div className="text-xs text-slate-500">הוגשה: {formatDate(req.requested_at)}</div>
                    {req.inquiry_sent_at && <div className="text-xs text-teal-600">בירור נשלח: {formatDate(req.inquiry_sent_at)}</div>}
                  </div>
                  <div className="flex flex-col gap-2 min-w-[200px]">
                    <Button
                      onClick={() => handleApprove(req)}
                      disabled={processingId === req.id}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      <Check className="w-4 h-4" />
                      אישור מחיקה
                    </Button>
                    <Button
                      onClick={() => setRejectingId(rejectingId === req.id ? null : req.id)}
                      variant="outline"
                      className="border-slate-300"
                    >
                      <X className="w-4 h-4" />
                      דחייה
                    </Button>
                    <Button
                      onClick={() => req.inquiry_sent_at ? setInquiryConfirmId(inquiryConfirmId === req.id ? null : req.id) : handleSendInquiry(req)}
                      variant="outline"
                      className="border-slate-300"
                      disabled={sendingInquiryId === req.id}
                    >
                      <HelpCircle className="w-4 h-4" />
                      {req.inquiry_sent_at ? 'שלח בירור שוב' : 'שלח בירור לבעל העסק'}
                    </Button>
                  </div>
                </div>
                {rejectingId === req.id && (
                  <div className="mt-4 pt-4 border-t border-amber-200 space-y-2">
                    <textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="סיבת דחייה (אופציונלי) — תישלח לבעל העסק"
                      className="w-full rounded-lg border border-slate-200 p-2 text-sm min-h-[70px]"
                    />
                    <div className="flex gap-2 justify-end">
                      <Button variant="ghost" onClick={() => { setRejectingId(null); setRejectReason(''); }}>ביטול</Button>
                      <Button onClick={() => handleReject(req)} disabled={processingId === req.id} variant="outline" className="border-slate-400">
                        אשר דחייה
                      </Button>
                    </div>
                  </div>
                )}
                {inquiryConfirmId === req.id && (
                  <div className="mt-4 pt-4 border-t border-amber-200 space-y-2">
                    <p className="text-sm text-slate-700">
                      בירור כבר נשלח לבעל העסק בתאריך {formatDate(req.inquiry_sent_at)}. האם אתה בטוח שברצונך לשלוח שוב?
                    </p>
                    <div className="flex gap-2 justify-end">
                      <Button variant="ghost" onClick={() => setInquiryConfirmId(null)}>ביטול</Button>
                      <Button onClick={() => handleSendInquiry(req)} disabled={sendingInquiryId === req.id} variant="outline" className="border-slate-400">
                        <Send className="w-4 h-4" />
                        כן, שלח שוב
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {resolved.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-slate-800">היסטוריית בקשות ({resolved.length})</h3>
          {resolved.map(req => (
            <Card key={req.id}>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-800">{req.business_name}</div>
                    <div className="text-xs text-slate-500">{req.owner_email} · טופל: {formatDate(req.resolved_at)}</div>
                    {req.rejection_reason && <div className="text-xs text-slate-500">סיבת דחייה: {req.rejection_reason}</div>}
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap ${
                    req.status === 'approved' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {req.status === 'approved' ? 'אושרה (נמחק)' : 'נדחתה'}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}