import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Pencil, Check, X, Tag, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const ICON_OPTIONS = [
  '🏠', '🍽️', '👔', '💊', '📚', '✂️', '💍', '🎓', '🚗', '🏗️',
  '💼', '🧴', '🎨', '🕍', '📱', '🛒', '🌿', '👶', '🎵', '🏋️',
  '✈️', '🔑', '💡', '🖥️', '🧰', '📷', '🎂', '🌸', '🐾', '🧹',
  '💎', '🪑', '🧲', '📦', '🎯', '🌟', '🔐', '🏦', '👗', '🍞',
];

function SuperCategoryForm({ initial, onSave, onCancel }) {
  const [name, setName] = useState(initial?.name || '');
  const [icon, setIcon] = useState(initial?.icon || '');
  const [order, setOrder] = useState(initial?.order ?? 0);

  const handleSave = async () => {
    if (!name.trim()) return;
    const data = { name: name.trim(), icon: icon.trim(), order: Number(order) };
    if (initial?.id) {
      await base44.entities.SuperCategory.update(initial.id, data);
    } else {
      await base44.entities.SuperCategory.create(data);
    }
    onSave();
  };

  return (
    <div className="p-4 bg-teal-50 rounded-xl border border-teal-100 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="שם קטגוריית-העל"
          className="w-48"
        />
        <Input
          type="number"
          value={order}
          onChange={e => setOrder(e.target.value)}
          placeholder="סדר"
          className="w-20"
        />
        <Button size="sm" onClick={handleSave} className="bg-teal-600 hover:bg-teal-700 text-white">
          <Check className="w-4 h-4 ml-1" /> שמור
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          <X className="w-4 h-4" />
        </Button>
      </div>
      <div>
        <p className="text-xs text-slate-500 mb-2">בחר אייקון:</p>
        <div className="flex flex-wrap gap-1.5">
          {ICON_OPTIONS.map(emoji => (
            <button
              key={emoji}
              type="button"
              onClick={() => setIcon(emoji)}
              className={`w-9 h-9 text-xl rounded-lg flex items-center justify-center transition-all border ${
                icon === emoji
                  ? 'bg-teal-600 border-teal-600 shadow-md scale-110'
                  : 'bg-white border-slate-200 hover:border-teal-300 hover:bg-teal-50'
              }`}
            >
              {emoji}
            </button>
          ))}
        </div>
        {icon && (
          <p className="text-xs text-teal-600 mt-2 font-medium">נבחר: {icon}</p>
        )}
      </div>
    </div>
  );
}

export default function AdminCategoryManager() {
  const [superCategories, setSuperCategories] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingSuper, setEditingSuper] = useState(null); // null | 'new' | {id, ...}
  const [editingCatId, setEditingCatId] = useState(null);
  const [catAssigning, setCatAssigning] = useState({}); // catId -> superId being set

  const load = async () => {
    setLoading(true);
    const [supers, cats] = await Promise.all([
      base44.entities.SuperCategory.list('order', 50),
      base44.entities.Category.list('name', 200),
    ]);
    setSuperCategories(supers || []);
    setCategories(cats || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDeleteSuper = async (id) => {
    if (!confirm('למחוק קטגוריית-על זו? הקטגוריות הראשיות המשויכות לא יימחקו אבל יאבדו את השיוך.')) return;
    // נקה שיוך מהקטגוריות המשויכות
    const linked = categories.filter(c => c.super_category_id === id);
    await Promise.all(linked.map(c => base44.entities.Category.update(c.id, { super_category_id: null })));
    await base44.entities.SuperCategory.delete(id);
    load();
  };

  const handleAssign = async (catId, superId) => {
    setCatAssigning(prev => ({ ...prev, [catId]: superId }));
    await base44.entities.Category.update(catId, { super_category_id: superId === '__none__' ? null : superId });
    await load();
    setCatAssigning(prev => { const n = { ...prev }; delete n[catId]; return n; });
  };

  const superMap = Object.fromEntries(superCategories.map(s => [s.id, s]));

  return (
    <div className="space-y-8">
      {/* קטגוריות-על */}
      <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
        <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
          <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
            <div className="bg-teal-50 p-2 rounded-lg"><Layers className="w-5 h-5 text-teal-600" /></div>
            קטגוריות-על
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-3">
          {loading ? (
            <p className="text-slate-400 text-sm">טוען...</p>
          ) : (
            <>
              {superCategories.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map(sc => (
                <div key={sc.id}>
                  {editingSuper?.id === sc.id ? (
                    <SuperCategoryForm
                      initial={sc}
                      onSave={() => { setEditingSuper(null); load(); }}
                      onCancel={() => setEditingSuper(null)}
                    />
                  ) : (
                    <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-white hover:bg-slate-50 transition-colors">
                      <span className="text-2xl w-8 text-center">{sc.icon || '📂'}</span>
                      <span className="font-bold text-slate-800 flex-1">{sc.name}</span>
                      <Badge variant="outline" className="text-xs text-slate-400">סדר: {sc.order ?? 0}</Badge>
                      <span className="text-xs text-slate-400">
                        {categories.filter(c => c.super_category_id === sc.id).length} קטגוריות
                      </span>
                      <Button size="sm" variant="ghost" onClick={() => setEditingSuper(sc)}>
                        <Pencil className="w-4 h-4 text-slate-400" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDeleteSuper(sc.id)}>
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}

              {editingSuper === 'new' ? (
                <SuperCategoryForm
                  onSave={() => { setEditingSuper(null); load(); }}
                  onCancel={() => setEditingSuper(null)}
                />
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-dashed border-teal-300 text-teal-700 hover:bg-teal-50"
                  onClick={() => setEditingSuper('new')}
                >
                  <Plus className="w-4 h-4 ml-1" /> הוסף קטגוריית-על
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* שיוך קטגוריות ראשיות */}
      <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
        <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
          <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
            <div className="bg-slate-100 p-2 rounded-lg"><Tag className="w-5 h-5 text-slate-600" /></div>
            שיוך קטגוריות ראשיות לקטגוריות-על
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {loading ? (
            <p className="text-slate-400 text-sm">טוען...</p>
          ) : superCategories.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-6">צור קודם קטגוריות-על כדי לשייך קטגוריות ראשיות</p>
          ) : (
            <div className="space-y-2">
              {categories.map(cat => {
                const currentSuper = cat.super_category_id ? superMap[cat.super_category_id] : null;
                const isPending = catAssigning[cat.id] !== undefined;
                return (
                  <div key={cat.id} className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                    <span className="font-medium text-slate-800 flex-1 text-sm">{cat.name}</span>
                    <Select
                      value={cat.super_category_id || '__none__'}
                      onValueChange={(val) => handleAssign(cat.id, val)}
                      disabled={isPending}
                    >
                      <SelectTrigger className="w-44 h-8 text-xs">
                        <SelectValue placeholder="בחר קטגוריית-על" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">— ללא שיוך —</SelectItem>
                        {superCategories.map(sc => (
                          <SelectItem key={sc.id} value={sc.id}>
                            {sc.icon || '📂'} {sc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {currentSuper && (
                      <span className="text-xs text-teal-600 font-medium whitespace-nowrap">{currentSuper.icon} {currentSuper.name}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}