import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Pencil, Check, X, Tag, Layers, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ICON_OPTIONS } from '@/lib/iconMap';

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
          {ICON_OPTIONS.map(({ key, Icon, label }) => (
            <button
              key={key}
              type="button"
              title={label}
              onClick={() => setIcon(key)}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all border ${
                icon === key
                  ? 'bg-teal-600 border-teal-600 shadow-md scale-110 text-white'
                  : 'bg-white border-slate-200 hover:border-teal-300 hover:bg-teal-50 text-slate-500 hover:text-teal-600'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}
        </div>
        {icon && (() => { const found = ICON_OPTIONS.find(o => o.key === icon); return found ? <p className="text-xs text-teal-600 mt-2 font-medium">נבחר: {found.label}</p> : null; })()}
      </div>
    </div>
  );
}

export default function AdminCategoryManager() {
  const [superCategories, setSuperCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingSuper, setEditingSuper] = useState(null); // null | 'new' | {id, ...}
  const [expandedSuper, setExpandedSuper] = useState({});
  const [newSuperSubName, setNewSuperSubName] = useState({});
  const [editingSub, setEditingSub] = useState(null); // { scId, idx }
  const [editingSubName, setEditingSubName] = useState('');

  const toggleExpandSuper = (id) => setExpandedSuper(prev => ({ ...prev, [id]: !prev[id] }));

  const handleAddSuperSub = async (sc) => {
    const raw = (newSuperSubName[sc.id] || '').trim();
    if (!raw) return;
    // פיצול לפי פסיק, שורה חדשה או נקודה-פסיק — מאפשר הוספה מרובה בבת אחת
    const names = raw.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
    if (names.length === 0) return;
    const existing = (sc.sub_categories || []).map(s => s.name);
    const newOnes = names.filter(n => !existing.includes(n)).map(name => ({ name }));
    if (newOnes.length === 0) {
      setNewSuperSubName(prev => ({ ...prev, [sc.id]: '' }));
      return;
    }
    const updated = [...(sc.sub_categories || []), ...newOnes];
    await base44.entities.SuperCategory.update(sc.id, { sub_categories: updated });
    setNewSuperSubName(prev => ({ ...prev, [sc.id]: '' }));
    await load();
  };

  const handleStartEditSub = (sc, idx) => {
    setEditingSub({ scId: sc.id, idx });
    setEditingSubName(sc.sub_categories[idx].name);
  };

  const handleSaveEditSub = async (sc) => {
    if (!editingSub) return;
    const name = editingSubName.trim();
    if (!name) return;
    const updated = (sc.sub_categories || []).map((s, i) => i === editingSub.idx ? { name } : s);
    await base44.entities.SuperCategory.update(sc.id, { sub_categories: updated });
    setEditingSub(null);
    setEditingSubName('');
    await load();
  };

  const handleCancelEditSub = () => {
    setEditingSub(null);
    setEditingSubName('');
  };

  const handleDeleteSuperSub = async (sc, idx) => {
    const updated = (sc.sub_categories || []).filter((_, i) => i !== idx);
    await base44.entities.SuperCategory.update(sc.id, { sub_categories: updated });
    await load();
  };

  const load = async () => {
    setLoading(true);
    const supers = await base44.entities.SuperCategory.list('order', 50);
    setSuperCategories(supers || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDeleteSuper = async (id) => {
    if (!confirm('למחוק קטגוריית-על זו?')) return;
    await base44.entities.SuperCategory.delete(id);
    load();
  };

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
              {superCategories.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he')).map(sc => (
                <div key={sc.id}>
                  {editingSuper?.id === sc.id ? (
                    <SuperCategoryForm
                      initial={sc}
                      onSave={() => { setEditingSuper(null); load(); }}
                      onCancel={() => setEditingSuper(null)}
                    />
                  ) : (
                    <div className="rounded-xl border border-slate-100 bg-white overflow-hidden">
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 p-3 hover:bg-slate-50 transition-colors">
                        <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-teal-50 text-teal-600 flex-shrink-0">
                          {(() => { const found = ICON_OPTIONS.find(o => o.key === sc.icon); const Ic = found?.Icon || Briefcase; return <Ic className="w-4 h-4" />; })()}
                        </div>
                        <span className="font-bold text-slate-800 flex-1 min-w-[calc(100%-48px)] sm:min-w-0">{sc.name}</span>
                        <Badge variant="outline" className="text-xs text-slate-400">סדר: {sc.order ?? 0}</Badge>
                        <button
                          onClick={() => toggleExpandSuper(sc.id)}
                          className="text-xs text-slate-400 hover:text-teal-600 flex items-center gap-1 whitespace-nowrap border border-slate-200 rounded-lg px-2 py-1 hover:border-teal-300"
                        >
                          <Tag className="w-3 h-3" />
                          {sc.sub_categories?.length || 0} תתי-קט'
                          <span>{expandedSuper[sc.id] ? '▲' : '▼'}</span>
                        </button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingSuper(sc)}>
                          <Pencil className="w-4 h-4 text-slate-400" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteSuper(sc.id)}>
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </Button>
                      </div>

                      {/* תתי-קטגוריות של קטגוריית-על */}
                      {expandedSuper[sc.id] && (
                        <div className="border-t border-slate-100 bg-teal-50/30 px-4 py-3 space-y-2">
                          {(sc.sub_categories || []).length === 0 && (
                            <p className="text-xs text-slate-400">אין תתי-קטגוריות עדיין</p>
                          )}
                          {(sc.sub_categories || []).map((sub, origIdx) => ({ sub, origIdx })).sort((a, b) => (a.sub.name || '').localeCompare(b.sub.name || '', 'he')).map(({ sub, origIdx }) => (
                            <div key={origIdx} className="flex items-center gap-2">
                              {editingSub && editingSub.scId === sc.id && editingSub.idx === origIdx ? (
                                <>
                                  <Input
                                    value={editingSubName}
                                    onChange={e => setEditingSubName(e.target.value)}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter') handleSaveEditSub(sc);
                                      if (e.key === 'Escape') handleCancelEditSub();
                                    }}
                                    autoFocus
                                    className="h-7 text-xs flex-1"
                                  />
                                  <button onClick={() => handleSaveEditSub(sc)} className="text-teal-600 hover:text-teal-700">
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button onClick={handleCancelEditSub} className="text-slate-400 hover:text-slate-600">
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <span className="text-sm text-slate-700 flex-1">• {sub.name}</span>
                                  <button onClick={() => handleStartEditSub(sc, origIdx)} className="text-slate-400 hover:text-teal-600">
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button onClick={() => handleDeleteSuperSub(sc, origIdx)} className="text-red-400 hover:text-red-600">
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          ))}
                          <div className="flex items-center gap-2 pt-1">
                            <Input
                              value={newSuperSubName[sc.id] || ''}
                              onChange={e => setNewSuperSubName(prev => ({ ...prev, [sc.id]: e.target.value }))}
                              onKeyDown={e => e.key === 'Enter' && handleAddSuperSub(sc)}
                              placeholder="תת-קטגוריה חדשה (ניתן להפריד בפסיק להוספה מרובה)..."
                              className="h-7 text-xs flex-1"
                            />
                            <Button size="sm" onClick={() => handleAddSuperSub(sc)} className="h-7 text-xs bg-teal-600 hover:bg-teal-700 text-white px-2">
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      )}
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

    </div>
  );
}