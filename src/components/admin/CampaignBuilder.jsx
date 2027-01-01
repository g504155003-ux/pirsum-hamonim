import React, { useState, useEffect, useCallback, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import CampaignFormatToolbar from './CampaignFormatToolbar';
import { campaignBodyToHtml, campaignHtmlToText } from '@/lib/campaignBodyHtml';
import { addUnsubscribeFooter } from '@/lib/campaignHtmlImport';
import CampaignHtmlUpload from './CampaignHtmlUpload';
import { Loader2, Sparkles, Eye, Send, Mail, RefreshCw, Users, Plus, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { rewriteCampaignText } from '@/functions/rewriteCampaignText';
import EmailConditionBuilder, { DYNAMIC_FIELDS } from './EmailConditionBuilder';
import CampaignPreview from './CampaignPreview';
import BusinessSelector from './BusinessSelector';

const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

const PAGES = [
  { path: '/Dashboard', label: 'האיזור האישי (לוח הבקרה)' },
  { path: '/', label: 'עמוד הבית' },
  { path: '/About', label: 'אודות' },
  { path: '/FAQ', label: 'שאלות ותשובות' },
  { path: '/Contact', label: 'צור קשר' },
  { path: '/AllReviews', label: 'כל ההמלצות' },
];

function matchCondition(business, cond) {
  const val = business[cond.field];
  switch (cond.operator) {
    case 'equals':
      if (typeof val === 'boolean') return val === (cond.value === 'true');
      if (Array.isArray(val)) return val.includes(cond.value);
      return String(val) === String(cond.value);
    case 'not_equals':
      if (typeof val === 'boolean') return val !== (cond.value === 'true');
      return String(val) !== String(cond.value);
    case 'contains':
      if (Array.isArray(val)) return val.some(v => String(v).toLowerCase().includes(String(cond.value).toLowerCase()));
      if (typeof val === 'string') return val.toLowerCase().includes(String(cond.value).toLowerCase());
      return false;
    case 'is_empty':
      if (val == null) return true;
      if (Array.isArray(val)) return val.length === 0;
      if (typeof val === 'string') return val.trim() === '';
      return false;
    case 'is_not_empty':
      if (val == null) return false;
      if (Array.isArray(val)) return val.length > 0;
      if (typeof val === 'string') return val.trim() !== '';
      return true;
    case 'gt': return Number(val) > Number(cond.value);
    case 'lt': return Number(val) < Number(cond.value);
    case 'gte': return Number(val) >= Number(cond.value);
    case 'lte': return Number(val) <= Number(cond.value);
    default: return true;
  }
}

function countMatching(businesses, conditions) {
  return businesses.filter(b => {
    if (!b.owner_email || b.email_blocked) return false;
    return conditions.every(cond => matchCondition(b, cond));
  });
}

async function loadEnrichedBusinesses() {
  const [businesses, landingPages, unsubscribed] = await Promise.all([
    base44.entities.Business.list('-created_date', 1000),
    base44.entities.LandingPage.list('-updated_date', 500).catch(() => []),
    base44.entities.UnsubscribeList.list('-created_date', 1000).catch(() => []),
  ]);
  const lpBusinessIds = new Set((landingPages || []).map(p => p.business_id).filter(Boolean));
  const unsubscribedEmails = new Set(unsubscribed.map(u => String(u.email || '').trim().toLowerCase()));
  return businesses.map(b => ({
    ...b,
    email_blocked: b.notif_master_enabled === false || unsubscribedEmails.has(String(b.owner_email || '').trim().toLowerCase()),
    has_standalone_landing_page: lpBusinessIds.has(b.id) && !b.is_landing_page_active,
  }));
}

function replaceFields(html, business) {
  if (!business) return html;
  return html.replace(/\[\[(\w+)\]\]/g, (match, field) => {
    const val = business[field];
    if (val == null) return '';
    if (Array.isArray(val)) return val.join(', ');
    if (typeof val === 'object') return '';
    return String(val);
  });
}

export default function CampaignBuilder({ onCreated, editCampaign }) {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isRawHtml, setIsRawHtml] = useState(false);
  const bodyTextareaRef = useRef(null);
  const [conditions, setConditions] = useState([{ field: 'is_active', operator: 'equals', value: 'true' }]);
  const [targetType, setTargetType] = useState('conditions');
  const [manualBusinessIds, setManualBusinessIds] = useState([]);
  const [perDay, setPerDay] = useState(50);
  const [sendDays, setSendDays] = useState([0, 1, 2, 3, 4]);
  const [sendTime, setSendTime] = useState('07:00');
  const [fromName, setFromName] = useState('פרסום המונים');
  const [replyTo, setReplyTo] = useState('info@pirsum-hamonim.com');
  const [linkPage, setLinkPage] = useState('/Dashboard');
  const [linkText, setLinkText] = useState('');
  const [externalUrl, setExternalUrl] = useState('');

  const [allBusinesses, setAllBusinesses] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [recipientCount, setRecipientCount] = useState(null);
  const [loadingCount, setLoadingCount] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [creating, setCreating] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [testEmailTarget, setTestEmailTarget] = useState('self');
  const [testEmailRecipients, setTestEmailRecipients] = useState([]);

  useEffect(() => {
    base44.entities.User.filter({ role: 'admin' }).then(setAdminUsers).catch(() => {});
  }, []);

  const refreshCount = useCallback(async () => {
    setLoadingCount(true);
    try {
      const all = allBusinesses.length > 0 ? allBusinesses : await loadEnrichedBusinesses();
      setAllBusinesses(all);
      if (targetType === 'manual') {
        setRecipientCount(all.filter(b => manualBusinessIds.includes(b.id) && b.owner_email && !b.email_blocked).length);
      } else {
        setRecipientCount(countMatching(all, conditions).length);
      }
    } catch { setRecipientCount(null); }
    finally { setLoadingCount(false); }
  }, [conditions, targetType, manualBusinessIds, allBusinesses]);

  useEffect(() => {
    const t = setTimeout(refreshCount, 400);
    return () => clearTimeout(t);
  }, [refreshCount]);

  useEffect(() => {
    if (editCampaign) {
      setName(editCampaign.campaign_name || '');
      setSubject(editCampaign.subject || '');
      setBody(editCampaign.body_html || '');
      setIsRawHtml(Boolean(editCampaign.is_raw_html));
      try { setConditions(JSON.parse(editCampaign.conditions || '[]')); } catch { setConditions([{ field: 'is_active', operator: 'equals', value: 'true' }]); }
      setTargetType(editCampaign.target_type || 'conditions');
      setManualBusinessIds(editCampaign.manual_business_ids || []);
      setPerDay(editCampaign.per_day || 50);
      setSendDays(editCampaign.send_days || [0, 1, 2, 3, 4]);
      setSendTime(editCampaign.send_time || '07:00');
      setFromName(editCampaign.from_name || 'פרסום המונים');
      setReplyTo(editCampaign.reply_to || 'info@pirsum-hamonim.com');
    }
  }, [editCampaign]);

  const handleAiRewrite = async () => {
    if (!body.trim()) return;
    setAiLoading(true);
    try {
      const res = await rewriteCampaignText({ text: body });
      const result = res?.data?.text || res?.text;
      setBody(typeof result === 'string' ? campaignHtmlToText(result) : body);
    } catch (e) { console.error(e); }
    finally { setAiLoading(false); }
  };

  const handleHtmlImported = ({ html, title }) => {
    setBody(html);
    setIsRawHtml(true);
    if (!subject.trim() && title) setSubject(title);
  };

  const handleHtmlRemoved = () => {
    setBody('');
    setIsRawHtml(false);
  };

  const finalBodyHtml = () => (isRawHtml ? body : campaignBodyToHtml(body));

  const handleTestEmail = async () => {
    if (!subject.trim() || !body.trim()) return;
    setSendingTest(true);
    try {
      const all = allBusinesses.length > 0 ? allBusinesses : await loadEnrichedBusinesses();
      if (allBusinesses.length === 0) setAllBusinesses(all);
      let firstBusiness = null;
      if (targetType === 'manual') {
        firstBusiness = all.find(b => manualBusinessIds.includes(b.id) && b.owner_email);
      } else {
        firstBusiness = all.find(b => b.owner_email && conditions.every(cond => matchCondition(b, cond)));
      }
      const filledBody = isRawHtml ? body : replaceFields(campaignBodyToHtml(body), firstBusiness);

      let recipients = [];
      if (testEmailTarget === 'self') {
        const user = await base44.auth.me();
        recipients = [user.email];
      } else if (testEmailTarget === 'all') {
        recipients = adminUsers.map(a => a.email).filter(Boolean);
      } else {
        recipients = testEmailRecipients;
      }
      if (recipients.length === 0) { alert('לא נבחרו נמענים'); return; }
      for (const email of recipients) {
        const html = isRawHtml ? replaceFields(addUnsubscribeFooter(filledBody, email), firstBusiness) : filledBody;
        await sendEmailViaResend({ to: email, subject, html, from_name: fromName, raw_html: isRawHtml });
      }
      alert(`מייל ניסיון נשלח ל-${recipients.length} נמענים${firstBusiness ? ` (עם נתוני: ${firstBusiness.name})` : ''}`);
    } catch (e) { alert('שגיאה: ' + e.message); }
    finally { setSendingTest(false); }
  };

  const buildCampaignData = () => ({
    campaign_name: name,
    subject,
    body_html: finalBodyHtml(),
    is_raw_html: isRawHtml,
    conditions: JSON.stringify(conditions),
    target_type: targetType,
    manual_business_ids: manualBusinessIds,
    per_day: perDay,
    send_days: sendDays,
    send_time: sendTime,
    from_name: fromName,
    reply_to: replyTo,
  });

  const handleSaveDraft = async () => {
    if (!name.trim()) return;
    setSavingDraft(true);
    try {
      const data = buildCampaignData();
      if (editCampaign) {
        await base44.entities.EmailCampaign.update(editCampaign.id, { ...data, status: 'draft' });
      } else {
        await base44.entities.EmailCampaign.create({
          ...data,
          status: 'draft',
          total_recipients: targetType === 'manual' ? manualBusinessIds.length : 0,
          sent_count: 0,
          sent_business_ids: [],
        });
      }
      onCreated?.();
    } catch (e) { alert('שגיאה: ' + e.message); }
    finally { setSavingDraft(false); }
  };

  const handleCreate = async () => {
    if (!name.trim() || !subject.trim() || !body.trim()) return;
    setCreating(true);
    try {
      let totalRecipients = 0;
      if (targetType === 'manual') {
        totalRecipients = manualBusinessIds.length;
      } else {
        const all = allBusinesses.length > 0 ? allBusinesses : await loadEnrichedBusinesses();
        totalRecipients = countMatching(all, conditions).length;
      }
      const data = buildCampaignData();
      if (editCampaign) {
        await base44.entities.EmailCampaign.update(editCampaign.id, { ...data, status: 'active', total_recipients: totalRecipients });
      } else {
        await base44.entities.EmailCampaign.create({
          ...data,
          status: 'active',
          total_recipients: totalRecipients,
          sent_count: 0,
          sent_business_ids: [],
          started_at: new Date().toISOString(),
        });
      }
      setName(''); setSubject(''); setBody(''); setIsRawHtml(false);
      onCreated?.();
    } catch (e) { alert('שגיאה: ' + e.message); }
    finally { setCreating(false); }
  };

  const insertLink = () => {
    if (!linkText.trim()) return;
    let url;
    if (linkPage === 'external') {
      url = externalUrl.trim();
      if (!url) return;
      if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    } else {
      url = `https://pirsum-hamonim.com${linkPage}`;
    }
    const linkHtml = `<div style="text-align:center;margin:24px 0;"><a href="${url}" style="display:inline-block;background:#14b8a6;color:white;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:16px;">${linkText}</a></div>`;
    setBody(prev => `${prev}\n${linkHtml}`);
    setLinkText('');
  };

  const toggleDay = (day) => {
    setSendDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-900">{editCampaign ? 'עריכת קמפיין' : 'קמפיין חדש'}</h3>
        {editCampaign && (
          <Button size="sm" variant="ghost" onClick={() => onCreated?.()} className="text-xs text-slate-500">
            ביטול עריכה
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label className="block mb-1 text-sm">שם הקמפיין</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="לדוגמה: תזכורת עדכון פרטים" />
        </div>
        <div>
          <Label className="block mb-1 text-sm">נושא המייל</Label>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="נושא" />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <Label className="text-sm">תוכן המייל</Label>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={handleAiRewrite} disabled={aiLoading || isRawHtml || !body.trim()} className="text-xs">
              {aiLoading ? <Loader2 className="w-3 h-3 ml-1 animate-spin" /> : <Sparkles className="w-3 h-3 ml-1" />}
              שיפור AI
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowPreview(true)} disabled={!body.trim()} className="text-xs">
              <Eye className="w-3 h-3 ml-1" /> תצוגה מקדימה
            </Button>
          </div>
        </div>
        <CampaignHtmlUpload key={editCampaign?.id || 'new'} active={isRawHtml} hasText={Boolean(body.trim())} onImported={handleHtmlImported} onRemove={handleHtmlRemoved} />
        {!isRawHtml && (<>
        <CampaignFormatToolbar textareaRef={bodyTextareaRef} value={body} onChange={setBody} />
        <Textarea ref={bodyTextareaRef} value={body} onChange={(e) => setBody(e.target.value)} rows={8} placeholder="כתוב את תוכן המייל כאן... שורה חדשה = שורה חדשה במייל. ניתן גם להשתמש ב-HTML" className="rounded-t-none" />
        <div className="mt-1 flex flex-wrap gap-1.5">
          <span className="text-xs text-slate-400">שדות דינמיים:</span>
          {DYNAMIC_FIELDS.map(f => (
            <button key={f.key} onClick={() => setBody(prev => `${prev}[[${f.key}]]`)} className="text-xs bg-slate-100 hover:bg-slate-200 rounded px-1.5 py-0.5 text-slate-600 transition-colors">
              [[{f.key}]] — {f.label}
            </button>
          ))}
        </div>
        </>)}
      </div>

      {!isRawHtml && <div className="border border-slate-100 rounded-lg p-3 bg-slate-50">
        <Label className="block mb-2 text-sm font-semibold">הוספת קישור לדף באתר או כתובת חיצונית</Label>
        <div className="flex items-center gap-2 flex-wrap">
          <select value={linkPage} onChange={(e) => setLinkPage(e.target.value)} className="border rounded px-2 py-1.5 text-sm bg-white">
            {PAGES.map(p => <option key={p.path} value={p.path}>{p.label}</option>)}
            <option value="external">קישור חיצוני (כתובת מחוץ לאתר)</option>
          </select>
          {linkPage === 'external' && (
            <Input value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="https://example.com" dir="ltr" className="h-8 w-56 text-sm" />
          )}
          <Input value={linkText} onChange={(e) => setLinkText(e.target.value)} placeholder="כיתוב הקישור (לדוגמה: לחץ כאן)" className="h-8 w-48 text-sm" />
          <Button size="sm" variant="outline" onClick={insertLink} disabled={!linkText.trim() || (linkPage === 'external' && !externalUrl.trim())} className="text-xs">
            <Plus className="w-3 h-3 ml-1" /> הוסף קישור
          </Button>
        </div>
      </div>}

      <div>
        <div className="flex gap-2 mb-3">
          <button onClick={() => setTargetType('conditions')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${targetType === 'conditions' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            סינון לפי תנאים
          </button>
          <button onClick={() => setTargetType('manual')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${targetType === 'manual' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            בחירה ידנית של עסקים
          </button>
        </div>
        {targetType === 'conditions' ? (
          <EmailConditionBuilder conditions={conditions} onChange={setConditions} />
        ) : (
          <BusinessSelector businesses={allBusinesses} selectedIds={manualBusinessIds} onChange={setManualBusinessIds} />
        )}
        <div className="mt-2 flex items-center gap-2 text-sm">
          <Button size="sm" variant="ghost" onClick={refreshCount} disabled={loadingCount} className="text-xs">
            {loadingCount ? <Loader2 className="w-3 h-3 ml-1 animate-spin" /> : <RefreshCw className="w-3 h-3 ml-1" />}
            עדכן ספירה
          </Button>
          {recipientCount !== null && (
            <Badge variant="secondary" className="text-xs">
              <Users className="w-3 h-3 ml-1" />
              {recipientCount} עסקים תואמים
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label className="block mb-1 text-sm">מיילים ביום</Label>
          <Input type="number" value={perDay} onChange={(e) => setPerDay(parseInt(e.target.value) || 1)} min={1} max={200} />
        </div>
        <div>
          <Label className="block mb-1 text-sm">שם שולח</Label>
          <Input value={fromName} onChange={(e) => setFromName(e.target.value)} />
        </div>
        <div>
          <Label className="block mb-1 text-sm">כתובת תגובה</Label>
          <Input value={replyTo} onChange={(e) => setReplyTo(e.target.value)} placeholder="info@pirsum-hamonim.com" />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label className="text-sm font-semibold">ימי שליחה</Label>
          <div className="flex items-center gap-2">
            <Label className="text-sm text-slate-500">שעת שליחה</Label>
            <input
              type="time"
              value={sendTime}
              onChange={(e) => setSendTime(e.target.value)}
              className="border rounded px-2 py-1.5 text-sm bg-white"
            />
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {DAYS.map((day, idx) => (
            <button key={idx} onClick={() => toggleDay(idx)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${sendDays.includes(idx) ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
              {day}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-slate-100 rounded-lg p-3 bg-slate-50 space-y-2">
        <Label className="block text-sm font-semibold">מייל ניסיון</Label>
        <div className="flex items-center gap-2 flex-wrap">
          <select value={testEmailTarget} onChange={(e) => setTestEmailTarget(e.target.value)} className="border rounded px-2 py-1.5 text-sm bg-white">
            <option value="self">רק לעצמי</option>
            <option value="all">לכל המנהלים ({adminUsers.length})</option>
            <option value="custom">למנהלים נבחרים</option>
          </select>
          <Button variant="outline" onClick={handleTestEmail} disabled={sendingTest || !subject.trim() || !body.trim()} className="text-sm">
            {sendingTest ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Mail className="w-4 h-4 ml-2" />}
            שלח מייל ניסיון
          </Button>
        </div>
        {testEmailTarget === 'custom' && (
          <div className="flex gap-2 flex-wrap">
            {adminUsers.map(a => (
              <label key={a.id} className="flex items-center gap-1 text-sm bg-white border border-slate-200 rounded px-2 py-1 cursor-pointer">
                <input type="checkbox" checked={testEmailRecipients.includes(a.email)} onChange={(e) => {
                  if (e.target.checked) setTestEmailRecipients(prev => [...prev, a.email]);
                  else setTestEmailRecipients(prev => prev.filter(em => em !== a.email));
                }} />
                {a.full_name || a.email}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-2 border-t border-slate-100">
        <Button variant="outline" onClick={handleSaveDraft} disabled={savingDraft || !name.trim()} className="text-sm">
          {savingDraft ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Save className="w-4 h-4 ml-2" />}
          שמור כטיוטה
        </Button>
        <Button onClick={handleCreate} disabled={creating || !name.trim() || !subject.trim() || !body.trim() || (targetType === 'manual' && manualBusinessIds.length === 0)} className="text-sm bg-teal-600 hover:bg-teal-700 text-white">
          {creating ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Send className="w-4 h-4 ml-2" />}
          {editCampaign ? 'שמור והפעל' : 'צור והתחל קמפיין'}
        </Button>
      </div>

      <CampaignPreview open={showPreview} onClose={() => setShowPreview(false)} subject={subject} bodyHtml={finalBodyHtml()} isRawHtml={isRawHtml} />
    </div>
  );
}