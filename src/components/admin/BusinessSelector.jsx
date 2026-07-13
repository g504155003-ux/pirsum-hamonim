import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function BusinessSelector({ businesses, selectedIds, onChange }) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return businesses;
    const q = search.toLowerCase();
    return businesses.filter(b =>
      b.name?.toLowerCase().includes(q) ||
      b.owner_email?.toLowerCase().includes(q) ||
      b.main_category?.toLowerCase().includes(q)
    );
  }, [businesses, search]);

  const toggle = (id) => {
    onChange(selectedIds.includes(id) ? selectedIds.filter(x => x !== id) : [...selectedIds, id]);
  };

  const selectAll = () => onChange(filtered.map(b => b.id));
  const deselectAll = () => onChange([]);

  return (
    <div className="space-y-2">
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="חיפוש עסק..." className="pr-8 h-8 text-sm" />
        </div>
        <Button size="sm" variant="ghost" onClick={selectAll} className="text-xs whitespace-nowrap">בחר הכל</Button>
        <Button size="sm" variant="ghost" onClick={deselectAll} className="text-xs whitespace-nowrap">נקה</Button>
      </div>
      <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">אין עסקים להצגה</p>
        ) : (
          filtered.map(b => (
            <label key={b.id} className="flex items-center gap-2 p-2 hover:bg-slate-50 cursor-pointer">
              <input type="checkbox" checked={selectedIds.includes(b.id)} onChange={() => toggle(b.id)} className="w-4 h-4" />
              <span className="text-sm text-slate-700 flex-1 truncate">{b.name}</span>
              <span className="text-xs text-slate-400 truncate max-w-[150px]">{b.owner_email}</span>
            </label>
          ))
        )}
      </div>
      <p className="text-xs text-slate-500">{selectedIds.length} עסקים נבחרו</p>
    </div>
  );
}