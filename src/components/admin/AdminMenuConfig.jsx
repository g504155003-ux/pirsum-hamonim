import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2, Building2, MapPin, Home, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const TYPE_LABELS = {
    category: { label: 'קטגוריה', icon: Building2, color: 'bg-teal-50 text-teal-700 border-teal-200' },
    city: { label: 'עיר', icon: MapPin, color: 'bg-blue-50 text-blue-700 border-blue-200' },
    neighborhood: { label: 'שכונה', icon: Home, color: 'bg-purple-50 text-purple-700 border-purple-200' },
};

function AddForm({ onAdd, existingCities }) {
    const [type, setType] = useState('category');
    const [name, setName] = useState('');
    const [parentCity, setParentCity] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onAdd({ type, name: name.trim(), parent_city: type === 'neighborhood' ? parentCity.trim() : undefined, is_active: true });
        setName('');
        setParentCity('');
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-3 items-end p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">סוג</label>
                <select
                    value={type}
                    onChange={e => setType(e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                    <option value="category">קטגוריה</option>
                    <option value="city">עיר</option>
                    <option value="neighborhood">שכונה</option>
                </select>
            </div>
            <div className="flex flex-col gap-1 flex-1 min-w-[160px]">
                <label className="text-xs font-medium text-slate-600">שם</label>
                <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder={type === 'category' ? 'שם הקטגוריה...' : type === 'city' ? 'שם העיר...' : 'שם השכונה...'}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    dir="rtl"
                />
            </div>
            {type === 'neighborhood' && (
                <div className="flex flex-col gap-1 min-w-[140px]">
                    <label className="text-xs font-medium text-slate-600">עיר אם</label>
                    <input
                        type="text"
                        value={parentCity}
                        onChange={e => setParentCity(e.target.value)}
                        placeholder="שם העיר..."
                        list="cities-list"
                        className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                        dir="rtl"
                    />
                    <datalist id="cities-list">
                        {existingCities.map(c => <option key={c} value={c} />)}
                    </datalist>
                </div>
            )}
            <Button type="submit" size="sm" className="bg-teal-600 hover:bg-teal-700 text-white">
                <Plus className="w-4 h-4 ml-1" />
                הוסף
            </Button>
        </form>
    );
}

export default function AdminMenuConfig() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    const load = async () => {
        setLoading(true);
        const data = await base44.entities.MenuConfig.list();
        setItems(data || []);
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const handleAdd = async (data) => {
        await base44.entities.MenuConfig.create(data);
        await load();
    };

    const handleDelete = async (id) => {
        if (!confirm('האם למחוק?')) return;
        await base44.entities.MenuConfig.delete(id);
        await load();
    };

    const existingCities = items.filter(i => i.type === 'city').map(i => i.name);

    const filtered = filter === 'all' ? items : items.filter(i => i.type === filter);

    const grouped = {
        category: filtered.filter(i => i.type === 'category'),
        city: filtered.filter(i => i.type === 'city'),
        neighborhood: filtered.filter(i => i.type === 'neighborhood'),
    };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-teal-50 p-2 rounded-lg"><Building2 className="w-5 h-5 text-teal-600" /></div>
                        ניהול תפריט "כל העסקים"
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={load}>
                        <RefreshCw className="w-4 h-4" />
                    </Button>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                    הוסף קטגוריות, ערים ושכונות נוספות לכפתור "כל העסקים והצטרפות לפרסום". הנתונים מתווספים אוטומטית לסיטמאפ.
                </p>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
                <AddForm onAdd={handleAdd} existingCities={existingCities} />

                {/* Filter tabs */}
                <div className="flex gap-2">
                    {[['all','הכל'], ['category','קטגוריות'], ['city','ערים'], ['neighborhood','שכונות']].map(([val, label]) => (
                        <button
                            key={val}
                            onClick={() => setFilter(val)}
                            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === val ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                        >
                            {label}
                            <span className="mr-1 text-xs opacity-70">
                                ({val === 'all' ? items.length : items.filter(i => i.type === val).length})
                            </span>
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="text-center py-8 text-slate-400">טוען...</div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl">
                        לא נוספו פריטים עדיין
                    </div>
                ) : (
                    <div className="space-y-4">
                        {(['category', 'city', 'neighborhood'] ).map(type => {
                            const typeItems = grouped[type];
                            if (typeItems.length === 0) return null;
                            const { label, icon: Icon, color } = TYPE_LABELS[type];
                            return (
                                <div key={type}>
                                    <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                                        <Icon className="w-4 h-4" />
                                        {label}ות ({typeItems.length})
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                        {typeItems.map(item => (
                                            <div key={item.id} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm ${color}`}>
                                                <span>{item.name}</span>
                                                {item.parent_city && <span className="text-xs opacity-60">({item.parent_city})</span>}
                                                <button
                                                    onClick={() => handleDelete(item.id)}
                                                    className="hover:text-red-600 transition-colors mr-1"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}