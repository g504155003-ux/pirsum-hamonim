import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PenLine, Loader2, Pencil, Trash2, Send, Eye, Plus, ShieldAlert } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import ArticleStatusBadge from '@/components/articles/ArticleStatusBadge';
import ArticleEditorDialog from '@/components/articles/ArticleEditorDialog';
import ArticleImage from '@/components/articles/ArticleImage';
import {articleAction} from '@/components/articles/articleApi';
import { getTypeMeta } from '@/components/articles/articleTypes';

export default function MyArticles() {
  const [user, setUser] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [articles, setArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [emailImport,setEmailImport]=useState(null);
  const [details,setDetails]=useState(null);

  const load = async (currentUser) => {
    const page = await base44.entities.BusinessArticle.filter(
      { owner_email: currentUser.email },
      { sort: '-created_date', limit: 100 },
    );
    setArticles(page.items || []);
  };

  useEffect(() => {
    (async () => {
      let me = null;
      try {
        me = await base44.auth.me();
      } catch (_) {
        me = null;
      }
      setUser(me);
      if (!me) {
        setIsLoading(false);
        return;
      }
      let owned = [];
      try {
        const page = await base44.entities.Business.filter({ owner_email: me.email }, { limit: 50 });
        owned = page.items || [];
      } catch (_) {
        owned = [];
      }
      if (owned.length === 0) {
        const created = await base44.entities.Business.filter({ created_by: me.email }, { limit: 50 }).catch(() => ({ items: [] }));
        owned = created.items || [];
      }
      const active = owned.filter((b) => b.is_active === true);
      const requested = new URLSearchParams(window.location.search).get('businessId');
      active.sort((a, b) => (a.id === requested ? -1 : b.id === requested ? 1 : 0));
      setBusinesses(active);
      if(new URLSearchParams(window.location.search).get('importEmail')==='1'&&active.length){try{const raw=sessionStorage.getItem('article-import-email:'+me.email);const data=JSON.parse(raw||'null');if(data?.html&&Date.now()-data.created<3600000){setEmailImport(data);setEditing(null);setEditorOpen(true);}}catch{}}
      await load(me);
      setIsLoading(false);
    })();
  }, []);

  const submitForApproval = async (article) => {
    try{await articleAction('submit',{id:article.id});await load(user);}catch(e){window.alert(e.message||'לא ניתן לשלוח לאישור');}
  };

  const remove = async (article) => {
    if (!window.confirm(`למחוק את "${article.title}"? הפעולה אינה ניתנת לביטול.`)) return;
    try{await articleAction('delete',{id:article.id});await load(user);}catch(e){window.alert(e.message||'המחיקה נכשלה');}
  };

  const openNew = () => {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    if (businesses.length === 0) return;
    setEditing(null);
    setEditorOpen(true);
  };

  const openEdit = (article) => {
    setEditing(article.status==='published' ? articles.find(a=>a.revision_of===article.id)||article : article);
    setEditorOpen(true);
  };

  const counts = {
    published: articles.filter((a) => a.status === 'published').length,
    pending: articles.filter((a) => a.status === 'pending').length,
    draft: articles.filter((a) => a.status === 'draft').length,
    rejected: articles.filter((a) => a.status === 'rejected').length,
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="bg-white border-b border-slate-100">
        <div className="container mx-auto px-4 py-8 md:py-10">
          <nav className="text-xs text-slate-400 mb-2">
            <Link to="/" className="hover:text-teal-600">עמוד הבית</Link>
            <span className="mx-1">/</span>
            <Link to="/articles" className="hover:text-teal-600">מאמרים וטיפים</Link>
            <span className="mx-1">/</span>
            <span className="text-slate-600">ניהול התוכן שלי</span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900">ניהול התוכן שלי</h1>
              <p className="text-slate-500 mt-1 text-sm">
                כתבו מאמרים, טיפים ומדריכים. כל תוכן עובר אישור מנהל לפני פרסום במרכז הידע.
              </p>
            </div>
            <Button
              onClick={openNew}
              disabled={!!user && businesses.length === 0}
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl"
            >
              <Plus className="w-4 h-4 ml-2" />
              תוכן חדש
            </Button>
          </div>

          {user && (
            <div className="flex flex-wrap gap-2 mt-5 text-xs">
              <span className="bg-teal-50 text-teal-700 font-bold px-3 py-1 rounded-full">פורסמו: {counts.published}</span>
              <span className="bg-amber-50 text-amber-700 font-bold px-3 py-1 rounded-full">ממתינים לאישור: {counts.pending}</span>
              <span className="bg-slate-100 text-slate-600 font-bold px-3 py-1 rounded-full">טיוטות: {counts.draft}</span>
              {counts.rejected > 0 && (
                <span className="bg-red-50 text-red-700 font-bold px-3 py-1 rounded-full">נדחו: {counts.rejected}</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {user && businesses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
            <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
            <p className="text-slate-700 font-bold mt-3">כתיבת מאמרים וטיפים מיועדת לבעלי עסקים פעילים בלבד</p>
            <p className="text-sm text-slate-500 mt-1 max-w-xl mx-auto">
              כדי לכתוב ולשתף תוכן במרכז הידע, יש לפרסם עסק פעיל באתר. באזור האישי תוכלו להשלים את פרטי העסק,
              לחדש את תקופת הפרסום או לבדוק את סטטוס העסק.
            </p>
            <Link to="/Dashboard" className="inline-block mt-5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-5 py-2.5">
              לאזור האישי
            </Link>
          </div>
        ) : articles.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
            <PenLine className="w-10 h-10 text-teal-500 mx-auto" />
            <p className="text-slate-600 font-medium mt-3">עדיין לא כתבתם תוכן</p>
            <p className="text-sm text-slate-400 mt-1">שתפו טיפ מקצועי מהניסיון שלכם, והלקוחות יגיעו דרך מרכז הידע.</p>
            <Button onClick={openNew} className="mt-5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl">
              כתיבת תוכן ראשון
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {articles.map((article) => {
              const type = getTypeMeta(article.content_type);
              return (
                <div
                  key={article.id}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col md:flex-row md:items-center gap-4"
                >
                  <div className="w-full md:w-32 h-24 md:h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <ArticleImage uri={article.cover_image_uri} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <ArticleStatusBadge status={article.status} />
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${type.className}`}>{type.label}</span>
                      <span className="text-[11px] text-slate-400">{article.category}</span>
                    </div>
                    <h2 className="font-bold text-slate-900 mt-1.5 line-clamp-1">{article.title || 'טיוטה ללא כותרת'}{article.revision_of && ' · גרסה מעודכנת'}</h2>
                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{article.summary}</p>
                    {article.status === 'rejected' && article.rejection_reason && (
                      <p className="text-xs text-red-600 mt-1">סיבת הדחייה: {article.rejection_reason}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {article.status === 'published' && (
                      <Link to={`/articles/${article.id}`}>
                        <Button variant="outline" size="sm" className="rounded-lg">
                          <Eye className="w-4 h-4 ml-1.5" />
                          צפייה
                        </Button>
                      </Link>
                    )}
                    {(article.status === 'draft' || article.status === 'rejected') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => submitForApproval(article)}
                        className="rounded-lg text-teal-700 border-teal-200 hover:bg-teal-50"
                      >
                        <Send className="w-4 h-4 ml-1.5" />
                        שליחה לאישור
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={async()=>{try{await articleAction('save',{form:{...article,title:('עותק: '+article.title).slice(0,120)}});await load(user);}catch(e){window.alert(e.message);}}}>שכפול</Button>
                    {article.status==='published'&&<Button size="sm" variant="outline" onClick={async()=>{try{const [stats,history]=await Promise.all([articleAction('stats',{id:article.id}),articleAction('history',{id:article.id})]);setDetails({article,stats:stats.counts,history:history.items});}catch(e){window.alert(e.message);}}}>נתונים וגרסאות</Button>}
                    <Button size="sm" variant="outline" disabled={article.status==='scheduled'} onClick={() => openEdit(article)} className="rounded-lg">
                      <Pencil className="w-4 h-4 ml-1.5" />
                      עריכה
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => remove(article)}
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

      <Dialog open={!!details} onOpenChange={v=>!v&&setDetails(null)}><DialogContent dir="rtl" className="max-h-[85vh] overflow-y-auto"><DialogTitle>נתונים וגרסאות</DialogTitle><DialogDescription>{details?.article.title}</DialogDescription>{details&&<><div className="grid grid-cols-2 gap-2">{Object.entries({view:'צפיות',business:'מעברים לעסק',phone:'לחיצות טלפון',contact:'לחיצות יצירת קשר',share:'שיתופים'}).map(([k,label])=><div key={k} className="border rounded-lg p-2"><p className="text-sm">{label}</p><b>{details.stats?.[k]||0}</b></div>)}</div><p className="text-xs">ספירה משוערת של פעולות לפי ביקור בדפדפן, לא פניות בפועל.</p><h3 className="font-bold">גרסאות קודמות</h3>{details.history?.length?details.history.map(v=><div key={v.id} className="border p-2 rounded flex items-center gap-2"><span className="flex-1">{v.title} · {new Date(v.saved_at).toLocaleString('he-IL')}</span><Button size="sm" variant="outline" onClick={async()=>{if(!window.confirm('לשחזר עותק כטיוטה חדשה? טיוטת עדכון קיימת עשויה להתחלף.'))return;try{const res=await articleAction('restoreVersion',{id:details.article.id,versionId:v.id});await articleAction('save',{id:details.article.id,form:{...res.draft,business_id:details.article.business_id}});setDetails(null);await load(user);}catch(e){window.alert(e.message);}}}>שחזור כטיוטה</Button></div>):<p>אין גרסאות קודמות.</p>}</>}</DialogContent></Dialog>
      {user && (
        <ArticleEditorDialog
          open={editorOpen}
          onOpenChange={setEditorOpen}
          article={editing}
          emailImport={emailImport}
          onEmailImported={()=>{try{sessionStorage.removeItem('article-import-email:'+user.email)}catch{}setEmailImport(null);window.history.replaceState(null,'',window.location.pathname);}}
          businesses={businesses}
          user={user}
          onSaved={() => load(user)}
        />
      )}

      <Dialog open={loginPromptOpen} onOpenChange={setLoginPromptOpen}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">כניסה נדרשת</DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              כדי לכתוב ולשתף מאמרים וטיפים יש להתחבר קודם לחשבון העסק שלכם.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setLoginPromptOpen(false)} className="rounded-xl">
              ביטול
            </Button>
            <Button
              onClick={() => base44.auth.redirectToLogin(window.location.href)}
              className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold"
            >
              התחברות
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}