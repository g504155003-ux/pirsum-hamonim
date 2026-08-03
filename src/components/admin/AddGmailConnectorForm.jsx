import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Loader2 } from 'lucide-react';
import { addGmailConnector } from '@/functions/addGmailConnector';

export default function AddGmailConnectorForm({ onAdded }) {
    const [id, setId] = useState('');
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);

    const handleAdd = async () => {
        if (!id.trim()) return;
        setSaving(true);
        const res = await addGmailConnector({ connector_id: id.trim(), name: name.trim() });
        setSaving(false);
        setId('');
        setName('');
        onAdded?.(res?.data?.connectors || []);
    };

    return (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-3 md:items-center">
            <div className="text-sm font-bold text-slate-700 whitespace-nowrap">הוספת Connector חדש:</div>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="שם לתצוגה" className="rounded-xl md:max-w-xs" />
            <Input value={id} onChange={(e) => setId(e.target.value)} placeholder="Connector ID" className="rounded-xl md:max-w-xs" style={{ direction: 'ltr' }} />
            <Button onClick={handleAdd} disabled={saving || !id.trim()} className="bg-teal-600 hover:bg-teal-700 rounded-xl gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                הוסף
            </Button>
        </div>
    );
}