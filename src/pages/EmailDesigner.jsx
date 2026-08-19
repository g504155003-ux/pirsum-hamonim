import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { getGmailConnectionStatus } from '@/functions/getGmailConnectionStatus';
import { sendDesignerEmail } from '@/functions/sendDesignerEmail';
import { toast } from 'sonner';
import { Loader2, Mail, ArrowRight, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import GmailConnectButton from '@/components/dashboard/GmailConnectButton';
import GrapesEditorWrapper from '@/components/email-designer/GrapesEditorWrapper';
import TemplatePicker from '@/components/email-designer/TemplatePicker';
import EmailDesignerToolbar from '@/components/email-designer/EmailDesignerToolbar';
import SendEmailDialog from '@/components/email-designer/SendEmailDialog';
import PreviewDialog from '@/components/email-designer/PreviewDialog';
import SaveTemplateDialog from '@/components/email-designer/SaveTemplateDialog';
import { EMAIL_TEMPLATES, BLANK_EMAIL } from '@/components/email-designer/emailTemplates';

export default function EmailDesigner() {
  const [searchParams, setSearchParams] = useSearchParams();
  const editorRef = useRef(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailEmail, setGmailEmail] = useState('');
  const [checkingGmail, setCheckingGmail] = useState(true);

  const [stage, setStage] = useState('loading'); // loading | need-gmail | pick-template | editing
  const [subject, setSubject] = useState('');
  const [initialHtml, setInitialHtml] = useState(null);
  const [designJson, setDesignJson] = useState(null);
  const [draftId, setDraftId] = useState(null);
  const [templateId, setTemplateId] = useState(null);
  const [saveState, setSaveState] = useState('idle');

  const [sendOpen, setSendOpen] = useState(false);
  const [sendMode, setSendMode] = useState('send');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [saveTplOpen, setSaveTplOpen] = useState(false);

  const draftIdRef = useRef(null);
  const didInit = useRef(false);
  const subjectRef = useRef('');
  const templateIdRef = useRef(null);
  draftIdRef.current = draftId;
  subjectRef.current = subject;
  templateIdRef.current = templateId;

  const loadGmail = useCallback(async () => {
    setCheckingGmail(true);
    try {
      const res = await getGmailConnectionStatus({});
      const connected = res?.data?.connected === true;
      setGmailConnected(connected);
      setGmailEmail(res?.data?.email || '');
    } catch {
      setGmailConnected(false);
    } finally {
      setCheckingGmail(false);
    }
  }, []);

  useEffect(() => {
    base44.auth.me().then((u) => { setUser(u); setAuthLoading(false); }).catch(() => { setUser(null); setAuthLoading(false); });
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) return;
    loadGmail();
  }, [authLoading, user, loadGmail]);

  // טעינת טיוטה/תבנית לפי query params
  useEffect(() => {
    if (didInit.current) return;
    if (authLoading || !user || !gmailConnected) return;
    didInit.current = true;
    const draftParam = searchParams.get('draft');
    const templateParam = searchParams.get('template');
    const editTplParam = searchParams.get('editTemplate');
    const newParam = searchParams.get('new');

    (async () => {
      if (draftParam) {
        try {
          const d = await base44.entities.EmailDraft.get(draftParam);
          setSubject(d.subject || '');
          setDesignJson(d.design_json || null);
          setInitialHtml(d.html_content || BLANK_EMAIL);
          setDraftId(d.id);
          setTemplateId(d.template_id || null);
          setStage('editing');
        } catch { toast.error('טיוטה לא נמצאה'); setStage('pick-template'); }
        return;
      }
      if (templateParam) {
        const t = EMAIL_TEMPLATES.find((x) => x.id === templateParam);
        if (t) { setSubject(t.subject); setInitialHtml(t.html); setStage('editing'); return; }
      }
      if (editTplParam) {
        try {
          const t = await base44.entities.EmailTemplate.get(editTplParam);
          setSubject(t.subject || '');
          setDesignJson(t.design_json || null);
          setInitialHtml(t.html_content || BLANK_EMAIL);
          setTemplateId(t.id);
          setStage('editing');
        } catch { toast.error('תבנית לא נמצאה'); setStage('pick-template'); }
        return;
      }
      if (newParam) {
        setStage('pick-template');
        return;
      }
      setStage('pick-template');
    })();
  }, [authLoading, user, gmailConnected, searchParams]);

  const handlePick = ({ template, html, subject: subj }) => {
    setInitialHtml(html);
    setSubject(subj);
    setDesignJson(null);
    setTemplateId(null);
    if (template?.id) setTemplateId(null); // תבניות מערכת אינן נשמרות כ-template_id
    setStage('editing');
  };

  const saveDraft = useCallback(async (design, html) => {
    setSaveState('saving');
    try {
      const payload = {
        subject: subjectRef.current || 'טיוטה ללא נושא',
        design_json: design,
        html_content: html,
        template_id: templateIdRef.current || null,
      };
      let id = draftIdRef.current;
      if (id) {
        await base44.entities.EmailDraft.update(id, payload);
      } else {
        const created = await base44.entities.EmailDraft.create(payload);
        if (created?.id) {
          setDraftId(created.id);
          draftIdRef.current = created.id;
          id = created.id;
          try { setSearchParams({ draft: created.id }, { replace: true }); } catch {}
        }
      }
      setSaveState('saved');
    } catch (e) {
      console.error('saveDraft error', e);
      setSaveState('idle');
    }
  }, []);

  const handleAutoSave = useCallback((design, html) => {
    saveDraft(design, html);
  }, [saveDraft]);

  const getFinalHtml = () => {
    if (!editorRef.current) return '';
    return editorRef.current.getHtml();
  };

  const handlePreview = () => {
    const html = getFinalHtml();
    setPreviewHtml(html);
    setPreviewOpen(true);
  };

  const handleTestSend = () => {
    if (!gmailConnected) { toast.error('יש לחבר את ה-Gmail תחילה'); return; }
    setSendMode('test');
    setSendOpen(true);
  };

  const handleSend = () => {
    if (!gmailConnected) { toast.error('יש לחבר את ה-Gmail תחילה'); return; }
    setSendMode('send');
    setSendOpen(true);
  };

  const handleSendConfirm = async (payload) => {
    const html = getFinalHtml();
    if (!html) { toast.error('תוכן המייל ריק'); throw new Error('תוכן ריק'); }
    const res = await sendDesignerEmail({
      to: payload.to,
      cc: payload.cc,
      bcc: payload.bcc,
      subject: payload.subject,
      html,
      is_test: payload.is_test,
      template_id: templateIdRef.current || null,
    });
    const data = res?.data || {};
    if (data.success === false) throw new Error(data.error || 'השליחה נכשלה');
    toast.success(payload.is_test ? 'מייל בדיקה נשלח לכתובת ה-Gmail שלך' : 'המייל נשלח בהצלחה');
  };

  const handleSaveTemplate = async ({ template_name, subject: subj }) => {
    const design = editorRef.current?.getDesignJson?.() || null;
    const html = getFinalHtml();
    await base44.entities.EmailTemplate.create({
      template_name,
      subject: subj,
      design_json: design,
      html_content: html,
      thumbnail: null,
    });
    toast.success('התבנית נשמרה');
  };

  // ---- Render states ----
  if (authLoading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }
  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-3" dir="rtl">
        <Mail className="w-10 h-10 text-slate-400" />
        <p className="text-slate-600">יש להתחבר כדי להשתמש במעצב המיילים.</p>
        <Button onClick={() => base44.auth.redirectToLogin(window.location.href)} className="bg-teal-600 hover:bg-teal-700">התחברות</Button>
      </div>
    );
  }

  if (checkingGmail) {
    return <div className="flex items-center justify-center h-screen" dir="rtl"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }

  if (!gmailConnected) {
    return (
      <div className="max-w-lg mx-auto mt-16 p-6" dir="rtl">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4 text-center">
          <div className="mx-auto w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center">
            <Mail className="w-7 h-7 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">חיבור Gmail אישי</h1>
          <p className="text-slate-500">כדי לשלוח מיילים ממעצב המיילים, יש לחבר את חשבון ה-Gmail האישי שלך. השליחה תתבצע אך ורק מכתובת זו, והנתונים מבודדים למשתמש שלך.</p>
          <GmailConnectButton showInfoText={false} />
          <div className="flex items-start gap-2 text-xs text-slate-400 bg-slate-50 rounded-lg p-3 text-right">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>החיבור נעשה ישירות מול Google. האתר אינו שומר את סיסמת ה-Gmail שלך ואינו יכול לגשת לחשבון של משתמש אחר.</span>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'loading' || stage === 'pick-template') {
    return (
      <div className="max-w-3xl mx-auto p-6" dir="rtl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">מעצב מיילים</h1>
          <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-1.5 rounded-full">
            <Mail className="w-4 h-4" /> <span dir="ltr">{gmailEmail}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 text-center">
          <p className="text-slate-600 mb-4">בחר כיצד להתחיל:</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => setStage('pick-template')} className="gap-2 bg-teal-600 hover:bg-teal-700">
              <Mail className="w-4 h-4" /> התחל מתבנית
            </Button>
            <Button variant="outline" onClick={() => handlePick({ template: null, html: BLANK_EMAIL, subject: '' })} className="gap-2">
              התחל ממייל ריק
            </Button>
          </div>
        </div>
        <TemplatePicker open={stage === 'pick-template'} onPick={handlePick} onClose={() => setStage('loading')} />
      </div>
    );
  }

  // editing
  return (
    <div className="flex flex-col h-screen" dir="rtl">
      <EmailDesignerToolbar
        saveState={saveState}
        onPreview={handlePreview}
        onTestSend={handleTestSend}
        onSend={handleSend}
        onSaveTemplate={() => setSaveTplOpen(true)}
        disabledSend={!gmailConnected}
      />
      <div className="flex items-center gap-2 bg-white border-b border-slate-200 px-3 py-2">
        <Link to="/EmailDrafts" className="flex items-center gap-1 text-slate-500 hover:text-slate-800 text-sm">
          <ArrowRight className="w-4 h-4" /> חזרה
        </Link>
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="נושא המייל"
          className="flex-1 border-0 focus-visible:ring-0 text-base font-semibold"
          dir="rtl"
        />
        <div className="flex items-center gap-1.5 text-xs text-green-700 bg-green-50 px-2.5 py-1 rounded-full">
          <Mail className="w-3.5 h-3.5" /> <span dir="ltr" className="font-medium">{gmailEmail}</span>
        </div>
      </div>
      <div className="flex-1 min-h-0 bg-slate-50">
        {initialHtml !== null && (
          <GrapesEditorWrapper
            ref={editorRef}
            initialHtml={designJson ? null : initialHtml}
            designJson={designJson}
            onAutoSave={handleAutoSave}
          />
        )}
      </div>

      <SendEmailDialog
        open={sendOpen}
        mode={sendMode}
        senderEmail={gmailEmail}
        defaultSubject={subject}
        onClose={() => setSendOpen(false)}
        onSend={handleSendConfirm}
      />
      <PreviewDialog open={previewOpen} html={previewHtml} onClose={() => setPreviewOpen(false)} />
      <SaveTemplateDialog
        open={saveTplOpen}
        defaultSubject={subject}
        onSave={handleSaveTemplate}
        onClose={() => setSaveTplOpen(false)}
      />
    </div>
  );
}