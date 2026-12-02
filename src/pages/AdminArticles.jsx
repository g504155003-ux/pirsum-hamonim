import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Check, X, Eye, Star, Trash2, ShieldAlert } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import ArticleStatusBadge from '@/components/articles/ArticleStatusBadge';
import ArticleImage from '@/components/articles/ArticleImage';
import ArticleReadingContent from '@/components/articles/ArticleReadingContent';
import {articleAction} from '@/components/articles/articleApi';
import { getTypeMeta } from '@/components/articles/articleTypes';

const TABS = [
  { value: 'pending', label: 'ממתינים לאישור' },
  { value: 'published', label: 'מפורסמים' },
  {value:'scheduled',label:'מתוזמנים'},
  { value: 'all', label: 'כל התכנים' },
];

export default function AdminArticles() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [tab, setTab] = useState('pending');
  const [articles, setArticles] = useState([]);
  const [preview, setPreview] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [schedule,setSchedule]=useState(null),[when,setWhen]=useState('');

  const load = async (currentTab = tab) => {
    setIsLoading(true);
    try {
      const query = currentTab === 'all' ? {} : { status: currentTab };
      const page = await base44.entities.BusinessArticle.filter(query, {
        sort: currentTab === 'pending' ? '-submitted_at' : '-created_date',
        limit: 200,
      });
      setArticles(page.items || []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      const me = await base44.auth.me().catch(() => null);
      setUser(me);
      if (me?.role === 'admin') await load(tab);
      else setIsLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') load(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const update = async (article, data) => {
    setBusy(true);
    try {
      await base44.entities.BusinessArticle.update(article.id, data);
      await load(tab);
    } finally {
      setBusy(false);
    }
  };

  const approve = async(article)=>{setBusy(true);try{await articleAction('approve',{id:article.id});setPreview(null);await load(tab);}catch(e){window.alert(e.message||'האישור נכשל');}finally{setBusy(false);}};

  const reject = async () => {
    if (!rejectTarget) return;
    try{await articleAction('reject',{id:rejectTarget.id,reason:rejectReason.trim()});await load(tab);}catch(e){window.alert(e.message);return;}
    setRejectTarget(null);
    setRejectReason('');
  };

  const remove = async (article) => {
    if (!window.confirm(`למחוק את "${article.title}"?`)) return;
    setBusy(true);
    try {
      await base44.entities.BusinessArticle.delete(article.id);
      await load(tab);
    } finally {
      setBusy(false);
    }
  };

  if (!isLoading && user?.role !== 'admin') {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto" />
        <h1 className="text-xl font-black text-slate-900 mt-3">הדף מיועד למנהלי המערכת</h1>
        <Link to="/articles" className="inline-block mt-5 text-teal-700 font-bold hover:underline">חזרה למרכז הידע</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="bg-white border-b border-slate-100">
        <div className="container mx-auto px-4 py-8">
          <nav className="text-xs text-slate-400 mb-2">
            <Link to="/" className="hover:text-teal-600">עמוד הבית</Link>
            <span className="mx-1">/</span>
            <Link to="/articles" className="hover:text-teal-600">מאמרים וטיפים</Link>
            <span className="mx-1">/</span>
            <span className="text-slate-600">ניהול תכנים</span>
          </nav>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900">ניהול תכנים במרכז הידע</h1>
          <p className="text-slate-500 text-sm mt-1">אישור, דחייה ובחירת התוכן המוצג ב"במוקד השבוע".</p>
          <div className="flex flex-wrap gap-2 mt-5">
            {TABS.map((t) => (
              <button
                key={t.value}
                onClick={() => setTab(t.value)}
                className={`text-sm font-bold px-4 py-2 rounded-xl border transition-colors ${tab === t.value ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          </div>
        ) : articles.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-500">
            אין תכנים להצגה בלשונית זו.
          </div>
        ) : (
          <div className="space-y-3">
            {articles.map((article) => {
              const type = getTypeMeta(article.content_type);
              return (
                <div key={article.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col lg:flex-row lg:items-center gap-4">
                  <div className="w-full lg:w-32 h-24 lg:h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <ArticleImage uri={article.cover_image_uri} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <ArticleStatusBadge status={article.status} />
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${type.className}`}>{type.label}</span>
                      {article.is_featured && (
                        <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">במוקד השבוע</span>
                      )}
                    </div>
                    <h2 className="font-bold text-slate-900 mt-1.5 line-clamp-1">{article.title}{article.revision_of && ' · עדכון למאמר מפורסם'}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {article.business_name} · {article.category}
                      {article.submitted_at ? ` · נשלח ${new Date(article.submitted_at).toLocaleDateString('he-IL')}` : ''}
                    </p>
                    {article.rejection_reason && (
                      <p className="text-xs text-red-600 mt-1">נימוק: {article.rejection_reason}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => setPreview(article)} className="rounded-lg">
                      <Eye className="w-4 h-4 ml-1.5" />
                      תצוגה מקדימה
                    </Button>
                    {article.status === 'pending' && <Button variant="outline" size="sm" onClick={()=>{setWhen('');setSchedule(article);}}>תזמון פרסום</Button>}
                    {article.status==='scheduled'&&<Button variant="outline" size="sm" onClick={async()=>{try{await articleAction('cancelSchedule',{id:article.id});await load(tab);}catch(e){window.alert(e.message);}}}>ביטול תזמון</Button>}
                    {article.status === 'pending' && (
                      <Button
                        size="sm"
                        onClick={() => approve(article)}
                        disabled={busy}
                        className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
                      >
                        <Check className="w-4 h-4 ml-1.5" />
                        אישור ופרסום
                      </Button>
                    )}
                    {article.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => { setRejectTarget(article); setRejectReason(''); }}
                        disabled={busy}
                        className="rounded-lg text-red-600 border-red-100 hover:bg-red-50"
                      >
                        <X className="w-4 h-4 ml-1.5" />
                        דחייה
                      </Button>
                    )}
                    {article.status === 'published' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => update(article, { is_featured: !article.is_featured })}
                          disabled={busy}
                          className={`rounded-lg ${article.is_featured ? 'text-amber-700 border-amber-200 bg-amber-50' : ''}`}
                        >
                          <Star className="w-4 h-4 ml-1.5" />
                          {article.is_featured ? 'הסרה מהמוקד' : 'במוקד השבוע'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => update(article, { status: 'draft', is_featured: false })}
                          disabled={busy}
                          className="rounded-lg"
                        >
                          הסרה מפרסום
                        </Button>
                      </>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => remove(article)}
                      disabled={busy}
                      className="rounded-lg text-red-600 border-red-100 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={!!preview} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle>תצוגה מקדימה</DialogTitle>
            <DialogDescription>{preview?.business_name}</DialogDescription>
          </DialogHeader>
          {preview && (
            <div>
              <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${getTypeMeta(preview.content_type).className}`}>
                {getTypeMeta(preview.content_type).label}
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-3">{preview.title}</h2>
              <p className="text-slate-500 mt-2">{preview.summary}</p>
              <ArticleReadingContent article={preview}/>
              {preview.status === 'pending' && (
                <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-100">
                  <Button variant="outline" onClick={() => setPreview(null)}>סגירה</Button>
                  <Button
                    onClick={() => { approve(preview); setPreview(null); }}
                    className="bg-teal-600 hover:bg-teal-700 text-white"
                  >
                    אישור ופרסום
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!schedule} onOpenChange={v=>!v&&setSchedule(null)}><DialogContent dir="rtl"><DialogTitle>תזמון פרסום</DialogTitle><DialogDescription>המועד לפי שעון המכשיר. אישור מנהל נדרש.</DialogDescription><Input type="datetime-local" value={when} onChange={e=>setWhen(e.target.value)}/><Button disabled={!when||busy} onClick={async()=>{setBusy(true);try{await articleAction('schedule',{id:schedule.id,publishAt:new Date(when).toISOString()});setSchedule(null);await load(tab);}catch(e){window.alert(e.message);}finally{setBusy(false);}}}>אישור ותזמון</Button></DialogContent></Dialog>
      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>דחיית התוכן</DialogTitle>
            <DialogDescription>הנימוק יוצג לבעל העסק בניהול התוכן שלו.</DialogDescription>
          </DialogHeader>
          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="מה צריך לתקן לפני פרסום?"
            className="min-h-[100px]"
          />
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>ביטול</Button>
            <Button onClick={reject} disabled={busy} className="bg-red-600 hover:bg-red-700 text-white">
              דחייה עם נימוק
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}