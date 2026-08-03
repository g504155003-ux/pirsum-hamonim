import React, { useEffect, useState } from 'react';
import { getGmailConnectorGroups } from '@/functions/getGmailConnectorGroups';
import { setGmailConnectorGroup } from '@/functions/setGmailConnectorGroup';
import GmailConnectorGroupCard from '@/components/admin/GmailConnectorGroupCard';
import AddGmailConnectorForm from '@/components/admin/AddGmailConnectorForm';
import { Loader2, Mail } from 'lucide-react';
import { GMAIL_CONNECTORS, GROUP_SIZE } from '@/lib/gmailConnectors';

export default function GmailConnectors() {
    const [groups, setGroups] = useState([]);
    const [connectors, setConnectors] = useState(GMAIL_CONNECTORS);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = async () => {
        setLoading(true);
        try {
            const res = await getGmailConnectorGroups({});
            setGroups(res?.data?.groups || []);
            if (res?.data?.connectors?.length) setConnectors(res.data.connectors);
        } catch (e) {
            setError(e?.response?.data?.error || e.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const handleChangeConnector = async (groupIndex, connectorId) => {
        await setGmailConnectorGroup({ group_index: groupIndex, connector_id: connectorId });
        setGroups((prev) => prev.map((g) => g.group_index === groupIndex ? { ...g, connector_id: connectorId } : g));
    };

    return (
        <div dir="rtl" className="container mx-auto px-4 py-8 max-w-5xl">
            <div className="mb-6">
                <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
                    <div className="bg-teal-50 p-2 rounded-xl"><Mail className="w-7 h-7 text-teal-600" /></div>
                    ניהול Gmail Connectors
                </h1>
                <p className="text-slate-500 mt-2 leading-relaxed">
                    כל OAuth Client של Google מוגבל ל-100 משתמשים, לכן בעלי העסקים מחולקים אוטומטית לקבוצות של עד {GROUP_SIZE}.
                    עסק חדש משויך אוטומטית לקבוצה האחרונה שטרם התמלאה. לכל קבוצה יש לבחור Connector נפרד (עם Client ID ו-Secret משלו),
                    ולהוסיף את כתובות המייל של הקבוצה כ-Test Users ב-Google Cloud Console של אותו Client.
                </p>
            </div>

            <AddGmailConnectorForm onAdded={(list) => list.length && setConnectors(list)} />

            {loading ? (
                <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" /> טוען נתונים...
                </div>
            ) : error ? (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4">{error}</div>
            ) : groups.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
                    אין עדיין עסקים עם כתובת מייל של בעל עסק.
                </div>
            ) : (
                <div className="space-y-6">
                    {groups.map((g) => (
                        <GmailConnectorGroupCard
                            key={g.group_index}
                            group={g}
                            connectors={connectors}
                            onChangeConnector={handleChangeConnector}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}