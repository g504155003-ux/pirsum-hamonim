import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { 
  Plus, Trash2, Pencil, Check, X, Tag, Layers,
  Briefcase, HeartPulse, Home, Wrench, Car, Utensils, Music,
  GraduationCap, Laptop, ShoppingCart, Hammer, Truck,
  Baby, Scissors, Camera, Book, Shirt, Heart, Star,
  Building2, Coffee, Flower2, Package, Key, Phone,
  Palette, TreePine, Fish, Cpu, Bus, Dumbbell,
  Banknote, Globe, Printer, Sofa, ChefHat, Sparkles,
  Stethoscope, Pill, Syringe, Glasses, Gem, Watch,
  Plane, Train, Bike, Anchor, Compass, Map,
  Paintbrush, PenTool, Layers as LayersIcon, Image, Video, Mic,
  Zap, Flame, Droplets, Sun, Cloud, Leaf,
  Dog, Cat, Bird, Rabbit,
  Bed, Bath, Lamp, Armchair, Wind, Thermometer,
  Calculator, ClipboardList, FileText, Mail, MessageSquare, Users,
  Shield, Lock, Bell, Award, Trophy, Flag,
  Store, Warehouse, Factory, School, Church, Landmark
} from 'lucide-react';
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
  // עסקים כלליים
  { key: 'Briefcase', Icon: Briefcase, label: 'תיק עבודה' },
  { key: 'Store', Icon: Store, label: 'חנות' },
  { key: 'Warehouse', Icon: Warehouse, label: 'מחסן' },
  { key: 'Factory', Icon: Factory, label: 'מפעל' },
  { key: 'Landmark', Icon: Landmark, label: 'מוסד' },
  { key: 'Building2', Icon: Building2, label: 'נדלן' },
  // בריאות
  { key: 'HeartPulse', Icon: HeartPulse, label: 'בריאות' },
  { key: 'Stethoscope', Icon: Stethoscope, label: 'רפואה' },
  { key: 'Pill', Icon: Pill, label: 'תרופות' },
  { key: 'Syringe', Icon: Syringe, label: 'זריקות' },
  { key: 'Heart', Icon: Heart, label: 'רווחה' },
  // בית ובניה
  { key: 'Home', Icon: Home, label: 'בית' },
  { key: 'Hammer', Icon: Hammer, label: 'בניה' },
  { key: 'Wrench', Icon: Wrench, label: 'תיקון' },
  { key: 'Sofa', Icon: Sofa, label: 'ריהוט' },
  { key: 'Bed', Icon: Bed, label: 'חדר שינה' },
  { key: 'Bath', Icon: Bath, label: 'אמבטיה' },
  { key: 'Lamp', Icon: Lamp, label: 'תאורה' },
  { key: 'Armchair', Icon: Armchair, label: 'כורסא' },
  // תחבורה
  { key: 'Car', Icon: Car, label: 'רכב' },
  { key: 'Truck', Icon: Truck, label: 'הסעות' },
  { key: 'Bus', Icon: Bus, label: 'תחבורה' },
  { key: 'Plane', Icon: Plane, label: 'תעופה' },
  { key: 'Train', Icon: Train, label: 'רכבת' },
  { key: 'Bike', Icon: Bike, label: 'אופניים' },
  // מזון
  { key: 'Utensils', Icon: Utensils, label: 'מסעדה' },
  { key: 'ChefHat', Icon: ChefHat, label: 'בישול' },
  { key: 'Coffee', Icon: Coffee, label: 'קפה' },
  // לימוד ותרבות
  { key: 'GraduationCap', Icon: GraduationCap, label: 'לימודים' },
  { key: 'Book', Icon: Book, label: 'ספרים' },
  { key: 'School', Icon: School, label: 'בית ספר' },
  { key: 'Church', Icon: Church, label: 'בית כנסת' },
  // טכנולוגיה
  { key: 'Laptop', Icon: Laptop, label: 'טכנולוגיה' },
  { key: 'Cpu', Icon: Cpu, label: 'אלקטרוניקה' },
  { key: 'Globe', Icon: Globe, label: 'אינטרנט' },
  { key: 'Printer', Icon: Printer, label: 'הדפסה' },
  // קניות ואופנה
  { key: 'ShoppingCart', Icon: ShoppingCart, label: 'קניות' },
  { key: 'Shirt', Icon: Shirt, label: 'ביגוד' },
  { key: 'Gem', Icon: Gem, label: 'תכשיטים' },
  { key: 'Watch', Icon: Watch, label: 'שעונים' },
  { key: 'Glasses', Icon: Glasses, label: 'אופטיקה' },
  { key: 'Scissors', Icon: Scissors, label: 'ספרות' },
  // אירועים ובידור
  { key: 'Music', Icon: Music, label: 'אירועים' },
  { key: 'Camera', Icon: Camera, label: 'צילום' },
  { key: 'Video', Icon: Video, label: 'וידאו' },
  { key: 'Mic', Icon: Mic, label: 'הקלטה' },
  { key: 'Trophy', Icon: Trophy, label: 'פרסים' },
  // ילדים ומשפחה
  { key: 'Baby', Icon: Baby, label: 'תינוקות' },
  { key: 'Users', Icon: Users, label: 'משפחה' },
  // עיצוב ויצירה
  { key: 'Palette', Icon: Palette, label: 'עיצוב' },
  { key: 'Paintbrush', Icon: Paintbrush, label: 'צביעה' },
  { key: 'PenTool', Icon: PenTool, label: 'גרפיקה' },
  { key: 'Image', Icon: Image, label: 'תמונות' },
  { key: 'Sparkles', Icon: Sparkles, label: 'יופי' },
  // טבע וגינון
  { key: 'TreePine', Icon: TreePine, label: 'גינון' },
  { key: 'Flower2', Icon: Flower2, label: 'פרחים' },
  { key: 'Leaf', Icon: Leaf, label: 'אורגני' },
  { key: 'Sun', Icon: Sun, label: 'אנרגיה' },
  { key: 'Droplets', Icon: Droplets, label: 'מים' },
  { key: 'Wind', Icon: Wind, label: 'מיזוג' },
  { key: 'Thermometer', Icon: Thermometer, label: 'טמפרטורה' },
  // חיות מחמד
  { key: 'Dog', Icon: Dog, label: 'כלבים' },
  { key: 'Cat', Icon: Cat, label: 'חתולים' },
  { key: 'Bird', Icon: Bird, label: 'ציפורים' },
  { key: 'Rabbit', Icon: Rabbit, label: 'ארנבים' },
  { key: 'Fish', Icon: Fish, label: 'דגים' },
  // כספים ומסמכים
  { key: 'Banknote', Icon: Banknote, label: 'פיננסים' },
  { key: 'Calculator', Icon: Calculator, label: 'הנהלת חשבונות' },
  { key: 'ClipboardList', Icon: ClipboardList, label: 'ניהול' },
  { key: 'FileText', Icon: FileText, label: 'מסמכים' },
  // תקשורת
  { key: 'Phone', Icon: Phone, label: 'טלפון' },
  { key: 'Mail', Icon: Mail, label: 'מייל' },
  { key: 'MessageSquare', Icon: MessageSquare, label: 'הודעות' },
  // כושר ואנרגיה
  { key: 'Dumbbell', Icon: Dumbbell, label: 'כושר' },
  { key: 'Flame', Icon: Flame, label: 'אש' },
  { key: 'Zap', Icon: Zap, label: 'חשמל' },
  // שונות
  { key: 'Package', Icon: Package, label: 'משלוחים' },
  { key: 'Key', Icon: Key, label: 'מנעול' },
  { key: 'Shield', Icon: Shield, label: 'אבטחה' },
  { key: 'Lock', Icon: Lock, label: 'נעילה' },
  { key: 'Bell', Icon: Bell, label: 'התראות' },
  { key: 'Award', Icon: Award, label: 'פרס' },
  { key: 'Flag', Icon: Flag, label: 'דגל' },
  { key: 'Star', Icon: Star, label: 'מומלץ' },
  { key: 'Map', Icon: Map, label: 'מפה' },
  { key: 'Compass', Icon: Compass, label: 'ניווט' },
  { key: 'Anchor', Icon: Anchor, label: 'ימאות' },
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
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingSuper, setEditingSuper] = useState(null); // null | 'new' | {id, ...}
  const [editingCatId, setEditingCatId] = useState(null);
  const [catAssigning, setCatAssigning] = useState({}); // catId -> superId being set
  const [expandedSuper, setExpandedSuper] = useState({});
  const [newSuperSubName, setNewSuperSubName] = useState({});

  const toggleExpandSuper = (id) => setExpandedSuper(prev => ({ ...prev, [id]: !prev[id] }));

  const handleAddSuperSub = async (sc) => {
    const name = (newSuperSubName[sc.id] || '').trim();
    if (!name) return;
    const updated = [...(sc.sub_categories || []), { name }];
    await base44.entities.SuperCategory.update(sc.id, { sub_categories: updated });
    setNewSuperSubName(prev => ({ ...prev, [sc.id]: '' }));
    await load();
  };

  const handleDeleteSuperSub = async (sc, idx) => {
    const updated = (sc.sub_categories || []).filter((_, i) => i !== idx);
    await base44.entities.SuperCategory.update(sc.id, { sub_categories: updated });
    await load();
  };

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

  // תתי-קטגוריות
  const [expandedCats, setExpandedCats] = useState({});
  const [newSubName, setNewSubName] = useState({});

  const toggleExpand = (catId) => setExpandedCats(prev => ({ ...prev, [catId]: !prev[catId] }));

  const handleAddSub = async (cat) => {
    const name = (newSubName[cat.id] || '').trim();
    if (!name) return;
    const updated = [...(cat.sub_categories || []), { name }];
    await base44.entities.Category.update(cat.id, { sub_categories: updated });
    setNewSubName(prev => ({ ...prev, [cat.id]: '' }));
    await load();
  };

  const handleDeleteSub = async (cat, idx) => {
    const updated = (cat.sub_categories || []).filter((_, i) => i !== idx);
    await base44.entities.Category.update(cat.id, { sub_categories: updated });
    await load();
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
              {superCategories.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map(sc => (
                <div key={sc.id}>
                  {editingSuper?.id === sc.id ? (
                    <SuperCategoryForm
                      initial={sc}
                      onSave={() => { setEditingSuper(null); load(); }}
                      onCancel={() => setEditingSuper(null)}
                    />
                  ) : (
                    <div className="rounded-xl border border-slate-100 bg-white overflow-hidden">
                      <div className="flex items-center gap-3 p-3 hover:bg-slate-50 transition-colors">
                        <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-teal-50 text-teal-600 flex-shrink-0">
                          {(() => { const found = ICON_OPTIONS.find(o => o.key === sc.icon); const Ic = found?.Icon || Briefcase; return <Ic className="w-4 h-4" />; })()}
                        </div>
                        <span className="font-bold text-slate-800 flex-1">{sc.name}</span>
                        <Badge variant="outline" className="text-xs text-slate-400">סדר: {sc.order ?? 0}</Badge>
                        <span className="text-xs text-slate-400">
                          {categories.filter(c => c.super_category_id === sc.id).length} קטגוריות
                        </span>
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
                          {(sc.sub_categories || []).map((sub, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="text-sm text-slate-700 flex-1">• {sub.name}</span>
                              <button onClick={() => handleDeleteSuperSub(sc, idx)} className="text-red-400 hover:text-red-600">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <div className="flex items-center gap-2 pt-1">
                            <Input
                              value={newSuperSubName[sc.id] || ''}
                              onChange={e => setNewSuperSubName(prev => ({ ...prev, [sc.id]: e.target.value }))}
                              onKeyDown={e => e.key === 'Enter' && handleAddSuperSub(sc)}
                              placeholder="שם תת-קטגוריה חדשה..."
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

      {/* שיוך קטגוריות ראשיות + תתי-קטגוריות */}
      <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
        <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
          <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
            <div className="bg-slate-100 p-2 rounded-lg"><Tag className="w-5 h-5 text-slate-600" /></div>
            קטגוריות ראשיות ותתי-קטגוריות
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {loading ? (
            <p className="text-slate-400 text-sm">טוען...</p>
          ) : categories.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-6">אין קטגוריות ראשיות</p>
          ) : (
            <div className="space-y-2">
              {categories.map(cat => {
                const currentSuper = cat.super_category_id ? superMap[cat.super_category_id] : null;
                const isPending = catAssigning[cat.id] !== undefined;
                return (
                  <div key={cat.id} className="rounded-lg border border-slate-100 bg-slate-50/50 overflow-hidden">
                   {/* שורה ראשית */}
                   <div className="flex items-center gap-3 p-2.5">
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
                           <SelectItem key={sc.id} value={sc.id}>{sc.name}</SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                     {currentSuper && (
                       <span className="text-xs text-teal-600 font-medium whitespace-nowrap flex items-center gap-1">
                         {(() => { const found = ICON_OPTIONS.find(o => o.key === currentSuper.icon); const Ic = found?.Icon || Briefcase; return <Ic className="w-3 h-3" />; })()}
                         {currentSuper.name}
                       </span>
                     )}
                     <button
                       onClick={() => toggleExpand(cat.id)}
                       className="text-xs text-slate-400 hover:text-teal-600 flex items-center gap-1 whitespace-nowrap"
                     >
                       <Tag className="w-3 h-3" />
                       {(cat.sub_categories?.length || 0)} תתי-קטגוריות
                       <span>{expandedCats[cat.id] ? '▲' : '▼'}</span>
                     </button>
                   </div>

                   {/* תתי-קטגוריות */}
                   {expandedCats[cat.id] && (
                     <div className="border-t border-slate-100 bg-white px-4 py-3 space-y-2">
                       {(cat.sub_categories || []).map((sub, idx) => (
                         <div key={idx} className="flex items-center gap-2">
                           <span className="text-sm text-slate-700 flex-1">• {sub.name}</span>
                           <button onClick={() => handleDeleteSub(cat, idx)} className="text-red-400 hover:text-red-600">
                             <Trash2 className="w-3.5 h-3.5" />
                           </button>
                         </div>
                       ))}
                       <div className="flex items-center gap-2 pt-1">
                         <Input
                           value={newSubName[cat.id] || ''}
                           onChange={e => setNewSubName(prev => ({ ...prev, [cat.id]: e.target.value }))}
                           onKeyDown={e => e.key === 'Enter' && handleAddSub(cat)}
                           placeholder="שם תת-קטגוריה חדשה..."
                           className="h-7 text-xs flex-1"
                         />
                         <Button size="sm" onClick={() => handleAddSub(cat)} className="h-7 text-xs bg-teal-600 hover:bg-teal-700 text-white px-2">
                           <Plus className="w-3 h-3" />
                         </Button>
                       </div>
                     </div>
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