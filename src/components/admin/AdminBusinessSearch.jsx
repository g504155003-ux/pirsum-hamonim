import React from "react";
import { Search } from "lucide-react";

export default function AdminBusinessSearch({ value, onChange }) {
    return (
        <div className="relative flex-1 max-w-xs">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
                type="text"
                placeholder="חיפוש לפי שם / מייל..."
                value={value}
                onChange={e => onChange(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-300 text-right"
            />
        </div>
    );
}