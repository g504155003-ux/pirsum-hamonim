import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Copy, Check, Users } from 'lucide-react';
import { GROUP_SIZE } from '@/lib/gmailConnectors';

const BIDI_RE = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u00A0\u2028\u2029]/g;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const cleanEmail = (raw) => {
    const ascii = String(raw || '').replace(BIDI_RE, '').replace(/[^\x20-\x7E]/g, '').trim();
    const match = ascii.match(/[^\s<>,;"']+@[^\s<>,;"']+\.[^\s<>,;"']+/);
    const candidate = match ? match[0] : '';
    return EMAIL_RE.test(candidate) ? candidate : '';
};

export default function GmailConnectorGroupCard({ group, connectors, onChangeConnector }) {
    const emails = [...new Set(group.emails.map(cleanEmail))].filter(Boolean);
    const namesByEmail = (group.businesses || []).reduce((acc, b) => {
        const key = cleanEmail(b.owner_email);
        if (!acc[key]) acc[key] = [];
        if (b.name && !acc[key].includes(b.name)) acc[key].push(b.name);
        return acc;
    }, {});
    const [copied, setCopied] = useState(false);
    const [saving, setSaving] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(emails.join('\n'));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSelect = async (value) => {
        setSaving(true);
        await onChangeConnector(group.group_index, value);
        setSaving(false);
    };

    const remaining = GROUP_SIZE - group.emails.length;

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                <CardTitle className="flex flex-wrap items-center justify-between gap-3 text-slate-900 text-lg font-bold">
                    <div className="flex items-center gap-2">
                        <div className="bg-teal-50 p-2 rounded-lg"><Users className="w-5 h-5 text-teal-600" /></div>
                        קבוצה {group.group_index + 1}
                        <span className="text-sm font-normal text-slate-500">
                            {group.emails.length}/{GROUP_SIZE} בעלי עסקים · {group.businesses.length} עסקים
                        </span>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${remaining > 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {remaining > 0 ? `${remaining} מקומות פנויים` : 'מלאה'}
                    </span>
                </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                    <span className="text-sm font-bold text-slate-700 whitespace-nowrap">Gmail Connector:</span>
                    <Select value={group.connector_id || ''} onValueChange={handleSelect} disabled={saving}>
                        <SelectTrigger className="md:max-w-md rounded-xl">
                            <SelectValue placeholder="בחר Connector" />
                        </SelectTrigger>
                        <SelectContent>
                            {connectors.map((c) => (
                                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button onClick={handleCopy} variant="outline" className="rounded-xl gap-2 whitespace-nowrap">
                        {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                        העתק את כל הכתובות
                    </Button>
                </div>

                <div className="max-h-72 overflow-y-auto border border-slate-100 rounded-2xl divide-y divide-slate-100">
                    {emails.map((email) => (
                        <div key={email} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                            <span className="text-slate-700 truncate" style={{ direction: 'ltr' }}>{email}</span>
                            <span className="text-slate-500 truncate text-left">{(namesByEmail[email] || []).join(', ')}</span>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}