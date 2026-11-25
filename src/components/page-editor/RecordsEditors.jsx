import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2, Plus, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { cn } from '@/lib/utils';
import { Button, Badge, Card, Price } from '@/components/ds';
import { Field, Text, Area, ImageUpload, Toggle, ShowRule, inputCls } from './fields';

// Deals and products are their own records and are published right away
// (like the existing promo image) — no admin approval step.

const toDateInput = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');
const fromDateInput = (d, endOfDay) => (d ? new Date(`${d}T${endOfDay ? '23:59:59' : '00:00:00'}`).toISOString() : null);
const fmt = (iso) => { if (!iso) return null; const d = new Date(iso); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`; };

function useRecords(entity, businessId, sort) {
  const qc = useQueryClient();
  const key = ['editor', entity, businessId];
  const q = useQuery({ queryKey: key, enabled: !!businessId, queryFn: () => base44.entities[entity].filter({ business_id: businessId }, sort) });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: [entity === 'Deal' ? 'tpl-deal' : 'tpl-products', businessId] });
  };
  return { list: q.data || [], loading: q.isLoading, refresh };
}

function SaveBar({ busy, onSave, onCancel, error }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-[var(--ds-border-soft)] pt-4">
      <Button type="button" onClick={onSave} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}שמירה</Button>
      <Button type="button" variant="ghost" onClick={onCancel}>ביטול</Button>
      {error && <span className="ds-sm text-[var(--ds-danger)]">{error}</span>}
    </div>
  );
}

// ---------- deals ----------

const EMPTY_DEAL = { kind: 'deal', title: '', badge_label: '', description: '', included: '', suits: '', terms: '', image_url: '', ends_at: null, scarcity_note: '', is_active: true };

export function DealsEditor({ business }) {
  const { list, loading, refresh } = useRecords('Deal', business.id, '-created_date');
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setEdit((x) => ({ ...x, [k]: v }));

  const save = async () => {
    if (!edit.title?.trim()) { setError('חסרה כותרת'); return; }
    setBusy(true); setError('');
    const data = { ...edit, business_id: business.id, owner_email: business.owner_email || business.created_by || '' };
    delete data.id; delete data.created_date; delete data.updated_date; delete data.created_by; delete data.created_by_id;
    delete data.likes_count; // counted by the toggleDealLike function only
    try {
      if (edit.id) await base44.entities.Deal.update(edit.id, data);
      else await base44.entities.Deal.create(data);
      setEdit(null);
      refresh();
    } catch (e) {
      setError('השמירה נכשלה: ' + (e.message || ''));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (d) => {
    if (!window.confirm(`למחוק את "${d.title}"?`)) return;
    await base44.entities.Deal.delete(d.id);
    refresh();
  };

  const now = Date.now();
  const status = (d) => (!d.is_active ? ['כבוי', 'soft'] : d.ends_at && new Date(d.ends_at).getTime() < now ? ['הסתיים', 'danger'] : ['מוצג', 'green']);

  return (
    <div className="flex flex-col gap-5">
      <ShowRule>בתבניות השירות מוצג המבצע הפעיל האחרון שעוד לא הסתיים. בתבניות המוצרים יש שני מקומות: מבצע עם תאריך סיום מוצג בבאנר ספירה לאחור, ופריט נוסף (למשל שירות חדש או מבצע בלי תאריך) ב"מה חדש אצלנו". בלי פריט מתאים — הסקשן לא מופיע.</ShowRule>
      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : list.map((d) => (
        <Card key={d.id} className="flex items-center gap-4 p-4 shadow-none">
          {d.image_url ? <img src={d.image_url} alt="" className="h-[68px] w-12 rounded-[var(--ds-r-sm)] object-cover" /> : <div className="h-[68px] w-12 rounded-[var(--ds-r-sm)] bg-[var(--ds-surface-blue)]" />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><b>{d.title}</b><Badge tone={status(d)[1]}>{status(d)[0]}</Badge></div>
            <p className="ds-xs text-[var(--ds-ink-muted)]">{d.kind === 'new' ? 'חידוש' : 'מבצע'}{d.ends_at && ` · עד ${fmt(d.ends_at)}`}</p>
          </div>
          <button type="button" onClick={() => setEdit({ ...EMPTY_DEAL, ...d })} className="rounded p-2 hover:bg-[var(--ds-surface-blue)]" aria-label="עריכה"><Pencil className="h-4 w-4" /></button>
          <button type="button" onClick={() => remove(d)} className="rounded p-2 text-[var(--ds-danger)] hover:bg-red-50" aria-label="מחיקה"><Trash2 className="h-4 w-4" /></button>
        </Card>
      ))}
      {!edit && <Button type="button" variant="soft" pill={false} className="self-start" onClick={() => setEdit({ ...EMPTY_DEAL })}><Plus className="h-4 w-4" />מבצע או חידוש חדש</Button>}
      {edit && (
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex gap-2">
            {[['deal', 'מבצע'], ['new', 'שירות / מוצר חדש']].map(([k, l]) => (
              <button key={k} type="button" onClick={() => set('kind')(k)} className={cn('rounded-full px-4 py-1.5 ds-sm font-bold', edit.kind === k ? 'bg-[var(--ds-blue)] text-white' : 'bg-[var(--ds-surface-blue)]')}>{l}</button>
            ))}
          </div>
          <Field label="כותרת *"><Text value={edit.title} onChange={set('title')} placeholder="לדוגמה: 1+1 על כל מטריות הילדים" maxLength={90} /></Field>
          <Field label="תיאור קצר"><Area value={edit.description} onChange={set('description')} maxLength={400} /></Field>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="מה כלול"><Text value={edit.included} onChange={set('included')} maxLength={80} /></Field>
            <Field label="למי זה מתאים"><Text value={edit.suits} onChange={set('suits')} maxLength={80} /></Field>
            <Field label="תנאים בקצרה"><Text value={edit.terms} onChange={set('terms')} maxLength={80} /></Field>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="תווית על הכרטיס" hint="קצר, לדוגמה: 20% הנחה / 1+1"><Text value={edit.badge_label} onChange={set('badge_label')} placeholder="מבצע" maxLength={16} /></Field>
            <Field label="תוקף עד" hint="תאריך סיום מפעיל את הספירה לאחור בתבניות המוצרים"><input type="date" className={inputCls} value={toDateInput(edit.ends_at)} onChange={(e) => set('ends_at')(fromDateInput(e.target.value, true))} /></Field>
            <Field label="הערת דחיפות" hint="לדוגמה: נשארו 40 יחידות"><Text value={edit.scarcity_note} onChange={set('scarcity_note')} maxLength={60} /></Field>
          </div>
          <Field label="תמונה" hint="מומלץ להעלות תמונה לאורך ביחס A4, בגודל 1240×1754 פיקסלים. התמונה מוצגת במלבן A4 לאורך בכל התבניות."><ImageUpload portrait value={edit.image_url} onChange={set('image_url')} /></Field>
          <Toggle checked={edit.is_active} onChange={set('is_active')} label="להציג בדף" />
          <SaveBar busy={busy} error={error} onSave={save} onCancel={() => { setEdit(null); setError(''); }} />
        </Card>
      )}
    </div>
  );
}

// ---------- products ----------

const EMPTY_PRODUCT = { kind: 'product', name: '', description: '', image_url: '', price: null, compare_at_price: null, badge: '', tags: [], is_featured: false, sort_order: 0, is_active: true };
const KINDS = [['product', 'מוצר'], ['service', 'שירות'], ['package', 'חבילה']];
const num = (v) => (v === '' || v == null ? null : Number(v));

export function ProductsEditor({ business }) {
  const { list, loading, refresh } = useRecords('Product', business.id, 'sort_order');
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setEdit((x) => ({ ...x, [k]: v }));

  const save = async () => {
    if (!edit.name?.trim()) { setError('חסר שם'); return; }
    setBusy(true); setError('');
    const data = { ...edit, price: num(edit.price), compare_at_price: num(edit.compare_at_price), sort_order: Number(edit.sort_order) || 0, business_id: business.id, owner_email: business.owner_email || business.created_by || '' };
    delete data.id; delete data.created_date; delete data.updated_date; delete data.created_by; delete data.created_by_id;
    try {
      if (edit.id) await base44.entities.Product.update(edit.id, data);
      else await base44.entities.Product.create({ ...data, sort_order: data.sort_order || list.length + 1 });
      setEdit(null);
      refresh();
    } catch (e) {
      setError('השמירה נכשלה: ' + (e.message || ''));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (p) => {
    if (!window.confirm(`למחוק את "${p.name}"?`)) return;
    await base44.entities.Product.delete(p.id);
    refresh();
  };

  return (
    <div className="flex flex-col gap-5">
      <ShowRule>מוצג רק בתבניות המוצרים. כל פריט הוא נקודת פנייה — לחיצה עליו פותחת טופס עם הפריט מסומן. בלי מחיר יוצג "לפי הצעה". בלי פריטים — הסקשן לא מופיע.</ShowRule>
      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : list.map((p) => (
        <Card key={p.id} className="flex items-center gap-4 p-4 shadow-none">
          {p.image_url ? <img src={p.image_url} alt="" className="h-16 w-16 rounded-[var(--ds-r-sm)] object-cover" /> : <div className="h-16 w-16 rounded-[var(--ds-r-sm)] bg-[var(--ds-surface-blue)]" />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <b>{p.name}</b>
              {p.badge && <Badge>{p.badge}</Badge>}
              {p.is_featured && <Badge tone="blue">מומלץ</Badge>}
              {!p.is_active && <Badge tone="soft">כבוי</Badge>}
            </div>
            <p className="ds-xs text-[var(--ds-ink-muted)]">{KINDS.find(([k]) => k === p.kind)?.[1] || 'מוצר'}</p>
          </div>
          <Price price={p.price} was={p.compare_at_price} className="[&>span:first-child]:text-[18px]" />
          <button type="button" onClick={() => setEdit({ ...EMPTY_PRODUCT, ...p })} className="rounded p-2 hover:bg-[var(--ds-surface-blue)]" aria-label="עריכה"><Pencil className="h-4 w-4" /></button>
          <button type="button" onClick={() => remove(p)} className="rounded p-2 text-[var(--ds-danger)] hover:bg-red-50" aria-label="מחיקה"><Trash2 className="h-4 w-4" /></button>
        </Card>
      ))}
      {!edit && <Button type="button" variant="soft" pill={false} className="self-start" onClick={() => setEdit({ ...EMPTY_PRODUCT })}><Plus className="h-4 w-4" />פריט חדש</Button>}
      {edit && (
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex gap-2">
            {KINDS.map(([k, l]) => (
              <button key={k} type="button" onClick={() => set('kind')(k)} className={cn('rounded-full px-4 py-1.5 ds-sm font-bold', edit.kind === k ? 'bg-[var(--ds-blue)] text-white' : 'bg-[var(--ds-surface-blue)]')}>{l}</button>
            ))}
          </div>
          <Field label="שם *"><Text value={edit.name} onChange={set('name')} maxLength={60} /></Field>
          <Field label="תיאור קצר"><Area rows={2} value={edit.description} onChange={set('description')} maxLength={200} /></Field>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="מחיר (₪)" hint='ריק = "לפי הצעה"'><input type="number" min="0" className={inputCls} value={edit.price ?? ''} onChange={(e) => set('price')(e.target.value)} /></Field>
            <Field label="מחיר קודם (₪)" hint='מוצג כ"במקום ₪…"'><input type="number" min="0" className={inputCls} value={edit.compare_at_price ?? ''} onChange={(e) => set('compare_at_price')(e.target.value)} /></Field>
            <Field label="תגית" hint="חדש / הכי נבחר / 1+1"><Text value={edit.badge} onChange={set('badge')} maxLength={14} /></Field>
          </div>
          <Field label="תגיות קטנות" hint="מופרדות בפסיק, לדוגמה: זמין היום, משלוח חינם">
            <Text value={(edit.tags || []).join(', ')} onChange={(v) => set('tags')(v.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 4))} />
          </Field>
          <Field label="תמונה"><ImageUpload value={edit.image_url} onChange={set('image_url')} /></Field>
          <div className="flex flex-wrap gap-6">
            <Toggle checked={edit.is_featured} onChange={set('is_featured')} label="פריט מומלץ (כרטיס גדול)" />
            <Toggle checked={edit.is_active} onChange={set('is_active')} label="להציג בדף" />
          </div>
          <SaveBar busy={busy} error={error} onSave={save} onCancel={() => { setEdit(null); setError(''); }} />
        </Card>
      )}
    </div>
  );
}
